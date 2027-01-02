// The twelve visitors: who they are, what the page says about each, and how each one is built. Real machines and one
// old joke, drawn here from plain shapes, so nothing is fetched and nobody's film is borrowed. Every ship points along
// +z and is a single mesh with its colors in its points, so a visit costs the sky two draws.
import { TeapotGeometry } from "three/examples/jsm/geometries/TeapotGeometry.js";

/**
 * `size` is its length as a share of the view. What does not fly nose first has a `pose`, as the visitor sees it (how far
 * its top leans toward them, which way it faces, and its roll), and a `drift`, how fast it turns on its own axis.
 * @type {{ id: string, name: string, line: string, size: number, drift?: number, pose?: number[] }[]}
 */
export const VISITORS = [
  {
    id: "shuttle",
    name: "Space Shuttle",
    line: "Flew 135 times. The biggest glider anybody ever loved.",
    size: 0.3,
  },
  {
    id: "convertible",
    name: "A red convertible",
    line: "Launched in 2018 with a driver in a suit. The odometer has given up.",
    size: 0.25,
    drift: 0.3,
    pose: [0.42, -2.3, 0.16],
  },
  {
    id: "voyager",
    name: "Voyager 1",
    line: "Left in 1977. Nothing of ours has gone farther, and it took a record collection.",
    size: 0.36,
    drift: 0.17,
    pose: [0.5, 0.3, 0.2],
  },
  {
    id: "blackbird",
    name: "SR-71 Blackbird",
    line: "It was not built for up here. Nobody has had the nerve to tell it.",
    size: 0.34,
  },
  {
    id: "webb",
    name: "James Webb Space Telescope",
    line: "Eighteen gold mirrors, about a million miles (1.5 million km) from home. Wave.",
    size: 0.3,
    drift: 0.16,
    pose: [0.3, -0.7, 0.08],
  },
  {
    id: "teapot",
    name: "A teapot",
    line: "Bertrand Russell said nobody could prove there was no teapot out here. Sorry, Bertrand.",
    size: 0.2,
    drift: 0.42,
    pose: [0.4, 1.2, 0.16],
  },
  {
    id: "apollo",
    name: "Apollo, lander attached",
    line: "Nine crews went to the Moon with less memory than one picture on this page.",
    size: 0.28,
  },
  {
    id: "sputnik",
    name: "Sputnik 1",
    line: "Beeped for three weeks in 1957 and changed everything. Some alerts matter.",
    size: 0.26,
    drift: 0.3,
    pose: [0.25, 2.2, 0.5],
  },
  {
    id: "station",
    name: "International Space Station",
    line: "Sixteen sunrises a day, and somebody still has to fix the toilet.",
    size: 0.4,
    drift: 0.12,
    pose: [0.62, 0.45, 0.16],
  },
  {
    id: "x1",
    name: "Bell X-1",
    line: "Chuck Yeager took it past the speed of sound in 1947, with two broken ribs.",
    size: 0.26,
  },
  {
    id: "hubble",
    name: "Hubble Space Telescope",
    line: "Needed glasses for its first three years. Who among us.",
    size: 0.28,
    drift: 0.2,
    pose: [0.3, 0.9, 0.3],
  },
  {
    id: "bronte",
    name: "Bronte, from my own NX Lab",
    line: "None of my aircraft has ever left the ground. You did not see this.",
    size: 0.32,
  },
];

const WHITE = 0xf1f3f7,
  SILVER = 0xc3c9d4,
  STEEL = 0x8b93a3,
  INK = 0x22262f,
  GOLD = 0xffbf3c,
  FOIL = 0xc98d34,
  RED = 0xe02436,
  BLUE = 0x2f6bea,
  ORANGE = 0xf2761a;

/**
 * A yard for building one ship: shapes go in with a color and a place, and come out as two meshes' worth of triangles,
 * one lit by the sun and one that glows by itself.
 * @param {typeof import("three")} THREE
 */
