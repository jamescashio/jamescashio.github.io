// The cloak's switch: the gate, the panels and the instruments all go, and one button brings them back.
import { $, $$, root, state } from "./util.js";
import { tone } from "./sound.js";
import { sky, motionOn } from "./shell.js";
import { bitSay, BIT_LINES } from "./bit.js";
import { goTo } from "./nav.js";
import { palette } from "./palette.js";
import { EVE_MORE } from "./eve.js";

const out = $("#decloak"),
  // The readout has something to say while there is nothing to see.
  lock = $("[data-lock]");
let opener = null;
export function cloak(on) {
  if (on === root.classList.contains("cloaked")) return;
  if (on) {
    opener = document.activeElement;
    if (state.station !== 0) goTo("arrival");
  }
  root.classList.toggle("cloaked", on);
  for (const el of [$("main"), $("footer"), $(".hud"), $("#bridge")]) if (el) el.inert = on;
  out.hidden = !on;
  $$("[data-cloak]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
  if (sky) sky.cloak(on);
  lock.textContent = on ? "Nothing there. Probably." : "Locked";
  if (on) {
    out.focus({ preventScroll: true });
    tone(520, 1.5, "sine", 0.05, 0.22);
    tone(260, 1.7, "triangle", 0.03, 0.3, 0.1);
    bitSay("I can still see you.");
  } else {
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    tone(130, 1.3, "sine", 0.05, 4);
    tone(260, 1.4, "triangle", 0.03, 3.4, 0.08);
    bitSay("And we are visible again. The Romulans would like it back by Tuesday.");
  }
}
$$("[data-cloak]").forEach((b) => b.addEventListener("click", () => cloak(true)));
out.addEventListener("click", () => cloak(false));
addEventListener(
  "keydown",
  (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && root.classList.contains("cloaked")) {
      e.preventDefault();
      cloak(false);
      return;
    }
    if (
      (e.key === "c" || e.key === "C") &&
      state.keys &&
      !(/** @type {Element} */ (e.target).closest("input,textarea,select,dialog"))
    )
      cloak(!root.classList.contains("cloaked"));
  },
  true,
);
palette.add({ label: "Engage the cloak", hint: "C", run: () => cloak(true) });
EVE_MORE.set("cloak", () => {
  setTimeout(() => cloak(true), 500);
  return "Cloaking. It is on loan from the Romulans, so please bring it back without scratches.";
});
EVE_MORE.set(
  "defiant",
  () =>
    "Small hull, far too much engine, and she nearly shook herself apart at full power. Deep Space Nine kept her anyway. He says he knows the feeling.",
);
for (const [word, line] of Object.entries({
  sisko: "He signed for a prototype that nobody else wanted. I respect a commander who reads the defect list first.",
  romulan:
    "They lent the ship its cloak and sent someone to watch how we used it. That is what I would call access control.",
  "o’brien": "The Chief would fix it with a spare part and a sigh. We stock both.",
  "o'brien": "The Chief would fix it with a spare part and a sigh. We stock both.",
  morn: "He told me everything. I will not repeat it, mostly for length.",
  nx: "It is what you paint on a hull when you are not sure it will work. The Defiant wore it. So does the aircraft lab.",
}))
  EVE_MORE.set(word, () => line);
EVE_MORE.set("ton", () => "200,000 pages at one error each. I did not count them. I weighed them.");
BIT_LINES.worlds = "Three showcases and a starship. I recommend the starship. I am biased; I live there.";
export function announce() {
  if (!motionOn() || scrollY > 40) return (lock.textContent = "Locked");
  setTimeout(() => (lock.textContent = "Wait."), 1700);
  setTimeout(() => (lock.textContent = "Locked"), 3300);
}
