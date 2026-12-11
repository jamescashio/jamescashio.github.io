// Speed and luck: the streaks of a jump, and the occasional shooting star.
import { clamp } from "./util.js";

/**
 * @param {import("./sky-kit.js").Kit} kit
 */
export function buildStreaks(kit) {
  const { THREE, V3, rnd, camera } = kit;
  /* ---- warp streaks ride with the camera ---- */
  const NS = 360,
    stPos = new Float32Array(NS * 6),
    /** @type {number[][]} */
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
  /** @param {number} dt @param {number} warp */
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
  /** @param {number} dt */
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
  return { stMat, WHITE, paintStreaks, shootMat, paintShoot };
}
