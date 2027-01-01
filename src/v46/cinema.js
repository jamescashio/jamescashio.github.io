// The screening room: the film, its words, and the end card with two doors.
import { $, $$, root, state } from "./util.js";
import { drawBit } from "./bit-draw.js";
import { toast, motionOn } from "./shell.js";
import { bit, bitSay } from "./bit.js";
import { openWorld } from "./rooms.js";
import { goTo } from "./nav.js";

/* ---------- cinema ---------- */
const video = $("[data-trailer]"),
  screenEl = $("[data-screen]"),
  endcard = $("[data-endcard]");
const FILMS = {
  ram: {
    src: "/v45/so-long.mp4",
    vtt: "/v45/so-long.vtt",
    poster: "/v45/so-long-poster.webp",
    title: "House Cashio: So Long, and Thanks for All the RAM",
    label: "House Cashio: So Long, and Thanks for All the RAM, the film",
    lede: "How the lab got built: a Sun workstation in 1996, thirty years of help desks, a great many error messages and a robot who only says yes or no.",
    play: "Play So Long",
    meta: "Two minutes · Sound on · Every line is on screen",
    tag: "The feature",
    muted: false,
    captions: false,
    said: "Rolling. It is about him, mostly. I am in it twice. I said yes twice and no once.",
    reviews: [
      "Five stars. I said yes twice and no once. That is range.",
      "A true story. E.V.E. checked. I was there for the cables part.",
      "Two thumbs up. I still do not have thumbs. I asked for them in the sequel.",
    ],
  },
  atlas: {
    src: "/v46/atlas-tour.mp4",
    vtt: "/v46/atlas-tour.vtt",
    poster: "/v46/atlas-tour-poster.webp",
    // The same film cut for a phone held upright.
    tall: { src: "/v46/atlas-tour-tall.mp4", poster: "/v46/atlas-tour-tall-poster.webp" },
    shape: "hd",
    title: "The Cashio Arms Atlas in one minute",
    label: "The Cashio Arms Atlas in one minute, the film",
    lede: "114 exhibits from 20 countries: aircraft, ships, submarines and one very patient mechanic in a yellow hat.",
    play: "Play the Atlas film",
    meta: "One minute · Sound effects, no talking · Every line is on screen",
    tag: "New film",
    muted: false,
    captions: false,
    said: "Rolling. One minute, no talking. My kind of film.",
    reviews: [
      "114 exhibits in one minute. I said yes 114 times. Quickly.",
      "The mechanic in the yellow hat never moves. A professional.",
      "Estimates appear in amber. I appear in blue. We are both honest about it.",
    ],
  },
};
const upright = matchMedia("(max-width: 640px) and (orientation: portrait)");
let film = "ram",
  reviewN = 0;
function showFilm(id) {
  const f = FILMS[id],
    tall = f.tall && upright.matches;
  film = id;
  video.pause();
  screenEl.dataset.shape = tall ? "tall" : f.shape || "scope";
  video.controls = false;
  video.muted = f.muted;
  video.poster = tall ? f.tall.poster : f.poster;
  video.setAttribute("aria-label", f.label);
  video.querySelector("source").src = tall ? f.tall.src : f.src;
  video.querySelector("track").src = f.vtt;
  video.load();
  $("[data-film-title]").textContent = f.title;
  $("[data-film-lede]").textContent = f.lede;
  $("[data-film-play]").textContent = f.play;
  $("[data-film-meta]").textContent = f.meta;
  $("[data-film-tag]").textContent = f.tag;
  $$("[data-film-pick]").forEach((b) => {
    // The film on the screen is not listed a second time beside it.
    b.closest("li").hidden = b.dataset.filmPick === id;
  });
  $$("[data-film-note]").forEach((n) => {
    n.hidden = n.dataset.filmNote !== id;
  });
  $$("[data-film-words]").forEach((n) => {
    n.hidden = n.dataset.filmWords !== id;
  });
  $$("[data-end-for]").forEach((n) => {
    n.hidden = n.dataset.endFor !== id;
  });
  endcard.hidden = true;
  screenEl.classList.remove("playing");
  $(".screen .bar").hidden = false;
  state.house = false;
}
function playFilm() {
  const f = FILMS[film];
  endcard.hidden = true;
  video.controls = true;
  video.muted = f.muted;
  const tr = video.textTracks && video.textTracks[0];
  if (tr) tr.mode = f.captions ? "showing" : "hidden";
  const p = video.play();
  if (p && p.catch) p.catch(() => toast("Press play on the film to start it."));
  $(".screen .bar").hidden = true;
  screenEl.classList.add("playing");
  // The film opens the way the page does, through the gate: an iris of blue light, and the stars jump once behind it.
  if (motionOn()) {
    screenEl.classList.add("opening");
    setTimeout(() => screenEl.classList.remove("opening"), 1150);
    state.warpKick = Math.max(state.warpKick, 0.8);
  }
  video.focus({ preventScroll: true });
  if (!bit.said.has("film-" + film)) {
    bit.said.add("film-" + film);
    bitSay(f.said);
  }
}
// House lights: while the film is running the sky dims, and the rest of the screening room steps back.
video.addEventListener("play", () => {
  state.house = true;
  root.classList.add("house");
  endcard.hidden = true;
});
["pause", "ended"].forEach((ev) =>
  video.addEventListener(ev, () => {
    state.house = false;
    root.classList.remove("house");
  }),
);
video.addEventListener("ended", () => {
  const f = FILMS[film],
    had = document.activeElement === video;
  $("[data-end-line]").textContent = f.reviews[reviewN++ % f.reviews.length];
  endcard.hidden = false;
  const c = $("[data-end-bit]");
  if (c)
    drawBit(c.getContext("2d"), 120, performance.now() / 1000, {
      ...bit.look,
      glow: 0.7,
      pop: 0.4,
      gold: 1,
    });
  if (had) $("[data-end-again]").focus({ preventScroll: true });
});
$$("[data-trailer-play]").forEach((b) => b.addEventListener("click", playFilm));
$$("[data-film-pick]").forEach((b) =>
  b.addEventListener("click", () => {
    if (b.dataset.filmPick !== film) showFilm(b.dataset.filmPick);
    playFilm();
  }),
);
// A world card can call for its film: the page goes up to the screening room and the film starts.
$$("[data-film-watch]").forEach((b) =>
  b.addEventListener("click", () => {
    if (b.dataset.filmWatch !== film) showFilm(b.dataset.filmWatch);
    goTo(screenEl);
    playFilm();
  }),
);
$("[data-end-again]").addEventListener("click", () => {
  video.currentTime = 0;
  playFilm();
});
// The film ends on two doors: into the first world, or down to the record the film's figures came from.
$("[data-end-board]").addEventListener("click", (e) => openWorld("starship", /** @type {Element} */ (e.currentTarget)));
