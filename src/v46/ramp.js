// The ramp: point at an aircraft and the light follows it. The picture leans a little with the pointer.
import { $, $$ } from "./util.js";
import { motionOn, finePointer } from "./shell.js";
import { sfx } from "./sound.js";

const ramp = $("[data-ramp]");
for (const li of $$(".spots li", ramp)) {
  const on = () => {
    const box = ramp.getBoundingClientRect(),
      b = li.getBoundingClientRect();
    ramp.style.setProperty("--sx", `${(((b.left + b.width / 2 - box.left) / box.width) * 100).toFixed(2)}%`);
    ramp.style.setProperty("--sy", `${(((b.top + b.height / 2 - box.top) / box.height) * 100).toFixed(2)}%`);
    ramp.classList.add("lit-one");
    sfx.tick(4);
  };
  const off = () => ramp.classList.remove("lit-one");
  li.addEventListener("pointerenter", on);
  li.addEventListener("focusin", on);
  li.addEventListener("pointerleave", off);
  li.addEventListener("focusout", off);
}
ramp.addEventListener(
  "pointermove",
  (e) => {
    if (!motionOn() || !finePointer.matches) return;
    const b = ramp.getBoundingClientRect();
    ramp.style.setProperty("--px", ((e.clientX - b.left) / b.width - 0.5).toFixed(3));
    ramp.style.setProperty("--py", ((e.clientY - b.top) / b.height - 0.5).toFixed(3));
  },
  { passive: true },
);
