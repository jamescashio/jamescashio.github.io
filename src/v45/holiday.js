/* ============================================================
   Deck the Hulls: the holiday layer of V45 Heart of Gold. Temporary by design.

   The page fetches this file only while holiday-season.js says the season is on, and the season ends by itself
   on Sat Dec 26, 2026. Everything the layer does is here and in holiday.css. The rest of the page only offers the
   seams it uses: the sky takes a guest layer (sky.js, dress), the lit bays can be dressed (sky-fleet.js), Bit can
   wear something (bit-draw.js), E.V.E. can be taught words (eve.js) and the palette can take a command (palette.js).
   docs/v45/deck-the-hulls.md is the list for taking it all down.

   The record is never dressed up: a dark bay stays dark, and every count on the page is the record's.
   ============================================================ */
import "./holiday.css";
import { $$, root, clamp, state } from "./util.js";
import { store, sky, STATIONS, motionOn } from "./shell.js";
import { REC } from "./record.js";
import { bit, bitSay, BIT_LINES, BIT_JOKES } from "./bit.js";
import { EVE_MORE } from "./eve.js";
import { palette } from "./palette.js";
import { sfx, tone } from "./sound.js";
import { inSeason } from "./holiday-season.js";

const KEY = "cashio-holiday";
let on = false;
// A burst of snow, asked for at the terminal. It falls back to the usual drift by itself.
let flurry = 0;

/* ---------- what Bit says while the lights are up ---------- */
const LINES = {
  arrival: "Welcome aboard. The gate is open and the eggnog is mostly harmless.",
  worlds: "Four worlds, and it is snowing on none of them. Space is like that.",
  workshop: "Everything here can be taken apart. The lights took me an hour, so not those.",
  evidence: "One bay is dark. It asked for the week off. The record approved.",
  doug: "The address is real. So is the human. Try the kitchen, near the cookies.",
};
const USUAL = { ...BIT_LINES };
const JOKE = "I asked for a new moon this year. I got socks. I do not have feet.";

