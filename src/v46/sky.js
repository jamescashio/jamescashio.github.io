/* ============================================================
   The sky under the page: one WebGL scene, one camera whose place is a function of the scroll.
   This file puts the scene together and runs its frame. Each part of the scene is built in a file
   of its own, in this order: sky-kit (renderer, scene, camera), sky-paint (textures drawn at boot),
   sky-backdrop, sky-ring (the gate and its heart), sky-traffic, sky-fleet (the lights of the record),
   sky-planets (the worlds and the far gate), sky-workshop, sky-streaks, sky-lens (the camera's path,
   the layout and the labels) and sky-pick (what a pointer finds).
   ============================================================ */
import { root, clamp, mix, smooth, state } from "./util.js";
import { buildKit } from "./sky-kit.js";
import { buildPaint } from "./sky-paint.js";
import { buildBackdrop } from "./sky-backdrop.js";
import { buildRing } from "./sky-ring.js";
import { buildTraffic } from "./sky-traffic.js";
import { buildFleet } from "./sky-fleet.js";
import { buildPlanets } from "./sky-planets.js";
import { buildWorkshop } from "./sky-workshop.js";
import { buildStreaks } from "./sky-streaks.js";
import { buildLens } from "./sky-lens.js";
import { buildPick } from "./sky-pick.js";
import { buildCloak, HIDDEN, REVEAL } from "./sky-cloak.js";

export { webglAvailable } from "./sky-kit.js";

/**
 * What the page hands the sky: the dated record, the four worlds, and three hooks that tell the page when a ship or
 * the camera crosses the gate and when the sky is lost.
 * @typedef {{ cloaked?: boolean, REC: any, WORLDS: any, onGateCross: (inbound: boolean) => void, onTraffic: () => void, onLost: () => void }} SkyOptions
 */

