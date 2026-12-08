import {
  Group, Mesh, Shape, ExtrudeGeometry, LatheGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, TorusKnotGeometry,
  PlaneGeometry, CapsuleGeometry, TubeGeometry, CatmullRomCurve3, InstancedMesh, Object3D, Vector2, Vector3, Color,
  MeshPhysicalMaterial, MeshBasicMaterial, DirectionalLight, PointLight,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStage, reducedMotion } from "./stage.js";
import { canvasTexture, roundRect } from "./materials.js";

/* Small product renders, one per industry. Each is a distinct procedural object,
   tinted with that industry's accent and lit by the shared studio environment. */

const mat = {
  metal: (c, r = 0.25) => new MeshPhysicalMaterial({ color: c, metalness: 1, roughness: r, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  satin: (c, r = 0.4) => new MeshPhysicalMaterial({ color: c, metalness: 0.1, roughness: r, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4 }),
  gloss: (c) => new MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }),
  dark: () => new MeshPhysicalMaterial({ color: 0x141a28, metalness: 0.8, roughness: 0.35, clearcoat: 0.6 }),
  glass: (c) => new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transmission: 1, thickness: 0.8, ior: 1.5, clearcoat: 1, attenuationColor: c, attenuationDistance: 0.9 }),
  glow: (c, k = 1.6) => new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) }),
};

const rrect = (w, h, r) => {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const bevel = (depth, b = 0.03, seg = 4) => ({ depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 16 });

/* ── media: a screen on a stand with a floating extruded play button ── */
function media(a, b) {
  const g = new Group();
  const tex = canvasTexture(512, 300, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#0b0820"); gr.addColorStop(1, b);
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,.18)"; roundRect(c, 30, h - 46, w - 60, 8, 4); c.fill();
    c.fillStyle = "#fff"; roundRect(c, 30, h - 46, (w - 60) * 0.42, 8, 4); c.fill();
    for (let i = 0; i < 4; i++) { c.fillStyle = "rgba(255,255,255,.12)"; roundRect(c, 30 + i * 116, 30, 100, 60, 8); c.fill(); }
  });
  const frame = new Mesh(new RoundedBoxGeometry(2.3, 1.38, 0.08, 4, 0.05), mat.dark());
  const screen = new Mesh(new PlaneGeometry(2.18, 1.27), new MeshBasicMaterial({ map: tex }));
  screen.position.z = 0.041;
  const neck = new Mesh(new CylinderGeometry(0.05, 0.07, 0.5, 24), mat.metal(0x9aa6bd));
  neck.position.set(0, -0.92, -0.05);
  const foot = new Mesh(new CylinderGeometry(0.42, 0.46, 0.05, 48), mat.metal(0x9aa6bd));
  foot.position.set(0, -1.16, -0.05);
  const tri = new Shape(); tri.moveTo(-0.22, -0.26); tri.lineTo(0.3, 0); tri.lineTo(-0.22, 0.26); tri.closePath();
  const play = new Mesh(new ExtrudeGeometry(tri, bevel(0.08, 0.04, 6)), mat.gloss(a));
  play.position.set(0.05, 0.05, 0.45);
  g.add(frame, screen, neck, foot, play);
  g.position.y = 0.2;
  g.userData.tick = (t) => { play.rotation.y = Math.sin(t * 1.2) * 0.5; play.position.y = 0.05 + Math.sin(t * 1.6) * 0.05; g.rotation.y = Math.sin(t * 0.4) * 0.35; };
  return g;
}

/* ── business: a machined base with live bars and glowing data points ── */
function business(a, b) {
  const g = new Group();
  const base = new Mesh(new RoundedBoxGeometry(2.6, 0.12, 1.1, 4, 0.05), mat.dark());
  base.position.y = -0.9;
  g.add(base);
  const bars = [], dots = [];
  const barMat = mat.metal(a, 0.3), dotMat = mat.glow(b, 1.4);
  for (let i = 0; i < 6; i++) {
    const bar = new Mesh(new RoundedBoxGeometry(0.26, 1, 0.26, 3, 0.04), barMat);
    bar.position.x = -1.0 + i * 0.4;
    const dot = new Mesh(new SphereGeometry(0.06, 20, 12), dotMat);
    dot.position.x = bar.position.x;
    g.add(bar, dot); bars.push(bar); dots.push(dot);
  }
  g.userData.tick = (t) => {
    bars.forEach((bar, i) => {
      const hgt = 0.35 + i * 0.22 + Math.sin(t * 1.3 + i * 0.9) * 0.12;
      bar.scale.y = hgt; bar.position.y = -0.84 + hgt / 2;
      dots[i].position.y = -0.84 + hgt + 0.14;
    });
    g.rotation.y = -0.35 + Math.sin(t * 0.4) * 0.25;
  };
  g.rotation.x = 0.12;
  return g;
}

