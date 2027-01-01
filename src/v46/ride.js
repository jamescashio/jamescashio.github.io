// @ts-check
// On a stacked page, a phone or a tablet held upright, each station opens with a window of sky for its model, and the
// model lives in that window: it comes up the screen with the window, rests while the heading is at the top, and
// leaves with it when the page moves on. It never waits behind the words.
// This module is the arithmetic of that, read from the scroll alone. It touches nothing on the page.

const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) =>
  Math.min(b, Math.max(a, v));
const smooth = (/** @type {number} */ t) => t * t * (3 - 2 * t);

/**
 * @typedef {object} Page
 * @property {number[]} tops where each station begins on the page, in pixels; the first is the gate
 * @property {number} y how far the page is scrolled
 * @property {number} tall the height of the screen
 * @property {number[]} windows how tall each station's window of sky is; a missing one counts as a third of a screen
 * @property {number} gateTall how much open sky the first screen has above its headline
 */

/**
 * @param {Page} page
 * @returns {{ ride: number, top: number, tall: number }} `ride` is how far down the screen the sky sits, in screens.
 *   `top` and `tall` are the window that is on the screen now, in pixels: labels and worlds keep inside it.
 */
export function windowOfSky({ tops, y, tall, windows, gateTall }) {
  const last = tops.length - 1,
    high = (/** @type {number} */ k) => windows[k] || tall * 0.33;
  let i = 0;
  while (i < last && y >= tops[i + 1]) i++;
  // The next station's window counts from the moment it comes into view; until then the window is this station's.
  const k = i < last && tops[i + 1] - y < tall * 1.05 ? i + 1 : i;
  const top = tops[k] - y,
    height = k ? high(k) + tall * 0.04 : Math.min(tall * 0.37, gateTall - 14);
  // The flight out through the gate has the whole first screen: the gate does not ride.
  if (!i) return { ride: 0, top, tall: height };
  const gone = high(i) / tall + 0.05,
    leave = Math.max((tops[i] - y) / tall, -gone);
  if (i === last) return { ride: leave, top, tall: height };
  const arrive = Math.min((tops[i + 1] - y) / tall, 1.05);
  // Between the two, with neither window on the screen, the sky crosses from one to the other unseen.
  const a = tops[i] + gone * tall,
    b = tops[i + 1] - 1.05 * tall,
    from = Math.min(a, b),
    to = Math.max(a, b) + 1;
  return { ride: leave + (arrive - leave) * smooth(clamp((y - from) / (to - from), 0, 1)), top, tall: height };
}
