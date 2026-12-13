import { 
  NHLGame, 
  NHL_TEAMS, 
  getTeamInfo, 
  TeamScheduleStats, 
  TeamGameInWindow, 
  GroupedTeamsByGameCount 
} from '../types/nhl';
import { 
  isGameInUtcWindow, 
  formatGameTimeInTz, 
  getNhlGameDateKey,
  DEFAULT_TIMEZONE,
  dayjs
} from '../lib/dateUtils';

interface FetchScheduleParams {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export interface ScheduleFetchResult {
  games: NHLGame[];
  updatedAt: string | null;
  source: 'api' | 'cached' | 'direct';
}

interface StaticScheduleDataset {
  games: NHLGame[];
  updatedAt: string | null;
}

const NON_COUNTABLE_SCHEDULE_STATES = new Set(['PPD', 'CNCL', 'SUSP']);
const ALERT_SCHEDULE_STATES = new Set(['PPD', 'CNCL', 'SUSP', 'TBD']);
const OFF_NIGHT_MAX_SLATE_GAMES = 8;

let staticSchedulePromise: Promise<StaticScheduleDataset> | null = null;

async function fetchStaticSchedule(): Promise<StaticScheduleDataset> {
  if (!staticSchedulePromise) {
    staticSchedulePromise = fetch('/data/nhl-schedule.json')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        return {
          games: (data.games as NHLGame[]) || [],
          updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
        };
      })
      .catch((err) => {
        staticSchedulePromise = null;
        throw err;
      });
  }
  return staticSchedulePromise;
}

/**
 * Counts only regular season NHL games (gameType === 2) that are not postponed/cancelled/suspended.
 */
export function isCountableRegularSeasonGame(game: NHLGame): boolean {
  if (game.gameType !== 2) return false;
  const schedState = (game.gameScheduleState || 'OK').toUpperCase();
  if (NON_COUNTABLE_SCHEDULE_STATES.has(schedState)) return false;
  return Boolean(game.awayTeam?.abbrev && game.homeTeam?.abbrev);
}

/**
 * Finds regular-season games in the selected UTC window flagged as PPD, CNCL, SUSP, or TBD.
 */
export function getPostponedGamesInWindow(
  allGames: NHLGame[],
  startUtcMs: number,
  endUtcMs: number
): NHLGame[] {
  return allGames.filter((game) => {
    if (game.gameType !== 2) return false;
    if (!isGameInUtcWindow(game.startTimeUTC, startUtcMs, endUtcMs)) return false;
    const schedState = (game.gameScheduleState || 'OK').toUpperCase();
    return ALERT_SCHEDULE_STATES.has(schedState);
  });
}

/**
 * Counts how many countable NHL games occur on each Eastern Time slate date (YYYY-MM-DD).
 */
export function buildNhlSlateCounts(games: NHLGame[]): Map<string, number> {
  const slateCounts = new Map<string, number>();
  for (const game of games) {
    if (!isCountableRegularSeasonGame(game)) continue;
    const dateKey = getNhlGameDateKey(game.startTimeUTC);
    slateCounts.set(dateKey, (slateCounts.get(dateKey) || 0) + 1);
  }
  return slateCounts;
}

/**
 * Finds the earliest countable regular-season game starting at or after `nowMs`.
 */
export function findNextUpcomingGame(games: NHLGame[], nowMs: number = Date.now()): NHLGame | null {
  let nearest: NHLGame | null = null;
  let nearestMs = Infinity;

  for (const game of games) {
    if (!isCountableRegularSeasonGame(game)) continue;
    const startMs = new Date(game.startTimeUTC).getTime();
    if (isNaN(startMs) || startMs < nowMs) continue;
    if (startMs < nearestMs) {
      nearestMs = startMs;
      nearest = game;
    }
  }

  return nearest;
}

