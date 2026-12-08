import {
  Group, Mesh, Shape, Path, ExtrudeGeometry, CylinderGeometry, PlaneGeometry, BoxGeometry, SphereGeometry, TorusGeometry,
  CircleGeometry, TubeGeometry, CubicBezierCurve3, InstancedMesh, Object3D, Color, Vector2, Vector3,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial, DirectionalLight, PointLight, DoubleSide,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStage, reducedMotion } from "./stage.js";
import { canvasTexture, roundRect } from "./materials.js";

/* ───────── shared materials ───────── */
const M = {
  titanium: () => new MeshPhysicalMaterial({ color: 0x9aa6bd, metalness: 1, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
  graphite: () => new MeshPhysicalMaterial({ color: 0x1a2030, metalness: 0.85, roughness: 0.38, clearcoat: 0.5 }),
  brass: () => new MeshPhysicalMaterial({ color: 0xe2b66a, metalness: 1, roughness: 0.22, clearcoat: 0.6 }),
  steel: () => new MeshPhysicalMaterial({ color: 0xc7d0e0, metalness: 1, roughness: 0.18 }),
  anodized: () => new MeshPhysicalMaterial({ color: 0x2f5bff, metalness: 0.85, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.3 }),
  glass: () => new MeshPhysicalMaterial({
    color: 0xe6eeff, roughness: 0.08, transmission: 1, thickness: 0.5, ior: 1.5, clearcoat: 1,
    attenuationColor: new Color(0x8fb2ff), attenuationDistance: 1.8,
  }),
};
const hdr = (r, g, b) => new MeshBasicMaterial({ color: new Color(r, g, b) });

/* ───────── 01 · App development: a phone running a live UI ───────── */
function buildPhone(mobile) {
  const g = new Group();
  const body = new Mesh(new RoundedBoxGeometry(1.02, 2.08, 0.12, mobile ? 6 : 10, 0.14), M.titanium());
  body.castShadow = true;
  const bezel = new Mesh(new RoundedBoxGeometry(0.98, 2.04, 0.02, 6, 0.12), new MeshPhysicalMaterial({ color: 0x020308, roughness: 0.05, clearcoat: 1 }));
  bezel.position.z = 0.055;
  const W = 460, H = 960;
  let t0 = 0;
  const draw = (c, w, h) => {
    const t = t0;
    c.clearRect(0, 0, w, h);
    roundRect(c, 0, 0, w, h, 52); c.save(); c.clip();
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0b1430"); bg.addColorStop(1, "#05070f");
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = "#e9eefb"; c.font = "600 22px 'Inter Tight Variable', sans-serif"; c.fillText("9:41", 40, 48);
    c.fillStyle = "#020308"; roundRect(c, w / 2 - 60, 18, 120, 34, 17); c.fill();
    c.fillStyle = "rgba(233,238,251,.55)"; c.font = "500 20px 'Inter Tight Variable', sans-serif"; c.fillText("Good morning", 36, 120);
    c.fillStyle = "#fff"; c.font = "700 40px 'Inter Tight Variable', sans-serif"; c.fillText("Your dashboard", 36, 166);
    const card = c.createLinearGradient(36, 200, w - 36, 380); card.addColorStop(0, "#2f6bff"); card.addColorStop(1, "#8a7dff");
    c.fillStyle = card; roundRect(c, 36, 200, w - 72, 190, 28); c.fill();
    c.fillStyle = "rgba(255,255,255,.75)"; c.font = "500 20px 'Inter Tight Variable', sans-serif"; c.fillText("Orders today", 62, 246);
    c.fillStyle = "#fff"; c.font = "700 56px 'Inter Tight Variable', sans-serif"; c.fillText(String(120 + Math.floor(t * 3) % 80), 62, 312);
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 4; c.beginPath();
    for (let i = 0; i <= 40; i++) { const x = 240 + i * 4.6, y = 330 - (Math.sin(i * 0.35 + t * 2) * 18 + i * 1.2); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    for (let r = 0; r < 4; r++) {
      const y = 430 + r * 112;
      c.fillStyle = "rgba(255,255,255,.05)"; roundRect(c, 36, y, w - 72, 92, 22); c.fill();
      c.fillStyle = ["#4ff0b5", "#8fd3ff", "#ffcc66", "#ff7aa8"][r]; roundRect(c, 58, y + 22, 48, 48, 14); c.fill();
      c.fillStyle = "#e9eefb"; c.font = "600 24px 'Inter Tight Variable', sans-serif"; c.fillText(["New order #2041", "Invoice sent", "Stock low: SKU-88", "Customer review"][r], 126, y + 44);
      c.fillStyle = "rgba(233,238,251,.45)"; c.font = "500 18px 'Inter Tight Variable', sans-serif"; c.fillText(["just now", "2 min ago", "8 min ago", "12 min ago"][r], 126, y + 72);
    }
    const p = (Math.sin(t * 1.6) + 1) / 2;
    c.fillStyle = `rgba(47,107,255,${0.25 + p * 0.5})`; roundRect(c, 36, h - 130, w - 72, 86, 43); c.fill();
    c.fillStyle = "#fff"; c.font = "650 26px 'Inter Tight Variable', sans-serif"; c.textAlign = "center"; c.fillText("Create invoice", w / 2, h - 78); c.textAlign = "left";
    c.restore();
  };
  const tex = canvasTexture(W, H, draw);
  const screen = new Mesh(new PlaneGeometry(0.94, 1.96), new MeshBasicMaterial({ map: tex, transparent: true, color: new Color(1.15, 1.15, 1.15) }));
  screen.position.z = 0.067;
  // camera module on the back
  const bump = new Mesh(new RoundedBoxGeometry(0.42, 0.42, 0.05, 4, 0.08), M.titanium());
  bump.position.set(-0.22, 0.74, -0.075);
  const lensMat = new MeshPhysicalMaterial({ color: 0x05060a, metalness: 0.2, roughness: 0.02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6 });
  [[-0.3, 0.82], [-0.14, 0.66]].forEach(([x, y]) => {
    const ring = new Mesh(new CylinderGeometry(0.075, 0.075, 0.04, 48), M.steel()); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, -0.1);
    const lens = new Mesh(new SphereGeometry(0.06, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lensMat); lens.rotation.x = -Math.PI / 2; lens.position.set(x, y, -0.118);
    g.add(ring, lens);
  });
  [0.45, 0.2].forEach((y) => { const b = new Mesh(new RoundedBoxGeometry(0.02, 0.16, 0.05, 2, 0.01), M.titanium()); b.position.set(0.515, y, 0); g.add(b); });
  g.add(body, bezel, screen, bump);
  let acc = 0;
  g.userData.tick = (t, dt) => {
    g.rotation.y = Math.sin(t * 0.5) * 0.55 - 0.25;
    g.rotation.x = -0.08;
    g.position.y = 0.14 + Math.sin(t * 1.1) * 0.015;
    if ((acc += dt) > 1 / 20) { acc = 0; t0 = t; tex.userData.redraw(draw); }
  };
  g.userData.fit = 1.45;
  return g;
}

/* ───────── 02 · Maintenance: three meshing gears ───────── */
function gearGeometry(N, mod, depth, mobile) {
  const r = (mod * N) / 2, ro = r + mod, rr = r - 1.25 * mod, step = (Math.PI * 2) / N;
  const s = new Shape();
  const P = (a, rad) => [Math.cos(a) * rad, Math.sin(a) * rad];
  const arc = (a0, a1, rad, n) => { for (let k = 1; k <= n; k++) s.lineTo(...P(a0 + ((a1 - a0) * k) / n, rad)); };
  s.moveTo(...P(0, rr));
  for (let i = 0; i < N; i++) {
    const a = i * step;
    arc(a, a + step * 0.2, rr, 3);
    // involute-like flank: bulge outward through the pitch circle
    s.lineTo(...P(a + step * 0.26, r * 0.985)); s.lineTo(...P(a + step * 0.31, ro));
    arc(a + step * 0.31, a + step * 0.59, ro, 3);
    s.lineTo(...P(a + step * 0.64, r * 0.985)); s.lineTo(...P(a + step * 0.7, rr));
    arc(a + step * 0.7, a + step, rr, 3);
  }
  const hole = new Path(); hole.absarc(0, 0, Math.max(0.09, r * 0.16), 0, Math.PI * 2, true); s.holes.push(hole);
  const spokes = N >= 18 ? 6 : 5;
  if (N >= 14) for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2, c = P(a, r * 0.55), hr = r * 0.17;
    const h = new Path(); h.absarc(c[0], c[1], hr, 0, Math.PI * 2, true); s.holes.push(h);
  }
  const geo = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: mobile ? 2 : 4, curveSegments: mobile ? 16 : 32 });
  geo.translate(0, 0, -depth / 2);
  return { geo, r, step, delta: step * 0.45 };
}
function buildGears(mobile, stage) {
  const g = new Group();
  const mod = 0.082;
  const specs = [[26, stage.dim(M.brass(), 1.6)], [14, stage.dim(M.steel(), 1.6)], [18, stage.dim(M.anodized(), 1.4)]];
  const gears = specs.map(([N, mat]) => {
    const { geo, r, step, delta } = gearGeometry(N, mod, 0.2, mobile);
    const mesh = new Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true;
    const axle = new Mesh(new CylinderGeometry(0.075, 0.075, 0.42, 32), M.graphite()); axle.rotation.x = Math.PI / 2;
    const cap = new Mesh(new CylinderGeometry(0.11, 0.11, 0.06, 6), M.steel()); cap.rotation.x = Math.PI / 2; cap.position.z = 0.15;
    const holder = new Group(); holder.add(mesh, axle, cap);
    g.add(holder);
    return { holder, mesh, N, r, step, delta };
  });
  const [A, B, C] = gears;
  const thB = -0.35, thC = 2.2;
  B.holder.position.set(Math.cos(thB) * (A.r + B.r), Math.sin(thB) * (A.r + B.r), 0);
  C.holder.position.set(Math.cos(thC) * (A.r + C.r), Math.sin(thC) * (A.r + C.r), 0);
  // phase-locked meshing: a tooth of the driver always sits in a gap of the driven gear
  const driven = (drv, dvn, th, angA) => -(drv.N / dvn.N) * (angA - (th - drv.delta)) + (th + Math.PI - dvn.delta - dvn.step / 2);
  g.position.set(0.1, -0.5, 0);
  g.userData.tick = (t) => {
    const a = t * 0.45;
    A.mesh.rotation.z = a;
    B.mesh.rotation.z = driven(A, B, thB, a);
    C.mesh.rotation.z = driven(A, C, thC, a);
    g.rotation.set(-0.35 + Math.sin(t * 0.3) * 0.08, 0.45 + Math.sin(t * 0.25) * 0.2, 0);
  };
  g.userData.fit = 0.74;
  return g;
}

