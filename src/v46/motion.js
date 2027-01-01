// The motion switch. One call turns motion on or off everywhere at once and finishes anything caught mid flight.
import { $$, root, state } from "./util.js";
import { store, sky, lenis } from "./shell.js";
import { sendTl } from "./send.js";
import { improbTl } from "./gate.js";

export function setMotion(on, save = true) {
  state.motion = on;
  root.dataset.motion = on ? "on" : "off";
  if (save) store.set("cashio-motion", on ? "on" : "off");
  $$("[data-motion-toggle]").forEach((b) => {
    // The name says what pressing it does, and holds the words on the button.
    b.setAttribute("aria-label", on ? "Pause motion" : "Resume motion");
    const t = b.querySelector(".txt") || b;
    if (b.querySelector(".txt")) t.firstChild.textContent = on ? "Pause" : "Resume";
    else b.textContent = on ? "Pause motion" : "Resume motion";
    const ico = b.querySelector(".ico");
    if (ico) ico.textContent = on ? "❙❙" : "▶";
  });
  $$("main svg").forEach((s) => {
    try {
      on ? s.unpauseAnimations() : s.pauseAnimations();
    } catch {
      /* not animated */
    }
  });
  if (lenis) lenis.options.smoothWheel = on;
  if (!on && improbTl) improbTl.progress(1);
  if (!on && sendTl) sendTl.progress(1);
  if (sky) sky.dirty();
}
