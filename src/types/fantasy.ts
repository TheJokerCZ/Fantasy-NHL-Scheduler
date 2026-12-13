export interface FantasyPlayer {
  id: number;
  fullName: string;
  firstName: string;
  lastName: string;
  currentTeamAbbrev: string;
  positionCode: 'C' | 'L' | 'R' | 'D' | 'G';
  sweaterNumber?: number;
  headshot: string;
  updatedAt?: string;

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
    avgTimeOnIcePerGame: string;
    shootingPctg?: number;

    // Goalie fields
    wins?: number;
    losses?: number;
    otLosses?: number;
    savePctg?: number;
    goalsAgainstAvg?: number;
    shutouts?: number;
  };

  recentForm: {
    gamesCount: number;
    points: number;
    goals: number;
    assists: number;
    shots: number;
    avgToiSeconds: number;
  };

  fantasyFormScore: number;
  scoreTier: 'ELITE' | 'HOT' | 'SOLID' | 'COLD';
}

export interface FantasyTransaction {
  id: string;
  playerId: number;
  playerName: string;
  playerHeadshot: string;
  position: string;
  fromTeamAbbrev: string | null;
  toTeamAbbrev: string | null;
  type: 'TRADE' | 'CALLUP' | 'WAIVER' | 'ROSTER_MOVE' | 'SIGNING';
  details: string;
  returnAssets?: string;
  salaryRetained?: string;
  season?: string;
  isOfficialVerified?: boolean;
  timestamp: string;
  dateFormatted: string;
}

export type RosterSortField =
  | 'fullName'
  | 'positionCode'
  | 'fantasyFormScore'
  | 'gamesPlayed'
  | 'goals'
  | 'assists'
  | 'points'
  | 'shots'
  | 'plusMinus'
  | 'avgTimeOnIcePerGame';

export type SortDirection = 'asc' | 'desc';
