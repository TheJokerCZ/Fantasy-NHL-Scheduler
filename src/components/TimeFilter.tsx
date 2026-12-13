import React from 'react';
import { Clock, RefreshCw, Zap, CheckCircle2 } from 'lucide-react';
import { dayjs, getCzechWeekMonday, formatLastUpdated } from '../lib/dateUtils';

interface TimeFilterProps {
  startDatetime: string; // YYYY-MM-DDTHH:mm
  endDatetime: string;   // YYYY-MM-DDTHH:mm
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
  timezone: string;
  onRefresh: () => void;
  isLoading: boolean;
  totalFilteredGames: number;
  lastUpdatedAt?: string | null;
}

export const TimeFilter: React.FC<TimeFilterProps> = ({
  startDatetime,
  endDatetime,
  onStartChange,
  onEndChange,
  timezone,
  onRefresh,
  isLoading,
  totalFilteredGames,
  lastUpdatedAt = null,
}) => {
  // Preset handlers
  const applyPreset = (preset: string) => {
    const now = dayjs().tz(timezone);
    const monday = getCzechWeekMonday(now);

    switch (preset) {
      case 'this_week': {
        // Monday 00:00 to next Monday 06:00 (captures Sunday night games extending into Monday morning CET)
        const nextMondayMorning = monday.add(7, 'day').hour(6).minute(0);
        onStartChange(monday.format('YYYY-MM-DDTHH:mm'));
        onEndChange(nextMondayMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'next_week': {
        const nextMonday = monday.add(7, 'day');
        const nextNextMondayMorning = nextMonday.add(7, 'day').hour(6).minute(0);
        onStartChange(nextMonday.format('YYYY-MM-DDTHH:mm'));
        onEndChange(nextNextMondayMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'tonight': {
        // Tonight 18:00 to tomorrow 06:00
        const tonight = now.hour(18).minute(0);
        const tomorrowMorning = now.add(1, 'day').hour(6).minute(0);
        onStartChange(tonight.format('YYYY-MM-DDTHH:mm'));
        onEndChange(tomorrowMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'weekend': {
        // Friday 18:00 to Monday 06:00
        const friday = monday.add(4, 'day').hour(18).minute(0);
        const mondayMorning = monday.add(7, 'day').hour(6).minute(0);
        onStartChange(friday.format('YYYY-MM-DDTHH:mm'));
        onEndChange(mondayMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'next_7_days': {
        onStartChange(now.format('YYYY-MM-DDTHH:mm'));
        onEndChange(now.add(7, 'day').format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'next_14_days': {
        onStartChange(now.format('YYYY-MM-DDTHH:mm'));
        onEndChange(now.add(14, 'day').format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'next_30_days': {
        onStartChange(now.format('YYYY-MM-DDTHH:mm'));
        onEndChange(now.add(30, 'day').format('YYYY-MM-DDTHH:mm'));
        break;
      }
      default:
        break;
    }
  };

  // Calculate duration between start and end
  const startDate = dayjs(startDatetime);
  const endDate = dayjs(endDatetime);
  const diffHours = endDate.diff(startDate, 'hour');
  const days = Math.floor(diffHours / 24);
  const hours = diffHours % 24;
  const isEndBeforeStart = endDate.isBefore(startDate);
  const formattedUpdated = formatLastUpdated(lastUpdatedAt, timezone);

  return (
    <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 mb-5">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-50 flex items-center gap-2">
            <Clock className="w-4 h-4 text-red-400" />
            Časové rozmezí analýzy
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Zadejte datum a čas v pásmu <span className="text-slate-200 font-medium">{timezone}</span>.
          </p>
        </div>

        {/* Quick status summary */}
        <div className="flex flex-wrap items-center gap-2">
          {formattedUpdated && (
            <div
              className="px-2.5 py-1.5 rounded-lg bg-[#1a202e] border border-slate-700/70 text-[11px] text-slate-400"
              title="Čas poslední automatické synchronizace rozpisu z oficiálního NHL API"
            >
              Aktualizováno: <span className="text-slate-200 font-mono font-semibold">{formattedUpdated}</span>
            </div>
          )}

          <div className="px-3 py-1.5 rounded-lg bg-[#1a202e] border border-slate-700/70 flex items-center gap-2 text-xs">
            <span className="text-slate-400">Okno:</span>
            <span className="font-semibold text-slate-100">
              {days > 0 ? `${days} d ` : ''}{hours} h
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">Zápasů:</span>
            <span className="font-bold text-red-400">{totalFilteredGames}</span>
          </div>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white rounded-lg border border-slate-700/80 text-xs font-medium transition-colors disabled:opacity-50"
            title="Znovu načíst data z NHL API"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-red-400' : 'text-slate-300'}`} />
            <span className="hidden sm:inline">Obnovit</span>
          </button>
        </div>
      </div>

      {/* Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Od Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            Od (Datum a čas)
          </label>
          <input
            type="datetime-local"
            value={startDatetime}
            onChange={(e) => onStartChange(e.target.value)}
            className="w-full bg-[#1a202e] border border-slate-600/80 hover:border-slate-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-50 font-mono focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-500/25 transition-all"
          />
          <p className="text-[11px] text-slate-400">
            Lokální čas ({timezone})
          </p>
        </div>

        {/* Do Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-400"></span>
            Do (Datum a čas)
          </label>
          <input
            type="datetime-local"
            value={endDatetime}
            onChange={(e) => onEndChange(e.target.value)}
            className={`w-full bg-[#1a202e] border rounded-xl px-3.5 py-2.5 text-sm text-slate-50 font-mono focus:outline-none focus:ring-2 transition-all ${
              isEndBeforeStart
                ? 'border-red-400 focus:border-red-400 focus:ring-red-500/30'
                : 'border-slate-600/80 hover:border-slate-500 focus:border-red-400 focus:ring-red-500/25'
            }`}
          />
          <p className="text-[11px] text-slate-400">
            {isEndBeforeStart ? (
              <span className="text-red-300 font-semibold">Chyba: Koncový čas je dříve než počáteční.</span>
            ) : (
              'Zápasy začínající po tomto čase se nezapočítají.'
            )}
          </p>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="mt-4 pt-4 border-t border-white/[0.07] flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mr-1">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          Rychlé volby:
        </span>

        <button
          onClick={() => applyPreset('this_week')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
        >
          Tento týden
        </button>

        <button
          onClick={() => applyPreset('next_week')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
        >
          Příští týden
        </button>

        <button
          onClick={() => applyPreset('tonight')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
          title="Dnešní noc od 18:00 do 06:00 ráno"
        >
          Dnešní noc (18h–06h)
        </button>

        <button
          onClick={() => applyPreset('weekend')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
        >
          Tento víkend
        </button>

        <button
          onClick={() => applyPreset('next_7_days')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
        >
          7 dní
        </button>

        <button
          onClick={() => applyPreset('next_14_days')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
        >
          14 dní
        </button>

        <button
          onClick={() => applyPreset('next_30_days')}
          className="px-3 py-1.5 rounded-lg bg-[#1a202e] hover:bg-[#232b3d] text-slate-200 hover:text-white border border-slate-700/70 text-xs font-medium transition-colors"
        >
          30 dní
        </button>
      </div>

      {/* Compact timezone & filtering note */}
      <div className="mt-3.5 pt-3 border-t border-white/[0.06] flex items-center gap-2 text-xs text-slate-400">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>
          Přepočet UTC → <span className="text-slate-200 font-medium">{timezone}</span> (včetně SEČ/SELČ). Počítají se jen potvrzené zápasy základní části (<span className="text-slate-200 font-mono">OK</span>); odložené (<span className="text-slate-200 font-mono">PPD</span>) jsou vyloučeny.
        </span>
      </div>
    </div>
  );
};
