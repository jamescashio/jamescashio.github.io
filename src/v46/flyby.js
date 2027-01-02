/* ============================================================
   Passing traffic. Now and then something drops out of warp beside the gate, crosses the open sky and jumps away, and
   it is something the visitor has seen before. Press it, or the button beside it, and the page keeps count: twelve
   visitors in all. It follows the New Year's fireworks: main.js fetches it on any day they are not on.

   The ships are flyby-ships.js, the flying is flyby-sky.js, and this is what the page does about it. Sound stays by
   invitation, and motion off means an empty sky and a polite note.
   ============================================================ */
import "./flyby.css";
import { $, $$, root, state } from "./util.js";
import { store, sky, motionOn, toast } from "./shell.js";
import { bit, bitSay, bitCheer, offerSound } from "./bit.js";
import { EVE_MORE } from "./eve.js";
import { palette } from "./palette.js";
import { goTo } from "./nav.js";
import { audio, tone } from "./sound.js";
import { VISITORS } from "./flyby-ships.js";
import { flybys } from "./flyby-sky.js";

const KEY = "cashio-traffic",
  SEEN = "cashio-contacts",
  ALL = VISITORS.length;
const byId = new Map(VISITORS.map((v) => [v.id, v]));
/** The visitors this browser has recognized, in the order they were. @type {Set<string>} */
const seen = new Set((store.get(SEEN) || "").split(",").filter((id) => byId.has(id)));
let on = false,
  spoke = false;

/* ---------- who comes next: the ones not yet recognized first, and never the same one twice running ---------- */
let queue = [],
  lastUp = "";
function peek() {
  if (!queue.length) {
    const fresh = VISITORS.filter((v) => !seen.has(v.id)).map((v) => v.id),
      old = VISITORS.filter((v) => seen.has(v.id)).map((v) => v.id);
    // The first few come in the order they are easiest to know; after that it is whoever is passing.
    queue = [...fresh, ...old.sort(() => Math.random() - 0.5)].filter((id) => id !== lastUp);
  }
  return queue[0];
}
function next() {
  lastUp = peek();
  queue.shift();
  return lastUp;
}

/* ---------- the mark around a ship, and the button that says what the visitor is thinking ---------- */
const mark = document.createElement("div");
mark.className = "contact";
mark.hidden = true;
mark.innerHTML = `<i></i><i></i><i></i><i></i>
  <div class="contact-tag">
    <p class="contact-no"></p>
    <button type="button" class="contact-go">Hey, I recognize that</button>
    <p class="contact-who" hidden><b></b><span></span></p>
  </div>`;
const corners = $$("i", mark),
  tag = $(".contact-tag", mark),
  no = $(".contact-no", mark),
  go = $(".contact-go", mark),
  who = $(".contact-who", mark);
const said = document.createElement("span");
said.className = "sr";
said.setAttribute("role", "status");
let here = "",
  up = false,
  at = [0, 0, 0],
  tagW = 260,
  tagH = 90;
const CORNER = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
/** Called once a frame by the sky, so it only writes. */
function paintMark(x, y, r, show) {
  if (show !== up) {
    up = show;
    mark.classList.toggle("on", up);
    // The heart's label steps aside, so there is one thing to read.
    root.classList.toggle("contact-up", up);
    // A button that leaves while it is focused hands the keyboard to the one that stays.
    if (!up && document.activeElement === go) hail.focus({ preventScroll: true });
    go.tabIndex = up ? 0 : -1;
  }
  if (!up) return;
  at = [x, y, r];
  const box = Math.max(26, r * 1.08);
  corners.forEach((c, i) => {
    const [h, v] = CORNER[i];
    c.style.transform = `translate(${(x + h * box).toFixed(1)}px,${(y + v * box * 0.84).toFixed(1)}px) rotate(${i * 90}deg)`;
  });
  // On a stacked page the words stand still at the top of the window of sky, where the gate's readout steps aside.
  // Anywhere wider they hang under the ship, inside the open sky, and go above it when there is no room below.
  if (state.mode === "phone" || state.mode === "tablet") {
    tag.style.transform = "translate(12px,calc(var(--hud-h) + 10px))";
    return;
  }
  const w = innerWidth,
    left = w * (state.mode === "wide" ? 0.36 : 0.53),
    right = state.mode === "wide" ? w * 0.84 : w - 14,
    under = y + box * 0.84 + 12,
    tx = Math.min(Math.max(x - tagW / 2, left), right - tagW),
    ty = under + tagH > innerHeight * 0.8 ? y - box * 0.84 - tagH - 12 : under;
  tag.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
}
/** Write what the tag says: a question, or a name once it is known. */
function write(id) {
  const v = byId.get(id),
    known = seen.has(id);
  no.textContent = `Contact ${String(VISITORS.indexOf(v) + 1).padStart(2, "0")} · ${known ? `${seen.size} of ${ALL} spotted` : "not on the schedule"}`;
  go.hidden = known;
  who.hidden = !known;
  $("b", who).textContent = v.name;
  $("span", who).textContent = v.line;
  tagW = tag.offsetWidth || tagW;
  tagH = tag.offsetHeight || tagH;
}
function recognize() {
  if (!here || seen.has(here)) return;
  const v = byId.get(here),
    had = document.activeElement === go;
  seen.add(here);
  store.set(SEEN, [...seen].join(","));
  write(here);
  label();
  if (had) hail.focus({ preventScroll: true });
  said.textContent = `${v.name}. ${v.line} ${seen.size} of ${ALL} spotted.`;
  if (audio.on) [659.25, 880, 1174.66].forEach((f, i) => tone(f, 0.32, "sine", 0.03, 0, i * 0.08));
  bitCheer();
  if (seen.size === ALL) {
    bitSay("Twelve of twelve. You know your way around out here.");
    toast("Twelve of twelve spotted. The traffic desk salutes you. It is a small desk.", 7000);
  }
}
go.addEventListener("click", recognize);

