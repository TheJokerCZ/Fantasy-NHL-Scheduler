import React from 'react';
import { Calendar, Users, ArrowLeftRight, TrendingUp, Cpu, Flame, ChevronRight, X } from 'lucide-react';

export type NavigationTab = 'schedule' | 'rosters' | 'leaderboard';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  onOpenArchitecture: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  onOpenArchitecture,
  isOpenMobile,
  onCloseMobile,
}) => {
  const navItems = [
    {
      id: 'rosters' as NavigationTab,
      label: 'Soupisky & Hráči',
      desc: 'Soupisky všech 32 týmů s hodnocením',
      icon: Users,
      badge: 'Yahoo Style',
    },
    {
      id: 'schedule' as NavigationTab,
      label: 'Rozpis & Kalendář',
      desc: 'Analýza časových oken a Excel export',
      icon: Calendar,
      badge: 'SEČ/CET',
    },
    {
      id: 'leaderboard' as NavigationTab,
      label: 'Kanadské bodování',
      desc: 'Lídři ligy podle celkových bodů (PTS)',
      icon: TrendingUp,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden animate-in fade-in"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-black border-r border-zinc-800/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-black border border-red-500/50 flex items-center justify-center shadow-md shadow-red-950/50">
              <Flame className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <span>NHL FANTASY</span>
                <span className="text-[9px] px-1 py-0.2 rounded bg-red-950 text-red-400 border border-red-800">
                  PRO
                </span>
              </div>
              <p className="text-[10px] text-zinc-400">Rosters • Scores • Trades</p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-3 py-1">
            Hlavní nabídka
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all group ${
                  isActive
                    ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-950/50 border border-red-500/80'
                    : 'text-zinc-300 hover:bg-zinc-900/80 hover:text-white border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isActive ? 'bg-red-700 text-white' : 'bg-zinc-900 text-zinc-400 group-hover:text-red-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs tracking-tight">{item.label}</div>
                    <div className={`text-[10px] truncate max-w-[125px] ${isActive ? 'text-red-100' : 'text-zinc-400'}`}>
                      {item.desc}
                    </div>
                  </div>
                </div>

                {item.badge && (
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      isActive
                        ? 'bg-black/30 text-white'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700/60'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Backend & Architecture Inspector Button */}
        <div className="p-3 border-t border-zinc-800/80 bg-zinc-950/40">
          <button
            onClick={() => {
              onOpenArchitecture();
              onCloseMobile();
            }}
            className="w-full p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800/90 text-zinc-200 border border-zinc-800 hover:border-zinc-700 flex items-center justify-between text-left transition-all group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center">
                <Cpu className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-white group-hover:text-red-400 transition-colors">
                  Backend & Funkce
                </div>
                <div className="text-[9px] text-zinc-400">04:00 Cron • Firestore model</div>
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </aside>
    </>
  );
};
