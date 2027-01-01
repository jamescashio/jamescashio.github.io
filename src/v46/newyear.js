/* ============================================================
   Happy New Year: the fireworks layer of V46 Defiant. Temporary by design.

   The page fetches this file only while newyear-season.js says the season is on, and the season ends by itself on
   Thu Jan 7, 2027. Everything the layer does is here, in newyear-sky.js and in newyear.css. The rest of the page only
   offers the seams it uses: the sky takes a guest (sky.js, dress), Bit can wear something (bit-draw.js), E.V.E. can be
   taught words (eve.js) and the palette can take a command (palette.js). docs/v46/new-year.md says how it comes out.

   The record is never dressed up, sound stays by invitation, and motion off means no fireworks.
   ============================================================ */
import "./newyear.css";
import { $, $$, root, state } from "./util.js";
import { store, sky, STATIONS, motionOn, toast } from "./shell.js";
import { bit, bitSay, bitCheer, offerSound, BIT_LINES, BIT_JOKES } from "./bit.js";
import { EVE_MORE } from "./eve.js";
import { palette } from "./palette.js";
import { goTo } from "./nav.js";
import { audio, tone } from "./sound.js";
import { inSeason, untilMidnight } from "./newyear-season.js";
import { fireworks } from "./newyear-sky.js";

const KEY = "cashio-newyear";
let on = false,
  toasted = false;

/* ---------- what Bit says while it lasts ---------- */
const LINES = {
  arrival: "Happy New Year. The gate is open and the champagne is mostly harmless.",
  worlds: "New year, same worlds, plus seven aircraft. I recommend the starship. I am biased; I live there.",
  workshop: "Everything here can be taken apart. That was last year’s resolution too.",
  evidence: "This record was taken on the last day of 2026. It is aging better than the leftovers.",
  doug: "New year, same address. The human behind it reads every note. Say hello.",
};
const USUAL = { ...BIT_LINES };
const JOKES = [
  "My resolution for the new year is 3440 by 1440.",
  "I made one promise for 2027: fewer triangles. I lasted four seconds.",
];

