// @ts-check
// Deck the Hulls keeps its own calendar. The holiday layer shows from Tue Dec 1, 2026 through Fri Dec 25, 2026 and is
// gone on Sat Dec 26, 2026, by the visitor's own clock, with no release needed to take it down. This file is only the
// dates, so the page can ask before it fetches anything; the layer itself is holiday.js.

/** The first day of the season and the first day after it, as [year, month from zero, day]. */
export const SEASON_FROM = /** @type {const} */ ([2026, 11, 1]);
export const SEASON_OVER = /** @type {const} */ ([2026, 11, 26]);

/**
 * Whether the holiday layer may show at this moment, on the calendar of whoever is looking.
 * @param {Date} [now]
 */
export function inSeason(now = new Date()) {
  const at = now.getTime();
  return at >= new Date(...SEASON_FROM).getTime() && at < new Date(...SEASON_OVER).getTime();
}
