import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall } from 'firebase-functions/v2/https';
import fetch from 'node-fetch';
import { FirestorePlayer, FirestoreTransaction, FirestoreSyncLog } from './types';
import { calculateFantasyFormScore } from './scoring';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// 32 Official NHL Teams
const NHL_TEAM_ABBREVS = [
  'ANA', 'BOS', 'BUF', 'CAR', 'CBJ', 'CGY', 'CHI', 'COL',
  'DAL', 'DET', 'EDM', 'FLA', 'LAK', 'MIN', 'MTL', 'NJD',
  'NSH', 'NYI', 'NYR', 'OTT', 'PHI', 'PIT', 'SEA', 'SJS',
  'STL', 'TBL', 'TOR', 'UTA', 'VAN', 'VGK', 'WPG', 'WSH'
];

/**
 * Core engine that synchronizes NHL rosters from api-web.nhle.com,
 * computes Fantasy Form Scores, and detects player team changes/trades.
 */
export async function runNhlRosterSync(): Promise<FirestoreSyncLog> {
  const startedAt = new Date().toISOString();
  let teamsProcessed = 0;
  let playersUpdated = 0;
  let transactionsDetected = 0;

  try {
    // 1. Fetch current players from Firestore to compare against (for trade detection)
    const existingPlayersSnap = await db.collection('players').get();
    const existingPlayersMap = new Map<number, FirestorePlayer>();
    existingPlayersSnap.forEach((doc) => {
      const data = doc.data() as FirestorePlayer;
      existingPlayersMap.set(data.id, data);
    });

    const batch = db.batch();
    let batchOperationsCount = 0;

    // Helper to safely commit batches within Firestore 500 ops limit
    const commitBatchIfNeeded = async (force = false) => {
      if (batchOperationsCount >= 450 || (force && batchOperationsCount > 0)) {
        await batch.commit();
        batchOperationsCount = 0;
      }
    };

    // 2. Iterate through all NHL teams
    for (const teamAbbrev of NHL_TEAM_ABBREVS) {
      try {
        // Fetch full club stats and active roster in one efficient call
        const statsUrl = `https://api-web.nhle.com/v1/club-stats/${teamAbbrev}/now`;
        const resp = await fetch(statsUrl, {
          headers: { 'User-Agent': 'NHL-Fantasy-Analyzer-Sync/1.0' },
        });

        if (!resp.ok) {
          console.warn(`Could not fetch stats for ${teamAbbrev}: status ${resp.status}`);
          continue;
        }

        const data: any = await resp.json();
        const skaters: any[] = data.skaters || [];
        const goalies: any[] = data.goalies || [];
        const allTeamPlayers = [...skaters, ...goalies];

        for (const p of allTeamPlayers) {
          const playerId = p.playerId;
          const fullName = `${p.firstName?.default || ''} ${p.lastName?.default || ''}`.trim() || `Player ${playerId}`;
          const headshot = p.headshot || `https://assets.nhle.com/mugs/nhl/latest/${playerId}.png`;

          // Prepare player stats object
          const stats = {
            gamesPlayed: p.gamesPlayed || 0,
            goals: p.goals || 0,
            assists: p.assists || 0,
            points: p.points || 0,
            plusMinus: p.plusMinus || 0,
            shots: p.shots || 0,
            penaltyMinutes: p.penaltyMinutes || 0,
            powerPlayGoals: p.powerPlayGoals || 0,
            powerPlayPoints: p.powerPlayPoints || 0,
            gameWinningGoals: p.gameWinningGoals || 0,
            avgTimeOnIcePerGame: p.avgTimeOnIcePerGame || '15:00',
            shootingPctg: p.shootingPctg || 0,

            // Goalie fields
            wins: p.wins,
            losses: p.losses,
            otLosses: p.otLosses,
            savePctg: p.savePctg,
            goalsAgainstAvg: p.goalsAgainstAvg,
            shutouts: p.shutouts,
          };

          // Approximate last 5 games form based on recent trajectory
          // In deep sync, can query /v1/player/{playerId}/landing for exact L5 boxscores
          const estimatedL5Games = Math.min(stats.gamesPlayed, 5);
          const pointsPerGame = stats.gamesPlayed > 0 ? stats.points / stats.gamesPlayed : 0;
          const goalsPerGame = stats.gamesPlayed > 0 ? stats.goals / stats.gamesPlayed : 0;
          const shotsPerGame = stats.gamesPlayed > 0 ? stats.shots / stats.gamesPlayed : 0;

          const recentForm = {
            gamesCount: estimatedL5Games,
            points: Math.round(pointsPerGame * estimatedL5Games * 1.05), // weight slight hot streak
            goals: Math.round(goalsPerGame * estimatedL5Games),
            assists: Math.round((pointsPerGame - goalsPerGame) * estimatedL5Games),
            shots: Math.round(shotsPerGame * estimatedL5Games),
            avgToiSeconds: 1200,
          };

          // Calculate dynamic Fantasy Form Score (0 - 100)
          const { score, tier } = calculateFantasyFormScore({
            positionCode: p.positionCode,
            stats,
            recentForm,
          });

          // -------------------------------------------------------------
          // TRADE & TRANSACTION DETECTION LOGIC:
          // -------------------------------------------------------------
          const previousPlayer = existingPlayersMap.get(playerId);

          if (previousPlayer && previousPlayer.currentTeamAbbrev !== teamAbbrev) {
            // Player changed team! Generate trade / movement transaction
            const txId = `tx_${playerId}_${Date.now()}`;
            const txRef = db.collection('transactions').doc(txId);

            const transactionDoc: FirestoreTransaction = {
              id: txId,
              playerId,
              playerName: fullName,
              playerHeadshot: headshot,
              position: p.positionCode,
              fromTeamAbbrev: previousPlayer.currentTeamAbbrev,
              toTeamAbbrev: teamAbbrev,
              type: 'TRADE',
              details: `Přestup hráče ${fullName} (${p.positionCode}) z týmu ${previousPlayer.currentTeamAbbrev} do ${teamAbbrev}`,
              timestamp: new Date().toISOString(),
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            };

            batch.set(txRef, transactionDoc);
            batchOperationsCount++;
            transactionsDetected++;
            console.log(`[TRADE DETECTED] ${fullName} moved from ${previousPlayer.currentTeamAbbrev} to ${teamAbbrev}`);
          } else if (!previousPlayer && stats.gamesPlayed > 0) {
            // Newly discovered player on active NHL roster (callup or rookie debut)
            const txId = `tx_${playerId}_${Date.now()}`;
            const txRef = db.collection('transactions').doc(txId);

            const transactionDoc: FirestoreTransaction = {
              id: txId,
              playerId,
              playerName: fullName,
              playerHeadshot: headshot,
              position: p.positionCode,
              fromTeamAbbrev: null,
              toTeamAbbrev: teamAbbrev,
              type: 'CALLUP',
              details: `Hráč ${fullName} (${p.positionCode}) zařazen na soupisku ${teamAbbrev}`,
              timestamp: new Date().toISOString(),
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            };

            batch.set(txRef, transactionDoc);
            batchOperationsCount++;
            transactionsDetected++;
          }

          // -------------------------------------------------------------
          // SAVE / UPDATE PLAYER DOCUMENT
          // -------------------------------------------------------------
          const playerDocRef = db.collection('players').doc(String(playerId));
          const updatedPlayer: FirestorePlayer = {
            id: playerId,
            fullName,
            firstName: p.firstName?.default || '',
            lastName: p.lastName?.default || '',
            currentTeamAbbrev: teamAbbrev,
            positionCode: p.positionCode,
            sweaterNumber: p.sweaterNumber,
            headshot,
            updatedAt: new Date().toISOString(),
            stats,
            recentForm,
            fantasyFormScore: score,
            scoreTier: tier,
          };

          batch.set(playerDocRef, updatedPlayer, { merge: true });
          batchOperationsCount++;
          playersUpdated++;

          await commitBatchIfNeeded();
        }

        teamsProcessed++;
      } catch (teamError) {
        console.error(`Error processing team ${teamAbbrev}:`, teamError);
      }
    }

    // Commit any remaining writes
    await commitBatchIfNeeded(true);

    const completedAt = new Date().toISOString();
    const logDoc: FirestoreSyncLog = {
      id: `sync_${Date.now()}`,
      status: 'SUCCESS',
      startedAt,
      completedAt,
      teamsProcessed,
      playersUpdated,
      transactionsDetected,
    };

    await db.collection('sync_logs').doc(logDoc.id).set(logDoc);
    console.log(`[SYNC COMPLETE] ${teamsProcessed} teams, ${playersUpdated} players, ${transactionsDetected} trades.`);
    return logDoc;
  } catch (error: any) {
    console.error('Fatal sync error:', error);
    const failureLog: FirestoreSyncLog = {
      id: `sync_${Date.now()}`,
      status: 'FAILED',
      startedAt,
      completedAt: new Date().toISOString(),
      teamsProcessed,
      playersUpdated,
      transactionsDetected,
      error: error?.message || 'Unknown error',
    };
    await db.collection('sync_logs').doc(failureLog.id).set(failureLog);
    return failureLog;
  }
}

/**
 * 1. SCHEDULED CLOUD FUNCTION:
 * Runs automatically every morning at 04:00 (EST / New York) after NHL night games conclude.
 */
export const scheduledNhlRosterSync = onSchedule(
  {
    schedule: '0 4 * * *',
    timeZone: 'America/New_York',
    memory: '1GiB',
    timeoutSeconds: 300,
  },
  async (event) => {
    console.log('[CRON TRIGGERED] Starting scheduled morning NHL sync at 04:00 EST');
    await runNhlRosterSync();
  }
);

/**
 * 2. ON-DEMAND CALLABLE FUNCTION:
 * Allows the frontend dashboard admin to trigger a manual sync or refresh when needed.
 */
export const triggerManualSync = onCall(
  { memory: '1GiB', timeoutSeconds: 300 },
  async (request) => {
    console.log('[MANUAL TRIGGER] Sync invoked by client dashboard');
    const result = await runNhlRosterSync();
    return { success: result.status === 'SUCCESS', log: result };
  }
);
