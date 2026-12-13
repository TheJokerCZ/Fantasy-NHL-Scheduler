export interface NHLTeamInfo {
  id: number;
  abbrev: string;
  name: string;
  city: string;
  fullName: string;
  conference: 'Východní' | 'Západní';
  division: 'Atlantická' | 'Metropolitní' | 'Centrální' | 'Pacifická';
  primaryColor: string;
  logo: string;
  darkLogo: string;
}

export interface NHLGameTeam {
  id: number;
  commonName?: { default: string };
  placeName?: { default: string };
  abbrev: string;
  logo?: string;
  darkLogo?: string;
  score?: number;
}

export interface NHLGame {
  id: number;
  season: number;
  gameType: number; // 1: Pre-season, 2: Regular season, 3: Playoffs
  startTimeUTC: string; // ISO string e.g. "2026-11-01T23:00:00Z"
  gameState?: string;
  gameScheduleState?: string;
  awayTeam: NHLGameTeam;
  homeTeam: NHLGameTeam;
  venue?: { default: string };
}

export interface TeamGameInWindow {
  gameId: number;
  game: NHLGame;
  startTimeUTC: string;
  localTimeFormatted: string;
  localDateFormatted: string;
  dayOfWeekCzech: string;
  isHome: boolean;
  opponentAbbrev: string;
  opponentName: string;
  opponentLogo: string;
  isOffNight: boolean; // Monday, Wednesday, Friday, Sunday
  isBackToBack: boolean; // played the day before or plays the day after
  b2bType?: 'first' | 'second' | 'both';
}

export interface TeamScheduleStats {
  team: NHLTeamInfo;
  gameCount: number;
  homeGamesCount: number;
  awayGamesCount: number;
  b2bCount: number;
  offNightGamesCount: number;
  games: TeamGameInWindow[];
}

export interface GroupedTeamsByGameCount {
  gameCount: number;
  teams: TeamScheduleStats[];
}

export interface DateFilterPreset {
  id: string;
  label: string;
  description: string;
  getRange: (now: Date, tz: string) => { start: string; end: string };
}