/* ───────── 03 · Websites: an exploded page, layer by layer ───────── */
function buildLayers(mobile) {
  const g = new Group();
  const W = 2.5, H = 1.6;
  const tex = (draw) => canvasTexture(1000, 640, draw);
  const layers = [
    tex((c, w, h) => { // frame
      c.fillStyle = "#0a0f1f"; roundRect(c, 0, 0, w, h, 34); c.fill();
      c.fillStyle = "#111a33"; roundRect(c, 0, 0, w, 64, 34); c.fill(); c.fillRect(0, 34, w, 30);
      ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(40 + i * 28, 32, 9, 0, 7); c.fill(); });
      c.fillStyle = "#1c2647"; roundRect(c, 150, 16, 480, 32, 16); c.fill();
      c.fillStyle = "rgba(233,238,251,.6)"; c.font = "500 18px 'JetBrains Mono Variable', monospace"; c.fillText("yourbusiness.com", 172, 38);
    }),
    tex((c, w, h) => { // hero
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#fff"; c.font = "800 64px 'Inter Tight Variable', sans-serif"; c.fillText("Grow online.", 70, 200);
      c.fillStyle = "rgba(233,238,251,.6)"; c.font = "500 26px 'Inter Tight Variable', sans-serif"; c.fillText("Fast, SEO-ready, built to convert.", 70, 250);
      const gr = c.createLinearGradient(560, 110, 930, 330); gr.addColorStop(0, "#2f6bff"); gr.addColorStop(1, "#8a7dff");
      c.fillStyle = gr; roundRect(c, 560, 110, 370, 230, 26); c.fill();
    }),
    tex((c, w, h) => { // cards
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = "rgba(143,211,255,.14)"; roundRect(c, 70 + i * 295, 390, 270, 190, 22); c.fill();
        c.strokeStyle = "rgba(143,211,255,.5)"; c.lineWidth = 2; roundRect(c, 70 + i * 295, 390, 270, 190, 22); c.stroke();
        c.fillStyle = ["#4ff0b5", "#8fd3ff", "#ffcc66"][i]; roundRect(c, 96 + i * 295, 418, 54, 54, 14); c.fill();
        c.fillStyle = "rgba(233,238,251,.75)"; roundRect(c, 96 + i * 295, 500, 180, 14, 7); c.fill(); roundRect(c, 96 + i * 295, 528, 120, 14, 7); c.fill();
      }
    }),
    tex((c, w, h) => { // CTA
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#2f6bff"; roundRect(c, 70, 290, 230, 64, 32); c.fill();
      c.fillStyle = "#fff"; c.font = "650 24px 'Inter Tight Variable', sans-serif"; c.fillText("Get a quote →", 100, 330);
    }),
  ];
  const meshes = layers.map((t, i) => {
    const mat = i === 0
      ? new MeshPhysicalMaterial({ map: t, roughness: 0.4, metalness: 0.2, clearcoat: 1, side: DoubleSide })
      : new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new Color(1.15, 1.15, 1.2), side: DoubleSide });
    const geo = i === 0 ? new RoundedBoxGeometry(W, H, 0.04, mobile ? 3 : 6, 0.06) : new PlaneGeometry(W, H);
    const m = new Mesh(geo, mat);
    if (i === 0) m.castShadow = true;
    g.add(m);
    return m;
  });
  // glass edges between layers
  const paneMat = new MeshPhysicalMaterial({ color: 0xe6eeff, roughness: 0.15, transmission: 0.9, thickness: 0.1, ior: 1.45, clearcoat: 1 });
  const edges = [];
  g.userData.tick = (t) => {
    const sep = 0.22 + (Math.sin(t * 0.8) + 1) * 0.16;
    meshes.forEach((m, i) => { m.position.z = i * sep + (i ? 0.03 : 0); });
    edges.forEach((e, k) => { e.position.z = (k + 1) * sep + 0.01; });
    g.rotation.set(-0.12, -0.62 + Math.sin(t * 0.35) * 0.18, 0);
    g.position.set(0, -0.45, -0.3);
  };
  g.userData.fit = 1.05;
  return g;
}