/* ---------- sound, for visitors who turned it on ---------- */
/** Air where there is none: noise through a filter that opens or closes. */
function rush(from, to, dur, gain, delay = 0) {
  const ctx = audio.ctx;
  if (!audio.on || !ctx) return;
  try {
    const n = Math.ceil(ctx.sampleRate * dur),
      buf = ctx.createBuffer(1, n, ctx.sampleRate),
      d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n) ** 0.7;
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay;
    s.buffer = buf;
    f.type = "bandpass";
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.value = gain;
    s.connect(f)
      .connect(g)
      .connect(audio.out || ctx.destination);
    s.start(t);
  } catch {
    /* sound is a nicety */
  }
}
/** A name in the middle of a sentence. @param {string} name */
const inSentence = (name) =>
  /^A /.test(name) ? `a${name.slice(1)}` : /^(Space|James|Inter|Hubble Space|Bell)/.test(name) ? `the ${name}` : name;
const show = flybys({
  next,
  peek,
  onFold() {
    rush(180, 2600, 0.62, 0.16);
  },
  onArrive(id) {
    here = id;
    mark.hidden = false;
    write(id);
    tone(96, 0.9, "sine", 0.1, 0.45);
    rush(2400, 160, 1.3, 0.2);
    if (id === "sputnik") for (let i = 0; i < 6; i++) tone(i % 2 ? 1780 : 1960, 0.22, "sine", 0.018, 0, 2 + i * 0.5);
    if (spoke) return;
    spoke = true;
    if (!seen.has(id)) bitSay("Contact. Something just dropped out of warp. Tell me if you recognize it.");
  },
  onLeave(id) {
    rush(240, 5200, 0.5, 0.2);
    tone(140, 0.7, "sine", 0.09, 3.2);
    // Nobody is left wondering. Bit says who it was, without adding it to the count.
    if (!seen.has(id)) bitSay(`That was ${inSentence(byId.get(id).name)}. It will be back.`);
    here = "";
  },
  mark: paintMark,
});

/* ---------- a press on the ship itself counts as well ---------- */
let down = [0, 0];
addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]), { passive: true });
addEventListener("click", (e) => {
  const el = /** @type {Element} */ (e.target);
  if (!on || !up || !e.detail || el.closest("a,button,input,label,summary,video,dialog,.hull,.hud")) return;
  if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
  if (Math.hypot(e.clientX - at[0], e.clientY - at[1]) < Math.max(34, at[2] * 1.05)) recognize();
});

/* ---------- the button beside the kicker: how many so far, and a way to call one in ---------- */
const hail = document.createElement("button");
hail.type = "button";
hail.className = "hail-go";
hail.innerHTML = '<i aria-hidden="true">✦</i><b></b><span>Hail a ship</span>';
function label() {
  $("b", hail).textContent = seen.size ? `${seen.size} of ${ALL} spotted` : "Passing traffic";
}
function call() {
  if (!on) setTraffic(true);
  if (!sky || !motionOn()) {
    toast(
      motionOn()
        ? "The sky is resting on this device, so the traffic is going round."
        : "Motion is paused, so the traffic is holding. Resume motion and it will come through.",
      5600,
    );
    return;
  }
  if (state.station !== 0 && state.station !== 6) goTo("arrival");
  if (!show.hail()) return toast("One at a time, please. There is only the one gate.", 3600);
  offerSound("Something is on its way. Want to hear it arrive?");
}
hail.addEventListener("click", call);

/* ---------- the switch, remembered in this browser ---------- */
const switches = $$("[data-improb]")
  .filter((b) => b.closest(".bit-acts, .sheet"))
  .map((b) => {
    const s = document.createElement("button");
    s.type = "button";
    s.className = "chip-btn";
    s.dataset.trafficToggle = "";
    b.after(s);
    s.addEventListener("click", () => {
      setTraffic(!on);
      bitSay(on ? "Traffic is moving again. Mind the gap." : "Traffic is going round. It is very quiet out there.");
    });
    return s;
  });
/** @param {boolean} want @param {boolean} [save] */
function setTraffic(want, save = true) {
  on = want;
  if (save) store.set(KEY, on ? "on" : "off");
  hail.hidden = !on;
  show.open(on);
  root.classList.toggle("traffic", on);
  for (const s of switches) {
    s.setAttribute("aria-pressed", String(on));
    s.textContent = on ? "Traffic: on" : "Traffic: off";
  }
  bit.redraw = true;
  if (sky) sky.dirty();
}

/* ---------- what E.V.E. can be asked ---------- */
const log = () =>
  seen.size
    ? `${seen.size} of ${ALL} spotted: ${[...seen].map((id) => byId.get(id).name).join(", ")}. ${
        seen.size === ALL ? "The log is complete." : "The rest are still out there."
      }`
    : `No contacts logged. ${ALL} visitors pass through. Type hail to call one in.`;
for (const word of ["traffic", "contacts", "ships", "visitors"]) EVE_MORE.set(word, log);
for (const word of ["hail", "warp"])
  EVE_MORE.set(word, () => {
    setTimeout(call, 700);
    return "Hailing frequencies open. Look up.";
  });

/** Begin. Called once by main.js, after the sky is made. */
export function startTraffic() {
  const heart = $('[data-a="heart"]');
  heart.after(mark, said);
  $("#arrival .kicker").append(hail);
  label();
  palette.add({ label: "Hail the next ship", hint: "Traffic", run: call });
  if (sky) sky.dress(show.build);
  setTraffic(store.get(KEY) !== "off", false);
}
