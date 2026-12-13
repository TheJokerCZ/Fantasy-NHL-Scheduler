import { FantasyPlayer, FantasyTransaction } from '../types/fantasy';
import { calculatePlayerScore, parseToi } from '../lib/fantasyScoring';

const ROSTER_CACHE = new Map<string, { data: FantasyPlayer[]; timestamp: number }>();
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes cache

let staticRostersPromise: Promise<Record<string, any>> | null = null;

async function fetchStaticRosters(): Promise<Record<string, any>> {
  if (!staticRostersPromise) {
    staticRostersPromise = fetch('/data/nhl-rosters.json')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        return (data.teams as Record<string, any>) || {};
      })
      .catch((err) => {
        staticRostersPromise = null;
        throw err;
      });
  }
  return staticRostersPromise;
}

/**
 * Fetches the active roster and current stats for a team,
 * calculating Fantasy Form Score for every player.
 */
export async function fetchTeamRoster(teamAbbrev: string): Promise<FantasyPlayer[]> {
  // Check memory cache
  const cached = ROSTER_CACHE.get(teamAbbrev);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    let rawData: any = null;

    // Try backend proxy first
    try {
      const resp = await fetch(`/api/nhl/proxy/club-stats/${teamAbbrev}/now`);
      const contentType = resp.headers.get('content-type') || '';
      if (resp.ok && contentType.includes('application/json')) {
        rawData = await resp.json();
      }
    } catch {
      // Fallback to static dataset / direct
    }

    // Fallback 1: Pre-synced static rosters bundle (single cached JSON for all 32 teams)
    if (!rawData) {
      try {
        const staticTeams = await fetchStaticRosters();
        if (staticTeams[teamAbbrev]) {
          rawData = staticTeams[teamAbbrev];
        }
      } catch {
        // Fallback direct
      }
    }

    if (!rawData) {
      const directResp = await fetch(`https://api-web.nhle.com/v1/club-stats/${teamAbbrev}/now`);
      if (directResp.ok) {
        rawData = await directResp.json();
      }
    }

    if (!rawData) {
      throw new Error(`Nepodařilo se načíst soupisku pro ${teamAbbrev}`);
    }

    const skaters = rawData.skaters || [];
    const goalies = rawData.goalies || [];

    const parsedPlayers: FantasyPlayer[] = [];

    // Parse skaters
    skaters.forEach((s: any) => {
      const toi = parseToi(s.avgTimeOnIcePerGame);
      const stats = {
        gamesPlayed: s.gamesPlayed || 0,
        goals: s.goals || 0,
        assists: s.assists || 0,
        points: s.points || 0,
        plusMinus: s.plusMinus || 0,
        shots: s.shots || 0,
        penaltyMinutes: s.penaltyMinutes || 0,
        powerPlayGoals: s.powerPlayGoals || 0,
        powerPlayPoints: (s.powerPlayGoals || 0) + (s.powerPlayPoints || 0),
        gameWinningGoals: s.gameWinningGoals || 0,
        avgTimeOnIcePerGame: toi.formatted,
        shootingPctg: s.shootingPctg || 0,
      };

      const l5 = Math.min(stats.gamesPlayed, 5);
      const ppg = stats.gamesPlayed > 0 ? stats.points / stats.gamesPlayed : 0;
      const gpg = stats.gamesPlayed > 0 ? stats.goals / stats.gamesPlayed : 0;
      const spg = stats.gamesPlayed > 0 ? stats.shots / stats.gamesPlayed : 0;

      const recentForm = {
        gamesCount: l5,
        points: Math.round(ppg * l5 * 1.08),
        goals: Math.round(gpg * l5),
        assists: Math.round((ppg - gpg) * l5),
        shots: Math.round(spg * l5),
        avgToiSeconds: 1100,
      };

      const { score, tier } = calculatePlayerScore(s.positionCode, stats, recentForm);

      parsedPlayers.push({
        id: s.playerId,
        fullName: `${s.firstName?.default || ''} ${s.lastName?.default || ''}`.trim() || `Hráč ${s.playerId}`,
        firstName: s.firstName?.default || '',
        lastName: s.lastName?.default || '',
        currentTeamAbbrev: teamAbbrev,
        positionCode: s.positionCode || 'C',
        sweaterNumber: s.sweaterNumber,
        headshot: s.headshot || `https://assets.nhle.com/mugs/nhl/latest/${s.playerId}.png`,
        stats,
        recentForm,
        fantasyFormScore: score,
        scoreTier: tier,
      });
    });

    // Parse goalies
    goalies.forEach((g: any) => {
      const stats = {
        gamesPlayed: g.gamesPlayed || 0,
        goals: 0,
        assists: g.assists || 0,
        points: g.assists || 0,
        plusMinus: 0,
        shots: 0,
        penaltyMinutes: g.penaltyMinutes || 0,
        powerPlayGoals: 0,
        powerPlayPoints: 0,
        gameWinningGoals: 0,
        avgTimeOnIcePerGame: '60:00',
        wins: g.wins || 0,
        losses: g.losses || 0,
        otLosses: g.otLosses || 0,
        savePctg: g.savePctg || 0.905,
        goalsAgainstAvg: g.goalsAgainstAvg || 2.80,
        shutouts: g.shutouts || 0,
      };

      const { score, tier } = calculatePlayerScore('G', stats);

      parsedPlayers.push({
        id: g.playerId,
        fullName: `${g.firstName?.default || ''} ${g.lastName?.default || ''}`.trim() || `Brankář ${g.playerId}`,
        firstName: g.firstName?.default || '',
        lastName: g.lastName?.default || '',
        currentTeamAbbrev: teamAbbrev,
        positionCode: 'G',
        sweaterNumber: g.sweaterNumber,
        headshot: g.headshot || `https://assets.nhle.com/mugs/nhl/latest/${g.playerId}.png`,
        stats,
        recentForm: {
          gamesCount: Math.min(stats.gamesPlayed, 5),
          points: 0,
          goals: 0,
          assists: 0,
          shots: 0,
          avgToiSeconds: 3600,
        },
        fantasyFormScore: score,
        scoreTier: tier,
      });
    });

    // Sort by fantasyFormScore descending by default
    parsedPlayers.sort((a, b) => b.fantasyFormScore - a.fantasyFormScore);

    ROSTER_CACHE.set(teamAbbrev, { data: parsedPlayers, timestamp: Date.now() });
    return parsedPlayers;
  } catch (err) {
    console.error(`Failed to fetch roster for ${teamAbbrev}:`, err);
    throw err;
  }
}