/* ---------- Bit's party hat: a striped cone and a pompom, drawn over the glass by bit-draw.js ---------- */
function hat(ctx, size, c, r, t, look) {
  const w = r * 0.84,
    h = r * 0.68;
  ctx.save();
  ctx.translate(c + look.gazeX * r * 0.1 - r * 0.1, c - r * 0.62);
  ctx.rotate(-0.24 + look.gazeX * 0.1 + Math.sin(t * 1.9) * 0.03);
  const cone = new Path2D();
  cone.moveTo(-w / 2, 0);
  cone.lineTo(0, -h);
  cone.lineTo(w / 2, 0);
  cone.quadraticCurveTo(0, h * 0.2, -w / 2, 0);
  const paper = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  paper.addColorStop(0, "#5b93ff");
  paper.addColorStop(1, "#1c4bd0");
  ctx.fillStyle = paper;
  ctx.fill(cone);
  ctx.save();
  ctx.clip(cone);
  ctx.lineWidth = h * 0.15;
  ["#ffcf6b", "#ff4b57", "#ffcf6b"].forEach((c2, n) => {
    ctx.strokeStyle = c2;
    ctx.beginPath();
    ctx.moveTo(-w, -h * (0.06 + n * 0.3));
    ctx.lineTo(w, -h * (0.34 + n * 0.3));
    ctx.stroke();
  });
  ctx.restore();
  ctx.fillStyle = "#fff6df";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + t * 0.6;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.1, -h + Math.sin(a) * r * 0.1, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- sound, for visitors who turned it on: the climb, the bang, the crackle, and eight bars of bells ---------- */
/** A breath of noise through a filter. @param {number} at @param {number} dur @param {number} cut @param {number} gain */
function burst(at, dur, cut, gain) {
  const ctx = audio.ctx;
  if (!audio.on || !ctx) return;
  try {
    const n = Math.ceil(ctx.sampleRate * dur),
      buf = ctx.createBuffer(1, n, ctx.sampleRate),
      d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = buf;
    f.type = "lowpass";
    f.frequency.value = cut;
    g.gain.value = gain;
    s.connect(f)
      .connect(g)
      .connect(audio.out || ctx.destination);
    s.start(ctx.currentTime + at);
  } catch {
    /* sound is a nicety */
  }
}
const sounds = {
  climb: () => tone(520 + Math.random() * 180, 0.72, "sine", 0.016, 2.5),
  bang(kind) {
    // Light first, then the thump. There is no sound out here; a visitor who asked for some gets it a beat late.
    burst(0.1, 0.9, 240, 0.5);
    burst(0.1, 0.16, 1900, 0.13);
    tone(74, 0.5, "sine", 0.09, 0.5, 0.1);
    if (kind !== "mark")
      for (let i = 0; i < 9; i++) burst(0.55 + Math.random() * 1.1, 0.03, 7000, 0.06 + Math.random() * 0.05);
  },
  // Auld Lang Syne, the old tune: its first line, on bells.
  bells() {
    const beat = 0.42;
    let at = 0.5;
    for (const [f, n] of [
      [392, 1],
      [523.25, 1.5],
      [523.25, 0.5],
      [523.25, 1],
      [659.25, 1],
      [587.33, 1.5],
      [523.25, 0.5],
      [587.33, 1],
      [659.25, 1],
      [523.25, 1.5],
      [523.25, 0.5],
      [659.25, 1],
      [783.99, 1],
      [880, 3],
    ]) {
      tone(f * 2, 1.1, "sine", 0.026, 0, at);
      tone(f * 4.02, 0.5, "sine", 0.007, 0, at);
      tone(f, 0.9, "triangle", 0.012, 0, at);
      at += n * beat;
    }
  },
};

const show = fireworks({
  onLaunch: sounds.climb,
  onBurst: sounds.bang,
  onYear() {
    bitCheer();
    sounds.bang("year");
    sounds.bells();
    if (toasted) return;
    toasted = true;
    toast("Happy New Year. May your backups restore and your error messages be short.", 7000);
  },
  // While the year is written, the heart's label steps aside so the numbers can be read.
  writing: (is) => root.classList.toggle("year-up", is),
});

/* ---------- the greeting: one button beside the kicker, with a countdown until midnight where the visitor is ---------- */
const greet = document.createElement("button");
greet.type = "button";
greet.className = "ny-go";
greet.innerHTML = '<i aria-hidden="true">✦</i><b></b><span></span>';
let ticking = 0;
function label() {
  const left = untilMidnight(),
    two = (n) => String(n).padStart(2, "0");
  $("b", greet).textContent = left
    ? `2027 in ${Math.floor(left / 3600)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`
    : "Happy New Year";
  $("span", greet).textContent = left ? "Light one early" : "Light the fireworks";
  return left;
}
function count() {
  clearTimeout(ticking);
  const was = greet.dataset.left;
  const left = label();
  greet.dataset.left = String(left);
  if (left) ticking = setTimeout(count, 1000 - (Date.now() % 1000) + 4);
  // The year turned while this page was open.
  else if (was && was !== "0") {
    toasted = false;
    light(true);
  }
}
/** Light the show. @param {boolean} [byClock] */
function light(byClock = false) {
  if (!on) setNewYear(true);
  if (state.station !== 0) {
    // Midnight does not pull a reader off the page: somewhere else on it, the year is announced and nothing moves.
    if (byClock)
      return (sounds.bells(), bitCheer(), toast("Happy New Year. 2027 is here. Back to what you were reading.", 6000));
    goTo("arrival");
  }
  if (!sky || !motionOn()) {
    bitCheer();
    bit.redraw = true;
    return toast(
      motionOn()
        ? "Happy New Year. The sky is resting on this device, so please imagine the fireworks. They were excellent."
        : "Happy New Year. Motion is paused, so the fireworks are waiting politely.",
      6000,
    );
  }
  show.show();
  if (!byClock) offerSound("Fireworks are better with the bang. Want to hear them?");
}
greet.addEventListener("click", () => light());

/* ---------- press anywhere in the open sky and one goes off there ---------- */
let down = [0, 0],
  lastAt = 0;
addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]), { passive: true });
addEventListener("click", (e) => {
  const el = /** @type {Element} */ (e.target);
  if (!on || !sky || !motionOn() || state.jump > 0 || (state.station !== 0 && state.station !== 6)) return;
  if (el.closest("a,button,input,label,summary,video,dialog,p,h1,h2,h3,li,.hull,.hud,#bridge")) return;
  if (!e.detail || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || e.timeStamp - lastAt < 180) return;
  lastAt = e.timeStamp;
  show.at(e.clientX, e.clientY);
});

