// Getting around: where each station starts, the flight to one, what changes on arrival, and the header's controls.
import { $, $$, root, clamp, state } from "./util.js";
import { audio, sfx } from "./sound.js";
import { STATIONS, STATION_NAMES, sections, sky, lenis, toast, motionOn } from "./shell.js";
import { REC, spell, cap } from "./record.js";
import { setSound, bit, BIT_LINES, BIT_JOKES, bitSay, bitPanel } from "./bit.js";
import { setMotion } from "./motion.js";
import { eve } from "./eve.js";
import { dark, setFind, countUp } from "./evidence.js";

/* ---------- navigation ---------- */
export let tops = [0],
  pageMax = 1;
/*
 * Every layout read the frame needs happens here, when the page's size can have changed, and never inside a frame.
 * A read inside a frame, after that frame has written a style, makes the browser restyle and lay out the page on the
 * spot. On a wide screen that cost more than the whole frame, on every frame. boot(), in main.js, lists what calls this.
 */
export function measure() {
  tops = sections.map((s) => s.offsetTop);
  state.tops = tops;
  pageMax = Math.max(1, root.scrollHeight - innerHeight);
  const r = bit.btn.getBoundingClientRect();
  bit.at = [r.left + r.width / 2, r.top + r.height / 2];
  if (sky) sky.survey();
}
export function progressAt(y) {
  let i = 0;
  while (i < tops.length - 1 && y >= tops[i + 1]) i++;
  if (i >= tops.length - 1) return tops.length - 1;
  return i + clamp((y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]), 0, 1);
}
export function goTo(id) {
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
  // The page moves by script, so the browser does not move the keyboard's place as it does for a plain link. A
  // station, like main, is a place and not a control: it takes the focus, so the next Tab starts inside it. It waits a
  // frame, so a sheet or a panel that closes on the way has handed the focus back first.
  if (el.matches("main, .station")) requestAnimationFrame(() => el.focus({ preventScroll: true }));
}
for (const place of $$("main .station")) place.setAttribute("tabindex", "-1");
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
export function onStation(i) {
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
export function cleanView(on) {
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