/* ── commerce: a shopping bag with rope handles and a ribboned parcel ── */
function commerce(a, b) {
  const g = new Group();
  const bag = new Mesh(new RoundedBoxGeometry(1.2, 1.35, 0.55, 4, 0.04), mat.satin(a, 0.5));
  const lip = new Mesh(new RoundedBoxGeometry(1.22, 0.12, 0.57, 3, 0.03), mat.satin(new Color(a).multiplyScalar(0.7), 0.5));
  lip.position.y = 0.62;
  const hMat = mat.satin(0xf4efe6, 0.6);
  [-0.18, 0.18].forEach((z) => {
    const h = new Mesh(new TorusGeometry(0.26, 0.025, 12, 48, Math.PI), hMat);
    h.position.set(0, 0.67, z); g.add(h);
  });
  const parcel = new Group();
  const box = new Mesh(new RoundedBoxGeometry(0.75, 0.55, 0.75, 4, 0.04), mat.satin(0xc9a27a, 0.7));
  const rib = mat.gloss(b);
  const r1 = new Mesh(new RoundedBoxGeometry(0.77, 0.57, 0.1, 2, 0.02), rib), r2 = new Mesh(new RoundedBoxGeometry(0.1, 0.57, 0.77, 2, 0.02), rib);
  const bow = new Mesh(new TorusGeometry(0.1, 0.03, 12, 32), rib); bow.position.y = 0.32; bow.rotation.y = Math.PI / 4;
  parcel.add(box, r1, r2, bow);
  parcel.position.set(0.95, -0.42, 0.25);
  bag.position.x = lip.position.x = -0.25;
  g.children.forEach((c) => { c.position.x -= 0.25; });
  g.add(bag, lip, parcel);
  g.userData.tick = (t) => { g.rotation.y = -0.4 + Math.sin(t * 0.4) * 0.35; parcel.rotation.y = Math.sin(t * 0.9) * 0.2; };
  return g;
}

/* ── education: a mortarboard with a tassel, resting on two books ── */
function education(a, b) {
  const g = new Group();
  const book = (w, col, y, rot) => {
    const bk = new Group();
    const cover = new Mesh(new RoundedBoxGeometry(w, 0.18, 1.0, 3, 0.03), mat.satin(col, 0.45));
    const pages = new Mesh(new RoundedBoxGeometry(w - 0.06, 0.13, 0.94, 2, 0.01), mat.satin(0xf2eee6, 0.8));
    pages.position.x = 0.04;
    bk.add(cover, pages); bk.position.y = y; bk.rotation.y = rot; return bk;
  };
  g.add(book(1.5, a, -0.95, 0.1), book(1.35, 0x2a3350, -0.76, -0.15));
  const cap = new Group();
  const skull = new Mesh(new CylinderGeometry(0.5, 0.56, 0.36, 48), mat.satin(0x161b2a, 0.6));
  const board = new Mesh(new RoundedBoxGeometry(1.5, 0.05, 1.5, 3, 0.02), mat.satin(0x161b2a, 0.5));
  board.position.y = 0.2; board.rotation.y = Math.PI / 4;
  const button = new Mesh(new SphereGeometry(0.06, 16, 12), mat.metal(b, 0.3)); button.position.y = 0.25;
  const cord = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.25, 0), new Vector3(0.45, 0.24, 0.2), new Vector3(0.78, 0.2, 0.3), new Vector3(0.8, -0.2, 0.3)]), 32, 0.015, 8), mat.metal(b, 0.3));
  const tassel = new Mesh(new CylinderGeometry(0.03, 0.07, 0.25, 16), mat.metal(b, 0.4)); tassel.position.set(0.8, -0.3, 0.3);
  cap.add(skull, board, button, cord, tassel);
  cap.position.y = -0.3; cap.rotation.z = 0.08;
  g.add(cap);
  g.userData.tick = (t) => { cap.position.y = -0.3 + Math.sin(t * 1.2) * 0.04; g.rotation.y = Math.sin(t * 0.35) * 0.4 - 0.2; };
  return g;
}