/* ───────── 04 · Hosting & DevOps: a live server rack ───────── */
function buildRack(mobile) {
  const g = new Group();
  const frameMat = M.graphite(), bladeMat = new MeshPhysicalMaterial({ color: 0x232c42, metalness: 0.9, roughness: 0.35, clearcoat: 0.4 });
  const W = 1.6, H = 2.1, D = 1.0;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const p = new Mesh(new BoxGeometry(0.07, H, 0.07), frameMat); p.position.set((sx * W) / 2, 0, (sz * D) / 2); p.castShadow = true; g.add(p);
  });
  [H / 2, -H / 2].forEach((y) => { const pl = new Mesh(new RoundedBoxGeometry(W + 0.1, 0.06, D + 0.1, 3, 0.02), frameMat); pl.position.y = y; pl.castShadow = true; g.add(pl); });
  const grille = canvasTexture(512, 64, (c, w, h) => {
    c.fillStyle = "#1a2236"; c.fillRect(0, 0, w, h);
    for (let x = 150; x < w - 20; x += 9) { c.fillStyle = "#0a0e18"; c.fillRect(x, 14, 5, h - 28); }
    c.fillStyle = "#2c3757"; c.fillRect(20, 20, 90, 24);
  });
  const N = 9, bh = 0.2;
  const blades = [];
  for (let i = 0; i < N; i++) {
    const b = new Group();
    const box = new Mesh(new RoundedBoxGeometry(W - 0.08, bh - 0.025, D - 0.06, mobile ? 2 : 4, 0.015), bladeMat); box.castShadow = true;
    const face = new Mesh(new PlaneGeometry(W - 0.12, bh - 0.05), new MeshStandardMaterial({ map: grille, metalness: 0.6, roughness: 0.5 }));
    face.position.z = (D - 0.06) / 2 + 0.002;
    b.add(box, face);
    b.position.y = -H / 2 + 0.12 + i * (bh + 0.012);
    g.add(b); blades.push(b);
  }
  const L = N * 6;
  const leds = new InstancedMesh(new SphereGeometry(0.016, 12, 8), new MeshBasicMaterial({ color: 0xffffff }), L);
  const d = new Object3D(), col = new Color();
  const state = Array.from({ length: L }, () => ({ on: Math.random() > 0.4, next: Math.random() * 2, kind: Math.random() > 0.85 ? 1 : 0 }));
  for (let i = 0; i < L; i++) leds.setColorAt(i, col.setRGB(0.2, 0.2, 0.2));
  g.add(leds);
  // cable loom at the back
  const cableMat = new MeshStandardMaterial({ color: 0x0d1220, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const y = -0.8 + i * 0.3;
    const c = new CubicBezierCurve3(new Vector3(-0.5 + i * 0.12, y, -D / 2), new Vector3(-0.5 + i * 0.12, y - 0.3, -D / 2 - 0.5), new Vector3(0.6, -H / 2 + 0.2, -D / 2 - 0.4), new Vector3(0.7, -H / 2, -D / 2 - 0.1));
    const tube = new Mesh(new TubeGeometry(c, 48, 0.018, 8), cableMat); tube.castShadow = true; g.add(tube);
  }
  g.userData.tick = (t, dt) => {
    for (let i = 0; i < L; i++) {
      const s = state[i];
      if ((s.next -= dt) < 0) { s.on = !s.on; s.next = s.kind ? 0.6 + Math.random() * 2 : 0.04 + Math.random() * 0.35; }
      const blade = blades[Math.floor(i / 6)], k = i % 6;
      d.position.set(-W / 2 + 0.16 + k * 0.05, blade.position.y, D / 2 + blade.position.z - 0.02);
      d.updateMatrix(); leds.setMatrixAt(i, d.matrix);
      if (s.kind) col.setRGB(s.on ? 3 : 0.4, s.on ? 1.6 : 0.2, 0.1); else col.setRGB(0.2, s.on ? 3 : 0.25, s.on ? 1.6 : 0.15);
      leds.setColorAt(i, col);
    }
    leds.instanceMatrix.needsUpdate = true; leds.instanceColor.needsUpdate = true;
    // one blade slides out for "maintenance", then back in
    const k = Math.floor(t / 4) % N, ph = (t % 4) / 4;
    blades.forEach((b, i) => { b.position.z = i === k ? Math.sin(ph * Math.PI) * 0.45 : 0; });
    g.rotation.set(-0.12, -0.6 + Math.sin(t * 0.3) * 0.15, 0);
    g.position.y = 0.05;
  };
  g.userData.fit = 1.05;
  return g;
}

