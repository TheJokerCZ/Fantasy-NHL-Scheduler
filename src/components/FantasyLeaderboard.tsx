import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTeamRoster } from '../services/fantasyApi';
import { FantasyPlayer } from '../types/fantasy';
import { NHL_TEAMS } from '../types/nhl';
import { 
  Flame, 
  TrendingUp, 
  Trophy, 
  Medal, 
  Target, 
  Search, 
  LayoutGrid, 
  List, 
  ArrowUpDown, 
  ChevronRight, 
  RefreshCw,
  Sparkles,
  Zap,
  Award
} from 'lucide-react';

interface FantasyLeaderboardProps {
  onSelectPlayer: (player: FantasyPlayer) => void;
}

type SortCriterion = 
  | 'points'
  | 'goals'
  | 'assists'
  | 'ppg'
  | 'recentPoints'
  | 'fantasyFormScore'
  | 'shots'
  | 'plusMinus'
  | 'wins'
  | 'savePctg'
  | 'goalsAgainstAvg'
  | 'shutouts';

type ViewMode = 'cards' | 'table';

export const FantasyLeaderboard: React.FC<FantasyLeaderboardProps> = ({ onSelectPlayer }) => {
  const [filterRole, setFilterRole] = useState<'ALL' | 'F' | 'D' | 'G'>('ALL');
  const [sortCriterion, setSortCriterion] = useState<SortCriterion>('points'); // Default: Celkový počet bodů
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [displayLimit, setDisplayLimit] = useState<number>(30);

  // All 32 active NHL teams for a true league-wide leaderboard
  const teamAbbrevs = useMemo(() => Object.keys(NHL_TEAMS), []);

  const { data: allPlayers = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['leagueTopFantasyPlayersAllTeams'],
    queryFn: async () => {
      const results = await Promise.allSettled(teamAbbrevs.map((abbrev) => fetchTeamRoster(abbrev)));
      const combined: FantasyPlayer[] = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value)) {
          combined.push(...r.value);
        }
      });
      return combined;
    },
    staleTime: 1000 * 60 * 30, // 30 mins
  });

  // Filter players by role and search query
  const filteredPlayers = useMemo(() => {
    let list = allPlayers.filter((p) => {
      if (filterRole === 'F') return ['C', 'L', 'R'].includes(p.positionCode);
      if (filterRole === 'D') return p.positionCode === 'D';
      if (filterRole === 'G') return p.positionCode === 'G';
      return true;
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) => {
        const team = NHL_TEAMS[p.currentTeamAbbrev];
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.currentTeamAbbrev.toLowerCase().includes(q) ||
          (team && team.fullName.toLowerCase().includes(q)) ||
          p.positionCode.toLowerCase().includes(q)
        );
      });
    }

    // Sort by selected criterion (Default: Celkový počet bodů descending)
    list.sort((a, b) => {
      switch (sortCriterion) {
        case 'points': {
          const diff = b.stats.points - a.stats.points;
          if (diff !== 0) return diff;
          // Tie-breakers: more goals, then more assists, then fewer games played
          const goalDiff = b.stats.goals - a.stats.goals;
          if (goalDiff !== 0) return goalDiff;
          const astDiff = b.stats.assists - a.stats.assists;
          if (astDiff !== 0) return astDiff;
          return a.stats.gamesPlayed - b.stats.gamesPlayed;
        }
        case 'goals': {
          const diff = b.stats.goals - a.stats.goals;
          if (diff !== 0) return diff;
          return b.stats.points - a.stats.points;
        }
        case 'assists': {
          const diff = b.stats.assists - a.stats.assists;
          if (diff !== 0) return diff;
          return b.stats.points - a.stats.points;
        }
        case 'ppg': {
          const ppgA = a.stats.gamesPlayed > 0 ? a.stats.points / a.stats.gamesPlayed : 0;
          const ppgB = b.stats.gamesPlayed > 0 ? b.stats.points / b.stats.gamesPlayed : 0;
          if (ppgB !== ppgA) return ppgB - ppgA;
          return b.stats.points - a.stats.points;
        }
        case 'recentPoints': {
          const diff = b.recentForm.points - a.recentForm.points;
          if (diff !== 0) return diff;
          return b.stats.points - a.stats.points;
        }
        case 'fantasyFormScore': {
          const diff = b.fantasyFormScore - a.fantasyFormScore;
          if (diff !== 0) return diff;
          return b.stats.points - a.stats.points;
        }
        case 'shots': {
          const diff = b.stats.shots - a.stats.shots;
          if (diff !== 0) return diff;
          return b.stats.points - a.stats.points;
        }
        case 'plusMinus': {
          const diff = b.stats.plusMinus - a.stats.plusMinus;
          if (diff !== 0) return diff;
          return b.stats.points - a.stats.points;
        }
        case 'wins': {
          return (b.stats.wins || 0) - (a.stats.wins || 0);
        }
        case 'savePctg': {
          return (b.stats.savePctg || 0) - (a.stats.savePctg || 0);
        }
        case 'goalsAgainstAvg': {
          // Lower GAA is better for goalies
          const gaaA = a.stats.goalsAgainstAvg || 99;
          const gaaB = b.stats.goalsAgainstAvg || 99;
          return gaaA - gaaB;
        }
        case 'shutouts': {
          return (b.stats.shutouts || 0) - (a.stats.shutouts || 0);
        }
        default:
          return b.stats.points - a.stats.points;
      }
    });

    return list;
  }, [allPlayers, filterRole, searchQuery, sortCriterion]);

  const displayedPlayers = useMemo(() => {
    return filteredPlayers.slice(0, displayLimit);
  }, [filteredPlayers, displayLimit]);

  // Top 3 players for podium spotlight (only if not searching)
  const top3Players = useMemo(() => {
    if (searchQuery.trim()) return [];
    return filteredPlayers.slice(0, 3);
  }, [filteredPlayers, searchQuery]);

  // Overall league leaders stats
  const leagueHighlights = useMemo(() => {
    if (!allPlayers.length) return null;
    const skaters = allPlayers.filter((p) => p.positionCode !== 'G');
    if (!skaters.length) return null;

    const pointsLeader = [...skaters].sort((a, b) => b.stats.points - a.stats.points)[0];
    const goalsLeader = [...skaters].sort((a, b) => b.stats.goals - a.stats.goals)[0];
    const formLeader = [...skaters].sort((a, b) => b.recentForm.points - a.recentForm.points)[0];

    return { pointsLeader, goalsLeader, formLeader };
  }, [allPlayers]);

  return (
    <div className="space-y-6">
      
      {/* Hero Header Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-black border border-zinc-800 p-5 sm:p-7 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-red-400 uppercase tracking-wider mb-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Oficiální NHL kanadské bodování & ligové statistiky</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
              Žebříček hráčů podle celkových bodů
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl leading-relaxed">
              Kompletní ligové pořadí všech 32 týmů NHL seřazené primárně podle celkového počtu bodů (PTS), doplněné o aktuální 5zápasovou formu a Fantasy Form Score.
            </p>
          </div>

          {/* Quick Refresh & Stats Counter */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-black/60 border border-zinc-800 rounded-2xl px-4 py-2.5 text-right">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Hráčů v databázi</span>
              <span className="text-lg font-mono font-black text-white tabular-nums">
                {allPlayers.length > 0 ? allPlayers.length : '...'}
              </span>
            </div>

            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 shadow-lg transition-all"
              title="Aktualizovat statistiky z NHL API"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-red-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick Highlights Strip (League Leaders) */}
        {leagueHighlights && !isLoading && (
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-zinc-800/80">
            {/* Points Leader */}
            <div 
              onClick={() => onSelectPlayer(leagueHighlights.pointsLeader)}
              className="group cursor-pointer flex items-center gap-3 p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 hover:border-amber-500/50 hover:bg-zinc-900/60 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">Lídr bodování (PTS)</div>
                <div className="font-bold text-xs text-white truncate group-hover:text-amber-300 transition-colors">
                  {leagueHighlights.pointsLeader.fullName}
                </div>
                <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                  <span className="text-white font-bold">{leagueHighlights.pointsLeader.stats.points} PTS</span>
                  <span className="text-zinc-600"> · </span>
                  <span>{leagueHighlights.pointsLeader.currentTeamAbbrev}</span>
                </div>
              </div>
            </div>

            {/* Goals Leader */}
            <div 
              onClick={() => onSelectPlayer(leagueHighlights.goalsLeader)}
              className="group cursor-pointer flex items-center gap-3 p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 hover:border-red-500/50 hover:bg-zinc-900/60 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center shrink-0">
                <Target className="w-5 h-5 text-red-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase font-bold text-red-400 tracking-wider">Nejlepší střelec (G)</div>
                <div className="font-bold text-xs text-white truncate group-hover:text-red-300 transition-colors">
                  {leagueHighlights.goalsLeader.fullName}
                </div>
                <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                  <span className="text-white font-bold">{leagueHighlights.goalsLeader.stats.goals} Gólů</span>
                  <span className="text-zinc-600"> · </span>
                  <span>{leagueHighlights.goalsLeader.currentTeamAbbrev}</span>
                </div>
              </div>
            </div>

            {/* Form Leader */}
            <div 
              onClick={() => onSelectPlayer(leagueHighlights.formLeader)}
              className="group cursor-pointer flex items-center gap-3 p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 hover:border-orange-500/50 hover:bg-zinc-900/60 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-orange-400 animate-pulse" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase font-bold text-orange-400 tracking-wider">Top forma (5z)</div>
                <div className="font-bold text-xs text-white truncate group-hover:text-orange-300 transition-colors">
                  {leagueHighlights.formLeader.fullName}
                </div>
                <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                  <span className="text-white font-bold">{leagueHighlights.formLeader.recentForm.points} B v 5z</span>
                  <span className="text-zinc-600"> · </span>
                  <span>{leagueHighlights.formLeader.currentTeamAbbrev}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Control Strip: Position Filter, Sort Selector, Search, and View Mode */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 sm:p-4 shadow-xl space-y-3.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Position Tabs */}
          <div className="flex items-center bg-black p-1 rounded-xl border border-zinc-800 w-full sm:w-auto overflow-x-auto">
            {[
              { id: 'ALL', label: 'Všichni' },
              { id: 'F', label: 'Útočníci' },
              { id: 'D', label: 'Obránci' },
              { id: 'G', label: 'Brankáři' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterRole(tab.id as any)}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex-1 sm:flex-none flex items-center justify-center ${
                  filterRole === tab.id
                    ? 'bg-red-600 text-white shadow-md shadow-red-950/60'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Controls Group: Search, Sort Dropdown & View Mode Switcher */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-56 min-w-[150px]">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Hledat hráče, tým..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] bg-black text-xs text-white placeholder-zinc-500 rounded-xl pl-9 pr-8 py-2 border border-zinc-800 focus:border-red-500 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white text-xs p-1"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort Select */}
            <div className="relative flex-1 sm:flex-none min-w-[170px]">
              <div className="flex items-center gap-1.5 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span className="text-[11px] text-zinc-400 shrink-0 hidden xs:inline">Řadit:</span>
                <select
                  value={sortCriterion}
                  onChange={(e) => setSortCriterion(e.target.value as SortCriterion)}
                  className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer w-full py-1"
                >
                  {filterRole !== 'G' ? (
                    <>
                      <option value="points" className="bg-zinc-950 text-white">Celkové body (PTS)</option>
                      <option value="goals" className="bg-zinc-950 text-white">Góly (G)</option>
                      <option value="assists" className="bg-zinc-950 text-white">Asistence (A)</option>
                      <option value="ppg" className="bg-zinc-950 text-white">Body / zápas (P/GP)</option>
                      <option value="recentPoints" className="bg-zinc-950 text-white">Forma (posledních 5 z.)</option>
                      <option value="fantasyFormScore" className="bg-zinc-950 text-white">Fantasy Form Score</option>
                      <option value="shots" className="bg-zinc-950 text-white">Střely na branku (SOG)</option>
                      <option value="plusMinus" className="bg-zinc-950 text-white">+/- bilance</option>
                    </>
                  ) : (
                    <>
                      <option value="wins" className="bg-zinc-950 text-white">Vítězství (W)</option>
                      <option value="savePctg" className="bg-zinc-950 text-white">Úspěšnost (SV%)</option>
                      <option value="goalsAgainstAvg" className="bg-zinc-950 text-white">Průměr gólů (GAA)</option>
                      <option value="shutouts" className="bg-zinc-950 text-white">Čistá konta (SO)</option>
                      <option value="fantasyFormScore" className="bg-zinc-950 text-white">Fantasy Form Score</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-black p-1 rounded-xl border border-zinc-800 shrink-0">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'cards' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white'
                }`}
                title="Karty hráčů"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white'
                }`}
                title="Tabulkový přehled"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>

        {/* Current Active Sort Banner Indicator */}
        <div className="flex items-center justify-between text-xs text-zinc-400 px-1 pt-1 border-t border-zinc-900">
          <div className="flex items-center gap-2">
            <span>Aktivní řazení:</span>
            <span className="font-bold text-white bg-zinc-900 px-2 py-0.5 rounded-md border border-zinc-800">
              {sortCriterion === 'points' && 'Celkový počet bodů (PTS)'}
              {sortCriterion === 'goals' && 'Góly (G)'}
              {sortCriterion === 'assists' && 'Asistence (A)'}
              {sortCriterion === 'ppg' && 'Průměr bodů na zápas (P/GP)'}
              {sortCriterion === 'recentPoints' && 'Forma v posledních 5 zápasech'}
              {sortCriterion === 'fantasyFormScore' && 'Fantasy Form Score (0-100)'}
              {sortCriterion === 'shots' && 'Střely na branku (SOG)'}
              {sortCriterion === 'plusMinus' && 'Statistika +/-'}
              {sortCriterion === 'wins' && 'Počet výher brankáře'}
              {sortCriterion === 'savePctg' && 'Úspěšnost zákroků'}
              {sortCriterion === 'goalsAgainstAvg' && 'Průměr inkasovaných gólů'}
              {sortCriterion === 'shutouts' && 'Čistá konta'}
            </span>
          </div>

          <div className="text-zinc-400 font-mono text-[11px] tabular-nums">
            Nalezeno {filteredPlayers.length} hráčů
          </div>
        </div>
      </div>

      {/* Top 3 Podium Cards (when viewing sorted list without active search) */}
      {top3Players.length === 3 && !isLoading && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <Medal className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Top 3 v kategorii: {sortCriterion === 'points' ? 'Celkové kanadské bodování' : 'Zvolené pořadí'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {top3Players.map((player, idx) => {
              const team = NHL_TEAMS[player.currentTeamAbbrev];
              const isFirst = idx === 0;
              const isSecond = idx === 1;
              const isThird = idx === 2;

              const medalColors = isFirst
                ? {
                    border: 'border-amber-500/50 hover:border-amber-400',
                    badgeBg: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-black',
                    glow: 'shadow-amber-500/10',
                    label: '1. MÍSTO · LÍDR',
                  }
                : isSecond
                ? {
                    border: 'border-zinc-400/40 hover:border-zinc-300',
                    badgeBg: 'bg-zinc-200 text-black',
                    glow: 'shadow-zinc-300/10',
                    label: '2. MÍSTO',
                  }
                : {
                    border: 'border-amber-700/50 hover:border-amber-600',
                    badgeBg: 'bg-amber-700 text-white',
                    glow: 'shadow-amber-700/10',
                    label: '3. MÍSTO',
                  };

              const ppg = player.stats.gamesPlayed > 0 
                ? (player.stats.points / player.stats.gamesPlayed).toFixed(2) 
                : '0.00';

              return (
                <div
                  key={player.id}
                  onClick={() => onSelectPlayer(player)}
                  className={`group cursor-pointer relative bg-gradient-to-b from-zinc-900 via-zinc-950 to-black rounded-3xl p-5 border ${medalColors.border} shadow-xl ${medalColors.glow} hover:-translate-y-1 transition-all duration-200`}
                >
                  {/* Top Row: Rank & Team Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider font-mono shadow-sm ${medalColors.badgeBg}`}>
                      {medalColors.label}
                    </span>
                    <div className="flex items-center gap-1.5 bg-black/80 border border-zinc-800 rounded-lg px-2 py-0.5">
                      {team && <img src={team.logo} alt={team.abbrev} className="w-3.5 h-3.5 object-contain" />}
                      <span className="text-[11px] font-bold text-zinc-300">{player.currentTeamAbbrev}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-[11px] font-bold text-red-400">{player.positionCode}</span>
                    </div>
                  </div>

                  {/* Player Headshot & Name */}
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="relative w-16 h-16 rounded-2xl bg-black border border-zinc-800 p-1 shrink-0 overflow-hidden shadow-md">
                      <img
                        src={player.headshot}
                        alt={player.fullName}
                        className="w-full h-full object-cover rounded-xl"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
                        }}
                      />
                      {player.sweaterNumber !== undefined && (
                        <span className="absolute bottom-1 right-1 px-1 bg-black/90 text-white font-mono text-[9px] rounded font-bold">
                          #{player.sweaterNumber}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-base font-black text-white group-hover:text-red-400 transition-colors truncate">
                        {player.fullName}
                      </h3>
                      <p className="text-xs text-zinc-400 truncate">
                        {team ? team.fullName : player.currentTeamAbbrev}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {player.stats.gamesPlayed} GP · {player.stats.avgTimeOnIcePerGame} TOI
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Highlight Stat Box */}
                  <div className="grid grid-cols-3 gap-2 p-3 bg-black/70 rounded-2xl border border-zinc-800/80 text-center mb-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Body (PTS)</span>
                      <span className="text-xl font-mono font-black text-red-400 tabular-nums">
                        {player.stats.points}
                      </span>
                      <span className="text-[9px] text-zinc-400 block font-mono">
                        {player.stats.goals}G, {player.stats.assists}A
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Tempo</span>
                      <span className="text-base font-mono font-black text-white tabular-nums mt-0.5 block">
                        {ppg}
                      </span>
                      <span className="text-[9px] text-zinc-400 block font-mono">
                        P/GP
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Forma 5z</span>
                      <div className="flex items-center justify-center gap-0.5 text-orange-400 mt-0.5 font-mono font-black text-base">
                        <Flame className="w-3.5 h-3.5 text-orange-400" />
                        <span className="tabular-nums">{player.recentForm.points} B</span>
                      </div>
                      <span className="text-[9px] text-zinc-400 block font-mono">
                        {player.recentForm.goals}G, {player.recentForm.assists}A
                      </span>
                    </div>
                  </div>

                  {/* Bottom: Fantasy Score Bar */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-zinc-400 text-[11px] font-medium">Fantasy Form Score:</span>
                    <div className="flex items-center gap-1.5">
                      <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-amber-500 to-red-500 rounded-full" 
                          style={{ width: `${Math.min(player.fantasyFormScore, 100)}%` }}
                        />
                      </div>
                      <span className="font-mono font-black text-white text-xs tabular-nums">
                        {player.fantasyFormScore}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Players Container (Cards or Table) */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
        
        {/* Loading State */}
        {isLoading ? (
          <div className="p-16 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-red-950/60 border border-red-800/80 text-red-500 animate-spin">
              <RefreshCw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Načítám oficiální statistiky ligy...</h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-md mx-auto">
                Získávám aktuální data ze všech 32 týmů NHL a řadím hráče podle celkového počtu bodů.
              </p>
            </div>
          </div>
        ) : displayedPlayers.length === 0 ? (
          <div className="p-12 text-center text-zinc-400 text-xs">
            Žádný hráč neodpovídá zvolenému filtru nebo hledání "{searchQuery}".
          </div>
        ) : viewMode === 'cards' ? (
          /* Cards Grid View - Responsive across mobile, tablet and desktop */
          <div className="p-3 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
              {displayedPlayers.map((player, idx) => {
                const team = NHL_TEAMS[player.currentTeamAbbrev];
                const isTop3 = idx < 3 && !searchQuery.trim();
                const isGoalie = player.positionCode === 'G';
                const ppg = player.stats.gamesPlayed > 0 
                  ? (player.stats.points / player.stats.gamesPlayed).toFixed(2) 
                  : '0.00';

                return (
                  <div
                    key={player.id}
                    onClick={() => onSelectPlayer(player)}
                    className={`group cursor-pointer rounded-2xl p-4 border transition-all duration-150 flex flex-col justify-between ${
                      isTop3
                        ? 'bg-zinc-900/60 border-zinc-700/80 hover:border-red-500/70 hover:bg-zinc-900'
                        : 'bg-zinc-900/30 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/60'
                    }`}
                  >
                    {/* Card Top: Rank, Headshot & Player Info */}
                    <div className="flex items-start gap-3.5 mb-3">
                      {/* Rank Badge */}
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono font-black text-xs shrink-0 ${
                        idx === 0
                          ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-black shadow-md shadow-amber-500/20'
                          : idx === 1
                          ? 'bg-zinc-300 text-black'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-black text-zinc-400 border border-zinc-800'
                      }`}>
                        #{idx + 1}
                      </div>

                      {/* Headshot */}
                      <div className="relative w-12 h-12 rounded-2xl bg-black border border-zinc-800 overflow-hidden shrink-0 shadow-inner">
                        <img
                          src={player.headshot}
                          alt={player.fullName}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
                          }}
                        />
                        {team && (
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-black/90 p-0.5 border border-zinc-800 flex items-center justify-center">
                            <img src={team.logo} alt={team.abbrev} className="w-full h-full object-contain" />
                          </div>
                        )}
                      </div>

                      {/* Player Title & Club */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-black text-sm text-white group-hover:text-red-400 transition-colors truncate">
                            {player.fullName}
                          </h4>
                        </div>

                        <div className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                          <span className="font-bold text-zinc-300">{player.currentTeamAbbrev}</span>
                          <span className="text-zinc-600">·</span>
                          <span className="px-1.5 py-0.2 rounded bg-black border border-zinc-800 font-mono text-[10px] text-red-400 font-bold">
                            {player.positionCode}
                          </span>
                          {player.sweaterNumber !== undefined && (
                            <>
                              <span className="text-zinc-600">·</span>
                              <span className="text-[10px] font-mono text-zinc-500">#{player.sweaterNumber}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Stats Grid - Spacious and Responsive */}
                    <div className="bg-black/60 rounded-xl p-2.5 border border-zinc-800/80 mb-3">
                      {isGoalie ? (
                        <div className="grid grid-cols-4 gap-1 text-center font-mono">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">W-L</span>
                            <span className="text-xs font-bold text-white tabular-nums">{player.stats.wins || 0}</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">SV%</span>
                            <span className="text-xs font-bold text-emerald-400 tabular-nums">
                              {(player.stats.savePctg || 0.905).toFixed(3)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">GAA</span>
                            <span className="text-xs font-bold text-white tabular-nums">
                              {(player.stats.goalsAgainstAvg || 2.80).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">SO</span>
                            <span className="text-xs font-bold text-amber-400 tabular-nums">{player.stats.shutouts || 0}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 gap-1 text-center font-mono">
                          {/* PTS - Highlighted */}
                          <div className="bg-red-950/30 rounded-lg py-1 border border-red-900/40">
                            <span className="text-[9px] uppercase font-black text-red-400 block">PTS</span>
                            <span className="text-base font-black text-red-400 tabular-nums leading-tight">
                              {player.stats.points}
                            </span>
                            <span className="text-[8px] text-zinc-400 block">
                              {player.stats.goals}G {player.stats.assists}A
                            </span>
                          </div>

                          {/* P/GP */}
                          <div className="py-1">
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">P/GP</span>
                            <span className="text-xs font-bold text-white tabular-nums block mt-0.5">
                              {ppg}
                            </span>
                            <span className="text-[8px] text-zinc-400 block">
                              {player.stats.gamesPlayed} GP
                            </span>
                          </div>

                          {/* 5z Forma */}
                          <div className="py-1">
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">Forma 5z</span>
                            <div className="flex items-center justify-center gap-0.5 text-orange-400 mt-0.5">
                              <Flame className="w-3 h-3 text-orange-400" />
                              <span className="text-xs font-bold tabular-nums">{player.recentForm.points} B</span>
                            </div>
                            <span className="text-[8px] text-zinc-400 block">
                              {player.recentForm.goals}G, {player.recentForm.assists}A
                            </span>
                          </div>

                          {/* TOI */}
                          <div className="py-1">
                            <span className="text-[9px] uppercase font-bold text-zinc-400 block">TOI</span>
                            <span className="text-xs font-bold text-zinc-300 tabular-nums block mt-0.5">
                              {player.stats.avgTimeOnIcePerGame}
                            </span>
                            <span className={`text-[8px] font-bold block ${
                              player.stats.plusMinus > 0 ? 'text-emerald-400' : player.stats.plusMinus < 0 ? 'text-red-500' : 'text-zinc-500'
                            }`}>
                              {player.stats.plusMinus > 0 ? `+${player.stats.plusMinus}` : player.stats.plusMinus}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Bottom Row: Fantasy Score & Detail Arrow */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-zinc-400 font-medium">Fantasy Form Score:</span>
                        <span className="font-mono font-black text-xs text-white bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-700/60 tabular-nums">
                          {player.fantasyFormScore}
                        </span>
                        <span className="text-[9px] font-mono text-zinc-400 uppercase">
                          {player.scoreTier}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] font-bold text-zinc-400 group-hover:text-red-400 transition-colors">
                        <span>Detail</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Table View - Clean, High Density, Horizontally Scrollable */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans">
              <thead>
                <tr className="bg-black border-b border-zinc-800 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  <th className="py-3 px-3 text-center w-12">#</th>
                  <th className="py-3 px-3">Hráč</th>
                  <th className="py-3 px-2 text-center">Tým</th>
                  <th className="py-3 px-2 text-center">Pozice</th>
                  <th className="py-3 px-2 text-center">GP</th>
                  <th className="py-3 px-2 text-center">G</th>
                  <th className="py-3 px-2 text-center">A</th>
                  <th className="py-3 px-3 text-center text-red-400 bg-red-950/20 font-black">PTS</th>
                  <th className="py-3 px-2 text-center">P/GP</th>
                  <th className="py-3 px-2 text-center">Forma 5z</th>
                  <th className="py-3 px-2 text-center">TOI/G</th>
                  <th className="py-3 px-2 text-center">+/-</th>
                  <th className="py-3 px-3 text-center">Fantasy Score</th>
                  <th className="py-3 px-3 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 text-xs">
                {displayedPlayers.map((player, idx) => {
                  const team = NHL_TEAMS[player.currentTeamAbbrev];
                  const isTop3 = idx < 3 && !searchQuery.trim();
                  const ppg = player.stats.gamesPlayed > 0 
                    ? (player.stats.points / player.stats.gamesPlayed).toFixed(2) 
                    : '0.00';

                  return (
                    <tr
                      key={player.id}
                      onClick={() => onSelectPlayer(player)}
                      className={`hover:bg-zinc-900/60 transition-colors cursor-pointer group ${
                        isTop3 ? 'bg-red-950/10' : ''
                      }`}
                    >
                      {/* Rank */}
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-zinc-400">
                        {idx + 1}
                      </td>

                      {/* Player */}
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-9 h-9 rounded-full bg-black border border-zinc-800 overflow-hidden shrink-0">
                            <img
                              src={player.headshot}
                              alt={player.fullName}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
                              }}
                            />
                          </div>
                          <div>
                            <div className="font-bold text-white group-hover:text-red-400 transition-colors">
                              {player.fullName}
                            </div>
                            <div className="text-[10px] text-zinc-500 font-mono">
                              #{player.sweaterNumber || '--'} · {player.currentTeamAbbrev}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Team */}
                      <td className="py-2.5 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          {team && <img src={team.logo} alt={team.abbrev} className="w-4 h-4 object-contain inline-block" />}
                          <span className="font-bold font-mono text-zinc-300">{player.currentTeamAbbrev}</span>
                        </div>
                      </td>

                      {/* Position */}
                      <td className="py-2.5 px-2 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 font-mono font-bold text-[10px] text-zinc-300">
                          {player.positionCode}
                        </span>
                      </td>

                      {/* GP */}
                      <td className="py-2.5 px-2 text-center font-mono text-zinc-400">
                        {player.stats.gamesPlayed}
                      </td>

                      {/* G */}
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-white">
                        {player.stats.goals}
                      </td>

                      {/* A */}
                      <td className="py-2.5 px-2 text-center font-mono text-zinc-300">
                        {player.stats.assists}
                      </td>

                      {/* PTS */}
                      <td className="py-2.5 px-3 text-center font-mono font-black text-red-400 bg-red-950/20 text-sm tabular-nums">
                        {player.stats.points}
                      </td>

                      {/* P/GP */}
                      <td className="py-2.5 px-2 text-center font-mono text-zinc-300">
                        {ppg}
                      </td>

                      {/* Forma 5z */}
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-orange-400">
                        <div className="inline-flex items-center gap-1">
                          <Flame className="w-3 h-3 text-orange-400" />
                          <span>{player.recentForm.points} B</span>
                        </div>
                      </td>

                      {/* TOI */}
                      <td className="py-2.5 px-2 text-center font-mono text-zinc-400">
                        {player.stats.avgTimeOnIcePerGame}
                      </td>

                      {/* +/- */}
                      <td className={`py-2.5 px-2 text-center font-mono font-bold ${
                        player.stats.plusMinus > 0 ? 'text-emerald-400' : player.stats.plusMinus < 0 ? 'text-red-500' : 'text-zinc-500'
                      }`}>
                        {player.stats.plusMinus > 0 ? `+${player.stats.plusMinus}` : player.stats.plusMinus}
                      </td>

                      {/* Fantasy Score */}
                      <td className="py-2.5 px-3 text-center">
                        <span className="font-mono font-black text-xs text-white bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
                          {player.fantasyFormScore}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-2.5 px-3 text-right text-zinc-600 group-hover:text-red-400">
                        <ChevronRight className="w-4 h-4 ml-auto" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Load More Button if filtered list has more players */}
        {filteredPlayers.length > displayLimit && (
          <div className="p-4 bg-black/90 border-t border-zinc-900 text-center">
            <button
              onClick={() => setDisplayLimit((prev) => prev + 30)}
              className="px-6 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs border border-zinc-800 transition-all shadow-md hover:border-zinc-700"
            >
              Zobrazit dalších 30 hráčů (zobrazeno {displayLimit} z {filteredPlayers.length})
            </button>
          </div>
        )}

        {/* Footer Info */}
        <div className="p-4 bg-black border-t border-zinc-900 flex flex-wrap items-center justify-between text-[11px] text-zinc-400 gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Pořadí je standardně seřazeno podle <strong>celkového počtu bodů (PTS)</strong>. Kliknutím na hráče otevřete detailní profil s fantasy prognózou.
            </span>
          </div>
          <div className="font-mono text-zinc-400">
            Aktualizováno v reálném čase z NHL Stats API
          </div>
        </div>

      </div>

    </div>
  );
};
