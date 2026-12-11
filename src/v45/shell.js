// What every part of the page shares: the visitor's saved choices, the seven stations, the handles to the sky and the
// scroll once boot has made them, the toast, and the two questions about motion and pointers.
import { gsap } from "gsap";
import { $, root, state } from "./util.js";

root.classList.add("js");
export const G = gsap;
export const store = {
  /** @param {string} k */
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  /** @param {string} k @param {string} v */
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* storage is a convenience only */
    }
  },
};
export const STATIONS = ["arrival", "cinema", "worlds", "workshop", "helm", "evidence", "doug"];
export const STATION_NAMES = ["Arrival", "Cinema", "Worlds", "Workshop", "Helm", "Evidence", "Doug"];
export const sections = STATIONS.map((id) => document.getElementById(id));
/*
 * The sky and the scroll are made by boot, in main.js, and read everywhere. A module can only assign its own
 * variables, so boot hands each of them over through a function here.
 */
/** @type {any} */
export let sky = null;
/** @type {any} */
export let lenis = null;
/** @param {any} made */
export function setSky(made) {
  sky = made;
}
/** @param {any} made */
export function setLenis(made) {
  lenis = made;
}

/* ---------- toast ---------- */
const toastEl = $("[data-toast]");
let toastTimer = 0;
/** @param {string} text @param {number} [ms] */
export function toast(text, ms = 3200) {
  toastEl.textContent = text;
  toastEl.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("on"), ms);
}

/* ---------- motion: one switch, honored everywhere ---------- */
export const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)");
export const finePointer = matchMedia("(pointer: fine)");
export const motionOn = () => state.motion;
