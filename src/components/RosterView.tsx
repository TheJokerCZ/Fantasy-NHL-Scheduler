import React, { useState } from 'react';
import { useTeamRoster } from '../hooks/useTeamRoster';
import { NHL_TEAMS } from '../types/nhl';
import { FantasyPlayer, RosterSortField } from '../types/fantasy';
import { 
  Search, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown, 
  Flame, 
  Sparkles, 
  Shield, 
  RefreshCw, 
  ChevronRight,
  TrendingUp,
  Award
} from 'lucide-react';

interface RosterViewProps {
  onSelectPlayer: (player: FantasyPlayer) => void;
}

export const RosterView: React.FC<RosterViewProps> = ({ onSelectPlayer }) => {
  const [selectedTeamAbbrev, setSelectedTeamAbbrev] = useState<string>('EDM');

  const {
    players,
    allPlayers,
    isLoading,
    isFetching,
    refetch,
    searchQuery,
    setSearchQuery,
    positionFilter,
    setPositionFilter,
    sortField,
    sortDirection,
    handleSort,
  } = useTeamRoster(selectedTeamAbbrev);

  const currentTeamInfo = NHL_TEAMS[selectedTeamAbbrev] || NHL_TEAMS.EDM;

  // Render sort header button
  const renderSortHeader = (label: string, field: RosterSortField, align: 'left' | 'center' | 'right' = 'left') => {
    const isCurrent = sortField === field;
    return (
      <th
        onClick={() => handleSort(field)}
        className={`px-3 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer select-none transition-colors hover:text-white ${
          isCurrent ? 'text-red-400 bg-red-950/20' : 'text-zinc-400'
        } text-${align}`}
      >
        <div className={`inline-flex items-center gap-1.5 ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'}`}>
          <span>{label}</span>
          {isCurrent ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="w-3.5 h-3.5 text-red-500" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5 text-red-500" />
            )
          ) : (
            <ArrowUpDown className="w-3 h-3 text-zinc-600 opacity-60" />
          )}
        </div>
      </th>
    );
  };

  // Badge for Fantasy Form Score
  const renderScoreBadge = (score: number, tier: FantasyPlayer['scoreTier']) => {
    let bg = 'bg-zinc-800 text-zinc-300 border-zinc-700';
    let label = 'COLD';

    if (tier === 'ELITE') {
      bg = 'bg-gradient-to-r from-red-600 to-amber-600 text-white border-red-400 shadow-sm shadow-red-900/50';
      label = 'ELITE';
    } else if (tier === 'HOT') {
      bg = 'bg-red-950/90 text-red-400 border-red-700/80';
      label = 'HOT';
    } else if (tier === 'SOLID') {
      bg = 'bg-zinc-900 text-emerald-400 border-emerald-900/60';
      label = 'SOLID';
    }

    return (
      <div className="flex items-center gap-2">
        <div className="w-12 bg-zinc-900 h-1.5 rounded-full overflow-hidden hidden sm:block">
          <div
            className={`h-full ${score >= 88 ? 'bg-red-500' : score >= 75 ? 'bg-amber-500' : 'bg-zinc-500'}`}
            style={{ width: `${score}%` }}
          />
        </div>
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-bold border ${bg}`}>
          {score >= 88 && <Flame className="w-3 h-3 animate-pulse" />}
          <span>{score}</span>
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Team Header & Selector Card */}
      <div className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-black border border-zinc-800 rounded-2xl p-5 shadow-2xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          
          {/* Selected Team Info */}
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-2xl bg-black border-2 border-zinc-800 p-2 flex items-center justify-center shadow-lg shadow-black/80">
              <img
                src={currentTeamInfo.logo}
                alt={currentTeamInfo.fullName}
                className="w-12 h-12 object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = currentTeamInfo.darkLogo;
                }}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                  {currentTeamInfo.fullName}
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700 font-mono">
                  {currentTeamInfo.abbrev}
                </span>
              </div>
              <div className="text-xs text-zinc-400 mt-0.5 flex flex-wrap items-center gap-2">
                <span>{currentTeamInfo.conference} konference</span>
                <span className="text-zinc-600">•</span>
                <span>{currentTeamInfo.division} divize</span>
                <span className="text-zinc-600">•</span>
                <span>Aktivní hráči: <strong className="text-white">{allPlayers.length}</strong></span>
              </div>
            </div>
          </div>

          {/* Team Switcher Dropdown */}
          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-72">
              <select
                value={selectedTeamAbbrev}
                onChange={(e) => setSelectedTeamAbbrev(e.target.value)}
                className="w-full bg-black text-white text-xs font-semibold rounded-xl px-4 py-2.5 border border-zinc-700/80 focus:border-red-500 focus:outline-none appearance-none cursor-pointer"
              >
                {Object.values(NHL_TEAMS).map((t) => (
                  <option key={t.abbrev} value={t.abbrev} className="bg-zinc-950 text-white">
                    {t.city} {t.name} ({t.abbrev})
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">
                ▼
              </div>
            </div>

            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors"
              title="Obnovit soupisku z NHL API"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-red-500' : ''}`} />
            </button>
          </div>

        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        
        {/* Position Filter Pills */}
        <div className="flex items-center bg-zinc-950 p-1 rounded-xl border border-zinc-800/80 w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'Všichni' },
            { id: 'F', label: 'Útočníci' },
            { id: 'D', label: 'Obránci' },
            { id: 'G', label: 'Brankáři' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPositionFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex-1 sm:flex-none ${
                positionFilter === tab.id
                  ? 'bg-red-600 text-white shadow-md shadow-red-950/40'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Hledat hráče..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 text-xs text-white placeholder-zinc-500 rounded-xl pl-9 pr-8 py-2 border border-zinc-800 focus:border-red-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white text-xs"
            >
              ✕
            </button>
          )}
        </div>

      </div>

      {/* Data Table */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-16 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-950/80 text-red-500 mb-3 animate-spin">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Načítám oficiální soupisku a statistiky...</h3>
            <p className="text-xs text-zinc-400 mt-1">Počítám dynamické Fantasy Form Score a formu hráčů.</p>
          </div>
        ) : players.length === 0 ? (
          <div className="p-12 text-center text-zinc-400 text-xs">
            Žádný hráč neodpovídá zvolenému filtru nebo vyhledávání.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-black border-b border-zinc-800">
                  {renderSortHeader('Hráč', 'fullName', 'left')}
                  {renderSortHeader('Poz.', 'positionCode', 'center')}
                  {renderSortHeader('Fantasy Score', 'fantasyFormScore', 'left')}
                  {renderSortHeader('GP', 'gamesPlayed', 'center')}
                  {renderSortHeader('G', 'goals', 'center')}
                  {renderSortHeader('A', 'assists', 'center')}
                  {renderSortHeader('PTS', 'points', 'center')}
                  {renderSortHeader('SOG', 'shots', 'center')}
                  {renderSortHeader('TOI/G', 'avgTimeOnIcePerGame', 'center')}
                  {renderSortHeader('+/-', 'plusMinus', 'center')}
                  <th className="px-3 py-3 text-xs text-right font-bold text-zinc-500 uppercase">
                    Detail
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 font-sans">
                {players.map((p) => {
                  const isTopScorer = p.stats.points > 0 && p.stats.points === Math.max(...allPlayers.map((x) => x.stats.points));
                  const isEliteForm = p.fantasyFormScore >= 88;

                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectPlayer(p)}
                      className={`hover:bg-zinc-900/60 transition-colors cursor-pointer group ${
                        isEliteForm ? 'bg-red-950/10' : ''
                      }`}
                    >
                      {/* Player Name & Headshot */}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="relative w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden shrink-0">
                            <img
                              src={p.headshot}
                              alt={p.fullName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
                              }}
                            />
                            {p.sweaterNumber !== undefined && (
                              <span className="absolute bottom-0 right-0 bg-black/90 text-white font-mono text-[9px] px-1 rounded-tl">
                                #{p.sweaterNumber}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-xs text-white group-hover:text-red-400 transition-colors flex items-center gap-1.5">
                              <span>{p.fullName}</span>
                              {isTopScorer && (
                                <span className="text-[9px] font-black uppercase px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40" title="Nejproduktivnější hráč týmu">
                                  PTS LEAD
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-400 font-mono">
                              {p.currentTeamAbbrev} • {p.positionCode}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Position */}
                      <td className="px-3 py-2.5 text-center">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-mono font-bold bg-zinc-900 text-zinc-300 border border-zinc-800">
                          {p.positionCode}
                        </span>
                      </td>

                      {/* Fantasy Score */}
                      <td className="px-3 py-2.5">
                        {renderScoreBadge(p.fantasyFormScore, p.scoreTier)}
                      </td>

                      {/* GP */}
                      <td className="px-3 py-2.5 text-center text-xs font-mono text-zinc-300">
                        {p.stats.gamesPlayed}
                      </td>

                      {/* G */}
                      <td className="px-3 py-2.5 text-center text-xs font-mono font-bold text-white">
                        {p.stats.goals}
                      </td>

                      {/* A */}
                      <td className="px-3 py-2.5 text-center text-xs font-mono text-zinc-300">
                        {p.stats.assists}
                      </td>

                      {/* PTS */}
                      <td className="px-3 py-2.5 text-center text-xs font-mono font-black text-red-400 bg-red-950/20">
                        {p.stats.points}
                      </td>

                      {/* SOG */}
                      <td className="px-3 py-2.5 text-center text-xs font-mono text-zinc-400">
                        {p.stats.shots}
                      </td>

                      {/* TOI */}
                      <td className="px-3 py-2.5 text-center text-xs font-mono text-zinc-400">
                        {p.stats.avgTimeOnIcePerGame}
                      </td>

                      {/* +/- */}
                      <td className={`px-3 py-2.5 text-center text-xs font-mono font-bold ${
                        p.stats.plusMinus > 0 ? 'text-emerald-400' : p.stats.plusMinus < 0 ? 'text-red-500' : 'text-zinc-500'
                      }`}>
                        {p.stats.plusMinus > 0 ? `+${p.stats.plusMinus}` : p.stats.plusMinus}
                      </td>

                      {/* Arrow */}
                      <td className="px-3 py-2.5 text-right text-zinc-600 group-hover:text-red-400 transition-colors">
                        <ChevronRight className="w-4 h-4 ml-auto" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer info */}
        <div className="p-3.5 bg-black border-t border-zinc-900 flex flex-wrap items-center justify-between text-[11px] text-zinc-500 gap-2">
          <div className="flex items-center gap-3">
            <span><strong className="text-white">Fantasy Form Score</strong> vyhodnocuje sezónní tempo (40%) a formu posledních 5 utkání (60%).</span>
          </div>
          <div>
            Kliknutím na hráče otevřete detailní profil a fantasy prognózu.
          </div>
        </div>

      </div>

    </div>
  );
};
