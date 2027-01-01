// The ship on the front page: the lab's own carrier, its relay, a world below it and twelve requests on their way.
// It draws only while its card is near the screen, and with motion off it draws once for each change.
import * as THREE from "three";
import { createStudioEnvironment } from "../odyssey/studio-environment.ts";
import { createExplorationCarrier } from "../odyssey/ship-geometry.ts";

const COL = { local: 0x6fb6ff, cloud: 0xffbe63, held: 0xff5c6e };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createBay(canvas, { motionOn }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03060d);
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 400);
  scene.environment = createStudioEnvironment(renderer).texture;
  scene.environmentIntensity = 1.15;
  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x05070c, 0.35));
  const light = (c, i, x, y, z) => {
    const l = new THREE.DirectionalLight(c, i);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  light(0xfff0dc, 4.2, -7, 13, 10);
  const rim = light(0x5b9bff, 3.4, 6, 4, -12);
  light(0xff5c6e, 0.7, 12, -2, 4);

  /* stars, two depths */
  let seed = 4601;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const stars = (n, size, op) => {
    const p = [];
    for (let i = 0; i < n; i++) {
      const v = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
        .normalize()
        .multiplyScalar(150 + rnd() * 60);
      p.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: 0xcfe0ff,
        size,
        transparent: true,
        opacity: op,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    scene.add(m);
    return m;
  };
  const far = [stars(1500, 0.34, 0.6), stars(180, 0.85, 0.95)];

  /* the world below: ocean, cloud, and a thin edge of air */
  const SUN = V(-0.62, 0.42, 0.55).normalize();
  const PV =
    "varying vec3 vN;varying vec3 vP;varying vec3 vW;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}";
  const world = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { uS: { value: SUN }, uT: { value: 0 } },
      vertexShader: PV,
      fragmentShader: `uniform vec3 uS;uniform float uT;varying vec3 vN;varying vec3 vP;varying vec3 vW;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+3.1;a*=.5;}return s;}
void main(){vec3 N=normalize(vN),W=normalize(cameraPosition-vW),p=normalize(vP);
float land=smoothstep(.5,.58,fb(p*2.4+1.7));
float cl=smoothstep(.46,.78,fb(p*vec3(3.,6.,3.)+fb(p*4.)*1.2+uT*.012));
float d=smoothstep(-.12,.55,dot(N,uS));
vec3 c=mix(vec3(.012,.05,.14),vec3(.07,.09,.08),land);
c=mix(c,vec3(.72,.8,.92),cl*.8)*(.015+d*1.15);
float city=land*step(.72,n(p*70.))*step(.5,n(p*17.))*(1.-d);c+=vec3(1.,.66,.3)*city*.55;
float f=pow(1.-max(dot(N,W),0.),3.);c+=vec3(.12,.34,.9)*f*(.12+d*1.1);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  world.scale.setScalar(46);
  world.position.set(26, -52, -46);
  scene.add(world);
  const air = new THREE.Mesh(
    world.geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uS: { value: SUN } },
      vertexShader: PV,
      fragmentShader:
        "uniform vec3 uS;varying vec3 vN;varying vec3 vP;varying vec3 vW;void main(){float r=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),0.);float e=clamp(dot(-normalize(vN),normalize(cameraPosition-vW)),0.,1.);float a=pow(smoothstep(0.,.32,e),2.2)*(1.-smoothstep(.32,.62,e)*.5);gl_FragColor=vec4(vec3(.2,.48,1.)*a*r*(.08+.92*smoothstep(-.25,.6,dot(normalize(vN),uS)))*.75,1.);}",
    }),
  );
  air.scale.setScalar(47.6);
  air.position.copy(world.position);
  scene.add(air);

  /* the ship */
  const ship = createExplorationCarrier();
  scene.add(ship.group);
  ship.setPropulsion(64);
  const dot = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d"),
      r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.2, "rgba(255,255,255,.55)");
    r.addColorStop(0.5, "rgba(255,255,255,.12)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const glow = (color, s, x, y, z, op = 0.8) => {
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dot,
        color,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        opacity: op,
      }),
    );
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    scene.add(m);
    return m;
  };
  const engines = [-5.8, -0.82, 0.82, 5.8].map((x) => glow(0x6fc4ff, 2.6, x, -0.14, -7.7, 0.8));
  const relay = glow(COL.cloud, 3.4, 10.1, 2.5, -5.6, 0.5);
  const core = glow(COL.local, 3, 0, 2.05, -1.15, 0.45);
  const gate = glow(COL.held, 2.6, 0, 2.5, 3.45, 0);

  /* the three ways a request can go */
  const start = V(0, 1.55, 5.7);
  const ways = {
    local: new THREE.CatmullRomCurve3([start, V(-1.65, 1.95, 3.5), V(-1.8, 2.15, 0.4), V(0, 2.3, -1.15)]),
    cloud: new THREE.CatmullRomCurve3([start, V(3.2, 2.1, 4.3), V(8.4, 3.2, -0.3), V(10.1, 2.6, -5.6)]),
    held: new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) =>
        V(Math.cos((i / 9) * 6.283) * 1.25, 2.65, 3.6 + Math.sin((i / 9) * 6.283) * 1.25),
      ),
      true,
    ),
  };
  const tubes = Object.fromEntries(
    Object.entries(ways).map(([k, c]) => {
      const mk = (r, op) => {
        const m = new THREE.Mesh(
          new THREE.TubeGeometry(c, 90, r, 6, k === "held"),
          new THREE.MeshBasicMaterial({
            color: COL[k],
            transparent: true,
            opacity: op,
            depthWrite: false,
            toneMapped: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        scene.add(m);
        return m;
      };
      return [k, { line: mk(0.022, 0), halo: mk(0.09, 0), want: 0, now: 0 }];
    }),
  );
  const TAIL = 7,
    packs = Array.from({ length: 12 }, (_, i) => ({
      way: "local",
      u: i / 12,
      from: V(0, 0, 0),
      mixIn: 1,
      pos: V(0, 0, 0),
      trail: Array.from({ length: TAIL }, (_, n) =>
        glow(COL.local, 0.62 * (1 - n * 0.1), 0, -99, 0, 0.95 * Math.pow(0.68, n)),
      ),
    }));
  const lerpC = new THREE.Color();

  /* the camera: a slow drift, and the pointer can take it */
  let yaw = 0.7,
    base = 0.7,
    sway = 0,
    pitch = 0.44,
    vyaw = 0,
    grab = null,
    idle = 9,
    near = false,
    raf = 0,
    last = 0,
    t = 0,
    cut = 0,
    cutTo = 0,
    power = 64,
    powerTo = 64,
    shake = 0,
    dirty = true,
    w = 0,
    h = 0;
  const look = V(1.9, 0.4, -0.8),
    fwd = V(0, 0, 0),
    side = V(0, 0, 0),
    up = V(0, 0, 0);
  function aim() {
    // Far enough for the ship and its relay to fit the width, and never so near that the hull fills the height.
    const d = Math.max(23.5, 24.5 / (0.592 * camera.aspect));
    camera.position.set(
      look.x + Math.sin(yaw) * Math.cos(pitch) * d,
      look.y + Math.sin(pitch) * d,
      look.z + Math.cos(yaw) * Math.cos(pitch) * d,
    );
    if (shake > 0.01) {
      camera.position.x += Math.sin(t * 61) * shake * 0.22;
      camera.position.y += Math.sin(t * 47) * shake * 0.18;
    }
    camera.lookAt(look);
    camera.updateMatrixWorld();
    // The world hangs low on the right of the view and slides a little as the ship is turned.
    side.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    fwd.setFromMatrixColumn(camera.matrixWorld, 2);
    world.position
      .copy(camera.position)
      .addScaledVector(fwd, -112)
      .addScaledVector(side, 30 * Math.min(1.7, camera.aspect) - Math.sin(yaw - 0.7) * 22)
      .addScaledVector(up, -55 + pitch * 10);
    air.position.copy(world.position);
  }
  const ro = new ResizeObserver(() => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    w = b.width;
    h = b.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, 2600 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  });
  ro.observe(canvas);
  function wake() {
    dirty = true;
    if (!raf && near) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  const tmp = V(0, 0, 0);
  // The still picture stays up until every program is ready, so nothing on the page waits for the ship.
  let ready = !(renderer.compileAsync && renderer.extensions.has("KHR_parallel_shader_compile"));
  const prepared = ready
    ? Promise.resolve()
    : renderer
        .compileAsync(scene, camera)
        .catch(() => {})
        .then(() => {
          ready = true;
          wake();
        });
  function frame(now) {
    raf = 0;
    if (!near || !ready || document.hidden) return;
    const live = motionOn(),
      dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    if (live) t += dt;
    const ease = (a, b, r) => (live ? a + (b - a) * (1 - Math.exp(-r * dt)) : b);
    idle += dt;
    if (!grab) {
      vyaw *= Math.exp(-2.6 * dt);
      base += vyaw * dt;
      if (live && idle > 1) sway += dt;
      yaw = base + Math.sin(sway * 0.16) * 0.3;
    }
    cut = ease(cut, cutTo, 2.4);
    ship.setCutawayProgress(cut < 0.002 ? 0 : cut > 0.998 ? 1 : cut);
    power = ease(power, powerTo, 3);
    if (Math.abs(power - powerTo) < 3 && powerTo < 30) powerTo = 64;
    ship.setPropulsion(power);
    shake *= Math.exp(-4.5 * dt);
    if (live) ship.animate(t);
    engines.forEach((e, i) => {
      e.material.opacity = 0.25 + (power / 64) * 0.6 + (live ? Math.sin(t * 9 + i) * 0.05 : 0);
      e.scale.setScalar(1.4 + (power / 64) * 1.4);
    });
    rim.intensity = 2 + (power / 64) * 1.4;
    world.material.uniforms.uT.value = t;
    world.rotation.y = t * 0.006;
    far[0].rotation.y = t * 0.002;
    for (const k of Object.keys(tubes)) {
      const tb = tubes[k];
      tb.now = ease(tb.now, tb.want, 5);
      tb.line.material.opacity = tb.now * 0.75;
      tb.halo.material.opacity = tb.now * 0.1;
    }
    relay.material.opacity = 0.08 + tubes.cloud.now * 0.55;
    core.material.opacity = 0.12 + tubes.local.now * 0.45 + (live ? Math.sin(t * 2.2) * 0.05 : 0);
    gate.material.opacity = tubes.held.now * (0.45 + (live ? Math.sin(t * 3.4) * 0.15 : 0));
    for (const p of packs) {
      const c = ways[p.way];
      if (live) p.u = (p.u + dt * (p.way === "held" ? 0.055 : p.way === "cloud" ? 0.17 : 0.2)) % 1;
      p.mixIn = live ? Math.min(1, p.mixIn + dt * 1.5) : 1;
      const k = p.mixIn * p.mixIn * (3 - 2 * p.mixIn);
      p.trail.forEach((s, n) => {
        const lag = n * (p.way === "held" ? 0.012 : 0.016),
          u = p.u - lag;
        if (u < 0 && p.way !== "held") {
          s.visible = false;
          return;
        }
        s.visible = true;
        c.getPointAt(((u % 1) + 1) % 1, tmp);
        s.position.lerpVectors(p.from, tmp, k);
        s.position.y += Math.sin(k * Math.PI) * 1.6;
        s.material.color.lerp(lerpC.set(COL[p.way]), live ? 0.12 : 1);
      });
      p.pos.copy(p.trail[0].position);
    }
    aim();
    renderer.render(scene, camera);
    dirty = false;
    if (live || grab || dirty) raf = requestAnimationFrame(frame);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    grab = { x: e.clientX, y: e.clientY, yaw, pitch, id: e.pointerId };
    base = yaw;
    sway = 0;
    if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId);
    wake();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const to = grab.yaw - ((e.clientX - grab.x) / w) * 3.4;
    vyaw = (to - yaw) * 18;
    yaw = base = to;
    pitch = Math.min(1.2, Math.max(-0.12, grab.pitch + ((e.clientY - grab.y) / h) * 1.5));
    wake();
  });
  for (const end of ["pointerup", "pointercancel"])
    canvas.addEventListener(end, () => {
      grab = null;
      idle = 0;
      wake();
    });
  document.addEventListener("visibilitychange", wake);
  // A paused frame books no other, so the motion switch has to wake the ship itself, in either direction.
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return {
    prepared,
    near(on) {
      near = on;
      if (on) wake();
    },
    hull(on) {
      cutTo = on ? 1 : 0;
      wake();
    },
    jolt(lost) {
      if (lost) {
        powerTo = 8;
        shake = 1;
      } else powerTo = 78;
      if (!motionOn()) powerTo = 64;
      wake();
      if (!lost) setTimeout(() => (powerTo = 64), 900);
    },
    route(o) {
      ship.setFlow(o);
      const plan = Array.from({ length: 12 }, (_, i) =>
        i < o.local ? "local" : i < o.local + o.cloud ? "cloud" : "held",
      );
      const count = { local: 0, cloud: 0, held: 0 };
      packs.forEach((p, i) => {
        const way = plan[i],
          n = count[way]++;
        if (p.way !== way) {
          p.from.copy(p.pos);
          p.way = way;
          p.mixIn = 0;
          p.u = n / Math.max(1, o[way]);
        }
      });
      for (const k of Object.keys(tubes)) tubes[k].want = o[k] ? 1 : 0.04;
      wake();
    },
  };
}
