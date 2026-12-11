/* ============================================================
   The sky. One fixed WebGL stage under the page. The camera is a pure function of
   scroll progress (plus the jump), and the ring's lights are the dated record.
   ============================================================ */
import { $, $$, root, clamp, mix, smooth, state, darkSlots, sendLeg, BAY_ORDER, HATCH_ORDER } from "./util.js";
import { STEPS, createPace } from "./pace.js";

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
/** `REC` is the dated record and `WORLDS` the four worlds; the hooks tell the page when a ship or the camera crosses the gate, and when the sky is lost. */
export async function createSky({ REC, WORLDS, onGateCross, onTraffic, onLost }) {
  const stage = $("#stage"),
    canvas = $("#gl");
  if (!webglAvailable()) {
    stage.classList.add("is-static");
    return null;
  }
  let THREE;
  try {
    THREE = await import("three");
  } catch {
    stage.classList.add("is-static");
    return null;
  }
  const V3 = THREE.Vector3;
  const rad = THREE.MathUtils.degToRad;
  let seed = 20261202;
  const rnd = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    stage.classList.add("is-static");
    return null;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060b);
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 4000);
  scene.add(camera);
  const small = innerWidth < 760;

  /* ---- textures, all drawn at boot: no image requests ---- */
  const tex = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const radial = (stops) => (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => grd.addColorStop(o, c));
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  };
  const dotTex = tex(
    64,
    64,
    radial([
      [0, "rgba(255,255,255,1)"],
      [0.3, "rgba(255,255,255,.6)"],
      [1, "rgba(255,255,255,0)"],
    ]),
  );
  const glowTex = tex(
    256,
    256,
    radial([
      [0, "rgba(255,255,255,.9)"],
      [0.18, "rgba(255,255,255,.35)"],
      [0.5, "rgba(255,255,255,.08)"],
      [1, "rgba(255,255,255,0)"],
    ]),
  );
  const cloudTex = tex(
    256,
    256,
    radial([
      [0, "rgba(255,255,255,.55)"],
      [0.45, "rgba(255,255,255,.16)"],
      [1, "rgba(255,255,255,0)"],
    ]),
  );
  const flareTex = tex(512, 512, (g, w, h) => {
    radial([
      [0, "rgba(255,255,255,1)"],
      [0.035, "rgba(255,250,240,.95)"],
      [0.09, "rgba(190,215,255,.4)"],
      [0.3, "rgba(120,160,255,.09)"],
      [1, "rgba(120,160,255,0)"],
    ])(g, w, h);
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, "rgba(160,190,255,0)");
    s.addColorStop(0.5, "rgba(235,242,255,.85)");
    s.addColorStop(1, "rgba(160,190,255,0)");
    g.globalCompositeOperation = "lighter";
    g.fillStyle = s;
    g.fillRect(0, h / 2 - 2, w, 4);
    g.globalAlpha = 0.35;
    g.fillRect(0, h / 2 - 7, w, 14);
    g.globalAlpha = 1;
  });
  const panelTex = tex(2048, 256, (g, w, h) => {
    g.fillStyle = "#2a3346";
    g.fillRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const pw = 18 + rnd() * 46,
        s = (46 + rnd() * 42) | 0;
      g.fillStyle = `rgb(${s},${s + 6},${s + 15})`;
      g.fillRect(x, 0, pw, h);
      g.fillStyle = "rgba(3,5,9,.9)";
      g.fillRect(x, 0, 1.5, h);
      x += pw;
    }
    for (const y of [h * 0.16, h * 0.5, h * 0.84]) {
      g.fillStyle = "rgba(3,5,9,.85)";
      g.fillRect(0, y, w, 2);
      g.fillStyle = "rgba(170,190,230,.1)";
      g.fillRect(0, y + 2, w, 1);
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
    }
  });
  panelTex.wrapS = THREE.RepeatWrapping;
  /* The outer wall's own lights: two edge strips and sparse pairs of small windows. The arc that carries the
     fleet bays is left dark here, so every light inside it means something. */
  const outerEm = tex(2048, 256, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 40) {
      g.fillStyle = "rgba(120,165,255,.9)";
      g.fillRect(x, 9, 26, 3);
      g.fillRect(x + 12, h - 12, 26, 3);
    }
    for (let i = 0; i < 170; i++) {
      const u = rnd();
      if (u > 0.84 || u < 0.05) continue;
      const x = u * w,
        y = rnd() < 0.5 ? h * 0.3 : h * 0.68;
      g.fillStyle = `rgba(214,226,255,${0.35 + rnd() * 0.4})`;
      g.fillRect(x, y, 4, 8);
      g.fillRect(x + 7, y, 4, 8);
    }
  });
  const innerEm = tex(2048, 128, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    const band = g.createLinearGradient(0, 0, 0, h);
    band.addColorStop(0, "rgba(60,110,255,0)");
    band.addColorStop(0.5, "rgba(70,125,255,.4)");
    band.addColorStop(1, "rgba(60,110,255,0)");
    g.fillStyle = band;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 54) {
      g.fillStyle = "#dce9ff";
      g.fillRect(x, h / 2 - 3, 34, 6);
    }
  });
  /* The gate's faces are drawn in the round: panels between the two rims, with a lit line on each rim. */
  const CAPN = small ? 1024 : 2048;
  const capDraw = (emissive) => (g, w) => {
    const c = w / 2,
      ro = c - 1,
      ri = c * (9.4 / 10.6);
    g.fillStyle = emissive ? "#000" : "#39445a";
    g.fillRect(0, 0, w, w);
    if (!emissive) {
      for (let i = 0; i < 132; i++) {
        const a0 = (i / 132) * Math.PI * 2,
          a1 = ((i + 1) / 132) * Math.PI * 2,
          sh = (58 + rnd() * 46) | 0;
        g.fillStyle = `rgb(${sh},${sh + 7},${sh + 17})`;
        g.beginPath();
        g.arc(c, c, ro, a0, a1);
        g.arc(c, c, ri, a1, a0, true);
        g.closePath();
        g.fill();
        g.strokeStyle = "rgba(4,6,10,.85)";
        g.lineWidth = w / 900;
        g.stroke();
      }
      g.strokeStyle = "rgba(4,6,10,.8)";
      g.lineWidth = w / 600;
      g.beginPath();
      g.arc(c, c, (ro + ri) / 2, 0, Math.PI * 2);
      g.stroke();
    }
    g.lineWidth = w / 380;
    g.strokeStyle = emissive ? "rgba(150,190,255,1)" : "rgba(205,220,250,.9)";
    for (const r of [ri + w / 300, ro - w / 300]) {
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.stroke();
    }
    if (emissive)
      for (let i = 0; i < 66; i++) {
        const a = (i / 66) * Math.PI * 2 + 0.02,
          r = (ro + ri) / 2;
        g.fillStyle = i % 11 === 0 ? "rgba(255,90,110,.95)" : "rgba(215,228,255,.8)";
        g.fillRect(c + Math.cos(a) * r - w / 900, c + Math.sin(a) * r - w / 900, w / 450, w / 450);
      }
  };

  /* ---- shader pieces shared by the nebula and the worlds ---- */
  const NOISE3 = `
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
  const DIR_VERT =
    "varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";

  /* ---- deep sky: a nebula painted once on the GPU into a cube, then sampled by a dome that follows the camera ---- */
  const BAND = new V3(-0.62, 0.74, 0.26).normalize();
  let skyCube;
  try {
    const rt = new THREE.WebGLCubeRenderTarget(small ? 512 : 1024, {
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    const bake = new THREE.Scene();
    bake.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          uniforms: { uPole: { value: BAND } },
          vertexShader: DIR_VERT,
          fragmentShader: `#define OCT 6
