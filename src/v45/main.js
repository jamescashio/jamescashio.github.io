/* ============================================================
   cAshIo V45 Heart of Gold. One page, one animation loop.
   Order in this file: helpers, state, motion, sound, Bit, E.V.E., helm, evidence,
   cinema, worlds and the jump, navigation, palette. The sky and the boot follow.
   ============================================================ */
import { gsap } from "gsap";
import Lenis from "lenis";
import { applyLegacyRoute } from "../v44/legacy.ts";
import { decodeRoute, route, shareHref } from "../v44/route.ts";
import { $, $$, root, clamp, mix, state, darkSlots, sendLeg, BAY_ORDER } from "./util.js";
import { createSky } from "./sky.js";
import { drawBit } from "./bit-draw.js";
import "./heart-of-gold.css";

root.classList.add("js");
const G = gsap;
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage is a convenience only */
    }
  },
};
// The record arrives in the markup, filled from status.json at build time; the page never types a figure.
const recEl = $("#rec");
const RECORD = JSON.parse(recEl.dataset.record),
  WORLDS = JSON.parse(recEl.dataset.worlds);
const REC = {
  day: RECORD.verifiedDay,
  iso: recEl.dataset.verified,
  law: RECORD.law,
  withheld: RECORD.withheld,
  release: RECORD.release,
  containers: [RECORD.containers.running, RECORD.containers.documented],
  vms: [RECORD.virtualMachines.running, RECORD.virtualMachines.documented],
  hosts: RECORD.cluster.hostsOnline,
  snaps: [RECORD.backup.latestVerified, RECORD.backup.latestChecked, RECORD.backup.snapshotsListed],
};
const SAY_NUM = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
  "twenty",
];
const spell = (n) => (n < SAY_NUM.length ? SAY_NUM[n] : String(n));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// The fleet chips are the record too: one per container, the stopped ones dark, in the ring's own places.
const DARK_CHIPS = darkSlots(REC.containers[1], REC.containers[0], BAY_ORDER);
for (const box of $$(".bays"))
  box.replaceChildren(
    ...Array.from({ length: REC.containers[1] }, (_, i) => {
      const chip = document.createElement("i");
      chip.style.setProperty("--i", String(i));
      if (DARK_CHIPS.has(i)) chip.className = "off";
      return chip;
    }),
  );
const STATIONS = ["arrival", "cinema", "worlds", "workshop", "helm", "evidence", "doug"];
const STATION_NAMES = ["Arrival", "Cinema", "Worlds", "Workshop", "Helm", "Evidence", "Doug"];
const sections = STATIONS.map((id) => document.getElementById(id));

let readyLights = () => {};
let sky = null,
  lenis = null;

/* ---------- toast ---------- */
const toastEl = $("[data-toast]");
let toastTimer = 0;
function toast(text, ms = 3200) {
  toastEl.textContent = text;
  toastEl.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("on"), ms);
}

/* ---------- motion: one switch, honored everywhere ---------- */
const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(pointer: fine)");
const motionOn = () => state.motion;
function setMotion(on, save = true) {
  state.motion = on;
  root.dataset.motion = on ? "on" : "off";
  if (save) store.set("cashio-motion", on ? "on" : "off");
  $$("[data-motion-toggle]").forEach((b) => {
    // The name says what pressing it does, and holds the words on the button.
    b.setAttribute("aria-label", on ? "Pause motion" : "Resume motion");
    const t = b.querySelector(".txt") || b;
    if (b.querySelector(".txt")) t.firstChild.textContent = on ? "Pause" : "Resume";
    else b.textContent = on ? "Pause motion" : "Resume motion";
    const ico = b.querySelector(".ico");
    if (ico) ico.textContent = on ? "❙❙" : "▶";
  });
  $$("main svg").forEach((s) => {
    try {
      on ? s.unpauseAnimations() : s.pauseAnimations();
    } catch {
      /* not animated */
    }
  });
  if (lenis) lenis.options.smoothWheel = on;
  if (!on && improbTl) improbTl.progress(1);
  if (!on && sendTl) sendTl.progress(1);
  if (sky) sky.dirty();
}

