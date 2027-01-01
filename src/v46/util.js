/* Helpers and the one state object shared by the page's files (main.js and its parts) and the sky's (sky.js and its). */
/** @type {(s: string, r?: ParentNode) => any} */
export const $ = (s, r = document) => r.querySelector(s);
/** @type {(s: string, r?: ParentNode) => any[]} */
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const root = document.documentElement;
/** @type {(v: number, a: number, b: number) => number} */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** @type {(a: number, b: number, k: number) => number} */
export const mix = (a, b, k) => a + (b - a) * k;
/** @type {(t: number) => number} */
export const smooth = (t) => t * t * (3 - 2 * t);

export const state = {
  p: 0,
  // the page's scroll position as the frame read it, so the sky never has to ask
  y: 0,
  // one request on its round trip through the workshop: how far along it is, and which host Hermes chose
  send: 0,
  sendHost: "zeus",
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
  // how hidden the gate is, from 0 to 1 (v46/sky-cloak.js)
  cloak: 0,
  // whether a visitor is crossing the sky (v46/flyby-sky.js), so the gate's own small traffic waits for it
  contact: false,
  jumping: false,
  /** @type {string | null} */
  world: null,
  /** @type {string | null} */
  hoverWorld: null,
  lane: "workhorse",
  /** @type {string | null} */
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
/**
 * @param {number} count how many lights the row has
 * @param {number} lit how many of them are on
 * @param {number[]} order the places that go dark first
 * @returns {Set<number>} the dark places
 */
export function darkSlots(count, lit, order) {
  const want = Math.max(0, count - lit);
  /** @type {Set<number>} */
  const dark = new Set();
  for (const i of [...order, ...Array.from({ length: count }, (_, k) => k)]) {
    if (dark.size >= want) break;
    if (i < count) dark.add(i);
  }
  return dark;
}

/**
 * The legs of one request's round trip, shared by the drawing and the sky so the two never disagree:
 * 0 you to Hermes, 1 Hermes decides, 2 Hermes to the host, 3 the host works, 4 the result comes home.
 * @param {number} k how far along the whole trip, from 0 to 1
 * @returns {[number, number]} the leg, and how far along that leg
 */
export function sendLeg(k) {
  const ends = [0.24, 0.3, 0.54, 0.66, 1];
  let from = 0;
  for (let leg = 0; leg < ends.length; leg++) {
    if (k <= ends[leg] || leg === ends.length - 1) return [leg, clamp((k - from) / (ends[leg] - from), 0, 1)];
    from = ends[leg];
  }
  return [4, 1];
}