/* ───────── 05 · UI/UX: a fanned swatch deck ───────── */
function buildSwatches(mobile, stage) {
  const g = new Group();
  const cols = ["#d8deeb", "#8a7dff", "#ff7aa8", "#ffcc66", "#4ff0b5", "#8fd3ff", "#5b8cff", "#2f6bff", "#121a36"];
  const geo = new RoundedBoxGeometry(0.62, 2.2, 0.022, mobile ? 2 : 4, 0.04);
  geo.translate(0, 1.0, 0);
  const cards = cols.map((hex, i) => {
    const label = canvasTexture(128, 440, (c, w, h) => {
      c.fillStyle = hex; c.fillRect(0, 0, w, h);
      c.fillStyle = "#c9d0de"; c.fillRect(0, h - 120, w, 120);
      c.fillStyle = "#0b1430"; c.font = "600 18px 'JetBrains Mono Variable', monospace"; c.fillText(hex.toUpperCase(), 12, h - 76);
      c.font = "500 14px 'JetBrains Mono Variable', monospace"; c.fillText(`token/${i + 1}`, 12, h - 46);
    });
    const m = new Mesh(geo, stage.dim(new MeshPhysicalMaterial({ map: label, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.12 }), 0.28));
    m.castShadow = true;
    m.position.z = i * 0.026;
    g.add(m);
    return m;
  });
  const pin = new Mesh(new CylinderGeometry(0.06, 0.06, 0.34, 32), M.steel()); pin.rotation.x = Math.PI / 2; pin.position.set(0, 0.2, 0.11);
  g.add(pin);
  g.userData.tick = (t) => {
    const open = 0.7 + Math.sin(t * 0.7) * 0.25;
    cards.forEach((m, i) => { m.rotation.z = (i - (cards.length - 1) / 2) * 0.17 * open * 1.6; });
    g.position.set(0, -1.05, 0);
    g.rotation.set(-0.2, Math.sin(t * 0.3) * 0.3, 0);
  };
  g.userData.fit = 1.1;
  return g;
}