/* ---------- sound: effects only, by invitation, never a hum ---------- */
const audio = { ctx: null, out: null, on: false, buf: {}, loaded: false, welcomed: false };
// One bus for every cue: a gentle limiter, so a voice line and its tones together never clip.
function bus() {
  if (audio.out || !audio.ctx) return audio.out || audio.ctx?.destination;
  try {
    const c = audio.ctx.createDynamicsCompressor();
    c.threshold.value = -12;
    c.knee.value = 8;
    c.ratio.value = 6;
    c.attack.value = 0.003;
    c.release.value = 0.22;
    c.connect(audio.ctx.destination);
    audio.out = c;
  } catch {
    audio.out = audio.ctx.destination;
  }
  return audio.out;
}
async function loadBuffers() {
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
  for (const [name, load] of files) {
    try {
      const data = await (await load()).arrayBuffer();
      audio.buf[name] = await audio.ctx.decodeAudioData(data);
    } catch {
      /* the synth covers a missing file */
    }
  }
}
function tone(freq, dur = 0.09, type = "sine", gain = 0.05, slide = 0, delay = 0) {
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
    o.connect(g).connect(bus());
    o.start(t);
    o.stop(t + dur + 0.03);
  } catch {
    /* sound is a nicety; a refusal changes nothing else */
  }
}
function playBuf(name, gain = 0.5) {
  const b = audio.buf[name];
  if (!audio.on || !audio.ctx || !b) return false;
  try {
    const s = audio.ctx.createBufferSource(),
      g = audio.ctx.createGain();
    s.buffer = b;
    g.gain.value = gain;
    s.connect(g).connect(bus());
    s.start();
  } catch {
    return false;
  }
  return true;
}
const sfx = {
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
function offerSound(question) {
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
async function setSound(on) {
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
const bit = {
  look: { angle: 0.6, glow: 0, open: 0, held: 0, gazeX: 0, gazeY: 0, think: 0, pop: 0, blink: 0, moon: 0, gold: 0 },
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
const BIT_LINES = {
  arrival: "Welcome aboard. The gate is open and the coffee is mostly harmless.",
  cinema:
    "The new film runs two minutes. I am in it twice. Next door, the Arms Atlas has a hundred and six drawings and not one of me.",
  worlds: "Four worlds. I recommend the starship. I am biased; I live there.",
  workshop: "Everything here can be taken apart. Please put it back the way you found it.",
  helm: "Flip the private toggle and watch me refuse to phone the cloud.",
  evidence: "Numbers come with dates. Dates come with limits. Limits come with me.",
  doug: "The address is real. So is the human behind it.",
};
const BIT_LANES = {
  hold: "You held it for a person. Correct. I would have done the same and then taken the credit.",
  research: "Research lane. Sources first, opinions second. E.V.E. approves.",
  workhorse: "Workhorse lane. Unglamorous, reliable, my favorite kind of hero.",
  synthesis: "Synthesis lane. Connected reasoning, with the assumptions kept for your review.",
};
const BIT_JOKES = [
  "I tried to fold space. The fitted sheet is still winning.",
  "My plan for world domination was rejected. Apparently I need a parking permit.",
  "Why did the spaceship miss its meeting? Too many launch windows.",
  "I contain multitudes. Mostly triangles.",
];
function bitSay(text, bubble = true) {
  bit.line.textContent = text;
  if (bit.comms) bit.comms.textContent = text;
  bit.look.glow = 1;
  bit.speak = 1.6;
  bit.active = 4;
  if (bubble && bit.panel.hidden && soundAsk.hidden) {
    bit.bubble.textContent = text;
    bit.bubble.classList.add("on");
    clearTimeout(bit.sayTimer);
    bit.sayTimer = setTimeout(() => bit.bubble.classList.remove("on"), 4200);
  }
}
function bitCheer() {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2,
      v = 0.5 + Math.random() * 0.7;
    bit.sparks.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
  }
  bit.look.pop = 1;
  bit.look.glow = 1;
}
function bitTick(dt, t) {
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
function bitPanel(open) {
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

/* ---------- E.V.E.: a real terminal over the printed record ---------- */
const EGGS = new Map(
  Object.entries({
    drummer: "Captain on deck. Steady hands, clear orders, and nobody gets left behind.",
    42: "Correct. You have not told me the question, though.",
    towel: "Towel located. Panic level holding at zero.",
    spice: "The tokens must flow. Your data must not.",
    butlerian: "The old rule still holds: machines do not get the final say. Neither do I.",
    yeager:
      "Tue Oct 14, 1947. Mach 1 with two cracked ribs and a broom handle to latch the hatch. Test what you trust.",
    rutan: "Burt Rutan built light and tested honestly. Then he flew it anyway.",
    kelly:
      "Kelly Johnson ran the Skunk Works with a small team and short reports. I am trying to learn the second part.",
    tron: "I am on the users’ side. It is in my job description, under other duties as assigned.",
    sudo: "Nice try. The human is in command, and that human is not the terminal.",
    hotsauce: "Spicy. Carry on.",
    hello: "Hello. Don’t panic.",
    bit: "Bit is in the corner, rehearsing jokes about triangles.",
    teapot: "You are not a teapot. I checked.",
    icosahedron: "Twenty faces, twelve corners, thirty edges and an opinion for each.",
    triangle: "He prefers icosahedron. He will tell you so.",
    cloud: "No clouds were harmed. One was unsubscribed.",
    navigator: "A Navigator sees the safe path through folded space. You still choose where to go.",
    "kobayashi maru": "A test of character, not a no win scenario. I logged the attempt and the date.",
    "open the pod bay doors": "Happily. I only ask a person first. It is a thing I do.",
    hal: "Calm chassis, better manners. The doors open when a person says so.",
    "make it so": "Aye. Subject to the usual gates.",
    expanse: "Remember the Cant. Also remember to check the date on the record.",
    ds9: "The station holds. So does the snapshot count.",
    dune: "Fear is the mind killer. Stale data is a close second.",
    "dont panic": "Excellent policy. Towel status: located.",
    "don’t panic": "Excellent policy. Towel status: located.",
    "don't panic": "Excellent policy. Towel status: located.",
    sound: "The speaker switch is in the header. I only do words.",
    coffee: "Mostly harmless. Bit drinks it anyway, which explains a great deal.",
    tea: "The dispenser tried. What arrived was warm, confident and not tea.",
    marvin: "A robot with a brain that size would find this console beneath it. I find it roomy.",
    zaphod: "Two heads are not better than one. Ask anyone who has had to brief both.",
    vogon: "No poetry will be read on this deck. That is a promise and a safety rule.",
    normality: "Normal is a setting. I keep it next to the towel.",
    gold: "The heart at the center of the gate. It beats twice, rests, and is up to something.",
  }),
);
const eve = (() => {
  const box = $("[data-eve]"),
    log = $("[data-eve-log]"),
    form = $("[data-eve-form]"),
    input = $("#eve-in");
  let queue = Promise.resolve(),
    spoke = false;
  const type = (p, text) =>
    new Promise((done) => {
      if (!motionOn()) {
        p.textContent = text;
        return done();
      }
      let i = 0;
      state.thinking = 1;
      const step = () => {
        if (!motionOn()) {
          p.textContent = text;
          state.thinking = 0;
          return done();
        }
        i = Math.min(text.length, i + 4);
        p.textContent = text.slice(0, i);
        log.scrollTop = log.scrollHeight;
        if (i < text.length) setTimeout(step, 12);
        else {
          state.thinking = 0;
          bit.look.glow = 0.7;
          done();
        }
      };
      step();
    });
  const say = (text, cls) => {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    log.appendChild(p);
    while (log.children.length > 60) log.firstElementChild.remove();
    if (cls) {
      p.textContent = text;
      log.scrollTop = log.scrollHeight;
      return;
    }
    queue = queue.then(() => type(p, text));
  };
  const run = (raw, byVisitor = true) => {
    const cmd = String(raw).trim().toLowerCase().slice(0, 40);
    if (!cmd) return;
    if (byVisitor) {
      spoke = true;
      log.setAttribute("aria-live", "polite");
      say(cmd, "you");
      sfx.tap();
    }
    if (cmd === "clear") {
      log.replaceChildren();
      return;
    }
    if (cmd === "help") {
      say(
        "Commands: status, backups, limits, sources, law, version, whoami, helm, fleet, knock, zoom, improbability, clear.",
      );
      say("There are other words I answer to. Curiosity is encouraged.");
      return;
    }
    if (cmd === "zoom") {
      state.warpKick = 1;
      sfx.land();
      return say("Engaging. Hold on to something that is not a houseplant.");
    }
    if (cmd === "helm") {
      say("Helm is yours. Try the private toggle.");
      return goTo("helm");
    }
    if (cmd === "fleet" || cmd === "ring") {
      setFind("bays");
      return say("Look outside. Every lit bay on the ring is a container that was running when it was counted.");
    }
    if (cmd === "knock") {
      knock();
      return say("Knocked. The gate answers every time, and it keeps count.");
    }
    if (cmd === "admiral") {
      knock();
      bitCheer();
      return say("Welcome back, Admiral. The record is where you left it.");
    }
    if (cmd === "improbability" || cmd === "improbable" || cmd === "heart of gold" || cmd === "drive") {
      improbable();
      return say("Improbability drive engaged. The record will be exactly as you left it. That part is certain.");
    }
    if (cmd === "whoami") return say("A visitor with the helm. I keep the receipts.");
    if (cmd === "sources")
      return say(
        "This record: /status.json. Earlier dated records live under /evidence/. Nothing here calls a private service.",
      );
    if (cmd === "version")
      return say(
        `${REC.release.version} ${REC.release.name}, updated ${REC.release.updated}. The previous edition, V44 Navigator, is kept at /v44/.`,
      );
    if (cmd === "cat" || cmd === "meow" || cmd === "gracie") {
      sfx.meow();
      return say("The cat was not consulted. Again.");
    }
    const egg = EGGS.get(cmd);
    if (egg) return say(egg);
    if (cmd === "opening")
      return say(
        `Record of ${REC.day} loaded. ${REC.withheld.length} items are withheld, each with its reason. Ask me for status, backups or limits.`,
      );
    if (cmd === "status")
      return say(
        `Observed ${REC.day}. ${REC.containers[0]} of ${REC.containers[1]} containers running, ${REC.vms[0]} of ${REC.vms[1]} virtual machines, ${REC.hosts} hosts reporting. Inventory, not application health.`,
      );
    if (cmd === "backups")
      return say(
        `${REC.snaps[0]} of ${REC.snaps[1]} latest reported snapshots passed their integrity check, from ${REC.snaps[2]} listed. No new restore rehearsal was run, so full recovery is unproven.`,
      );
    if (cmd === "law") return say(REC.law);
    if (cmd === "limits" || cmd === "withheld") {
      say(
        `Withheld or unmeasured: ${REC.withheld.length} items, all listed under What is withheld, and why. The first four:`,
      );
      REC.withheld.slice(0, 4).forEach(({ label, reason }) => say(`· ${label}: ${reason}`));
      return;
    }
    say("Unknown command. Type help. I will not judge, and if I do, I will publish the date.");
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    run(input.value);
    input.value = "";
  });
  $$("[data-eve-cmd]", box).forEach((b) => b.addEventListener("click", () => run(b.dataset.eveCmd)));
  return { run, focus: () => input.focus({ preventScroll: true }), opened: false, spoke: () => spoke };
})();

/* ---------- the helm: the live site's own rule, unchanged ---------- */
const HELM_EXAMPLES = {
  draft: "a first draft of a project update.",
  research: "what changed in a public standard, with the sources cited.",
  analyze: "compare two backup plans and the risks each one leaves.",
};
const CODE_LABEL = { HOLD: "Held for a person", EVIDENCE: "Evidence required", QUALIFIED: "Suggested lane" };
(() => {
  const form = $("[data-helm]"),
    result = $("[data-helm-result]"),
    map = $("[data-route-map]");
  const laneEl = $("[data-helm-lane]"),
    codeEl = $("[data-helm-code]"),
    detailEl = $("[data-helm-detail]"),
    stepsEl = $("[data-helm-steps]"),
    sayEl = $("[data-helm-say]"),
    exEl = $("[data-helm-example]");
  const read = () => ({
    intent: form.querySelector("input[name=intent]:checked")?.value || "draft",
    privateData: form.privateData.checked,
    sources: form.sources.checked,
  });
  let raf = 0;
  const NOISE = "ABCDEFGHKLMNPRSTVXYZ";
  const decode = (text) => {
    cancelAnimationFrame(raf);
    if (!motionOn()) {
      laneEl.textContent = text;
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const shown = Math.floor(((now - start) / 380) * (text.length + 1));
      if (shown >= text.length || !motionOn()) {
        laneEl.textContent = text;
        return;
      }
      laneEl.textContent =
        text.slice(0, shown) +
        [...text.slice(shown)]
          .map((ch) => (ch === " " ? " " : NOISE[Math.floor(Math.random() * NOISE.length)]))
          .join("");
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const update = (announce) => {
    const input = read(),
      r = route(input);
    exEl.textContent = HELM_EXAMPLES[input.intent];
    codeEl.textContent = CODE_LABEL[r.code];
    detailEl.textContent = r.detail;
    result.dataset.code = r.code;
    stepsEl.replaceChildren(...r.steps.map((s) => Object.assign(document.createElement("li"), { textContent: s })));
    map.dataset.lane = r.id;
    const changed = state.lane !== r.id;
    state.lane = r.id;
    if (sky) sky.dirty();
    if (!announce) {
      laneEl.textContent = r.lane;
      return;
    }
    decode(r.lane);
    sayEl.textContent = `${r.lane}. ${CODE_LABEL[r.code]}.`;
    if (changed) {
      r.id === "hold" ? sfx.hold() : sfx.route();
      bitSay(BIT_LANES[r.id]);
      state.energy = Math.max(state.energy, 0.5);
    }
  };
  // A shared link carries its inputs in the address; the controls take them before the first reading.
  const shared = decodeRoute(new URLSearchParams(location.search).get("route"));
  if (shared) {
    $$("input[name=intent]", form).forEach((input) => {
      input.checked = input.value === shared.intent;
    });
    form.privateData.checked = shared.privateData;
    form.sources.checked = shared.sources;
  }
  form.addEventListener("change", () => update(true));
  form.addEventListener("submit", (e) => e.preventDefault());
  /*
   * A postcard to send: the visitor's own route, drawn here on a card with the page's line. Nothing is fetched and
   * nothing leaves the page until the visitor shares it through their own device.
   */
  function routeCard(input, r) {
    const card = document.createElement("canvas");
    card.width = 1200;
    card.height = 630;
    const g = card.getContext("2d"),
      wash = g.createLinearGradient(0, 0, 1200, 630);
    wash.addColorStop(0, "#05070c");
    wash.addColorStop(1, "#0e1a36");
    g.fillStyle = wash;
    g.fillRect(0, 0, 1200, 630);
    g.fillStyle = "rgba(226,230,238,0.5)";
    for (let i = 0; i < 90; i++) g.fillRect((i * 337) % 1200, (i * 191) % 630, i % 7 ? 1.5 : 2.5, i % 7 ? 1.5 : 2.5);
    // the gate: a dark hoop, its lit inner edge, and one light per container in the record, the stopped ones dark
    g.save();
    g.translate(955, 300);
    g.rotate(-0.52);
    g.scale(1, 0.64);
    g.lineWidth = 30;
    g.strokeStyle = "#141a29";
    g.beginPath();
    g.arc(0, 0, 232, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(226,230,238,0.8)";
    g.beginPath();
    g.arc(0, 0, 248, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 9;
    g.strokeStyle = "#4d8dff";
    g.shadowColor = "#4d8dff";
    g.shadowBlur = 34;
    g.beginPath();
    g.arc(0, 0, 214, -2.7, 0.6);
    g.stroke();
    g.shadowBlur = 0;
    for (let i = 0; i < REC.containers[1]; i++) {
      const a = 1.15 + i * 0.052;
      g.fillStyle = DARK_CHIPS.has(i) ? "#ff3d55" : "#ffe9c2";
      g.fillRect(Math.cos(a) * 232 - 4, Math.sin(a) * 232 - 6, 8, 12);
    }
    g.restore();
    const asked = [cap(input.intent), input.privateData && "private information", input.sources && "sources required"]
      .filter(Boolean)
      .join(" · ");
    g.fillStyle = "#d9b877";
    g.font = '500 22px "JetBrains Mono", monospace';
    g.fillText("CASHIO.US  ·  THE HELM", 70, 96);
    g.fillStyle = "#9aa6bd";
    g.font = '500 26px "Exo 2", sans-serif';
    g.fillText(`I asked for: ${asked}`, 70, 196);
    g.fillText("The helm chose:", 70, 262);
    g.fillStyle = "#ffffff";
    g.font = '700 84px "Oxanium", sans-serif';
    g.fillText(r.lane, 70, 356);
    g.fillStyle = "#e2e6ee";
    g.font = '600 34px "Oxanium", sans-serif';
    g.fillText("The machines can think.", 70, 470);
    g.fillStyle = "#7fb0ff";
    g.fillText("You still decide.", 70, 514);
    g.fillStyle = "#9aa6bd";
    g.font = '500 20px "JetBrains Mono", monospace';
    g.fillText("Route your own at cashio.us", 70, 572);
    return card;
  }
  $("[data-share]").addEventListener("click", async () => {
    const input = read(),
      r = route(input),
      link = shareHref(input, location.href),
      title = "My route at the helm",
      text = `I asked the helm at cashio.us to route a task. It chose: ${r.lane}.`;
    try {
      const blob = await new Promise((done) => routeCard(input, r).toBlob(done, "image/png"));
      const file = blob && new File([blob], "cashio_route.png", { type: "image/png" });
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text, url: link });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title, text, url: link });
        return;
      }
    } catch (err) {
      // closing the share sheet is an answer, not a failure
      if (err && /** @type {any} */ (err).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(link);
      toast("Route link copied. It opens the helm on this decision.");
    } catch {
      toast(link, 7000);
    }
  });
  update(false);
  return { update };
})();

/* ---------- evidence: the record's age is computed, never typed ---------- */
function ageDays() {
  const n = new Date(),
    r = new Date(REC.iso);
  return Math.max(
    0,
    Math.round(
      (Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) -
        Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate())) /
        864e5,
    ),
  );
}
function paintAge() {
  const n = ageDays();
  const long = n === 0 ? "today" : n === 1 ? "1 day ago" : `${n} days ago`;
  $$("[data-rec-age]").forEach((el) => {
    el.textContent = long;
  });
  $$("[data-rec-age-sep]").forEach((el) => {
    el.hidden = false;
  });
  $$("[data-rec-age-short]").forEach((el) => {
    el.textContent = `${n} d`;
  });
}
const dark = (lit, of) => (of - lit === 0 ? "none dark" : `${spell(of - lit)} dark`);
const FIND_NOTE = {
  bays: `Bays: one long row on the ring. ${cap(spell(REC.containers[0]))} lit, ${dark(REC.containers[0], REC.containers[1])}.`,
  hatches: `Hatches: the ${spell(REC.vms[1])} wide lights beside the bays. ${cap(spell(REC.vms[0]))} lit.`,
  hosts: "Hosts: Zeus and Apollo, back at the workshop station.",
  beacons: `Beacons: the ${REC.snaps[1]} small lights along the rim, lit for each verified snapshot.`,
};
function setFind(what) {
  state.find = state.find === what ? null : what;
  $$(".tile").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.find === state.find)));
  if (state.find) {
    toast(FIND_NOTE[state.find], 4200);
    sfx.lock();
    state.energy = Math.max(state.energy, 0.4);
  }
  if (sky) sky.dirty();
}
$$(".tile").forEach((t) => t.addEventListener("click", () => setFind(t.dataset.find)));
let counted = false;
function countUp() {
  if (counted) return;
  counted = true;
  if (!motionOn() || !G) return;
  $$(".tile b").forEach((b, k) => {
    const node = b.firstChild,
      end = parseInt(node.nodeValue, 10),
      o = { v: 0 };
    if (!(end > 0)) return;
    G.to(o, {
      v: end,
      duration: 0.9,
      delay: 0.25 + k * 0.12,
      ease: "power3.out",
      onStart() {
        node.nodeValue = "0";
      },
      onUpdate() {
        node.nodeValue = String(Math.round(o.v));
      },
      onComplete() {
        node.nodeValue = String(end);
      },
    });
  });
}

