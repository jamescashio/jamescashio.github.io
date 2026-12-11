// The ship that passes through the gate, and the trail it leaves.

/**
 * @param {import("./sky-kit.js").Kit} kit
 * @param {ReturnType<typeof import("./sky-paint.js").buildPaint>} paint
 * @param {ReturnType<typeof import("./sky-backdrop.js").buildBackdrop>} backdrop
 */
export function buildTraffic(kit, paint, backdrop) {
  const { THREE, V3, scene } = kit;
  const { dotTex, glowTex } = paint;
  const { sprite } = backdrop;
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
  return { ship, lane, TR, trPos, trGeo, trail };
}
