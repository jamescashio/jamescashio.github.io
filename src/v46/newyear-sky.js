// The fireworks themselves: a guest of the sky (sky.js, dress). Every spark is thrown once by the page and flown by the
// graphics card, so a shell costs one small write and a show costs two draws. They burst behind the gate, and the hull
// stands in front of them. The last shell of a show opens into 2027 around the heart of gold.
import { clamp, state } from "./util.js";

const WHITE = [1, 0.97, 0.9],
  GOLD = [1, 0.74, 0.34],
  RED = [1, 0.27, 0.3],
  BLUE = [0.3, 0.56, 1],
  ICE = [0.7, 0.87, 1],
  GREEN = [0.36, 1, 0.66],
  VIOLET = [0.74, 0.5, 1];
/** Seconds a rocket climbs before it opens, and how long the year stays written. */
const CLIMB = 0.8,
  HOLD = 5.6;
/** A show, as [seconds from its start, kind, across, up]: across and up are shares of the open sky. */
/** @type {any[][]} */
const SHOW = [
  [0, "peony", 0.14, 0.86, BLUE],
  [0.7, "peony", 0.9, 0.74, RED],
  [1.5, "mark", 0.5, 0.8],
  [2.5, "year"],
  [3.9, "willow", 0.06, 0.62, GOLD],
  [4.7, "ring", 0.96, 0.9, ICE],
  [5.5, "peony", 0.3, 0.98, GREEN],
  [6.3, "willow", 0.84, 0.58, GOLD],
  [7.1, "peony", 0.1, 0.9, VIOLET],
  [7.7, "peony", 0.95, 0.82, BLUE],
  [8.4, "mark", 0.5, 0.8],
];
/** The single shells of a quiet sky, in turn. @type {[string, number[]][]} */
const AFTER = [
  ["peony", BLUE],
  ["willow", GOLD],
  ["ring", ICE],
  ["peony", RED],
  ["peony", GREEN],
  ["peony", VIOLET],
];

/**
 * @param {{ onYear: () => void, onLaunch: () => void, onBurst: (kind: string) => void, writing: (on: boolean) => void }} page
 */
