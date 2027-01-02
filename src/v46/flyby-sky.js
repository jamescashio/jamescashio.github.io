// Passing traffic, the sky's part: a visitor drops out of warp beside the gate, crosses the open sky, and jumps away.
// A guest of the sky (sky.js, dress), so it uses the sky's own camera and light. One ship is in the sky at a time.
import { clamp, smooth, state } from "./util.js";
import { VISITORS, buildVisitor } from "./flyby-ships.js";

/** Seconds: the space folds, the ship slows down, it crosses, it winds up, and it is gone. */
const FOLD = 0.55,
  ARRIVE = 1.15,
  CROSS = 11.5,
  WIND = 0.7,
  LEAVE = 0.5,
  FADE = 1.1;
const T_IN = FOLD + ARRIVE,
  T_WIND = T_IN + CROSS,
  T_GO = T_WIND + WIND,
  T_OVER = T_GO + LEAVE + FADE;
/** The first one comes once the gate has settled, and then one a minute or so. */
const FIRST = 7,
  QUIET = [34, 58];
/**
 * The ways across, as [across, up, depth]: across and up are shares of the open sky, depth is in lengths from the
 * camera to the gate. Under one is in front of the gate, over one is behind it. "ring" goes through the middle.
 * @type {(number[] | "ring")[][]}
 */
const LANES = [
  [
    [0.1, 0.9, 1.8],
    [0.32, 0.7, 1.15],
    [0.58, 0.36, 0.76],
    [0.86, 0.34, 0.86],
  ],
  [
    [0.94, 0.9, 1.8],
    [0.72, 0.78, 1.2],
    [0.42, 0.44, 0.78],
    [0.16, 0.2, 0.86],
  ],
  [[0.46, 0.6, 2], "ring", [0.62, 0.36, 0.78], [0.84, 0.56, 0.84]],
  [
    [0.14, 0.18, 0.86],
    [0.42, 0.3, 0.78],
    [0.74, 0.64, 1.1],
    [0.9, 0.92, 1.6],
  ],
];

/**
 * @param {{ onFold: () => void, onArrive: (id: string, n: number) => void, onLeave: (id: string) => void, mark: (x: number, y: number, r: number, on: boolean) => void, next: () => string, peek: () => string }} page
 */