/* ---------- Bit's cap: red felt, white trim, one pompom, drawn over the glass by bit-draw.js ---------- */
function cap(ctx, size, c, r, t, look) {
  const w = r * 1.1,
    h = r * 0.62;
  ctx.save();
  ctx.translate(c + look.gazeX * r * 0.1, c - r * 0.8);
  ctx.rotate(-0.3 + look.gazeX * 0.1 + Math.sin(t * 1.7) * 0.02);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(-w * 0.14, -h * 1.12, w * 0.5, -h * 0.66);
  ctx.quadraticCurveTo(w * 0.16, -h * 0.5, w / 2, 0);
  ctx.closePath();
  const felt = ctx.createLinearGradient(-w / 2, -h, w / 2, 0);
  felt.addColorStop(0, "#ff6f61");
  felt.addColorStop(1, "#c2202c");
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#f6f8ff";
  ctx.lineWidth = h * 0.3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(w * 0.5, 0);
  ctx.stroke();
  ctx.fillStyle = "#f6f8ff";
  ctx.beginPath();
  ctx.arc(w * 0.52, -h * 0.64, h * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- one bell on the gate knock, for visitors who turned sound on. Effects only, no loop. ---------- */
function bell() {
  [0, 0.12, 0.24].forEach((at, n) => {
    for (const [f, g] of [
      [2093, 0.014],
      [2794, 0.011],
      [3520, 0.008],
      [4699, 0.005],
    ])
      tone(f * (1 + n * 0.004), 0.16, n % 2 ? "triangle" : "sine", g, 0.985, 0.05 + at);
  });
}
const usualKnock = sfx.knock;
sfx.knock = () => {
  usualKnock();
  if (on) bell();
};

/* ---------- the sky's part: the lit bays as a string of lights, and snow past the gate ---------- */
/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-fleet.js").buildFleet>["dress"]} fleetDress
 * @returns {(dt: number, live: boolean, t: number) => boolean}
 */
function dressSky(kit, fleetDress) {
  const { THREE, rnd, camera, renderer, small } = kit;
  // Red, green and gold, each lit bay taking the next colour in turn. With motion paused they hold where they are.
  const FEST = [new THREE.Color(1, 0.24, 0.2), new THREE.Color(0.3, 1, 0.5), new THREE.Color(1, 0.76, 0.3)],
    WARM = new THREE.Color(1, 0.84, 0.58);
  let lampK = 0;
  const lamp = (into, i, t) => {
    const k = (((t * 0.28 + i) % 3) + 3) % 3,
      a = Math.floor(k);
    into
      .copy(FEST[a])
      .lerp(FEST[(a + 1) % 3], clamp((k - a - 0.72) / 0.28, 0, 1))
      .multiplyScalar(0.84 + 0.16 * Math.sin(t * 2.1 + i * 1.7));
    return lampK < 1 ? into.lerp(WARM, 1 - lampK) : into;
  };

  // The snow rides with the camera: a box of flakes in front of it, falling and wrapping in the shader.
  const N = small ? 120 : 240,
    W = 66,
    H = 27;
  const pos = new Float32Array(N * 3),
    seed = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos.set([(rnd() - 0.5) * W, (rnd() - 0.5) * H, -(4 + rnd() * 24)], i * 3);
    seed.set([rnd(), 0.55 + rnd() * 0.9, 0.07 + rnd() * 0.1], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uT: { value: 0 }, uShow: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aSeed;uniform float uT;uniform float uPx;varying float vA;
void main(){
  vec3 p=position;
  p.y=mod(p.y-uT*aSeed.y*1.15+${(H / 2).toFixed(1)},${H.toFixed(1)})-${(H / 2).toFixed(1)};
  p.x+=sin(uT*.55*aSeed.y+aSeed.x*6.283)*.55;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=min(aSeed.z*uPx/-mv.z,uPx*.014);
  vA=(.5+.5*aSeed.x)*smoothstep(-29.,-21.,mv.z);
}`,
    fragmentShader: `uniform float uShow;varying float vA;
void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.93,.96,1.,smoothstep(.5,.1,d)*vA*uShow);}`,
  });
  const snow = new THREE.Points(geo, mat);
  snow.frustumCulled = false;
  snow.visible = false;
  snow.renderOrder = 5;
  camera.add(snow);
  let show = 0,
    clock = 0;
  return (dt, live) => {
    const want = on ? 1 : 0,
      was = lampK;
    lampK = live ? lampK + (want - lampK) * Math.min(1, dt * 4) : want;
    fleetDress.bay = lampK > 0.01 ? lamp : null;
    // The fleet is painted before a guest is, so a change made here reaches the ring a frame late. Saying so has the
    // sky draw once more, and a still sky (motion paused or reduced) is not left holding the old colours.
    const late = lampK !== was;
    show += (want - show) * (live ? Math.min(1, dt * 2.5) : 1);
    snow.visible = show > 0.01;
    if (!snow.visible) return late;
    if (live) {
      // A fast scroll, or a word at the terminal, turns the drift into a flurry.
      clock += dt * (1 + clamp(Math.abs(state.vel) * 1.4, 0, 2.5) + flurry * 3);
      flurry = Math.max(0, flurry - dt * 0.35);
    }
    mat.uniforms.uT.value = clock;
    // The flakes stand down while the page jumps through the gate, and the house lights dim them with the sky.
    mat.uniforms.uShow.value = show * 0.9 * (1 - clamp(state.jump * 3, 0, 1));
    mat.uniforms.uPx.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    return late;
  };
}

/* ---------- the switch: one for the visitor, remembered in this browser ---------- */
/** @param {boolean} want @param {boolean} [save] */
export function setHoliday(want, save = true) {
  on = want;
  root.classList.toggle("holiday", on);
  if (save) store.set(KEY, on ? "on" : "off");
  const here = STATIONS[state.station],
    showing = bit.line.textContent.trim();
  Object.assign(BIT_LINES, USUAL, on ? LINES : {});
  // The line on the screen follows the switch, unless Bit has since said something else.
  if (here && (showing === USUAL[here] || showing === LINES[here])) {
    bit.line.textContent = BIT_LINES[here];
    if (bit.comms) bit.comms.textContent = BIT_LINES[here];
  }
  const at = BIT_JOKES.indexOf(JOKE);
  if (on && at < 0) BIT_JOKES.push(JOKE);
  if (!on && at >= 0) BIT_JOKES.splice(at, 1);
  bit.look.wear = on ? cap : null;
  bit.redraw = true;
  $$("[data-holiday-toggle]").forEach((b) => {
    b.hidden = false;
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "Holiday lights: on" : "Holiday lights: off";
  });
  if (sky) sky.dirty();
}

/* ---------- what E.V.E. learns for the season ---------- */
const lights = () => `${REC.containers[0]} of ${REC.containers[1]}`;
EVE_MORE.set("holiday", () =>
  on
    ? `Holiday lights are up through Fri Dec 25, 2026, and they come down by themselves the next morning. The record underneath is unchanged: ${lights()} bays lit. The dark one asked for the week off. Officially, it is parked.`
    : "The holiday lights are switched off on this screen. Say lights and I will put them back.",
);
EVE_MORE.set("holidays", () => EVE_MORE.get("holiday")());
EVE_MORE.set("snow", () => {
  if (!on) return "No snow while the lights are off. Say lights first.";
  if (!sky) return "The sky is resting on this device, so the snow is too. The lights on the page still count.";
  if (!motionOn()) return "It is snowing, very slowly. Motion is paused, so each flake is holding its place.";
  flurry = 1;
  return "It does not snow in space. I have filed this under improbable and left it running.";
});
EVE_MORE.set(
  "list",
  () => "The naughty and nice list is sealed. The count is held until every elf passes its routing test.",
);
EVE_MORE.set("naughty", () => EVE_MORE.get("list")());
EVE_MORE.set("nice", () => EVE_MORE.get("list")());
EVE_MORE.set("lights", () => {
  setHoliday(!on);
  return on
    ? "Lights on. Red, green and gold, one per running container."
    : "Lights off. The bays are back to plain warm white, and the count has not moved.";
});
EVE_MORE.set("eggnog", () => "Mostly harmless. Bit has had two.");
EVE_MORE.set("santa", () => "On approach, by all accounts. He files no flight plan and has never once knocked.");

/** Put the lights up. Called once by main.js, after the sky is made, and only in season. */
export function startHoliday() {
  if (!inSeason()) return;
  if (sky) sky.dress(dressSky);
  palette.add({ label: "Turn the holiday lights on or off", hint: "Season", run: () => toggle() });
  $$("[data-holiday-toggle]").forEach((b) => b.addEventListener("click", () => toggle()));
  setHoliday(store.get(KEY) !== "off", false);
}
function toggle() {
  setHoliday(!on);
  bitSay(
    on
      ? "Lights on. I counted them twice. It is the same number as the record."
      : "Lights off. I am keeping the cap in a drawer. You cannot stop me.",
  );
}
