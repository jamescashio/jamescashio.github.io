/* Bit: the site's own glass icosahedron, drawn the way the live site draws it. Shared by the front door and the four rooms. */
const mix = (a, b, k) => a + (b - a) * k;
const PHI = (1 + Math.sqrt(5)) / 2;
const BV = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
].map((v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
});
const BF = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
];
const BLIGHT = (() => {
  const v = [-0.45, 0.7, 0.55],
    l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
})();
export function drawBit(ctx, size, t, look, sparks = []) {
  ctx.clearRect(0, 0, size, size);
  const c = size / 2;
  const breathe = 1 + Math.sin(t * 1.7) * 0.022;
  const r = size * 0.335 * breathe * (1 + look.pop * 0.13);
  const ay = look.angle + look.gazeX * 0.45;
  const ax = 0.46 + Math.sin(t * 0.5) * 0.16 - look.gazeY * 0.38;
  const [cy, sy, cx, sx] = [Math.cos(ay), Math.sin(ay), Math.cos(ax), Math.sin(ax)];
  const rot = (v) => {
    const x1 = v[0] * cy + v[2] * sy,
      z1 = -v[0] * sy + v[2] * cy;
    return [x1, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx];
  };
  const P = BV.map(rot);
  const held = look.held;
  const gold = look.gold || 0;
  const core = [
    mix(mix(53, 255, held), 255, gold),
    mix(mix(120, 61, held), 176, gold),
    mix(mix(255, 85, held), 56, gold),
  ].map(Math.round);
  const edge = [
    mix(mix(170, 255, held), 255, gold),
    mix(mix(205, 138, held), 228, gold),
    mix(mix(255, 157, held), 170, gold),
  ].map(Math.round);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
  const halo = ctx.createRadialGradient(c, c, 0, c, c, size * 0.5);
  halo.addColorStop(0, `rgba(${core},${0.3 + look.glow * 0.35 + pulse * 0.06})`);
  halo.addColorStop(0.55, `rgba(${core},${0.08 + look.glow * 0.1})`);
  halo.addColorStop(1, `rgba(${core},0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);
  const tilt = -0.42 + look.gazeX * 0.22 + look.think * Math.sin(t * 3.1) * 0.4;
  const rx = size * 0.47,
    ry = size * 0.135;
  const ring = (from, to, alpha) => {
    ctx.beginPath();
    ctx.ellipse(c, c, rx, ry, tilt, from, to);
    ctx.strokeStyle = `rgba(${edge},${alpha})`;
    ctx.lineWidth = Math.max(1, size / 80);
    ctx.stroke();
  };
  const moonAt = look.moon;
  const onRing = (at) => {
    const mx = Math.cos(at) * rx,
      my = Math.sin(at) * ry;
    return [c + mx * Math.cos(tilt) - my * Math.sin(tilt), c + mx * Math.sin(tilt) + my * Math.cos(tilt)];
  };
  const moon = (front) => {
    for (let i = 7; i >= 1; i--) {
      const at = moonAt - i * 0.085;
      if (Math.sin(at) > 0 !== front) continue;
      const [wx, wy] = onRing(at);
      ctx.beginPath();
      ctx.arc(wx, wy, size * 0.017 * (1 - i / 9), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,138,157,${(front ? 0.55 : 0.25) * (1 - i / 8)})`;
      ctx.fill();
    }
    if (Math.sin(moonAt) > 0 !== front) return;
    const [x, y] = onRing(moonAt);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 0.075);
    glow.addColorStop(0, `rgba(255,120,140,${front ? 0.95 : 0.45})`);
    glow.addColorStop(1, "rgba(255,61,85,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - size * 0.08, y - size * 0.08, size * 0.16, size * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, size * (front ? 0.026 : 0.02), 0, Math.PI * 2);
    ctx.fillStyle = front ? "#fff" : "rgba(255,200,208,0.7)";
    ctx.fill();
  };
  const second = (from, to, alpha) => {
    if (look.think < 0.02) return;
    ctx.beginPath();
    ctx.ellipse(c, c, rx * 0.92, ry * 1.15, tilt + 1.25, from, to);
    ctx.strokeStyle = `rgba(${edge},${alpha * look.think})`;
    ctx.lineWidth = Math.max(0.75, size / 110);
    ctx.stroke();
  };
  second(Math.PI, Math.PI * 2, 0.22);
  ring(Math.PI, Math.PI * 2, 0.28);
  moon(false);
  const open = look.open * 0.2;
  const faces = BF.map((f) => {
    const [a, b, d] = [P[f[0]], P[f[1]], P[f[2]]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    const m = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3];
    return { pts: [a, b, d], n: [n[0] / nl, n[1] / nl, n[2] / nl], m };
  }).sort((p, q) => p.m[2] - q.m[2]);
  const trace = (face) => {
    ctx.beginPath();
    face.pts.forEach((p, k) => {
      const x = c + (p[0] + face.m[0] * open) * r,
        y = c - (p[1] + face.m[1] * open) * r;
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(0.75, size / 120);
  for (const face of faces) {
    if (face.n[2] >= 0) continue;
    trace(face);
    ctx.fillStyle = `rgba(${Math.round(core[0] * 0.35)},${Math.round(core[1] * 0.45)},${Math.round(core[2] * 0.5)},0.42)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${edge},0.22)`;
    ctx.stroke();
  }
  const heart = r * (0.5 + pulse * 0.07 + look.glow * 0.12 + look.open * 0.1 + look.think * 0.06);
  const hx = c + look.gazeX * r * 0.16,
    hy = c + look.gazeY * r * 0.16;
  const awake = 1 - look.blink * 0.8;
  const lit = ctx.createRadialGradient(hx, hy, 0, hx, hy, heart);
  lit.addColorStop(0, `rgba(255,255,255,${0.98 * awake})`);
  lit.addColorStop(0.3, `rgba(${core},${0.9 * awake})`);
  lit.addColorStop(1, `rgba(${core},0)`);
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.arc(hx, hy, heart, 0, Math.PI * 2);
  ctx.fill();
  for (const face of faces) {
    if (face.n[2] < 0) continue;
    const diffuse = Math.max(0, face.n[0] * BLIGHT[0] + face.n[1] * BLIGHT[1] + face.n[2] * BLIGHT[2]);
    const half = [BLIGHT[0], BLIGHT[1], BLIGHT[2] + 1],
      hl = Math.hypot(half[0], half[1], half[2]);
    const shine = Math.max(0, (face.n[0] * half[0] + face.n[1] * half[1] + face.n[2] * half[2]) / hl) ** 26;
    const k = Math.min(1, 0.12 + diffuse * 0.88);
    trace(face);
    ctx.fillStyle = `rgba(${Math.round(mix(64, 240, k))},${Math.round(mix(78, 244, k))},${Math.round(mix(112, 252, k))},${0.5 + k * 0.34})`;
    ctx.fill();
    if (shine > 0.02) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, shine)})`;
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(${edge},${0.55 + face.n[2] * 0.4})`;
    ctx.stroke();
  }
  for (const p of P) {
    if (p[2] < 0.25) continue;
    ctx.beginPath();
    ctx.arc(c + p[0] * (1 + open) * r, c - p[1] * (1 + open) * r, Math.max(0.8, size / 105), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${0.35 + p[2] * 0.55})`;
    ctx.fill();
  }
  second(0, Math.PI, 0.6);
  ring(0, Math.PI, 0.82);
  moon(true);
  // Bit can wear something: whoever dresses him hands over the drawing, and it goes on over the glass.
  if (look.wear) look.wear(ctx, size, c, r, t, look);
  for (const s of sparks) {
    const x = c + s.x * size,
      y = c + s.y * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - s.vx * size * 0.05, y - s.vy * size * 0.05);
    ctx.strokeStyle = `rgba(${s.life > 0.5 ? "255,255,255" : edge},${Math.min(1, s.life * 1.4)})`;
    ctx.lineWidth = Math.max(1, size / 70) * s.life;
    ctx.lineCap = "round";
    ctx.stroke();
  }
}