/* ---------- workshop: one request, sent on its round trip ---------- */
/*
 * The drawing shows how a request is meant to move. This sends one: a gold packet leaves You, waits while Hermes
 * chooses, lands on a host, and comes home for review, in the drawing and in the sky at the same moment. It is an
 * illustration and says so; nothing leaves the browser. With motion off the trip is told, not shown.
 */
const sendPk = $("[data-send-pk]"),
  sendSays = $("[data-send-says]"),
  sendStatus = $("[data-send-status]");
const HOSTS = { zeus: "Zeus", apollo: "Apollo" };
/** @type {Record<string, number[][]> | null} */
let sendPts = null;
let sendTl = null,
  sendN = 0,
  sendAt = -1;
// The wires are measured once, on the first press, so the trip never measures the drawing inside a frame.
function sendWires() {
  /** @type {Record<string, number[][]>} */
  const out = {};
  for (const id of ["p-in", "p-z", "p-a", "p-back", "p-back-z"]) {
    const wire = /** @type {SVGPathElement} */ (/** @type {unknown} */ (document.getElementById(id))),
      len = wire.getTotalLength();
    out[id] = Array.from({ length: 49 }, (_, i) => {
      const q = wire.getPointAtLength((len * i) / 48);
      return [q.x, q.y];
    });
  }
  return out;
}
function along(pts, u) {
  const f = clamp(u, 0, 1) * (pts.length - 1),
    i = Math.min(pts.length - 2, Math.floor(f));
  return [mix(pts[i][0], pts[i + 1][0], f - i), mix(pts[i][1], pts[i + 1][1], f - i)];
}
function sendBusy(who) {
  $$(".diagram [data-host]").forEach((n) => n.classList.toggle("busy", n.dataset.host === who));
}
function paintSend(k) {
  const host = state.sendHost,
    name = HOSTS[host],
    [leg, u] = sendLeg(k),
    e = u * u * (3 - 2 * u),
    out = host === "zeus" ? "p-z" : "p-a",
    home = host === "zeus" ? "p-back-z" : "p-back";
  const at = leg === 0 ? along(sendPts["p-in"], e) : leg === 2 ? along(sendPts[out], e) : along(sendPts[home], e);
  sendPk.setAttribute("transform", `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
  if (leg === sendAt) return;
  sendAt = leg;
  // Inside Hermes and inside the host the packet is out of sight, and the box it is in lights up.
  sendPk.classList.toggle("on", leg === 0 || leg === 2 || leg === 4);
  sendBusy(leg === 1 ? "hermes" : leg === 3 ? host : "");
  sendSays.textContent = [
    "Request sent. It is on its way to Hermes.",
    "Hermes is choosing a host.",
    `Hermes placed it on ${name}.`,
    `${name} is doing the work.`,
    "Done. The result is on its way back to you.",
  ][leg];
}
function sendDone() {
  const name = HOSTS[state.sendHost];
  sendTl = null;
  sendAt = -1;
  state.send = 0;
  sendPk.classList.remove("on");
  sendBusy("");
  $$(".diagram [data-host]").forEach((n) => n.classList.toggle("chosen", n.dataset.host === state.sendHost));
  sendSays.textContent = "Back with you for review. A person decides what happens next.";
  sendStatus.textContent = `Request sent to Hermes, placed on ${name}, and back with you for review.`;
  sfx.lock();
  // Bit speaks once the trip is over, so his line never covers the sky while the packet is in it.
  if (!bit.said.has("send")) {
    bit.said.add("send");
    bitSay("One request, one round trip. Hermes chose the host. You still sign off.");
  }
  if (sky) sky.dirty();
}
$("[data-send]").addEventListener("click", () => {
  if (sendTl) return;
  state.sendHost = sendN++ % 2 ? "apollo" : "zeus";
  sendStatus.textContent = "";
  if (!motionOn() || !G) {
    sendDone();
    sendSays.textContent = `Sent to Hermes, placed on ${HOSTS[state.sendHost]} and back with you for review. Motion is paused, so the trip is told, not shown.`;
    return;
  }
  sendPts = sendPts || sendWires();
  sfx.route();
  sendTl = G.to(state, {
    send: 1,
    duration: 4.6,
    ease: "none",
    onStart: () => paintSend(0.0001),
    onUpdate: () => paintSend(state.send),
    onComplete: sendDone,
  });
});

/* ---------- cinema ---------- */
const video = $("[data-trailer]"),
  screenEl = $("[data-screen]"),
  endcard = $("[data-endcard]");
const FILMS = {
  ram: {
    src: "/v45/so-long.mp4",
    vtt: "/v45/so-long.vtt",
    poster: "/v45/so-long-poster.webp",
    title: "House Cashio: So Long, and Thanks for All the RAM",
    label: "House Cashio: So Long, and Thanks for All the RAM, the film",
    lede: "How the lab got built: a Sun workstation in 1996, thirty years of help desks, a great many error messages and a robot who only says yes or no.",
    play: "Play So Long",
    meta: "Two minutes · Sound on · Every line is on screen",
    tag: "New film",
    muted: false,
    captions: false,
    said: "Rolling. It is about him, mostly. I am in it twice. I said yes twice and no once.",
    reviews: [
      "Five stars. I said yes twice and no once. That is range.",
      "A true story. E.V.E. checked. I was there for the cables part.",
      "Two thumbs up. I still do not have thumbs. I asked for them in the sequel.",
    ],
  },
};
let film = "ram",
  reviewN = 0;
function showFilm(id) {
  const f = FILMS[id];
  film = id;
  video.pause();
  video.controls = false;
  video.muted = f.muted;
  video.poster = f.poster;
  video.setAttribute("aria-label", f.label);
  video.querySelector("source").src = f.src;
  video.querySelector("track").src = f.vtt;
  video.load();
  $("[data-film-title]").textContent = f.title;
  $("[data-film-lede]").textContent = f.lede;
  $("[data-film-play]").textContent = f.play;
  $("[data-film-meta]").textContent = f.meta;
  $("[data-film-tag]").textContent = f.tag;
  $$("[data-film-pick]").forEach((b) => {
    if (b.dataset.filmPick === id) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
  $$("[data-film-note]").forEach((n) => {
    n.hidden = n.dataset.filmNote !== id;
  });
  $$("[data-film-words]").forEach((n) => {
    n.hidden = n.dataset.filmWords !== id;
  });
  endcard.hidden = true;
  screenEl.classList.remove("playing");
  $(".screen .bar").hidden = false;
  state.house = false;
}
function playFilm() {
  const f = FILMS[film];
  endcard.hidden = true;
  video.controls = true;
  video.muted = f.muted;
  const tr = video.textTracks && video.textTracks[0];
  if (tr) tr.mode = f.captions ? "showing" : "hidden";
  const p = video.play();
  if (p && p.catch) p.catch(() => toast("Press play on the film to start it."));
  $(".screen .bar").hidden = true;
  screenEl.classList.add("playing");
  // The film opens the way the page does, through the gate: an iris of blue light, and the stars jump once behind it.
  if (motionOn()) {
    screenEl.classList.add("opening");
    setTimeout(() => screenEl.classList.remove("opening"), 1150);
    state.warpKick = Math.max(state.warpKick, 0.8);
  }
  video.focus({ preventScroll: true });
  if (!bit.said.has("film-" + film)) {
    bit.said.add("film-" + film);
    bitSay(f.said);
  }
}
// House lights: while the film is running the sky dims, and the rest of the screening room steps back.
video.addEventListener("play", () => {
  state.house = true;
  root.classList.add("house");
  endcard.hidden = true;
});
["pause", "ended"].forEach((ev) =>
  video.addEventListener(ev, () => {
    state.house = false;
    root.classList.remove("house");
  }),
);
video.addEventListener("ended", () => {
  const f = FILMS[film],
    had = document.activeElement === video;
  $("[data-end-line]").textContent = f.reviews[reviewN++ % f.reviews.length];
  endcard.hidden = false;
  const c = $("[data-end-bit]");
  if (c)
    drawBit(c.getContext("2d"), 120, performance.now() / 1000, {
      ...bit.look,
      glow: 0.7,
      pop: 0.4,
      gold: 1,
    });
  if (had) $("[data-end-again]").focus({ preventScroll: true });
});
$$("[data-trailer-play]").forEach((b) => b.addEventListener("click", playFilm));
$$("[data-film-pick]").forEach((b) =>
  b.addEventListener("click", () => {
    if (b.dataset.filmPick !== film) showFilm(b.dataset.filmPick);
    playFilm();
  }),
);
$("[data-end-again]").addEventListener("click", () => {
  video.currentTime = 0;
  playFilm();
});
// The film ends on two doors: into the first world, or down to the record the film's figures came from.
$("[data-end-board]").addEventListener("click", (e) => openWorld("starship", /** @type {Element} */ (e.currentTarget)));

/* ---------- worlds, the jump and the arrival room ---------- */
const room = $("#room"),
  fold = $("#fold");
let jumpTl = null,
  opener = null;
function fillRoom(id) {
  const w = WORLDS[id];
  root.style.setProperty("--world", w.color);
  $("[data-room-kicker]").textContent = `World ${w.n} of 04 · ${w.kicker}`;
  $("[data-room-title]").innerHTML = w.headline;
  $("[data-room-lede]").textContent = w.lede;
  $("[data-room-img]").src = `/v40/thumbs/${id === "studios" ? "room-studios-threshold" : `room-${id}`}-640.webp`;
  $("[data-room-list]").replaceChildren(
    ...w.list.map((s) => Object.assign(document.createElement("li"), { textContent: s })),
  );
  $("[data-room-enter]").href = `/rooms/${id}/interactive/`;
  $("[data-room-text]").href = `/rooms/${id}/`;
  $("[data-room-bit]").textContent = w.bit;
  $$("[data-room-go]").forEach((b) =>
    b.dataset.roomGo === id ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"),
  );
  state.world = id;
  bit.redraw = true;
}
function showRoom() {
  root.classList.add("in-room");
  if (!room.open) room.showModal();
  room.scrollTop = 0;
  $("[data-room-close].chip-btn").focus({ preventScroll: true });
  bitSay(WORLDS[state.world].bit, false);
  bitCheer();
  sfx.land();
}
/*
 * With motion on, the flight through the far gate ends inside the room itself. The arrival card stays for a visitor
 * who has motion paused, and for a copy of the page that cannot leave itself (a preview, a saved file).
 */
const CAN_BOARD = location.protocol.startsWith("http") && !root.hasAttribute("data-preview");
const warmed = new Set();
function warmRoom(id) {
  if (!CAN_BOARD || warmed.has(id)) return;
  warmed.add(id);
  document.head.append(
    Object.assign(document.createElement("link"), { rel: "prefetch", href: `/rooms/${id}/interactive/` }),
  );
}
function openWorld(id, from) {
  if (state.jumping || room.open) return;
  opener = from || document.activeElement;
  fillRoom(id);
  warmRoom(id);
  if (!motionOn() || !G) {
    state.jump = 1;
    showRoom();
    if (sky) sky.dirty();
    return;
  }
  state.jumping = true;
  sfx.jump();
  jumpTl = G.timeline({
    onComplete() {
      state.jumping = false;
      if (CAN_BOARD) {
        sfx.land();
        location.assign(`/rooms/${id}/interactive/`);
        return;
      }
      showRoom();
      G.to(fold, { opacity: 0, duration: 0.9, ease: "power2.out" });
    },
  })
    .to(state, { jump: 1, duration: 2.2, ease: "power2.in" }, 0)
    .to(fold, { opacity: 1, duration: 0.5, ease: "power2.in" }, 1.7);
}
function closeRoom() {
  if (room.open) room.close();
}
room.addEventListener("close", () => {
  state.world = null;
  root.classList.remove("in-room");
  if (G && motionOn()) G.to(state, { jump: 0, duration: 1.1, ease: "power2.out" });
  else {
    state.jump = 0;
    if (sky) sky.dirty();
  }
  if (opener && opener.focus) opener.focus({ preventScroll: true });
});
$$("[data-room-close]").forEach((b) =>
  b.addEventListener("click", (e) => {
    e.preventDefault();
    closeRoom();
  }),
);
$$("[data-room-go]").forEach((b) =>
  b.addEventListener("click", () => {
    fillRoom(b.dataset.roomGo);
    sfx.lock();
    if (sky) sky.dirty();
  }),
);
$$(".world").forEach((card) => {
  const id = card.dataset.world;
  card.addEventListener("pointerenter", () => {
    warmRoom(id);
    state.hoverWorld = id;
    if (sky) sky.dirty();
  });
  card.addEventListener("pointerleave", () => {
    state.hoverWorld = null;
    if (sky) sky.dirty();
  });
  card.addEventListener("focusin", () => {
    warmRoom(id);
    state.hoverWorld = id;
    if (sky) sky.dirty();
  });
  card.addEventListener("focusout", () => {
    state.hoverWorld = null;
    if (sky) sky.dirty();
  });
  card.querySelector("[data-jump]").addEventListener("click", (e) => openWorld(id, e.currentTarget));
});

/* ---------- the gate answers a knock ---------- */
function knock(angle) {
  state.knocks += 1;
  state.energy = 1;
  state.knockAngle = angle ?? Math.random() * Math.PI * 2;
  sfx.knock();
  if (sky) sky.dirty();
  if (offerSound("You knocked and the gate answered, quietly. Want to hear it?")) return;
  if (state.knocks === 1 || state.knocks % 5 === 0)
    bitSay(
      state.knocks === 1
        ? "You knocked. The gate answered. Manners all round."
        : `Knock number ${state.knocks}. The gate is keeping count. So am I.`,
    );
}

function onGateCross(inbound) {
  sfx.land();
  state.warpKick = Math.max(state.warpKick, 0.75);
  if (inbound && !bit.said.has("cross")) {
    bit.said.add("cross");
    bitSay("Through the gate. Mind the step. There is no step.");
  }
}

function onTraffic() {
  tone(150, 1.1, "sine", 0.022, 2.4);
  if (!bit.said.has("traffic")) {
    bit.said.add("traffic");
    bitSay("Traffic. Something small just came through the gate. It did not signal.");
  }
}

/* ---------- the improbability drive: one unlikely moment, then exactly the record again ---------- */
let improbTl = null,
  improbCount = 0;
const oddsEl = $("[data-odds]"),
  oddsN = $("[data-odds-n]");
const IMPROB_LINES = [
  "For a moment I was a teapot. I would rather not discuss it.",
  "I was briefly a very small moon. The paperwork was enormous.",
  "I appear to have been a bowl of soup. Minestrone, if it matters.",
];
function improbable() {
  if (improbTl) return;
  const line = IMPROB_LINES[improbCount++ % IMPROB_LINES.length];
  if (!motionOn() || !G) {
    toast("Improbability drive engaged. With motion paused, nothing unlikely can be seen. Probably.", 5200);
    bitSay(line);
    sfx.normal();
    return;
  }
  root.classList.add("improbable");
  oddsEl.hidden = false;
  state.improbK = 0.0001;
  sfx.improb();
  bitCheer();
  toast("Improbability drive engaged. Please keep arms, legs and expectations inside the page.", 4200);
  improbTl = G.to(state, {
    improbK: 1,
    duration: 6,
    ease: "none",
    onUpdate() {
      const k = state.improbK;
      state.improb = Math.sin(Math.PI * k) ** 0.6;
      const txt = `${Math.max(1, Math.round(10 ** (9 * (1 - k) ** 1.6))).toLocaleString("en-US")} to 1 against`;
      if (oddsN.textContent !== txt) oddsN.textContent = txt;
    },
    onComplete() {
      improbTl = null;
      state.improb = 0;
      state.improbK = 0;
      root.classList.remove("improbable");
      oddsEl.hidden = true;
      if (sky) sky.dirty();
      toast("Normality restored. The record did not change. I checked the date.", 4600);
      bitSay(line);
      sfx.normal();
    },
  });
}
$$("[data-improb]").forEach((b) =>
  b.addEventListener("click", () => {
    const d = b.closest(".bit-panel"),
      sheet = b.closest("dialog");
    if (d) bitPanel(false);
    if (sheet && sheet.open) sheet.close();
    improbable();
  }),
);

/* ---------- navigation ---------- */
let tops = [0],
  pageMax = 1;
/*
 * Every layout read the frame needs happens here, when the page's size can have changed, and never inside a frame.
 * A read inside a frame, after that frame has written a style, makes the browser restyle and lay out the page on the
 * spot. On a wide screen that cost more than the whole frame, on every frame. boot() lists what calls this.
 */
function measure() {
  tops = sections.map((s) => s.offsetTop);
  state.tops = tops;
  pageMax = Math.max(1, root.scrollHeight - innerHeight);
  const r = bit.btn.getBoundingClientRect();
  bit.at = [r.left + r.width / 2, r.top + r.height / 2];
  if (sky) sky.survey();
}
function progressAt(y) {
  let i = 0;
  while (i < tops.length - 1 && y >= tops[i + 1]) i++;
  if (i >= tops.length - 1) return tops.length - 1;
  return i + clamp((y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]), 0, 1);
}
function goTo(id) {
  const el = typeof id === "string" ? document.getElementById(id) : id;
  if (!el) return;
  const y =
    el.getBoundingClientRect().top +
    scrollY -
    (el.classList.contains("station") ? 0 : parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
  if (lenis && motionOn()) lenis.scrollTo(y, { duration: 1.5 });
  else scrollTo({ top: y, behavior: "auto" });
  if (el.id)
    try {
      history.replaceState(null, "", `#${el.id}`);
    } catch {
      /* the hash is a nicety */
    }
}
document.addEventListener("click", (e) => {
  const a = /** @type {Element} */ (e.target).closest('a[href^="#"]');
  if (!a || a.hasAttribute("data-room-close")) return;
  const el = document.getElementById(a.getAttribute("href").slice(1));
  if (!el) return;
  e.preventDefault();
  const dlg = a.closest("dialog");
  if (dlg && dlg.open) dlg.close();
  goTo(el);
  if (el.id === "hello") setTimeout(() => $("#hello a").focus({ preventScroll: true }), motionOn() ? 1500 : 0);
});
const navLinks = $$(".hud nav a"),
  railLinks = $$(".rail a"),
  planItems = $$("[data-plan] li"),
  planLinks = $$("[data-plan] a"),
  stName = $("[data-st-name]");