export function flybys(page) {
  let open = false,
    asked = false,
    wait = FIRST,
    lane = 0;
  /** @type {null | { id: string, age: number, at: number, said: boolean, gone: boolean }} */
  let now = null;

  /** @param {import("./sky-kit.js").Kit} kit */
  function build(kit) {
    const { THREE, V3, rnd, scene, camera, renderer, small, view } = kit;

    /* ---- the ship: a carrier that points down the lane and can be stretched, and the hull inside it ---- */
    const hullMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.12,
        roughness: 0.46,
        emissive: 0x9fc4ff,
        emissiveIntensity: 0,
        side: THREE.DoubleSide,
      }),
      lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
    const carrier = new THREE.Group(),
      hull = new THREE.Group(),
      empty = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "color"])
      empty.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    const body = new THREE.Mesh(empty, hullMat),
      lamps = new THREE.Mesh(empty, lampMat);
    hull.add(body, lamps);
    carrier.add(hull);
    carrier.visible = false;
    scene.add(carrier);
    /** Each ship is built the first time it is due, and kept. */
    const made = new Map();
    const ready = (id) => {
      if (!made.has(id)) made.set(id, buildVisitor(THREE, id));
      return made.get(id);
    };

    /** Draw up the one after this in a quiet moment, so its arrival costs the frame nothing. */
    const drawAhead = () => {
      const id = page.peek();
      if (id) (window.requestIdleCallback || setTimeout)(() => ready(id));
    };

    /* ---- light: soft round glow, and a long thin one for the flare ---- */
    const paint = (w, h, draw) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const round = paint(128, 128, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.12, "rgba(226,238,255,.8)");
      r.addColorStop(0.4, "rgba(120,170,255,.2)");
      r.addColorStop(1, "rgba(60,120,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
    });
    const beamTex = paint(256, 32, (g, w, h) => {
      const a = g.createLinearGradient(0, 0, w, 0);
      a.addColorStop(0, "rgba(90,150,255,0)");
      a.addColorStop(0.75, "rgba(150,195,255,.6)");
      a.addColorStop(1, "rgba(255,255,255,1)");
      g.fillStyle = a;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "destination-in";
      const b = g.createLinearGradient(0, 0, 0, h);
      b.addColorStop(0, "rgba(0,0,0,0)");
      b.addColorStop(0.5, "rgba(0,0,0,1)");
      b.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = b;
      g.fillRect(0, 0, w, h);
    });
    const light = (map) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      );
      s.visible = false;
      s.renderOrder = 6;
      scene.add(s);
      return s;
    };
    const flash = light(round),
      flare = light(round);

    /* ---- the beam: what is left of a ship that is going faster than its own light. Two crossed planes along +z ---- */
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const beam = new THREE.Group();
    for (const roll of [0, Math.PI / 2]) {
      // The bright end of the plane is its front, at the ship.
      const g = new THREE.PlaneGeometry(1, 1)
        .translate(-0.5, 0, 0)
        .rotateY(-Math.PI / 2)
        .rotateZ(roll);
      const m = new THREE.Mesh(g, beamMat);
      m.frustumCulled = false;
      m.renderOrder = 5;
      beam.add(m);
    }
    beam.visible = false;
    scene.add(beam);

    /* ---- streaks: the near stars, dragged along with it for a moment ---- */
    const NS = small ? 40 : 90,
      stPos = new Float32Array(NS * 6),
      stCol = new Float32Array(NS * 6),
      seeds = Array.from({ length: NS }, () => {
        const a = rnd() * Math.PI * 2,
          r = 0.25 + rnd() ** 1.6 * 2.6;
        return [Math.cos(a) * r, Math.sin(a) * r, rnd(), 0.4 + rnd() * 0.6];
      });
    seeds.forEach((s, i) => stCol.set([0, 0, 0, 0.55 * s[3], 0.75 * s[3], s[3]], i * 6));
    const stGeo = new THREE.BufferGeometry();
    stGeo.setAttribute("position", new THREE.BufferAttribute(stPos, 3));
    stGeo.setAttribute("color", new THREE.BufferAttribute(stCol, 3));
    const stMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const streaks = new THREE.LineSegments(stGeo, stMat);
    streaks.frustumCulled = false;
    streaks.visible = false;
    scene.add(streaks);

    /* ---- the fold: a disc of sky that is redrawn bent, with a bright ring running out of it ---- */
    const behind = new THREE.FramebufferTexture(4, 4);
    behind.minFilter = behind.magFilter = THREE.LinearFilter;
    const size = new THREE.Vector2();
    const foldMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uBehind: { value: behind },
        uRes: { value: new THREE.Vector2(1, 1) },
        uK: { value: 0 },
        uPull: { value: 0 },
      },
      vertexShader:
        "varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D uBehind;uniform vec2 uRes;uniform float uK;uniform float uPull;varying vec2 vP;
