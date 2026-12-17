// The lights on the gate's wall are the record: one bay for each container, one hatch for each virtual machine and
// one beacon for each verified snapshot. The record decides how many are dark, never which guest.
import { clamp, mix, state, darkSlots, BAY_ORDER, HATCH_ORDER } from "./util.js";

/**
 * @param {import("./sky.js").SkyOptions} opts
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-paint.js").buildPaint>} paint
 * @param {ReturnType<typeof import("./sky-ring.js").buildRing>} ring
 */
export function buildFleet(opts, kit, paint, ring) {
  const { REC } = opts;
  const { THREE, V3, rad } = kit;
  const { glowTex } = paint;
  const { R1, gate, matOuter } = ring;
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
  /*
   * What the lit bays wear. Empty, they are the record's own warm white. A guest layer (sky.js, dress) may hand over
   * a colour for each lit bay; a dark bay is never dressed, so the record stays readable under any dressing.
   */
  /** @type {{ bay: null | ((into: import("three").Color, i: number, t: number) => import("three").Color) }} */
  const dress = { bay: null };
  const colA = new THREE.Color(),
    colB = new THREE.Color(),
    colC = new THREE.Color(),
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
      const lamp = lit && dress.bay ? dress.bay(colC, i, t) : WARM;
      bays.core.setColorAt(i, party(colA.copy(lit ? lamp : DARK).multiplyScalar(lit ? boost * on : 1), i, bays.count));
      bays.halo.setColorAt(
        i,
        party(
          colA
            .copy(lit ? lamp : REDGLOW)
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
  return { TH0, onWall, bays, hatches, beacons, DARK_BAYS, DARK_HATCHES, DARK_BEACONS, hot, dress, paintFleet };
}