// All 32 official active NHL franchises
export const NHL_TEAMS: Record<string, NHLTeamInfo> = {
  ANA: {
    id: 24,
    abbrev: 'ANA',
    city: 'Anaheim',
    name: 'Ducks',
    fullName: 'Anaheim Ducks',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#F47A38',
    logo: 'https://assets.nhle.com/logos/nhl/svg/ANA_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/ANA_dark.svg',
  },
  BOS: {
    id: 6,
    abbrev: 'BOS',
    city: 'Boston',
    name: 'Bruins',
    fullName: 'Boston Bruins',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#FFB81C',
    logo: 'https://assets.nhle.com/logos/nhl/svg/BOS_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/BOS_dark.svg',
  },
  BUF: {
    id: 7,
    abbrev: 'BUF',
    city: 'Buffalo',
    name: 'Sabres',
    fullName: 'Buffalo Sabres',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#002654',
    logo: 'https://assets.nhle.com/logos/nhl/svg/BUF_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/BUF_dark.svg',
  },
  CAR: {
    id: 12,
    abbrev: 'CAR',
    city: 'Carolina',
    name: 'Hurricanes',
    fullName: 'Carolina Hurricanes',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#CC0000',
    logo: 'https://assets.nhle.com/logos/nhl/svg/CAR_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/CAR_dark.svg',
  },
  CBJ: {
    id: 29,
    abbrev: 'CBJ',
    city: 'Columbus',
    name: 'Blue Jackets',
    fullName: 'Columbus Blue Jackets',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#002654',
    logo: 'https://assets.nhle.com/logos/nhl/svg/CBJ_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/CBJ_dark.svg',
  },
  CGY: {
    id: 20,
    abbrev: 'CGY',
    city: 'Calgary',
    name: 'Flames',
    fullName: 'Calgary Flames',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#C8102E',
    logo: 'https://assets.nhle.com/logos/nhl/svg/CGY_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/CGY_dark.svg',
  },
  CHI: {
    id: 16,
    abbrev: 'CHI',
    city: 'Chicago',
    name: 'Blackhawks',
    fullName: 'Chicago Blackhawks',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#CF0A2C',
    logo: 'https://assets.nhle.com/logos/nhl/svg/CHI_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/CHI_dark.svg',
  },
  COL: {
    id: 21,
    abbrev: 'COL',
    city: 'Colorado',
    name: 'Avalanche',
    fullName: 'Colorado Avalanche',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#6F263D',
    logo: 'https://assets.nhle.com/logos/nhl/svg/COL_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/COL_dark.svg',
  },
  DAL: {
    id: 25,
    abbrev: 'DAL',
    city: 'Dallas',
    name: 'Stars',
    fullName: 'Dallas Stars',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#006847',
    logo: 'https://assets.nhle.com/logos/nhl/svg/DAL_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/DAL_dark.svg',
  },
  DET: {
    id: 17,
    abbrev: 'DET',
    city: 'Detroit',
    name: 'Red Wings',
    fullName: 'Detroit Red Wings',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#CE1126',
    logo: 'https://assets.nhle.com/logos/nhl/svg/DET_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/DET_dark.svg',
  },
  EDM: {
    id: 22,
    abbrev: 'EDM',
    city: 'Edmonton',
    name: 'Oilers',
    fullName: 'Edmonton Oilers',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#FF4C00',
    logo: 'https://assets.nhle.com/logos/nhl/svg/EDM_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/EDM_dark.svg',
  },
  FLA: {
    id: 13,
    abbrev: 'FLA',
    city: 'Florida',
    name: 'Panthers',
    fullName: 'Florida Panthers',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#041E42',
    logo: 'https://assets.nhle.com/logos/nhl/svg/FLA_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/FLA_dark.svg',
  },
  LAK: {
    id: 26,
    abbrev: 'LAK',
    city: 'Los Angeles',
    name: 'Kings',
    fullName: 'Los Angeles Kings',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#111111',
    logo: 'https://assets.nhle.com/logos/nhl/svg/LAK_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/LAK_dark.svg',
  },
  MIN: {
    id: 30,
    abbrev: 'MIN',
    city: 'Minnesota',
    name: 'Wild',
    fullName: 'Minnesota Wild',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#154734',
    logo: 'https://assets.nhle.com/logos/nhl/svg/MIN_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/MIN_dark.svg',
  },
  MTL: {
    id: 8,
    abbrev: 'MTL',
    city: 'Montréal',
    name: 'Canadiens',
    fullName: 'Montréal Canadiens',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#AF1E2D',
    logo: 'https://assets.nhle.com/logos/nhl/svg/MTL_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/MTL_dark.svg',
  },
  NJD: {
    id: 1,
    abbrev: 'NJD',
    city: 'New Jersey',
    name: 'Devils',
    fullName: 'New Jersey Devils',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#CE1126',
    logo: 'https://assets.nhle.com/logos/nhl/svg/NJD_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/NJD_dark.svg',
  },
  NSH: {
    id: 18,
    abbrev: 'NSH',
    city: 'Nashville',
    name: 'Predators',
    fullName: 'Nashville Predators',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#FFB81C',
    logo: 'https://assets.nhle.com/logos/nhl/svg/NSH_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/NSH_dark.svg',
  },
  NYI: {
    id: 2,
    abbrev: 'NYI',
    city: 'New York',
    name: 'Islanders',
    fullName: 'New York Islanders',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#00539B',
    logo: 'https://assets.nhle.com/logos/nhl/svg/NYI_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/NYI_dark.svg',
  },
  NYR: {
    id: 3,
    abbrev: 'NYR',
    city: 'New York',
    name: 'Rangers',
    fullName: 'New York Rangers',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#0038A8',
    logo: 'https://assets.nhle.com/logos/nhl/svg/NYR_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/NYR_dark.svg',
  },
  OTT: {
    id: 9,
    abbrev: 'OTT',
    city: 'Ottawa',
    name: 'Senators',
    fullName: 'Ottawa Senators',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#C52032',
    logo: 'https://assets.nhle.com/logos/nhl/svg/OTT_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/OTT_dark.svg',
  },
  PHI: {
    id: 4,
    abbrev: 'PHI',
    city: 'Philadelphia',
    name: 'Flyers',
    fullName: 'Philadelphia Flyers',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#F74902',
    logo: 'https://assets.nhle.com/logos/nhl/svg/PHI_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/PHI_dark.svg',
  },
  PIT: {
    id: 5,
    abbrev: 'PIT',
    city: 'Pittsburgh',
    name: 'Penguins',
    fullName: 'Pittsburgh Penguins',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#FCB514',
    logo: 'https://assets.nhle.com/logos/nhl/svg/PIT_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/PIT_dark.svg',
  },
  SEA: {
    id: 55,
    abbrev: 'SEA',
    city: 'Seattle',
    name: 'Kraken',
    fullName: 'Seattle Kraken',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#001628',
    logo: 'https://assets.nhle.com/logos/nhl/svg/SEA_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/SEA_dark.svg',
  },
  SJS: {
    id: 28,
    abbrev: 'SJS',
    city: 'San Jose',
    name: 'Sharks',
    fullName: 'San Jose Sharks',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#006D75',
    logo: 'https://assets.nhle.com/logos/nhl/svg/SJS_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/SJS_dark.svg',
  },
  STL: {
    id: 19,
    abbrev: 'STL',
    city: 'St. Louis',
    name: 'Blues',
    fullName: 'St. Louis Blues',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#002F87',
    logo: 'https://assets.nhle.com/logos/nhl/svg/STL_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/STL_dark.svg',
  },
  TBL: {
    id: 14,
    abbrev: 'TBL',
    city: 'Tampa Bay',
    name: 'Lightning',
    fullName: 'Tampa Bay Lightning',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#002868',
    logo: 'https://assets.nhle.com/logos/nhl/svg/TBL_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/TBL_dark.svg',
  },
  TOR: {
    id: 10,
    abbrev: 'TOR',
    city: 'Toronto',
    name: 'Maple Leafs',
    fullName: 'Toronto Maple Leafs',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#00205B',
    logo: 'https://assets.nhle.com/logos/nhl/svg/TOR_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/TOR_dark.svg',
  },
  UTA: {
    id: 59,
    abbrev: 'UTA',
    city: 'Utah',
    name: 'Hockey Club',
    fullName: 'Utah Hockey Club',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#71AFE5',
    logo: 'https://assets.nhle.com/logos/nhl/svg/UTA_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/UTA_dark.svg',
  },
  VAN: {
    id: 23,
    abbrev: 'VAN',
    city: 'Vancouver',
    name: 'Canucks',
    fullName: 'Vancouver Canucks',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#00205B',
    logo: 'https://assets.nhle.com/logos/nhl/svg/VAN_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/VAN_dark.svg',
  },
  VGK: {
    id: 54,
    abbrev: 'VGK',
    city: 'Vegas',
    name: 'Golden Knights',
    fullName: 'Vegas Golden Knights',
    conference: 'Západní',
    division: 'Pacifická',
    primaryColor: '#B4975A',
    logo: 'https://assets.nhle.com/logos/nhl/svg/VGK_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/VGK_dark.svg',
  },
  WPG: {
    id: 52,
    abbrev: 'WPG',
    city: 'Winnipeg',
    name: 'Jets',
    fullName: 'Winnipeg Jets',
    conference: 'Západní',
    division: 'Centrální',
    primaryColor: '#041E42',
    logo: 'https://assets.nhle.com/logos/nhl/svg/WPG_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/WPG_dark.svg',
  },
  WSH: {
    id: 15,
    abbrev: 'WSH',
    city: 'Washington',
    name: 'Capitals',
    fullName: 'Washington Capitals',
    conference: 'Východní',
    division: 'Metropolitní',
    primaryColor: '#041E42',
    logo: 'https://assets.nhle.com/logos/nhl/svg/WSH_light.svg',
    darkLogo: 'https://assets.nhle.com/logos/nhl/svg/WSH_dark.svg',
  },
};

// Helper to look up team info by abbreviation or fallback
export function getTeamInfo(abbrev: string, fallbackName?: string): NHLTeamInfo {
  const team = NHL_TEAMS[abbrev];
  if (team) return team;
  return {
    id: 999,
    abbrev: abbrev || 'NHL',
    city: fallbackName || abbrev || 'NHL',
    name: fallbackName || abbrev || 'Team',
    fullName: fallbackName || abbrev || 'NHL Team',
    conference: 'Východní',
    division: 'Atlantická',
    primaryColor: '#E11D48',
    logo: `https://assets.nhle.com/logos/nhl/svg/${abbrev}_light.svg`,
    darkLogo: `https://assets.nhle.com/logos/nhl/svg/${abbrev}_dark.svg`,
  };
}
