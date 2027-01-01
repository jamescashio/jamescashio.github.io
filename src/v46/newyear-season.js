// @ts-check
// The New Year layer keeps its own calendar. It shows from Thu Dec 31, 2026 through Twelfth Night, Wed Jan 6, 2027, and
// is gone on Thu Jan 7, 2027, by the visitor's own clock, with no release needed to take it down. This file is only the
// dates, so the page can ask before it fetches anything; the layer itself is newyear.js.

/** The first day of the season, the turn of the year and the first day after it, as [year, month from zero, day]. */
export const SEASON_FROM = /** @type {const} */ ([2026, 11, 31]);
export const MIDNIGHT = /** @type {const} */ ([2027, 0, 1]);
export const SEASON_OVER = /** @type {const} */ ([2027, 0, 7]);

/**
 * Whether the fireworks may show at this moment, on the calendar of whoever is looking.
 * @param {Date} [now]
 */
export function inSeason(now = new Date()) {
  const at = now.getTime();
  return at >= new Date(...SEASON_FROM).getTime() && at < new Date(...SEASON_OVER).getTime();
}

/**
 * How long until the year turns where the visitor is, in whole seconds. Zero once it has.
 * @param {Date} [now]
 */
export function untilMidnight(now = new Date()) {
  return Math.max(0, Math.ceil((new Date(...MIDNIGHT).getTime() - now.getTime()) / 1000));
}
