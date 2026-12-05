/* Bit in the four rooms: the same glass icosahedron as the front door, in the same corner, with a few lines for
   each room. He answers a press, says hello once, and holds still whenever motion is paused. */
import { drawBit } from "./bit-draw.js";

const LINES = {
  studios: [
    "The Studios. I am not in any of these films. I checked twice.",
    "Fifteen short films, five seconds each. I watched all of them during one blink.",
    "The full collection is at the bottom. The popcorn is metaphorical.",
  ],
  heritage: [
    "Flight heritage. Four pilots and not one autopilot. I approve.",
    "Yeager flew the X-1 with two cracked ribs. I have no ribs. I have edges.",
    "Read the card, then report what the machine did. That is the test pilot way, and mine.",
  ],
  principles: [
    "The Principles Engine. Turn the instrument; I will pretend not to be impressed.",
    "Observe, route, verify. I mostly verify. E.V.E. says I mostly glow.",
    "A principle is a decision made early, so nobody has to make it at three in the morning.",
  ],
  starship: [
    "The Starship lab. Board the ship; I will hold the door. I have no hands, so I will hold it emotionally.",
    "Cut the cloud link and see what stays yours. Spoiler: me.",
    "Twelve requests, one ship. Bring a towel.",
  ],
};

export function setupRoomBit(id, motion) {
  const lines = LINES[id];
  if (!lines) return;
  document.documentElement.classList.add("bit-live");
  const host = document.createElement("div");
  host.className = "room-bit";
  host.innerHTML = `<p class="room-bit-say" role="status" aria-live="polite"></p><button type="button" class="room-bit-face" aria-label="Bit, the site’s companion. Press for his thoughts on this room."><canvas width="192" height="192" aria-hidden="true"></canvas></button>`;
  document.body.append(host);
  const say = host.querySelector(".room-bit-say");
  const face = host.querySelector("button");
  const ctx = host.querySelector("canvas").getContext("2d");
  const look = {
    angle: 0.6,
    glow: 0,
    open: 0,
    held: 0,
    gazeX: 0,
    gazeY: 0,
    think: 0,
    pop: 0,
    blink: 0,
    moon: 0,
    gold: 0,
  };
  let next = 0,
    hush = 0,
    pop = 0,
    frame = 0,
    last = performance.now();

  const speak = (text, seconds = 6) => {
    say.textContent = text;
    host.classList.add("speaking");
    clearTimeout(hush);
    hush = setTimeout(() => host.classList.remove("speaking"), seconds * 1000);
    pop = 1;
    if (!frame) draw(performance.now());
  };
  face.addEventListener("click", () => {
    speak(lines[next % lines.length]);
    next++;
  });
  // A short hello on arrival, once per visit.
  setTimeout(() => {
    if (next === 0) {
      speak(lines[0], 5);
      next = 1;
    }
  }, 2400);

  function draw(now) {
    const t = now / 1000,
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pop = Math.max(0, pop - dt * 1.6);
    const on = motion();
    look.angle = on ? 0.6 + t * 0.5 : 0.9;
    look.moon = on ? t * 1.4 : 1.1;
    look.glow = host.classList.contains("speaking") ? 0.6 : 0.25;
    look.pop = on ? pop : 0;
    look.gazeX = -0.35;
    look.gazeY = -0.1;
    look.blink = on && t % 4.3 < 0.12 ? 1 : 0;
    drawBit(ctx, 192, on ? t : 0.4, look);
    frame = on && !document.hidden ? requestAnimationFrame(draw) : 0;
  }
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  addEventListener("helios-motion", () => {
    if (!frame) draw(performance.now());
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && motion()) wake();
  });
  draw(performance.now());
}
