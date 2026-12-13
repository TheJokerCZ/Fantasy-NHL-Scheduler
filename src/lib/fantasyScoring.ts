import { FantasyPlayer } from '../types/fantasy';

/**
 * Parses and formats Time On Ice (TOI) whether given as number (seconds/minutes) or string (MM:SS)
 */
export function parseToi(toiRaw: any): { formatted: string; minutes: number } {
  if (toiRaw == null) {
    return { formatted: '15:00', minutes: 15 };
  }

  if (typeof toiRaw === 'number') {
    let totalSeconds = toiRaw;
    if (totalSeconds < 60 && totalSeconds > 0) {
      // Decimal minutes like 19.5
      totalSeconds = Math.round(totalSeconds * 60);
    }
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.round(totalSeconds % 60);
    const formatted = `${mins}:${String(secs).padStart(2, '0')}`;
    const minutes = mins + secs / 60;
    return { formatted, minutes };
  }

  if (typeof toiRaw === 'string') {
    if (toiRaw.includes(':')) {
      const parts = toiRaw.split(':');
      const mins = parseInt(parts[0], 10) || 0;
      const secs = parseInt(parts[1], 10) || 0;
      return { formatted: toiRaw, minutes: mins + secs / 60 };
    }
    const num = parseFloat(toiRaw);
    if (!isNaN(num)) {
      return parseToi(num);
    }
  }

  return { formatted: '15:00', minutes: 15 };
}

/**
 * Calculates a dynamic Fantasy Form Score between 0 and 100
 * Mirrors the Firebase Cloud Functions backend algorithm.
 */
export function calculatePlayerScore(
  positionCode: 'C' | 'L' | 'R' | 'D' | 'G',
  stats: FantasyPlayer['stats'],
  recentForm?: FantasyPlayer['recentForm']
): { score: number; tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' } {
  if (positionCode === 'G') {
    const svPct = stats.savePctg ?? 0.905;
    const gaa = stats.goalsAgainstAvg ?? 2.85;
    const gp = Math.max(stats.gamesPlayed || 1, 1);
    const winRate = (stats.wins || 0) / gp;

    const svRatio = Math.min(Math.max((svPct - 0.880) / (0.925 - 0.880), 0), 1.2);
    const gaaRatio = Math.min(Math.max((3.50 - gaa) / (3.50 - 2.20), 0), 1.2);
    const winRatio = Math.min(winRate / 0.65, 1.2);

    const rawScore = Math.round(svRatio * 45 + gaaRatio * 35 + winRatio * 20);
    const finalScore = Math.min(Math.max(rawScore, 15), 98);

    let tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' = 'COLD';
    if (finalScore >= 88) tier = 'ELITE';
    else if (finalScore >= 78) tier = 'HOT';
    else if (finalScore >= 64) tier = 'SOLID';

    return { score: finalScore, tier };
  }

  // Skater logic
  const gp = Math.max(stats.gamesPlayed || 1, 1);
  const ppg = (stats.points || 0) / gp;
  const gpg = (stats.goals || 0) / gp;
  const spg = (stats.shots || 0) / gp;
  const ppgSpecial = (stats.powerPlayPoints || 0) / gp;

  const toiInfo = parseToi(stats.avgTimeOnIcePerGame);
  const toiMinutes = toiInfo.minutes;

  const isDefense = positionCode === 'D';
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
  );

  const l5Games = recentForm?.gamesCount || Math.min(gp, 5);
  const l5Ppg = recentForm ? recentForm.points / Math.max(l5Games, 1) : ppg * 1.05;
  const l5Gpg = recentForm ? recentForm.goals / Math.max(l5Games, 1) : gpg;
  const l5Spg = recentForm ? recentForm.shots / Math.max(l5Games, 1) : spg;

  const l5PpgRatio = Math.min(l5Ppg / targetPpg, 1.4);
  const l5GpgRatio = Math.min(l5Gpg / (isDefense ? 0.3 : 0.6), 1.4);
  const l5SogRatio = Math.min(l5Spg / 3.5, 1.3);

  const formScore = (
    l5PpgRatio * 55 +
    l5GpgRatio * 25 +
    l5SogRatio * 20
  );

  let rawScore = Math.round(seasonScore * 0.40 + formScore * 0.60);

  if (isDefense) {
    rawScore = Math.round(rawScore * 1.08);
  }

  const finalScore = Math.min(Math.max(rawScore, 14), 99);

  let tier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD' = 'COLD';
  if (finalScore >= 88) tier = 'ELITE';
  else if (finalScore >= 78) tier = 'HOT';
  else if (finalScore >= 64) tier = 'SOLID';

  return { score: finalScore, tier };
}