function yard(THREE) {
  const solid = { pos: [], nor: [], col: [] },
    lit = { pos: [], nor: [], col: [] };
  const m = new THREE.Matrix4(),
    nm = new THREE.Matrix3(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3(),
    c = new THREE.Color();
  /**
   * @param {any} geo @param {number | ((x: number, y: number, z: number, n: any) => number)} color
   * @param {{ at?: number[], turn?: number[], size?: number | number[], glow?: boolean, both?: boolean }} [how] `both` adds its mirror image
   */
  function add(geo, color, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, glow = false, both = false } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const s = Array.isArray(size) ? size : [size, size, size];
    m.compose(
      v.set(at[0], at[1], at[2]).clone(),
      q.setFromEuler(e.set(turn[0], turn[1], turn[2])),
      new THREE.Vector3(s[0], s[1], s[2]),
    );
    nm.getNormalMatrix(m);
    const to = glow ? lit : solid,
      P = g.attributes.position,
      N = g.attributes.normal;
    for (const side of both ? [1, -1] : [1])
      for (let i = 0; i < P.count; i++) {
        // A mirrored triangle is read the other way round, so its face still looks outward.
        const k = side === 1 ? i : i - (i % 3) + [0, 2, 1][i % 3];
        v.fromBufferAttribute(P, k).applyMatrix4(m);
        const n = new THREE.Vector3().fromBufferAttribute(N, k).applyMatrix3(nm).normalize();
        to.pos.push(v.x * side, v.y, v.z);
        to.nor.push(n.x * side, n.y, n.z);
        c.set(typeof color === "function" ? color(v.x, v.y, v.z, n) : color);
        to.col.push(c.r, c.g, c.b);
      }
  }
  /** A body of rounded sections, from tail to nose: [z, half width, half height, height of its middle, squareness]. */
  function loft(rows, color, seg = 28, how = {}) {
    const pos = [],
      idx = [];
    for (const [z, w, h, y = 0, sq = 2] of rows)
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2,
          x = Math.cos(a),
          u = Math.sin(a);
        pos.push(Math.sign(x) * Math.abs(x) ** (2 / sq) * w, y + Math.sign(u) * Math.abs(u) ** (2 / sq) * h, z);
      }
    for (let r = 0; r < rows.length - 1; r++)
      for (let i = 0; i < seg; i++) {
        const a = r * seg + i,
          b = r * seg + ((i + 1) % seg);
        idx.push(a, b, a + seg, b, b + seg, a + seg);
      }
    for (const [row, flip] of [
      [0, true],
      [rows.length - 1, false],
    ])
      for (let i = 1; i < seg - 1; i++) {
        const o = /** @type {number} */ (row) * seg;
        idx.push(...(flip ? [o, o + i + 1, o + i] : [o, o + i, o + i + 1]));
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, color, how);
  }
  const cut = (pts) => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return s;
  };
  /** A flat plate seen from above, as [x, z] points. */
  const plate = (pts, thick, color, how) =>
    add(new THREE.ExtrudeGeometry(cut(pts), { depth: thick, bevelEnabled: false }).rotateX(Math.PI / 2), color, how);
  /** A fin seen from the side, as [z, y] points. */
  const fin = (pts, thick, color, how) =>
    add(
      new THREE.ExtrudeGeometry(cut(pts), { depth: thick, bevelEnabled: false })
        .translate(0, 0, -thick / 2)
        .rotateY(-Math.PI / 2),
      color,
      how,
    );
  const box = (w, h, d, color, how) => add(new THREE.BoxGeometry(w, h, d), color, how);
  /** A round bar along z, from radius `a` at the back to `b` at the front. */
  const rod = (a, b, len, color, how, seg = 20, open = false) =>
    add(new THREE.CylinderGeometry(b, a, len, seg, 1, open).rotateX(Math.PI / 2), color, how);
  const ball = (r, color, how) => add(new THREE.SphereGeometry(r, 24, 16), color, how);
  /** A thin bar between two points. */
  const strut = (a, b, r, color, how = {}) => {
    const from = new THREE.Vector3(...a),
      to = new THREE.Vector3(...b),
      g = new THREE.CylinderGeometry(r, r, from.distanceTo(to), 6).rotateX(Math.PI / 2);
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        from.clone().add(to).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), to.clone().sub(from).normalize()),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    add(g, color, how);
  };
  function launch() {
    const make = ({ pos, nor, col }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      return g;
    };
    const a = make(solid),
      b = make(lit);
    // Whatever it was drawn at, it leaves the yard one unit long and centered.
    a.computeBoundingBox();
    const size = a.boundingBox.getSize(new THREE.Vector3()),
      mid = a.boundingBox.getCenter(new THREE.Vector3()),
      k = 1 / Math.max(size.x, size.y, size.z);
    for (const g of [a, b]) g.translate(-mid.x, -mid.y, -mid.z).scale(k, k, k);
    return { solid: a, lit: b };
  }
  return { THREE, add, loft, plate, fin, box, rod, ball, strut, launch };
}