export async function fetchScheduleRange(params: FetchScheduleParams): Promise<ScheduleFetchResult> {
  const { startDate, endDate } = params;

  try {
    const res = await fetch(`/api/nhl/schedule?startDate=${startDate}&endDate=${endDate}`);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      return {
        games: (data.games as NHLGame[]) || [],
        updatedAt: new Date().toISOString(),
        source: 'api',
      };
    }
  } catch (err) {
    console.warn('Backend proxy fetch failed, falling back to cached dataset:', err);
  }

  // Fallback 1: Pre-synced static NHL season schedule served from same origin
  try {
    const dataset = await fetchStaticSchedule();
    const minMs = dayjs.utc(startDate).subtract(1, 'day').startOf('day').valueOf();
    const maxMs = dayjs.utc(endDate).add(1, 'day').endOf('day').valueOf();
    const inRange = dataset.games.filter((g) => {
      const t = new Date(g.startTimeUTC).getTime();
      return t >= minMs && t <= maxMs;
    });
    if (inRange.length > 0 || dataset.games.length > 0) {
      return {
        games: inRange,
        updatedAt: dataset.updatedAt,
        source: 'cached',
      };
    }
  } catch (err) {
    console.warn('Static schedule dataset unavailable, trying direct NHL API:', err);
  }

  // Fallback 2: Fetch directly from NHL API week by week
  try {
    const start = dayjs(startDate);
    const end = dayjs(endDate);
    const gamesMap = new Map<number, NHLGame>();
    let curr = start;

    const dates: string[] = [];
    while (curr.isBefore(end) || curr.isSame(end, 'day')) {
      dates.push(curr.format('YYYY-MM-DD'));
      curr = curr.add(7, 'day');
    }
    const endStr = end.format('YYYY-MM-DD');
    if (!dates.includes(endStr)) dates.push(endStr);

    await Promise.all(
      dates.map(async (d) => {
        try {
          const resp = await fetch(`https://api-web.nhle.com/v1/schedule/${d}`);
          if (resp.ok) {
            const data = await resp.json();
            data.gameWeek?.forEach((gw: any) => {
              gw.games?.forEach((g: NHLGame) => {
                gamesMap.set(g.id, g);
              });
            });
          }
        } catch {
          // ignore individual week failure
        }
      })
    );

    return {
      games: Array.from(gamesMap.values()),
      updatedAt: new Date().toISOString(),
      source: 'direct',
    };
  } catch (e) {
    console.error('All schedule fetching strategies failed:', e);
    return { games: [], updatedAt: null, source: 'direct' };
  }
}

/**
 * Aggregates games for each NHL team, calculating exact game counts,
 * back-to-backs, off-nights, home/away splits, and sorts descending.
 */
