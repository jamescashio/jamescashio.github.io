// @ts-check
// Sound: effects only, by invitation, never a hum. This module is the engine: one audio context, one bus, a few
// recorded cues with a synth behind each in case a file is missing. It knows nothing of the page; the switch that
// turns it on, and the words Bit says about it, live with the page.

/**
 * @typedef {object} SoundState
 * @property {AudioContext | null} ctx
 * @property {AudioNode | null} out
 * @property {boolean} on
 * @property {Record<string, AudioBuffer>} buf
 * @property {boolean} loaded
 * @property {boolean} welcomed
 */
/** @type {SoundState} */
export const audio = { ctx: null, out: null, on: false, buf: {}, loaded: false, welcomed: false };
// One bus for every cue: a gentle limiter, so a voice line and its tones together never clip.
/** @param {AudioContext} ctx */
function bus(ctx) {
  if (audio.out) return audio.out;
  try {
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = -12;
    c.knee.value = 8;
    c.ratio.value = 6;
    c.attack.value = 0.003;
    c.release.value = 0.22;
    c.connect(ctx.destination);
    audio.out = c;
  } catch {
    audio.out = ctx.destination;
  }
  return audio.out;
}
export async function loadBuffers() {
  if (audio.loaded) return;
  audio.loaded = true;
  /** @type {[string, () => Promise<Response>][]} */
  const files = [
    ["fold", () => fetch("/sfx/fold.wav")],
    ["warp", () => fetch("/sfx/warp.wav")],
    ["welcome", () => fetch("/sfx/v45/welcome.mp3")],
    ["improb", () => fetch("/sfx/v45/improbable.mp3")],
    ["normal", () => fetch("/sfx/v45/normal.mp3")],
    ["meow", () => fetch("/sfx/v45/meow.mp3")],
    ["console-lock", () => fetch("/sfx/v45/console-lock.mp3")],
    ["console-route", () => fetch("/sfx/v45/console-route.mp3")],
  ];
  const ctx = audio.ctx;
  if (!ctx) return;
  for (const [name, load] of files) {
    try {
      const data = await (await load()).arrayBuffer();
      audio.buf[name] = await ctx.decodeAudioData(data);
    } catch {
      /* the synth covers a missing file */
    }
  }
}
/**
 * One synthesized note. Silent unless sound is on.
 * @param {number} freq
 * @param {number} [dur] seconds
 * @param {OscillatorType} [type]
 * @param {number} [gain]
 * @param {number} [slide] where the pitch ends, as a multiple of where it starts; 0 holds it
 * @param {number} [delay] seconds from now
 */
export function tone(freq, dur = 0.09, type = "sine", gain = 0.05, slide = 0, delay = 0) {
  if (!audio.on || !audio.ctx) return;
  try {
    const t = audio.ctx.currentTime + delay;
    const o = audio.ctx.createOscillator(),
      g = audio.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus(audio.ctx));
    o.start(t);
    o.stop(t + dur + 0.03);
  } catch {
    /* sound is a nicety; a refusal changes nothing else */
  }
}
/**
 * One recorded cue. Answers false when sound is off or the file never loaded, so the caller can fall back to the synth.
 * @param {string} name
 * @param {number} [gain]
 */
export function playBuf(name, gain = 0.5) {
  const b = audio.buf[name];
  if (!audio.on || !audio.ctx || !b) return false;
  try {
    const s = audio.ctx.createBufferSource(),
      g = audio.ctx.createGain();
    s.buffer = b;
    g.gain.value = gain;
    s.connect(g).connect(bus(audio.ctx));
    s.start();
  } catch {
    return false;
  }
  return true;
}
export const sfx = {
  lock() {
    if (playBuf("console-lock", 0.7)) return;
    tone(660, 0.07, "sine", 0.04);
    tone(990, 0.1, "sine", 0.035, 0, 0.07);
  },
  tap() {
    tone(520, 0.05, "triangle", 0.035);
  },
  route() {
    if (playBuf("console-route", 0.7)) return;
    tone(740, 0.06, "sine", 0.04);
    tone(1110, 0.08, "sine", 0.03, 0, 0.05);
  },
  hold() {
    tone(196, 0.28, "square", 0.022, 0.8);
  },
  knock() {
    tone(392, 0.7, "sine", 0.07, 0.5);
    tone(784, 0.5, "triangle", 0.025, 0.5, 0.01);
  },
  jump() {
    if (!playBuf("fold", 0.78)) tone(120, 1.6, "sawtooth", 0.03, 6);
  },
  land() {
    if (!playBuf("warp", 0.4)) tone(880, 0.5, "sine", 0.04, 0.4);
  },
  tick(i = 0) {
    tone(1180 + i * 22, 0.035, "triangle", 0.018);
  },
  meow() {
    if (!playBuf("meow", 0.8)) {
      tone(700, 0.18, "triangle", 0.04, 0.5);
      tone(520, 0.3, "triangle", 0.035, -0.4, 0.16);
    }
  },
  improb() {
    const voiced = playBuf("improb", 0.95);
    [262, 294, 330, 370, 415, 466, 523, 587, 659, 740, 831, 932, 1047].forEach((f, i) =>
      tone(f, 0.24, i % 2 ? "triangle" : "sine", voiced ? 0.011 : 0.03, 1.03, 0.9 + i * 0.3),
    );
  },
  normal() {
    tone(523, 0.12, "sine", 0.045);
    tone(784, 0.2, "sine", 0.04, 0, 0.1);
    tone(1047, 0.4, "sine", 0.035, 0, 0.22);
    playBuf("normal", 0.95);
  },
};
