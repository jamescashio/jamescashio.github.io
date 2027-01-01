// Workshop: Send a request. One gold packet makes the round trip in the drawing and in the sky.
import { $, $$, clamp, mix, state, sendLeg } from "./util.js";
import { sfx } from "./sound.js";
import { G, sky, motionOn } from "./shell.js";
import { bit, bitSay } from "./bit.js";

/* ---------- workshop: one request, sent on its round trip ---------- */
/*
 * The drawing shows how a request is meant to move. This sends one: a gold packet leaves You, waits while Hermes
 * chooses, lands on a host, and comes home for review, in the drawing and in the sky at the same moment. It is an
 * illustration and says so; nothing leaves the browser. With motion off the trip is told, not shown.
 */
const sendPk = $("[data-send-pk]"),
  sendSays = $("[data-send-says]"),
  sendStatus = $("[data-send-status]");
const HOSTS = { zeus: "Zeus", apollo: "Apollo" };
/** @type {Record<string, number[][]> | null} */
let sendPts = null;
export let sendTl = null,
  sendN = 0,
  sendAt = -1;
// The wires are measured once, on the first press, so the trip never measures the drawing inside a frame.
function sendWires() {
  /** @type {Record<string, number[][]>} */
  const out = {};
  for (const id of ["p-in", "p-z", "p-a", "p-back", "p-back-z"]) {
    const wire = /** @type {SVGPathElement} */ (/** @type {unknown} */ (document.getElementById(id))),
      len = wire.getTotalLength();
    out[id] = Array.from({ length: 49 }, (_, i) => {
      const q = wire.getPointAtLength((len * i) / 48);
      return [q.x, q.y];
    });
  }
  return out;
}
function along(pts, u) {
  const f = clamp(u, 0, 1) * (pts.length - 1),
    i = Math.min(pts.length - 2, Math.floor(f));
  return [mix(pts[i][0], pts[i + 1][0], f - i), mix(pts[i][1], pts[i + 1][1], f - i)];
}
function sendBusy(who) {
  $$(".diagram [data-host]").forEach((n) => n.classList.toggle("busy", n.dataset.host === who));
}
function paintSend(k) {
  const host = state.sendHost,
    name = HOSTS[host],
    [leg, u] = sendLeg(k),
    e = u * u * (3 - 2 * u),
    out = host === "zeus" ? "p-z" : "p-a",
    home = host === "zeus" ? "p-back-z" : "p-back";
  const at = leg === 0 ? along(sendPts["p-in"], e) : leg === 2 ? along(sendPts[out], e) : along(sendPts[home], e);
  sendPk.setAttribute("transform", `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
  // The choosing lasts about a quarter of a second, so one long frame on a slow machine can step right over it. Every
  // stage passed is still told, in order, and only the last one is left standing.
  while (sendAt < leg) tellSend(++sendAt, host, name);
}
function tellSend(leg, host, name) {
  // Inside Hermes and inside the host the packet is out of sight, and the box it is in lights up.
  sendPk.classList.toggle("on", leg === 0 || leg === 2 || leg === 4);
  sendBusy(leg === 1 ? "hermes" : leg === 3 ? host : "");
  sendSays.textContent = [
    "Request sent. It is on its way to Hermes.",
    "Hermes is choosing a host.",
    `Hermes placed it on ${name}.`,
    `${name} is doing the work.`,
    "Done. The result is on its way back to you.",
  ][leg];
}
function sendDone() {
  const name = HOSTS[state.sendHost];
  sendTl = null;
  sendAt = -1;
  state.send = 0;
  sendPk.classList.remove("on");
  sendBusy("");
  $$(".diagram [data-host]").forEach((n) => n.classList.toggle("chosen", n.dataset.host === state.sendHost));
  sendSays.textContent = "Back with you for review. A person decides what happens next.";
  sendStatus.textContent = `Request sent to Hermes, placed on ${name}, and back with you for review.`;
  sfx.lock();
  // Bit speaks once the trip is over, so his line never covers the sky while the packet is in it.
  if (!bit.said.has("send")) {
    bit.said.add("send");
    bitSay("One request, one round trip. Hermes chose the host. You still sign off.");
  }
  if (sky) sky.dirty();
}
$("[data-send]").addEventListener("click", () => {
  if (sendTl) return;
  state.sendHost = sendN++ % 2 ? "apollo" : "zeus";
  sendStatus.textContent = "";
  if (!motionOn() || !G) {
    sendDone();
    sendSays.textContent = `Sent to Hermes, placed on ${HOSTS[state.sendHost]} and back with you for review. Motion is paused, so the trip is told, not shown.`;
    return;
  }
  sendPts = sendPts || sendWires();
  sfx.route();
  sendTl = G.to(state, {
    send: 1,
    duration: 4.6,
    ease: "none",
    onStart: () => paintSend(0.0001),
    onUpdate: () => paintSend(state.send),
    onComplete: sendDone,
  });
});
