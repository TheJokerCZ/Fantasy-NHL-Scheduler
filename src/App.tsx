import React, { useState, useMemo, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { FavoriteTeamsProvider } from './context/FavoriteTeamsContext';
import { Header } from './components/Header';
import { TimeFilter } from './components/TimeFilter';
import { ScheduleResults } from './components/ScheduleResults';
import { TeamDetailModal } from './components/TeamDetailModal';
import { FantasyInsights } from './components/FantasyInsights';
import { ExportSummaryModal } from './components/ExportSummaryModal';
import {
  fetchScheduleRange,
  aggregateTeamsSchedule,
  isCountableRegularSeasonGame,
  getPostponedGamesInWindow,
  findNextUpcomingGame,
} from './services/nhlApi';
import {
  parseLocalInputToUtcMs,
  isGameInUtcWindow,
  formatGameTimeInTz,
  DEFAULT_TIMEZONE,
  dayjs,
} from './lib/dateUtils';
import { TeamScheduleStats } from './types/nhl';
import { exportScheduleToExcel } from './lib/excelExport';
import { AlertTriangle } from 'lucide-react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 15, // 15 mins
      retry: 2,
    },
  },
});

function MainDashboard() {
  // Timezone
  const [timezone, setTimezone] = useState<string>(() => {
    try {
      return localStorage.getItem('nhl_fantasy_timezone') || DEFAULT_TIMEZONE;
    } catch {
      return DEFAULT_TIMEZONE;
    }
  });

  // State for start and end datetime inputs (dynamic, anchored to nearest upcoming game on load)
  const [startDatetime, setStartDatetime] = useState<string>(() =>
    dayjs().tz(timezone).format('YYYY-MM-DDTHH:mm')
  );

  const [endDatetime, setEndDatetime] = useState<string>(() =>
    dayjs().tz(timezone).add(7, 'day').hour(6).minute(0).format('YYYY-MM-DDTHH:mm')
  );

  const [hasUserEditedRange, setHasUserEditedRange] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTeamStats, setSelectedTeamStats] = useState<TeamScheduleStats | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  const handleStartChange = (val: string) => {
    setHasUserEditedRange(true);
    setStartDatetime(val);
  };

  const handleEndChange = (val: string) => {
    setHasUserEditedRange(true);
    setEndDatetime(val);
  };

  // Persist timezone preference
  useEffect(() => {
    try {
      localStorage.setItem('nhl_fantasy_timezone', timezone);
    } catch (e) {
      console.error(e);
    }
  }, [timezone]);

  // Compute UTC milliseconds bounds based on user's timezone
  const { startUtcMs, endUtcMs, fetchStartDate, fetchEndDate } = useMemo(() => {
    const sMs = parseLocalInputToUtcMs(startDatetime, timezone);
    const eMs = parseLocalInputToUtcMs(endDatetime, timezone);

    const startDateObj = dayjs(sMs).utc().subtract(1, 'day');
    const endDateObj = dayjs(eMs).utc().add(1, 'day');

    return {
      startUtcMs: sMs,
      endUtcMs: eMs,
      fetchStartDate: startDateObj.format('YYYY-MM-DD'),
      fetchEndDate: endDateObj.format('YYYY-MM-DD'),
    };
  }, [startDatetime, endDatetime, timezone]);

  // TanStack Query to fetch official NHL schedule
  const {
    data: scheduleResult,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['nhlSchedule', fetchStartDate, fetchEndDate],
    queryFn: () => fetchScheduleRange({ startDate: fetchStartDate, endDate: fetchEndDate }),
    enabled: !!fetchStartDate && !!fetchEndDate,
  });

  const allGames = scheduleResult?.games ?? [];

  // Anchor default window to the nearest upcoming NHL game until the user edits the range
  useEffect(() => {
    if (hasUserEditedRange || allGames.length === 0) return;
    const nextGame = findNextUpcomingGame(allGames);
    if (!nextGame) return;

    const nextStart = dayjs.utc(nextGame.startTimeUTC).tz(timezone);
    const nextEnd = nextStart.add(7, 'day').hour(6).minute(0);
    setStartDatetime(nextStart.format('YYYY-MM-DDTHH:mm'));
    setEndDatetime(nextEnd.format('YYYY-MM-DDTHH:mm'));
  }, [allGames, timezone, hasUserEditedRange]);

  const countableGames = useMemo(
    () => allGames.filter(isCountableRegularSeasonGame),
    [allGames]
  );

  // Aggregate teams schedule and group descending by gameCount
  const groupedData = useMemo(() => {
    return aggregateTeamsSchedule(allGames, startUtcMs, endUtcMs, timezone);
  }, [allGames, startUtcMs, endUtcMs, timezone]);

  // Total count of countable regular-season games actually taking place in this window
  const totalFilteredGames = useMemo(() => {
    return countableGames.filter((g) => isGameInUtcWindow(g.startTimeUTC, startUtcMs, endUtcMs)).length;
  }, [countableGames, startUtcMs, endUtcMs]);

  // Any postponed / cancelled / suspended / TBD regular-season games in the window
  const postponedGames = useMemo(() => {
    return getPostponedGamesInWindow(allGames, startUtcMs, endUtcMs);
  }, [allGames, startUtcMs, endUtcMs]);

  // Handler for direct Excel export
  const handleQuickExportExcel = () => {
    exportScheduleToExcel({
      groupedData,
      allGames: countableGames,
      startUtcMs,
      endUtcMs,
      startDatetime,
      endDatetime,
      timezone,
    });
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans selection:bg-red-600 selection:text-white">
      {/* Minimalist App Header */}
      <Header
        timezone={timezone}
        onTimezoneChange={setTimezone}
        onOpenExport={() => setIsExportOpen(true)}
        onQuickExportExcel={handleQuickExportExcel}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Main Centered Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <TimeFilter
          startDatetime={startDatetime}
          endDatetime={endDatetime}
          onStartChange={handleStartChange}
          onEndChange={handleEndChange}
          timezone={timezone}
          onRefresh={() => refetch()}
          isLoading={isLoading}
          totalFilteredGames={totalFilteredGames}
          lastUpdatedAt={scheduleResult?.updatedAt ?? null}
        />

        {/* Error message banner if API failed */}
        {isError && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-xs flex items-center justify-between">
            <div>
              <strong>Chyba při stahování dat:</strong> {(error as any)?.message || 'Nepodařilo se načíst data z NHL API.'}
            </div>
            <button
              onClick={() => refetch()}
              className="px-3 py-1 bg-red-700 hover:bg-red-600 rounded text-xs font-bold text-white transition-colors"
            >
              Zkusit znovu
            </button>
          </div>
        )}

        {/* Postponed / TBD games notice if NHL has flagged any in this window */}
        {postponedGames.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-200 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-amber-300">
                Upozornění na změny v rozpisu ({postponedGames.length}):
              </strong>{' '}
              Následující zápasy jsou v NHL API označeny jako odložené/zrušené/TBD a nejsou započteny:{' '}
              {postponedGames
                .map((g) => {
                  const t = formatGameTimeInTz(g.startTimeUTC, timezone);
                  return `${g.awayTeam.abbrev}@${g.homeTeam.abbrev} (${t.formattedDate}, ${g.gameScheduleState})`;
                })
                .join(', ')}
              .
            </div>
          </div>
        )}

        {/* Main Schedule Results Table */}
        <section aria-label="Výsledky analýzy rozpisu">
          <ScheduleResults
            groupedData={groupedData}
            onSelectTeam={setSelectedTeamStats}
            searchQuery={searchQuery}
            isLoading={isLoading}
            startDatetime={startDatetime}
            endDatetime={endDatetime}
            timezone={timezone}
            onExportExcel={handleQuickExportExcel}
          />
        </section>

        {/* Fantasy Insights */}
        <section aria-label="Fantasy doporučení a přehledy">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
              Fantasy Hokejové Přehledy & Strategie
            </h3>
            <span className="text-xs text-zinc-500">
              Automaticky vyhodnoceno z aktuálního časového okna
            </span>
          </div>
          <FantasyInsights
            groupedData={groupedData}
            onSelectTeam={setSelectedTeamStats}
          />
        </section>
      </main>

      {/* Minimalist Footer */}
      <footer className="border-t border-zinc-900 bg-black/90 py-5 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>
              Oficiální data NHL API (<code className="text-zinc-300">api-web.nhle.com</code>) • Automatická kontrola rozpisu každých 6 hodin
            </span>
          </div>
          <div className="text-center sm:text-right text-zinc-500">
            NHL Fantasy Schedule Analyzer
          </div>
        </div>
      </footer>

      {/* Team Detail Modal */}
      <TeamDetailModal
        stats={selectedTeamStats}
        onClose={() => setSelectedTeamStats(null)}
        timezone={timezone}
      />

      {/* Export Modal */}
      <ExportSummaryModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        groupedData={groupedData}
        allGames={countableGames}
        startUtcMs={startUtcMs}
        endUtcMs={endUtcMs}
        startDatetime={startDatetime}
        endDatetime={endDatetime}
        timezone={timezone}
      />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FavoriteTeamsProvider>
        <MainDashboard />
      </FavoriteTeamsProvider>
    </QueryClientProvider>
  );
}
