import React from 'react';
import { GroupedTeamsByGameCount, TeamScheduleStats } from '../types/nhl';
import { useFavoriteTeams } from '../context/FavoriteTeamsContext';
import { Flame, Moon, AlertTriangle, Star, Trophy, Sparkles } from 'lucide-react';

interface FantasyInsightsProps {
  groupedData: GroupedTeamsByGameCount[];
  onSelectTeam: (teamStats: TeamScheduleStats) => void;
}

export const FantasyInsights: React.FC<FantasyInsightsProps> = ({
  groupedData,
  onSelectTeam,
}) => {
  const { isFavorite, favoriteTeams } = useFavoriteTeams();

  // Flatten all teams
  const allTeamsStats: TeamScheduleStats[] = groupedData.flatMap((g) => g.teams);

  if (allTeamsStats.length === 0) return null;

  // 1. Top streaming candidates (combination of games and off-nights)
  const topStreamingTeams = [...allTeamsStats]
    .sort((a, b) => {
      // Prioritize total games first, then off-nights
      if (b.gameCount !== a.gameCount) return b.gameCount - a.gameCount;
      return b.offNightGamesCount - a.offNightGamesCount;
    })
    .slice(0, 4);

  // 2. Off-Night leaders (Mondays, Wednesdays, Fridays, Sundays)
  const topOffNightTeams = [...allTeamsStats]
    .sort((a, b) => b.offNightGamesCount - a.offNightGamesCount)
    .slice(0, 4);

  // 3. Most Back-to-Back games (alerts for goalie streamers)
  const topB2bTeams = [...allTeamsStats]
    .filter((t) => t.b2bCount > 0)
    .sort((a, b) => b.b2bCount - a.b2bCount)
    .slice(0, 4);

  // 4. Favorite teams total games
  const myStarredStats = allTeamsStats.filter((t) => isFavorite(t.team.abbrev));
  const myTotalGames = myStarredStats.reduce((sum, t) => sum + t.gameCount, 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      
      {/* Top Volume / Streaming */}
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-400 mb-1.5">
            <Flame className="w-4 h-4 text-red-400" />
            <span>Top Zápasový objem</span>
          </div>
          <p className="text-xs text-slate-400 mb-3 leading-snug">
            Týmy s nejvyšším počtem startů v okně:
          </p>
          <div className="space-y-1.5">
            {topStreamingTeams.map((ts) => (
              <button
                key={ts.team.abbrev}
                onClick={() => onSelectTeam(ts)}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-[#1a202e] hover:bg-[#232b3d] border border-slate-700/60 text-xs transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <img src={ts.team.logo} alt={ts.team.abbrev} className="w-4 h-4 object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.2)]" />
                  <span className="font-semibold text-slate-100">{ts.team.city}</span>
                </div>
                <span className="font-mono font-bold text-red-300">{ts.gameCount} záp.</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Off-Nights Kings */}
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5">
            <Moon className="w-4 h-4 text-amber-400" />
            <span>Off-Nights Králové</span>
          </div>
          <p className="text-xs text-slate-400 mb-3 leading-snug">
            Lehké hrací dny NHL (≤ 8 zápasů):
          </p>
          <div className="space-y-1.5">
            {topOffNightTeams.map((ts) => (
              <button
                key={ts.team.abbrev}
                onClick={() => onSelectTeam(ts)}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-[#1a202e] hover:bg-[#232b3d] border border-slate-700/60 text-xs transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <img src={ts.team.logo} alt={ts.team.abbrev} className="w-4 h-4 object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.2)]" />
                  <span className="font-semibold text-slate-100">{ts.team.city}</span>
                </div>
                <span className="font-mono font-bold text-amber-300">{ts.offNightGamesCount} ON</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Back to Back Alerts */}
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-300 mb-1.5">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
            <span>Pozor na B2B (Brankáři)</span>
          </div>
          <p className="text-xs text-slate-400 mb-3 leading-snug">
            Dva dny po sobě = častý start dvojky:
          </p>
          <div className="space-y-1.5">
            {topB2bTeams.length > 0 ? (
              topB2bTeams.map((ts) => (
                <button
                  key={ts.team.abbrev}
                  onClick={() => onSelectTeam(ts)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-[#1a202e] hover:bg-[#232b3d] border border-slate-700/60 text-xs transition-colors text-left"
                >
                  <div className="flex items-center gap-2">
                    <img src={ts.team.logo} alt={ts.team.abbrev} className="w-4 h-4 object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.2)]" />
                    <span className="font-semibold text-slate-100">{ts.team.city}</span>
                  </div>
                  <span className="font-mono font-bold text-orange-300">{ts.b2bCount} B2B</span>
                </button>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic p-2">V tomto okně nejsou B2B zápasy.</p>
            )}
          </div>
        </div>
      </div>

      {/* My Fantasy Roster Summary */}
      <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
            <Star className="w-4 h-4 fill-emerald-400 text-emerald-400" />
            <span>Moje oblíbené týmy</span>
          </div>
          <p className="text-xs text-slate-400 mb-3 leading-snug">
            Souhrn pro vaše sledované týmy:
          </p>
          {myStarredStats.length > 0 ? (
            <div className="space-y-2">
              <div className="px-3 py-2 rounded-xl bg-[#1a202e] border border-slate-700/70 flex items-center justify-between">
                <span className="text-xs text-slate-300">Celkem zápasů:</span>
                <span className="text-base font-black text-emerald-300">{myTotalGames}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {myStarredStats.map((ts) => (
                  <button
                    key={ts.team.abbrev}
                    onClick={() => onSelectTeam(ts)}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] border border-slate-700/70 text-[11px] text-slate-200 transition-colors"
                  >
                    <img src={ts.team.logo} alt={ts.team.abbrev} className="w-3.5 h-3.5 object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.2)]" />
                    <span className="font-bold">{ts.team.abbrev}:</span>
                    <span className="text-white font-semibold">{ts.gameCount}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 p-2 rounded-xl bg-[#1a202e]/60 border border-slate-800/80">
              Klikněte na hvězdičku u kteréhokoliv týmu a uvidíte zde souhrn.
            </p>
          )}
        </div>
      </div>

    </div>
  );
};
