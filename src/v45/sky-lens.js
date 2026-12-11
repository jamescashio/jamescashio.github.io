// Where the camera is and what that means on the screen: the flight path between the stations, the window of sky on
// a stacked page, the step down in sharpness, the layout, the turn of the gate, and the labels that follow the scene.
import { $, $$, root, clamp, mix, smooth, state } from "./util.js";
import { STEPS, createPace } from "./pace.js";
import { windowOfSky } from "./ride.js";

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-ring.js").buildRing>} ring
 * @param {ReturnType<typeof import("./sky-fleet.js").buildFleet>} fleet
 * @param {ReturnType<typeof import("./sky-planets.js").buildPlanets>} planets
 * @param {ReturnType<typeof import("./sky-workshop.js").buildWorkshop>} workshop
 */
export function buildLens(kit, ring, fleet, planets, workshop) {
  const { V3, rad, renderer, camera, view } = kit;
  const { R1, gate, heart } = ring;
  const { TH0, onWall } = fleet;
  const { FG, JDIR, worlds } = planets;
  const { H, Z, A, LANES } = workshop;
  /* ---- camera waypoints, one per station. The camera is a pure function of progress. ---- */
  const HERO_DIR = new V3(-0.36, -0.68, 0.64).normalize(),
    DOUG_DIR = new V3(0.5, -0.2, 0.84).normalize();
  const WAY = [
    { pos: new V3(), look: new V3(0, 0, 0), ctl: [new V3(-5, -9, 26), new V3(0, 0.3, 12)], hold: 0 },
    { pos: new V3(0, 0.4, -14), look: new V3(3, 0.5, -110), hold: 0.2 },
    { pos: new V3(-1, 0.8, -36), look: new V3(13, 1.5, -84), hold: 0.25 },
    { pos: new V3(-3.9, 1.2, -98.9), look: new V3(8.6, -0.4, -129), hold: 0.25 },
    { pos: new V3(1.6, -1.6, -108), look: new V3(5.2, 2.9, -135), hold: 0.3 },
    { pos: new V3(-10.1, -27.8, -10.8), look: onWall(TH0, 0.2, 0), hold: 0.55 },
    { pos: new V3(), look: new V3(0, 0, 0), hold: 0 },
  ];
  const JUMP_END = FG.clone().addScaledVector(JDIR, 14),
    JUMP_LOOK = FG.clone().addScaledVector(JDIR, 90);
  let OFF = WAY.map(() => [0, 0]),
    FOV = 42;
  let sceneRight = innerWidth,
    hudH = 68,
    readoutH = 40,
    heroDocTop = 0;
  const cam = { pos: new V3(), look: new V3(), off: [0, 0], fov: 42 };
  const _p = new V3(),
    _l = new V3(),
    _r = new V3(),
    _u = new V3(),
    _f = new V3(),
    UP = new V3(0, 1, 0);
  function bezier(a, c1, c2, b, t, out) {
    const k = 1 - t;
    return out
      .set(0, 0, 0)
      .addScaledVector(a, k * k * k)
      .addScaledVector(c1, 3 * k * k * t)
      .addScaledVector(c2, 3 * k * t * t)
      .addScaledVector(b, t * t * t);
  }
  /*
   * On a stacked page a station's model lives in its window of sky; ride.js works out where that window is. `ride` is
   * how far down the screen the sky sits, in screens. `winTop` and `winTall` are the window on the screen now, in
   * pixels: labels and worlds keep inside it.
   */
  let winH = [];
  function rideAt() {
    if (!view.stacked) return 0;
    const now = windowOfSky({ tops: state.tops, y: state.y, tall: view.viewH, windows: winH, gateTall: heroDocTop });
    view.winTop = now.top;
    view.winTall = now.tall;
    return now.ride;
  }
  /* On a stacked page a world shows only while it stands inside the window, clear of the heading below it. */
  const outsideWindow = (y, rpx) =>
    y + rpx * 0.8 > view.winTop + view.winTall - view.viewH * 0.03 || y + rpx < view.winTop;
  function camAt(p) {
    const n = WAY.length - 1,
      pc = clamp(p, 0, n),
      i = Math.min(Math.floor(pc), n - 1),
      f = pc - i;
    const a = WAY[i],
      b = WAY[i + 1],
      e = smooth(clamp((f - a.hold) / (1 - a.hold), 0, 1));
    if (a.ctl) bezier(a.pos, a.ctl[0], a.ctl[1], b.pos, e, cam.pos);
    else cam.pos.lerpVectors(a.pos, b.pos, e);
    cam.look.lerpVectors(a.look, b.look, a.ctl ? smooth(clamp(e * 1.25, 0, 1)) : e);
    cam.off[0] = mix(OFF[i][0], OFF[i + 1][0], e);
    cam.off[1] = mix(OFF[i][1], OFF[i + 1][1], e) + view.ride;
    cam.fov = FOV;
    if (state.jump > 0.0005) {
      const j = state.jump,
        ej = j * j * j;
      cam.pos.lerp(JUMP_END, ej);
      cam.look.lerp(JUMP_LOOK, clamp(j * 1.8, 0, 1));
      cam.off[0] *= 1 - clamp(j * 2, 0, 1);
      cam.off[1] *= 1 - clamp(j * 2, 0, 1);
      cam.fov = FOV + 46 * Math.sin(Math.min(1, j) * Math.PI * 0.5) * (j < 1 ? 1 : 0.35);
    }
  }
  /*
   * Stepping down: a machine that cannot keep up gets a softer picture, not a slower page. pace.js keeps the time;
   * when it asks for a softer step the sky is redrawn at that sharpness, and it does not climb back. How far
   * it steps follows how slow the sky ran.
   */
  const pacer = createPace();
  let quality = STEPS[0],
    paceAt = 0;
  const ratioNow = () => Math.min(devicePixelRatio || 1, state.mode === "phone" ? 1.75 : 2, quality);
  function pace(live) {
    const now = performance.now(),
      next = pacer.frame(paceAt ? now - paceAt : 16, live, renderer.getPixelRatio());
    paceAt = now;
    if (next === undefined) return;
    quality = next;
    renderer.setPixelRatio(ratioNow());
    renderer.setSize(innerWidth, innerHeight, false);
  }
  function layout() {
    const w = innerWidth,
      h = innerHeight;
    state.mode = w < 760 ? "phone" : w < 1100 ? "tablet" : w >= 2000 ? "wide" : "desk";
    renderer.setPixelRatio(ratioNow());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    view.viewH = Math.max(1, h);
    const fr = $("#arrival .frame").getBoundingClientRect();
    const wide = state.mode === "wide";
    sceneRight = wide ? $("#bridge").getBoundingClientRect().left - 24 : w;
    hudH = $(".hud").getBoundingClientRect().height;
    readoutH = $("[data-marks] p").offsetHeight;
    heroDocTop = $(".hero").getBoundingClientRect().top + scrollY;
    // On a wide screen a station's models sit in the open sky between its panels and the bridge, never behind either.
    const hullRight = (id) => Math.max(fr.left, ...$$(`#${id} .hull`).map((el) => el.getBoundingClientRect().right));
    // `room` keeps space on the bridge side for labels that hang to the right of a model.
    const ox = (contentRight, room = 0) => (contentRight + sceneRight - room) / 2 / w - 0.5;
    const heroRight = $(".hero").getBoundingClientRect().right,
      splitRight = fr.left + fr.width * (7 / 12);
    view.stacked = state.mode === "phone" || state.mode === "tablet";
    FOV = state.mode === "phone" ? 60 : state.mode === "tablet" ? 50 : 42;
    if (view.stacked)
      OFF = [
        [0, -0.17],
        [0, -0.2],
        [0, -0.26],
        [0, -0.27],
        [0, -0.27],
        [0, -0.27],
        [0, -0.26],
      ];
    else
      OFF = [
        [ox(heroRight), -0.01],
        [0, 0],
        [ox(splitRight), 0],
        wide ? [ox(hullRight("workshop"), 150), -0.1] : [0.3, -0.22],
        [ox(fr.left + fr.width * 0.72), -0.075],
        [ox(splitRight), 0.02],
        wide ? [ox(hullRight("doug")), -0.12] : [0.36, -0.22],
      ];
    const frac = { phone: 0.72, tablet: 0.56, desk: 0.44, wide: 0.27 }[state.mode];
    WAY[2].look.set(13, view.stacked ? 4.2 : 1.5, -84);
    // On a stacked page the worlds are seen from farther back, so all four and the far gate fit their window of sky.
    if (state.mode === "phone") WAY[2].pos.set(-3.66, 0.15, -26.9);
    else if (view.stacked) WAY[2].pos.set(-6.04, -0.42, -18.7);
    else WAY[2].pos.set(-1, 0.8, -36);
    // How tall each station's window is, for the labels that belong in it.
    winH = view.stacked ? $$("main .station").map((el) => parseFloat(getComputedStyle(el).paddingTop) || 0) : [];
    WAY[4].look.set(view.stacked ? 3.4 : 5.2, 2.9, -135);
    const tanV = Math.tan(rad(FOV / 2));
    WAY[0].pos.copy(HERO_DIR).multiplyScalar(R1 / (tanV * frac * camera.aspect));
    WAY[6].pos.copy(DOUG_DIR).multiplyScalar(R1 / (tanV * frac * (state.mode === "phone" ? 0.7 : 0.5) * camera.aspect));
    for (const el of Object.values(anchorEls)) el._w = 0;
    survey();
    view.dirty = true;
  }

  /* ---- the hoop turns under a drag: it coasts, then settles back exactly where the record put its lights ---- */
  const TAU = Math.PI * 2;
  const spinOff = () => view.spinAngle - Math.round(view.spinAngle / TAU) * TAU;
  function paintSpin(dt, live) {
    if (!live) {
      view.spinAngle = 0;
      view.spinVel = 0;
    } else if (!view.spinHeld) {
      view.spinVel *= Math.exp(-1.5 * dt);
      view.spinAngle += view.spinVel * dt;
      if (Math.abs(view.spinVel) < 0.6) {
        const rest = Math.round(view.spinAngle / TAU) * TAU;
        view.spinAngle += (rest - view.spinAngle) * (1 - Math.exp(-3.4 * dt));
        if (Math.abs(rest - view.spinAngle) < 0.0006 && Math.abs(view.spinVel) < 0.02) {
          view.spinAngle = 0;
          view.spinVel = 0;
        }
      }
    }
    gate.rotation.z = view.spinAngle;
  }

  /* ---- the sky keeps out from behind the words ----
     The page's headings, text and panels are surveyed in page coordinates wherever layout is already being read, never
     inside a frame. Each frame a world asks whether its disc would sit behind one of them, or behind the bridge, and if
     so it fades out of the way. On a stacked page only its centre counts, so a world can still peek over a heading. */
  const KEEP = "main :is(h1,h2,h3,p,li,dt,dd,summary,figure,.hull,.cta,.alt,.fleet-chip,.chip-btn,img,video)";
  const BOXED = ".hull,.cta,.alt,.fleet-chip,.chip-btn,figure,img,video";
  /** @type {number[][]} */
  let keep = [];
  const ink = document.createRange();
  function survey() {
    const sy = scrollY,
      out = [];
    for (const el of $$(KEEP)) {
      const hull = el.classList.contains("hull");
      if (!hull && el.closest(".hull")) continue;
      const box = el.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      let left = box.left,
        right = box.right;
      if (!el.matches(BOXED)) {
        // A heading's box runs the width of its column; its ink does not. Only ink inside the box counts, so a
        // label parked off screen for screen readers cannot stretch it.
        ink.selectNodeContents(el);
        left = 1e9;
        right = -1e9;
        for (const r of ink.getClientRects())
          if (
            r.width > 1 &&
            r.left >= box.left - 2 &&
            r.right <= box.right + 2 &&
            r.top >= box.top - 2 &&
            r.bottom <= box.bottom + 2
          ) {
            left = Math.min(left, r.left);
            right = Math.max(right, r.right);
          }
        if (right < left) continue;
      }
      out.push([left, box.top + sy, right, box.bottom + sy]);
    }
    keep = out;
    view.dirty = true;
  }
  /* `reach` is how far a world's rings run past its body, as a multiple of its radius: the bridge is kept clear of those too. */
  function behindWords(x, y, rpx, reach = 1) {
    if (view.stacked) return outsideWindow(y, rpx);
    // beside a column a world keeps a small margin
    const e = rpx + 12;
    if (state.mode === "wide" && x + rpx * reach + 12 > sceneRight + 24) return true;
    const yy = y + state.y;
    for (const k of keep) if (x + e > k[0] && x - e < k[2] && yy + e > k[1] && yy - e < k[3]) return true;
    return false;
  }
  /* Whether something that wide on the screen, centred at x, reaches the bridge. Only a wide screen has one. */
  const pastBridge = (x, rpx) => state.mode === "wide" && x + rpx + 12 > sceneRight + 24;
  /*
   * Whether a sphere of radius r at a point is over the bridge or out of view, as the camera stands now. The frame
   * points the camera a moment ahead and asks this. A world the camera has passed, or one past any edge, counts: on
   * a fast flight the steps ahead are far apart, and a world can cross the bridge between two of them.
   */
  function goneOrOverBridge(pos, r, w, h) {
    _v.copy(pos).project(camera);
    if (_v.z >= 1) return true;
    const x = (_v.x * 0.5 + 0.5) * w,
      y = (-_v.y * 0.5 + 0.5) * h,
      rpx = ((r / camera.position.distanceTo(pos)) * h) / (2 * Math.tan(rad(camera.fov / 2)));
    return x < -rpx || y < -rpx || y > h + rpx || x + rpx + 12 > sceneRight + 24;
  }
  /* How large a sphere of radius r at a point looks, in pixels, and where its centre falls. Null when out of view. */
  function onScreen(pos, r, w, h) {
    _v.copy(pos).project(camera);
    if (_v.z >= 1) return null;
    const x = (_v.x * 0.5 + 0.5) * w,
      y = (-_v.y * 0.5 + 0.5) * h,
      rpx = ((r / camera.position.distanceTo(pos)) * h) / (2 * Math.tan(rad(camera.fov / 2)));
    return x > -rpx && x < w + rpx && y > -rpx && y < h + rpx ? [x, y, rpx] : null;
  }

  /* ---- labels that follow things in the sky ---- */
  const RING_LABELS = new Set(["bays", "bays-hero", "hatches", "beacons"]);
  const anchorEls = Object.fromEntries($$(".anchor").map((el) => [el.dataset.a, el]));
  /** @type {Record<string, [import("three").Vector3, (p: number) => boolean, boolean?]>} */
  const ANCH = {
    bays: [onWall(TH0 + rad(15), 0.4, 3.2), (p) => p > 4.6 && p < 5.55],
    "bays-hero": [onWall(TH0 + rad(15), 0.4, 3.2), (p) => p < 0.42],
    heart: [new V3(-1.5, 0.1, 0), (p) => p < 0.3 && state.improbK === 0 && heart.visible, true],
    hatches: [onWall(TH0 + rad(3), 0.4, 3.2), (p) => p > 4.7 && p < 5.5],
    beacons: [onWall(TH0 + rad(34), 1.08, 2.2), (p) => p > 4.7 && p < 5.5],
    hermes: [H.clone().add(new V3(-1.2, 1.9, 0)), (p) => p > 2.62 && p < 3.5, true],
    zeus: [Z.clone().add(new V3(0, 1.9, 0)), (p) => p > 2.62 && p < 3.5],
    apollo: [A.clone().add(new V3(0.2, 1.75, 0)), (p) => p > 2.62 && p < 3.5],
    "lane-workhorse": [LANES.workhorse.clone().add(new V3(0, 1.3, 0)), (p) => p > 3.6 && p < 4.45],
    "lane-synthesis": [LANES.synthesis.clone().add(new V3(0, 1.3, 0)), (p) => p > 3.6 && p < 4.45],
    "lane-research": [LANES.research.clone().add(new V3(0, 1.3, 0)), (p) => p > 3.6 && p < 4.45],
    "lane-hold": [H.clone().add(new V3(0, -3.2, 0)), (p) => p > 3.6 && p < 4.45 && state.lane === "hold"],
    fargate: [FG.clone().add(new V3(-3, 9.2, 0)), (p) => p > 1.62 && p < 2.42, true],
  };
  for (const [id, w] of Object.entries(worlds))
    ANCH[`w-${id}`] = [w.grp.position.clone().add(new V3(0, w.r + 1.25, 0)), (p) => p > 1.62 && p < 2.42];
  const marks = $("[data-marks]"),
    lockEl = $("[data-lock]"),
    rangeEls = $$("[data-range]"),
    closingEls = $$("[data-closing]");
  const RING_PTS = Array.from(
    { length: 16 },
    (_, i) => new V3(R1 * Math.cos((i * Math.PI) / 8), R1 * Math.sin((i * Math.PI) / 8), 0),
  );
  const _v = new V3();
  let lastRange = 0,
    closing = 0,
    hudClock = 0;
  function paintAnchors(dt) {
    const w = innerWidth,
      h = innerHeight,
      show = !root.classList.contains("clean") && state.jump < 0.05,
      ringStill = Math.abs(spinOff()) < 0.03,
      // On a stacked page a label belongs to the window of sky that is on the screen, and at the gate to the space
      // above the headline: it shows inside that and nowhere else, so it never lies over the words.
      lo = view.stacked ? Math.max(70, view.winTop + 6) : 70,
      hi = view.stacked ? view.winTop + view.winTall : h - 30;
    for (const [id, [pos, when, left]] of Object.entries(ANCH)) {
      const el = anchorEls[id];
      if (!el) continue;
      _v.copy(pos).project(camera);
      const x = (_v.x * 0.5 + 0.5) * w,
        y = (-_v.y * 0.5 + 0.5) * h;
      const on =
        show &&
        _v.z < 1 &&
        when(state.p) &&
        (ringStill || !RING_LABELS.has(id)) &&
        x > 8 &&
        x < sceneRight - 60 &&
        y > lo &&
        y < hi;
      el.classList.toggle("on", on);
      if (on) {
        // A label that would run under the bridge rail hangs to the left of its anchor instead.
        const flip = !!left || x + (el._w || (el._w = el.offsetWidth)) + 14 > sceneRight;
        el.classList.toggle("flip", flip);
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${flip ? " translateX(-100%)" : ""}`;
      }
    }
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      front = true;
    for (const pt of RING_PTS) {
      _v.copy(pt).project(camera);
      if (_v.z > 1) front = false;
      const x = (_v.x * 0.5 + 0.5) * w,
        y = (-_v.y * 0.5 + 0.5) * h;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    // The frame clears the hoop's outer wall, its readout clears the header, and on a stacked page it stops above the
    // headline. When the headline has come up so far that no room is left, the frame and its readout stand down.
    const pad = Math.max(14, (x1 - x0) * 0.06),
      top = Math.max(y0 - pad, hudH + readoutH + (view.stacked ? 18 : 22)),
      floor = view.stacked ? heroDocTop - state.y - 12 : h - 10,
      bottom = Math.min(y1 + pad, floor);
    const on = show && front && state.p < 0.5 && x1 - x0 < w * 1.2 && floor - top >= 40;
    marks.classList.toggle("on", on);
    if (on) {
      marks.classList.toggle("cut", bottom < y1 + pad - 1);
      marks.style.transform = `translate3d(${(x0 - pad).toFixed(1)}px,${top.toFixed(1)}px,0)`;
      marks.style.width = `${(x1 - x0 + pad * 2).toFixed(1)}px`;
      marks.style.height = `${Math.max(40, bottom - top).toFixed(1)}px`;
    }
    hudClock += dt;
    const range = camera.position.length() * 0.171;
    if (!lastRange) lastRange = range;
    if (dt > 0) closing += (((lastRange - range) / dt) * 1000 - closing) * 0.1;
    lastRange = range;
    if (hudClock > 0.12 || dt === 0) {
      hudClock = 0;
      const rt = range.toFixed(1),
        ct = String(Math.round(Math.abs(closing) < 2 ? 0 : closing));
      rangeEls.forEach((el) => {
        if (el.textContent !== rt) el.textContent = rt;
      });
      closingEls.forEach((el) => {
        if (el.textContent !== ct) el.textContent = ct;
      });
    }
  }
  setTimeout(() => {
    lockEl.textContent = "Locked";
  }, 1500);
  return {
    cam,
    _p,
    _l,
    _r,
    _u,
    _f,
    UP,
    rideAt,
    camAt,
    pace,
    layout,
    spinOff,
    paintSpin,
    survey,
    behindWords,
    goneOrOverBridge,
    pastBridge,
    onScreen,
    anchorEls,
    marks,
    _v,
    paintAnchors,
  };
}