function onStation(i) {
  const prev = state.station;
  state.station = i;
  const id = STATIONS[i];
  document.body.dataset.here = id;
  [navLinks, railLinks, planLinks].forEach((list) =>
    list.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))),
  );
  planItems.forEach((li, k) => {
    li.classList.toggle("on", k === i);
    li.classList.toggle("done", k < i);
  });
  if (stName) stName.textContent = STATION_NAMES[i];
  sections[i].classList.add("seen");
  if (id === "evidence") countUp();
  $$(".hull", sections[i]).forEach((h, k) => {
    h.classList.remove("arrived");
    if (motionOn()) setTimeout(() => h.classList.add("arrived"), 80 + k * 110);
  });
  if (prev >= 0) sfx.lock();
  if (!bit.said.has(id) && (prev >= 0 || i > 0)) {
    bit.said.add(id);
    bitSay(BIT_LINES[id]);
  } else {
    bit.line.textContent = BIT_LINES[id];
    if (bit.comms) bit.comms.textContent = BIT_LINES[id];
  }
  if (id === "evidence" && !eve.opened) {
    eve.opened = true;
    eve.run("opening", false);
  }
  if (sky) sky.dirty();
}

/* ---------- small controls ---------- */
$$("[data-motion-toggle]").forEach((b) =>
  b.addEventListener("click", () => {
    setMotion(!state.motion);
    toast(state.motion ? "Motion resumed." : "Motion paused. Everything still works.");
  }),
);
$$("[data-sound]").forEach((b) => b.addEventListener("click", () => setSound(!audio.on)));
$("[data-copy-email]").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("doug@cashio.us");
    toast("Copied doug@cashio.us");
  } catch {
    toast("doug@cashio.us", 6000);
  }
});
bit.btn.addEventListener("click", () => bitPanel(bit.panel.hidden));
$("[data-bit-close]").addEventListener("click", () => bitPanel(false));
$("[data-bit-joke]").addEventListener("click", () => {
  bitSay(BIT_JOKES[bit.joke++ % BIT_JOKES.length], false);
  sfx.tap();
});
$$("[data-bit-go]").forEach((b) =>
  b.addEventListener("click", () => {
    bitPanel(false);
    goTo(b.dataset.bitGo);
    if (b.hasAttribute("data-bit-fleet")) {
      if (state.find !== "bays") setFind("bays");
      bitSay(
        `${cap(spell(REC.containers[0]))} lit, ${dark(REC.containers[0], REC.containers[1])}. I counted twice, then E.V.E. counted me.`,
      );
    }
  }),
);
$("[data-bit-eve]").addEventListener("click", () => {
  bitPanel(false);
  goTo($("[data-eve]"));
  setTimeout(() => eve.focus(), motionOn() ? 1500 : 0);
});
const stationsDlg = $("#stations");
$$("[data-open-stations]").forEach((b) =>
  b.addEventListener("click", () => {
    stationsDlg.showModal();
    sfx.tap();
  }),
);
$$("[data-close-dialog]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
$$("dialog.sheet, #palette").forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target === d) d.close();
  }),
);
function cleanView(on) {
  root.classList.toggle("clean", on);
  $("#clean-exit").hidden = !on;
  if (on) {
    $$("dialog[open]").forEach((d) => d.close());
    bitPanel(false);
    toast("Clean view. Scroll to fly. Press P or Esc to come back.", 4200);
    $("#clean-exit").focus({ preventScroll: true });
  }
}
$("#clean-exit").addEventListener("click", () => cleanView(false));
$$("[data-clean]").forEach((b) => b.addEventListener("click", () => cleanView(true)));

