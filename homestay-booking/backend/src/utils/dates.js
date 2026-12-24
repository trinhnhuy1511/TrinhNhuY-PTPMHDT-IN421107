const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's local date as YYYY-MM-DD.
 */
export function getTodayDateStr(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validates whether a string is a real calendar date in YYYY-MM-DD format.
 */
export function isValidDateStr(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Parses YYYY-MM-DD into UTC midnight milliseconds.
 */
export function toUtcMs(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Computes integer nights between checkIn and checkOut (YYYY-MM-DD).
 */
export function diffNights(checkIn, checkOut) {
  return Math.round((toUtcMs(checkOut) - toUtcMs(checkIn)) / 86400000);
}

/**
 * Adds a signed integer number of days to a YYYY-MM-DD date string.
 */
export function addDays(dateStr, days) {
  const dt = new Date(toUtcMs(dateStr) + days * 86400000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks whether two half-open date ranges [aStart, aEnd) and [bStart, bEnd) overlap.
 * Same-day checkout/check-in (e.g. aEnd === bStart) is NOT an overlap.
 */
export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}
