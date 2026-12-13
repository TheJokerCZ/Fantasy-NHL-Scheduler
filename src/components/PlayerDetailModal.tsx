import React from 'react';
import { FantasyPlayer } from '../types/fantasy';
import { NHL_TEAMS } from '../types/nhl';
import { X, Flame, Shield, TrendingUp, Award, Zap, Activity } from 'lucide-react';

interface PlayerDetailModalProps {
  player: FantasyPlayer | null;
  onClose: () => void;
}

export const PlayerDetailModal: React.FC<PlayerDetailModalProps> = ({ player, onClose }) => {
  if (!player) return null;

  const team = NHL_TEAMS[player.currentTeamAbbrev];
  const isGoalie = player.positionCode === 'G';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header Banner */}
        <div className="relative p-6 bg-gradient-to-br from-zinc-900 via-black to-zinc-950 border-b border-zinc-800">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4">
            {/* Player Headshot */}
            <div className="relative w-20 h-20 rounded-2xl bg-black border-2 border-zinc-800 p-1 overflow-hidden shrink-0 shadow-xl">
              <img
                src={player.headshot}
                alt={player.fullName}
                className="w-full h-full object-cover rounded-xl"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
                }}
              />
              {player.sweaterNumber !== undefined && (
                <span className="absolute bottom-1 right-1 px-1.5 py-0.2 bg-red-600 text-white font-mono font-bold text-[10px] rounded">
                  #{player.sweaterNumber}
                </span>
              )}
            </div>

            {/* Basic Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-white">{player.fullName}</h3>
                {team && (
                  <img
                    src={team.logo}
                    alt={team.abbrev}
                    className="w-6 h-6 object-contain"
                  />
                )}
              </div>
              <div className="text-xs text-zinc-400 mt-0.5 flex items-center gap-2">
                <span className="font-bold text-red-400">{player.positionCode}</span>
                <span>•</span>
                <span>{team ? team.fullName : player.currentTeamAbbrev}</span>
              </div>

              {/* Fantasy Score Highlight */}
              <div className="mt-3 flex items-center gap-2">
                <div className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border ${
                  player.scoreTier === 'ELITE'
                    ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-950/60'
                    : player.scoreTier === 'HOT'
                    ? 'bg-red-950 text-red-400 border-red-700'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                }`}>
                  <Flame className="w-3.5 h-3.5" />
                  <span>Fantasy Score: {player.fantasyFormScore} / 100</span>
                </div>
                <span className="text-[11px] font-mono text-zinc-500 uppercase">
                  [{player.scoreTier}]
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Form Breakdown Card */}
          <div className="p-4 rounded-xl bg-black border border-zinc-800/80 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-400 uppercase">
              <span className="flex items-center gap-1.5 text-white">
                <Activity className="w-3.5 h-3.5 text-red-500" />
                Dekompozice Fantasy Formy
              </span>
              <span className="text-zinc-500 font-mono">Vážený model</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-zinc-900/60 rounded-lg border border-zinc-800">
                <div className="text-zinc-400 text-[11px]">Sezónní základ (40%)</div>
                <div className="text-base font-black text-white mt-1">
                  {player.stats.points > 0
                    ? `${(player.stats.points / Math.max(player.stats.gamesPlayed, 1)).toFixed(2)} PPG`
                    : 'Základní tempo'}
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  {player.stats.gamesPlayed} odehraných zápasů
                </div>
              </div>

              <div className="p-3 bg-zinc-900/60 rounded-lg border border-zinc-800">
                <div className="text-zinc-400 text-[11px]">Forma posledních 5 (60%)</div>
                <div className="text-base font-black text-red-400 mt-1">
                  {player.recentForm.points} B / 5 zápasů
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  {player.recentForm.goals} G + {player.recentForm.assists} A ({player.recentForm.shots} střel)
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Season Stats Grid */}
          <div>
            <h4 className="text-xs font-bold uppercase text-zinc-400 mb-2.5">
              Kompletní sezónní statistiky
            </h4>

            {isGoalie ? (
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Výhry / Prohry</span>
                  <span className="font-mono font-bold text-white text-sm">{player.stats.wins || 0} - {player.stats.losses || 0}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Úspěšnost (SV%)</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">{(player.stats.savePctg || 0.905).toFixed(3)}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Průměr (GAA)</span>
                  <span className="font-mono font-bold text-white text-sm">{(player.stats.goalsAgainstAvg || 2.85).toFixed(2)}</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 text-center text-xs">
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Zápasy (GP)</span>
                  <span className="font-mono font-bold text-white text-sm">{player.stats.gamesPlayed}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Góly (G)</span>
                  <span className="font-mono font-bold text-white text-sm">{player.stats.goals}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Asistence (A)</span>
                  <span className="font-mono font-bold text-white text-sm">{player.stats.assists}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Body (PTS)</span>
                  <span className="font-mono font-bold text-red-400 text-sm">{player.stats.points}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Střely (SOG)</span>
                  <span className="font-mono font-bold text-white text-sm">{player.stats.shots}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Čas na ledě</span>
                  <span className="font-mono font-bold text-white text-sm">{player.stats.avgTimeOnIcePerGame}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">Přesilovkové body</span>
                  <span className="font-mono font-bold text-amber-400 text-sm">{player.stats.powerPlayPoints}</span>
                </div>
                <div className="p-2.5 bg-black border border-zinc-800 rounded-lg">
                  <span className="text-zinc-500 block text-[10px]">+/-</span>
                  <span className="font-mono font-bold text-white text-sm">
                    {player.stats.plusMinus > 0 ? `+${player.stats.plusMinus}` : player.stats.plusMinus}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Fantasy Outlook / Scout note */}
          <div className="p-3.5 bg-zinc-900/60 border border-zinc-800 rounded-xl text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Fantasy Prognóza & Doporučení</span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              {player.fantasyFormScore >= 88
                ? 'Elitní produktivita. Hráč je v prémiové formě a stabilně nastupuje v první formaci a na přesilovkách. Doporučeno nasazovat do každého utkání.'
                : player.fantasyFormScore >= 75
                ? 'Silný fantasy výkon s konzistentním bodovým přísunem. Vhodný do základní fantasy sestavy.'
                : 'Rotující hráč pro hlubší ligy nebo specifická utkání podle rozpisu (Off-Nights).'}
            </p>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-zinc-900/90 border-t border-zinc-800 flex items-center justify-between">
          <span className="text-[11px] text-zinc-500">
            Oficiální data NHL API • Aktualizováno denně
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition-colors"
          >
            Zavřít
          </button>
        </div>
      </div>
    </div>
  );
};
