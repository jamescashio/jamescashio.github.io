// The Roadster on its turntable: sixty one pictures of the studio's own model, drawn on one canvas. They are fetched
// when the card comes near, coarse turns first, so it answers a drag before the last one is in.
import { $, clamp } from "./util.js";
import { motionOn } from "./shell.js";
import { sfx } from "./sound.js";

const COUNT = 61,
  START = 34,
  box = $("[data-spin]"),
  view = $("[data-spin-view]"),
  hint = $("[data-spin-hint]"),
  doors = $("[data-doors]"),
  g = view.getContext("2d");
/** @type {(HTMLImageElement | null)[]} */
const pics = Array(COUNT).fill(null);
let at = START,
  vel = 0,
  drag = null,
  shown = -1,
  near = false,
  raf = 0,
  last = 0,
  idle = 0,
  open = false,
  seek = null;
const wrap = (n) => ((n % COUNT) + COUNT) % COUNT;
function nearest(i) {
  for (let d = 0; d <= COUNT / 2; d++) {
    if (pics[wrap(i + d)]) return wrap(i + d);
    if (pics[wrap(i - d)]) return wrap(i - d);
  }
  return -1;
}
function paint() {
  const i = nearest(Math.round(wrap(at)) % COUNT);
  if (i < 0 || i === shown) return;
  shown = i;
  g.drawImage(pics[i], 0, 0, view.width, view.height);
  box.classList.add("ready");
}
async function load() {
  const order = [];
  for (const step of [12, 6, 3, 1])
    for (let i = 0; i < COUNT; i += step) {
      const n = wrap(START + i);
      if (!order.includes(n)) order.push(n);
    }
  let next = 0;
  const hand = async () => {
    while (next < order.length) {
      const n = order[next++],
        im = new Image();
      im.src = `${view.dataset.base || "/v46/spin/"}${String(n).padStart(2, "0")}.webp`;
      try {
        await im.decode();
        pics[n] = im;
        if (!near || !raf) paint();
      } catch {
        /* a missing turn is covered by its neighbours */
      }
    }
  };
  await Promise.all([hand(), hand(), hand(), hand()]);
}
function tick(now) {
  raf = near ? requestAnimationFrame(tick) : 0;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (seek !== null) {
    const gap = ((((seek - at) % COUNT) + COUNT * 1.5) % COUNT) - COUNT / 2;
    at += gap * (1 - Math.exp(-7 * dt));
    if (Math.abs(gap) < 0.4) {
      at = seek;
      seek = null;
      box.classList.toggle("open", open);
    }
  } else if (!drag) {
    idle += dt;
    vel *= Math.exp(-2.4 * dt);
    if (motionOn() && !open && idle > 2.6) vel += (2.3 - vel) * (1 - Math.exp(-1.2 * dt));
    at += vel * dt;
  }
  paint();
}
const grab = (e) => {
  if (e.button > 0) return;
  drag = { x: e.clientX, y: e.clientY, at, t: e.timeStamp, id: e.pointerId };
  vel = 0;
  if (open) toggle(false);
  hint.classList.add("gone");
};
view.addEventListener("pointerdown", (e) => {
  grab(e);
  if (e.pointerType === "mouse") view.setPointerCapture(e.pointerId);
});
view.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const to = drag.at + ((e.clientX - drag.x) / Math.max(320, view.clientWidth)) * COUNT * 0.9;
  const dt = Math.max(1, e.timeStamp - drag.t) / 1000;
  vel = clamp(vel * 0.6 + ((to - at) / dt) * 0.4, -90, 90);
  drag.t = e.timeStamp;
  at = to;
  paint();
});
for (const end of ["pointerup", "pointercancel"])
  view.addEventListener(end, () => {
    drag = null;
    idle = 0;
    if (!motionOn()) vel = 0;
  });
view.addEventListener("keydown", (e) => {
  const by = e.key === "ArrowRight" ? 2 : e.key === "ArrowLeft" ? -2 : 0;
  if (!by) return;
  e.preventDefault();
  if (open) toggle(false);
  hint.classList.add("gone");
  idle = 0;
  vel = 0;
  at += by;
  paint();
});
function toggle(on) {
  open = on;
  doors.setAttribute("aria-pressed", String(on));
  doors.textContent = on ? "Close the doors" : "Open the doors";
  if (!on) {
    box.classList.remove("open");
    idle = -1.5;
    seek = null;
    return;
  }
  hint.classList.add("gone");
  sfx.lock();
  vel = 0;
  if (motionOn()) seek = START;
  else {
    at = START;
    paint();
    box.classList.add("open");
  }
}
doors.addEventListener("click", () => toggle(!open));
let asked = false;
new IntersectionObserver(
  ([e]) => {
    if (e.isIntersecting && !asked) {
      asked = true;
      load();
    }
  },
  { rootMargin: "900px 0px" },
).observe(box);
new IntersectionObserver(([e]) => {
  near = e.isIntersecting;
  if (near && !raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}).observe(box);
