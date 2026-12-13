import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'public', 'data');

const NHL_TEAM_ABBREVS = [
  'ANA', 'BOS', 'BUF', 'CAR', 'CBJ', 'CGY', 'CHI', 'COL',
  'DAL', 'DET', 'EDM', 'FLA', 'LAK', 'MIN', 'MTL', 'NJD',
  'NSH', 'NYI', 'NYR', 'OTT', 'PHI', 'PIT', 'SEA', 'SJS',
  'STL', 'TBL', 'TOR', 'UTA', 'VAN', 'VGK', 'WPG', 'WSH',
];

const FETCH_HEADERS = {
  'User-Agent': 'NHL-Fantasy-Scheduler-Sync/1.0',
  Accept: 'application/json',
};

function compactTeam(team) {
  if (!team) return null;
  return {
    id: team.id,
    abbrev: team.abbrev,
    commonName: team.commonName,
    placeName: team.placeName,
    logo: team.logo,
    darkLogo: team.darkLogo,
    ...(typeof team.score === 'number' ? { score: team.score } : {}),
  };
}

function compactGame(game) {
  return {
    id: game.id,
    season: game.season,
    gameType: game.gameType,
    startTimeUTC: game.startTimeUTC,
    gameState: game.gameState,
    gameScheduleState: game.gameScheduleState,
    venue: game.venue,
    awayTeam: compactTeam(game.awayTeam),
    homeTeam: compactTeam(game.homeTeam),
  };
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: FETCH_HEADERS });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function syncSchedule() {
  // Cover full 2026-27 season (pre-season, regular season, and early playoffs window)
  const start = new Date('2026-09-14T00:00:00Z');
  const end = new Date('2027-06-15T00:00:00Z');
  const dates = [];

  for (let cur = new Date(start); cur <= end; cur.setUTCDate(cur.getUTCDate() + 7)) {
    dates.push(cur.toISOString().slice(0, 10));
  }

  const gamesMap = new Map();
  const BATCH_SIZE = 6;

  for (let i = 0; i < dates.length; i += BATCH_SIZE) {
    const batch = dates.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map((d) => fetchJson(`https://api-web.nhle.com/v1/schedule/${d}`))
    );

    for (const result of results) {
      if (result.status !== 'fulfilled') continue;
      for (const gw of result.value.gameWeek || []) {
        for (const game of gw.games || []) {
          if (game?.id && game?.startTimeUTC) {
            gamesMap.set(game.id, compactGame(game));
          }
        }
      }
    }
  }

  const games = Array.from(gamesMap.values()).sort(
    (a, b) => new Date(a.startTimeUTC).getTime() - new Date(b.startTimeUTC).getTime()
  );

  return {
    updatedAt: new Date().toISOString(),
    totalGames: games.length,
    games,
  };
}

async function syncRosters() {
  const teams = {};
  const BATCH_SIZE = 6;

  for (let i = 0; i < NHL_TEAM_ABBREVS.length; i += BATCH_SIZE) {
    const batch = NHL_TEAM_ABBREVS.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async (abbrev) => {
        const data = await fetchJson(`https://api-web.nhle.com/v1/club-stats/${abbrev}/now`);
        return { abbrev, skaters: data.skaters || [], goalies: data.goalies || [] };
      })
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { abbrev, skaters, goalies } = result.value;
        teams[abbrev] = { skaters, goalies };
      }
    }
  }

  return {
    updatedAt: new Date().toISOString(),
    teamsCount: Object.keys(teams).length,
    teams,
  };
}

async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  console.log('Syncing 2026-27 NHL schedule...');
  const schedulePayload = await syncSchedule();
  const schedulePath = path.join(OUTPUT_DIR, 'nhl-schedule.json');
  await fs.writeFile(schedulePath, JSON.stringify(schedulePayload));
  console.log(`Saved ${schedulePayload.totalGames} games to ${schedulePath}`);

  console.log('Syncing 32 NHL team rosters & stats...');
  const rostersPayload = await syncRosters();
  const rostersPath = path.join(OUTPUT_DIR, 'nhl-rosters.json');
  await fs.writeFile(rostersPath, JSON.stringify(rostersPayload));
  console.log(`Saved ${rostersPayload.teamsCount} teams to ${rostersPath}`);
}

main().catch((err) => {
  console.error('NHL data sync failed:', err);
  process.exit(1);
});
