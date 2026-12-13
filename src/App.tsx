import React, { useState, useMemo, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { FavoriteTeamsProvider } from './context/FavoriteTeamsContext';
import { Header } from './components/Header';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { RosterView } from './components/RosterView';
import { FantasyLeaderboard } from './components/FantasyLeaderboard';
import { PlayerDetailModal } from './components/PlayerDetailModal';
import { CloudFunctionsModal } from './components/CloudFunctionsModal';
import { TimeFilter } from './components/TimeFilter';
import { ScheduleResults } from './components/ScheduleResults';
import { TeamDetailModal } from './components/TeamDetailModal';
import { FantasyInsights } from './components/FantasyInsights';
import { ExportSummaryModal } from './components/ExportSummaryModal';
import { fetchScheduleRange, aggregateTeamsSchedule } from './services/nhlApi';
import { parseLocalInputToUtcMs, DEFAULT_TIMEZONE, dayjs } from './lib/dateUtils';
import { TeamScheduleStats } from './types/nhl';
import { FantasyPlayer } from './types/fantasy';
import { exportScheduleToExcel } from './lib/excelExport';
import { Users, ArrowLeftRight, Calendar, TrendingUp, Cpu, Flame } from 'lucide-react';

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
  // Navigation tab: 'rosters' | 'transactions' | 'schedule' | 'leaderboard'
  const [currentTab, setCurrentTab] = useState<NavigationTab>('schedule');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [selectedPlayer, setSelectedPlayer] = useState<FantasyPlayer | null>(null);
  const [isArchitectureOpen, setIsArchitectureOpen] = useState<boolean>(false);

  // Timezone
  const [timezone, setTimezone] = useState<string>(() => {
    try {
      return localStorage.getItem('nhl_fantasy_timezone') || DEFAULT_TIMEZONE;
    } catch {
      return DEFAULT_TIMEZONE;
    }
  });

  // State for start and end datetime inputs
  const [startDatetime, setStartDatetime] = useState<string>(() => {
    try {
      return localStorage.getItem('nhl_filter_start') || '2026-11-01T18:00';
    } catch {
      return '2026-11-01T18:00';
    }
  });

  const [endDatetime, setEndDatetime] = useState<string>(() => {
    try {
      return localStorage.getItem('nhl_filter_end') || '2026-12-13T06:00';
    } catch {
      return '2026-12-13T06:00';
    }
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTeamStats, setSelectedTeamStats] = useState<TeamScheduleStats | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem('nhl_fantasy_timezone', timezone);
    } catch (e) {
      console.error(e);
    }
  }, [timezone]);

  useEffect(() => {
    try {
      localStorage.setItem('nhl_filter_start', startDatetime);
      localStorage.setItem('nhl_filter_end', endDatetime);
    } catch (e) {
      console.error(e);
    }
  }, [startDatetime, endDatetime]);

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
    data: allGames = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['nhlSchedule', fetchStartDate, fetchEndDate],
    queryFn: () => fetchScheduleRange({ startDate: fetchStartDate, endDate: fetchEndDate }),
    enabled: currentTab === 'schedule' && !!fetchStartDate && !!fetchEndDate,
  });

  // Aggregate teams schedule and group descending by gameCount
  const groupedData = useMemo(() => {
    return aggregateTeamsSchedule(allGames, startUtcMs, endUtcMs, timezone);
  }, [allGames, startUtcMs, endUtcMs, timezone]);

  // Total count of games actually taking place in this window
  const totalFilteredGames = useMemo(() => {
    return allGames.filter((g) => {
      const gMs = new Date(g.startTimeUTC).getTime();
      return gMs >= startUtcMs && gMs <= endUtcMs;
    }).length;
  }, [allGames, startUtcMs, endUtcMs]);

  // Handler for direct Excel export
  const handleQuickExportExcel = () => {
    exportScheduleToExcel({
      groupedData,
      allGames,
      startUtcMs,
      endUtcMs,
      startDatetime,
      endDatetime,
      timezone,
    });
  };

  return (
    <div className="min-h-screen bg-black text-white flex font-sans selection:bg-red-600 selection:text-white">
      
      {/* Yahoo-Style Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenArchitecture={() => setIsArchitectureOpen(true)}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area (offset by sidebar width on lg) */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 transition-all">
        
        {/* App Header with Auto-Hide on Scroll */}
        <Header
          timezone={timezone}
          onTimezoneChange={setTimezone}
          onOpenExport={() => setIsExportOpen(true)}
          onQuickExportExcel={handleQuickExportExcel}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        {/* Top quick navigation bar on desktop */}
        <div className="border-b border-zinc-800/80 bg-zinc-950/80 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between overflow-x-auto gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {[
              { id: 'rosters' as NavigationTab, label: 'Soupisky & Hráči', icon: Users },
              { id: 'schedule' as NavigationTab, label: 'Rozpisy zápasů', icon: Calendar },
              { id: 'leaderboard' as NavigationTab, label: 'Kanadské bodování & Lídři', icon: TrendingUp },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-red-600 text-white shadow-md shadow-red-950/50'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setIsArchitectureOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 whitespace-nowrap transition-colors"
          >
            <Cpu className="w-3.5 h-3.5 text-red-500" />
            <span className="hidden sm:inline">Backend & Cloud Functions</span>
            <span className="sm:hidden">Backend</span>
          </button>
        </div>

        {/* Dynamic Main View */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          
          {/* TAB 1: SOUPISKY & HRÁČI (Rosters Data Table) */}
          {currentTab === 'rosters' && (
            <RosterView onSelectPlayer={setSelectedPlayer} />
          )}



          {/* TAB 3: ROZPIS ZÁPASŮ (Schedule Analyzer) */}
          {currentTab === 'schedule' && (
            <div className="space-y-6">
              {/* Time Selection Inputs */}
              <TimeFilter
                startDatetime={startDatetime}
                endDatetime={endDatetime}
                onStartChange={setStartDatetime}
                onEndChange={setEndDatetime}
                timezone={timezone}
                onRefresh={() => refetch()}
                isLoading={isLoading}
                totalFilteredGames={totalFilteredGames}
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

              {/* Fantasy Insights & Strategic Superpowers */}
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
            </div>
          )}

          {/* TAB 4: FANTASY LÍTOŘI (Leaderboards) */}
          {currentTab === 'leaderboard' && (
            <FantasyLeaderboard onSelectPlayer={setSelectedPlayer} />
          )}

        </main>

        {/* Footer */}
        <footer className="border-t border-zinc-900 bg-black/90 py-6 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              <span>Data načítána z veřejného NHL API (<code className="text-zinc-400">api-web.nhle.com</code>).</span>
            </div>
            <div className="text-center sm:text-right">
              <span>NHL Fantasy Hub • Firebase Architecture • Dark Mode</span>
            </div>
          </div>
        </footer>

      </div>

      {/* Player Detail Modal */}
      <PlayerDetailModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
      />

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
        allGames={allGames}
        startUtcMs={startUtcMs}
        endUtcMs={endUtcMs}
        startDatetime={startDatetime}
        endDatetime={endDatetime}
        timezone={timezone}
      />

      {/* Architecture & Cloud Functions Inspector Modal */}
      <CloudFunctionsModal
        isOpen={isArchitectureOpen}
        onClose={() => setIsArchitectureOpen(false)}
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