void main(){
  float r=length(vP);if(r>1.)discard;
  vec2 uv=gl_FragCoord.xy/uRes,dir=vP/max(r,.001);dir.y*=uRes.x/uRes.y;
  float edge=1.-smoothstep(.72,1.,r);
  float d=r-uK*1.05,ring=exp(-d*d*90.)*(1.-uK);
  float bend=(uPull*(1.-r)*(1.-r)*.13+ring*.05)*edge;
  vec2 o=dir*bend;
  vec3 c=vec3(texture2D(uBehind,uv+o*1.25).r,texture2D(uBehind,uv+o).g,texture2D(uBehind,uv+o*.78).b);
  c+=vec3(.32,.56,1.)*ring*.42+vec3(.5,.72,1.)*uPull*exp(-r*r*16.)*.35;
  gl_FragColor=vec4(c,edge);
}`,
    });
    const fold = new THREE.Mesh(new THREE.CircleGeometry(1, 72), foldMat);
    fold.visible = false;
    fold.frustumCulled = false;
    fold.renderOrder = 4;
    fold.onBeforeRender = () => {
      renderer.getDrawingBufferSize(size);
      if (behind.image.width !== size.x || behind.image.height !== size.y) {
        behind.image.width = size.x;
        behind.image.height = size.y;
        behind.dispose();
        behind.needsUpdate = true;
      }
      foldMat.uniforms.uRes.value.copy(size);
      renderer.copyFramebufferToTexture(behind);
    };
    scene.add(fold);

    /* ---- where things are ---- */
    const P = Array.from({ length: 4 }, () => new V3()),
      path = new THREE.CatmullRomCurve3(P, false, "centripetal"),
      at = new V3(),
      ahead = new V3(),
      dir = new V3(0, 0, 1),
      entry = new V3(),
      entryDir = new V3(),
      exit = new V3(),
      exitDir = new V3(),
      R = new V3(),
      U = new V3(),
      _v = new V3(),
      _q = new THREE.Quaternion(),
      _e = new THREE.Euler();
    /** The open sky on this screen, in pixels: left, top, right, bottom. */
    function zone() {
      const w = innerWidth,
        h = innerHeight;
      // On a stacked page the tag takes the top of the window of sky, and the ships keep to the rest of it.
      if (view.stacked)
        return [w * 0.14, view.winTop + view.winTall * 0.62, w * 0.86, view.winTop + view.winTall * 0.94];
      return state.mode === "wide" ? [w * 0.38, h * 0.16, w * 0.84, h * 0.8] : [w * 0.55, h * 0.17, w * 0.97, h * 0.82];
    }
    const place = ([across, up, depth], into) => {
      const [l, t, r, b] = zone();
      return into
        .set(((l + (r - l) * across) / innerWidth) * 2 - 1, 1 - ((b - (b - t) * up) / innerHeight) * 2, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize()
        .multiplyScalar(camera.position.length() * depth)
        .add(camera.position);
    };
    let unit = 1,
      length = 1,
      ring = false,
      crossed = false,
      bank = 0,
      spin = 0;
    /** @type {typeof VISITORS[number]} */
    let who = VISITORS[0];
    function begin(id) {
      who = VISITORS.find((v) => v.id === id) || VISITORS[0];
      const g = ready(who.id);
      body.geometry = g.solid;
      lamps.geometry = g.lit;
      // Something nose first may go through the middle of the gate. Something that tumbles keeps to the open sky.
      const ways = who.drift ? [0, 1, 3] : [2, 0, 1, 3],
        way = LANES[ways[lane++ % ways.length]];
      ring = way.includes("ring");
      crossed = false;
      way.forEach((p, i) =>
        p === "ring" ? P[i].set(0, 0, -1) : place(/** @type {[number, number, number]} */ (p), P[i]),
      );
      path.updateArcLengths();
      // The height of the view where the gate stands, or its width on a tall phone, whichever is less.
      const tall = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.length();
      unit = tall * Math.min(1, (innerWidth / innerHeight) * 0.78);
      length = unit * who.size * (ring ? 0.82 : 1) * (view.stacked ? 1.5 : 1);
      path.getPointAt(0, entry);
      path.getTangentAt(0, entryDir);
      path.getPointAt(1, exit);
      path.getTangentAt(1, exitDir);
      hull.rotation.set(0, 0, 0);
      spin = 0;
      bank = 0;
      state.contact = true;
      now = { id: who.id, age: 0, at: VISITORS.indexOf(who) + 1, said: false, gone: false };
      page.onFold();
    }
    /** Light at a place: `k` is how bright, `wide` how far it reaches in ship lengths. */
    function burst(where, k, wide) {
      flash.visible = flare.visible = k > 0.005;
      if (!flash.visible) return;
      flash.position.copy(where);
      flare.position.copy(where);
      flash.scale.setScalar(unit * wide);
      flare.scale.set(unit * wide * 3.4, unit * wide * 0.07, 1);
      flash.material.opacity = Math.min(1, k);
      flare.material.opacity = Math.min(1, k * 0.85);
    }
    /** The bent sky at a place: how far its ring has run, and how hard it pulls. */
    function bend(where, k, pull) {
      fold.visible = k < 1 || pull > 0.01;
      if (!fold.visible) return;
      fold.position.copy(where);
      fold.quaternion.copy(camera.quaternion);
      fold.scale.setScalar(unit * 0.44);
      foldMat.uniforms.uK.value = k;
      foldMat.uniforms.uPull.value = pull;
    }
    /** The stars dragged along a line: `k` is how hard, `run` how far along they are. */
    function drag(where, along, k, run) {
      streaks.visible = k > 0.01;
      if (!streaks.visible) return;
      R.set(0, 1, 0).cross(along).normalize();
      U.crossVectors(along, R).normalize();
      stMat.opacity = Math.min(1, k);
      for (let i = 0; i < NS; i++) {
        const s = seeds[i],
          z = (((s[2] + run) % 1) * 2.4 - 1.5) * unit,
          len = k * unit * (0.3 + s[3] * 0.9);
        _v.copy(where)
          .addScaledVector(R, s[0] * unit * 0.28)
          .addScaledVector(U, s[1] * unit * 0.28);
        const x = _v.x + along.x * z,
          y = _v.y + along.y * z,
          w = _v.z + along.z * z;
        stPos.set([x - along.x * len, y - along.y * len, w - along.z * len, x, y, w], i * 6);
      }
      stGeo.attributes.position.needsUpdate = true;
    }
    function away() {
      carrier.visible = beam.visible = streaks.visible = fold.visible = flash.visible = flare.visible = false;
      page.mark(0, 0, 0, false);
      state.contact = false;
      now = null;
      asked = false;
      wait = QUIET[0] + rnd() * (QUIET[1] - QUIET[0]);
      drawAhead();
    }

    drawAhead();

    /* ---- one frame ---- */
    return (dt, live) => {
      const home = (state.p < 0.45 || state.p > 5.65) && state.jump === 0;
      // With motion paused or reduced nothing passes: a ship stopped in the middle of a jump is only a smear.
      if (!open || !live || state.jump > 0) {
        if (now) away();
        return false;
      }
      if (!now) {
        if (home) wait -= dt;
        // A hail does not wait for the quiet to run out, only for the gate to have arrived.
        if (home && state.boot >= 1 && state.cloak < 0.02 && !state.improb && (asked || wait <= 0)) begin(page.next());
        return false;
      }
      now.age += Math.min(state.wall || dt, 0.1);
      const a = now.age;
      if (a > T_OVER || (!home && a < T_WIND - 0.1 && state.p > 0.7 && state.p < 5.4)) {
        if (!now.gone) page.onLeave(now.id);
        away();
        return false;
      }
      /* arriving: the sky folds first, then the ship is simply there, slowing down */
      const inK = clamp((a - FOLD) / ARRIVE, 0, 1),
        slow = 1 - (1 - inK) ** 4,
        u = clamp((a - T_IN) / CROSS, 0, 1),
        outK = clamp((a - T_GO) / LEAVE, 0, 1),
        wind = clamp((a - T_WIND) / WIND, 0, 1);
      if (!now.said && a >= FOLD) {
        now.said = true;
        page.onArrive(now.id, now.at);
        if (!who.drift) state.energy = Math.max(state.energy, 0.35);
      }
      if (!now.gone && a >= T_GO) {
        now.gone = true;
        page.onLeave(now.id);
      }
      // Past a third of the way out there is no ship left to see, only the light it was.
      carrier.visible = a > FOLD && outK < 0.34;
      let stretch, white;
      if (a < T_IN) {
        at.copy(entry).addScaledVector(entryDir, -(1 - slow) * unit * 5);
        dir.copy(entryDir);
        stretch = 1 + (1 - slow) * 13;
        white = (1 - slow) * 1.5;
      } else if (outK <= 0) {
        // It is quick while it is far off and small, and takes its time where it can be seen.
        const k = 1 - (1 - u) ** 1.55 * (1 - 0.12 * smooth(u));
        path.getPointAt(k, at);
        path.getTangentAt(k, dir);
        path.getTangentAt(Math.min(1, k + 0.05), ahead);
        white = wind * wind * 0.5;
        stretch = 1 - Math.sin(wind * Math.PI) * 0.12;
      } else {
        const k = outK ** 3;
        at.copy(exit).addScaledVector(exitDir, k * unit * 16);
        dir.copy(exitDir);
        stretch = 1 + outK * 14;
        white = 0.5 + outK * 1.6;
      }
      if (ring && !crossed && at.z > -1) {
        crossed = true;
        state.energy = Math.max(state.energy, 0.8);
        state.knockAngle = now.age;
      }
      if (carrier.visible) {
        carrier.position.copy(at);
        carrier.up.copy(camera.up);
        carrier.lookAt(_v.copy(at).add(dir));
        // It leans into the turn, the way anything with wings would like to believe it must.
        const lean = who.drift ? 0 : clamp(_v.crossVectors(dir, ahead).y * -7, -0.75, 0.75);
        bank += (lean - bank) * (1 - Math.exp(-2.2 * dt));
        carrier.rotateZ(bank);
        carrier.scale.set(length, length, length * stretch);
        if (who.drift) {
          // It sits the way the visitor would want to see it, whichever way it is travelling, and turns on its own axis.
          spin += dt * who.drift;
          const [tip, face, roll] = who.pose;
          hull.quaternion
            .copy(carrier.quaternion)
            .invert()
            .multiply(camera.quaternion)
            .multiply(_q.setFromEuler(_e.set(tip, 0, roll)))
            .multiply(_q.setFromEuler(_e.set(0, face + spin, 0)));
        } else hull.rotation.z = Math.sin(a * 0.7) * 0.07;
        hullMat.emissiveIntensity = white;
      }
      /* the light, the fold, the beam and the stars */
      const pop = a - FOLD,
        gone = a - T_GO;
      if (gone >= 0) {
        burst(exit, Math.exp(-gone * 4.4) * 1.05, 0.52 + gone * 0.6);
        bend(exit, clamp(gone / 0.95, 0, 1), Math.exp(-gone * 7) * 0.9);
        drag(exit, exitDir, Math.exp(-gone * 4.2) * 0.9, gone * 1.4);
      } else if (wind > 0) {
        burst(at, wind ** 2 * 0.5, 0.16 + wind * 0.1);
        bend(at, 1, wind * 0.8);
        drag(at, dir, wind * 0.16, a * 0.4);
      } else if (pop < 0) {
        const k = clamp(a / FOLD, 0, 1);
        burst(entry, k ** 3 * 0.85, 0.08 + k * 0.18);
        bend(entry, 1, smooth(k));
        drag(entry, entryDir, k * k * 0.5, a * 1.2);
      } else {
        burst(entry, Math.exp(-pop * 4.2) * 1.1, 0.55 + pop * 0.6);
        bend(entry, clamp(pop / 1.05, 0, 1), Math.exp(-pop * 6));
        drag(entry, entryDir, Math.exp(-pop * 3.6) * 0.9, a * 1.2);
      }
      const tail = gone >= 0 ? Math.exp(-gone * 3) : pop >= 0 ? (1 - slow) ** 0.8 : 0;
      beam.visible = tail > 0.01;
      if (beam.visible) {
        const long =
          gone >= 0 ? Math.min(at.distanceTo(exit), unit * 16) + unit * 0.1 : unit * 5 * (1 - slow) + unit * 0.3;
        beam.position.copy(at);
        beam.lookAt(_v.copy(at).add(dir));
        beam.scale.set(unit * 0.05 * (0.4 + tail), unit * 0.05 * (0.4 + tail), long);
        beamMat.opacity = Math.min(1, tail * 1.1);
      }
      /* the mark around it, for the page to draw */
      _v.copy(at).project(camera);
      const r =
        (length * 0.56 * innerHeight) / (2 * Math.tan((camera.fov * Math.PI) / 360)) / at.distanceTo(camera.position);
      page.mark(
        (_v.x * 0.5 + 0.5) * innerWidth,
        (-_v.y * 0.5 + 0.5) * innerHeight,
        r,
        inK > 0.75 && gone < 0 && _v.z < 1,
      );
      return false;
    };
  }
  return {
    build,
    /** Let them come, or send them round. */
    open(on) {
      open = on;
      wait = Math.min(wait, FIRST);
    },
    /** Ask for the next one now. False when one is already here. */
    hail() {
      if (now) return false;
      asked = true;
      return true;
    },
    /** Who is in the sky, if anybody. */
    here: () => (now && !now.gone ? now.id : null),
  };
}