/* ───────── 06 · QA: a glass shield under a scanning ring ───────── */
function buildShield(mobile) {
  const g = new Group();
  const s = new Shape();
  s.moveTo(0, 1.05);
  s.bezierCurveTo(0.35, 0.9, 0.7, 0.85, 0.9, 0.82);
  s.bezierCurveTo(0.92, 0.1, 0.72, -0.62, 0, -1.08);
  s.bezierCurveTo(-0.72, -0.62, -0.92, 0.1, -0.9, 0.82);
  s.bezierCurveTo(-0.7, 0.85, -0.35, 0.9, 0, 1.05);
  const shield = new Mesh(new ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: mobile ? 4 : 10, curveSegments: mobile ? 24 : 64 }), M.glass());
  shield.geometry.translate(0, 0, -0.11);
  shield.castShadow = true;
  const ck = new Shape();
  ck.moveTo(-0.42, 0.02); ck.lineTo(-0.12, -0.3); ck.lineTo(0.46, 0.34); ck.lineTo(0.36, 0.44); ck.lineTo(-0.12, -0.08); ck.lineTo(-0.32, 0.12); ck.lineTo(-0.42, 0.02);
  const check = new Mesh(new ExtrudeGeometry(ck, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4 }), new MeshPhysicalMaterial({ color: 0x4ff0b5, emissive: 0x16c47f, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.25, clearcoat: 1 }));
  check.geometry.translate(0, 0, -0.06);
  const scan = new Mesh(new TorusGeometry(1.25, 0.012, 12, 256), hdr(0.4, 2.6, 1.6));
  scan.rotation.x = Math.PI / 2;
  const scanDisc = new Mesh(new CircleGeometry(1.25, 96), new MeshBasicMaterial({ color: new Color(0.2, 1.2, 0.8), transparent: true, opacity: 0.08, side: DoubleSide, depthWrite: false }));
  scanDisc.rotation.x = -Math.PI / 2;
  const orbit = new Mesh(new TorusGeometry(1.42, 0.022, 24, 256), M.steel());
  const orbit2 = new Mesh(new TorusGeometry(1.58, 0.012, 16, 256), M.titanium());
  g.add(shield, check, scan, scanDisc, orbit, orbit2);
  g.userData.tick = (t) => {
    const y = Math.sin(t * 1.1) * 1.05;
    scan.position.y = scanDisc.position.y = y;
    orbit.rotation.set(Math.PI / 2 + Math.sin(t * 0.5) * 0.25, t * 0.4, 0);
    orbit2.rotation.set(Math.PI / 2 - 0.35, -t * 0.3, Math.sin(t * 0.4) * 0.2);
    g.rotation.y = Math.sin(t * 0.45) * 0.5;
    g.position.y = 0.1;
  };
  g.userData.fit = 1.0;
  return g;
}

