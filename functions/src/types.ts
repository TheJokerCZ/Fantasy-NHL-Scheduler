export interface FirestorePlayer {
  id: number;
  fullName: string;
  firstName: string;
  lastName: string;
  currentTeamAbbrev: string;
  positionCode: 'C' | 'L' | 'R' | 'D' | 'G';
  sweaterNumber?: number;
  headshot: string;
  updatedAt: string; // ISO string

  // Season statistics
  stats: {
    gamesPlayed: number;
    goals: number;
    assists: number;
    points: number;
    plusMinus: number;
    shots: number;
    penaltyMinutes: number;
    powerPlayGoals: number;
    powerPlayPoints: number;
    gameWinningGoals: number;
    avgTimeOnIcePerGame: string; // e.g. "21:30"
    shootingPctg?: number;

    // Goalie specific (if position === 'G')
    wins?: number;
    losses?: number;
    otLosses?: number;
    savePctg?: number;
    goalsAgainstAvg?: number;
    shutouts?: number;
  };

  // Recent 5-games form metrics
  recentForm: {
    gamesCount: number;
    points: number;
    goals: number;
    assists: number;
    shots: number;
    avgToiSeconds: number;
  };

  // Dynamic Fantasy Form Score (0 - 100)
  fantasyFormScore: number;
  scoreTier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD';
}

export interface FirestoreTransaction {
  id: string; // e.g. "tx_8478402_1730000000"
  playerId: number;
  playerName: string;
  playerHeadshot: string;
  position: string;
  fromTeamAbbrev: string | null; // null if called up from minor or free agent
  toTeamAbbrev: string | null;   // null if waived or moved to IR
  type: 'TRADE' | 'CALLUP' | 'WAIVER' | 'ROSTER_MOVE';
  details: string;
  timestamp: string; // ISO string
  createdAt: any; // Firestore FieldValue.serverTimestamp()
}

export interface FirestoreTeamRoster {
  teamAbbrev: string;
  lastUpdated: string;
  playerCount: number;
  forwardsCount: number;
  defenseCount: number;
  goaliesCount: number;
  playerIds: number[];
}

export interface FirestoreSyncLog {
  id: string;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  startedAt: string;
  completedAt: string;
  teamsProcessed: number;
  playersUpdated: number;
  transactionsDetected: number;
  error?: string;
}
