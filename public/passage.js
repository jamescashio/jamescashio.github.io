// The passage between a world card and its room, held steady. Loaded in the head after the stylesheets, on
// the V44 edition (/v44/) and the interactive rooms, which are the pages that take part. The V45 front door
// makes its own jump in its sky and takes no part.
//
// The browser decides whether a page takes part in a passage as it starts the body, from the styles it has
// by then. A script in the head makes it finish the stylesheets first, so the answer is always the one the
// stylesheet gives. Without that the passage is dropped now and then, and the page simply opens.
//
// A page that takes part offers a passage to every page of the site it leaves for. Most take no part: the
// archives, the reading editions, the films. The browser reports an error on such a page when a passage
// arrives, so a passage toward one is ended here, before it starts.
//
// A jump from a world card through the gate ends on a screen of that world's light. Arriving that way,
// the room opens out of the same light. This marks the arrival before the room is first shown.
//
// Pause is one setting across the site: a paused visitor leaves without the passage. This is listening
// before the page is first shown, which the page's own script, arriving later, cannot promise.
(function () {
  "use strict";
  function paused() {
    try {
      return localStorage.getItem("cashio-v40-motion") === "off";
    } catch {
      return false;
    }
  }
  function end(passage) {
    // An ended passage rejects its ready promise; nothing waits on it, so say so.
    passage.ready.catch(function () {});
    passage.skipTransition();
  }
  function takesPart(address) {
    var path = address ? new URL(address).pathname : "";
    return path === "/v44/" || /^\/rooms\/[a-z]+\/interactive\/$/.test(path);
  }
  addEventListener("pageswap", function (event) {
    if (!event.viewTransition) return;
    var entry = event.activation && event.activation.entry;
    // A jump through the gate is its own way of leaving, so the browser's passage stands aside for it.
    var jumping = document.documentElement.hasAttribute("data-jump");
    if (paused() || jumping || !takesPart(entry && entry.url)) end(event.viewTransition);
  });

  // Arriving in a room by a jump: the front door left on a screen of this world's light, and the room
  // opens out of that same light (src/v40/room-passage.css). The note is read once, so a reload or a
  // return by Back opens the room plainly.
  var root = document.documentElement;
  try {
    var jumped = sessionStorage.getItem("cashio-jump");
    if (jumped) sessionStorage.removeItem("cashio-jump");
    if (
      jumped &&
      jumped === root.dataset.room &&
      !paused() &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      root.dataset.arrival = "jump";
      var arrived = function () {
        delete root.dataset.arrival;
      };
      addEventListener("animationend", function (event) {
        if (event.animationName === "unfold") arrived();
      });
      // A room whose styles never arrived must not stay closed.
      setTimeout(arrived, 2400);
    }
  } catch {
    /* Storage is optional. */
  }

  // A first visit to the V44 edition arrives by a short dolly toward the gate (src/v44/styles/02-sky-hud.css).
  // The mark goes on before the first paint, so the painting never jumps; the page's own script lifts it once
  // the dolly is over. A visit that already saw the gate this session, or arrives at a station, starts still.
  try {
    if (
      (location.pathname === "/v44/" || location.pathname === "/v44/index.html") &&
      !location.hash &&
      sessionStorage.getItem("cashio-v44-gate") !== "1" &&
      !paused() &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      root.dataset.arrive = "";
  } catch {
    /* Storage is optional; without it the page simply opens. */
  }
})();
