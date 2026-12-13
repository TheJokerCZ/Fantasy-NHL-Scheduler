import { FirestorePlayer } from './types';

/**
 * Calculates a dynamic Fantasy Form Score between 0 and 100
 * Combines full-season baseline (40%) with high-leverage recent 5-game form (60%).
 */
export function calculateFantasyFormScore(
  player: Pick<FirestorePlayer, 'positionCode' | 'stats' | 'recentForm'>
): { score: number; tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' } {
  const { positionCode, stats, recentForm } = player;

  if (positionCode === 'G') {
    return calculateGoalieScore(stats, recentForm);
  }

  return calculateSkaterScore(positionCode, stats, recentForm);
}

function calculateSkaterScore(
  position: 'C' | 'L' | 'R' | 'D',
  stats: FirestorePlayer['stats'],
  recentForm: FirestorePlayer['recentForm']
): { score: number; tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' } {
  const gp = Math.max(stats.gamesPlayed || 1, 1);
  const ppg = (stats.points || 0) / gp;
  const gpg = (stats.goals || 0) / gp;
  const spg = (stats.shots || 0) / gp;
  const ppgSpecial = (stats.powerPlayPoints || 0) / gp;

  // Convert avgTimeOnIce "MM:SS" or numeric seconds to minutes
  let toiMinutes = 15;
  if (typeof stats.avgTimeOnIcePerGame === 'string' && stats.avgTimeOnIcePerGame.includes(':')) {
    const parts = stats.avgTimeOnIcePerGame.split(':');
    if (parts.length === 2) {
      toiMinutes = (parseInt(parts[0], 10) || 15) + (parseInt(parts[1], 10) || 0) / 60;
    }
  } else if (typeof (stats.avgTimeOnIcePerGame as any) === 'number') {
    const num = stats.avgTimeOnIcePerGame as any as number;
    toiMinutes = num > 60 ? num / 60 : num;
  }

  // 1. Season Baseline (0 to 100 points scale)
  // Elite benchmarks: PPG >= 1.25, GPG >= 0.55, SOG/G >= 3.5, TOI >= 21m (F) or 24m (D)
  const isDefense = position === 'D';
  const targetPpg = isDefense ? 0.85 : 1.25;
  const targetToi = isDefense ? 24 : 21;

  const ppgRatio = Math.min(ppg / targetPpg, 1.2);
  const gpgRatio = Math.min(gpg / (isDefense ? 0.25 : 0.5), 1.2);
  const sogRatio = Math.min(spg / 3.5, 1.2);
  const toiRatio = Math.min(toiMinutes / targetToi, 1.15);
  const ppRatio = Math.min(ppgSpecial / 0.4, 1.2);

  const seasonScore = (
    ppgRatio * 45 +
    gpgRatio * 20 +
    sogRatio * 15 +
    toiRatio * 10 +
    ppRatio * 10
  ); // Max ~ 100

  // 2. Recent 5 Games Form Score (0 to 100 points scale)
  const l5Games = Math.max(recentForm.gamesCount || 0, 1);
  const l5Ppg = (recentForm.points || 0) / l5Games;
  const l5Gpg = (recentForm.goals || 0) / l5Games;
  const l5Spg = (recentForm.shots || 0) / l5Games;

  const l5PpgRatio = Math.min(l5Ppg / targetPpg, 1.4);
  const l5GpgRatio = Math.min(l5Gpg / (isDefense ? 0.3 : 0.6), 1.4);
  const l5SogRatio = Math.min(l5Spg / 3.5, 1.3);

  const formScore = (
    l5PpgRatio * 55 +
    l5GpgRatio * 25 +
    l5SogRatio * 20
  );

  // 3. Blended Score: 40% Season Baseline + 60% Recent Form
  // If player has played very few games in L5, fall back more to season
  const formWeight = recentForm.gamesCount >= 3 ? 0.60 : 0.25;
  const seasonWeight = 1 - formWeight;

  let rawScore = Math.round(seasonScore * seasonWeight + formScore * formWeight);

  // Defensemen positional boost for parity with forwards in fantasy
  if (isDefense) {
    rawScore = Math.round(rawScore * 1.08);
  }

  // Clamp within [10, 99]
  const finalScore = Math.min(Math.max(rawScore, 12), 99);

  let tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' = 'COLD';
  if (finalScore >= 88) tier = 'ELITE';
  else if (finalScore >= 78) tier = 'HOT';
  else if (finalScore >= 64) tier = 'SOLID';

  return { score: finalScore, tier };
}

function calculateGoalieScore(
  stats: FirestorePlayer['stats'],
  recentForm: FirestorePlayer['recentForm']
): { score: number; tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' } {
  const svPct = stats.savePctg ?? 0.905;
  const gaa = stats.goalsAgainstAvg ?? 2.85;
  const gp = Math.max(stats.gamesPlayed || 1, 1);
  const winRate = (stats.wins || 0) / gp;

  // Save percentage component: 0.920+ is elite, 0.890 is poor
  const svRatio = Math.min(Math.max((svPct - 0.880) / (0.925 - 0.880), 0), 1.2);
  // GAA component: 2.20 is elite, 3.50 is poor
  const gaaRatio = Math.min(Math.max((3.50 - gaa) / (3.50 - 2.20), 0), 1.2);
  // Win rate component
  const winRatio = Math.min(winRate / 0.65, 1.2);

  const rawScore = Math.round(svRatio * 45 + gaaRatio * 35 + winRatio * 20);
  const finalScore = Math.min(Math.max(rawScore, 15), 98);

  let tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' = 'COLD';
  if (finalScore >= 88) tier = 'ELITE';
  else if (finalScore >= 78) tier = 'HOT';
  else if (finalScore >= 64) tier = 'SOLID';

  return { score: finalScore, tier };
}
