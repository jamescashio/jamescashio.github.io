// The Starship lab's desk on the front page: the switches, the counts and the rule they add up to. The ship itself is
// bay-scene.js, fetched when the card comes near. The arithmetic is the lab's own (sovereign-model.ts), unchanged.
import { $, $$ } from "./util.js";
import { sfx, tone } from "./sound.js";
import { motionOn } from "./shell.js";
import { bitSay } from "./bit.js";
import { computeWorldOutcome } from "../odyssey/sovereign-model.ts";

const card = $("[data-bay]"),
  link = $("[data-bay-link]"),
  linkLabel = $("[data-bay-link-label]"),
  linkDo = $("[data-bay-link-do]"),
  priv = $("[data-bay-private]"),
  hull = $("[data-bay-hull]"),
  rule = $("[data-bay-rule]"),
  canvas = $("[data-bay-canvas]");
/** @type {any} */
const input = { architecture: "hybrid", sensitivity: "mixed", connected: true, allowPrivateEgress: false };
let scene = null,
  said = new Set();
function ruleFor(o) {
  const { architecture: a, connected: c } = input;
  if (a === "cloud" && !c) return "One road out is not a plan. I have read that error message.";
  if (a === "cloud" && o.held === 12) return "No answer is better than a leak. Private work waits for a person.";
  if (a === "cloud") return "There is no silent yes. Private work waits for a person.";
  if (a === "sovereign") return "Keep the work where you can see it. Then go and pay the power bill.";
  if (!c) return "What you own keeps working when the line goes dead.";
  if (o.cloud === 0) return "Private work stays on board, even when the cloud is right there.";
  return "Send each kind of work to the lane that fits.";
}
function apply(first = false) {
  const o = computeWorldOutcome(input);
  for (const k of ["local", "cloud", "held"]) {
    $(`[data-n="${k}"]`, card).textContent = String(o[k]);
    $(`.tally .k-${k}`, card).style.setProperty("--n", String(o[k] / 12));
  }
  rule.textContent = ruleFor(o);
  card.classList.toggle("dark-link", !input.connected);
  card.classList.toggle("stuck", o.held === 12);
  if (scene) scene.route(o, input.connected);
  if (first) return;
  const line =
    !input.connected && o.local === 12
      ? "Cloud gone. Twelve of twelve still answered. I would bow, but I am a polyhedron."
      : o.held === 12
        ? "Nobody is getting an answer. It is very peaceful."
        : null;
  if (line && !said.has(line)) {
    said.add(line);
    bitSay(line);
  }
}
link.addEventListener("click", () => {
  input.connected = !input.connected;
  link.setAttribute("aria-pressed", String(input.connected));
  linkLabel.textContent = input.connected ? "Connected" : "Cut";
  linkDo.textContent = input.connected ? "Cut it" : "Restore it";
  if (input.connected) sfx.route();
  else {
    tone(420, 0.5, "sawtooth", 0.03, 0.12);
    tone(90, 0.7, "sine", 0.07, 0.6, 0.05);
  }
  if (scene) scene.jolt(!input.connected);
  apply();
});
$$('[name="bay-arch"]', card).forEach((r) =>
  r.addEventListener("change", () => {
    input.architecture = r.value;
    sfx.lock();
    apply();
  }),
);
priv.addEventListener("change", () => {
  input.sensitivity = priv.checked ? "private" : "mixed";
  sfx.tap();
  apply();
});
hull.addEventListener("click", () => {
  const on = hull.getAttribute("aria-pressed") !== "true";
  hull.setAttribute("aria-pressed", String(on));
  hull.textContent = on ? "Close the hull" : "Open the hull";
  sfx.lock();
  if (scene) scene.hull(on);
});
apply(true);
let asked = false;
new IntersectionObserver(
  async ([e]) => {
    if (e.isIntersecting && !asked) {
      asked = true;
      try {
        const { createBay } = await import("./bay-scene.js");
        scene = createBay(canvas, { motionOn });
        if (!scene) return;
        apply(true);
        scene.prepared.then(() => card.classList.add("live"));
      } catch {
        /* the still picture stays, and every switch still works */
      }
    }
    if (scene) scene.near(e.isIntersecting);
  },
  { rootMargin: "300px 0px" },
).observe(card);
