// The sky's kit: the renderer, the scene, the camera, the seeded dice every part rolls, and the few values that change
// while the page runs and are read by more than one part. Without WebGL there is no kit, and the page keeps its still.
import { $ } from "./util.js";

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export async function buildKit() {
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
  const view = {};
  return { stage, canvas, THREE, V3, rad, rnd, renderer, scene, camera, small, view };
}
