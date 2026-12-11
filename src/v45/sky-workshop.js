// The workshop and the helm share these models: Hermes, the two hosts, the lanes between them, the packets that flow
// along the lanes, and the one gold packet of Send a request.
import { clamp, smooth, state, sendLeg } from "./util.js";

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-paint.js").buildPaint>} paint
 * @param {ReturnType<typeof import("./sky-backdrop.js").buildBackdrop>} backdrop
 */
export function buildWorkshop(kit, paint, backdrop) {
  const { THREE, V3, rnd, scene, camera } = kit;
  const { tex, dotTex, glowTex } = paint;
  const { sprite } = backdrop;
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
  return { H, Z, A, LANES, junction, hermesSpin, gimA, gimB, zeus, apollo, laneNodes, holdRing, paintFlow };
}
