// What lies behind everything: the dome, the stars, the dust, the sun, the nebula and the two lights of the scene.

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-paint.js").buildPaint>} paint
 */
export function buildBackdrop(kit, paint) {
  const { THREE, V3, rnd, renderer, scene, small } = kit;
  const { dotTex, cloudTex, flareTex } = paint;
  /* ---- shader pieces shared by the nebula and the worlds ---- */
  // The lattice behind the noise is worked out here, once, and read by the graphics card as a texture. Worked out inside
  // the program, as it used to be, the same noise took Windows graphics drivers seconds to prepare on a first visit,
  // and the page stood still while they did. The first octaves land on the same lattice, so the sky looks the same.
  const LATTICE = 64;
  const noiseTex = (() => {
    const f = Math.fround,
      data = new Uint8Array(LATTICE ** 3),
      ax = [0.1, 0.2, 0.3].map((add) =>
        Float32Array.from({ length: LATTICE }, (_, n) => {
          const i = n < LATTICE - 8 ? n : n - LATTICE,
            v = f(f(i * f(0.3183099)) + f(add));
          return f(f(v - Math.floor(v)) * 17);
        }),
      );
    for (let z = 0, n = 0; z < LATTICE; z++)
      for (let y = 0; y < LATTICE; y++)
        for (let x = 0; x < LATTICE; x++, n++) {
          const a = ax[0][x],
            b = ax[1][y],
            c = ax[2][z],
            v = f(f(f(a * b) * c) * f(f(a + b) + c));
          data[n] = Math.round((v - Math.floor(v)) * 255);
        }
    const tex = new THREE.Data3DTexture(data, LATTICE, LATTICE, LATTICE);
    tex.format = THREE.RedFormat;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    return tex;
  })();
  const NOISE3 = `
uniform highp sampler3D uNoise;
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return texture(uNoise,(i+f+.5)/${LATTICE}.).r;}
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
          uniforms: { uPole: { value: BAND }, uNoise: { value: noiseTex } },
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
  return { NOISE3, noiseTex, domeMat, dome, starsFar, starsBright, starsBand, sprite, neb, NEB_BASE, TINT, DOME_TINT };
}