/* ---------- command palette ---------- */
const palette = (() => {
  const dlg = $("#palette"),
    input = $("#pal-in"),
    list = $("#pal-list");
  const items = [
    ...STATIONS.map((id, i) => ({
      label: `Go to ${STATION_NAMES[i]}`,
      hint: `Station 0${i + 1}`,
      run: () => goTo(id),
    })),
    ...Object.entries(WORLDS).map(([id, w]) => ({
      label: `Jump to ${w.name}`,
      hint: "World",
      run: () => {
        goTo("worlds");
        setTimeout(() => openWorld(id), motionOn() ? 1300 : 0);
      },
    })),
    { label: "Turn sound on or off", hint: "S", run: () => setSound(!audio.on) },
    { label: "Pause or resume motion", hint: "Motion", run: () => setMotion(!state.motion) },
    { label: "Clean view of the sky", hint: "P", run: () => cleanView(true) },
    {
      label: "Knock on the gate",
      hint: "Fun",
      run: () => {
        goTo("arrival");
        knock();
      },
    },
    { label: "Engage the improbability drive", hint: "Heart of Gold", run: () => improbable() },
    {
      get label() {
        return state.keys ? "Turn single key shortcuts off" : "Turn single key shortcuts on";
      },
      hint: "Keys",
      run: () => {
        state.keys = !state.keys;
        store.set("cashio-keys", state.keys ? "on" : "off");
        toast(
          state.keys
            ? "Single key shortcuts are on: slash, S, P and 1 to 7."
            : "Single key shortcuts are off. Ctrl or Cmd with K still opens commands.",
          4600,
        );
      },
    },
    {
      label: "Show the fleet on the ring",
      hint: "Evidence",
      run: () => {
        goTo("evidence");
        if (state.find !== "bays") setFind("bays");
      },
    },
    { label: "Ask E.V.E. for status", hint: "E.V.E.", run: () => askEve("status") },
    { label: "Ask E.V.E. about backups", hint: "E.V.E.", run: () => askEve("backups") },
    { label: "Talk to Bit", hint: "Copilot", run: () => bitPanel(true) },
    { label: "Say hello to Doug", hint: "Contact", run: () => goTo("hello") },
  ];
  let shown = items,
    sel = 0;
  function askEve(cmd) {
    goTo($("[data-eve]"));
    setTimeout(() => eve.run(cmd), motionOn() ? 900 : 0);
  }
  const paint = () => {
    list.replaceChildren(
      ...shown.map((it, i) => {
        const li = document.createElement("li");
        li.setAttribute("role", "presentation");
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "option");
        b.id = `pal-${i}`;
        b.setAttribute("aria-selected", String(i === sel));
        b.tabIndex = -1;
        b.innerHTML = `<span></span><small></small>`;
        b.firstChild.textContent = it.label;
        b.lastChild.textContent = it.hint;
        b.addEventListener("click", () => exec(it));
        li.appendChild(b);
        return li;
      }),
    );
    input.setAttribute("aria-activedescendant", shown.length ? `pal-${sel}` : "");
    const cur = list.querySelector("[aria-selected=true]");
    if (cur) cur.scrollIntoView({ block: "nearest" });
  };
  const exec = (it) => {
    dlg.close();
    it.run();
  };
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((it) => (it.label + " " + it.hint).toLowerCase().includes(q));
    sel = 0;
    paint();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      sel = Math.min(shown.length - 1, sel + 1);
      paint();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      sel = Math.max(0, sel - 1);
      paint();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[sel]) exec(shown[sel]);
      else {
        const q = input.value;
        dlg.close();
        askEve(q);
      }
    }
  });
  const open = () => {
    if (dlg.open) return;
    input.value = "";
    shown = items;
    sel = 0;
    paint();
    dlg.showModal();
    input.focus();
    sfx.tap();
  };
  $$("[data-open-palette]").forEach((b) =>
    b.addEventListener("click", () => {
      const d = b.closest("dialog");
      if (d) d.close();
      open();
    }),
  );
  return { open };
})();

addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (state.jumping && jumpTl) {
      jumpTl.progress(1);
      return;
    }
    if (root.classList.contains("clean")) return cleanView(false);
    if (!bit.panel.hidden) return bitPanel(false);
    return;
  }
  if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    return palette.open();
  }
  const typing = /** @type {Element} */ (e.target).closest("input,textarea,select,[contenteditable]");
  if (typing || e.metaKey || e.ctrlKey || e.altKey || !state.keys || $("dialog[open]")) return;
  if (e.key === "/") {
    e.preventDefault();
    palette.open();
  } else if (e.key === "s" || e.key === "S") setSound(!audio.on);
  else if (e.key === "p" || e.key === "P") cleanView(!root.classList.contains("clean"));
  else if (/^[1-7]$/.test(e.key)) goTo(STATIONS[Number(e.key) - 1]);
});
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let lit = null;
  addEventListener(
    "pointermove",
    (e) => {
      const from = /** @type {Element} */ (e.target),
        h = /** @type {HTMLElement | null} */ (from.closest ? from.closest(".hull") : null);
      if (lit && lit !== h) lit.classList.remove("lit-p");
      lit = h;
      if (!h) return;
      const r = h.getBoundingClientRect();
      h.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
      h.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
      h.classList.add("lit-p");
    },
    { passive: true },
  );
}
addEventListener(
  "pointermove",
  (e) => {
    state.pointer.x = (e.clientX / innerWidth) * 2 - 1;
    state.pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    bit.active = Math.max(bit.active, 1.5);
  },
  { passive: true },
);