uniform vec3 uPole;varying vec3 vDir;${NOISE3}
void main(){
  vec3 d=normalize(vDir);
  float lat=dot(d,uPole);
  float band=exp(-lat*lat*5.5);
  vec3 q=d*2.1;
  vec3 w=vec3(fbm(q+1.3),fbm(q+vec3(5.2,1.3,8.1)),fbm(q+vec3(2.1,7.7,3.3)));
  float c1=fbm(q*1.5+w*1.9);
  float c2=fbm(q*3.4-w*1.3+4.);
  float dust=fbm(q*4.2+w*2.4+9.);
  float sel=fbm(q*.8+20.);
  float dens=smoothstep(.4,.82,c1)*(.22+.78*band);
  float fil=smoothstep(.52,.9,c2)*band;
  vec3 deep=vec3(.016,.024,.043);
  vec3 blue=vec3(.05,.19,.6),violet=vec3(.3,.13,.58),rose=vec3(.62,.09,.2),teal=vec3(.04,.36,.42);
  vec3 cloud=mix(blue,violet,smoothstep(.38,.62,sel));
  cloud=mix(cloud,teal,smoothstep(.6,.78,fbm(q*.9+40.))*.55);
  vec3 col=deep+cloud*dens*.5+rose*fil*.2*smoothstep(.42,.62,1.-sel)+vec3(.5,.6,.85)*band*band*.03+vec3(.75,.85,1.)*pow(dens,3.)*.12;
  col*=1.-.7*smoothstep(.5,.78,dust)*band;
  gl_FragColor=vec4(col,1.);
}`,
        }),
      ),
    );
    new THREE.CubeCamera(0.1, 10, rt).update(renderer, bake);
    skyCube = rt.texture;
  } catch {
    skyCube = null;
  }
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { tCube: { value: skyCube }, uTint: { value: new V3(1, 1, 1) }, uAdd: { value: new V3(0, 0, 0) } },
    vertexShader: DIR_VERT,
    fragmentShader:
      "uniform samplerCube tCube;uniform vec3 uTint;uniform vec3 uAdd;varying vec3 vDir;void main(){vec3 c=textureCube(tCube,vDir).rgb;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c*uTint+uAdd+(n-.5)/255.,1.);}",
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 16), domeMat);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  if (skyCube) scene.add(dome);
  const _d = new V3();
  const starField = (count, size, spread, opacity, banded = 0) => {
    const pos = new Float32Array(count * 3),
      col = new Float32Array(count * 3);
    for (let i = 0, guard = 0; i < count && guard < count * 60; guard++) {
      const th = rnd() * Math.PI * 2,
        ph = Math.acos(2 * rnd() - 1),
        r = 1400 + rnd() * spread;
      _d.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      if (banded) {
        const lat = _d.dot(BAND);
        if (rnd() > Math.exp(-lat * lat * banded)) continue;
      }
      pos.set([r * _d.x, r * _d.y, r * _d.z], i * 3);
      const warm = rnd(),
        b = (banded ? 0.35 : 0.55) + rnd() * 0.45;
      col.set([b * (warm > 0.8 ? 1 : 0.82), b * 0.9, b * (warm > 0.8 ? 0.82 : 1)], i * 3);
      i++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size,
        map: dotTex,
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        sizeAttenuation: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(pts);
    return pts;
  };
  const starsFar = starField(small ? 1500 : 3600, 2.3, 500, 0.95);
  const starsBright = starField(small ? 110 : 240, 5, 400, 1);
  const starsBand = starField(small ? 1100 : 3000, 1.7, 500, 0.8, 22);
  const dustGeo = new THREE.BufferGeometry();
  {
    const n = small ? 500 : 900,
      pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(rnd() - 0.5) * 150, (rnd() - 0.5) * 110, 70 - rnd() * 290], i * 3);
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  }
  scene.add(
    new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 0.28,
        map: dotTex,
        color: 0xb9ccff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  const sprite = (map, color, scale, pos, opacity = 1) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    s.scale.set(scale, scale, 1);
    s.position.copy(pos);
    return s;
  };
  const SUN = new V3(300, 560, -260);
  const sun = sprite(flareTex, 0xffffff, 400, SUN);
  scene.add(sun);
  const neb = [
    sprite(cloudTex, 0x2b55d6, 1900, new V3(900, 300, -1500), 0.5),
    sprite(cloudTex, 0x6b3fd6, 1700, new V3(-1300, -200, -1100), 0.4),
    sprite(cloudTex, 0xd6304a, 1500, new V3(-700, -900, 900), 0.35),
    sprite(cloudTex, 0x1fa08c, 1700, new V3(1200, -500, 300), 0.3),
  ];
  neb.forEach((n) => scene.add(n));
  const NEB_BASE = skyCube ? [0.3, 0.24, 0.2, 0.18] : [0.5, 0.4, 0.35, 0.3];
  const TINT = [
    [1, 0.45, 0.5, 0.25],
    [0.6, 0.5, 1, 0.2],
    [0.5, 0.35, 0.2, 1.1],
    [1.1, 0.3, 0.2, 0.35],
    [0.5, 1.2, 0.3, 0.2],
    [1.1, 0.3, 0.3, 0.45],
    [0.5, 0.45, 1.15, 0.2],
  ];
  const DOME_TINT = [
    [1, 1, 1],
    [0.86, 0.8, 1.05],
    [1.05, 1, 1.12],
    [0.9, 1.06, 1.1],
    [0.9, 1, 1.18],
    [1.12, 0.96, 0.98],
    [1, 1, 1.06],
  ];
  const key = new THREE.DirectionalLight(0xfff1dc, 2.8);
  key.position.copy(SUN);
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xb4c0de, 0x29334c, 1.05));
  const fill = new THREE.DirectionalLight(0xd4dcf2, 1.5);
  fill.position.set(-200, -420, 380);
  scene.add(fill);

  /* ---- the transit gate: a hoop with real depth ---- */
  const R0 = 9.4,
    R1 = 10.6,
    D = 2.6;
  const gate = new THREE.Group();
  scene.add(gate);
  const matOuter = new THREE.MeshStandardMaterial({
    map: panelTex,
    emissiveMap: outerEm,
    emissive: 0xffffff,
    emissiveIntensity: 0.8,
    metalness: 0.35,
    roughness: 0.5,
  });
  const matInner = new THREE.MeshStandardMaterial({
    map: panelTex,
    emissiveMap: innerEm,
    emissive: 0xa9c8ff,
    emissiveIntensity: 1.7,
    metalness: 0.25,
    roughness: 0.55,
    side: THREE.BackSide,
  });
  const matCap = new THREE.MeshStandardMaterial({
    map: tex(CAPN, CAPN, capDraw(false)),
    emissiveMap: tex(CAPN, CAPN, capDraw(true)),
    emissive: 0xffffff,
    emissiveIntensity: 1.1,
    metalness: 0.4,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const wall = (r, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, D, 200, 1, true), mat);
    m.rotation.x = Math.PI / 2;
    gate.add(m);
    return m;
  };
  wall(R1, matOuter);
  wall(R0, matInner);
  for (const z of [D / 2, -D / 2]) {
    const cap = new THREE.Mesh(new THREE.RingGeometry(R0, R1, 200, 1), matCap);
    cap.position.z = z;
    gate.add(cap);
  }
  /* The membrane: a thin film of light across the opening. It drifts at rest and ripples inward when the gate is woken. */
  const membraneMat = (color) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0 },
        uOpen: { value: 1 },
        uColor: { value: color },
        uTouch: { value: new V3() },
      },
      vertexShader:
        "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float uTime;uniform float uEnergy;uniform float uOpen;uniform vec3 uColor;uniform vec3 uTouch;varying vec2 vUv;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float f2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.02+vec2(3.1,1.7);a*=.5;}return s;}
void main(){
  vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;
  float rim=smoothstep(.6,1.,r),t=uTime;
  vec2 q=p*2.6;
  float n=f2(q+vec2(t*.04,-t*.025)+f2(q*1.7-vec2(t*.03))*1.5);
  float film=smoothstep(.36,.8,n);
  float rip=pow(.5+.5*sin(r*36.+t*5.),8.)*uEnergy*smoothstep(.04,.6,r);
  float d=length(p-uTouch.xy);
  float tr=pow(.5+.5*sin(d*34.-t*7.),6.)*exp(-d*3.4)*uTouch.z;
  float a=rim*rim*.7+film*(.05+.22*rim)+rip*.4+uEnergy*.1*(1.-r)+tr*.36+exp(-d*d*22.)*uTouch.z*.12;
  vec3 col=mix(uColor,vec3(.78,.9,1.),clamp(rim*rim*.6+rip*.6+tr*.5,0.,1.));
  gl_FragColor=vec4(col*a*uOpen,1.);
}`,
    });
  const gateFilm = membraneMat(new V3(0.2, 0.42, 1));
  const membrane = new THREE.Mesh(new THREE.CircleGeometry(R0, 96), gateFilm);
  gate.add(membrane);
  const gateLight = new THREE.PointLight(0x5b9bff, 1.4, 0, 0);
  gate.add(gateLight);
  gate.add(sprite(glowTex, 0x2f5fe0, 46, new V3(0, 0, -1), 0.22));
  const knockA = sprite(glowTex, 0xcfe0ff, 5, new V3(), 0),
    knockB = sprite(glowTex, 0xcfe0ff, 5, new V3(), 0);
  gate.add(knockA, knockB);
  const proxy = new THREE.Mesh(
    new THREE.TorusGeometry((R0 + R1) / 2, 1.5, 6, 40),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  gate.add(proxy);

  /* ---- the heart of gold: a small, improbable thing that beats at the center of the gate ---- */
  const heart = new THREE.Group();
  gate.add(heart);
  const heartGlow = sprite(glowTex, 0xffb648, 5, new V3(), 0.7),
    heartCore = sprite(dotTex, 0xfff0cf, 0.8, new V3(), 1);
  const heartMat = new THREE.MeshBasicMaterial({ color: 0xffc56a, toneMapped: false, transparent: true });
  const heartA = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.024, 8, 72), heartMat),
    heartB = new THREE.Mesh(new THREE.TorusGeometry(1, 0.017, 8, 72), heartMat);
  heart.add(heartGlow, heartCore, heartA, heartB);

  /* ---- traffic: now and then a small ship comes through the gate, and the film ripples as it passes ---- */
  const ship = new THREE.Group();
  ship.visible = false;
  ship.scale.setScalar(1.7);
  scene.add(ship);
  {
    const hullM = new THREE.MeshStandardMaterial({
      color: 0xe6ebf5,
      metalness: 0.5,
      roughness: 0.32,
      emissive: 0x22335c,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.66, 6, 14), hullM);
    body.rotation.x = Math.PI / 2;
    body.scale.set(1.3, 1, 0.82);
    const wing = new THREE.BufferGeometry();
    wing.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          0.1, 0, 0.12, 0.62, 0.03, -0.36, 0.1, 0, -0.38, -0.1, 0, 0.12, -0.1, 0, -0.38, -0.62, 0.03, -0.36, 0, 0.02,
          -0.16, 0, 0.3, -0.42, 0, 0.02, -0.42,
        ],
        3,
      ),
    );
    wing.computeVertexNormals();
    ship.add(
      body,
      new THREE.Mesh(wing, hullM),
      sprite(glowTex, 0x8fc0ff, 1.5, new V3(0, 0, -0.52), 0.95),
      sprite(dotTex, 0xffffff, 0.32, new V3(0, 0, -0.47), 1),
      sprite(dotTex, 0xff3d55, 0.2, new V3(-0.62, 0.03, -0.36), 1),
      sprite(dotTex, 0x3578ff, 0.2, new V3(0.62, 0.03, -0.36), 1),
    );
  }
  const lane = new THREE.CatmullRomCurve3([
    new V3(9, 5, -110),
    new V3(2.6, 1.6, 0),
    new V3(11, 15, 42),
    new V3(34, 34, 100),
  ]);
  const TR = 30,
    trPos = new Float32Array(TR * 3),
    trCol = new Float32Array(TR * 3);
  for (let n = 0; n < TR; n++) {
    const k = (1 - n / (TR - 1)) ** 2;
    trCol.set([0.42 * k, 0.62 * k, k], n * 3);
  }
  const trGeo = new THREE.BufferGeometry();
  trGeo.setAttribute("position", new THREE.BufferAttribute(trPos, 3));
  trGeo.setAttribute("color", new THREE.BufferAttribute(trCol, 3));
  const trail = new THREE.Line(
    trGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  trail.frustumCulled = false;
  trail.visible = false;
  scene.add(trail);
  let shipU = -1,
    shipWait = 3.4,
    shipCrossed = false;

  /* ---- the fleet on the ring: 21 bays, 3 hatches, 23 rim beacons, straight from the record ---- */
  const TH0 = rad(-110),
    PITCH = rad(2.55);
  const onWall = (theta, z, lift = 0.02) => new V3((R1 + lift) * Math.cos(theta), (R1 + lift) * Math.sin(theta), z);
  const wallMatrix = (theta, z, lift, m = new THREE.Matrix4()) =>
    m
      .makeBasis(
        new V3(-Math.sin(theta), Math.cos(theta), 0),
        new V3(0, 0, 1),
        new V3(Math.cos(theta), Math.sin(theta), 0),
      )
      .setPosition(onWall(theta, z, lift));
  const lights = (count, w, h, place) => {
    const core = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      count,
    );
    const halo = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(w * 2.3, h * 3.4),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
      count,
    );
    const at = [];
    for (let i = 0; i < count; i++) {
      const [th, z] = place(i);
      core.setMatrixAt(i, wallMatrix(th, z, 0.02));
      halo.setMatrixAt(i, wallMatrix(th, z, 0.05));
      at.push(onWall(th, z, 0.05));
    }
    gate.add(core, halo);
    return { core, halo, count, at };
  };
  const bays = lights(REC.containers[1], 0.34, 0.22, (i) => [TH0 + (i - (REC.containers[1] - 1) / 2) * PITCH, 0.4]);
  const hatches = lights(REC.vms[1], 0.86, 0.3, (i) => [TH0 + (i - 1) * rad(8), -0.55]);
  const beacons = lights(REC.snaps[1], 0.12, 0.12, (i) => [TH0 + (i - (REC.snaps[1] - 1) / 2) * rad(3.6), 1.08]);
  // The dark lights come from the record: a stopped container is a dark bay, a stopped machine a dark hatch,
  // and a snapshot that was checked but not verified a dark beacon.
  const DARK_BAYS = darkSlots(REC.containers[1], REC.containers[0], BAY_ORDER),
    DARK_HATCHES = darkSlots(REC.vms[1], REC.vms[0], HATCH_ORDER),
    DARK_BEACONS = darkSlots(REC.snaps[1], REC.snaps[0], BAY_ORDER);
  const colA = new THREE.Color(),
    colB = new THREE.Color(),
    WARM = new THREE.Color(1, 0.84, 0.58),
    COOL = new THREE.Color(0.72, 0.86, 1),
    GREEN = new THREE.Color(0.5, 1, 0.78),
    DARK = new THREE.Color(0.16, 0.03, 0.05),
    REDGLOW = new THREE.Color(0.5, 0.05, 0.1),
    OFF_LIGHT = new THREE.Color(0.02, 0.025, 0.04);
  /* The light under the pointer, if any: it flares, and the page names it. */
  const hot = { set: null, i: -1 };
  const isHot = (set, i) => hot.set === set && hot.i === i;
  /* The lights come on in order when the page arrives: bays first, then hatches, then the beacons. */
  function paintFleet(t, boot) {
    const find = state.find,
      pulse = 0.5 + 0.5 * Math.sin(t * 5),
      im = state.improb;
    const ev = clamp(1 - Math.abs(state.p - 5) * 1.4, 0, 1);
    const wake = (x) => {
      const k = clamp(x, 0, 1);
      return k <= 0 ? 0 : k < 1 ? 1.9 : 1;
    };
    const party = (c, i, n) => (im > 0.02 ? c.lerp(colB.setHSL((i / n + t * 0.45) % 1, 0.95, 0.6), im) : c);
    for (let i = 0; i < bays.count; i++) {
      const lit = DARK_BAYS.has(i) ? 0 : 1,
        boost = (find === "bays" ? 0.6 + pulse * 0.8 : 1) * (isHot("bays", i) ? 2.6 : 1),
        on = wake(boot * 30 - i);
      if (!on) {
        bays.core.setColorAt(i, OFF_LIGHT);
        bays.halo.setColorAt(i, colA.setRGB(0, 0, 0));
        continue;
      }
      bays.core.setColorAt(i, party(colA.copy(lit ? WARM : DARK).multiplyScalar(lit ? boost * on : 1), i, bays.count));
      bays.halo.setColorAt(
        i,
        party(
          colA
            .copy(lit ? WARM : REDGLOW)
            .multiplyScalar(
              lit ? (0.4 * boost + ev * 0.2) * on : 0.4 + (find === "bays" ? pulse : 0) + (isHot("bays", i) ? 1.5 : 0),
            ),
          i,
          bays.count,
        ),
      );
    }
    for (let i = 0; i < hatches.count; i++) {
      const lit = !DARK_HATCHES.has(i),
        boost = (find === "hatches" ? 0.6 + pulse * 0.9 : 1) * (isHot("hatches", i) ? 2.2 : 1),
        on = wake(boot * 30 - 22 - i * 1.5);
      if (!on) {
        hatches.core.setColorAt(i, OFF_LIGHT);
        hatches.halo.setColorAt(i, colA.setRGB(0, 0, 0));
        continue;
      }
      hatches.core.setColorAt(
        i,
        party(colA.copy(lit ? COOL : DARK).multiplyScalar(lit ? boost * on : 1), i, hatches.count),
      );
      hatches.halo.setColorAt(
        i,
        party(colA.copy(lit ? COOL : REDGLOW).multiplyScalar(lit ? 0.5 * boost * on : 0.45), i, hatches.count),
      );
    }
    const bk = clamp(boot * 30 - 26, 0, 1) * 6;
    for (let i = 0; i < beacons.count; i++) {
      const on = clamp(bk - Math.abs(i - (beacons.count - 1) / 2) * 0.4, 0, 1);
      if (DARK_BEACONS.has(i)) {
        beacons.core.setColorAt(i, party(colA.copy(DARK), i, beacons.count));
        beacons.halo.setColorAt(i, party(colA.copy(REDGLOW).multiplyScalar(0.3 * on), i, beacons.count));
        continue;
      }
      const tw =
        (find === "beacons" ? 0.7 + pulse : 0.55 + 0.45 * Math.sin(t * 1.8 + i * 0.9)) *
        on *
        (isHot("beacons", i) ? 2.4 : 1);
      beacons.core.setColorAt(i, party(colA.copy(GREEN).multiplyScalar(tw), i, beacons.count));
      beacons.halo.setColorAt(i, party(colA.copy(GREEN).multiplyScalar(tw * 0.6), i, beacons.count));
    }
    for (const set of [bays, hatches, beacons]) {
      set.core.instanceColor.needsUpdate = true;
      set.halo.instanceColor.needsUpdate = true;
    }
    matOuter.emissiveIntensity = mix(0.8, 0.2, ev) * (0.35 + 0.65 * clamp(boot * 3, 0, 1));
  }

  /* ---- four worlds, the far gate ---- */
  const FG = new V3(41, 2.9, -180),
    JDIR = new V3(0.28, 0.014, -0.96).normalize();
  const LP = new V3(0.8, 0.46, 0.38).normalize();
  const worlds = {};
  const WDEF = {
    starship: { at: [6.4, 11.4, -91], r: 2.6, a: 0x0a2460, c: 0xdcefff, bands: 9, rock: 0, seed: 1.7 },
    principles: { at: [23.4, 5.7, -86.5], r: 3.2, a: 0x6e2f0c, c: 0xfff1cc, bands: 17, rock: 0, seed: 4.2 },
    studios: { at: [7.4, -4.6, -90], r: 2.2, a: 0x2a1766, c: 0xffdcff, bands: 6, rock: 0, seed: 7.9, ring: true },
    heritage: { at: [21.6, -11, -87], r: 3, a: 0x4a100c, c: 0xffcfae, bands: 3, rock: 1, seed: 2.6 },
  };
  const PLANET_VERT =
    "varying vec3 vN;varying vec3 vP;varying vec3 vW;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}";
  const planetGeo = new THREE.SphereGeometry(1, small ? 48 : 72, small ? 32 : 48);
  for (const [id, def] of Object.entries(WDEF)) {
    const color = new THREE.Color(WORLDS[id].color),
      r = def.r;
    const grp = new THREE.Group();
    grp.position.fromArray(def.at);
    scene.add(grp);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uA: { value: new THREE.Color(def.a) },
        uB: { value: color.clone() },
        uC: { value: new THREE.Color(def.c) },
        uL: { value: LP },
        uSeed: { value: def.seed },
        uBands: { value: def.bands },
        uRock: { value: def.rock },
        uHot: { value: 0 },
        uShow: { value: 1 },
      },
      transparent: true,
      vertexShader: PLANET_VERT,
      fragmentShader: `#define OCT 5
uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;uniform vec3 uL;uniform float uSeed;uniform float uBands;uniform float uRock;uniform float uHot;uniform float uShow;
varying vec3 vN;varying vec3 vP;varying vec3 vW;${NOISE3}
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vW),p=normalize(vP);
  float lat=p.y;
  float warp=fbm(p*2.2+uSeed);
  float bands=sin(lat*uBands+warp*1.7+uSeed)*.5+.5;
  float fine=fbm(vec3(p.x*1.6,lat*24.,p.z*1.6)+uSeed*2.);
  float rock=fbm(p*3.6+uSeed*3.)*.7+fbm(p*9.+uSeed)*.3;
  float m=mix(bands*.5+fine*.62,rock*1.3-.14,uRock);
  vec3 alb=mix(uA,uB,smoothstep(.2,.8,m));
  alb=mix(alb,uC,smoothstep(.64,.88,fbm(p*2.1+uSeed*5.))*.5);
  alb=mix(alb,uC,uRock*smoothstep(.8,.93,abs(lat))*.8);
  float nl=dot(N,uL),ndv=max(dot(N,V),0.);
  float day=smoothstep(-.08,.5,nl);
  float fres=pow(1.-ndv,3.);
  vec3 col=alb*(.02+1.3*day)*mix(.5,1.,pow(ndv,.5));
  col+=uB*fres*(.06+.95*day);
  col+=uB*.03*(1.-day);
  col+=uB*uHot*.28;
  gl_FragColor=vec4(col,uShow);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    });
    const body = new THREE.Mesh(planetGeo, mat);
    body.scale.setScalar(r);
    body.rotation.z = rad(18);
    grp.add(body);
    const air = new THREE.Mesh(
      planetGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uB: { value: color.clone() }, uL: { value: LP }, uK: { value: 1 } },
        vertexShader: PLANET_VERT,
        fragmentShader:
          "uniform vec3 uB;uniform vec3 uL;uniform float uK;varying vec3 vN;varying vec3 vP;varying vec3 vW;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float ndv=max(dot(N,V),0.);float a=smoothstep(0.,.4,ndv)*(1.-smoothstep(.4,.78,ndv));float day=.07+.93*smoothstep(-.25,.45,dot(N,uL));gl_FragColor=vec4(uB*a*day*uK*.8,1.);}",
      }),
    );
    air.scale.setScalar(r * 1.09);
    grp.add(air);
    const halo = sprite(glowTex, color, r * 4.4, grp.position, 0.12);
    scene.add(halo);
    let ring = null;
    if (def.ring) {
      ring = new THREE.Mesh(
        new THREE.RingGeometry(r * 1.4, r * 2.35, 128, 1),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
          uniforms: {
            uB: { value: color.clone() },
            uR: { value: new THREE.Vector2(r * 1.4, r * 2.35) },
            uShow: { value: 1 },
          },
          vertexShader:
            "varying vec2 vXY;void main(){vXY=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:
            "uniform vec3 uB;uniform vec2 uR;uniform float uShow;varying vec2 vXY;float h1(float x){return fract(sin(x*91.345)*47453.5453);}void main(){float k=(length(vXY)-uR.x)/(uR.y-uR.x);float x=k*46.;float b=mix(h1(floor(x)),h1(floor(x)+1.),smoothstep(0.,1.,fract(x)));float gap=smoothstep(.42,.46,k)*(1.-smoothstep(.5,.54,k));float a=(.25+.75*b)*smoothstep(0.,.06,k)*(1.-smoothstep(.9,1.,k))*(1.-.85*gap);vec3 col=mix(uB,vec3(1.,.95,1.),b*.55);gl_FragColor=vec4(col,a*.78*uShow);}",
        }),
      );
      ring.rotation.x = rad(74);
      ring.rotation.y = rad(14);
      grp.add(ring);
    }
    worlds[id] = { grp, body, air, halo, ring, color, r, hot: 0, show: 1, mat };
  }
  const far = new THREE.Group();
  far.position.copy(FG);
  far.lookAt(-1, 0.8, -36);
  scene.add(far);
  const farMat = new THREE.MeshBasicMaterial({ color: 0x41618f, toneMapped: false, transparent: true });
  far.add(new THREE.Mesh(new THREE.TorusGeometry(7, 0.3, 12, 120), farMat));
  const farOuter = new THREE.Mesh(new THREE.TorusGeometry(8.1, 0.05, 6, 120, Math.PI * 1.6), farMat);
  far.add(farOuter);
  const farHalo = sprite(glowTex, 0x41618f, 34, new V3(), 0.5);
  far.add(farHalo);
  const farFilm = membraneMat(new V3(0.25, 0.38, 0.56));
  const farDisc = new THREE.Mesh(new THREE.CircleGeometry(6.8, 64), farFilm);
  far.add(farDisc);
  const FAR_R = 8.1;
  let farShow = 1;
  const FAR_IDLE = new THREE.Color(0x41618f),
    farColor = new THREE.Color(0x41618f),
    BG = new THREE.Color(0x04060b),
    bgTint = new THREE.Color();

  /* ---- the junction: Hermes, two hosts, four lanes ---- */
  const H = new V3(6, -0.3, -127),
    S = new V3(-0.8, -3.2, -106),
    Z = new V3(12.2, 1.2, -132),
    A = new V3(12.6, -3.5, -129);
  const LANES = {
    workhorse: new V3(-2.4, 4.4, -139),
    synthesis: new V3(4.2, 8, -142),
    research: new V3(9.2, 4.9, -139),
    hold: H.clone(),
  };
  const junction = new THREE.Group();
  scene.add(junction);
  const hostsG = new THREE.Group(),
    lanesG = new THREE.Group();
  junction.add(hostsG, lanesG);
  /* Hermes: a cut crystal inside two gimbal rings. The scheduler turns; the rings keep their own time. */
  const hermes = new THREE.Group();
  hermes.position.copy(H);
  junction.add(hermes);
  const hermesSpin = new THREE.Group();
  hermes.add(hermesSpin);
  const hermesGeo = new THREE.OctahedronGeometry(1.15);
  hermesSpin.add(
    new THREE.Mesh(
      hermesGeo,
      new THREE.MeshStandardMaterial({
        color: 0x4368c4,
        emissive: 0x2f6bff,
        emissiveIntensity: 0.7,
        metalness: 0.25,
        roughness: 0.2,
        flatShading: true,
      }),
    ),
  );
  hermesSpin.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(hermesGeo),
      new THREE.LineBasicMaterial({ color: 0xdbe8ff, toneMapped: false }),
    ),
  );
  const gimMat = new THREE.MeshBasicMaterial({ color: 0x9abeff, toneMapped: false });
  const gimA = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.026, 8, 96), gimMat),
    gimB = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.017, 8, 96), gimMat);
  hermes.add(gimA, gimB, sprite(glowTex, 0x5b9bff, 9, new V3(), 0.55), sprite(dotTex, 0xffffff, 1.1, new V3(), 0.9));
  /* Zeus and Apollo: two rack towers on lit pads, drawn with their drive lights on. */
  const hostTex = (accent, emissive) =>
    tex(256, 512, (g, w, h) => {
      g.fillStyle = emissive ? "#000" : "#161c2b";
      g.fillRect(0, 0, w, h);
      const U = 16,
        uh = h / U;
      for (let u = 0; u < U; u++) {
        const y = u * uh;
        if (!emissive) {
          g.fillStyle = u % 2 ? "#273149" : "#20283d";
          g.fillRect(10, y + 2, w - 20, uh - 4);
          g.fillStyle = "rgba(0,0,0,.6)";
          g.fillRect(10, y + uh - 3, w - 20, 2);
          g.fillStyle = "rgba(150,175,230,.14)";
          g.fillRect(10, y + 2, w - 20, 1);
          for (let x = 104; x < w - 22; x += 7) {
            g.fillStyle = "rgba(0,0,0,.5)";
            g.fillRect(x, y + 9, 3, uh - 18);
          }
        } else {
          const n = 2 + ((rnd() * 3) | 0);
          for (let k = 0; k < n; k++) {
            g.fillStyle = rnd() < 0.16 ? "#ffb454" : rnd() < 0.5 ? "#7fe3b0" : accent;
            g.fillRect(20 + k * 13, y + uh / 2 - 3, 8, 6);
          }
          g.fillStyle = accent;
          g.globalAlpha = 0.45 + rnd() * 0.55;
          g.fillRect(66, y + uh / 2 - 1.5, 26, 3);
          g.globalAlpha = 1;
        }
      }
      if (emissive) {
        g.fillStyle = accent;
        g.fillRect(0, 0, 5, h);
        g.fillRect(w - 5, 0, 5, h);
        g.fillRect(0, 0, w, 6);
        g.fillRect(0, h - 6, w, 6);
      }
    });
  const host = (accentHex, css, pos) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    hostsG.add(g);
    const side = new THREE.MeshStandardMaterial({
      map: hostTex(css, false),
      emissiveMap: hostTex(css, true),
      emissive: 0xffffff,
      emissiveIntensity: 1.5,
      metalness: 0.45,
      roughness: 0.42,
    });
    const capM = new THREE.MeshStandardMaterial({
      color: 0x1a2133,
      emissive: accentHex,
      emissiveIntensity: 0.25,
      metalness: 0.4,
      roughness: 0.5,
    });
    const geo = new THREE.BoxGeometry(1.5, 2.7, 1.5);
    const tower = new THREE.Mesh(geo, [side, side, capM, capM, side, side]);
    g.add(tower);
    g.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.55, toneMapped: false }),
      ),
    );
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.06, 48),
      new THREE.MeshStandardMaterial({ color: 0x141a28, metalness: 0.5, roughness: 0.4 }),
    );
    pad.position.y = -1.42;
    g.add(pad);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.022, 6, 72),
      new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -1.39;
    g.add(rim);
    hostsG.add(sprite(glowTex, accentHex, 8, pos, 0.34));
    return { g, side };
  };
  const zeus = host(0xffd58a, "#ffd58a", Z),
    apollo = host(0x9abeff, "#9abeff", A);
  const laneNodes = {};
  for (const id of ["workhorse", "synthesis", "research"]) {
    const g = new THREE.Group();
    g.position.copy(LANES[id]);
    lanesG.add(g);
    g.add(
      new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.62, 0),
        new THREE.MeshBasicMaterial({ color: 0x9abeff, wireframe: true, toneMapped: false }),
      ),
    );
    g.add(
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24),
        new THREE.MeshBasicMaterial({ color: 0xe6efff, toneMapped: false }),
      ),
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.012, 6, 64),
      new THREE.MeshBasicMaterial({ color: 0x5b83d6, toneMapped: false }),
    );
    g.add(ring);
    const h = sprite(glowTex, 0x5b9bff, 4, LANES[id], 0.3);
    lanesG.add(h);
    laneNodes[id] = { m: g, h, ring };
  }
  const holdRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.07, 8, 80),
    new THREE.MeshBasicMaterial({ color: 0xff3d55, transparent: true, opacity: 0, toneMapped: false }),
  );
  holdRing.position.copy(H);
  lanesG.add(holdRing);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x5b83d6, transparent: true, opacity: 0.3 });
  junction.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([S, H]), wireMat));
  hostsG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([H, Z, H, A]), wireMat));
  lanesG.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([H, LANES.workhorse, H, LANES.synthesis, H, LANES.research]),
      wireMat,
    ),
  );
  const NP = 46,
    flowPos = new Float32Array(NP * 3),
    flowCol = new Float32Array(NP * 3);
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute("position", new THREE.BufferAttribute(flowPos, 3));
  flowGeo.setAttribute("color", new THREE.BufferAttribute(flowCol, 3));
  junction.add(
    new THREE.Points(
      flowGeo,
      new THREE.PointsMaterial({
        size: 0.62,
        map: dotTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    ),
  );
  const laneT = LANES.workhorse.clone(),
    _a = new V3(),
    _b = new V3();
  /* One request sent from the page: a gold packet on the same round trip the drawing shows, and the host it lands on. */
  const sendDot = sprite(glowTex, 0xffd58a, 2.6, S, 0),
    sendCore = sprite(dotTex, 0xfff4dc, 0.9, S, 0),
    hostLit = { zeus: sprite(glowTex, 0xffd58a, 9, Z, 0), apollo: sprite(glowTex, 0xffd58a, 9, A, 0) },
    hermesLit = sprite(glowTex, 0xffd58a, 9, H, 0);
  junction.add(sendDot, sendCore, hostLit.zeus, hostLit.apollo, hermesLit);
  function paintSend(ease) {
    const k = state.send,
      host = state.sendHost === "apollo" ? "apollo" : "zeus",
      at = host === "zeus" ? Z : A,
      [leg, u] = k > 0 ? sendLeg(k) : [-1, 0],
      e = smooth(u);
    if (leg === 0) _a.lerpVectors(S, H, e);
    else if (leg === 2) {
      _a.lerpVectors(H, at, e);
      _a.y += Math.sin(e * Math.PI) * 0.7;
    } else if (leg === 4) {
      _a.lerpVectors(at, S, e);
      _a.y += Math.sin(e * Math.PI) * (host === "zeus" ? 3.4 : -3.4);
    }
    const flying = leg === 0 || leg === 2 || leg === 4;
    // It fades in beside the camera, like the rest of the stream, so it never fills the view on its way home.
    const near = flying ? smooth(clamp((_a.distanceTo(camera.position) - 8) / 14, 0, 1)) : 0;
    if (flying) {
      sendDot.position.copy(_a);
      sendCore.position.copy(_a);
    }
    sendDot.material.opacity = 0.95 * near;
    sendCore.material.opacity = near;
    for (const [id, lit] of Object.entries(hostLit)) {
      const want = id === host && (leg === 3 || (leg === 2 && u > 0.85)) ? 0.9 : 0;
      lit.material.opacity += (want - lit.material.opacity) * ease;
    }
    hermesLit.material.opacity += ((leg === 1 ? 0.9 : 0) - hermesLit.material.opacity) * ease;
  }
  let flowClock = 0;
  function paintFlow(dt, live) {
    flowClock += dt * 0.32;
    const lanesMode = state.p > 3.5,
      hold = lanesMode && state.lane === "hold",
      ease = live ? 0.12 : 1;
    hostsG.visible = !lanesMode;
    lanesG.visible = lanesMode;
    laneT.lerp(LANES[state.lane] || LANES.workhorse, live ? 1 - Math.exp(-3.2 * dt) : 1);
    for (let i = 0; i < NP; i++) {
      const u = (flowClock + i / NP) % 1;
      if (u < 0.42) _a.lerpVectors(S, H, u / 0.42);
      else {
        const v = (u - 0.42) / 0.58;
        if (hold) {
          const ang = i * 0.7 + flowClock * 5;
          _a.set(H.x + Math.cos(ang) * 2.6, H.y + Math.sin(ang) * 2.6, H.z + Math.sin(ang * 2) * 0.3);
        } else {
          _b.copy(lanesMode ? laneT : i % 2 ? Z : A);
          _a.lerpVectors(H, _b, v);
          _a.y += Math.sin(v * Math.PI) * 0.7;
        }
      }
      flowPos.set([_a.x, _a.y, _a.z], i * 3);
      // A packet that starts beside the camera fades in, so the stream never fills the view.
      const k = smooth(clamp((_a.distanceTo(camera.position) - 8) / 14, 0, 1));
      flowCol.set(hold && u >= 0.42 ? [k, 0.3 * k, 0.38 * k] : [0.8 * k, 0.9 * k, k], i * 3);
    }
    flowGeo.attributes.position.needsUpdate = true;
    flowGeo.attributes.color.needsUpdate = true;
    paintSend(ease);
    holdRing.material.opacity += ((hold ? 0.95 : 0) - holdRing.material.opacity) * ease;
    for (const [id, n] of Object.entries(laneNodes)) {
      const on = lanesMode && state.lane === id;
      n.h.material.opacity += ((on ? 0.95 : 0.25) - n.h.material.opacity) * ease;
      n.m.scale.setScalar(n.m.scale.x + ((on ? 1.7 : 1) - n.m.scale.x) * ease);
    }
  }

  /* ---- warp streaks ride with the camera ---- */
  const NS = 360,
    stPos = new Float32Array(NS * 6),
    stSeed = [];
  for (let i = 0; i < NS; i++) {
    const a = rnd() * Math.PI * 2,
      r = 5 + rnd() * 60;
    stSeed.push([Math.cos(a) * r, Math.sin(a) * r, -rnd() * 280]);
  }
  const stGeo = new THREE.BufferGeometry();
  stGeo.setAttribute("position", new THREE.BufferAttribute(stPos, 3));
  const stMat = new THREE.LineBasicMaterial({
    color: 0xcfe0ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const streaks = new THREE.LineSegments(stGeo, stMat);
  streaks.frustumCulled = false;
  streaks.visible = false;
  camera.add(streaks);
  const WHITE = new THREE.Color(0xffffff);
  function paintStreaks(dt, warp) {
    if (warp < 0.01) {
      streaks.visible = false;
      return;
    }
    streaks.visible = true;
    stMat.opacity = clamp(warp, 0, 1) * 0.85;
    const len = 0.4 + warp * 60,
      speed = 40 + warp * 900;
    for (let i = 0; i < NS; i++) {
      const s = stSeed[i];
      s[2] += speed * dt;
      if (s[2] > 12) s[2] -= 292;
      stPos.set([s[0], s[1], s[2], s[0], s[1], s[2] - len], i * 6);
    }
    stGeo.attributes.position.needsUpdate = true;
  }

  const shootGeo = new THREE.BufferGeometry();
  shootGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
  const shootMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const shoot = new THREE.Line(shootGeo, shootMat);
  shoot.frustumCulled = false;
  camera.add(shoot);
  const shootA = new V3(),
    shootD = new V3();
  let shootWait = 2.5,
    shootLife = 0;
  function paintShoot(dt) {
    shootWait -= dt;
    if (shootWait < 0 && shootLife <= 0) {
      shootWait = 4 + rnd() * 7;
      shootLife = 1;
      shootA.set((rnd() - 0.5) * 260, 30 + rnd() * 70, -320);
      shootD.set((rnd() < 0.5 ? -1 : 1) * (70 + rnd() * 80), -30 - rnd() * 40, 0);
    }
    if (shootLife > 0) {
      shootLife -= dt * 1.5;
      const k = 1 - shootLife,
        kt = Math.max(0, k - 0.16),
        a = shootGeo.attributes.position.array;
      a[0] = shootA.x + shootD.x * k;
      a[1] = shootA.y + shootD.y * k;
      a[2] = shootA.z;
      a[3] = shootA.x + shootD.x * kt;
      a[4] = shootA.y + shootD.y * kt;
      a[5] = shootA.z;
      shootGeo.attributes.position.needsUpdate = true;
      shootMat.opacity = Math.max(0, Math.sin(clamp(shootLife, 0, 1) * Math.PI)) * 0.9;
    } else shootMat.opacity = 0;
  }
  let lastZ = null;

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
    FOV = 42,
    stacked = false,
    sceneRight = innerWidth,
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
   * On a stacked page each station opens with a window of sky for its model, and the model lives in that window: it
   * comes up the screen with it, rests while the heading is at the top, and leaves with it when the page moves on. It
   * never waits behind the words. `ride` is how far down the screen the sky sits, in screens, read from the scroll.
   * `winTop` and `winTall` are the window that is on the screen now, in pixels: labels and worlds keep inside it.
   */
  let ride = 0,
    viewH = 1,
    winTop = 0,
    winTall = 0,
    /** @type {number[]} */
    winH = [];
  function rideAt() {
    if (!stacked) return 0;
    const tops = state.tops,
      y = state.y,
      n = tops.length - 1;
    let i = 0;
    while (i < n && y >= tops[i + 1]) i++;
    // The next station's window counts from the moment it comes into view; until then the window is this station's.
    const k = i < n && tops[i + 1] - y < viewH * 1.05 ? i + 1 : i;
    winTop = tops[k] - y;
    winTall = k ? (winH[k] || viewH * 0.33) + viewH * 0.04 : Math.min(viewH * 0.37, heroDocTop - 14);
    // The flight out through the gate has the whole first screen: the gate does not ride.
    if (!i) return 0;
    const gone = (winH[i] || viewH * 0.33) / viewH + 0.05,
      leave = Math.max((tops[i] - y) / viewH, -gone);
    if (i === n) return leave;
    const arrive = Math.min((tops[i + 1] - y) / viewH, 1.05);
    // Between the two, with neither window on the screen, the sky crosses from one to the other unseen.
    const a = tops[i] + gone * viewH,
      b = tops[i + 1] - 1.05 * viewH,
      lo = Math.min(a, b),
      hi = Math.max(a, b) + 1;
    return mix(leave, arrive, smooth(clamp((y - lo) / (hi - lo), 0, 1)));
  }
  /* On a stacked page a world shows only while it stands inside the window, clear of the heading below it. */
  const outsideWindow = (y, rpx) => y + rpx * 0.8 > winTop + winTall - viewH * 0.03 || y + rpx < winTop;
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
    cam.off[1] = mix(OFF[i][1], OFF[i + 1][1], e) + ride;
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
   * when it asks for a softer step the sky is redrawn at that sharpness, and it does not climb back.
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
    viewH = Math.max(1, h);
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
    stacked = state.mode === "phone" || state.mode === "tablet";
    FOV = state.mode === "phone" ? 60 : state.mode === "tablet" ? 50 : 42;
    if (stacked)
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
    WAY[2].look.set(13, stacked ? 4.2 : 1.5, -84);
    // On a stacked page the worlds are seen from farther back, so all four and the far gate fit their window of sky.
    if (state.mode === "phone") WAY[2].pos.set(-3.66, 0.15, -26.9);
    else if (stacked) WAY[2].pos.set(-6.04, -0.42, -18.7);
    else WAY[2].pos.set(-1, 0.8, -36);
    // How tall each station's window is, for the labels that belong in it.
    winH = stacked ? $$("main .station").map((el) => parseFloat(getComputedStyle(el).paddingTop) || 0) : [];
    WAY[4].look.set(stacked ? 3.4 : 5.2, 2.9, -135);
    const tanV = Math.tan(rad(FOV / 2));
    WAY[0].pos.copy(HERO_DIR).multiplyScalar(R1 / (tanV * frac * camera.aspect));
    WAY[6].pos.copy(DOUG_DIR).multiplyScalar(R1 / (tanV * frac * (state.mode === "phone" ? 0.7 : 0.5) * camera.aspect));
    for (const el of Object.values(anchorEls)) el._w = 0;
    survey();
    dirty = true;
  }

  /* ---- the hoop turns under a drag: it coasts, then settles back exactly where the record put its lights ---- */
  const TAU = Math.PI * 2;
  let spinAngle = 0,
    spinVel = 0,
    spinHeld = false;
  const spinOff = () => spinAngle - Math.round(spinAngle / TAU) * TAU;
  function paintSpin(dt, live) {
    if (!live) {
      spinAngle = 0;
      spinVel = 0;
    } else if (!spinHeld) {
      spinVel *= Math.exp(-1.5 * dt);
      spinAngle += spinVel * dt;
      if (Math.abs(spinVel) < 0.6) {
        const rest = Math.round(spinAngle / TAU) * TAU;
        spinAngle += (rest - spinAngle) * (1 - Math.exp(-3.4 * dt));
        if (Math.abs(rest - spinAngle) < 0.0006 && Math.abs(spinVel) < 0.02) {
          spinAngle = 0;
          spinVel = 0;
        }
      }
    }
    gate.rotation.z = spinAngle;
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
    dirty = true;
  }
  function behindWords(x, y, rpx) {
    if (stacked) return outsideWindow(y, rpx);
    // beside a column a world keeps a small margin
    const e = rpx + 12;
    if (state.mode === "wide" && x + e > sceneRight + 24) return true;
    const yy = y + state.y;
    for (const k of keep) if (x + e > k[0] && x - e < k[2] && yy + e > k[1] && yy - e < k[3]) return true;
    return false;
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
      lo = stacked ? Math.max(70, winTop + 6) : 70,
      hi = stacked ? winTop + winTall : h - 30;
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
      top = Math.max(y0 - pad, hudH + readoutH + (stacked ? 18 : 22)),
      floor = stacked ? heroDocTop - state.y - 12 : h - 10,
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

  /* ---- a knock on the gate, a press on the heart ---- */
  const raycaster = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    touchLast = new THREE.Vector2(9, 9),
    touch = gateFilm.uniforms.uTouch.value;
  let touchIdle = 9;
  function pick(clientX, clientY) {
    ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(proxy, false)[0];
    return hit ? Math.atan2(hit.point.y, hit.point.x) : null;
  }
  /* Where a pointer falls on the plane of the hoop, as an angle about its axis: a drag reads this to turn it. */
  const gatePlane = new THREE.Plane(new V3(0, 0, 1), 0);
  function angleAt(clientX, clientY) {
    ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.ray.intersectPlane(gatePlane, _v) ? Math.atan2(_v.y, _v.x) : null;
  }
  function pickHeart(clientX, clientY) {
    if (!heart.visible || camera.position.length() < 6) return false;
    _v.set(0, 0, 0).project(camera);
    if (_v.z > 1) return false;
    const x = (_v.x * 0.5 + 0.5) * innerWidth,
      y = (-_v.y * 0.5 + 0.5) * innerHeight;
    _l.set(0, 1.1, 0).project(camera);
    const reach = Math.max(30, Math.abs((-_l.y * 0.5 + 0.5) * innerHeight - y));
    return Math.hypot(clientX - x, clientY - y) < reach;
  }

  /* Which light is under the pointer: a bay, a hatch or a rim beacon, and whether the record lit it. */
  /** @type {[string, { count: number, at: import("three").Vector3[] }, Set<number>][]} */
  const LIGHT_SETS = [
    ["bays", bays, DARK_BAYS],
    ["hatches", hatches, DARK_HATCHES],
    ["beacons", beacons, DARK_BEACONS],
  ];
  const _n = new V3();
  function setHot(found) {
    const set = found ? found.set : null,
      i = found ? found.i : -1;
    if (hot.set !== set || hot.i !== i) {
      hot.set = set;
      hot.i = i;
      dirty = true;
    }
    return found;
  }
  /* On a stacked page the ring shows only in its window of sky, so only a light inside the window can be met. */
  const inWindow = (y) => !stacked || (y > winTop && y < winTop + winTall);
  function pickLight(clientX, clientY) {
    if (Math.abs(spinOff()) > 0.03 || state.jump > 0.05 || !inWindow(clientY)) return setHot(null);
    const w = innerWidth,
      h = innerHeight;
    let best = null,
      bestD = 1e9;
    for (const [name, set, darkSet] of LIGHT_SETS)
      for (let i = 0; i < set.count; i++) {
        const at = set.at[i];
        // a light on the far side of the hoop faces away from the camera
        if (_n.set(at.x, at.y, 0).dot(_l.subVectors(camera.position, at)) <= 0) continue;
        _v.copy(at).project(camera);
        if (_v.z > 1) continue;
        const x = (_v.x * 0.5 + 0.5) * w,
          y = (-_v.y * 0.5 + 0.5) * h,
          d = Math.hypot(clientX - x, clientY - y);
        if (d < bestD) {
          bestD = d;
          best = { set: name, i, of: set.count, lit: !darkSet.has(i), x, y };
        }
      }
    if (!best) return setHot(null);
    // reach follows how large the lights look from here: generous close up, forgiving from far away
    const list = LIGHT_SETS.find(([name]) => name === best.set)[1].at,
      next = list[best.i + 1] || list[best.i - 1];
    _v.copy(next).project(camera);
    const pitch = Math.hypot((_v.x * 0.5 + 0.5) * w - best.x, (-_v.y * 0.5 + 0.5) * h - best.y);
    return setHot(bestD < clamp(pitch * 0.8, 12, 46) ? best : null);
  }

  /* ---- one frame ---- */
  let dirty = true,
    resting = false,
    clockT = 0,
    warpScroll = 0,
    shown = false,
    bootT = 0,
    turn = 0,
    spin = 0;
  function update(dt, live) {
    if (!live && !dirty) return;
    dirty = false;
    if (live) clockT += dt;
    const t = clockT,
      im = state.improb;
    if (live) {
      bootT += dt;
      spin += dt * im;
    } else bootT = 99;
    const boot = clamp((bootT - 0.5) / 2.6, 0, 1);
    state.boot = boot;
    paintSpin(dt, live);
    // Without motion the sky holds the frame it has, and that includes where it sits on the screen.
    const rideNow = rideAt();
    if (live) ride = rideNow;
    // On a stacked page the sky shows only in a station's window. With no window on the screen there is nothing to
    // draw, so nothing is drawn: the page scrolls on its own until the next window comes into view.
    const unseen =
      stacked &&
      shown &&
      state.jump === 0 &&
      state.improbK === 0 &&
      (winTop > viewH || winTop + winTall < 0) &&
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
    camAt(state.p);
    _f.subVectors(cam.look, cam.pos).normalize();
    _r.crossVectors(_f, UP).normalize();
    _u.crossVectors(_r, _f);
    const reach = clamp(cam.pos.distanceTo(cam.look) * 0.02, 0.25, 1.6) * (live ? 1 : 0);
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
      wd.show += ((at && behindWords(at[0], at[1], at[2]) ? 0 : 1) - wd.show) * (live ? Math.min(1, dt * 6) : 1);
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
        if (shipWait < 0 && boot >= 1 && state.jump === 0 && im === 0 && (state.p < 0.55 || state.p > 4.7)) {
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
    renderer.render(scene, camera);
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
  // Where the browser can compile in parallel, every material is compiled once, off the first frames, so a station's
  // objects do not stall the scroll the first time they draw.
  if (renderer.compileAsync && renderer.extensions.has("KHR_parallel_shader_compile"))
    renderer.compileAsync(scene, camera).catch(() => {});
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
      spinHeld = on;
      if (on) spinVel = 0;
    },
    spinBy(angle, dt) {
      spinAngle += angle;
      if (dt > 0) spinVel = clamp(spinVel * 0.55 + (angle / dt) * 0.45, -16, 16);
      dirty = true;
    },
    spinning: () => Math.abs(spinOff()) > 0.03 || Math.abs(spinVel) > 0.05,
    dirty() {
      dirty = true;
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