export function aggregateTeamsSchedule(
  allGames: NHLGame[],
  startUtcMs: number,
  endUtcMs: number,
  userTimezone: string = DEFAULT_TIMEZONE
): GroupedTeamsByGameCount[] {
  // 1. Keep only countable regular-season games and build NHL slate counts per Eastern Time day
  const countableGames = allGames.filter(isCountableRegularSeasonGame);
  const slateCounts = buildNhlSlateCounts(countableGames);

  // Filter games within the exact UTC millisecond window
  const filteredGames = countableGames.filter((game) =>
    isGameInUtcWindow(game.startTimeUTC, startUtcMs, endUtcMs)
  );

  // 2. Initialize map for all 32 NHL teams
  const teamStatsMap = new Map<string, TeamScheduleStats>();

  Object.values(NHL_TEAMS).forEach((team) => {
    teamStatsMap.set(team.abbrev, {
      team,
      gameCount: 0,
      homeGamesCount: 0,
      awayGamesCount: 0,
      b2bCount: 0,
      offNightGamesCount: 0,
      games: [],
    });
  });

  // 3. Process each game and assign to both teams
  filteredGames.forEach((game) => {
    const awayAbbrev = game.awayTeam?.abbrev;
    const homeAbbrev = game.homeTeam?.abbrev;

    if (!awayAbbrev || !homeAbbrev) return;

    const timeInfo = formatGameTimeInTz(game.startTimeUTC, userTimezone);
    const nhlDateKey = getNhlGameDateKey(game.startTimeUTC);
    const offNight = (slateCounts.get(nhlDateKey) ?? 99) <= OFF_NIGHT_MAX_SLATE_GAMES;

    // Away Team
    const awayStats = teamStatsMap.get(awayAbbrev) || {
      team: getTeamInfo(awayAbbrev, game.awayTeam?.placeName?.default),
      gameCount: 0,
      homeGamesCount: 0,
      awayGamesCount: 0,
      b2bCount: 0,
      offNightGamesCount: 0,
      games: [],
    };
    if (!teamStatsMap.has(awayAbbrev)) teamStatsMap.set(awayAbbrev, awayStats);

    const awayGameEntry: TeamGameInWindow = {
      gameId: game.id,
      game,
      startTimeUTC: game.startTimeUTC,
      localTimeFormatted: timeInfo.formattedTime,
      localDateFormatted: timeInfo.formattedDate,
      dayOfWeekCzech: timeInfo.dayAbbrev,
      isHome: false,
      opponentAbbrev: homeAbbrev,
      opponentName: game.homeTeam?.commonName?.default 
        ? `${game.homeTeam?.placeName?.default || ''} ${game.homeTeam.commonName.default}`.trim()
        : homeAbbrev,
      opponentLogo: game.homeTeam?.logo || `https://assets.nhle.com/logos/nhl/svg/${homeAbbrev}_light.svg`,
      isOffNight: offNight,
      isBackToBack: false, // will calculate below
    };
    awayStats.games.push(awayGameEntry);
    awayStats.gameCount += 1;
    awayStats.awayGamesCount += 1;
    if (offNight) awayStats.offNightGamesCount += 1;

    // Home Team
    const homeStats = teamStatsMap.get(homeAbbrev) || {
      team: getTeamInfo(homeAbbrev, game.homeTeam?.placeName?.default),
      gameCount: 0,
      homeGamesCount: 0,
      awayGamesCount: 0,
      b2bCount: 0,
      offNightGamesCount: 0,
      games: [],
    };
    if (!teamStatsMap.has(homeAbbrev)) teamStatsMap.set(homeAbbrev, homeStats);

    const homeGameEntry: TeamGameInWindow = {
      gameId: game.id,
      game,
      startTimeUTC: game.startTimeUTC,
      localTimeFormatted: timeInfo.formattedTime,
      localDateFormatted: timeInfo.formattedDate,
      dayOfWeekCzech: timeInfo.dayAbbrev,
      isHome: true,
      opponentAbbrev: awayAbbrev,
      opponentName: game.awayTeam?.commonName?.default 
        ? `${game.awayTeam?.placeName?.default || ''} ${game.awayTeam.commonName.default}`.trim()
        : awayAbbrev,
      opponentLogo: game.awayTeam?.logo || `https://assets.nhle.com/logos/nhl/svg/${awayAbbrev}_light.svg`,
      isOffNight: offNight,
      isBackToBack: false, // will calculate below
    };
    homeStats.games.push(homeGameEntry);
    homeStats.gameCount += 1;
    homeStats.homeGamesCount += 1;
    if (offNight) homeStats.offNightGamesCount += 1;
  });

  // 4. Calculate Back-to-Back (B2B) for each team using NHL slate calendar day (America/New_York)
  teamStatsMap.forEach((stats) => {
    // Sort games chronologically
    stats.games.sort((a, b) => 
      new Date(a.startTimeUTC).getTime() - new Date(b.startTimeUTC).getTime()
    );

    let b2bMatches = 0;
    for (let i = 0; i < stats.games.length; i++) {
      const curr = stats.games[i];
      const currDay = dayjs(getNhlGameDateKey(curr.startTimeUTC));

      // Check with previous game
      if (i > 0) {
        const prev = stats.games[i - 1];
        const prevDay = dayjs(getNhlGameDateKey(prev.startTimeUTC));
        const diffDays = currDay.diff(prevDay, 'day');
        if (diffDays === 1) {
          curr.isBackToBack = true;
          curr.b2bType = 'second';
        }
      }

      // Check with next game
      if (i < stats.games.length - 1) {
        const next = stats.games[i + 1];
        const nextDay = dayjs(getNhlGameDateKey(next.startTimeUTC));
        const diffDays = nextDay.diff(currDay, 'day');
        if (diffDays === 1) {
          curr.isBackToBack = true;
          curr.b2bType = curr.b2bType === 'second' ? 'both' : 'first';
          b2bMatches += 1;
        }
      }
    }
    stats.b2bCount = b2bMatches;
  });

  // 5. Group teams by gameCount
  const groupsMap = new Map<number, TeamScheduleStats[]>();

  teamStatsMap.forEach((stats) => {
    const list = groupsMap.get(stats.gameCount) || [];
    list.push(stats);
    groupsMap.set(stats.gameCount, list);
  });

  // 6. Sort groups descending by gameCount (e.g. highest number of games first)
  const sortedGameCounts = Array.from(groupsMap.keys()).sort((a, b) => b - a);

  const result: GroupedTeamsByGameCount[] = sortedGameCounts.map((count) => {
    const teamsInGroup = groupsMap.get(count) || [];
    // Sort teams alphabetically by city/fullName for neat presentation
    teamsInGroup.sort((a, b) => a.team.fullName.localeCompare(b.team.fullName, 'cs'));
    return {
      gameCount: count,
      teams: teamsInGroup,
    };
  });

  return result;
}
