// Bit, the companion in the corner, and the sound switch he speaks for: the one time sound is offered, what he says
// and how he moves. The drawing is bit-draw.js and the sound engine is sound.js.
import { $, $$, clamp, state } from "./util.js";
import { drawBit } from "./bit-draw.js";
import { audio, loadBuffers, playBuf, sfx } from "./sound.js";
import { store, toast, finePointer, motionOn } from "./shell.js";

/* ---------- sound: the engine is sound.js; this is the switch, and the one time it is offered ---------- */
/*
 * Sound is offered once, the first time someone touches the gate with it off: Bit asks, and takes the answer for good.
 * The switch in the header stays the way to change one's mind. A visitor who has already used it is never asked.
 */
const soundAsk = $("[data-sound-ask]");
let askTimer = 0;
function closeAsk() {
  clearTimeout(askTimer);
  soundAsk.hidden = true;
}
export function offerSound(question) {
  if (audio.on || store.get("cashio-sound") || store.get("cashio-sound-asked")) return false;
  store.set("cashio-sound-asked", "yes");
  bit.bubble.classList.remove("on");
  soundAsk.hidden = false;
  $("[data-sound-q]").textContent = question;
  bit.look.glow = 1;
  bit.active = 4;
  // Left unanswered it steps aside, and the answer is taken as not now.
  askTimer = setTimeout(closeAsk, 16000);
  return true;
}
$("[data-sound-yes]").addEventListener("click", () => {
  closeAsk();
  setSound(true);
});
$("[data-sound-no]").addEventListener("click", () => {
  closeAsk();
  bitSay("Quiet it is. The switch is in the header if you change your mind.");
});
export async function setSound(on) {
  closeAsk();
  if (on) {
    try {
      audio.ctx = audio.ctx || new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)();
      await audio.ctx.resume();
    } catch {
      toast("This browser would not start audio.");
      return;
    }
    audio.on = true;
    await loadBuffers();
    if (!audio.welcomed && playBuf("welcome", 0.9)) {
      audio.welcomed = true;
      toast("Narrator: Welcome aboard. The machines can think. You still decide.", 6500);
    } else sfx.lock();
    bitSay("Sound is on. Effects only. No humming, I promise.");
  } else {
    audio.on = false;
    if (audio.ctx) audio.ctx.suspend().catch(() => {});
  }
  store.set("cashio-sound", on ? "on" : "off");
  $$("[data-sound]").forEach((b) => {
    b.setAttribute("aria-pressed", String(on));
    const w = b.querySelector("[data-waves]");
    if (w) w.setAttribute("opacity", on ? "1" : ".3");
    const l = b.querySelector("[data-sound-label]");
    if (l) l.textContent = on ? "Sound on" : "Sound off";
  });
}

/* ---------- Bit: the site's own glass icosahedron (drawn by bit-draw.js, shared with the rooms) ---------- */
export const bit = {
  look: {
    angle: 0.6,
    glow: 0,
    open: 0,
    held: 0,
    gazeX: 0,
    gazeY: 0,
    think: 0,
    pop: 0,
    blink: 0,
    moon: 0,
    gold: 0,
    // Something for Bit to wear, drawn over him by bit-draw.js. Nothing, most of the year.
    wear: null,
  },
  sparks: [],
  speak: 0,
  nextBlink: 3,
  active: 2,
  said: new Set(),
  sayTimer: 0,
  joke: 0,
  face: $("[data-bit-face]"),
  portrait: $("[data-bit-portrait]"),
  room: $("[data-bit-room]"),
  btn: $("[data-bit-open]"),
  // Where Bit sits on the screen, [x, y] of his centre. Measured in measure(), never inside a frame.
  at: /** @type {number[] | null} */ (null),
  panel: $("[data-bit-panel]"),
  line: $("[data-bit-line]"),
  bubble: $("[data-bit-say]"),
  comms: $("[data-comms]"),
};
export const BIT_LINES = {
  arrival: "Welcome aboard. The gate is open and the coffee is mostly harmless.",
  cinema:
    "Two films tonight. I am in the long one, twice. The short one has a hundred and fourteen machines and not one of me.",
  worlds: "Four worlds. I recommend the starship. I am biased; I live there.",
  workshop: "Everything here can be taken apart. Please put it back the way you found it.",
  helm: "Flip the private toggle and watch me refuse to phone the cloud.",
  evidence: "Numbers come with dates. Dates come with limits. Limits come with me.",
  doug: "The address is real. So is the human behind it.",
};
export const BIT_LANES = {
  hold: "You held it for a person. Correct. I would have done the same and then taken the credit.",
  research: "Research lane. Sources first, opinions second. E.V.E. approves.",
  workhorse: "Workhorse lane. Unglamorous, reliable, my favorite kind of hero.",
  synthesis: "Synthesis lane. Connected reasoning, with the assumptions kept for your review.",
};
export const BIT_JOKES = [
  "I tried to fold space. The fitted sheet is still winning.",
  "My plan for world domination was rejected. Apparently I need a parking permit.",
  "Why did the spaceship miss its meeting? Too many launch windows.",
  "I contain multitudes. Mostly triangles.",
];
/*
 * Bit does not talk over somebody who is reading. Before his line shows, the place it would stand in is looked at from
 * outside the frame: over a card, a film or a paragraph he waits, and after six seconds he keeps it to himself. The
 * line is always in his panel and on the bridge.
 */
