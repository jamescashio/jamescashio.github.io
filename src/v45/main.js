/* ============================================================
   cAshIo V45 Heart of Gold. One page, one animation loop.
   This file is the frame and the boot. Each part of the page has a file of its own beside it:
   shell (shared handles), record, bit, motion, eve, helm, evidence, send, cinema, rooms, gate,
   nav, palette and input. The sky is sky.js.
   ============================================================ */
import "./heart-of-gold.css";
import Lenis from "lenis";
import { applyLegacyRoute } from "../v44/legacy.ts";
import { $, $$, root, clamp, state } from "./util.js";
import { createSky } from "./sky.js";
import { audio, sfx, tone } from "./sound.js";
import {
  G,
  store,
  STATIONS,
  sections,
  sky,
  lenis,
  setSky,
  setLenis,
  prefersReduced,
  finePointer,
  motionOn,
} from "./shell.js";
import { WORLDS, REC, DARK_CHIPS } from "./record.js";
import { offerSound, bit, bitSay, bitTick } from "./bit.js";
import { setMotion } from "./motion.js";
import "./eve.js";
import "./helm.js";
import { paintAge } from "./evidence.js";
import "./send.js";
import "./cinema.js";
import { room, fold } from "./rooms.js";
import { knock, onGateCross, onTraffic, improbCount, improbable } from "./gate.js";
import { pageMax, measure, progressAt, goTo, onStation } from "./nav.js";
import "./palette.js";
import "./input.js";

let readyLights = () => {};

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
  setLenis(new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: motionOn() }));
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
  setSky(
    await createSky({
      REC,
      WORLDS,
      onGateCross,
      onTraffic,
      onLost: () => {
        setSky(null);
      },
    }),
  );
  if (sky) {
    measure();
    sky.layout();
    readyLights();
  }
  /** @type {any} */ (window).__cashio = { state, sky: () => sky, calls: () => (sky ? sky.info() : 0) };
}
boot();