/* ── health: a two-tone capsule and a bevelled medical cross ── */
function health(a, b) {
  const g = new Group();
  const pill = new Group();
  const half = (col, dir) => {
    const h = new Group();
    const cyl = new Mesh(new CylinderGeometry(0.3, 0.3, 0.5, 48, 1, true), mat.gloss(col));
    cyl.position.y = dir * 0.25;
    const dome = new Mesh(new SphereGeometry(0.3, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat.gloss(col));
    dome.position.y = dir * 0.5; if (dir < 0) dome.rotation.x = Math.PI;
    h.add(cyl, dome); return h;
  };
  pill.add(half(a, 1), half(0xf4f6fb, -1));
  pill.rotation.z = -0.9; pill.position.set(-0.55, -0.1, 0);
  const cs = new Shape(), u = 0.18;
  [[-u, 3 * u], [u, 3 * u], [u, u], [3 * u, u], [3 * u, -u], [u, -u], [u, -3 * u], [-u, -3 * u], [-u, -u], [-3 * u, -u], [-3 * u, u], [-u, u]]
    .forEach(([x, y], i) => (i ? cs.lineTo(x, y) : cs.moveTo(x, y)));
  const cross = new Mesh(new ExtrudeGeometry(cs, bevel(0.16, 0.05, 6)), mat.gloss(b));
  cross.position.set(0.7, 0.1, -0.1);
  g.add(pill, cross);
  g.userData.tick = (t) => { pill.rotation.y = t * 0.6; pill.position.y = -0.1 + Math.sin(t * 1.3) * 0.06; cross.rotation.y = Math.sin(t * 0.7) * 0.6; };
  return g;
}

/* ── finance: a stack of turned coins, one flipping, and a payment card ── */
function finance(a, b) {
  const g = new Group();
  const prof = [[0, -0.05], [0.42, -0.05], [0.45, -0.035], [0.45, 0.035], [0.42, 0.05], [0.36, 0.05], [0.35, 0.035], [0, 0.035]].map(([x, y]) => new Vector2(x, y));
  const coinGeo = new LatheGeometry(prof, 72), gold = mat.metal(0xe2b66a, 0.22);
  for (let i = 0; i < 6; i++) {
    const c = new Mesh(coinGeo, gold);
    c.position.set(-0.45 + Math.sin(i * 2.1) * 0.03, -0.95 + i * 0.105, Math.cos(i * 1.7) * 0.03);
    g.add(c);
  }
  const flip = new Mesh(coinGeo, gold); flip.position.set(-0.45, 0.3, 0); g.add(flip);
  const card = new Group();
  const body = new Mesh(new RoundedBoxGeometry(1.4, 0.88, 0.03, 3, 0.012), mat.metal(a, 0.32));
  const chip = new Mesh(new RoundedBoxGeometry(0.2, 0.15, 0.01, 2, 0.004), mat.metal(0xe2b66a, 0.2));
  chip.position.set(-0.4, 0.1, 0.02);
  const stripe = new Mesh(new PlaneGeometry(1.1, 0.06), mat.glow(b, 1)); stripe.position.set(0, -0.25, 0.017);
  card.add(body, chip, stripe);
  card.position.set(0.55, -0.35, -0.2); card.rotation.set(-0.1, -0.35, 0.12);
  g.add(card);
  g.userData.tick = (t) => { flip.rotation.x = t * 2.4; flip.position.y = 0.3 + Math.abs(Math.sin(t * 1.2)) * 0.25; g.rotation.y = Math.sin(t * 0.4) * 0.3; };
  return g;
}

/* ── social: two bevelled chat bubbles, one typing ── */
function social(a, b) {
  const g = new Group();
  const bubble = (w, h, col, flip) => {
    const s = rrect(w, h, 0.22);
    const tail = new Shape(); const sx = flip ? 1 : -1;
    tail.moveTo(sx * (w / 2 - 0.35), -h / 2 + 0.02); tail.lineTo(sx * (w / 2 - 0.05), -h / 2 - 0.25); tail.lineTo(sx * (w / 2 - 0.12), -h / 2 + 0.02);
    const m = new Group();
    m.add(new Mesh(new ExtrudeGeometry([s, tail], bevel(0.12, 0.05, 5)), col));
    return m;
  };
  const one = bubble(1.5, 0.8, mat.gloss(a), false); one.position.set(-0.35, 0.35, 0);
  const two = bubble(1.2, 0.62, mat.gloss(0xe9edf7), true); two.position.set(0.45, -0.55, 0.3);
  const dots = [0, 1, 2].map((i) => { const d = new Mesh(new SphereGeometry(0.08, 24, 16), mat.gloss(b)); d.position.set(-0.24 + i * 0.24, 0, 0.22); one.add(d); return d; });
  g.add(one, two);
  g.userData.tick = (t) => { dots.forEach((d, i) => { d.position.y = Math.max(0, Math.sin(t * 5 - i * 0.7)) * 0.08; }); g.rotation.y = Math.sin(t * 0.45) * 0.35; one.position.y = 0.35 + Math.sin(t * 1.1) * 0.04; };
  return g;
}

/* ── logistics: a map pin over a route ring, with a van driving the loop ── */
function logistics(a, b) {
  const g = new Group();
  const ground = new Mesh(new CylinderGeometry(1.3, 1.35, 0.08, 64), mat.dark()); ground.position.y = -0.95;
  const route = new Mesh(new TorusGeometry(0.95, 0.025, 10, 128), mat.glow(b, 1.1)); route.rotation.x = Math.PI / 2; route.position.y = -0.9;
  const pinProf = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, ang = Math.PI * 1.35 * t - Math.PI * 0.35; pinProf.push(new Vector2(Math.max(0.001, Math.cos(ang) * 0.32 * Math.min(1, t * 1.6)), Math.sin(ang) * 0.32 + t * 0.45)); }
  const pin = new Mesh(new LatheGeometry(pinProf, 48), mat.gloss(a));
  const hole = new Mesh(new SphereGeometry(0.11, 24, 16), mat.gloss(0xf4f6fb));
  hole.position.y = 0.62; hole.position.z = 0.0; hole.scale.z = 3.1;
  const pinG = new Group(); pinG.add(pin, hole); pinG.position.y = -0.55; pinG.scale.setScalar(1.1);
  const van = new Group();
  const vb = new Mesh(new RoundedBoxGeometry(0.42, 0.24, 0.22, 3, 0.04), mat.gloss(0xf4f6fb));
  const cab = new Mesh(new RoundedBoxGeometry(0.16, 0.17, 0.22, 3, 0.04), mat.gloss(a)); cab.position.set(0.28, -0.035, 0);
  const wGeo = new CylinderGeometry(0.055, 0.055, 0.04, 20), wMat = mat.dark();
  [[-0.12, 0.115], [0.24, 0.115], [-0.12, -0.115], [0.24, -0.115]].forEach(([x, z]) => { const w = new Mesh(wGeo, wMat); w.rotation.x = Math.PI / 2; w.position.set(x, -0.13, z); van.add(w); });
  van.add(vb, cab);
  g.add(ground, route, pinG, van);
  g.userData.tick = (t) => {
    const ang = t * 0.6;
    van.position.set(Math.cos(ang) * 0.95, -0.72, -Math.sin(ang) * 0.95); van.rotation.y = ang + Math.PI / 2 + Math.PI / 2;
    pinG.position.y = -0.55 + Math.abs(Math.sin(t * 1.8)) * 0.12; pinG.rotation.y = t * 0.4;
  };
  g.rotation.x = 0.25;
  return g;
}

