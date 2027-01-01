// The lights of the record, read one at a time: the tag that names the light under a pointer, and the card at Evidence
// that steps through them with the keys and says each slot and state aloud. The record alone decides what a light is,
// so the card works with no sky at all, on the still picture too. The sky only adds the flare on the ring.
import { $, $$, state, darkSlots, BAY_ORDER, HATCH_ORDER } from "./util.js";
import { sfx } from "./sound.js";
import { sky } from "./shell.js";
import { REC } from "./record.js";
// The count above the card has a click of its own, in evidence.js, and it must run before the card's: load it first.
import "./evidence.js";

const tag = $("[data-light-tag]");
const LIGHTS = {
  bays: ["Bay", "container running", "container stopped"],
  hatches: ["Hatch", "virtual machine running", "virtual machine stopped"],
  beacons: ["Beacon", "snapshot verified", "snapshot not verified"],
};
/** How many lights a set has and which slots are dark: the sky's own arithmetic, from the same record. */
const SETS = {
  bays: { of: REC.containers[1], dark: darkSlots(REC.containers[1], REC.containers[0], BAY_ORDER) },
  hatches: { of: REC.vms[1], dark: darkSlots(REC.vms[1], REC.vms[0], HATCH_ORDER) },
  beacons: { of: REC.snaps[1], dark: darkSlots(REC.snaps[1], REC.snaps[0], BAY_ORDER) },
};
let tagTimer = 0,
  tagAt = 0;
/** Name a light where it stands, or take the name away. With `hold`, the name leaves on its own after that long. */
export function showLight(found, hold = 0) {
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
/** A pointer that has left the open sky takes the name it was hovering with it, unless the name is being held. */
export function dropHover() {
  if (!tag.classList.contains("on") || tagTimer) return;
  showLight(null);
  if (sky) sky.clearLight();
}
/*
 * The same lights, one at a time, for the keys and for anyone who wants to read them in order: a card in the record
 * steps through a set, says the slot and the state aloud, and flares the light on the ring when it is in view. The
 * dark bay tells its story here, and only while the story still belongs to the record on the page. A record refresh
 * takes a story that no longer belongs off the page, so there may be none: the card says the plain state instead.
 */
const card = $("[data-light-card]"),
  cardName = $("[data-light-name]"),
  cardAbout = $("[data-light-about]"),
  cardDark = $("[data-light-dark]"),
  cardSay = $("[data-light-say]"),
  story = $("[data-light-story]");
const ABOUT = {
  bays: ["Running when the record was taken.", "Stopped when the record was taken."],
  hatches: ["Running when the record was taken.", "Stopped when the record was taken."],
  beacons: ["Its latest snapshot passed verification.", "Its latest snapshot was not verified."],
};
let docked = null,
  sayTimer = 0;
/** Turn the card to one light: its slot, its state, and the dark bay's story where that still belongs to the record. */
export function dockLight(found) {
  const [noun, lit, dark] = LIGHTS[found.set];
  docked = { set: found.set, i: found.i };
  cardName.textContent = `${noun} ${String(found.i + 1).padStart(2, "0")} of ${found.of} · ${found.lit ? lit : dark}`;
  const told = !!story && found.set === "bays" && !found.lit && story.dataset.forRecord === REC.iso;
  if (story) story.hidden = !told;
  // A paragraph that appears is seen and not heard. The story is said once from the card, then the copy is cleared
  // so that it is not read twice by someone reading down the page.
  clearTimeout(sayTimer);
  cardSay.textContent = told ? story.textContent.replace(/\s+/g, " ").trim() : "";
  if (told) sayTimer = setTimeout(() => (cardSay.textContent = ""), 8000);
  cardAbout.hidden = told;
  cardAbout.textContent = ABOUT[found.set][found.lit ? 0 : 1];
  card.classList.toggle("dark", !found.lit);
}
function stepTo(set, i, quiet = false) {
  const { of, dark } = SETS[set],
    n = ((i % of) + of) % of;
  // The record says what this light is. The sky, when there is one, also flares it and says whether it is in view.
  const found = (sky && sky.light(set, n)) || { set, i: n, of, lit: !dark.has(n), seen: false };
  dockLight(found);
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
  const slots = [...SETS.bays.dark].sort((a, b) => a - b),
    at = docked && docked.set === "bays" ? slots.indexOf(docked.i) : -1;
  if (slots.length) stepTo("bays", slots[(at + 1) % slots.length]);
});
// Choosing a count above the card turns the card to that set of lights. The count's own click has already run.
$$(".tile").forEach((t) =>
  t.addEventListener("click", () => {
    if (state.find === t.dataset.find && LIGHTS[state.find]) stepTo(state.find, 0, true);
  }),
);

// The card is the record's, so it is there from the start, and it offers the dark bay only when the record has one.
card.hidden = false;
cardDark.hidden = !SETS.bays.dark.size;
// With no story told for this record the card can point at the dark bay, and does not promise a reason.
if (!story) cardDark.textContent = "One bay is dark. Show me.";
