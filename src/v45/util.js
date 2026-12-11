/* Helpers and the one state object shared by the page (main.js) and its sky (sky.js). */
/** @type {(s: string, r?: ParentNode) => any} */
export const $ = (s, r = document) => r.querySelector(s);
/** @type {(s: string, r?: ParentNode) => any[]} */
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const root = document.documentElement;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (t) => t * t * (3 - 2 * t);

export const state = {
  p: 0,
  // the page's scroll position as the frame read it, so the sky never has to ask
  y: 0,
  // where each station begins on the page, as last measured
  /** @type {number[]} */
  tops: [0],
  pTarget: 0,
  station: -1,
  vel: 0,
  pointer: { x: 0, y: 0 },
  damped: { x: 0, y: 0 },
  motion: true,
  jump: 0,
  jumping: false,
  world: null,
  hoverWorld: null,
  lane: "workhorse",
  find: null,
  energy: 0,
  knockAngle: 0,
  knocks: 0,
  warpKick: 0,
  thinking: 0,
  mode: "desk",
  improb: 0,
  improbK: 0,
  house: false,
  veil: 0,
  keys: true,
};

/*
 * Which lights are dark. A record with `lit` of `count` running darkens the rest, always in the same places
 * along the row, so the ring in the sky and the chips on the page show the same bays.
 */
export const BAY_ORDER = [13, 6, 17, 3, 9, 19, 1, 11, 15, 5, 20, 8, 2, 16, 10, 0, 18, 4, 12, 7, 14];
export const HATCH_ORDER = [2, 0, 1];
export function darkSlots(count, lit, order) {
  const want = Math.max(0, count - lit);
  const dark = new Set();
  for (const i of [...order, ...Array.from({ length: count }, (_, k) => k)]) {
    if (dark.size >= want) break;
    if (i < count) dark.add(i);
  }
  return dark;
}
