const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** `true` for strings in the exact `yyyy-MM` format used by the API. */
export function isValidMonth(value: unknown): value is string {
  return typeof value === 'string' && MONTH_PATTERN.test(value);
}

/** `'2026-01'` → `'2025-12'`. Returns `null` for malformed input. */
export function previousMonth(month: string): string | null {
  if (!isValidMonth(month)) {
    return null;
  }
  return shiftMonth(month, -1);
}

/** Every month from `from` to `to` inclusive, in ascending order. */
export function monthRange(from: string, to: string): string[] {
  if (!isValidMonth(from) || !isValidMonth(to) || from > to) {
    return [];
  }
  const months: string[] = [];
  let cursor = from;
  // `yyyy-MM` strings sort chronologically, so plain string comparison is safe.
  while (cursor <= to) {
    months.push(cursor);
    cursor = shiftMonth(cursor, 1);
  }
  return months;
}

/** `'2026-07'` → `'Jul 2026'`. Falls back to the raw value when it cannot be parsed. */
export function formatMonthLabel(month: string): string {
  if (!isValidMonth(month)) {
    return String(month ?? '');
  }
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleString('en', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  const shiftedMonth = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${shiftedMonth}`;
}
