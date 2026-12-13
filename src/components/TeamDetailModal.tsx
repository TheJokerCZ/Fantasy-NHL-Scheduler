import React from 'react';
import { X, Calendar, Clock, Home, Plane, AlertTriangle, Moon, Star, MapPin } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with team banner */}
        <div 
          className="relative px-6 py-5 border-b border-zinc-800 flex items-center justify-between"
          style={{
            background: `linear-gradient(90deg, ${team.primaryColor}33 0%, rgba(9,9,11,0.95) 100%)`,
          }}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-black/70 border border-zinc-700/80 p-2 flex items-center justify-center shadow-md">
              <img
                src={team.logo}
                alt={team.fullName}
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-white uppercase tracking-tight">
                  {team.fullName}
                </h3>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-zinc-800 text-zinc-300">
                  {team.abbrev}
                </span>
                <button
                  onClick={() => toggleFavorite(team.abbrev)}
                  className="p-1 rounded-full hover:bg-zinc-800 text-zinc-400 transition-colors"
                  title={favorited ? 'Odebrat z oblíbených' : 'Přidat k oblíbeným'}
                >
                  <Star className={`w-4 h-4 ${favorited ? 'fill-amber-400 text-amber-400' : 'text-zinc-500'}`} />
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-zinc-400 mt-1">
                <span>{team.conference} konference</span>
                <span>•</span>
                <span>{team.division} divize</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-4 gap-2 p-4 bg-zinc-900/40 border-b border-zinc-800/80 text-center">
          <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
            <div className="text-[11px] text-zinc-400 uppercase font-semibold">Zápasů</div>
            <div className="text-xl font-black text-red-500">{gameCount}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
            <div className="text-[11px] text-zinc-400 uppercase font-semibold">Doma / Venku</div>
            <div className="text-sm font-bold text-white mt-1">
              <span className="text-emerald-400">{homeGamesCount}D</span> / <span className="text-sky-400">{awayGamesCount}V</span>
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
            <div className="text-[11px] text-zinc-400 uppercase font-semibold">Off-Nights</div>
            <div className="text-xl font-black text-amber-400">{offNightGamesCount}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
            <div className="text-[11px] text-zinc-400 uppercase font-semibold">Back-to-Back</div>
            <div className="text-xl font-black text-orange-400">{b2bCount}</div>
          </div>
        </div>

        {/* Schedule List */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="font-semibold text-zinc-300">
              Rozpis zápasů ve vybraném okně ({games.length})
            </span>
            <span>Časy zobrazeny v {timezone}</span>
          </div>

          {games.length === 0 ? (
            <div className="text-center py-10 text-zinc-500 text-sm">
              Ve vybraném časovém rozmezí tým nehraje žádný zápas.
            </div>
          ) : (
            games.map((g, idx) => (
              <div
                key={g.gameId || idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800/80 transition-colors"
              >
                {/* Date & Time */}
                <div className="flex items-center gap-3">
                  <div className="w-12 text-center py-1 rounded bg-zinc-800 border border-zinc-700/60">
                    <div className="text-[10px] uppercase font-bold text-red-400">
                      {g.dayOfWeekCzech}
                    </div>
                    <div className="text-xs font-bold text-white">
                      {g.localDateFormatted.split('.')[0]}.{g.localDateFormatted.split('.')[1]}.
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Clock className="w-3 h-3 text-red-500" />
                      {g.localTimeFormatted} {timezone === 'Europe/Prague' ? 'Praha' : ''}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {g.localDateFormatted}
                    </div>
                  </div>
                </div>

                {/* Opponent & Venue */}
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    g.isHome 
                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60' 
                      : 'bg-sky-950/80 text-sky-400 border border-sky-800/60'
                  }`}>
                    {g.isHome ? <Home className="w-2.5 h-2.5" /> : <Plane className="w-2.5 h-2.5" />}
                    {g.isHome ? 'Doma vs' : 'Venku @'}
                  </span>

                  <div className="flex items-center gap-2">
                    <img
                      src={g.opponentLogo}
                      alt={g.opponentName}
                      className="w-6 h-6 object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <span className="text-xs font-bold text-white">
                      {g.opponentName}
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">
                      ({g.opponentAbbrev})
                    </span>
                  </div>
                </div>

                {/* Badges: Off-Night, B2B */}
                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  {g.isOffNight && (
                    <span 
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-950/60 text-amber-300 border border-amber-800/50"
                      title="Lehký hrací den NHL (≤ 8 zápasů) – skvělé pro fantasy sestavu!"
                    >
                      <Moon className="w-2.5 h-2.5" />
                      Off-Night
                    </span>
                  )}
                  {g.isBackToBack && (
                    <span 
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-orange-950/60 text-orange-300 border border-orange-800/50"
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
        <div className="px-6 py-3.5 bg-zinc-900 border-t border-zinc-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Zavřít
          </button>
        </div>
      </div>
    </div>
  );
};
