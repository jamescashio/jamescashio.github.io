// What a pointer finds in the sky: the gate, the angle around it, the heart, and the nearest light of the record.
import { clamp, state } from "./util.js";

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-ring.js").buildRing>} ring
 * @param {ReturnType<typeof import("./sky-fleet.js").buildFleet>} fleet
 * @param {ReturnType<typeof import("./sky-lens.js").buildLens>} lens
 */
export function buildPick(kit, ring, fleet, lens) {
  const { THREE, V3, camera, view } = kit;
  const { gateFilm, proxy, heart } = ring;
  const { bays, hatches, beacons, DARK_BAYS, DARK_HATCHES, DARK_BEACONS, hot } = fleet;
  const { _l, spinOff, _v } = lens;
  /* ---- a knock on the gate, a press on the heart ---- */
  const raycaster = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    touchLast = new THREE.Vector2(9, 9),
    touch = gateFilm.uniforms.uTouch.value;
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
      view.dirty = true;
    }
    return found;
  }
  /* On a stacked page the ring shows only in its window of sky, so only a light inside the window can be met. */
  const inWindow = (y) => !view.stacked || (y > view.winTop && y < view.winTop + view.winTall);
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
  return { raycaster, ndc, touchLast, touch, pick, angleAt, pickHeart, LIGHT_SETS, _n, setHot, inWindow, pickLight };
}