/* ---------- the switch, remembered in this browser ---------- */
const switches = $$("[data-improb]")
  .filter((b) => b.closest(".bit-acts, .sheet"))
  .map((b) => {
    const s = document.createElement("button");
    s.type = "button";
    s.className = "chip-btn";
    s.dataset.newyearToggle = "";
    b.after(s);
    s.addEventListener("click", () => toggle());
    return s;
  });
/** @param {boolean} want @param {boolean} [save] */
function setNewYear(want, save = true) {
  on = want;
  root.classList.toggle("newyear", on);
  if (save) store.set(KEY, on ? "on" : "off");
  const here = STATIONS[state.station],
    showing = bit.line.textContent.trim();
  Object.assign(BIT_LINES, USUAL, on ? LINES : {});
  // The line on the screen follows the switch, unless Bit has since said something else.
  if (here && (showing === USUAL[here] || showing === LINES[here])) {
    bit.line.textContent = BIT_LINES[here];
    if (bit.comms) bit.comms.textContent = BIT_LINES[here];
  }
  for (const joke of JOKES) {
    const at = BIT_JOKES.indexOf(joke);
    if (on && at < 0) BIT_JOKES.unshift(joke);
    if (!on && at >= 0) BIT_JOKES.splice(at, 1);
  }
  bit.look.wear = on ? hat : null;
  bit.redraw = true;
  greet.hidden = !on;
  show.light(on);
  for (const s of switches) {
    s.setAttribute("aria-pressed", String(on));
    s.textContent = on ? "New Year: on" : "New Year: off";
  }
  if (sky) sky.dirty();
}
function toggle() {
  setNewYear(!on);
  bitSay(on ? "The fireworks are back. So is the hat." : "Fireworks off. I am keeping the hat for next year.");
}

/* ---------- what E.V.E. learns for the week ---------- */
const greeting = () =>
  untilMidnight()
    ? "Not yet, by your clock. I do not publish a year before it is observed."
    : "Happy New Year. 2027 has been observed, dated and logged. 2026 is archived and its backup verified.";
for (const word of ["happy new year", "new year", "newyear", "2027"]) EVE_MORE.set(word, greeting);
for (const word of ["fireworks", "boom", "celebrate"])
  EVE_MORE.set(word, () => {
    setTimeout(() => light(), 700);
    return "Lighting the fuse. Sound does not travel in a vacuum, so any bang you hear is a courtesy.";
  });
EVE_MORE.set(
  "resolution",
  () => "Mine is to test one more restore than last year. He says his is to read fewer error messages. I will verify.",
);
EVE_MORE.set("resolutions", () => EVE_MORE.get("resolution")());
EVE_MORE.set("champagne", () => "Poured near the rack once. Once.");
EVE_MORE.set("2026", () => "A busy year. It is in the archive, under things that were learned the long way.");
EVE_MORE.set("auld lang syne", () => "Old friends should not be forgotten. Neither should old backups.");

/** Begin. Called once by main.js, after the sky is made, and only in season. */
export function startNewYear() {
  if (!inSeason()) return;
  $("#arrival .kicker").append(greet);
  palette.add({ label: "Light the New Year fireworks", hint: "2027", run: () => light() });
  if (sky) sky.dress(show.build);
  setNewYear(store.get(KEY) !== "off", false);
  count();
  // The first show waits for the gate to finish arriving, and for a visitor who is still there to see it.
  let tries = 0;
  const first = () => {
    if (!on || !sky || !motionOn() || tries++ > 60) return;
    if (show.ready() && state.boot >= 1 && !document.hidden && state.station === 0 && state.jump === 0) show.show();
    else setTimeout(first, 500);
  };
  first();
}
