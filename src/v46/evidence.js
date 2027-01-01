// Evidence: the age of the record, the finder that points at the ring, and the count up.
import { $$, state } from "./util.js";
import { sfx } from "./sound.js";
import { G, sky, toast, motionOn } from "./shell.js";
import { REC, spell, cap } from "./record.js";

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
export function paintAge() {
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
export const dark = (lit, of) => (of - lit === 0 ? "none dark" : `${spell(of - lit)} dark`);
const FIND_NOTE = {
  bays: `Bays: one long row on the ring. ${cap(spell(REC.containers[0]))} lit, ${dark(REC.containers[0], REC.containers[1])}.`,
  hatches: `Hatches: the ${spell(REC.vms[1])} wide lights beside the bays. ${cap(spell(REC.vms[0]))} lit.`,
  hosts: "Hosts: Zeus and Apollo, back at the workshop station.",
  beacons: `Beacons: the ${REC.snaps[1]} small lights along the rim, lit for each verified snapshot.`,
};
export function setFind(what) {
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
export function countUp() {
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
