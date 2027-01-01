// Worlds: a world card, the jump through the far gate, and the room a visitor lands in.
import { $, $$, root, state } from "./util.js";
import { sfx } from "./sound.js";
import { G, sky, motionOn } from "./shell.js";
import { WORLDS } from "./record.js";
import { bit, bitSay, bitCheer } from "./bit.js";

/* ---------- worlds, the jump and the arrival room ---------- */
export const room = $("#room"),
  fold = $("#fold");
export let jumpTl = null,
  opener = null;
function fillRoom(id) {
  const w = WORLDS[id];
  root.style.setProperty("--world", w.color);
  $("[data-room-kicker]").textContent = `World ${w.n} of 04 · ${w.kicker}`;
  $("[data-room-title]").innerHTML = w.headline;
  $("[data-room-lede]").textContent = w.lede;
  $("[data-room-img]").src = w.img;
  $("[data-room-list]").replaceChildren(
    ...w.list.map((s) => Object.assign(document.createElement("li"), { textContent: s })),
  );
  $("[data-room-enter]").href = w.enter;
  $("[data-room-enter]").textContent = w.enterLabel;
  $("[data-room-text]").href = w.text;
  $("[data-room-text]").hidden = w.text === w.enter;
  $("[data-room-text]").textContent =
    { nx: "Compare all seven", roadster: "See the drawings" }[id] || "Read the text version";
  $("[data-room-bit]").textContent = w.bit;
  $$("[data-room-go]").forEach((b) =>
    b.dataset.roomGo === id ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"),
  );
  state.world = id;
  bit.redraw = true;
}
function showRoom() {
  root.classList.add("in-room");
  if (!room.open) room.showModal();
  room.scrollTop = 0;
  $("[data-room-close].chip-btn").focus({ preventScroll: true });
  bitSay(WORLDS[state.world].bit, false);
  bitCheer();
  sfx.land();
}
/*
 * With motion on, the flight through the far gate ends inside the room itself. The arrival card stays for a visitor
 * who has motion paused, and for a copy of the page that cannot leave itself (a preview, a saved file).
 */
const CAN_BOARD = location.protocol.startsWith("http") && !root.hasAttribute("data-preview");
const warmed = new Set();
function warmRoom(id) {
  // Only this site's own pages are fetched ahead. The Roadster lives elsewhere, and the page's policy says so.
  if (!CAN_BOARD || warmed.has(id) || !WORLDS[id].enter.startsWith("/")) return;
  warmed.add(id);
  document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: WORLDS[id].enter }));
}
export function openWorld(id, from) {
  if (state.jumping || room.open) return;
  opener = from || document.activeElement;
  fillRoom(id);
  warmRoom(id);
  if (!motionOn() || !G) {
    state.jump = 1;
    showRoom();
    if (sky) sky.dirty();
    return;
  }
  state.jumping = true;
  sfx.jump();
  jumpTl = G.timeline({
    onComplete() {
      state.jumping = false;
      if (CAN_BOARD) {
        sfx.land();
        location.assign(WORLDS[id].enter);
        return;
      }
      showRoom();
      G.to(fold, { opacity: 0, duration: 0.9, ease: "power2.out" });
    },
  })
    .to(state, { jump: 1, duration: 2.2, ease: "power2.in" }, 0)
    .to(fold, { opacity: 1, duration: 0.5, ease: "power2.in" }, 1.7);
}
function closeRoom() {
  if (room.open) room.close();
}
room.addEventListener("close", () => {
  state.world = null;
  root.classList.remove("in-room");
  if (G && motionOn()) G.to(state, { jump: 0, duration: 1.1, ease: "power2.out" });
  else {
    state.jump = 0;
    if (sky) sky.dirty();
  }
  if (opener && opener.focus) opener.focus({ preventScroll: true });
});
$$("[data-room-close]").forEach((b) =>
  b.addEventListener("click", (e) => {
    e.preventDefault();
    closeRoom();
  }),
);
$$("[data-room-go]").forEach((b) =>
  b.addEventListener("click", () => {
    fillRoom(b.dataset.roomGo);
    sfx.lock();
    if (sky) sky.dirty();
  }),
);
$$(".show[data-world]").forEach((card) => {
  const id = card.dataset.world;
  card.addEventListener("pointerenter", (e) => {
    // A finger that only scrolls past a card should not spend a phone's data on the page behind it.
    if (e.pointerType !== "touch") warmRoom(id);
    state.hoverWorld = id;
    if (sky) sky.dirty();
  });
  card.addEventListener("pointerleave", () => {
    state.hoverWorld = null;
    if (sky) sky.dirty();
  });
  card.addEventListener("focusin", () => {
    warmRoom(id);
    state.hoverWorld = id;
    if (sky) sky.dirty();
  });
  card.addEventListener("focusout", () => {
    state.hoverWorld = null;
    if (sky) sky.dirty();
  });
  card
    .querySelectorAll("[data-jump]")
    .forEach((b) => b.addEventListener("click", (e) => openWorld(id, e.currentTarget)));
});
