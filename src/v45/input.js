// The page's global keys, and the light that follows a fine pointer.
import { $, root, state } from "./util.js";
import { audio } from "./sound.js";
import { STATIONS } from "./shell.js";
import { setSound, bit, bitPanel } from "./bit.js";
import { jumpTl } from "./rooms.js";
import { goTo, cleanView } from "./nav.js";
import { palette } from "./palette.js";

addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (state.jumping && jumpTl) {
      jumpTl.progress(1);
      return;
    }
    if (root.classList.contains("clean")) return cleanView(false);
    if (!bit.panel.hidden) return bitPanel(false);
    return;
  }
  if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    return palette.open();
  }
  const typing = /** @type {Element} */ (e.target).closest("input,textarea,select,[contenteditable]");
  if (typing || e.metaKey || e.ctrlKey || e.altKey || !state.keys || $("dialog[open]")) return;
  if (e.key === "/") {
    e.preventDefault();
    palette.open();
  } else if (e.key === "s" || e.key === "S") setSound(!audio.on);
  else if (e.key === "p" || e.key === "P") cleanView(!root.classList.contains("clean"));
  else if (/^[1-7]$/.test(e.key)) goTo(STATIONS[Number(e.key) - 1]);
});
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let lit = null;
  addEventListener(
    "pointermove",
    (e) => {
      const from = /** @type {Element} */ (e.target),
        h = /** @type {HTMLElement | null} */ (from.closest ? from.closest(".hull") : null);
      if (lit && lit !== h) lit.classList.remove("lit-p");
      lit = h;
      if (!h) return;
      const r = h.getBoundingClientRect();
      h.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
      h.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
      h.classList.add("lit-p");
    },
    { passive: true },
  );
}
addEventListener(
  "pointermove",
  (e) => {
    state.pointer.x = (e.clientX / innerWidth) * 2 - 1;
    state.pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    bit.active = Math.max(bit.active, 1.5);
  },
  { passive: true },
);
