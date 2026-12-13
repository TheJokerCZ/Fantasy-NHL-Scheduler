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
  isOffNightInTz, 
  DEFAULT_TIMEZONE,
  dayjs
} from '../lib/dateUtils';

interface FetchScheduleParams {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

let staticSchedulePromise: Promise<NHLGame[]> | null = null;

async function fetchStaticSchedule(): Promise<NHLGame[]> {
  if (!staticSchedulePromise) {
    staticSchedulePromise = fetch('/data/nhl-schedule.json')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        return (data.games as NHLGame[]) || [];
      })
      .catch((err) => {
        staticSchedulePromise = null;
        throw err;
      });
  }
  return staticSchedulePromise;
}

export async function fetchScheduleRange(params: FetchScheduleParams): Promise<NHLGame[]> {
  const { startDate, endDate } = params;

  try {
    const res = await fetch(`/api/nhl/schedule?startDate=${startDate}&endDate=${endDate}`);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      return (data.games as NHLGame[]) || [];
    }
  } catch (err) {
    console.warn('Backend proxy fetch failed, falling back to cached dataset:', err);
  }

  // Fallback 1: Pre-synced static NHL season schedule served from same origin
  try {
    const allStaticGames = await fetchStaticSchedule();
    const minMs = dayjs.utc(startDate).subtract(1, 'day').startOf('day').valueOf();
    const maxMs = dayjs.utc(endDate).add(1, 'day').endOf('day').valueOf();
    const inRange = allStaticGames.filter((g) => {
      const t = new Date(g.startTimeUTC).getTime();
      return t >= minMs && t <= maxMs;
    });
    if (inRange.length > 0 || allStaticGames.length > 0) {
      return inRange;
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

    return Array.from(gamesMap.values());
  } catch (e) {
    console.error('All schedule fetching strategies failed:', e);
    return [];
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
  // 1. Filter games within the exact UTC millisecond window
  const filteredGames = allGames.filter((game) => 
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
    const offNight = isOffNightInTz(game.startTimeUTC, userTimezone);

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

  // 4. Calculate Back-to-Back (B2B) for each team
  teamStatsMap.forEach((stats) => {
    // Sort games chronologically
    stats.games.sort((a, b) => 
      new Date(a.startTimeUTC).getTime() - new Date(b.startTimeUTC).getTime()
    );

    let b2bMatches = 0;
    for (let i = 0; i < stats.games.length; i++) {
      const curr = stats.games[i];
      const currDay = dayjs.utc(curr.startTimeUTC).tz(userTimezone).startOf('day');

      // Check with previous game
      if (i > 0) {
        const prev = stats.games[i - 1];
        const prevDay = dayjs.utc(prev.startTimeUTC).tz(userTimezone).startOf('day');
        const diffDays = currDay.diff(prevDay, 'day');
        if (diffDays === 1) {
          curr.isBackToBack = true;
          curr.b2bType = 'second';
        }
      }

      // Check with next game
      if (i < stats.games.length - 1) {
        const next = stats.games[i + 1];
        const nextDay = dayjs.utc(next.startTimeUTC).tz(userTimezone).startOf('day');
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