/** Four round flames in a row, the second and third smaller: the diamonds in a fast exhaust. */
function burner(y, x, h, z, r) {
  y.rod(r * 0.3, r * 0.95, 0.03, 0xffe2b0, { at: [x, h, z], glow: true });
  for (let i = 0; i < 4; i++)
    y.rod(r * 0.05, r * (0.62 - i * 0.12), 0.05, [0xffc873, 0xff9a4a, 0xff7a3a, 0xc95030][i], {
      at: [x, h, z - 0.045 - i * 0.05],
      glow: true,
    });
}

/** @type {Record<string, (y: ReturnType<typeof yard>) => void>} */
const BUILD = {
  shuttle(y) {
    const tiles = (x, h, z, n) => (n.y < -0.3 ? INK : z > 0.455 ? 0x3a3d45 : WHITE);
    y.loft(
      [
        [-0.44, 0.1, 0.1, 0],
        [-0.3, 0.1, 0.1, 0, 2.5],
        [0.18, 0.096, 0.096, 0, 2.5],
        [0.3, 0.09, 0.092, 0],
        [0.37, 0.078, 0.076, -0.01],
        [0.43, 0.058, 0.052, -0.022],
        [0.475, 0.034, 0.03, -0.032],
        [0.5, 0.006, 0.006, -0.036],
      ],
      tiles,
    );
    const wing = [
      [0.07, 0.25],
      [0.15, -0.02],
      [0.4, -0.27],
      [0.41, -0.35],
      [0.07, -0.4],
    ];
    y.plate(wing, 0.012, WHITE, { at: [0, -0.052, 0], both: true });
    y.plate(wing, 0.014, INK, { at: [0, -0.064, 0], both: true });
    y.strut([0.15, -0.062, -0.02], [0.405, -0.062, -0.275], 0.012, 0x4a4e58, { both: true });
    y.fin(
      [
        [-0.27, 0.08],
        [-0.45, 0.33],
        [-0.55, 0.33],
        [-0.48, 0.08],
      ],
      0.018,
      WHITE,
    );
    y.fin(
      [
        [-0.435, 0.09],
        [-0.535, 0.32],
        [-0.56, 0.32],
        [-0.5, 0.09],
      ],
      0.022,
      0x4a4e58,
    );
    y.loft(
      [
        [-0.47, 0.034, 0.036],
        [-0.38, 0.042, 0.042],
        [-0.3, 0.024, 0.022, -0.012],
        [-0.27, 0.004, 0.004, -0.02],
      ],
      WHITE,
      16,
      { at: [0.06, 0.088, 0], both: true },
    );
    for (const [x, h] of [
      [0, 0.055],
      [0.052, -0.02],
      [-0.052, -0.02],
    ]) {
      y.rod(0.038, 0.02, 0.07, 0x5b606c, { at: [x, h, -0.475] }, 18, true);
      y.rod(0.03, 0.012, 0.03, 0x9cc4ff, { at: [x, h, -0.485], glow: true });
    }
    // The flight deck windows, and the seam of the cargo doors with a line of light in it.
    for (const x of [-0.045, -0.016, 0.016, 0.045])
      y.box(0.024, 0.02, 0.012, 0x0b0e14, { at: [x, 0.061 - Math.abs(x) * 0.28, 0.366], turn: [-0.72, x * 6, 0] });
    y.box(0.004, 0.006, 0.42, 0x8d939f, { at: [0, 0.096, -0.02] });
    y.box(0.11, 0.004, 0.005, 0x8d939f, { at: [0, 0.096, 0.19] });
    y.box(0.03, 0.016, 0.002, BLUE, { at: [0.097, 0.03, 0.24], turn: [0, 1.57, 0], both: true });
  },
  convertible(y) {
    const paint = (x, h, z, n) => (h < 0.045 ? 0x1b1c22 : n.y > 0.9 && Math.abs(z) < 0.02 ? 0xff3b4b : RED);
    y.loft(
      [
        [-0.5, 0.15, 0.03, 0.115, 3],
        [-0.46, 0.185, 0.062, 0.11, 3.4],
        [-0.3, 0.205, 0.078, 0.105, 3.2],
        [-0.1, 0.19, 0.066, 0.096, 3.6],
        [0.1, 0.19, 0.064, 0.094, 3.6],
        [0.28, 0.2, 0.06, 0.088, 3],
        [0.42, 0.18, 0.042, 0.078, 2.8],
        [0.5, 0.12, 0.018, 0.07, 2.4],
      ],
      paint,
      36,
    );
    y.box(0.29, 0.05, 0.3, 0x101117, { at: [0, 0.15, -0.09] });
    for (const x of [-0.075, 0.075]) {
      y.box(0.1, 0.1, 0.035, 0x2a2c35, { at: [x, 0.185, -0.2], turn: [-0.18, 0, 0] });
      y.box(0.1, 0.03, 0.11, 0x2a2c35, { at: [x, 0.155, -0.13] });
    }
    y.plate(
      [
        [-0.145, -0.05],
        [-0.16, 0.05],
        [0.16, 0.05],
        [0.145, -0.05],
      ],
      0.006,
      0x5f7f9c,
      { at: [0, 0.195, 0.085], turn: [-0.62, 0, 0] },
    );
    // The driver: a white suit, a dark visor, one arm on the door.
    y.ball(0.042, WHITE, { at: [0.075, 0.262, -0.15] });
    y.ball(0.032, 0x1c2026, { at: [0.075, 0.262, -0.129] });
    y.loft(
      [
        [-0.05, 0.03, 0.02],
        [0, 0.052, 0.034],
        [0.05, 0.044, 0.03],
      ],
      WHITE,
      14,
      { at: [0.075, 0.195, -0.158], turn: [-1.5, 0, 0] },
    );
    y.strut([0.12, 0.215, -0.15], [0.185, 0.178, -0.08], 0.014, WHITE);
    y.strut([0.185, 0.178, -0.08], [0.19, 0.172, 0], 0.013, WHITE);
    y.strut([0.04, 0.21, -0.14], [0.06, 0.2, 0.01], 0.013, WHITE);
    for (const z of [-0.3, 0.3]) {
      y.add(new y.THREE.CylinderGeometry(0.078, 0.078, 0.05, 26).rotateZ(Math.PI / 2), 0x15161b, {
        at: [0.19, 0.055, z],
        both: true,
      });
      y.add(new y.THREE.CylinderGeometry(0.05, 0.05, 0.054, 12).rotateZ(Math.PI / 2), SILVER, {
        at: [0.191, 0.055, z],
        both: true,
      });
    }
    y.box(0.055, 0.012, 0.01, 0xfff3d6, { at: [0.11, 0.088, 0.462], turn: [0, 0.5, 0], glow: true, both: true });
    y.box(0.09, 0.014, 0.008, 0xff2b3d, { at: [0.1, 0.13, -0.498], glow: true, both: true });
  },
  voyager(y) {
    const { THREE } = y,
      bowl = Array.from({ length: 13 }, (_, i) => new THREE.Vector2((i / 12) * 0.25, (i / 12) ** 2 * 0.085));
    y.add(new THREE.LatheGeometry(bowl, 44), WHITE, { at: [0, 0.06, 0] });
    y.add(new THREE.TorusGeometry(0.25, 0.005, 6, 44).rotateX(Math.PI / 2), SILVER, { at: [0, 0.145, 0] });
    y.add(new THREE.ConeGeometry(0.035, 0.05, 16), SILVER, { at: [0, 0.2, 0], turn: [Math.PI, 0, 0] });
    for (const a of [0.5, 2.6, 4.7])
      y.strut(
        [Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17],
        [Math.cos(a) * 0.02, 0.21, Math.sin(a) * 0.02],
        0.003,
        SILVER,
      );
    y.add(new THREE.CylinderGeometry(0.105, 0.105, 0.065, 10), 0x2c2f38, { at: [0, 0.012, 0] });
    y.add(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 10), FOIL, { at: [0, -0.034, 0] });
    // The record, gold side out.
    y.add(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 26).rotateX(Math.PI / 2), GOLD, { at: [0.02, 0.012, 0.106] });
    y.add(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12).rotateX(Math.PI / 2), 0xfff0c0, {
      at: [0.02, 0.012, 0.107],
      glow: true,
    });
    y.strut([0.1, -0.01, 0], [0.66, -0.04, -0.08], 0.0055, SILVER);
    for (let i = 0; i < 9; i++)
      y.box(0.004, 0.022, 0.022, STEEL, { at: [0.15 + i * 0.056, -0.0127 - i * 0.003, -0.007 - i * 0.008] });
    y.strut([-0.1, -0.02, 0], [-0.4, -0.09, 0.02], 0.005, STEEL);
    for (let i = 0; i < 3; i++)
      y.add(new THREE.CylinderGeometry(0.026, 0.026, 0.075, 12).rotateZ(Math.PI / 2 + 0.23), 0x3b3f4a, {
        at: [-0.24 - i * 0.082, -0.052 - i * 0.019, 0.01],
      });
    y.strut([0, -0.02, -0.1], [0.04, -0.06, -0.3], 0.006, STEEL);
    y.box(0.07, 0.04, 0.05, SILVER, { at: [0.045, -0.06, -0.31] });
    y.rod(0.013, 0.013, 0.06, INK, { at: [0.03, -0.085, -0.32], turn: [0.7, 0.4, 0] });
    y.strut([0.06, -0.03, 0.06], [0.28, -0.24, 0.32], 0.0028, SILVER);
    y.strut([-0.06, -0.03, 0.06], [-0.28, -0.24, 0.32], 0.0028, SILVER);
  },
  blackbird(y) {
    const skin = 0x343943;
    y.loft(
      [
        [-0.5, 0.01, 0.01, 0.005],
        [-0.4, 0.034, 0.026, 0.002],
        [-0.2, 0.062, 0.034],
        [0.02, 0.07, 0.036],
        [0.16, 0.064, 0.034],
        [0.3, 0.044, 0.026, 0.002],
        [0.42, 0.02, 0.014, 0.002],
        [0.5, 0.002, 0.002],
      ],
      skin,
      30,
    );
    y.plate(
      [
        [0, 0.44],
        [0.04, 0.34],
        [0.075, 0.18],
        [0.09, -0.02],
        [0.27, -0.27],
        [0.268, -0.345],
        [0.03, -0.42],
        [0, -0.42],
      ],
      0.009,
      0x3d434e,
      { at: [0, 0.0045, 0], both: true },
    );
    y.rod(0.036, 0.032, 0.36, skin, { at: [0.158, 0.004, -0.23], both: true }, 24);
    y.rod(0.032, 0.001, 0.12, 0x2b2f38, { at: [0.158, 0.004, 0.005], both: true }, 20);
    y.fin(
      [
        [-0.2, 0.03],
        [-0.3, 0.145],
        [-0.395, 0.145],
        [-0.41, 0.03],
      ],
      0.008,
      0x3d434e,
      { at: [0.158, 0, 0], turn: [0, 0, 0.26], both: true },
    );
    y.box(0.03, 0.01, 0.045, 0x5f7f9c, { at: [0, 0.03, 0.295], turn: [0.14, 0, 0] });
    for (const x of [-0.158, 0.158]) burner(y, x, 0.004, -0.415, 0.034);
  },
  webb(y) {
    const { THREE } = y,
      kite = [
        [0, 0.52],
        [0.14, 0.3],
        [0.35, 0.04],
        [0.16, -0.26],
        [0, -0.48],
        [-0.16, -0.26],
        [-0.35, 0.04],
        [-0.14, 0.3],
      ];
    [0xd9d3ea, 0xcabfe0, 0xc0aed0, 0xb79bb8, 0xb58aa0].forEach((c, i) =>
      y.plate(
        kite.map(([x, z]) => [x * (1 - i * 0.035), z * (1 - i * 0.035)]),
        0.003,
        c,
        { at: [0, -0.02 - i * 0.014, 0] },
      ),
    );
    y.box(0.13, 0.05, 0.13, 0xb9bdc8, { at: [0, -0.125, -0.02] });
    y.plate(
      [
        [-0.055, -0.1],
        [-0.055, -0.36],
        [0.055, -0.36],
        [0.055, -0.1],
      ],
      0.006,
      0x26355f,
      { at: [0, -0.13, 0], turn: [-0.15, 0, 0] },
    );
    y.strut([0, -0.02, -0.05], [0, 0.12, -0.06], 0.02, 0x3a3d47);
    const R = 0.052,
      hex = new THREE.CylinderGeometry(R * 0.965, R * 0.965, 0.012, 6).rotateX(Math.PI / 2);
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        if (Math.abs(a + b) > 2 || (!a && !b)) continue;
        const x = R * Math.sqrt(3) * (a + b / 2),
          h = R * 1.5 * b,
          d = Math.hypot(x, h);
        y.add(hex.clone(), (px, py, pz, n) => (n.z > 0.6 ? GOLD : 0x6b5514), {
          at: [x, 0.25 + h, -0.03 + d * d * 0.5],
          turn: [h * 0.5, -x * 0.5, 0],
        });
      }
    y.box(0.2, 0.2, 0.02, 0x23262f, { at: [0, 0.25, -0.055] });
    for (const [x, h] of [
      [0, 0.45],
      [0.17, 0.14],
      [-0.17, 0.14],
    ])
      y.strut([x, h, 0], [0, 0.25, 0.32], 0.0045, 0x2b2f38);
    y.rod(0.026, 0.026, 0.012, GOLD, { at: [0, 0.25, 0.32] });
    y.rod(0.02, 0.014, 0.1, 0x23262f, { at: [0, 0.25, 0.03] });
  },
  teapot(y) {
    const pot = new TeapotGeometry(0.5, 12, true, true, true, false, true);
    pot.rotateY(-Math.PI / 2);
    y.add(pot, (x, h) => (Math.abs(h - 0.02) < 0.05 ? BLUE : Math.abs(h + 0.14) < 0.018 ? RED : WHITE));
  },
  apollo(y) {
    const { THREE } = y;
    y.rod(0.105, 0.05, 0.13, 0x5b606c, { at: [0, 0, -0.455] }, 26, true);
    y.rod(0.04, 0.02, 0.04, 0x9cc4ff, { at: [0, 0, -0.42], glow: true });
    y.rod(
      0.135,
      0.135,
      0.3,
      (x, h) => (Math.floor((Math.atan2(h, x) + 3.2) * 2.55) % 2 ? SILVER : WHITE),
      {
        at: [0, 0, -0.24],
      },
      48,
    );
    for (const z of [-0.385, -0.095]) y.rod(0.137, 0.137, 0.012, 0x6d7482, { at: [0, 0, z] }, 40);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      y.box(0.03, 0.03, 0.05, 0x4c515e, { at: [Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.16], turn: [0, 0, a] });
    }
    y.rod(
      0.133,
      0.034,
      0.12,
      (x, h) => (Math.abs(Math.atan2(h, x) - 1.57) < 0.25 ? 0x3c4250 : 0xdde2ea),
      {
        at: [0, 0, -0.028],
      },
      36,
    );
    y.strut([0.1, -0.09, -0.37], [0.2, -0.2, -0.41], 0.006, STEEL);
    for (const [x, h] of [
      [0.17, -0.19],
      [0.23, -0.19],
      [0.17, -0.25],
      [0.23, -0.25],
    ])
      y.add(new THREE.ConeGeometry(0.03, 0.02, 14, 1, true).rotateX(Math.PI / 2), WHITE, { at: [x, h, -0.4] });
    // The lander, on the nose: a dark, folded cabin and a gold skirt with four legs.
    y.rod(0.04, 0.04, 0.05, 0x3c4250, { at: [0, 0, 0.055] });
    y.add(
      new THREE.DodecahedronGeometry(0.105, 0),
      (x, h, z, n) => (n.y > 0.3 ? 0xa9afbb : n.x > 0 ? 0x565b67 : 0x2f333d),
      {
        at: [0, 0, 0.14],
        size: [1.15, 1, 0.78],
      },
    );
    y.box(0.09, 0.07, 0.09, 0x8b93a3, { at: [0.1, 0.02, 0.15] });
    y.add(
      new THREE.CylinderGeometry(0.15, 0.15, 0.1, 8).rotateX(Math.PI / 2),
      (x, h, z, n) => (n.z > 0.5 ? 0x8a5c1c : Math.abs(n.x) > 0.5 ? FOIL : 0xe0a53e),
      {
        at: [0, 0, 0.275],
      },
    );
    y.rod(0.02, 0.05, 0.06, 0x5b606c, { at: [0, 0, 0.35] }, 18, true);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.0001,
        x = Math.cos(a),
        h = Math.sin(a);
      y.strut([x * 0.14, h * 0.14, 0.24], [x * 0.27, h * 0.27, 0.43], 0.009, 0xe0a53e);
      y.strut([x * 0.12, h * 0.12, 0.32], [x * 0.25, h * 0.25, 0.4], 0.005, FOIL);
      y.rod(0.036, 0.036, 0.008, 0xe0a53e, { at: [x * 0.275, h * 0.275, 0.435] });
    }
  },
  sputnik(y) {
    const { THREE } = y;
    y.add(new THREE.SphereGeometry(0.17, 40, 28), 0xdfe6f2, { at: [0, 0, 0.24] });
    y.add(new THREE.TorusGeometry(0.1715, 0.0035, 6, 48), STEEL, { at: [0, 0, 0.24] });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      y.box(0.01, 0.01, 0.01, STEEL, { at: [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.256] });
    }
    for (const [x, h] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      y.strut([x * 0.1, h * 0.1, 0.33], [x * 0.33, h * 0.33, -0.56], 0.0058, SILVER);
      y.rod(0.014, 0.01, 0.05, STEEL, { at: [x * 0.105, h * 0.105, 0.31], turn: [h * 0.25, -x * 0.25, 0] });
    }
    y.ball(0.02, 0xff5060, { at: [0, 0, 0.405], glow: true });
  },
  station(y) {
    const wing = (x, z) => {
      for (const o of [-0.021, 0.021])
        y.plate(
          [
            [x + o - 0.018, z * 0.06],
            [x + o - 0.018, z * 0.36],
            [x + o + 0.018, z * 0.36],
            [x + o + 0.018, z * 0.06],
          ],
          0.004,
          (px, py, pz) => (Math.floor(Math.abs(pz) * 46) % 2 ? 0xc07c30 : 0x8a5420),
          {},
        );
      y.strut([x, 0, z * 0.02], [x, 0, z * 0.37], 0.004, SILVER);
    };
    for (const x of [0.46, 0.345]) for (const s of [1, -1]) for (const z of [1, -1]) wing(x * s, z);
    y.box(1, 0.026, 0.026, SILVER);
    for (let i = 0; i < 26; i++) y.box(0.006, 0.032, 0.032, STEEL, { at: [-0.49 + i * 0.0392, 0, 0] });
    y.rod(0.03, 0.03, 0.3, WHITE, { at: [0, -0.045, 0.06] });
    y.rod(0.028, 0.028, 0.24, 0xd9dde6, { at: [0, -0.045, -0.2] });
    for (const z of [-0.33, -0.08, 0.09, 0.21]) y.rod(0.034, 0.034, 0.014, STEEL, { at: [0, -0.045, z] });
    y.add(new y.THREE.CylinderGeometry(0.028, 0.028, 0.26, 20).rotateZ(Math.PI / 2), WHITE, { at: [0, -0.045, 0.17] });
    y.add(new y.THREE.CylinderGeometry(0.024, 0.024, 0.1, 18), WHITE, { at: [0, -0.11, 0.02] });
    for (const x of [0.11, -0.11])
      y.plate(
        [
          [x - 0.03, -0.05],
          [x - 0.03, -0.24],
          [x + 0.03, -0.24],
          [x + 0.03, -0.05],
        ],
        0.004,
        WHITE,
        { at: [0, 0.01, 0] },
      );
    y.plate(
      [
        [-0.17, -0.26],
        [-0.17, -0.3],
        [0.17, -0.3],
        [0.17, -0.26],
      ],
      0.004,
      0x2b4a8c,
      { at: [0, -0.045, 0] },
    );
    for (const x of [-0.5, 0.5]) y.ball(0.007, x < 0 ? 0xff4656 : 0x5bff9a, { at: [x, 0, 0], glow: true });
  },
  x1(y) {
    y.loft(
      [
        [-0.48, 0.022, 0.024, 0.006],
        [-0.36, 0.046, 0.048, 0.004],
        [-0.16, 0.07, 0.072],
        [0.1, 0.074, 0.075],
        [0.28, 0.06, 0.06],
        [0.4, 0.036, 0.036],
        [0.47, 0.014, 0.014],
        [0.5, 0.002, 0.002],
      ],
      ORANGE,
      30,
    );
    y.plate(
      [
        [0.04, 0.1],
        [0.43, 0.055],
        [0.43, -0.015],
        [0.04, -0.06],
      ],
      0.012,
      ORANGE,
      { at: [0, 0.006, 0], both: true },
    );
    y.plate(
      [
        [0, -0.36],
        [0.17, -0.395],
        [0.17, -0.44],
        [0, -0.455],
      ],
      0.009,
      ORANGE,
      { at: [0, 0.1, 0], both: true },
    );
    y.fin(
      [
        [-0.2, 0.05],
        [-0.36, 0.19],
        [-0.46, 0.19],
        [-0.48, 0.02],
      ],
      0.011,
      ORANGE,
    );
    y.strut([0, 0, 0.49], [0, 0, 0.6], 0.003, SILVER);
    y.loft(
      [
        [0.16, 0.002, 0.002, 0.07],
        [0.2, 0.034, 0.014, 0.062],
        [0.28, 0.032, 0.014, 0.053],
        [0.33, 0.002, 0.002, 0.045],
      ],
      0x223044,
      16,
    );
    y.add(new y.THREE.CylinderGeometry(0.026, 0.026, 0.004, 22).rotateZ(Math.PI / 2), BLUE, {
      at: [0.0735, 0.01, -0.02],
      both: true,
    });
    y.add(new y.THREE.CylinderGeometry(0.011, 0.011, 0.005, 5).rotateZ(Math.PI / 2), WHITE, {
      at: [0.0742, 0.01, -0.02],
      both: true,
    });
    for (const [x, h] of [
      [0.009, 0.015],
      [-0.009, 0.015],
      [0.009, -0.003],
      [-0.009, -0.003],
    ])
      y.rod(0.002, 0.008, 0.13, 0xffc27a, { at: [x, h, -0.545], glow: true });
  },
  hubble(y) {
    const foil = (x, h, z) => (Math.abs((z * 9) % 1) < 0.08 ? 0x8b93a3 : 0xd6dbe4);
    y.rod(0.105, 0.105, 0.5, foil, { at: [0, 0, 0.14] }, 36, true);
    y.rod(0.138, 0.138, 0.3, foil, { at: [0, 0, -0.24] }, 36);
    y.rod(0.138, 0.105, 0.03, SILVER, { at: [0, 0, -0.078] }, 36);
    y.rod(0.1, 0.1, 0.01, 0x0a0c12, { at: [0, 0, 0.34] }, 32);
    y.add(new y.THREE.CylinderGeometry(0.108, 0.108, 0.008, 32).rotateX(Math.PI / 2), 0xe8ecf3, {
      at: [0, 0.13, 0.46],
      turn: [0.95, 0, 0],
    });
    y.box(0.5, 0.01, 0.014, STEEL, { at: [0, 0, 0.06] });
    y.plate(
      [
        [0.16, 0.24],
        [0.33, 0.24],
        [0.33, -0.12],
        [0.16, -0.12],
      ],
      0.006,
      (x, h, z) => (Math.floor(z * 22 + 9) % 2 ? 0x24407e : 0x2f55a4),
      { both: true },
    );
    y.strut([0, 0.1, 0.02], [0, 0.26, 0.02], 0.005, STEEL);
    y.strut([0, -0.1, 0.02], [0, -0.26, 0.02], 0.005, STEEL);
    for (const s of [1, -1])
      y.add(new y.THREE.ConeGeometry(0.04, 0.018, 18, 1, true), WHITE, {
        at: [0, s * 0.265, 0.02],
        turn: [s > 0 ? Math.PI : 0, 0, 0],
      });
    y.strut([0.139, 0.02, -0.14], [0.139, 0.02, -0.34], 0.004, 0xffcf57, { both: true });
  },
  bronte(y) {
    const trim = (x, h, z, n) => (n.y > 0.75 && Math.abs(x) < 0.012 ? BLUE : n.y < -0.55 ? 0x9aa3b4 : WHITE);
    y.loft(
      [
        [-0.44, 0.02, 0.02, 0.004],
        [-0.3, 0.052, 0.04],
        [-0.1, 0.062, 0.046],
        [0.08, 0.05, 0.042],
        [0.24, 0.032, 0.03],
        [0.4, 0.013, 0.012, -0.004],
        [0.5, 0.0015, 0.0015, -0.008],
      ],
      trim,
      28,
    );
    y.loft(
      [
        [0.05, 0.002, 0.002, 0.036],
        [0.1, 0.022, 0.018, 0.034],
        [0.18, 0.02, 0.016, 0.026],
        [0.25, 0.002, 0.002, 0.02],
      ],
      0x26415f,
      16,
    );
    y.plate(
      [
        [0.03, 0.12],
        [0.09, -0.02],
        [0.34, -0.26],
        [0.34, -0.31],
        [0.03, -0.34],
      ],
      0.011,
      (x, h, z, n) => (Math.abs(x) > 0.31 ? RED : n.y < -0.5 ? 0x9aa3b4 : WHITE),
      { at: [0, 0.004, 0], both: true },
    );
    y.rod(0.046, 0.05, 0.26, WHITE, { at: [0.098, -0.022, -0.19], both: true }, 26);
    y.rod(0.044, 0.044, 0.006, INK, { at: [0.098, -0.022, -0.058], both: true }, 26);
    y.rod(0.02, 0.006, 0.03, SILVER, { at: [0.098, -0.022, -0.045], both: true }, 16);
    y.fin(
      [
        [-0.24, 0.02],
        [-0.36, 0.15],
        [-0.43, 0.15],
        [-0.4, 0.02],
      ],
      0.01,
      (x, h) => (h > 0.11 ? RED : WHITE),
      { at: [0.05, 0, 0], turn: [0, 0, -0.4], both: true },
    );
    for (const x of [-0.098, 0.098]) y.rod(0.012, 0.036, 0.07, 0x8fc8ff, { at: [x, -0.022, -0.345], glow: true });
  },
};

/**
 * Build one visitor: its two geometries, one unit long, nose along +z.
 * @param {typeof import("three")} THREE @param {string} id
 */
export function buildVisitor(THREE, id) {
  const y = yard(THREE);
  BUILD[id](y);
  return y.launch();
}
