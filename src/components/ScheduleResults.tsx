import React from 'react';
import { GroupedTeamsByGameCount, TeamScheduleStats } from '../types/nhl';
import { formatGameCountCzech } from '../lib/dateUtils';
import { useFavoriteTeams } from '../context/FavoriteTeamsContext';
import { Star, Flame, AlertCircle, Camera } from 'lucide-react';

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
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-12 text-center shadow-xl">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 mb-4 animate-spin">
          <Flame className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-100 mb-1">Načítám oficiální rozpis z NHL API...</h3>
        <p className="text-xs text-slate-400">Převádím UTC časy a agreguji zápasy do časového pásma SEČ/CET.</p>
      </div>
    );
  }

  if (filteredGroups.length === 0) {
    return (
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-10 text-center shadow-xl">
        <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-100 mb-1">Žádné týmy neodpovídají zadaným kritériím</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 px-0.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Compact View Switch */}
          <button
            onClick={toggleCompact}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              isCompact
                ? 'bg-red-600 text-white border-red-500 shadow-sm'
                : 'bg-[#151a26] text-slate-200 border-slate-700/80 hover:border-slate-500 hover:text-white'
            }`}
            title="Přepnout kompaktní zobrazení s menšími rozestupy vhodné pro mobil a screenshoty"
          >
            <span className={`w-2 h-2 rounded-full ${isCompact ? 'bg-white' : 'bg-slate-400'}`} />
            <span>Kompaktní zobrazení {isCompact ? '(Aktivní)' : ''}</span>
          </button>

          {/* Screenshot Preview Trigger */}
          <button
            onClick={() => setShowScreenshotModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#151a26] hover:bg-[#1e2536] text-slate-200 hover:text-white border border-slate-700/80 hover:border-slate-500 transition-colors"
            title="Otevřít celoobrazovkový čistý náhled pro snímek obrazovky na mobilu"
          >
            <Camera className="w-3.5 h-3.5 text-slate-300" />
            <span>Náhled pro Screenshot</span>
          </button>
        </div>

        {/* Legend for Doma / Venku */}
        <div className="flex items-center gap-3 text-xs bg-[#151a26] px-3 py-1.5 rounded-lg border border-slate-700/80">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-slate-300"><strong className="text-emerald-300">D</strong> = Doma</span>
          </div>
          <span className="text-slate-600">•</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
            <span className="text-slate-300"><strong className="text-sky-300">V</strong> = Venku</span>
          </div>
        </div>
      </div>

      {/* Main Results Container */}
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl shadow-xl overflow-hidden transition-all">
        
        {/* Table Header */}
        <div className={`grid grid-cols-1 md:grid-cols-12 bg-[#0e121b] border-b border-white/[0.08] text-xs font-semibold uppercase tracking-wider text-slate-400 ${
          isCompact ? 'py-2' : 'py-3.5'
        }`}>
          <div className={`md:col-span-4 lg:col-span-3 px-4 pb-2 md:pb-0 border-b md:border-b-0 md:border-r border-white/[0.08] flex items-center justify-between`}>
            <span className="text-slate-100 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400"></span>
              Počet zápasů
            </span>
            <span className="text-[11px] text-slate-400 font-mono font-normal normal-case">
              (sestupně)
            </span>
          </div>
          
          <div className="md:col-span-8 lg:col-span-9 px-4 pt-2 md:pt-0 flex items-center justify-between">
            <span className="text-slate-100">Týmy NHL (Doma / Venku)</span>
            <span className="text-[11px] text-slate-400 font-normal normal-case">
              Zobrazeno: <strong className="text-slate-100">{totalVisibleTeams}</strong> z 32 týmů
            </span>
          </div>
        </div>

        {/* Rows of Grouped Results */}
        <div className="divide-y divide-white/[0.06]">
          {filteredGroups.map((group, groupIdx) => {
            const gameCountText = formatGameCountCzech(group.gameCount);
            const isTopTier = groupIdx === 0 && group.gameCount > 0;

            return (
              <div
                key={group.gameCount}
                className={`grid grid-cols-1 md:grid-cols-12 transition-colors ${
                  isTopTier 
                    ? 'bg-red-500/[0.06] hover:bg-red-500/[0.09]' 
                    : 'bg-[#121620] hover:bg-white/[0.02]'
                }`}
              >
                {/* Left Column: "Počet zápasů" */}
                <div className={`md:col-span-4 lg:col-span-3 px-4 border-b md:border-b-0 md:border-r border-white/[0.06] flex md:flex-col justify-between md:justify-center items-center md:items-start gap-1.5 bg-[#0f131c]/70 ${
                  isCompact ? 'py-2.5' : 'py-4'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex items-center justify-center min-w-8 h-8 px-2 rounded-lg font-extrabold text-sm border ${
                        isTopTier
                          ? 'bg-red-600 text-white border-red-400/60 shadow-sm'
                          : group.gameCount >= 4
                          ? 'bg-slate-700/80 text-white border-slate-600'
                          : group.gameCount > 0
                          ? 'bg-[#1a202e] text-slate-100 border-slate-600/80'
                          : 'bg-[#1a202e] text-slate-300 border-slate-700/70'
                      }`}
                    >
                      {group.gameCount}
                    </div>

                    <div>
                      <div className={`font-bold text-slate-100 tracking-tight ${isCompact ? 'text-xs' : 'text-sm'}`}>
                        {gameCountText}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {group.teams.length === 1 
                          ? '1 tým' 
                          : group.teams.length >= 2 && group.teams.length <= 4 
                          ? `${group.teams.length} týmy` 
                          : `${group.teams.length} týmů`}
                      </div>
                    </div>
                  </div>

                  {isTopTier && !isCompact && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-300 bg-red-500/15 px-2 py-0.5 rounded-md border border-red-500/30 mt-0.5">
                      <Flame className="w-2.5 h-2.5 text-red-400" /> Nejvíce zápasů
                    </span>
                  )}
                </div>

                {/* Right Column: "Týmy NHL" - row with logo + name + Home/Away info, comma-separated */}
                <div className={`md:col-span-8 lg:col-span-9 px-4 flex items-center ${
                  isCompact ? 'py-2' : 'py-3.5'
                }`}>
                  <div className={`flex flex-wrap items-center leading-relaxed w-full ${
                    isCompact ? 'gap-y-1.5 text-xs' : 'gap-y-2 text-sm'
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
                              className={`inline-flex items-center rounded-xl font-semibold transition-all text-left ${
                                isCompact
                                  ? 'gap-1.5 px-2 py-1 text-[11px]'
                                  : 'gap-2 px-2.5 py-1.5 text-xs'
                              } ${
                                favorited
                                  ? 'bg-amber-500/15 text-amber-100 border border-amber-400/50 hover:bg-amber-500/25'
                                  : 'bg-[#1a202e] text-slate-100 hover:text-white border border-slate-700/70 hover:border-slate-500 hover:bg-[#22293b]'
                              }`}
                              title={`${teamStats.team.fullName}: ${teamStats.homeGamesCount} doma, ${teamStats.awayGamesCount} venku, ${teamStats.offNightGamesCount} off-nights`}
                            >
                              {/* Official NHL CDN Team Logo */}
                              <img
                                src={teamStats.team.logo}
                                alt={teamStats.team.fullName}
                                className={`object-contain shrink-0 drop-shadow-[0_0_2px_rgba(255,255,255,0.22)] ${isCompact ? 'w-4 h-4' : 'w-5 h-5'}`}
                                loading="lazy"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  if (!target.src.includes('dark')) {
                                    target.src = teamStats.team.darkLogo;
                                  }
                                }}
                              />

                              {/* Team Name */}
                              <span className="font-semibold tracking-tight">
                                {isCompact ? teamStats.team.city : teamStats.team.fullName}
                              </span>

                              {/* Home / Away Badge (Požadavek: info kolik zápasů hraje doma a venku) */}
                              <span 
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-mono text-[10px] bg-[#0f131c] border border-slate-700/80"
                                title={`${teamStats.homeGamesCount} zápasů doma (D), ${teamStats.awayGamesCount} zápasů venku (V)`}
                              >
                                <span className="text-emerald-300 font-bold">{teamStats.homeGamesCount}D</span>
                                <span className="text-slate-500">/</span>
                                <span className="text-sky-300 font-bold">{teamStats.awayGamesCount}V</span>
                              </span>

                              {/* Off-night / B2B mini badges (if not in compact or if high value) */}
                              {!isCompact && teamStats.offNightGamesCount > 0 && (
                                <span 
                                  className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30" 
                                  title={`${teamStats.offNightGamesCount} off-night zápasů`}
                                >
                                  {teamStats.offNightGamesCount}ON
                                </span>
                              )}

                              {!isCompact && teamStats.b2bCount > 0 && (
                                <span 
                                  className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-orange-500/10 text-orange-300 border border-orange-500/30"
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
                                  className={`w-3.5 h-3.5 ${
                                    favorited ? 'fill-amber-400 text-amber-400' : 'text-slate-400 hover:text-amber-300'
                                  }`}
                                />
                              </span>
                            </button>
                          </span>

                          {/* Comma separator strictly requested */}
                          {!isLast && (
                            <span className="text-slate-500 font-bold mr-1.5 select-none">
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
        <div className="px-4 py-3 bg-[#0e121b] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span><strong className="text-emerald-300">D</strong> = Doma</span>
            <span className="text-slate-600">•</span>
            <span><strong className="text-sky-300">V</strong> = Venku</span>
            <span className="text-slate-600">•</span>
            <span><strong className="text-amber-300 font-mono">ON</strong> = Off-Night</span>
            <span className="text-slate-600">•</span>
            <span><strong className="text-orange-300 font-mono">B2B</strong> = Dva dny po sobě</span>
          </div>
          <div>
            Kliknutím na tým zobrazíte detailní rozpis.
          </div>
        </div>
      </div>

      {/* Screenshot Optimized Modal / Fullscreen Card */}
      {showScreenshotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={() => setShowScreenshotModal(false)}
        >
          <div
            className="relative w-full max-w-lg bg-[#121620] border border-slate-700 rounded-2xl p-4 sm:p-5 shadow-2xl text-slate-50"
            onClick={(e) => e.stopPropagation()}
          >
            
            {/* Screenshot Header Bar */}
            <div className="border-b border-white/[0.08] pb-3 mb-3 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-red-400 font-extrabold text-sm uppercase tracking-wide">NHL Fantasy Rozpis</span>
                  <span className="text-[10px] bg-[#1a202e] text-slate-200 px-1.5 py-0.5 rounded border border-slate-700 font-semibold">2026/27</span>
                </div>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                  {startDatetime ? startDatetime.replace('T', ' ') : ''} → {endDatetime ? endDatetime.replace('T', ' ') : ''} ({timezone})
                </div>
              </div>
              <button
                onClick={() => setShowScreenshotModal(false)}
                className="px-3 py-1.5 bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold rounded-lg transition-colors"
              >
                ✕ Zavřít
              </button>
            </div>

            {/* Mobile Screenshot Rows (Extremely Compact, 100% visible) */}
            <div className="space-y-1.5">
              {filteredGroups.map((group) => (
                <div
                  key={group.gameCount}
                  className="flex items-start gap-2.5 bg-[#1a202e] border border-slate-700/70 rounded-xl p-2.5"
                >
                  <div className="w-16 shrink-0 text-center">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-red-600 text-white font-bold text-xs font-mono">
                      {group.gameCount} {group.gameCount === 1 ? 'zápas' : group.gameCount <= 4 ? 'zápasy' : 'zápasů'}
                    </span>
                  </div>

                  <div className="flex-1 flex flex-wrap items-center gap-y-1 text-[11px] leading-tight">
                    {group.teams.map((teamStats, idx) => (
                      <React.Fragment key={teamStats.team.abbrev}>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-100 mr-1">
                          <img
                            src={teamStats.team.logo}
                            alt=""
                            className="w-3.5 h-3.5 object-contain inline-block drop-shadow-[0_0_2px_rgba(255,255,255,0.2)]"
                          />
                          <span>{teamStats.team.city}</span>
                          <span className="text-[9px] font-mono text-slate-200 px-1 py-0.5 bg-[#121620] rounded border border-slate-700/80">
                            <span className="text-emerald-300 font-bold">{teamStats.homeGamesCount}D</span>/<span className="text-sky-300 font-bold">{teamStats.awayGamesCount}V</span>
                          </span>
                        </span>
                        {idx < group.teams.length - 1 && <span className="text-slate-500 font-bold mr-1">,</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom info for the screenshot */}
            <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-[10px] text-slate-400">
              <span><strong className="text-emerald-300">D</strong>=Doma, <strong className="text-sky-300">V</strong>=Venku • Časy v {timezone}</span>
              <span className="text-slate-300 font-medium">NHL Fantasy Schedule Analyzer</span>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