export function fireworks(page) {
  /** What is asked for and not yet thrown, by the layer's own clock. @type {{ at: number, run: () => void }[]} */
  let queue = [];
  let clock = 0,
    lit = false,
    nextQuiet = Infinity,
    turn = 0,
    yearAt = -99,
    written = false;
  /** @type {null | { shell: (kind: string, x: number, y: number, color?: number[], climb?: boolean) => void, year: () => void, zone: () => number[] }} */
  let kit3 = null;
  const later = (s, run) => queue.push({ at: clock + s, run });

  /** @param {import("./sky-kit.js").Kit} kit */
  function build(kit) {
    const { THREE, V3, rnd, scene, camera, renderer, small, view } = kit;
    const SLOTS = small ? 12 : 22,
      SPARKS = small ? 76 : 150,
      TAIL = small ? 7 : 9,
      EACH = SPARKS * TAIL,
      N = SLOTS * EACH;
    const from = new Float32Array(N * 3),
      vel = new Float32Array(N * 3),
      info = new Float32Array(N * 4),
      phys = new Float32Array(N * 3),
      col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) info[i * 4] = -99;
    const geo = new THREE.BufferGeometry();
    /** @type {[string, Float32Array, number][]} */
    const parts = [
      ["position", from, 3],
      ["aVel", vel, 3],
      ["aInfo", info, 4],
      ["aPhys", phys, 3],
      ["aCol", col, 3],
    ];
    const attrs = parts.map(([name, data, size]) => {
      const a = new THREE.BufferAttribute(data, size).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    });
    const spark = `varying vec3 vC;varying float vA;varying float vHot;
void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
float a=exp(-d*d*4.5);gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.34,.0,d)*.55*vHot)*a*vA,1.);}`;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uT: { value: 0 }, uPx: { value: 1 }, uMin: { value: 1 }, uK: { value: 1 } },
      // aInfo: born, lives, how far behind this grain trails, size. aPhys: gravity, drag, glitter.
      vertexShader: `attribute vec3 aVel;attribute vec4 aInfo;attribute vec3 aPhys;attribute vec3 aCol;
uniform float uT;uniform float uPx;uniform float uMin;uniform float uK;varying vec3 vC;varying float vA;varying float vHot;
void main(){
  vHot=1.;float a=uT-aInfo.x-aInfo.z,l=aInfo.y;
  if(a<0.||a>l){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vC=vec3(0.);vA=0.;return;}
  float k=aPhys.y,q=(1.-exp(-k*a))/k,u=a/l;
  vec3 p=position+aVel*q;p.y-=aPhys.x*(a-q)/k;
  vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  float tail=max(0.,1.-aInfo.z*4.1),fade=pow(1.-u,1.15);
  float h=fract(sin(dot(aVel.xy,vec2(12.9898,78.233)))*43758.5453);
  float glit=mix(1.,step(.42,fract(h*7.+uT*(7.+h*5.))),aPhys.z*smoothstep(.3,.6,u));
  vC=mix(mix(vec3(1.),aCol,smoothstep(0.,.16,u)),aCol*vec3(.95,.5,.34),smoothstep(.55,1.,u)*.6);
  float px=aInfo.w*uPx/-mv.z*(.55+.45*fade)*mix(.6,1.,tail);
  vA=min(1.,fade*1.5)*(.12+.88*tail*tail)*glit*uK*clamp(px/uMin,.25,1.);
  /* Glitter below zero marks a glow: one wide soft light, never white and never bright enough to flash the screen. */
  if(aPhys.z<0.){vHot=0.;vC=aCol;px=aInfo.w*uPx/-mv.z;vA=(1.-u)*(1.-u)*smoothstep(0.,.08,u)*-aPhys.z*uK;}
  gl_PointSize=max(px,uMin);
}`,
      fragmentShader: spark,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 4;
    points.visible = false;
    scene.add(points);

    /* ---- the year, written in sparks around the heart ---- */
    const yearGeo = new THREE.BufferGeometry(),
      yearMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uA: { value: 0 },
          uPx: mat.uniforms.uPx,
          uMin: mat.uniforms.uMin,
          uK: mat.uniforms.uK,
          uR: { value: new V3() },
          uU: { value: new V3() },
          uHold: { value: HOLD },
          // On a phone the numbers are small, so each spark is larger for its place and they are written brighter.
          uBig: { value: small ? 1.9 : 1 },
        },
        vertexShader: `attribute vec2 aSeed;uniform float uA;uniform float uPx;uniform float uMin;uniform float uK;uniform float uHold;uniform float uBig;uniform vec3 uR;uniform vec3 uU;varying vec3 vC;varying float vA;varying float vHot;
void main(){
  vHot=1.;
  float a=max(0.,uA-aSeed.x*.14),e=1.-exp2(-7.*a),f=max(0.,uA-uHold-aSeed.y*.8);
  vec2 s=position.xy*e*(1.+.16*sin(3.1416*min(1.,a*1.6))*(1.-e));
  s+=vec2(sin(uA*2.3+aSeed.x*40.),cos(uA*1.9+aSeed.y*40.))*.035*e;
  s.x+=(aSeed.x-.5)*1.7*f;s.y+=(.5*aSeed.y)*f-1.5*f*f;
  vec4 mv=viewMatrix*vec4(uR*s.x+uU*s.y,1.);gl_Position=projectionMatrix*mv;
  float tw=.5+.5*sin(uA*(4.+aSeed.x*7.)+aSeed.y*40.);tw=mix(.34,.6,step(1.1,uBig))+.66*tw*tw;
  vC=mix(vec3(1.,.72,.3),vec3(1.,.95,.84),step(.66,aSeed.y));vC=mix(vec3(1.),vC,smoothstep(.1,.8,a));
  float px=(.15+.13*aSeed.y*aSeed.x)*uBig*uPx/-mv.z;
  vA=tw*uK*smoothstep(0.,.08,a)*(1.-smoothstep(.15,1.35,f))*clamp(px/uMin,.5,1.);
  gl_PointSize=max(px*(1.+.5*(1.-e)),uMin*1.15);
}`,
        fragmentShader: spark,
      });
    const year = new THREE.Points(yearGeo, yearMat);
    year.frustumCulled = false;
    year.renderOrder = 7;
    year.visible = false;
    scene.add(year);
    /** Where the strokes of the two numbers are, read off the page's own display face. */
    async function spell() {
      const W = 620,
        H = 190,
        c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: true }));
      const face = `800 190px ${getComputedStyle(document.documentElement).getPropertyValue("--display") || "sans-serif"}`;
      try {
        await document.fonts.load(face, "2027");
      } catch {
        /* the fallback face spells it as well */
      }
      x.font = face;
      x.textBaseline = "middle";
      x.fillStyle = "#fff";
      // The heart keeps its place between the two halves of the year.
      x.textAlign = "right";
      x.fillText("20", W / 2 - 62, H / 2 + 8);
      x.textAlign = "left";
      x.fillText("27", W / 2 + 62, H / 2 + 8);
      const d = x.getImageData(0, 0, W, H).data,
        on = [],
        step = small ? 6.4 : 4.6;
      for (let py = 0; py < H; py += step)
        for (let px = 0; px < W; px += step) {
          const jx = px + (rnd() - 0.5) * step * 0.7,
            jy = py + (rnd() - 0.5) * step * 0.7;
          if (d[(Math.round(clamp(jy, 0, H - 1)) * W + Math.round(clamp(jx, 0, W - 1))) * 4 + 3] > 130)
            on.push([jx, jy]);
        }
      const scale = 11.4 / W,
        at = new Float32Array(on.length * 3),
        seed = new Float32Array(on.length * 2);
      on.forEach(([px, py], i) => {
        at.set([(px - W / 2) * scale, (H / 2 - py) * scale, 0], i * 3);
        seed.set([rnd(), rnd()], i * 2);
      });
      yearGeo.setAttribute("position", new THREE.BufferAttribute(at, 3));
      yearGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 2));
      written = true;
    }
    spell();

    /* ---- throwing a shell ---- */
    let slot = 0;
    const _a = new V3(),
      _b = new V3(),
      _v = new V3(),
      _c = new V3(),
      R = new V3(),
      U = new V3();
    /** Write one slot: `each` fills in spark `i` and returns its start, its speed, when it is born, and what it is. */
    function fill(each) {
      const base = slot * EACH;
      slot = (slot + 1) % SLOTS;
      for (let i = 0; i < SPARKS; i++) {
        const s = each(i);
        for (let k = 0; k < TAIL; k++) {
          const n = base + i * TAIL + k;
          from.set([s.at.x, s.at.y, s.at.z], n * 3);
          vel.set([s.v.x, s.v.y, s.v.z], n * 3);
          info.set([s.born, s.life, k * (s.lag ?? 0.024), s.size], n * 4);
          phys.set([s.g, s.drag, s.glit || 0], n * 3);
          col.set(s.color, n * 3);
        }
      }
      attrs.forEach((a) => {
        a.addUpdateRange(base * a.itemSize, EACH * a.itemSize);
        a.needsUpdate = true;
      });
    }
    /** A point on the screen, pushed out to `far` from the camera. */
    const place = (x, y, far, into) =>
      into
        .set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize()
        .multiplyScalar(far)
        .add(camera.position);
    /** The open sky on this screen, in pixels: left, top, right, bottom. */
    function zone() {
      const w = innerWidth,
        h = innerHeight;
      if (view.stacked) return [w * 0.12, Math.max(90, view.winTop + 20), w * 0.88, view.winTop + view.winTall * 0.86];
      return state.mode === "wide"
        ? [w * 0.42, h * 0.18, w * 0.82, h * 0.68]
        : [w * 0.57, h * 0.19, w * 0.97, h * 0.68];
    }
    function shell(kind, x, y, color = WHITE, climb = true) {
      const far = camera.position.length() * (kind === "mark" ? 0.72 : kind === "willow" ? 1.12 : 1.2 + rnd() * 0.35),
        born = clock + (climb ? CLIMB : 0);
      const unit = (Math.min(innerHeight, innerWidth * 1.3) / uPx()) * far;
      const at = place(x, y, far, _a).clone();
      if (climb) {
        page.onLaunch();
        // The rocket: sparks left along the way up, each one falling behind it.
        const low = place(x + (rnd() - 0.5) * 90, Math.min(innerHeight + 40, y + innerHeight * 0.55), far, _b).clone();
        const began = clock;
        fill((i) => {
          const u = i / SPARKS,
            e = 1 - (1 - u) ** 1.7;
          return {
            at: _c.lerpVectors(low, at, e),
            v: _v.set((rnd() - 0.5) * 0.7, -0.8 - rnd() * 0.8, (rnd() - 0.5) * 0.7),
            born: began + u * CLIMB,
            life: 0.28 + rnd() * 0.3,
            size: unit * 0.0085,
            g: 1.5,
            drag: 1.2,
            lag: 0.02,
            color: GOLD,
          };
        });
      }
      const throwIt = () => {
        page.onBurst(kind);
        R.setFromMatrixColumn(camera.matrixWorld, 0);
        U.setFromMatrixColumn(camera.matrixWorld, 1);
        const big = unit * (kind === "willow" ? 0.22 : kind === "mark" ? 0.155 : 0.19 + rnd() * 0.05),
          tip = rnd() * Math.PI,
          lean = 0.35 + rnd() * 0.5;
        fill((i) => {
          // The first spark is the flash, wide and quick; the second is the light it leaves on the smoke.
          if (i < 2)
            return {
              at,
              v: _v.set(0, 0, 0),
              born,
              life: i ? 1.3 : 0.34,
              size: big * (i ? 2.9 : 1.1),
              glit: i ? -0.17 : -0.4,
              g: 0,
              drag: 1,
              lag: 9,
              color,
            };
          let tint = rnd() < 0.16 ? WHITE : color,
            drag = 2.1,
            g = unit * 0.05,
            life = 1.7 + rnd() * 0.8,
            reach = big,
            glit = 0.55;
          if (kind === "mark") {
            // The cAshIo C: an open ring, red at the top end and blue at the bottom.
            const u = i / SPARKS,
              a = 0.72 + u * (Math.PI * 2 - 1.44),
              thick = 0.84 + rnd() * 0.3;
            _v.copy(R)
              .multiplyScalar(Math.cos(a) * thick)
              .addScaledVector(U, Math.sin(a) * thick);
            tint = u < 0.17 ? RED : u > 0.83 ? BLUE : WHITE;
            glit = 0.1;
            life = 1.9 + rnd() * 0.3;
            drag = 2.6;
            g = unit * 0.03;
          } else if (kind === "ring") {
            const a = (i / SPARKS) * Math.PI * 2;
            _v.copy(R).multiplyScalar(Math.cos(a) * Math.cos(tip) - Math.sin(a) * Math.sin(tip) * lean);
            _v.addScaledVector(U, Math.cos(a) * Math.sin(tip) + Math.sin(a) * Math.cos(tip) * lean);
            if (i % 4 === 0) {
              _v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5);
              tint = RED;
            }
          } else {
            const z = rnd() * 2 - 1,
              a = rnd() * Math.PI * 2,
              q = Math.sqrt(1 - z * z);
            _v.set(q * Math.cos(a), q * Math.sin(a), z);
            reach = big * (kind === "willow" ? 0.5 + rnd() * 0.55 : 0.84 + rnd() * 0.22);
            if (kind === "willow") {
              life = 2.3 + rnd() * 1.1;
              g = unit * 0.13;
              drag = 1.7;
              glit = 0.8;
            }
          }
          _v.multiplyScalar(reach * drag);
          return {
            at,
            v: _v,
            born,
            life,
            size: unit * (kind === "mark" ? 0.0125 : 0.0098),
            g: g * drag,
            drag,
            glit,
            color: tint,
          };
        });
      };
      if (climb) later(CLIMB, throwIt);
      else throwIt();
    }
    const uPx = () => innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    kit3 = {
      shell,
      zone,
      year() {
        if (!written) return;
        R.setFromMatrixColumn(camera.matrixWorld, 0);
        U.setFromMatrixColumn(camera.matrixWorld, 1);
        yearMat.uniforms.uR.value.copy(R);
        yearMat.uniforms.uU.value.copy(U);
        yearAt = clock;
        state.energy = 1;
        state.knockAngle = clock;
        page.onYear();
      },
    };

    /* ---- one frame ---- */
    let reading = false;
    return (dt, live) => {
      if (live) clock += state.wall || dt;
      // With motion paused or reduced there are no fireworks: a frozen spark is only a smudge.
      const show = lit && live;
      if (show) {
        const due = queue.filter((q) => q.at <= clock);
        if (due.length) queue = queue.filter((q) => q.at > clock);
        for (const q of due) q.run();
        const home = (state.p < 0.5 || state.p > 5.6) && state.jump === 0;
        if (clock > nextQuiet) {
          nextQuiet = clock + 9 + rnd() * 7;
          if (home && !root().contains("cloaked")) {
            const [kind, color] = AFTER[turn++ % AFTER.length];
            throwAt(kind, rnd() < 0.5 ? rnd() * 0.3 : 0.7 + rnd() * 0.3, 0.55 + rnd() * 0.45, color);
          }
        }
      }
      const px = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      mat.uniforms.uPx.value = px;
      mat.uniforms.uMin.value = 1.5 * renderer.getPixelRatio();
      mat.uniforms.uT.value = clock;
      mat.uniforms.uK.value = 1 - clamp(state.jump * 3, 0, 1);
      points.visible = show;
      const age = clock - yearAt,
        up = show && age < HOLD + 2.4 && camera.position.z > 4 && camera.position.length() < 80;
      year.visible = up;
      yearMat.uniforms.uA.value = age;
      const now = up && age < HOLD + 0.6;
      if (now !== reading) page.writing((reading = now));
      return false;
    };
  }
  const root = () => document.documentElement.classList;
  /** Throw a shell at a share of the open sky. */
  function throwAt(kind, across, high, color) {
    if (!kit3) return;
    const [l, t, r, b] = kit3.zone();
    kit3.shell(kind, l + (r - l) * across, b - (b - t) * high, color);
  }
  return {
    build,
    light(on) {
      lit = on;
      if (!on) queue = [];
    },
    /** The whole show: eleven shells and the year. A show that is asked for twice runs once. */
    show() {
      if (!kit3 || queue.length > 2) return false;
      for (const [s, kind, x, y, color] of /** @type {any[]} */ (SHOW))
        later(s, () => (kind === "year" ? kit3?.year() : throwAt(kind, x, y, color)));
      nextQuiet = clock + 15;
      return true;
    },
    /** One shell where the visitor pressed. */
    at(x, y) {
      if (!kit3) return;
      const [kind, color] = AFTER[turn++ % AFTER.length];
      kit3.shell(kind, x, y, color, false);
    },
    ready: () => !!kit3 && written,
  };
}