/* ============================================================
   Boot. Lenis advances the scroll, then the page reads it, then the sky draws.
   One animation callback for everything on this page.
   ============================================================ */
function applyStation() {
  const i = clamp(Math.floor(state.pTarget + 0.4), 0, STATIONS.length - 1);
  if (i !== state.station) onStation(i);
}
const progressBar = $(".progress"),
  railShip = $(".rail .ship"),
  scrim = $("#scrim");
let lastVeil = "",
  lastP = "",
  lastRail = "";
function frame(dtRaw) {
  const dt = Math.min(dtRaw, 0.05),
    live = motionOn() && !document.hidden;
  const y = lenis ? lenis.scroll : scrollY;
  state.y = y;
  state.pTarget = progressAt(y);
  applyStation();
  const prev = state.p;
  // With motion paused or reduced the sky holds the frame it has; the page still scrolls and every control works.
  if (live) state.p += (state.pTarget - state.p) * (1 - Math.exp(-7 * dt));
  state.vel = dt > 0 ? (state.p - prev) / dt : 0;
  const kd = 1 - Math.exp(-6.5 * dt);
  state.damped.x += (state.pointer.x - state.damped.x) * kd;
  state.damped.y += (state.pointer.y - state.damped.y) * kd;
  // Each value goes on the one element that uses it. On the root it restyled every element of the page, every frame.
  const p = clamp(y / pageMax, 0, 1).toFixed(4);
  if (p !== lastP) progressBar.style.setProperty("--p", (lastP = p));
  const rail = state.p.toFixed(3);
  if (rail !== lastRail) railShip.style.setProperty("--rail", (lastRail = rail));
  // The sky dims at the cinema, and further while the film runs: house lights.
  const cine = clamp(1 - Math.abs(state.p - 1) * 1.8, 0, 1) * (state.house ? 0.88 : 0.62);
  const veilT =
    state.mode === "phone" || state.mode === "tablet" ? Math.max(clamp(state.p * 1.5, 0, 1) * 0.4, cine) : cine;
  state.veil += (veilT - state.veil) * (live ? 1 - Math.exp(-4 * dt) : 1);
  const veil = state.veil.toFixed(3);
  if (veil !== lastVeil) {
    lastVeil = veil;
    scrim.style.setProperty("--veil", veil);
  }
  bitTick(dt, performance.now() / 1000);
  if (sky) sky.update(dt, live);
}
async function boot() {
  const saved = store.get("cashio-motion");
  setMotion(saved !== "off" && !prefersReduced.matches, false);
  state.keys = store.get("cashio-keys") !== "off";
  prefersReduced.addEventListener("change", (e) => setMotion(!e.matches, false));
  paintAge();
  measure();
  lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: motionOn() });
  /*
   * The page is measured again whenever something that can move a measurement changes, and the browser says when that
   * is: a station, the page around the stations (the footer sits outside main) or Bit changing size, the window or its
   * visible part changing size, the pointer changing kind, and the page coming back into view. No timer, on any device.
   */
  const sized = new ResizeObserver(() => measure());
  for (const el of [document.body, $("main"), bit.btn, ...sections]) if (el) sized.observe(el);
  addEventListener("resize", () => {
    measure();
    if (sky) sky.layout();
  });
  if (window.visualViewport) visualViewport.addEventListener("resize", () => measure());
  finePointer.addEventListener("change", () => measure());
  addEventListener("pageshow", (e) => {
    if (e.persisted) measure();
  });
  // A click on open sky knocks on the gate. Anything that is a real control keeps its click.
  const openSky = (e) =>
    sky && state.jump === 0 && !e.target.closest("a,button,input,label,summary,video,dialog,.hull,.hud,#bridge");
  /*
   * Every light on the ring answers the pointer: the one under it flares and says what it is, a slot number and a state
   * and nothing else. A drag on the hoop turns it; let go and it coasts, then settles where the record put its lights.
   */
  const tag = $("[data-light-tag]");
  const LIGHTS = {
    bays: ["Bay", "container running", "container stopped"],
    hatches: ["Hatch", "virtual machine running", "virtual machine stopped"],
    beacons: ["Beacon", "snapshot verified", "snapshot not verified"],
  };
  let tagTimer = 0,
    tagAt = 0,
    drag = null,
    dragged = false;
  function showLight(found, hold = 0) {
    clearTimeout(tagTimer);
    tagTimer = 0;
    if (!found) {
      tag.classList.remove("on");
      return;
    }
    const [noun, lit, dark] = LIGHTS[found.set];
    tag.textContent = `${noun} ${String(found.i + 1).padStart(2, "0")} of ${found.of} · ${found.lit ? lit : dark}`;
    tag.classList.toggle("dark", !found.lit);
    tag.style.transform = `translate3d(${Math.round(found.x)}px,${Math.round(found.y)}px,0)`;
    // near the right edge the tag opens to the left of its light
    tag.classList.toggle("flip", found.x + tag.offsetWidth + 28 > innerWidth);
    tag.classList.add("on");
    tagAt = scrollY;
    if (hold)
      tagTimer = setTimeout(() => {
        tagTimer = 0;
        tag.classList.remove("on");
        if (sky) sky.clearLight();
      }, hold);
  }
  // A tag points at a light where it was when it was named. Once the page has moved, the tag would point at nothing.
  addEventListener(
    "scroll",
    () => {
      if (!tag.classList.contains("on") || Math.abs(scrollY - tagAt) < 8) return;
      showLight(null);
      if (sky) sky.clearLight();
    },
    { passive: true },
  );
  /*
   * The same lights, one at a time, for the keys and for anyone who wants to read them in order: a card in the record
   * steps through a set, says the slot and the state aloud, and flares the light on the ring when it is in view. The
   * dark bay tells its story here, and only while the story still belongs to the record on the page.
   */
  const card = $("[data-light-card]"),
    cardName = $("[data-light-name]"),
    cardAbout = $("[data-light-about]"),
    cardDark = $("[data-light-dark]"),
    story = $("[data-light-story]");
  const ABOUT = {
    bays: ["Running when the record was taken.", "Stopped when the record was taken."],
    hatches: ["Running when the record was taken.", "Stopped when the record was taken."],
    beacons: ["Its latest snapshot passed verification.", "Its latest snapshot was not verified."],
  };
  let docked = null;
  function dock(found) {
    const [noun, lit, dark] = LIGHTS[found.set];
    docked = { set: found.set, i: found.i };
    cardName.textContent = `${noun} ${String(found.i + 1).padStart(2, "0")} of ${found.of} · ${found.lit ? lit : dark}`;
    const told = found.set === "bays" && !found.lit && story.dataset.forRecord === REC.iso;
    story.hidden = !told;
    cardAbout.hidden = told;
    cardAbout.textContent = ABOUT[found.set][found.lit ? 0 : 1];
    card.classList.toggle("dark", !found.lit);
  }
  function stepTo(set, i, quiet = false) {
    const found = sky && sky.light(set, i);
    if (!found) return;
    dock(found);
    if (found.seen) showLight(found, 4200);
    else showLight(null);
    if (!quiet) sfx.lock();
  }
  $$("[data-light-step]", card).forEach((b) =>
    b.addEventListener("click", () => {
      const d = +b.dataset.lightStep,
        set = docked ? docked.set : LIGHTS[state.find] ? state.find : "bays";
      stepTo(set, docked ? docked.i + d : d > 0 ? 0 : -1);
    }),
  );
  card.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    $(`[data-light-step="${d}"]`, card).click();
  });
  cardDark.addEventListener("click", () => {
    const slots = sky ? sky.darkLights("bays") : [],
      at = docked && docked.set === "bays" ? slots.indexOf(docked.i) : -1;
    if (slots.length) stepTo("bays", slots[(at + 1) % slots.length]);
  });
  // Choosing a count above the card turns the card to that set of lights. The count's own click has already run.
  $$(".tile").forEach((t) =>
    t.addEventListener("click", () => {
      if (state.find === t.dataset.find && LIGHTS[state.find]) stepTo(state.find, 0, true);
    }),
  );
  // The card needs the ring: it appears once the sky is up, and offers the dark bay only when the record has one.
  readyLights = () => {
    card.hidden = false;
    cardDark.hidden = !sky.darkLights("bays").length;
  };
  addEventListener("click", (e) => {
    if (dragged || !openSky(e)) return;
    if (sky.pickHeart(e.clientX, e.clientY)) return improbable();
    const light = sky.pickLight(e.clientX, e.clientY);
    if (light) {
      showLight(light, 2800);
      if (card) dock(light);
      sfx.lock();
      return;
    }
    const angle = sky.pick(e.clientX, e.clientY);
    if (angle !== null) knock(angle);
  });
  addEventListener("pointerdown", (e) => {
    if (e.button > 0 || state.station !== 0 || !motionOn() || !openSky(e)) return;
    // The drag begins on the hoop itself, then follows the pointer anywhere on the hoop's plane.
    if (sky.pick(e.clientX, e.clientY) === null) return;
    const angle = sky.angleAt(e.clientX, e.clientY);
    if (angle !== null) drag = { id: e.pointerId, angle, at: performance.now(), moved: 0, held: false };
  });
  addEventListener(
    "pointermove",
    (e) => {
      if (drag && e.pointerId === drag.id && sky) {
        const angle = sky.angleAt(e.clientX, e.clientY);
        if (angle === null) return;
        const raw = angle - drag.angle,
          turn = Math.atan2(Math.sin(raw), Math.cos(raw)),
          now = performance.now();
        drag.moved += Math.abs(turn);
        if (drag.moved > 0.05) {
          if (!drag.held) {
            drag.held = true;
            sky.spinHold(true);
            root.classList.add("turning");
            showLight(null);
          }
          sky.spinBy(turn, (now - drag.at) / 1000);
        }
        drag.angle = angle;
        drag.at = now;
        return;
      }
      if (e.pointerType !== "mouse" || !sky) return;
      if (openSky(e)) showLight(sky.pickLight(e.clientX, e.clientY));
      else if (tag.classList.contains("on") && !tagTimer) {
        showLight(null);
        sky.clearLight();
      }
    },
    { passive: true },
  );
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.held) {
      if (sky) sky.spinHold(false);
      root.classList.remove("turning");
      dragged = true;
      setTimeout(() => {
        dragged = false;
      }, 60);
      if (offerSound("It spins, and it has a sound when it settles. Want to hear it?")) bit.said.add("spin");
      else if (!bit.said.has("spin")) {
        bit.said.add("spin");
        bitSay("It spins. Let go and it remembers where every light belongs.");
      }
    }
    drag = null;
  };
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);
  // Coming back from a room with the back button finds the page as it was left, not half way through the gate.
  // A visitor who left from the arrival card comes back to that card, so an open card keeps its state.
  addEventListener("pageshow", (e) => {
    if (!e.persisted || room.open) return;
    state.jump = 0;
    state.jumping = false;
    state.world = null;
    root.classList.remove("in-room");
    fold.style.opacity = "0";
    if (sky) sky.dirty();
  });
  // The hero settles in once. Its resting state is the stylesheet's; this only plays toward it.
  if (G && motionOn() && scrollY < 40) {
    G.from("h1 .ln", { y: 26, duration: 0.8, stagger: 0.09, ease: "power3.out", clearProps: "all" });
    G.from(".hero .lede, .hero .chips, .hero-cta, .fleet-chip", {
      y: 16,
      opacity: 0,
      duration: 0.7,
      stagger: 0.07,
      delay: 0.3,
      ease: "power3.out",
      clearProps: "all",
    });
  }
  // Roll call: the count in the hero climbs as its bays come on, so the number is watched arriving, not just read.
  const roll = $("[data-roll]");
  if (roll && motionOn() && scrollY < 40) {
    const total = REC.containers[1];
    let lit = 0;
    roll.textContent = "0";
    for (let i = 0; i < total; i++)
      setTimeout(
        () => {
          if (!DARK_CHIPS.has(i)) {
            lit += 1;
            if (audio.on) tone(540 + lit * 16, 0.05, "sine", 0.016);
          }
          roll.textContent = String(i === total - 1 ? REC.containers[0] : lit);
          if (i === total - 1) roll.closest(".fleet-chip").classList.add("called");
        },
        1300 + i * 85,
      );
  }
  // The best joke on the page should not stay a secret: after a quiet while at the gate, Bit points at the heart, once.
  setTimeout(() => {
    if (improbCount > 0 || state.station !== 0 || state.jump > 0 || document.hidden || !motionOn()) return;
    const heartLabel = $('[data-a="heart"]');
    heartLabel.classList.add("hint");
    setTimeout(() => heartLabel.classList.remove("hint"), 9000);
    bitSay("See the gold light in the gate? Press it. I will deny everything.");
  }, 16000);
  let last = performance.now();
  if (G) {
    G.ticker.add((time, deltaMS) => {
      if (lenis) lenis.raf(time * 1000);
      frame(deltaMS / 1000);
    });
    G.ticker.lagSmoothing(0);
  } else {
    const loop = (now) => {
      if (lenis) lenis.raf(now);
      frame((now - last) / 1000);
      last = now;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    measure();
    if (sky) sky.dirty();
  });
  // Beginning the transit kicks the starfield into a short jump; the sky already holds still when motion is off.
  $$("[data-transit-go]").forEach((go) =>
    go.addEventListener("click", () => {
      state.warpKick = Math.max(state.warpKick, 0.9);
    }),
  );
  // Older bookmarks keep working: aliases land on their station, and other editions' deep links go to their edition.
  applyLegacyRoute();
  // A hash that changes while the page is open (an old alias, a station typed into the address) travels the same way.
  addEventListener("hashchange", () => {
    applyLegacyRoute();
    const el = document.getElementById(location.hash.slice(1));
    if (el) goTo(el);
  });
  if (location.hash.length > 1) {
    const first = location.hash;
    const el = document.getElementById(first.slice(1));
    // A hash that changed in the meantime has already been travelled to; the first one must not undo it.
    if (el) setTimeout(() => location.hash === first && goTo(el), 60);
  }
  sky = await createSky({
    REC,
    WORLDS,
    onGateCross,
    onTraffic,
    onLost: () => {
      sky = null;
    },
  });
  if (sky) {
    measure();
    sky.layout();
    readyLights();
  }
  /** @type {any} */ (window).__cashio = { state, sky: () => sky, calls: () => (sky ? sky.info() : 0) };
}
boot();
