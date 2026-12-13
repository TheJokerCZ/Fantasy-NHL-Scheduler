import React from 'react';
import { Calendar, Clock, RefreshCw, Zap, Info, CheckCircle2 } from 'lucide-react';
import { dayjs, DEFAULT_TIMEZONE } from '../lib/dateUtils';

interface TimeFilterProps {
  startDatetime: string; // YYYY-MM-DDTHH:mm
  endDatetime: string;   // YYYY-MM-DDTHH:mm
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
  timezone: string;
  onRefresh: () => void;
  isLoading: boolean;
  totalFilteredGames: number;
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
}) => {
  // Preset handlers
  const applyPreset = (preset: string) => {
    // Current time reference
    const now = dayjs().tz(timezone);

    switch (preset) {
      case 'prompt_example': {
        // Specific requirement example: 1.11.2026 18:00 to 13.12.2026 06:00
        onStartChange('2026-11-01T18:00');
        onEndChange('2026-12-13T06:00');
        break;
      }
      case 'this_week': {
        // Monday 00:00 to next Monday 06:00 (standard fantasy hockey matchup window + Sunday night games extending into Mon 06:00)
        const monday = now.startOf('week').add(1, 'day'); // Monday
        const nextMondayMorning = monday.add(7, 'day').hour(6).minute(0);
        onStartChange(monday.startOf('day').format('YYYY-MM-DDTHH:mm'));
        onEndChange(nextMondayMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'next_week': {
        const nextMonday = now.startOf('week').add(8, 'day').startOf('day');
        const nextNextMondayMorning = nextMonday.add(7, 'day').hour(6).minute(0);
        onStartChange(nextMonday.format('YYYY-MM-DDTHH:mm'));
        onEndChange(nextNextMondayMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'tonight': {
        // Tonight 18:00 to tomorrow 06:00 (crucial daily fantasy cutoff!)
        const tonight = now.hour(18).minute(0);
        const tomorrowMorning = now.add(1, 'day').hour(6).minute(0);
        onStartChange(tonight.format('YYYY-MM-DDTHH:mm'));
        onEndChange(tomorrowMorning.format('YYYY-MM-DDTHH:mm'));
        break;
      }
      case 'weekend': {
        // Friday 18:00 to Monday 06:00
        const friday = now.day(5).hour(18).minute(0);
        const mondayMorning = friday.add(3, 'day').hour(6).minute(0);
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
      case 'nov_2026': {
        onStartChange('2026-11-01T00:00');
        onEndChange('2026-11-30T23:59');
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

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 sm:p-5 shadow-2xl relative overflow-hidden">
      {/* Decorative top red accent line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-700 via-red-500 to-red-800" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-red-500" />
            Časové rozmezí analýzy
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Zadejte přesný datum a čas v lokálním pásmu <span className="text-red-400 font-semibold">{timezone}</span>.
          </p>
        </div>

        {/* Quick status summary */}
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-2 text-xs">
            <span className="text-zinc-400">Délka okna:</span>
            <span className="font-semibold text-white">
              {days > 0 ? `${days} d ` : ''}{hours} h
            </span>
            <span className="text-zinc-600">|</span>
            <span className="text-zinc-400">Zápasů:</span>
            <span className="font-bold text-red-400">{totalFilteredGames}</span>
          </div>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg border border-zinc-700 text-xs font-medium transition-colors disabled:opacity-50"
            title="Znovu načíst data z NHL API"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-red-500' : ''}`} />
            <span className="hidden sm:inline">Obnovit</span>
          </button>
        </div>
      </div>

      {/* Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Od Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>
            Od (Datum a čas):
          </label>
          <div className="relative">
            <input
              type="datetime-local"
              value={startDatetime}
              onChange={(e) => onStartChange(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all shadow-inner"
            />
          </div>
          <p className="text-[11px] text-zinc-400">
            Formát: DD.MM.YYYY HH:mm ({timezone})
          </p>
        </div>

        {/* Do Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
            <span className="flex h-2 w-2 rounded-full bg-red-500"></span>
            Do (Datum a čas):
          </label>
          <div className="relative">
            <input
              type="datetime-local"
              value={endDatetime}
              onChange={(e) => onEndChange(e.target.value)}
              className={`w-full bg-zinc-900 border rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none transition-all shadow-inner ${
                isEndBeforeStart 
                  ? 'border-red-500 focus:ring-1 focus:ring-red-500' 
                  : 'border-zinc-700/80 focus:border-red-500 focus:ring-1 focus:ring-red-500'
              }`}
            />
          </div>
          <p className="text-[11px] text-zinc-400">
            {isEndBeforeStart ? (
              <span className="text-red-400 font-semibold">Chyba: Koncový čas je dříve než počáteční!</span>
            ) : (
              `Zápasy začínající přesně po tomto čase nebudou započítány.`
            )}
          </p>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="mt-4 pt-3 border-t border-zinc-900 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-zinc-400 flex items-center gap-1 mr-1">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          Rychlé volby:
        </span>

        <button
          onClick={() => applyPreset('prompt_example')}
          className="px-2.5 py-1 rounded bg-red-950/70 hover:bg-red-900 text-red-200 border border-red-700/60 text-xs font-semibold transition-colors flex items-center gap-1"
          title="1.11.2026 18:00 - 13.12.2026 06:00 (Požadavek)"
        >
          <span>🎯 Příklad: 1.11. – 13.12.</span>
        </button>

        <button
          onClick={() => applyPreset('this_week')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
        >
          Tento týden
        </button>

        <button
          onClick={() => applyPreset('next_week')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
        >
          Příští týden
        </button>

        <button
          onClick={() => applyPreset('tonight')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
          title="Dnešní noc od 18:00 do 06:00 ráno"
        >
          Dnešní noc (18h-06h)
        </button>

        <button
          onClick={() => applyPreset('weekend')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
        >
          Tento víkend
        </button>

        <button
          onClick={() => applyPreset('next_7_days')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
        >
          7 dní
        </button>

        <button
          onClick={() => applyPreset('next_14_days')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
        >
          14 dní
        </button>

        <button
          onClick={() => applyPreset('nov_2026')}
          className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-medium transition-colors"
        >
          Celý listopad 2026
        </button>
      </div>

      {/* Timezone logic explanation badge */}
      <div className="mt-3.5 bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-2.5 flex items-start gap-2.5 text-xs text-zinc-400">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <span className="text-zinc-200 font-medium">Korektní oříznutí časových pásem: </span>
          Oficiální NHL zápasy jsou v API uloženy v UTC. Tento systém porovnává přesné časové značky převedené do vašeho pásma ({timezone}). Pokud nastavíte konec na <span className="text-white font-mono font-medium">06:00</span>, ranní zápasy začínající v 07:00 nebudou do součtu započteny.
        </div>
      </div>
    </div>
  );
};
