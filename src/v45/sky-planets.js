// The four worlds and the far gate a visitor flies through to reach one.

/**
 * @param {import("./sky.js").SkyOptions} opts
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-paint.js").buildPaint>} paint
 * @param {ReturnType<typeof import("./sky-backdrop.js").buildBackdrop>} backdrop
 * @param {ReturnType<typeof import("./sky-ring.js").buildRing>} ring
 */
export function buildPlanets(opts, kit, paint, backdrop, ring) {
  const { WORLDS } = opts;
  const { THREE, V3, rad, scene, small } = kit;
  const { glowTex } = paint;
  const { NOISE3, sprite } = backdrop;
  const { membraneMat } = ring;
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
    // `px` is where the world stood on the screen last frame, for the lead it is judged with in flight.
    worlds[id] = { grp, body, air, halo, ring, color, r, hot: 0, show: 1, mat, px: undefined };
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
  const FAR_IDLE = new THREE.Color(0x41618f),
    farColor = new THREE.Color(0x41618f),
    BG = new THREE.Color(0x04060b),
    bgTint = new THREE.Color();
  return { FG, JDIR, worlds, far, farMat, farOuter, farHalo, farFilm, FAR_R, FAR_IDLE, farColor, BG, bgTint };
}
