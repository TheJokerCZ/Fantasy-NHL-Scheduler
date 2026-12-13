import React from 'react';
import { GroupedTeamsByGameCount, TeamScheduleStats } from '../types/nhl';
import { formatGameCountCzech } from '../lib/dateUtils';
import { useFavoriteTeams } from '../context/FavoriteTeamsContext';
import { Star, Shield, Flame, AlertCircle, FileSpreadsheet } from 'lucide-react';

interface ScheduleResultsProps {
  groupedData: GroupedTeamsByGameCount[];
  onSelectTeam: (teamStats: TeamScheduleStats) => void;
  searchQuery: string;
  isLoading: boolean;
  startDatetime?: string;
  endDatetime?: string;
  timezone?: string;
  onExportExcel?: () => void;
}

export const ScheduleResults: React.FC<ScheduleResultsProps> = ({
  groupedData,
  onSelectTeam,
  searchQuery,
  isLoading,
  startDatetime,
  endDatetime,
  timezone = 'Europe/Prague',
  onExportExcel,
}) => {
  const { isFavorite, toggleFavorite, showOnlyFavorites } = useFavoriteTeams();

  // Compact mode for mobile screenshot view
  const [isCompact, setIsCompact] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem('nhl_schedule_compact') === 'true';
    } catch {
      return false;
    }
  });

  // Dedicated screenshot preview modal
  const [showScreenshotModal, setShowScreenshotModal] = React.useState<boolean>(false);

  const toggleCompact = () => {
    const next = !isCompact;
    setIsCompact(next);
    try {
      localStorage.setItem('nhl_schedule_compact', String(next));
    } catch (e) {
      console.error(e);
    }
  };

  // Filter teams based on search query and favorite filter
  const filteredGroups = groupedData
    .map((group) => {
      const matchingTeams = group.teams.filter((teamStats) => {
        // Favorite filter
        if (showOnlyFavorites && !isFavorite(teamStats.team.abbrev)) {
          return false;
        }
        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesAbbrev = teamStats.team.abbrev.toLowerCase().includes(q);
          const matchesName = teamStats.team.name.toLowerCase().includes(q);
          const matchesCity = teamStats.team.city.toLowerCase().includes(q);
          const matchesFull = teamStats.team.fullName.toLowerCase().includes(q);
          return matchesAbbrev || matchesName || matchesCity || matchesFull;
        }
        return true;
      });

      return {
        gameCount: group.gameCount,
        teams: matchingTeams,
      };
    })
    .filter((group) => group.teams.length > 0);

  const totalVisibleTeams = filteredGroups.reduce((acc, g) => acc + g.teams.length, 0);

  if (isLoading) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-12 text-center shadow-xl">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-950/80 border border-red-800/80 text-red-500 mb-4 animate-spin">
          <Flame className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-white mb-1">Načítám oficiální rozpis z NHL API...</h3>
        <p className="text-xs text-zinc-400">Převádím UTC časy a agreguji zápasy do časového pásma SEČ/CET.</p>
      </div>
    );
  }

  if (filteredGroups.length === 0) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-10 text-center shadow-xl">
        <AlertCircle className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-white mb-1">Žádné týmy neodpovídají zadaným kritériím</h3>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">
          {showOnlyFavorites
            ? 'Váš filtr oblíbených týmů neodpovídá žádnému týmu nebo nemáte žádné týmy s hvězdičkou.'
            : 'Zkuste upravit vyhledávací dotaz nebo změnit vybrané časové rozmezí.'}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Table Toolbar & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 px-1">
        <div className="flex items-center gap-2">
          {/* Compact View Switch */}
          <button
            onClick={toggleCompact}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              isCompact
                ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-950/40'
                : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
            }`}
            title="Přepnout kompaktní zobrazení s menšími rozestupy vhodné pro mobil a screenshoty"
          >
            <span className={`w-2 h-2 rounded-full ${isCompact ? 'bg-white' : 'bg-zinc-500'}`} />
            <span>Kompaktní zobrazení {isCompact ? '(Aktivní)' : ''}</span>
          </button>

          {/* Screenshot Preview Trigger */}
          <button
            onClick={() => setShowScreenshotModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 hover:border-zinc-600 transition-colors"
            title="Otevřít celoobrazovkový čistý náhled pro snímek obrazovky na mobilu"
          >
            <span>📸 Náhled pro Screenshot</span>
          </button>

          {/* Direct Excel Export Button */}
          {onExportExcel && (
            <button
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 border border-emerald-600/70 transition-colors shadow-sm"
              title="Stáhnout kompletní rozpis a všechny zápasy do souboru Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
              <span>Excel (.xlsx)</span>
            </button>
          )}
        </div>

        {/* Legend for Doma / Venku */}
        <div className="flex items-center gap-3 text-xs bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-zinc-800/80">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-zinc-300"><strong className="text-emerald-400">D</strong> = Doma</span>
          </div>
          <span className="text-zinc-700">|</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
            <span className="text-zinc-300"><strong className="text-sky-400">V</strong> = Venku</span>
          </div>
        </div>
      </div>

      {/* Main Results Container */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden transition-all">
        
        {/* Table Header */}
        <div className={`grid grid-cols-1 md:grid-cols-12 bg-black border-b border-zinc-800 text-xs font-bold uppercase tracking-wider text-zinc-400 ${
          isCompact ? 'py-1.5' : 'py-3.5'
        }`}>
          <div className={`md:col-span-4 lg:col-span-3 px-4 border-b md:border-b-0 md:border-r border-zinc-800 flex items-center justify-between`}>
            <span className="text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Počet zápasů
            </span>
            <span className="text-[11px] text-zinc-400 font-mono font-normal">
              (Skupiny sestupně)
            </span>
          </div>
          
          <div className="md:col-span-8 lg:col-span-9 px-4 flex items-center justify-between">
            <span className="text-white">Týmy NHL (Doma / Venku)</span>
            <span className="text-[11px] text-zinc-400 font-normal">
              Zobrazeno: <strong className="text-white">{totalVisibleTeams}</strong> z 32 týmů
            </span>
          </div>
        </div>

        {/* Rows of Grouped Results */}
        <div className="divide-y divide-zinc-900">
          {filteredGroups.map((group, groupIdx) => {
            const gameCountText = formatGameCountCzech(group.gameCount);
            const isTopTier = groupIdx === 0 && group.gameCount > 0;

            return (
              <div
                key={group.gameCount}
                className={`grid grid-cols-1 md:grid-cols-12 transition-colors ${
                  isTopTier 
                    ? 'bg-red-950/20 hover:bg-red-950/30' 
                    : 'bg-zinc-950 hover:bg-zinc-900/50'
                }`}
              >
                {/* Left Column: "Počet zápasů" */}
                <div className={`md:col-span-4 lg:col-span-3 px-4 border-b md:border-b-0 md:border-r border-zinc-900 flex md:flex-col justify-between md:justify-center items-start gap-1 bg-black/40 ${
                  isCompact ? 'py-2' : 'py-3.5'
                }`}>
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex items-center justify-center min-w-7 h-7 px-1.5 rounded-md font-black text-xs border shadow-sm ${
                        isTopTier
                          ? 'bg-red-600 text-white border-red-500 shadow-red-950/50'
                          : group.gameCount >= 4
                          ? 'bg-zinc-800 text-white border-zinc-700'
                          : group.gameCount > 0
                          ? 'bg-zinc-900 text-zinc-300 border-zinc-800'
                          : 'bg-zinc-950 text-zinc-600 border-zinc-900'
                      }`}
                    >
                      {group.gameCount}
                    </div>

                    <div>
                      <div className={`font-black text-white tracking-tight ${isCompact ? 'text-xs' : 'text-sm'}`}>
                        {gameCountText}
                      </div>
                      <div className="text-[10px] text-zinc-400 font-medium">
                        {group.teams.length === 1 
                          ? '1 tým' 
                          : group.teams.length >= 2 && group.teams.length <= 4 
                          ? `${group.teams.length} týmy` 
                          : `${group.teams.length} týmů`}
                      </div>
                    </div>
                  </div>

                  {isTopTier && !isCompact && (
                    <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-bold text-red-400 bg-red-950/80 px-2 py-0.5 rounded border border-red-800/60 mt-0.5">
                      <Flame className="w-2.5 h-2.5" /> Nejvíce zápasů v okně
                    </span>
                  )}
                </div>

                {/* Right Column: "Týmy NHL" - row with logo + name + Home/Away info, comma-separated */}
                <div className={`md:col-span-8 lg:col-span-9 px-4 flex items-center ${
                  isCompact ? 'py-1.5' : 'py-3'
                }`}>
                  <div className={`flex flex-wrap items-center leading-relaxed w-full ${
                    isCompact ? 'gap-y-1.5 text-xs' : 'gap-y-2.5 text-sm'
                  }`}>
                    {group.teams.map((teamStats, teamIdx) => {
                      const isLast = teamIdx === group.teams.length - 1;
                      const favorited = isFavorite(teamStats.team.abbrev);

                      return (
                        <React.Fragment key={teamStats.team.abbrev}>
                          <span className="inline-flex items-center group/team relative mr-0.5">
                            {/* Interactive Team Chip with Home/Away info */}
                            <button
                              onClick={() => onSelectTeam(teamStats)}
                              className={`inline-flex items-center rounded-lg font-semibold transition-all text-left ${
                                isCompact
                                  ? 'gap-1 px-1.5 py-0.5 text-[11px]'
                                  : 'gap-1.5 px-2.5 py-1 text-xs'
                              } ${
                                favorited
                                  ? 'bg-amber-950/40 text-amber-200 border border-amber-600/60 hover:bg-amber-900/50 shadow-sm shadow-amber-950/30'
                                  : 'bg-zinc-900/90 text-white hover:text-red-400 border border-zinc-800 hover:border-red-600/70 hover:bg-zinc-800'
                              }`}
                              title={`${teamStats.team.fullName}: ${teamStats.homeGamesCount} doma, ${teamStats.awayGamesCount} venku, ${teamStats.offNightGamesCount} off-nights`}
                            >
                              {/* Official NHL CDN Team Logo */}
                              <img
                                src={teamStats.team.logo}
                                alt={teamStats.team.fullName}
                                className={`object-contain shrink-0 ${isCompact ? 'w-4 h-4' : 'w-5 h-5'}`}
                                loading="lazy"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  if (!target.src.includes('dark')) {
                                    target.src = teamStats.team.darkLogo;
                                  }
                                }}
                              />

                              {/* Team Name */}
                              <span className="font-bold tracking-tight">
                                {isCompact ? teamStats.team.city : teamStats.team.fullName}
                              </span>

                              {/* Home / Away Badge (Požadavek: info kolik zápasů hraje doma a venku) */}
                              <span 
                                className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded font-mono text-[10px] bg-black/60 border border-zinc-700/80"
                                title={`${teamStats.homeGamesCount} zápasů doma (D), ${teamStats.awayGamesCount} zápasů venku (V)`}
                              >
                                <span className="text-emerald-400 font-bold">{teamStats.homeGamesCount}D</span>
                                <span className="text-zinc-600">/</span>
                                <span className="text-sky-400 font-bold">{teamStats.awayGamesCount}V</span>
                              </span>

                              {/* Off-night / B2B mini badges (if not in compact or if high value) */}
                              {!isCompact && teamStats.offNightGamesCount > 0 && (
                                <span 
                                  className="text-[10px] px-1 py-0.2 rounded font-mono bg-zinc-800 text-amber-400 border border-zinc-700" 
                                  title={`${teamStats.offNightGamesCount} off-night zápasů`}
                                >
                                  {teamStats.offNightGamesCount}ON
                                </span>
                              )}

                              {!isCompact && teamStats.b2bCount > 0 && (
                                <span 
                                  className="text-[10px] px-1 py-0.2 rounded font-mono bg-zinc-800 text-orange-400 border border-zinc-700"
                                  title={`${teamStats.b2bCount} B2B zápasů`}
                                >
                                  {teamStats.b2bCount}B2B
                                </span>
                              )}

                              {/* Favorite star */}
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFavorite(teamStats.team.abbrev);
                                }}
                                className="p-0.5 hover:scale-125 transition-transform"
                                title={favorited ? 'Odebrat z oblíbených' : 'Přidat k oblíbeným'}
                              >
                                <Star
                                  className={`w-3 h-3 ${
                                    favorited ? 'fill-amber-400 text-amber-400' : 'text-zinc-600 hover:text-zinc-300'
                                  }`}
                                />
                              </span>
                            </button>
                          </span>

                          {/* Comma separator strictly requested */}
                          {!isLast && (
                            <span className="text-zinc-500 font-bold mr-1.5 select-none">
                              ,
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2.5 bg-black border-t border-zinc-900 flex flex-wrap items-center justify-between text-[11px] text-zinc-400">
          <div className="flex items-center gap-2">
            <span><strong className="text-emerald-400">D</strong> = Doma</span>
            <span className="text-zinc-700">•</span>
            <span><strong className="text-sky-400">V</strong> = Venku</span>
            <span className="text-zinc-700">•</span>
            <span className="text-amber-400 font-semibold font-mono">ON</span> = Off-Night
            <span className="text-zinc-700">•</span>
            <span className="text-orange-400 font-semibold font-mono">B2B</span> = Dva dny po sobě
          </div>
          <div>
            Tip: Kliknutím na tým otevřete kompletní rozpis a soupeře.
          </div>
        </div>
      </div>

      {/* Screenshot Optimized Modal / Fullscreen Card */}
      {showScreenshotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/95 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg bg-black border-2 border-red-600 rounded-2xl p-4 sm:p-5 shadow-2xl text-white">
            
            {/* Screenshot Header Bar */}
            <div className="border-b border-zinc-800 pb-3 mb-3 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-red-500 font-black text-sm uppercase tracking-wide">🏒 NHL FANTASY ROZPIS</span>
                  <span className="text-[10px] bg-red-950 text-red-300 px-1.5 py-0.2 rounded border border-red-800 font-bold">2026/27</span>
                </div>
                <div className="text-[11px] text-zinc-300 font-mono mt-0.5">
                  {startDatetime ? startDatetime.replace('T', ' ') : ''} ➔ {endDatetime ? endDatetime.replace('T', ' ') : ''} ({timezone})
                </div>
              </div>
              <button
                onClick={() => setShowScreenshotModal(false)}
                className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold rounded-lg transition-colors"
              >
                ✕ Zavřít
              </button>
            </div>

            {/* Mobile Screenshot Rows (Extremely Compact, 100% visible) */}
            <div className="space-y-1.5">
              {filteredGroups.map((group) => (
                <div
                  key={group.gameCount}
                  className="flex items-start gap-2 bg-zinc-950 border border-zinc-800/80 rounded-lg p-2"
                >
                  <div className="w-16 shrink-0 text-center">
                    <span className="inline-block px-1.5 py-0.5 rounded bg-red-600 text-white font-black text-xs font-mono">
                      {group.gameCount} {group.gameCount === 1 ? 'zápas' : group.gameCount <= 4 ? 'zápasy' : 'zápasů'}
                    </span>
                  </div>

                  <div className="flex-1 flex flex-wrap items-center gap-y-1 text-[11px] leading-tight">
                    {group.teams.map((teamStats, idx) => (
                      <React.Fragment key={teamStats.team.abbrev}>
                        <span className="inline-flex items-center gap-1 font-semibold text-white mr-1">
                          <img
                            src={teamStats.team.logo}
                            alt=""
                            className="w-3.5 h-3.5 object-contain inline-block"
                          />
                          <span>{teamStats.team.city}</span>
                          <span className="text-[9px] font-mono text-zinc-300 px-1 py-0.1 bg-zinc-900 rounded border border-zinc-800">
                            <span className="text-emerald-400 font-bold">{teamStats.homeGamesCount}D</span>/<span className="text-sky-400 font-bold">{teamStats.awayGamesCount}V</span>
                          </span>
                        </span>
                        {idx < group.teams.length - 1 && <span className="text-zinc-600 font-bold mr-1">,</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom info for the screenshot */}
            <div className="mt-3 pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-400">
              <span><strong className="text-emerald-400">D</strong>=Doma, <strong className="text-sky-400">V</strong>=Venku • Časy v SEČ/CET</span>
              <span className="text-zinc-400 font-medium">NHL Fantasy Schedule Analyzer</span>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
