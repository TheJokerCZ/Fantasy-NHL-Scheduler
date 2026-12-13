import React from 'react';
import { X, Clock, Home, Plane, AlertTriangle, Moon, Star } from 'lucide-react';
import { TeamScheduleStats } from '../types/nhl';
import { useFavoriteTeams } from '../context/FavoriteTeamsContext';

interface TeamDetailModalProps {
  stats: TeamScheduleStats | null;
  onClose: () => void;
  timezone: string;
}

export const TeamDetailModal: React.FC<TeamDetailModalProps> = ({
  stats,
  onClose,
  timezone,
}) => {
  const { isFavorite, toggleFavorite } = useFavoriteTeams();

  if (!stats) return null;

  const { team, games, gameCount, homeGamesCount, awayGamesCount, b2bCount, offNightGamesCount } = stats;
  const favorited = isFavorite(team.abbrev);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-[#121620] border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with team banner */}
        <div 
          className="relative px-6 py-5 border-b border-white/[0.08] flex items-center justify-between"
          style={{
            background: `linear-gradient(90deg, ${team.primaryColor}33 0%, rgba(18,22,32,0.98) 100%)`,
          }}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-[#0b0e14]/80 border border-slate-600/80 p-2 flex items-center justify-center shadow-md shrink-0">
              <img
                src={team.logo}
                alt={team.fullName}
                className="w-full h-full object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.22)]"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-50 tracking-tight">
                  {team.fullName}
                </h3>
                <span className="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-[#1a202e] text-slate-200 border border-slate-700/80">
                  {team.abbrev}
                </span>
                <button
                  onClick={() => toggleFavorite(team.abbrev)}
                  className="p-1 rounded-full hover:bg-white/10 text-slate-300 transition-colors"
                  title={favorited ? 'Odebrat z oblíbených' : 'Přidat k oblíbeným'}
                >
                  <Star className={`w-4 h-4 ${favorited ? 'fill-amber-400 text-amber-400' : 'text-slate-400 hover:text-amber-300'}`} />
                </button>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-slate-300 mt-1">
                <span>{team.conference} konference</span>
                <span className="text-slate-500">•</span>
                <span>{team.division} divize</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1a202e] hover:bg-[#232b3d] border border-slate-600/80 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
            aria-label="Zavřít"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 bg-[#0e121b] border-b border-white/[0.08] text-center">
          <div className="p-2.5 rounded-xl bg-[#1a202e] border border-slate-700/70">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Zápasů</div>
            <div className="text-xl font-black text-red-400">{gameCount}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#1a202e] border border-slate-700/70">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Doma / Venku</div>
            <div className="text-sm font-bold text-slate-100 mt-1">
              <span className="text-emerald-300">{homeGamesCount}D</span> / <span className="text-sky-300">{awayGamesCount}V</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#1a202e] border border-slate-700/70">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Off-Nights</div>
            <div className="text-xl font-black text-amber-300">{offNightGamesCount}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#1a202e] border border-slate-700/70">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Back-to-Back</div>
            <div className="text-xl font-black text-orange-300">{b2bCount}</div>
          </div>
        </div>

        {/* Schedule List */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-semibold text-slate-200">
              Rozpis zápasů ve vybraném okně ({games.length})
            </span>
            <span>Časy v {timezone}</span>
          </div>

          {games.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">
              Ve vybraném časovém rozmezí tým nehraje žádný zápas.
            </div>
          ) : (
            games.map((g, idx) => (
              <div
                key={g.gameId || idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#1a202e] hover:bg-[#22293b] border border-slate-700/70 transition-colors"
              >
                {/* Date & Time */}
                <div className="flex items-center gap-3">
                  <div className="w-12 text-center py-1 rounded-lg bg-[#121620] border border-slate-700/80">
                    <div className="text-[10px] uppercase font-bold text-red-400">
                      {g.dayOfWeekCzech}
                    </div>
                    <div className="text-xs font-bold text-slate-100">
                      {g.localDateFormatted.split('.')[0]}.{g.localDateFormatted.split('.')[1]}.
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                      <Clock className="w-3.5 h-3.5 text-red-400" />
                      {g.localTimeFormatted} {timezone === 'Europe/Prague' ? 'Praha' : ''}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {g.localDateFormatted}
                    </div>
                  </div>
                </div>

                {/* Opponent & Venue */}
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                    g.isHome 
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35' 
                      : 'bg-sky-500/15 text-sky-300 border border-sky-500/35'
                  }`}>
                    {g.isHome ? <Home className="w-2.5 h-2.5" /> : <Plane className="w-2.5 h-2.5" />}
                    {g.isHome ? 'Doma vs' : 'Venku @'}
                  </span>

                  <div className="flex items-center gap-2">
                    <img
                      src={g.opponentLogo}
                      alt={g.opponentName}
                      className="w-6 h-6 object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.2)]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <span className="text-xs font-bold text-slate-100">
                      {g.opponentName}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      ({g.opponentAbbrev})
                    </span>
                  </div>
                </div>

                {/* Badges: Off-Night, B2B */}
                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  {g.isOffNight && (
                    <span 
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/35"
                      title="Lehký hrací den NHL (≤ 8 zápasů) – skvělé pro fantasy sestavu!"
                    >
                      <Moon className="w-2.5 h-2.5" />
                      Off-Night
                    </span>
                  )}
                  {g.isBackToBack && (
                    <span 
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-orange-500/15 text-orange-300 border border-orange-500/35"
                      title="Back-to-back zápas (hráno den předem nebo den potom)"
                    >
                      <AlertTriangle className="w-2.5 h-2.5" />
                      B2B
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#0e121b] border-t border-white/[0.08] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1a202e] hover:bg-[#232b3d] text-slate-100 border border-slate-700 rounded-lg text-xs font-semibold transition-colors"
          >
            Zavřít
          </button>
        </div>
      </div>
    </div>
  );
};
