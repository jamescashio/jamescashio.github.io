// The cloak: the gate arrives unseen, bending the stars behind it, then shows itself. The hull dissolves in along a
// field of noise; wherever it is still hidden, a second pass redraws what is already on the screen, bent by the hull's
// own shape. The second pass runs only while something is hidden, so a settled sky costs exactly what it did before.
import { state, clamp, smooth } from "./util.js";

const NOISE = `
float cH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float cN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),
mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cloakField(vec3 p){return clamp(cN(p*.42)*.66+cN(p*1.7+4.)*.26+cN(p*5.+9.)*.08,0.,.995);}
`;

/** Seconds the gate stays hidden on arrival, and how long it takes to show itself. */
export const HIDDEN = 1.5;
export const REVEAL = 2.1;

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-ring.js").buildRing>} ring
 */
export function buildCloak(kit, ring) {
  const { THREE, renderer, camera } = kit;
  const { gate, matOuter, matInner, gateFilm } = ring;
  /** @type {any[]} */
  const parts = gate.children;
  const hulls = parts.filter((m) => m.isMesh && m.material.isMeshStandardMaterial);
  // The gate's light is dimmed and never hidden: a light that comes or goes changes every lit program in the sky, and
  // the browser would stop to prepare them all again in the middle of the reveal.
  const rest = parts.filter((m) => !hulls.includes(m) && m !== ring.proxy && !m.isLight);
  const uCloak = { value: 0 },
    uTime = { value: 0 },
    uRes = { value: new THREE.Vector2(1, 1) };
  // The hull itself: hidden where the field is under the cloak, with a bright seam where it is coming through.
  for (const mat of new Set([matOuter, matInner, ...hulls.map((m) => m.material)])) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCloak = uCloak;
      shader.vertexShader = `varying vec3 vCloak;\n${shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvCloak=position;")}`;
      shader.fragmentShader = `varying vec3 vCloak;uniform float uCloak;\n${NOISE}\n${shader.fragmentShader
        .replace("void main() {", "void main() {\nfloat cf=cloakField(vCloak);if(uCloak>0.&&cf<uCloak)discard;")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\nif(uCloak>0.)totalEmissiveRadiance+=vec3(.45,.78,1.)*3.4*(1.-smoothstep(0.,.07,cf-uCloak));",
        )}`;
    };
    mat.customProgramCacheKey = () => "cashio-cloak-46";
    mat.needsUpdate = true;
  }
  const behind = new THREE.FramebufferTexture(4, 4);
  behind.minFilter = behind.magFilter = THREE.LinearFilter;
  const bend = (side) =>
    new THREE.ShaderMaterial({
      side,
      toneMapped: false,
      uniforms: { uCloak, uTime, uRes, uBehind: { value: null } },
      vertexShader:
        "varying vec3 vCloak;varying vec3 vN;varying vec3 vV;void main(){vCloak=position;vec4 e=modelViewMatrix*vec4(position,1.);vV=normalize(-e.xyz);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}",
      fragmentShader: `uniform float uCloak;uniform float uTime;uniform vec2 uRes;uniform sampler2D uBehind;varying vec3 vCloak;varying vec3 vN;varying vec3 vV;${NOISE}
void main(){
  float f=cloakField(vCloak);if(f>=uCloak)discard;
  vec3 n=normalize(gl_FrontFacing?vN:-vN);
  float ndv=abs(dot(n,vV)),rim=pow(1.-ndv,2.4);
  float w=cN(vCloak*1.3+vec3(0.,0.,uTime*.7))-.5;
  vec2 uv=gl_FragCoord.xy/uRes,o=n.xy*(.03+.075*rim)+vec2(w,-w)*.022;
  vec3 c=vec3(texture2D(uBehind,uv-o*1.18).r,texture2D(uBehind,uv-o).g,texture2D(uBehind,uv-o*.84).b);
  float seam=1.-smoothstep(0.,.05,uCloak-f);
  float sweep=pow(.5+.5*sin(atan(vCloak.z+vCloak.y,vCloak.x)*2.+uTime*1.6),18.);
  c+=vec3(.2,.42,.8)*(rim*.24+sweep*.16)+vec3(.45,.78,1.)*seam*(1.-step(.999,uCloak))*.9;
  gl_FragColor=vec4(c,1.);
}`,
    });
  const veil = new THREE.Scene(),
    turn = new THREE.Group();
  veil.add(turn);
  for (const m of hulls) {
    const ghost = new THREE.Mesh(m.geometry, bend(m.material.side));
    ghost.material.uniforms.uBehind.value = behind;
    ghost.position.copy(m.position);
    ghost.rotation.copy(m.rotation);
    turn.add(ghost);
  }
  const size = new THREE.Vector2();
  let k = 0,
    from = 0,
    aimAt = 0,
    clock = 1;
  /** Head for hidden (1) or seen (0), over REVEAL seconds. */
  function go(to) {
    from = k;
    aimAt = to;
    clock = 0;
  }
  const glows = rest.filter((m) => m.isSprite && m !== ring.knockA && m !== ring.knockB);
  const glowBase = glows.map((m) => m.material.opacity);
  return {
    /** The bent redraw's own scene, so its programs can be prepared with the rest. */
    scene: veil,
    go,
    /** Start hidden, for an arrival at the gate. */
    hide() {
      k = from = aimAt = 1;
      clock = 1;
    },
    get k() {
      return k;
    },
    /** Before the scene is drawn: how hidden the gate is now. */
    before(dt, live, t) {
      if (!live) {
        k = aimAt;
        clock = 1;
      } else if (clock < 1) {
        clock = Math.min(1, clock + dt / REVEAL);
        k = from + (aimAt - from) * smooth(clock);
      }
      uCloak.value = k;
      uTime.value = t;
      state.cloak = k;
      const seen = clamp(1 - k * 1.25, 0, 1);
      for (const m of rest) if (m !== ring.heart) m.visible = seen > 0.02;
      glows.forEach((m, i) => (m.material.opacity = glowBase[i] * seen));
      gateFilm.uniforms.uOpen.value *= seen;
      if (seen < 0.6) ring.heart.visible = false;
      ring.gateLight.intensity *= seen;
    },
    /** After it: redraw what is on the screen, bent, where the hull is hidden. */
    after() {
      if (k <= 0.001) return;
      renderer.getDrawingBufferSize(size);
      if (behind.image.width !== size.x || behind.image.height !== size.y) {
        behind.image.width = size.x;
        behind.image.height = size.y;
        behind.dispose();
        behind.needsUpdate = true;
      }
      uRes.value.copy(size);
      renderer.copyFramebufferToTexture(behind);
      turn.rotation.z = gate.rotation.z;
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(veil, camera);
      renderer.autoClear = clear;
    },
  };
}