/** @param {SkyOptions} opts */
export async function createSky(opts) {
  const kit = await buildKit();
  if (!kit) return null;
  const paint = buildPaint(kit);
  const backdrop = buildBackdrop(kit, paint);
  const ring = buildRing(kit, paint, backdrop);
  const traffic = buildTraffic(kit, paint, backdrop);
  const fleet = buildFleet(opts, kit, paint, ring);
  const planets = buildPlanets(opts, kit, paint, backdrop, ring);
  const workshop = buildWorkshop(kit, paint, backdrop);
  const speed = buildStreaks(kit);
  const lens = buildLens(kit, ring, fleet, planets, workshop);
  const picker = buildPick(kit, ring, fleet, lens);
  const veil = buildCloak(kit, ring);
  // An arrival at the gate finds nothing there. Anyone who lands further down the page, or has motion off, finds it as it is.
  let waiting = !!opts.cloaked;
  if (waiting) veil.hide();
  const { onGateCross, onTraffic, onLost } = opts;
  /*
   * In flight a world can reach the bridge faster than it can fade. So on a wide screen the frame looks a short way
   * down the flight path, AHEAD seconds in STEPS, and a world that will be over the bridge or out of view by then
   * starts to go now.
   * LEAVE is how fast it goes, in parts per second; it comes back at six.
   */
  const AHEAD = 0.2,
    STEPS = 4,
    LEAVE = 20;
  /** How far a world's glow and rings reach past its body, in radii, with room for the swell of a chosen world. */
  const FRINGE = 2.8;
  /** The worlds that will be over the bridge or out of view within AHEAD. @type {Set<string>} */
  const soon = new Set();
  /** Where the flight stood last frame, to tell how fast it is going. @type {number | null} */
  let lastP = null;
  /** Point the camera where the flight stands at `p`. `sway` is how much the pointer may lean it, from 0 to 1. */
  function aim(p, sway, t, im) {
    camAt(p);
    _f.subVectors(cam.look, cam.pos).normalize();
    _r.crossVectors(_f, UP).normalize();
    _u.crossVectors(_r, _f);
    const reach = clamp(cam.pos.distanceTo(cam.look) * 0.02, 0.25, 1.6) * sway;
    camera.position
      .copy(cam.pos)
      .addScaledVector(_r, state.damped.x * reach)
      .addScaledVector(_u, state.damped.y * reach * 0.7);
    camera.lookAt(cam.look);
    camera.fov = cam.fov + Math.sin(t * 2.3) * 5 * im;
    const w = innerWidth,
      h = innerHeight;
    camera.setViewOffset(w, h, -cam.off[0] * w, -cam.off[1] * h, w, h);
    camera.updateMatrixWorld();
  }
  const { stage, canvas, rnd, renderer, scene, camera, view } = kit;
  const { domeMat, dome, starsFar, starsBright, starsBand, neb, NEB_BASE, TINT, DOME_TINT } = backdrop;
  const {
    R0,
    R1,
    D,
    matInner,
    gateFilm,
    gateLight,
    knockA,
    knockB,
    heart,
    heartGlow,
    heartCore,
    heartMat,
    heartA,
    heartB,
  } = ring;
  const { ship, lane, TR, trPos, trGeo, trail } = traffic;
  const { paintFleet } = fleet;
  const { FG, worlds, far, farMat, farOuter, farHalo, farFilm, FAR_R, FAR_IDLE, farColor, BG, bgTint } = planets;
  const { junction, hermesSpin, gimA, gimB, zeus, apollo, laneNodes, holdRing, paintFlow } = workshop;
  const { stMat, WHITE, paintStreaks, shootMat, paintShoot } = speed;
  const {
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
  } = lens;
  const { raycaster, ndc, touchLast, touch, pick, angleAt, pickHeart, LIGHT_SETS, _n, setHot, inWindow, pickLight } =
    picker;
  let shipU = -1,
    shipWait = 3.4,
    shipCrossed = false;
  let farShow = 1;
  let lastZ = null;
  let touchIdle = 9;
  /**
   * Guest layers: something built with the sky's own kit and painted once a frame, after everything else, for an
   * occasion. A guest is handed the kit and the fleet's dressing, and answers with its painter. A painter answers true
   * when it has changed something painted earlier in the frame, such as the fleet's dressing, and the sky draws once
   * more: a still sky is drawn only when asked, and would otherwise be left a frame behind.
   * @type {((dt: number, live: boolean, t: number) => boolean)[]}
   */
  const guests = [];

  /* ---- one frame ---- */
  let resting = false,
    clockT = 0,
    warpScroll = 0,
    shown = false,
    bootT = 0,
    turn = 0,
    spin = 0;
  function update(dt, live) {
    if (!live && !view.dirty) return;
    view.dirty = false;
    if (live) clockT += dt;
    const t = clockT,
      im = state.improb;
    if (live) {
      bootT += state.wall || dt;
      spin += dt * im;
    } else bootT = 99;
    if (waiting && live && bootT > HIDDEN) {
      waiting = false;
      veil.go(0);
    }
    if (!live && waiting) {
      waiting = false;
      veil.go(0);
    }
    const boot = clamp((bootT - (opts.cloaked ? HIDDEN + REVEAL * 0.55 : 0.5)) / 2.6, 0, 1);
    state.boot = boot;
    paintSpin(dt, live);
    // Without motion the sky holds the frame it has, and that includes where it sits on the screen.
    const rideNow = rideAt();
    if (live) view.ride = rideNow;
    // On a stacked page the sky shows only in a station's window. With no window on the screen there is nothing to
    // draw, so nothing is drawn: the page scrolls on its own until the next window comes into view.
    const unseen =
      view.stacked &&
      shown &&
      state.jump === 0 &&
      state.improbK === 0 &&
      (view.winTop > view.viewH || view.winTop + view.winTall < 0) &&
      !root.classList.contains("clean");
    if (unseen) {
      if (!resting) {
        resting = true;
        for (const el of Object.values(anchorEls)) el.classList.remove("on");
        marks.classList.remove("on");
      }
      return;
    }
    resting = false;
    pace(live);
    const w = innerWidth,
      h = innerHeight,
      sway = live ? 1 : 0;
    // The look ahead: the camera is a pure function of the flight, so it is pointed where the flight will be and the
    // worlds are measured there. With motion off nothing moves, so there is nothing ahead.
    const pv = live && dt > 0 && lastP !== null ? (state.p - lastP) / dt : 0;
    lastP = live ? state.p : null;
    soon.clear();
    if (state.mode === "wide" && state.jump === 0 && Math.abs(pv) > 0.02)
      for (let k = 1; k <= STEPS; k++) {
        aim(clamp(state.p + (pv * AHEAD * k) / STEPS, 0, 6), sway, t, im);
        for (const [id, wd] of Object.entries(worlds))
          if (goneOrOverBridge(wd.grp.position, wd.r * (wd.ring ? 2.35 : 1), w, h)) soon.add(id);
      }
    aim(state.p, sway, t, im);

    /* the deep sky follows the camera; during an improbable moment it makes one full, smooth turn */
    turn = state.improbK > 0 ? smooth(state.improbK) * Math.PI * 2 : 0;
    dome.position.copy(camera.position);
    dome.rotation.set(Math.sin(turn) * 0.4, turn, 0);
    starsFar.rotation.set(Math.sin(turn) * 0.4, turn, 0);
    starsBright.rotation.copy(starsFar.rotation);
    starsBand.rotation.copy(starsFar.rotation);

    const e = Math.max(state.energy, im * 0.8);
    matInner.emissiveIntensity = (1.7 + e * 3.2 + Math.sin(t * 1.3) * 0.15) * (0.25 + 0.75 * clamp(boot * 4, 0, 1));
    gateFilm.uniforms.uTime.value = t;
    gateFilm.uniforms.uEnergy.value = e;
    gateFilm.uniforms.uOpen.value = 0.25 + 0.75 * clamp(boot * 2.5, 0, 1);
    gateLight.intensity = 1.4 + e * 3;
    /* the film of the gate answers the pointer: a ripple follows it across the opening, then settles */
    if (live) {
      ndc.set(state.pointer.x, state.pointer.y);
      if (Math.abs(ndc.x - touchLast.x) + Math.abs(ndc.y - touchLast.y) > 0.0015) {
        touchLast.copy(ndc);
        touchIdle = 0;
      } else touchIdle += dt;
      let want = 0;
      raycaster.setFromCamera(ndc, camera);
      const o = raycaster.ray.origin,
        dr = raycaster.ray.direction;
      if (Math.abs(dr.z) > 1e-4 && touchIdle < 2.4 && state.jump === 0) {
        const sT = -o.z / dr.z,
          hx = (o.x + dr.x * sT) / R0,
          hy = (o.y + dr.y * sT) / R0;
        if (sT > 0 && hx * hx + hy * hy < 1) {
          want = 1 - im;
          touch.x += (hx - touch.x) * 0.3;
          touch.y += (hy - touch.y) * 0.3;
        }
      }
      touch.z += (want - touch.z) * (want > touch.z ? 0.14 : 0.045);
    } else touch.z = 0;
    const k = 1 - state.energy,
      ka = state.knockAngle;
    for (const [s, dir] of /** @type {[import("three").Sprite, number][]} */ ([
      [knockA, 1],
      [knockB, -1],
    ])) {
      const a = ka + dir * k * Math.PI;
      s.position.set(((R0 + R1) / 2) * Math.cos(a), ((R0 + R1) / 2) * Math.sin(a), D / 2 + 0.2);
      s.material.opacity = state.energy > 0.02 ? Math.min(1, state.energy * 1.6) : 0;
      s.scale.setScalar(4 + state.energy * 3);
    }
    if (live) state.energy = Math.max(0, state.energy - dt * 0.85);
    paintFleet(t, boot);

    /* the heart: two beats, a rest, and it fades as the camera flies through it */
    const ph = (t % 1.7) / 1.7,
      beat = live ? Math.exp(-(((ph - 0.08) * 15) ** 2)) + 0.65 * Math.exp(-(((ph - 0.3) * 15) ** 2)) : 0.4;
    const hk = smooth(clamp((camera.position.length() - 2.5) / 7, 0, 1)) * clamp(boot * 30 - 28.5, 0, 1);
    heart.visible = hk > 0.01;
    if (heart.visible) {
      heartGlow.scale.setScalar((4.2 + beat * 2.6) * (1 + im * 2.4));
      heartGlow.material.opacity = (0.42 + beat * 0.45) * hk;
      heartCore.scale.setScalar(0.78 + beat * 0.34 + im);
      heartCore.material.opacity = hk;
      heartMat.opacity = (0.6 + beat * 0.4) * hk;
      heartA.rotation.set(t * 0.9 + spin * 6, t * 0.5, 0);
      heartB.rotation.set(-t * 0.6, t * 0.8 + spin * 4, 1.1);
      heartA.scale.setScalar(1 + beat * 0.07 + im * 0.6);
      heartB.scale.setScalar(1 + beat * 0.05 + im * 0.9);
    }

    starsBright.material.opacity = 0.8 + 0.2 * Math.sin(t * 0.9);
    const hot = state.hoverWorld || state.world;
    for (const [id, wd] of Object.entries(worlds)) {
      wd.hot += ((hot === id ? 1 : 0) - wd.hot) * (live ? 0.12 : 1);
      wd.body.rotation.y = t * 0.05 + wd.r + spin * 2.2;
      wd.grp.scale.setScalar((1 + wd.hot * 0.14) * (1 + im * 0.12 * Math.sin(t * 6 + wd.r * 3)));
      // a world that would sit behind a heading, a panel or the bridge fades out of the way (never during a jump)
      const at = state.jump > 0 ? null : onScreen(wd.grp.position, wd.r, w, h);
      // Its glow and its rings reach past its body, so a world whose body has left the view can still show at the
      // edge of the screen. That is left as it was, except over the bridge. With all of it out of view it waits
      // unseen, so it comes back by fading in and never by appearing over the bridge.
      const edge = at || state.jump > 0 ? null : onScreen(wd.grp.position, wd.r * FRINGE, w, h);
      const hide =
        state.jump > 0
          ? false
          : at
            ? soon.has(id) || behindWords(at[0], at[1], at[2], wd.ring ? 2.35 : 1)
            : edge
              ? soon.has(id) || pastBridge(edge[0], edge[2])
              : true;
      // It leaves faster than it comes back, and faster still the faster the flight.
      wd.show +=
        ((hide ? 0 : 1) - wd.show) * (live ? Math.min(1, dt * (hide ? LEAVE * Math.max(1, Math.abs(pv) / 2) : 6)) : 1);
      const sh = wd.show < 0.004 ? 0 : wd.show;
      wd.grp.visible = wd.halo.visible = sh > 0;
      wd.halo.material.opacity = (0.1 + wd.hot * 0.5) * sh;
      wd.mat.uniforms.uHot.value = wd.hot;
      wd.mat.uniforms.uShow.value = sh;
      wd.air.material.uniforms.uK.value = (1 + wd.hot * 0.9) * sh;
      if (wd.ring) wd.ring.material.uniforms.uShow.value = sh;
    }
    farColor.lerp(hot ? worlds[hot].color : FAR_IDLE, live ? 0.1 : 1);
    farMat.color.copy(farColor);
    farHalo.material.color.copy(farColor);
    farFilm.uniforms.uColor.value.set(farColor.r, farColor.g, farColor.b);
    farFilm.uniforms.uTime.value = t + 40;
    const farAt = state.jump > 0 ? null : onScreen(FG, FAR_R, w, h);
    farShow +=
      ((farAt && behindWords(farAt[0], farAt[1], farAt[2]) ? 0 : 1) - farShow) * (live ? Math.min(1, dt * 6) : 1);
    const fk = state.jump > 0 ? 1 : (1 - smooth(clamp((state.p - 2.45) / 0.3, 0, 1))) * farShow;
    far.visible = fk > 0.01;
    far.userData.show = fk;
    farMat.opacity = fk;
    farFilm.uniforms.uEnergy.value = Math.max(hot ? 0.55 : 0, state.jump);
    farFilm.uniforms.uOpen.value = ((hot ? 1.5 : 0.7) + state.jump * 1.4) * fk;
    farHalo.material.opacity = (hot ? 0.95 : 0.45) * fk;
    farOuter.rotation.z = t * 0.25;
    const i = Math.min(Math.floor(clamp(state.p, 0, 6)), 5),
      f = clamp(state.p, 0, 6) - i;
    const jt = state.jump > 0.6 && hot ? clamp((state.jump - 0.6) * 2.5, 0, 1) : 0;
    const backdrop = /** @type {import("three").Color} */ (scene.background);
    backdrop.copy(BG);
    if (jt) backdrop.lerp(bgTint.copy(worlds[hot].color).multiplyScalar(0.16), jt);
    const A0 = DOME_TINT[i],
      A1 = DOME_TINT[i + 1];
    domeMat.uniforms.uTint.value.set(mix(A0[0], A1[0], f), mix(A0[1], A1[1], f), mix(A0[2], A1[2], f));
    if (jt) {
      const c = worlds[hot].color;
      domeMat.uniforms.uAdd.value.set(c.r * 0.2 * jt, c.g * 0.2 * jt, c.b * 0.2 * jt);
    } else domeMat.uniforms.uAdd.value.set(0, 0, 0);

    hermesSpin.rotation.y = t * 0.5 + spin * 5;
    gimA.rotation.set(t * 0.35, t * 0.22 + spin * 3, 0);
    gimB.rotation.set(1.2 - t * 0.2, 0, t * 0.3 + spin * 2);
    zeus.g.rotation.y = t * 0.12;
    apollo.g.rotation.y = -t * 0.12;
    zeus.side.emissiveIntensity = 1.4 + 0.25 * Math.sin(t * 7.3);
    apollo.side.emissiveIntensity = 1.4 + 0.25 * Math.sin(t * 6.1 + 2);
    holdRing.rotation.x = Math.sin(t) * 0.3;
    holdRing.rotation.y = t * 0.6;
    for (const n of Object.values(laneNodes)) {
      n.m.rotation.y = t * 0.4;
      n.ring.rotation.x = 1.2 + Math.sin(t * 0.7) * 0.3;
    }
    junction.visible = state.p > 2.42 && state.p < 4.95 && state.jump < 0.02;
    if (junction.visible) paintFlow(live ? dt : 0, live);
    for (let n = 0; n < neb.length; n++) neb[n].material.opacity = NEB_BASE[n] * mix(TINT[i][n], TINT[i + 1][n], f);
    if (hot && state.jump > 0) stMat.color.copy(worlds[hot].color).lerp(WHITE, 0.45);
    else stMat.color.set(0xcfe0ff);
    warpScroll += (clamp((Math.abs(state.vel) - 0.9) * 0.3, 0, 0.5) - warpScroll) * 0.1;
    const jw = state.jump > 0 && state.jump < 1 ? Math.sin(state.jump * Math.PI) * 0.6 + state.jump * 0.7 : 0;
    paintStreaks(live ? dt : 0, live ? Math.max(jw, warpScroll, state.warpKick, im * 0.22) : 0);
    if (live) state.warpKick = Math.max(0, state.warpKick - dt * 0.9);
    if (live) paintShoot(dt);
    else shootMat.opacity = 0;
    if (
      live &&
      lastZ !== null &&
      state.jump === 0 &&
      lastZ > 0 !== cam.pos.z > 0 &&
      Math.hypot(cam.pos.x, cam.pos.y) < R0
    ) {
      state.energy = 1;
      state.knockAngle = t;
      onGateCross(cam.pos.z < 0);
    }
    lastZ = cam.pos.z;
    if (live) {
      if (shipU < 0) {
        shipWait -= dt;
        if (
          shipWait < 0 &&
          boot >= 1 &&
          !state.contact &&
          state.jump === 0 &&
          im === 0 &&
          (state.p < 0.55 || state.p > 4.7)
        ) {
          shipU = 0;
          shipCrossed = false;
        }
      } else {
        shipU += dt / 11;
        if (shipU >= 1) {
          shipU = -1;
          shipWait = 24 + rnd() * 20;
        }
      }
    }
    ship.visible = trail.visible = shipU >= 0;
    if (ship.visible) {
      lane.getPoint(shipU, ship.position);
      lane.getPoint(Math.min(1, shipU + 0.01), _l);
      ship.lookAt(_l);
      ship.rotateZ(Math.sin(shipU * 9) * 0.3);
      for (let n = 0; n < TR; n++) {
        lane.getPoint(Math.max(0, shipU - 0.012 - n * 0.0035), _p);
        trPos.set([_p.x, _p.y, _p.z], n * 3);
      }
      trGeo.attributes.position.needsUpdate = true;
      if (!shipCrossed && ship.position.z > 0) {
        shipCrossed = true;
        state.energy = Math.max(state.energy, 0.6);
        state.knockAngle = t;
        onTraffic();
      }
    }
    paintAnchors(live ? dt : 0);
    for (const paintGuest of guests) if (paintGuest(live ? dt : 0, live, t)) view.dirty = true;
    veil.before(state.wall || dt, live, t);
    renderer.render(scene, camera);
    veil.after();
    if (!shown) {
      shown = true;
      stage.classList.add("is-live");
    }
  }
  canvas.addEventListener("webglcontextlost", (ev) => {
    ev.preventDefault();
    stage.classList.add("is-static");
    stage.classList.remove("is-live");
    onLost();
  });
  layout();
  /*
   * Every program is prepared before the sky is first drawn. Drawing with one that is not ready makes the browser stop
   * and wait for it, and on a first visit, with nothing kept from last time, that held the whole page still for many
   * seconds on Windows. Prepared this way the page answers throughout, and the sky arrives when it is ready.
   */
  const inParallel = !!renderer.compileAsync && renderer.extensions.has("KHR_parallel_shader_compile");
  /** Prepare what stands in these scenes now, and give up waiting after `limit` seconds. */
  const prepare = (scenes, limit = 20) =>
    inParallel
      ? Promise.race([
          Promise.all(scenes.map((s) => renderer.compileAsync(s, camera))).catch(() => {}),
          new Promise((done) => setTimeout(done, limit * 1000)),
        ])
      : Promise.resolve();
  await prepare([scene, veil.scene]);
  return {
    update,
    layout,
    survey,
    /* For the tests: every world and the far gate, where it is on screen and how much of it shows. */
    cover: () =>
      [
        ...Object.entries(worlds).map(([id, wd]) => [id, wd.grp.position, wd.r, wd.show]),
        ["fargate", FG, FAR_R, farShow],
      ].map(([id, pos, r, show]) => {
        const at = onScreen(pos, r, innerWidth, innerHeight);
        return {
          id,
          show: +show.toFixed(3),
          x: at ? Math.round(at[0]) : null,
          y: at ? Math.round(at[1]) : null,
          r: at ? Math.round(at[2]) : null,
        };
      }),
    pick,
    pickHeart,
    pickLight,
    angleAt,
    clearLight: () => setHot(null),
    /** Flare one light by its slot, for the keys: what the pointer would have found, and whether it is in view. */
    light(set, i) {
      const entry = LIGHT_SETS.find(([name]) => name === set);
      if (!entry) return setHot(null);
      const [, list, darkSet] = entry,
        n = ((i % list.count) + list.count) % list.count,
        at = list.at[n];
      _v.copy(at).project(camera);
      const x = (_v.x * 0.5 + 0.5) * innerWidth,
        y = (-_v.y * 0.5 + 0.5) * innerHeight,
        facing = _n.set(at.x, at.y, 0).dot(_l.subVectors(camera.position, at)) > 0,
        still = Math.abs(spinOff()) < 0.03,
        seen = facing && still && _v.z < 1 && x > 0 && x < innerWidth && y > 60 && y < innerHeight && inWindow(y);
      return setHot({ set, i: n, of: list.count, lit: !darkSet.has(n), x, y, seen });
    },
    /** The dark lights of a set, as slots: the record decides how many, never which guest. */
    darkLights: (set) => [...(LIGHT_SETS.find(([name]) => name === set)?.[2] || [])].sort((a, b) => a - b),
    spinHold(on) {
      view.spinHeld = on;
      if (on) view.spinVel = 0;
    },
    spinBy(angle, dt) {
      view.spinAngle += angle;
      if (dt > 0) view.spinVel = clamp(view.spinVel * 0.55 + (angle / dt) * 0.45, -16, 16);
      view.dirty = true;
    },
    spinning: () => Math.abs(spinOff()) > 0.03 || Math.abs(view.spinVel) > 0.05,
    dirty() {
      view.dirty = true;
    },
    /** Hide the gate, or show it. */
    cloak(on) {
      waiting = false;
      veil.go(on ? 1 : 0);
      view.dirty = true;
    },
    cloaked: () => veil.k,
    /**
     * Take in a guest layer (see guests, above).
     * @param {(theKit: import("./sky-kit.js").Kit, bays: ReturnType<typeof buildFleet>["dress"]) => (dt: number, live: boolean, t: number) => boolean} build
     */
    async dress(build) {
      const paintGuest = build(kit, fleet.dress);
      // A guest comes in hidden, and is painted from the moment its own programs are ready.
      await prepare([scene]);
      guests.push(paintGuest);
      view.dirty = true;
    },
    info: () => renderer.info.render.calls,
    /** How sharp the sky is being drawn, and whether it is resting with no window of sky on the screen. */
    sharpness: () => renderer.getPixelRatio(),
    resting: () => resting,
    at: (x, y, z) => {
      _v.set(x, y, z).project(camera);
      return [Math.round((_v.x * 0.5 + 0.5) * innerWidth), Math.round((-_v.y * 0.5 + 0.5) * innerHeight)];
    },
  };
}
