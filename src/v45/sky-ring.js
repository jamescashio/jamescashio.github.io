// The transit gate: its hull, the membrane across it, the light it casts, and the heart at its center.

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-paint.js").buildPaint>} paint
 * @param {ReturnType<typeof import("./sky-backdrop.js").buildBackdrop>} backdrop
 */
export function buildRing(kit, paint, backdrop) {
  const { THREE, V3, scene } = kit;
  const { tex, dotTex, glowTex, panelTex, outerEm, innerEm, CAPN, capDraw } = paint;
  const { sprite } = backdrop;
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
  /** @type {(r: number, mat: import("three").Material) => import("three").Mesh} */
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
  /** @param {import("three").Vector3} color */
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
  return {
    R0,
    R1,
    D,
    gate,
    matOuter,
    matInner,
    membraneMat,
    gateFilm,
    gateLight,
    knockA,
    knockB,
    proxy,
    heart,
    heartGlow,
    heartCore,
    heartMat,
    heartA,
    heartB,
  };
}