/* ── property: a gabled house beside two towers with lit windows ── */
function property(a, b) {
  const g = new Group();
  const wall = mat.satin(0xe9edf7, 0.55);
  const hs = new Shape(); hs.moveTo(-0.5, 0); hs.lineTo(0.5, 0); hs.lineTo(0.5, 0.6); hs.lineTo(0, 1.0); hs.lineTo(-0.5, 0.6); hs.closePath();
  const house = new Mesh(new ExtrudeGeometry(hs, bevel(0.8, 0.02, 2)), wall); house.position.set(-0.75, -0.95, -0.4);
  const roofMat = mat.satin(a, 0.4);
  const r1 = new Mesh(new RoundedBoxGeometry(0.75, 0.06, 0.96, 2, 0.02), roofMat), r2 = r1.clone();
  r1.position.set(-0.98, -0.12, 0.0); r1.rotation.z = 0.675; r2.position.set(-0.52, -0.12, 0.0); r2.rotation.z = -0.675;
  const door = new Mesh(new RoundedBoxGeometry(0.2, 0.34, 0.04, 2, 0.02), mat.dark()); door.position.set(-0.75, -0.78, 0.43);
  const win = canvasTexture(64, 128, (c, w, h) => {
    c.fillStyle = "#121726"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) { c.fillStyle = Math.random() > 0.45 ? b : "#26304a"; c.fillRect(6 + x * 20, 6 + y * 15, 12, 9); }
  });
  const tower = (hgt, x, z) => {
    const m = new Mesh(new RoundedBoxGeometry(0.5, hgt, 0.5, 3, 0.03), [0, 0, 0, 0, 0, 0].map((_, i) => (i === 2 || i === 3 ? mat.dark() : new MeshPhysicalMaterial({ map: win, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.2 }))));
    m.position.set(x, -0.95 + hgt / 2, z); return m;
  };
  const ground = new Mesh(new RoundedBoxGeometry(2.6, 0.08, 1.4, 3, 0.03), mat.dark()); ground.position.y = -0.99;
  g.add(ground, house, r1, r2, door, tower(1.6, 0.35, -0.2), tower(1.1, 0.95, 0.15));
  g.userData.tick = (t) => { g.rotation.y = -0.3 + Math.sin(t * 0.35) * 0.35; };
  return g;
}