const READING = "main :is(.hull, .show, .reel, .words, figure, video, p, h2, h3, li, a, button)";
function overCopy() {
  const r = bit.bubble.getBoundingClientRect();
  return [0.04, 0.5, 0.96].some((x) =>
    [0.1, 0.9].some((y) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)?.closest(READING)),
  );
}
function showLine(text, tries = 0) {
  // The words go in first, unseen: the line is measured at the size it will have.
  bit.bubble.textContent = text;
  if (bit.panel.hidden && soundAsk.hidden && !overCopy()) {
    bit.bubble.classList.add("on");
    // He stops when his time is up, or as soon as the page brings something to read under him.
    const until = performance.now() + 4200;
    bit.sayTimer = setTimeout(function still() {
      if (performance.now() > until || overCopy()) bit.bubble.classList.remove("on");
      else bit.sayTimer = setTimeout(still, 350);
    }, 350);
  } else if (tries < 20) bit.sayTimer = setTimeout(showLine, 300, text, tries + 1);
}
export function bitSay(text, bubble = true) {
  bit.line.textContent = text;
  if (bit.comms) bit.comms.textContent = text;
  bit.look.glow = 1;
  bit.speak = 1.6;
  bit.active = 4;
  if (bubble && bit.panel.hidden && soundAsk.hidden) {
    bit.bubble.classList.remove("on");
    clearTimeout(bit.sayTimer);
    bit.sayTimer = setTimeout(showLine, 60, text);
  }
}
export function bitCheer() {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2,
      v = 0.5 + Math.random() * 0.7;
    bit.sparks.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
  }
  bit.look.pop = 1;
  bit.look.glow = 1;
}
export function bitTick(dt, t) {
  const L = bit.look,
    on = motionOn();
  if (on) {
    bit.active = Math.max(0, bit.active - dt);
    L.angle += dt * ((bit.active > 0 ? 0.9 : 0.16) + state.improb * 7);
    L.gold += (state.improb - L.gold) * (1 - Math.exp(-6 * dt));
    L.moon += dt * (1.2 + L.think * 3.2);
    L.glow += (0 - L.glow) * (1 - Math.exp(-2.2 * dt));
    L.pop += (0 - L.pop) * (1 - Math.exp(-6 * dt));
    bit.speak = Math.max(0, bit.speak - dt);
    const openT = bit.speak > 0 ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
    L.open += (openT - L.open) * (1 - Math.exp(-10 * dt));
    L.held += ((state.lane === "hold" && state.station === 4 ? 1 : 0) - L.held) * (1 - Math.exp(-4 * dt));
    L.think += (state.thinking - L.think) * (1 - Math.exp(-5 * dt));
    if (finePointer.matches && bit.at) {
      const gx = clamp(((state.pointer.x * 0.5 + 0.5) * innerWidth - bit.at[0]) / 520, -1, 1);
      const gy = clamp(((-state.pointer.y * 0.5 + 0.5) * innerHeight - bit.at[1]) / 520, -1, 1);
      L.gazeX += (gx - L.gazeX) * (1 - Math.exp(-5 * dt));
      L.gazeY += (gy - L.gazeY) * (1 - Math.exp(-5 * dt));
    }
    bit.nextBlink -= dt;
    if (bit.nextBlink < 0) {
      bit.nextBlink = 2.6 + Math.random() * 4;
      bit.blinkT = 0.16;
    }
    if (bit.blinkT > 0) {
      bit.blinkT -= dt;
      L.blink = Math.sin(clamp(1 - bit.blinkT / 0.16, 0, 1) * Math.PI);
    } else L.blink = 0;
    for (const s of bit.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt * 1.5;
    }
    bit.sparks = bit.sparks.filter((s) => s.life > 0);
  }
  if (!on && bit.drawn && !bit.redraw) return;
  bit.drawn = true;
  bit.redraw = false;
  drawBit(bit.face.getContext("2d"), bit.face.width, on ? t : 0.4, L, bit.sparks);
  if (!bit.panel.hidden) drawBit(bit.portrait.getContext("2d"), bit.portrait.width, on ? t : 0.4, L);
  if ($("#room").open) drawBit(bit.room.getContext("2d"), bit.room.width, on ? t : 0.4, L);
}
export function bitPanel(open) {
  bit.panel.hidden = !open;
  bit.btn.setAttribute("aria-expanded", String(open));
  bit.bubble.classList.remove("on");
  bit.redraw = true;
  if (open) {
    bit.look.pop = 1;
    bit.active = 4;
    sfx.tap();
    $("[data-bit-joke]").focus({ preventScroll: true });
  } else bit.btn.focus({ preventScroll: true });
}
