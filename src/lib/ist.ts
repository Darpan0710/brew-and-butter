export const IST_TIMEZONE = 'Asia/Kolkata';

const istFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Returns the YYYY-MM-DD calendar date in Asia/Kolkata (IST).
 */
export function getIstDateKey(input: Date | string | number = new Date()): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const parts = istFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

/**
 * Returns the YYYY-MM month key and short display label in Asia/Kolkata (IST).
 */
export function getIstMonthKey(input: Date | string | number = new Date()): {
  key: string;
  label: string;
} {
  const date = input instanceof Date ? input : new Date(input);
  const parts = istFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value || '1970';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const label = date.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: IST_TIMEZONE,
  });
  return { key: `${year}-${month}`, label };
}

/**
 * Shifts a YYYY-MM-DD calendar date by deltaDays without UTC/midnight drift.
 */
export function shiftIstDateKey(baseDateKey: string, deltaDays: number): string {
  const anchor = new Date(`${baseDateKey}T12:00:00Z`);
  anchor.setUTCDate(anchor.getUTCDate() + deltaDays);
  return anchor.toISOString().slice(0, 10);
}

/**
 * Formats a YYYY-MM-DD IST business date using Asia/Kolkata timezone.
 */
export function formatIstDayLabel(dateKey: string, opts: Intl.DateTimeFormatOptions): string {
  const d = new Date(`${dateKey}T12:00:00+05:30`);
  return d.toLocaleDateString('en-IN', { ...opts, timeZone: IST_TIMEZONE });
}

/**
 * Returns current minutes since midnight (0..1439) in Asia/Kolkata (IST).
 */
export function getIstMinutesOfDay(input: Date = new Date()): number {
  const parts = istFormatter.formatToParts(input);
  let hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return hour * 60 + minute;
}
