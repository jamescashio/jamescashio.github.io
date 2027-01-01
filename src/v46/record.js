// The printed record the page is built from, read once from the page itself, and the words for its numbers.
import { $, $$, darkSlots, BAY_ORDER } from "./util.js";

// The record arrives in the markup, filled from status.json at build time; the page never types a figure.
const recEl = $("#rec");
export const RECORD = JSON.parse(recEl.dataset.record),
  WORLDS = JSON.parse(recEl.dataset.worlds);
export const REC = {
  day: RECORD.verifiedDay,
  iso: recEl.dataset.verified,
  law: RECORD.law,
  withheld: RECORD.withheld,
  opened: RECORD.opened,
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
/** @type {(n: number) => string} */
export const spell = (n) => (n < SAY_NUM.length ? SAY_NUM[n] : String(n));
/** @type {(s: string) => string} */
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// The fleet chips are the record too: one per container, the stopped ones dark, in the ring's own places.
export const DARK_CHIPS = darkSlots(REC.containers[1], REC.containers[0], BAY_ORDER);
for (const box of $$(".bays"))
  box.replaceChildren(
    ...Array.from({ length: REC.containers[1] }, (_, i) => {
      const chip = document.createElement("i");
      chip.style.setProperty("--i", String(i));
      if (DARK_CHIPS.has(i)) chip.className = "off";
      return chip;
    }),
  );
