import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import isBetween from 'dayjs/plugin/isBetween.js';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isBetween);
dayjs.extend(customParseFormat);

export const DEFAULT_TIMEZONE = 'Europe/Prague';
export const NHL_SCHEDULE_TIMEZONE = 'America/New_York';

export const CZECH_DAYS_SHORT = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
export const CZECH_DAYS_LONG = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];

// Czech pluralization for games:
// 1 zápas
// 2, 3, 4 zápasy
// 0, 5+ zápasů
export function formatGameCountCzech(count: number): string {
  if (count === 1) {
    return '1 zápas';
  }
  if (count >= 2 && count <= 4) {
    return `${count} zápasy`;
  }
  return `${count} zápasů`;
}

/**
 * Format a Date object to YYYY-MM-DDTHH:mm string in a given timezone
 */
export function formatToInputString(date: Date, tz: string = DEFAULT_TIMEZONE): string {
  return dayjs(date).tz(tz).format('YYYY-MM-DDTHH:mm');
}

/**
 * Convert a datetime string (YYYY-MM-DDTHH:mm) entered in a specific timezone
 * to UTC unix timestamp in milliseconds
 */
export function parseLocalInputToUtcMs(inputStr: string, tz: string = DEFAULT_TIMEZONE): number {
  return dayjs.tz(inputStr, tz).valueOf();
}

/**
 * Formats an ISO UTC time to human-readable string in user's timezone
 * e.g. "Po 1.11. 01:00 SEČ"
 */
export function formatGameTimeInTz(isoUtc: string, tz: string = DEFAULT_TIMEZONE): {
  dayName: string;
  dayAbbrev: string;
  formattedDate: string;
  formattedTime: string;
  fullString: string;
  dateKey: string;
} {
  const d = dayjs.utc(isoUtc).tz(tz);
  const dayIndex = d.day();
  const dayAbbrev = CZECH_DAYS_SHORT[dayIndex];
  const dayName = CZECH_DAYS_LONG[dayIndex];
  const formattedDate = d.format('D.M.YYYY');
  const formattedTime = d.format('HH:mm');
  const dateKey = d.format('YYYY-MM-DD');

  return {
    dayName,
    dayAbbrev,
    formattedDate,
    formattedTime,
    fullString: `${dayAbbrev} ${formattedDate} ${formattedTime}`,
    dateKey,
  };
}

/**
 * Checks if game's UTC start time falls within [startUtcMs, endUtcMs]
 */
export function isGameInUtcWindow(
  gameStartTimeUTC: string,
  startUtcMs: number,
  endUtcMs: number
): boolean {
  const gameMs = dayjs.utc(gameStartTimeUTC).valueOf();
  return gameMs >= startUtcMs && gameMs <= endUtcMs;
}

/**
 * Returns the NHL slate calendar date (YYYY-MM-DD) in Eastern Time (America/New_York).
 */
export function getNhlGameDateKey(isoUtc: string): string {
  return dayjs.utc(isoUtc).tz(NHL_SCHEDULE_TIMEZONE).format('YYYY-MM-DD');
}

/**
 * Returns Monday 00:00 of the Czech/ISO week containing `d` (Monday = start of week).
 */
export function getCzechWeekMonday(d: dayjs.Dayjs): dayjs.Dayjs {
  const offset = (d.day() + 6) % 7;
  return d.subtract(offset, 'day').startOf('day');
}

/**
 * Formats an ISO timestamp into DD.MM.YYYY HH:mm in the selected timezone.
 */
export function formatLastUpdated(isoUtc: string | null, tz: string = DEFAULT_TIMEZONE): string | null {
  if (!isoUtc) return null;
  const parsed = dayjs.utc(isoUtc);
  if (!parsed.isValid()) return null;
  return parsed.tz(tz).format('DD.MM.YYYY HH:mm');
}

/**
 * Fantasy hockey off-nights fallback (when full-day slate count is unavailable):
 * Evaluated in NHL Eastern Time (America/New_York) because European night games
 * shift past midnight and would otherwise invert the day of week.
 */
export function isOffNightInTz(isoUtc: string, _tz: string = DEFAULT_TIMEZONE): boolean {
  const d = dayjs.utc(isoUtc).tz(NHL_SCHEDULE_TIMEZONE);
  const day = d.day(); // 0 is Sunday, 1 is Monday, 3 is Wednesday, 5 is Friday
  return day === 0 || day === 1 || day === 3 || day === 5;
}

export { dayjs };
