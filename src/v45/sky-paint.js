// Every texture in the sky is drawn here at boot, on a canvas. The page requests no image for its sky.

/**
 * @param {import("./sky-kit.js").Kit} kit
 */
export function buildPaint(kit) {
  const { THREE, rnd, small } = kit;
  /* ---- textures, all drawn at boot: no image requests ---- */
  const tex = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const radial = (stops) => (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => grd.addColorStop(o, c));
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  };
  const dotTex = tex(
    64,
    64,
    radial([
      [0, "rgba(255,255,255,1)"],
      [0.3, "rgba(255,255,255,.6)"],
      [1, "rgba(255,255,255,0)"],
    ]),
  );
  const glowTex = tex(
    256,
    256,
    radial([
      [0, "rgba(255,255,255,.9)"],
      [0.18, "rgba(255,255,255,.35)"],
      [0.5, "rgba(255,255,255,.08)"],
      [1, "rgba(255,255,255,0)"],
    ]),
  );
  const cloudTex = tex(
    256,
    256,
    radial([
      [0, "rgba(255,255,255,.55)"],
      [0.45, "rgba(255,255,255,.16)"],
      [1, "rgba(255,255,255,0)"],
    ]),
  );
  const flareTex = tex(512, 512, (g, w, h) => {
    radial([
      [0, "rgba(255,255,255,1)"],
      [0.035, "rgba(255,250,240,.95)"],
      [0.09, "rgba(190,215,255,.4)"],
      [0.3, "rgba(120,160,255,.09)"],
      [1, "rgba(120,160,255,0)"],
    ])(g, w, h);
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, "rgba(160,190,255,0)");
    s.addColorStop(0.5, "rgba(235,242,255,.85)");
    s.addColorStop(1, "rgba(160,190,255,0)");
    g.globalCompositeOperation = "lighter";
    g.fillStyle = s;
    g.fillRect(0, h / 2 - 2, w, 4);
    g.globalAlpha = 0.35;
    g.fillRect(0, h / 2 - 7, w, 14);
    g.globalAlpha = 1;
  });
  const panelTex = tex(2048, 256, (g, w, h) => {
    g.fillStyle = "#2a3346";
    g.fillRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const pw = 18 + rnd() * 46,
        s = (46 + rnd() * 42) | 0;
      g.fillStyle = `rgb(${s},${s + 6},${s + 15})`;
      g.fillRect(x, 0, pw, h);
      g.fillStyle = "rgba(3,5,9,.9)";
      g.fillRect(x, 0, 1.5, h);
      x += pw;
    }
    for (const y of [h * 0.16, h * 0.5, h * 0.84]) {
      g.fillStyle = "rgba(3,5,9,.85)";
      g.fillRect(0, y, w, 2);
      g.fillStyle = "rgba(170,190,230,.1)";
      g.fillRect(0, y + 2, w, 1);
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
    }
  });
  panelTex.wrapS = THREE.RepeatWrapping;
  /* The outer wall's own lights: two edge strips and sparse pairs of small windows. The arc that carries the
     fleet bays is left dark here, so every light inside it means something. */
  const outerEm = tex(2048, 256, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 40) {
      g.fillStyle = "rgba(120,165,255,.9)";
      g.fillRect(x, 9, 26, 3);
      g.fillRect(x + 12, h - 12, 26, 3);
    }
    for (let i = 0; i < 170; i++) {
      const u = rnd();
      if (u > 0.84 || u < 0.05) continue;
      const x = u * w,
        y = rnd() < 0.5 ? h * 0.3 : h * 0.68;
      g.fillStyle = `rgba(214,226,255,${0.35 + rnd() * 0.4})`;
      g.fillRect(x, y, 4, 8);
      g.fillRect(x + 7, y, 4, 8);
    }
  });
  const innerEm = tex(2048, 128, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    const band = g.createLinearGradient(0, 0, 0, h);
    band.addColorStop(0, "rgba(60,110,255,0)");
    band.addColorStop(0.5, "rgba(70,125,255,.4)");
    band.addColorStop(1, "rgba(60,110,255,0)");
    g.fillStyle = band;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 54) {
      g.fillStyle = "#dce9ff";
      g.fillRect(x, h / 2 - 3, 34, 6);
    }
  });
  /* The gate's faces are drawn in the round: panels between the two rims, with a lit line on each rim. */
  const CAPN = small ? 1024 : 2048;
  const capDraw = (emissive) => (g, w) => {
    const c = w / 2,
      ro = c - 1,
      ri = c * (9.4 / 10.6);
    g.fillStyle = emissive ? "#000" : "#39445a";
    g.fillRect(0, 0, w, w);
    if (!emissive) {
      for (let i = 0; i < 132; i++) {
        const a0 = (i / 132) * Math.PI * 2,
          a1 = ((i + 1) / 132) * Math.PI * 2,
          sh = (58 + rnd() * 46) | 0;
        g.fillStyle = `rgb(${sh},${sh + 7},${sh + 17})`;
        g.beginPath();
        g.arc(c, c, ro, a0, a1);
        g.arc(c, c, ri, a1, a0, true);
        g.closePath();
        g.fill();
        g.strokeStyle = "rgba(4,6,10,.85)";
        g.lineWidth = w / 900;
        g.stroke();
      }
      g.strokeStyle = "rgba(4,6,10,.8)";
      g.lineWidth = w / 600;
      g.beginPath();
      g.arc(c, c, (ro + ri) / 2, 0, Math.PI * 2);
      g.stroke();
    }
    g.lineWidth = w / 380;
    g.strokeStyle = emissive ? "rgba(150,190,255,1)" : "rgba(205,220,250,.9)";
    for (const r of [ri + w / 300, ro - w / 300]) {
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.stroke();
    }
    if (emissive)
      for (let i = 0; i < 66; i++) {
        const a = (i / 66) * Math.PI * 2 + 0.02,
          r = (ro + ri) / 2;
        g.fillStyle = i % 11 === 0 ? "rgba(255,90,110,.95)" : "rgba(215,228,255,.8)";
        g.fillRect(c + Math.cos(a) * r - w / 900, c + Math.sin(a) * r - w / 900, w / 450, w / 450);
      }
  };
  return { tex, dotTex, glowTex, cloudTex, flareTex, panelTex, outerEm, innerEm, CAPN, capDraw };
}
