import React, { useState, useEffect, useRef } from 'react';
import { Flame, Star, Clock, Share2, FileSpreadsheet, ChevronDown, Search } from 'lucide-react';
import { useFavoriteTeams } from '../context/FavoriteTeamsContext';

interface HeaderProps {
  timezone: string;
  onTimezoneChange: (tz: string) => void;
  onOpenExport: () => void;
  onQuickExportExcel?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  timezone,
  onTimezoneChange,
  onOpenExport,
  onQuickExportExcel,
  searchQuery,
  onSearchChange,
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
        <div className="fixed top-2.5 left-1/2 -translate-x-1/2 z-40 animate-in fade-in slide-in-from-top-2 duration-200">
          <button
            onClick={() => setIsVisible(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#151a26]/95 hover:bg-[#1e2536] text-slate-200 hover:text-white rounded-full border border-slate-700/80 shadow-lg backdrop-blur-md text-xs font-medium transition-all"
            title="Kliknutím znovu zobrazíte hlavní menu a filtry"
          >
            <ChevronDown className="w-3.5 h-3.5 text-red-400" />
            <span>Zobrazit menu & hledání</span>
          </button>
        </div>
      )}

      {/* Main Header with smooth sliding animation */}
      <header
        className={`border-b border-white/[0.08] bg-[#0b0e14]/90 backdrop-blur-md sticky top-0 z-30 transition-transform duration-300 ease-in-out ${
          isVisible ? 'translate-y-0 shadow-lg shadow-black/30' : '-translate-y-full pointer-events-none'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            
            {/* Logo & Title */}
            <div className="flex items-center justify-between w-full md:w-auto gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 to-red-700 border border-red-400/40 shadow-sm shrink-0">
                  <Flame className="w-4 h-4 text-white" />
                </div>

                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-50 leading-tight">
                    NHL Fantasy <span className="text-red-400">Schedule</span>
                  </h1>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#151a26] text-slate-300 border border-slate-700/80">
                    2026/27
                  </span>
                </div>
              </div>

              {/* Quick Excel export icon on mobile header bar */}
              {onQuickExportExcel && (
                <button
                  onClick={onQuickExportExcel}
                  className="md:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 transition-colors"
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
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Hledat tým (BOS, COL)..."
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full bg-[#151a26] text-xs text-slate-100 placeholder-slate-400 rounded-lg pl-8 pr-7 py-2 border border-slate-700/80 hover:border-slate-600 focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-500/25 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchChange('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs px-1"
                    aria-label="Vymazat hledání"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Favorite Filter Toggle */}
              <button
                onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                  showOnlyFavorites
                    ? 'bg-amber-500/15 text-amber-200 border-amber-400/50'
                    : 'bg-[#151a26] text-slate-200 border-slate-700/80 hover:border-slate-500 hover:text-white'
                }`}
                title="Zobrazit pouze týmy označené hvězdičkou"
              >
                <Star className={`w-3.5 h-3.5 ${showOnlyFavorites ? 'fill-amber-400 text-amber-400' : 'text-slate-400'}`} />
                <span className="hidden sm:inline">Oblíbené</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  showOnlyFavorites ? 'bg-amber-500/25 text-amber-200' : 'bg-slate-800 text-slate-300'
                }`}>
                  {favoriteTeams.length}
                </span>
              </button>

              {/* Timezone Switcher */}
              <div className="flex items-center gap-1.5 bg-[#151a26] border border-slate-700/80 hover:border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 transition-colors">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={timezone}
                  onChange={(e) => onTimezoneChange(e.target.value)}
                  className="bg-transparent text-slate-100 font-medium text-xs focus:outline-none cursor-pointer pr-1"
                  aria-label="Časové pásmo"
                >
                  <option value="Europe/Prague" className="bg-[#151a26] text-slate-100">
                    Praha (SEČ/SELČ)
                  </option>
                  <option value="America/New_York" className="bg-[#151a26] text-slate-100">
                    ET (New York)
                  </option>
                  <option value="UTC" className="bg-[#151a26] text-slate-100">
                    UTC
                  </option>
                </select>
              </div>

              {/* Quick Excel Export button (Desktop) */}
              {onQuickExportExcel && (
                <button
                  onClick={onQuickExportExcel}
                  className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 transition-colors"
                  title="Stáhnout kompletní rozpis přímo do Excelu (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel (.xlsx)</span>
                </button>
              )}

              {/* Export Modal Trigger */}
              <button
                onClick={onOpenExport}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white shadow-sm transition-colors"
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