/* ── emerging tech: a processor die with pins, and a glass knot hovering above ── */
function tech(a, b) {
  const g = new Group();
  const die = new Mesh(new RoundedBoxGeometry(1.5, 0.16, 1.5, 4, 0.04), mat.dark()); die.position.y = -0.85;
  const top = new Mesh(new RoundedBoxGeometry(0.9, 0.04, 0.9, 3, 0.02), mat.metal(0xc7d0e0, 0.18)); top.position.y = -0.75;
  const pinGeo = new RoundedBoxGeometry(0.05, 0.03, 0.18, 1, 0.01), n = 9;
  const pins = new InstancedMesh(pinGeo, mat.metal(0xe2b66a, 0.25), n * 4), d = new Object3D();
  for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) {
    const p = -0.6 + (i / (n - 1)) * 1.2, ang = (s * Math.PI) / 2;
    d.position.set(Math.cos(ang) * 0.82 - Math.sin(ang) * p, -0.86, Math.sin(ang) * 0.82 + Math.cos(ang) * p);
    d.rotation.set(0, -ang + Math.PI / 2, 0); d.updateMatrix(); pins.setMatrixAt(s * n + i, d.matrix);
  }
  const knot = new Mesh(new TorusKnotGeometry(0.36, 0.11, 256, 32, 2, 3), mat.glass(new Color(a)));
  knot.position.y = 0.1;
  const core = new Mesh(new SphereGeometry(0.12, 24, 16), mat.glow(b, 1.4)); core.position.y = 0.1;
  g.add(die, top, pins, knot, core);
  g.userData.tick = (t) => { knot.rotation.set(t * 0.4, t * 0.6, 0); knot.position.y = core.position.y = 0.1 + Math.sin(t * 1.2) * 0.06; g.rotation.y = t * 0.15; };
  return g;
}

const BUILD = { play: media, grid: business, bag: commerce, cap: education, heart: health, wallet: finance, chat: social, pin: logistics, home: property, spark: tech };

export function initUseCaseView(canvas, domain) {
  const stage = createStage(canvas, { background: "#0b0f1b", fov: 28, exposure: 1.05, bloom: false, envIntensity: 1.1 });
  const { scene, camera } = stage;
  const still = reducedMotion();
  const [, accent, light] = domain.g;
  const key = new DirectionalLight(0xffffff, 1.8); key.position.set(2, 4, 5);
  const rim = new PointLight(new Color(accent), 14, 8, 1.6); rim.position.set(-2, 1.5, -1.5);
  const fill = new PointLight(new Color(light), 4, 8, 1.6); fill.position.set(2.5, -0.5, 2);
  scene.add(key, rim, fill);
  const shadow = new Mesh(new PlaneGeometry(3.2, 1.8), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(128, 64, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(0,0,0,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }) }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.05;
  const model = (BUILD[domain.icon] || tech)(new Color(accent), light);
  scene.add(shadow, model);
  stage.onResize = (w, h) => {
    const asp = w / h;
    camera.position.set(0, 0.8, asp < 1.5 ? 6.6 : 5.7);
    camera.lookAt(0, -0.3, 0);
  };
  stage.onTick((t) => model.userData.tick(still ? 2 : t));
  return stage;
}
