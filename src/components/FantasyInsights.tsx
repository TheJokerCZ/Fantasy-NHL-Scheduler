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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6">
      
      {/* Top Volume / Streaming */}
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-400 mb-2">
            <Flame className="w-4 h-4 text-red-500" />
            <span>Top Zápasový objem</span>
          </div>
          <p className="text-[11px] text-zinc-400 mb-3">
            Týmy s nejvyšším počtem startů pro maximalizaci bodů:
          </p>
          <div className="space-y-1.5">
            {topStreamingTeams.map((ts) => (
              <button
                key={ts.team.abbrev}
                onClick={() => onSelectTeam(ts)}
                className="w-full flex items-center justify-between p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-xs transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <img src={ts.team.logo} alt={ts.team.abbrev} className="w-4 h-4 object-contain" />
                  <span className="font-semibold text-white">{ts.team.city}</span>
                </div>
                <span className="font-mono font-bold text-red-400">{ts.gameCount} záp.</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Off-Nights Kings */}
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
            <Moon className="w-4 h-4 text-amber-500" />
            <span>Off-Nights Králové</span>
          </div>
          <p className="text-[11px] text-zinc-400 mb-3">
            Lehké hrací dny NHL (≤ 8 zápasů): hráči se snadno vejdou do sestavy:
          </p>
          <div className="space-y-1.5">
            {topOffNightTeams.map((ts) => (
              <button
                key={ts.team.abbrev}
                onClick={() => onSelectTeam(ts)}
                className="w-full flex items-center justify-between p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-xs transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <img src={ts.team.logo} alt={ts.team.abbrev} className="w-4 h-4 object-contain" />
                  <span className="font-semibold text-white">{ts.team.city}</span>
                </div>
                <span className="font-mono font-bold text-amber-400">{ts.offNightGamesCount} ON</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Back to Back Alerts */}
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400 mb-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <span>Pozor na B2B (Brankáři)</span>
          </div>
          <p className="text-[11px] text-zinc-400 mb-3">
            Dva dny po sobě = vysoká šance nasazení náhradního gólmana:
          </p>
          <div className="space-y-1.5">
            {topB2bTeams.length > 0 ? (
              topB2bTeams.map((ts) => (
                <button
                  key={ts.team.abbrev}
                  onClick={() => onSelectTeam(ts)}
                  className="w-full flex items-center justify-between p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-xs transition-colors text-left"
                >
                  <div className="flex items-center gap-2">
                    <img src={ts.team.logo} alt={ts.team.abbrev} className="w-4 h-4 object-contain" />
                    <span className="font-semibold text-white">{ts.team.city}</span>
                  </div>
                  <span className="font-mono font-bold text-orange-400">{ts.b2bCount} B2B</span>
                </button>
              ))
            ) : (
              <p className="text-xs text-zinc-500 italic p-2">V tomto okně nejsou B2B zápasy.</p>
            )}
          </div>
        </div>
      </div>

      {/* My Fantasy Roster Summary */}
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-4 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
            <Star className="w-4 h-4 fill-emerald-500 text-emerald-500" />
            <span>Moje oblíbené týmy</span>
          </div>
          <p className="text-[11px] text-zinc-400 mb-3">
            Souhrn pro vaše sledované týmy a fantasy hráče:
          </p>
          {myStarredStats.length > 0 ? (
            <div className="space-y-1.5">
              <div className="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 flex items-center justify-between">
                <span className="text-xs text-zinc-300">Celkem zápasů mých týmů:</span>
                <span className="text-base font-black text-emerald-400">{myTotalGames}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {myStarredStats.map((ts) => (
                  <button
                    key={ts.team.abbrev}
                    onClick={() => onSelectTeam(ts)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300"
                  >
                    <img src={ts.team.logo} alt={ts.team.abbrev} className="w-3.5 h-3.5 object-contain" />
                    <span className="font-bold">{ts.team.abbrev}:</span>
                    <span className="text-white">{ts.gameCount}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 p-2">
              Klikněte na hvězdičku u kteréhokoliv týmu a uvidíte zde souhrn pro vaše hráče.
            </p>
          )}
        </div>
      </div>

    </div>
  );
};
