import React, { useState, useEffect, useRef } from 'react';
import { Flame, Star, Clock, Share2, FileSpreadsheet, ChevronDown, ChevronUp, Search, Menu } from 'lucide-react';
import { useFavoriteTeams } from '../context/FavoriteTeamsContext';

interface HeaderProps {
  timezone: string;
  onTimezoneChange: (tz: string) => void;
  onOpenExport: () => void;
  onQuickExportExcel?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleMobileMenu?: () => void;
  activeTabTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  timezone,
  onTimezoneChange,
  onOpenExport,
  onQuickExportExcel,
  searchQuery,
  onSearchChange,
  onToggleMobileMenu,
  activeTabTitle,
}) => {
  const { showOnlyFavorites, setShowOnlyFavorites, favoriteTeams } = useFavoriteTeams();
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [hasScrolled, setHasScrolled] = useState<boolean>(false);
  const lastScrollYRef = useRef<number>(0);

  // Auto-hide header when scrolling down, reveal when scrolling up
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (!ticking) {
        window.requestAnimationFrame(() => {
          // Track whether page is scrolled
          setHasScrolled(currentScrollY > 30);

          // If user is actively typing in search, never hide header
          if (isSearchFocused) {
            setIsVisible(true);
            lastScrollYRef.current = currentScrollY;
            ticking = false;
            return;
          }

          // When near the top, always show header
          if (currentScrollY < 40) {
            setIsVisible(true);
            lastScrollYRef.current = currentScrollY;
            ticking = false;
            return;
          }

          const diff = currentScrollY - lastScrollYRef.current;

          // Threshold to avoid fluttering on small finger jitters
          if (Math.abs(diff) > 10) {
            if (diff > 0) {
              // Scrolling DOWN -> Hide header to maximize screen space
              setIsVisible(false);
            } else {
              // Scrolling UP -> Reveal header
              setIsVisible(true);
            }
            lastScrollYRef.current = currentScrollY;
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isSearchFocused]);

  return (
    <>
      {/* Mini floating pill when header is hidden on scroll down, to allow one-tap re-opening */}
      {!isVisible && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-40 animate-in fade-in slide-in-from-top-2 duration-200">
          <button
            onClick={() => setIsVisible(true)}
            className="flex items-center gap-1.5 px-3 py-1 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-full border border-zinc-700/80 shadow-lg backdrop-blur-md text-[11px] font-medium transition-all"
            title="Kliknutím znovu zobrazíte hlavní menu a filtry"
          >
            <ChevronDown className="w-3.5 h-3.5 text-red-500" />
            <span>Zobrazit menu & hledání</span>
          </button>
        </div>
      )}

      {/* Main Header with smooth sliding animation */}
      <header
        className={`border-b border-zinc-800 bg-black/95 backdrop-blur-md sticky top-0 z-30 transition-transform duration-300 ease-in-out ${
          isVisible ? 'translate-y-0 shadow-lg shadow-black/60' : '-translate-y-full pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-2.5 sm:gap-4">
            
            {/* Logo & Title */}
            <div className="flex items-center justify-between w-full md:w-auto gap-3">
              <div className="flex items-center gap-2.5 sm:gap-3.5">
                {onToggleMobileMenu && (
                  <button
                    onClick={onToggleMobileMenu}
                    className="lg:hidden p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors shrink-0"
                    title="Otevřít boční navigaci"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                )}

                <div className="relative flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-red-600 via-red-700 to-black border border-red-500/40 shadow-lg shadow-red-950/50 shrink-0">
                  <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-white animate-pulse" />
                  <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-red-600 text-[8px] sm:text-[9px] font-black text-white">
                    NHL
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <h1 className="text-base sm:text-2xl font-black tracking-tight text-white uppercase italic leading-tight">
                      NHL Fantasy <span className="text-red-500">Schedule</span> Analyzer
                    </h1>
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-800/60 uppercase">
                      2026/27
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-zinc-400 leading-tight">
                    Optimalizace soupisek • Pásmo <span className="text-zinc-300 font-semibold">{timezone.includes('Prague') ? 'SEČ/CET' : timezone}</span>
                  </p>
                </div>
              </div>

              {/* Quick Excel export icon on mobile header bar */}
              {onQuickExportExcel && (
                <button
                  onClick={onQuickExportExcel}
                  className="md:hidden flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50 shadow-sm"
                  title="Stáhnout sešit Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              )}
            </div>

            {/* Quick Actions, Search & Timezone */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between sm:justify-end">
              
              {/* Search Team */}
              <div className="relative flex-1 sm:w-48 md:w-52 min-w-[140px]">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Hledat tým (BOS, COL)..."
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full bg-zinc-900/90 text-xs text-white placeholder-zinc-500 rounded-lg pl-8 pr-7 py-1.5 sm:py-2 border border-zinc-700/60 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchChange('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white text-xs px-1"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Favorite Filter Toggle */}
              <button
                onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-semibold border transition-all ${
                  showOnlyFavorites
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm shadow-amber-500/20'
                    : 'bg-zinc-900/80 text-zinc-300 border-zinc-700/60 hover:border-zinc-500'
                }`}
                title="Zobrazit pouze týmy označené hvězdičkou"
              >
                <Star className={`w-3.5 h-3.5 ${showOnlyFavorites ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
                <span className="hidden xs:inline">Oblíbené</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-zinc-800 text-zinc-300">
                  {favoriteTeams.length}
                </span>
              </button>

              {/* Timezone Switcher */}
              <div className="flex items-center gap-1 bg-zinc-900/90 border border-zinc-700/60 rounded-lg px-2 py-1 sm:py-1.5 text-xs text-zinc-300">
                <Clock className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <select
                  value={timezone}
                  onChange={(e) => onTimezoneChange(e.target.value)}
                  className="bg-transparent text-white font-medium text-xs focus:outline-none cursor-pointer"
                >
                  <option value="Europe/Prague" className="bg-zinc-900 text-white">
                    SEČ / CET (Praha)
                  </option>
                  <option value="America/New_York" className="bg-zinc-900 text-white">
                    ET (New York)
                  </option>
                  <option value="UTC" className="bg-zinc-900 text-white">
                    UTC
                  </option>
                </select>
              </div>

              {/* Quick Excel Export button (Desktop) */}
              {onQuickExportExcel && (
                <button
                  onClick={onQuickExportExcel}
                  className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white shadow-md border border-emerald-500/50 transition-colors"
                  title="Stáhnout kompletní rozpis přímo do Excelu (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel (.xlsx)</span>
                </button>
              )}

              {/* Export Modal Trigger */}
              <button
                onClick={onOpenExport}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-950/40 transition-colors"
                title="Otevřít možnosti exportu"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>

            </div>

          </div>
        </div>
      </header>
    </>
  );
};