export function initShowcase(canvas) {
  const BG = "#090c16";
  const stage = createStage(canvas, { background: BG, fov: 30, exposure: 1.05, bloom: { strength: 0.25, radius: 0.45, threshold: 1.0 }, envIntensity: 1, exposure: 1 });
  const { scene, camera, mobile } = stage;
  const still = reducedMotion();

  const key = new DirectionalLight(0xffffff, 1.7);
  key.position.set(3, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  key.shadow.radius = 6; key.shadow.bias = -0.001; key.shadow.normalBias = 0.04;
  scene.add(key);
  const rimA = new PointLight(0x2f6bff, 9, 10, 1.6); rimA.position.set(-3, 1.5, -1.5);
  const rimB = new PointLight(0x8fd3ff, 6, 10, 1.6); rimB.position.set(3, -1, 2);
  scene.add(rimA, rimB);
  const back = new DirectionalLight(0x8fb2ff, 1.2); back.position.set(-2, 3, -4); scene.add(back);
  // a faint glowing disc under the object, like a product turntable
  const plate = new Mesh(new CylinderGeometry(1.25, 1.3, 0.12, 128), stage.dim(new MeshPhysicalMaterial({ color: 0x0b0e16, metalness: 0.2, roughness: 0.55 }), 0.15));
  plate.position.y = -1.38; plate.castShadow = false; plate.receiveShadow = true;
  scene.add(plate);
  const chamfer = new Mesh(new TorusGeometry(1.255, 0.02, 16, 192), new MeshPhysicalMaterial({ color: 0xc7d0e0, metalness: 1, roughness: 0.2 }));
  chamfer.rotation.x = Math.PI / 2; chamfer.position.y = -1.325;
  const ao = new Mesh(new PlaneGeometry(2.2, 2.2), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(256, 256, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(0,0,0,0.6)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }) }));
  ao.rotation.x = -Math.PI / 2; ao.position.y = -1.317;
  scene.add(chamfer, ao);
  const contact = new Mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: 0.7 }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = -1.44; contact.receiveShadow = true;
  scene.add(contact);

  const builders = [buildPhone, (m) => buildGears(m, stage), buildLayers, buildRack, (m) => buildSwatches(m, stage), buildShield];
  const objs = builders.map(() => null);
  const get = (i) => (objs[i] ||= (() => { const o = builders[i](mobile); const p = new Group(); p.add(o); p.visible = false; scene.add(p); return p; })());

  // spring-driven transitions between objects
  let cur = 0, prev = -1;
  const sp = { x: 1, v: 0, target: 1 }, out = { x: 0 };
  get(0).visible = true;
  let user = { yaw: 0, vel: 0, drag: false, lastX: 0 };
  canvas.addEventListener("pointerdown", (e) => { user.drag = true; user.lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!user.drag) return; const dx = e.clientX - user.lastX; user.lastX = e.clientX; user.vel = dx * 0.008; user.yaw += user.vel; });
  const end = () => { user.drag = false; };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);

  stage.onResize = (w, h) => { camera.fov = w / h < 1 ? 40 : 30; camera.updateProjectionMatrix(); };
  stage.onTick((t, dt) => {
    const time = still ? 3 : t;
    camera.position.set(0, 0.45, 7.3);
    camera.lookAt(0, -0.2, 0);
    // critically-damped-ish spring toward 1
    const k = 120, c = 16;
    sp.v += (k * (sp.target - sp.x) - c * sp.v) * dt; sp.x += sp.v * dt;
    if (!user.drag) { user.vel *= Math.pow(0.04, dt); user.yaw += user.vel; user.yaw *= Math.pow(0.5, dt); }
    const o = objs[cur];
    o.scale.setScalar(Math.max(0.001, sp.x) * (o.children[0].userData.fit || 1));
    o.rotation.y = (1 - sp.x) * 1.2 + user.yaw;
    o.children[0].userData.tick(time, dt);
    if (prev >= 0) {
      out.x = Math.max(0, out.x - dt * 4);
      const p = objs[prev];
      p.scale.setScalar(Math.max(0.001, out.x * out.x) * (p.children[0].userData.fit || 1));
      p.rotation.y -= dt * 3;
      p.children[0].userData.tick(time, dt);
      if (out.x <= 0) { p.visible = false; prev = -1; }
    }
  });

  return {
    stage,
    show(i) {
      if (i === cur) return;
      if (prev >= 0) objs[prev].visible = false;
      prev = cur; out.x = 1;
      cur = i;
      const o = get(i); o.visible = true;
      sp.x = 0; sp.v = 0; user.yaw = 0;
    },
  };
}
