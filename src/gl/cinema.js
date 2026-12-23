import {
  Group, Mesh, Shape, Path, ExtrudeGeometry, CylinderGeometry, PlaneGeometry, BoxGeometry, SphereGeometry, TorusGeometry,
  LatheGeometry, TubeGeometry, CatmullRomCurve3, InstancedMesh, Object3D, Color, Vector2, Vector3,
  MeshPhysicalMaterial, MeshBasicMaterial, ShaderMaterial, PointLight, DoubleSide, AdditiveBlending, RepeatWrapping,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { isMobile } from "./stage.js";
import { canvasTexture, roundRect } from "./materials.js";
import { M, hdr, initModelView } from "./showcase.js";

/* Eight procedural models for movies and games. They share the turntable, light
   and drag behaviour of the software services, so the two halves read as one set. */

const satin = (color, roughness = 0.42) => new MeshPhysicalMaterial({ color, metalness: 0.05, roughness, clearcoat: 1, clearcoatRoughness: 0.18 });
const F = "'Inter Tight Variable', sans-serif", MONO = "'JetBrains Mono Variable', monospace";
const FPS = 1 / 15; // canvas textures repaint at film-ish cadence, not every frame

/* ───────── the "movie": an original dusk landscape, drawn live ───────── */
const PALETTES = [
  ["#120b33", "#7a2b6e", "#ff8a4c", "#ffe2a8"],
  ["#04142e", "#14507a", "#4fc3c9", "#e6fff5"],
  ["#1a0716", "#7d1f3a", "#ff5a4f", "#ffd9b0"],
  ["#07102b", "#3d3f9e", "#a58bff", "#f2e8ff"],
  ["#0c1a12", "#2f6b4a", "#d9b45b", "#fff3c9"],
];
function drawFilm(c, w, h, t, pal = PALETTES[0]) {
  const sky = c.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, pal[0]); sky.addColorStop(0.55, pal[1]); sky.addColorStop(1, pal[2]);
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const sx = w * 0.66, sy = h * (0.5 + Math.sin(t * 0.15) * 0.04), sr = h * 0.13;
  const halo = c.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 4);
  halo.addColorStop(0, `${pal[3]}aa`); halo.addColorStop(1, `${pal[3]}00`);
  c.fillStyle = halo; c.fillRect(0, 0, w, h);
  c.fillStyle = pal[3]; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
  [[0.62, 0.1, 5, 0.35], [0.74, 0.08, 11, 0.62], [0.86, 0.06, 24, 0.9]].forEach(([base, amp, speed, a], k) => {
    c.fillStyle = pal[0]; c.globalAlpha = a; c.beginPath(); c.moveTo(0, h);
    for (let i = 0; i <= 48; i++) {
      const u = (i / 48) * 7 + (t * speed) / 90 + k * 4;
      c.lineTo((i / 48) * w, h * (base - amp * (Math.sin(u) * 0.6 + Math.sin(u * 2.3 + k) * 0.4)));
    }
    c.lineTo(w, h); c.closePath(); c.fill();
  });
  c.globalAlpha = 1;
}
/** a texture that repaints itself at FPS; call the returned function from a tick */
function liveTexture(w, h, draw) {
  let now = 0, acc = 0;
  const paint = (c) => draw(c, w, h, now);
  const tex = canvasTexture(w, h, paint);
  return [tex, (t, dt) => { if ((acc += dt) > FPS) { acc = 0; now = t; tex.userData.redraw(paint); } }];
}
/** the web fonts can land after a static label is first painted: paint it again then */
function labelTexture(w, h, draw) {
  const tex = canvasTexture(w, h, draw);
  document.fonts?.ready.then(() => tex.userData.redraw(draw));
  return tex;
}
const screenMat = (map, k = 1.05) => new MeshBasicMaterial({ map, color: new Color(k, k, k) });

/* ───────── 07 · OTT movie rights: a machined reel paying out film ───────── */
function buildReel(mobile, stage) {
  const g = new Group(), reel = new Group();
  const R = 1.02, W = 0.36;
  const s = new Shape(); s.absarc(0, 0, R, 0, Math.PI * 2);
  const hole = (x, y, r) => { const p = new Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); };
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; hole(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.25); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3 + Math.PI / 5; hole(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.045); }
  const flange = new ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: mobile ? 2 : 4, curveSegments: mobile ? 32 : 72 });
  const flangeMat = stage.dim(new MeshPhysicalMaterial({ color: 0xc3ccde, metalness: 0.45, roughness: 0.36, clearcoat: 0.6 }), 1.1);
  [W / 2, -W / 2 - 0.03].forEach((z) => { const m = new Mesh(flange, flangeMat); m.position.z = z; m.castShadow = true; reel.add(m); });
  const wound = new Mesh(new CylinderGeometry(0.88, 0.88, W - 0.02, mobile ? 48 : 96), satin(0x2a1a14, 0.28));
  const hub = new Mesh(new CylinderGeometry(0.2, 0.2, W + 0.16, 48), satin(0xe2b66a, 0.3));
  const cap = new Mesh(new CylinderGeometry(0.1, 0.1, W + 0.24, 6), M.steel());
  [wound, hub, cap].forEach((m) => { m.rotation.x = Math.PI / 2; m.castShadow = true; reel.add(m); });
  g.add(reel);

  // the strip leaves the reel flat, then rolls over to show its frames
  const fw = 160, frames = 6;
  const strip = labelTexture(fw * frames, 128, (c, w, h) => {
    c.fillStyle = "#1b120e"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < frames; i++) {
      c.save(); c.translate(i * fw + 8, 22); c.beginPath(); c.rect(0, 0, fw - 16, h - 44); c.clip();
      drawFilm(c, fw - 16, h - 44, i * 3, PALETTES[i % PALETTES.length]); c.restore();
    }
    c.fillStyle = "#d9dfec";
    for (let x = 6; x < w; x += 20) { roundRect(c, x, 6, 9, 10, 2); c.fill(); roundRect(c, x, h - 16, 9, 10, 2); c.fill(); }
  });
  strip.wrapS = RepeatWrapping;
  const curve = new CatmullRomCurve3([[0, -0.885, 0], [0.55, -0.87, 0.06], [1.05, -0.62, 0.22], [1.5, -0.12, 0.34], [2.0, 0.06, 0.2], [2.5, -0.2, 0]].map((p) => new Vector3(...p)));
  const N = 72, geo = new PlaneGeometry(1, 1, N, 1), P = geo.attributes.position, UV = geo.attributes.uv;
  const pt = new Vector3(), tan = new Vector3(), side = new Vector3(), Z = new Vector3(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const u = i / N, k = Math.min(1, Math.max(0, (u - 0.08) / 0.42)), roll = k * k * (3 - 2 * k) * 1.25;
    curve.getPointAt(u, pt); curve.getTangentAt(u, tan);
    side.copy(Z).applyAxisAngle(tan, -roll).multiplyScalar(W / 2);
    P.setXYZ(i, pt.x + side.x, pt.y + side.y, pt.z + side.z);
    P.setXYZ(i + N + 1, pt.x - side.x, pt.y - side.y, pt.z - side.z);
    UV.setXY(i, u * 1.5, 0); UV.setXY(i + N + 1, u * 1.5, 1);
  }
  geo.computeVertexNormals();
  const film = new Mesh(geo, new MeshPhysicalMaterial({ map: strip, emissive: 0xffffff, emissiveMap: strip, emissiveIntensity: 0.45, roughness: 0.3, clearcoat: 0.8, side: DoubleSide }));
  film.castShadow = true;
  g.add(film);
  g.userData.tick = (t) => {
    reel.rotation.z = -t * 0.5;
    strip.offset.x = -((t * 0.5 * 0.885) / curve.getLength()) * 1.5;
    g.rotation.set(0.04, -0.42 + Math.sin(t * 0.3) * 0.1, 0);
    g.position.set(-0.55, -0.12, 0);
  };
  g.userData.fit = 1.05;
  return g;
}

/* ───────── 08 · Audio rights: a turntable with a live spectrum ───────── */
function buildTurntable(mobile) {
  const g = new Group();
  const deck = new Mesh(new RoundedBoxGeometry(2.5, 0.2, 1.85, mobile ? 3 : 6, 0.07), satin(0x27304a, 0.5));
  deck.castShadow = deck.receiveShadow = true;
  const platter = new Mesh(new CylinderGeometry(0.84, 0.86, 0.07, mobile ? 64 : 128), M.steel()); platter.position.set(-0.3, 0.13, 0);
  const label = labelTexture(1024, 1024, (c, w, h) => {
    const m = w / 2;
    c.fillStyle = "#0a0b10"; c.fillRect(0, 0, w, h);
    for (let r = 190; r < 505; r += 4) { c.strokeStyle = `rgba(200,215,255,${0.05 + ((r * 7) % 11) / 90})`; c.lineWidth = 1.4; c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); }
    const gr = c.createLinearGradient(m - 170, m - 170, m + 170, m + 170); gr.addColorStop(0, "#ff7aa8"); gr.addColorStop(1, "#8a7dff");
    c.fillStyle = gr; c.beginPath(); c.arc(m, m, 172, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `700 46px ${F}`; c.fillText("Soundtrack", m, m - 62);
    c.font = `500 26px ${MONO}`; c.fillText("SIDE A · 33⅓", m, m + 84);
    c.fillStyle = "#0a0b10"; c.beginPath(); c.arc(m, m, 14, 0, 7); c.fill(); c.textAlign = "left";
  });
  const vinyl = new MeshPhysicalMaterial({ color: 0x0b0c12, roughness: 0.3, clearcoat: 0.8 });
  const record = new Mesh(new CylinderGeometry(0.8, 0.8, 0.03, mobile ? 64 : 128), [vinyl, new MeshPhysicalMaterial({ map: label, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25 }), vinyl]);
  record.position.set(-0.3, 0.185, 0);
  const pin = new Mesh(new CylinderGeometry(0.018, 0.018, 0.1, 16), M.steel()); pin.position.set(-0.3, 0.24, 0);
  // tonearm, pivoting over the groove
  const arm = new Group(); arm.position.set(0.92, 0.1, -0.6);
  const post = new Mesh(new CylinderGeometry(0.1, 0.13, 0.2, 40), M.steel()); post.position.y = 0.08;
  const swing = new Group(); swing.position.y = 0.2;
  const tube = new Mesh(new TubeGeometry(new CatmullRomCurve3([[0, 0, -0.22], [0, 0.02, 0.1], [-0.04, 0.02, 0.6], [-0.2, 0.0, 1.0]].map((p) => new Vector3(...p))), 40, 0.02, 12), M.steel());
  const head = new Mesh(new RoundedBoxGeometry(0.09, 0.05, 0.18, 2, 0.015), satin(0xff7aa8, 0.3)); head.position.set(-0.24, -0.02, 1.07); head.rotation.y = -0.4;
  const weight = new Mesh(new CylinderGeometry(0.075, 0.075, 0.14, 32), M.graphite()); weight.rotation.x = Math.PI / 2; weight.position.z = -0.26;
  [post, tube, head, weight].forEach((m) => { m.castShadow = true; });
  swing.add(tube, head, weight); arm.add(post, swing);
  const knob = new Mesh(new CylinderGeometry(0.1, 0.11, 0.07, 40), M.brass()); knob.position.set(1.02, 0.13, 0.66);
  const lamp = new Mesh(new SphereGeometry(0.022, 16, 10), hdr(0.4, 2.6, 1.6)); lamp.position.set(0.78, 0.11, 0.72);
  [[-1, -0.75], [1, -0.75], [-1, 0.75], [1, 0.75]].forEach(([x, z]) => { const f = new Mesh(new CylinderGeometry(0.12, 0.1, 0.1, 32), M.graphite()); f.position.set(x, -0.14, z); g.add(f); });
  g.add(deck, platter, record, pin, arm, knob, lamp);
  // spectrum bars standing behind the deck
  const n = 27, bars = new InstancedMesh(new RoundedBoxGeometry(0.05, 1, 0.05, 2, 0.02), new MeshBasicMaterial({ color: 0xffffff }), n);
  const d = new Object3D(), a = new Color(0x5b8cff), b = new Color(0xff7aa8), col = new Color();
  for (let i = 0; i < n; i++) bars.setColorAt(i, col.copy(a).lerp(b, i / (n - 1)));
  bars.frustumCulled = false;
  g.add(bars);
  g.userData.tick = (t) => {
    record.rotation.y = -t * 1.6;
    swing.rotation.y = -0.4 - ((t * 0.02) % 0.28);
    for (let i = 0; i < n; i++) {
      const env = 0.35 + 0.65 * Math.sin((i / (n - 1)) * Math.PI);
      const v = 0.1 + env * (0.32 + 0.3 * Math.sin(t * 3.1 + i * 0.8) * Math.sin(t * 1.7 + i * 0.37) + 0.22 * Math.sin(t * 5.3 + i * 1.9));
      const hgt = Math.max(0.06, v) * 1.25;
      d.position.set(-1.17 + (i / (n - 1)) * 2.34, 0.12 + hgt / 2, -1.02); d.scale.set(1, hgt, 1); d.updateMatrix(); bars.setMatrixAt(i, d.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
    g.rotation.set(0.42, -0.35 + Math.sin(t * 0.3) * 0.12, 0);
    g.position.set(0, -0.5, 0);
  };
  g.userData.fit = 1;
  return g;
}

/* ───────── 09 · Satellite rights: a dish locked on to its satellite ───────── */
function buildSatellite(mobile, stage) {
  const g = new Group(), Y = new Vector3(0, 1, 0), seg = mobile ? 48 : 96;
  const at = new Vector3(-0.5, -0.32, 0), sat = new Vector3(0.95, 0.88, 0.75);
  const aim = sat.clone().sub(at), reach = aim.length(); aim.normalize();
  const white = stage.dim(new MeshPhysicalMaterial({ color: 0xc3cbdc, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, side: DoubleSide }), 0.5);
  // ground station: turned base, mast, then a parabolic dish aimed at the satellite
  const base = new Mesh(new CylinderGeometry(0.4, 0.46, 0.09, seg), satin(0x2a3350, 0.5)); base.position.set(at.x, -1.2, 0);
  const mast = new Mesh(new CylinderGeometry(0.06, 0.09, 0.85, 32), M.titanium()); mast.position.set(at.x, -0.78, 0);
  const joint = new Mesh(new SphereGeometry(0.13, 32, 16), satin(0x2f6bff, 0.3)); joint.position.set(at.x, -0.4, 0);
  const dish = new Group(); dish.position.copy(at); dish.quaternion.setFromUnitVectors(Y, aim);
  const R = 0.86, k = 0.42, focus = 1 / (4 * k);
  const bowl = new Mesh(new LatheGeometry(Array.from({ length: 25 }, (_, i) => { const x = (i / 24) * R; return new Vector2(x, x * x * k); }), seg), white);
  const lip = new Mesh(new TorusGeometry(R, 0.022, 12, seg), M.steel()); lip.rotation.x = Math.PI / 2; lip.position.y = R * R * k;
  const feed = new Mesh(new CylinderGeometry(0.07, 0.05, 0.16, 32), M.brass()); feed.position.y = focus;
  dish.add(bowl, lip, feed);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5, foot = new Vector3(Math.cos(a) * R * 0.92, R * R * k * 0.86, Math.sin(a) * R * 0.92), top = new Vector3(0, focus, 0);
    const strut = new Mesh(new CylinderGeometry(0.012, 0.012, foot.distanceTo(top), 10), M.steel());
    strut.position.copy(foot).lerp(top, 0.5); strut.quaternion.setFromUnitVectors(Y, top.clone().sub(foot).normalize()); dish.add(strut);
  }
  // the satellite: foil body, two solar wings, a small dish of its own
  const craft = new Group(); craft.position.copy(sat);
  const cells = canvasTexture(256, 96, (c, w, h) => {
    c.fillStyle = "#10246b"; c.fillRect(0, 0, w, h);
    const sheen = c.createLinearGradient(0, 0, w, h); sheen.addColorStop(0, "rgba(120,160,255,.55)"); sheen.addColorStop(1, "rgba(60,90,220,.1)"); c.fillStyle = sheen; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#c9d6ff"; c.lineWidth = 2; for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  });
  const hull = new Mesh(new RoundedBoxGeometry(0.26, 0.32, 0.26, 3, 0.03), satin(0xe2b66a, 0.35)); craft.add(hull);
  const wing = new MeshPhysicalMaterial({ map: cells, emissive: 0xffffff, emissiveMap: cells, emissiveIntensity: 0.25, roughness: 0.3, clearcoat: 1 });
  [-1, 1].forEach((s) => {
    const boom = new Mesh(new CylinderGeometry(0.014, 0.014, 0.16, 10), M.steel()); boom.rotation.z = Math.PI / 2; boom.position.x = s * 0.2;
    const w = new Mesh(new RoundedBoxGeometry(0.56, 0.24, 0.018, 2, 0.006), wing); w.position.x = s * 0.55; w.castShadow = true; craft.add(boom, w);
  });
  const horn = new Mesh(new CylinderGeometry(0.04, 0.12, 0.1, 32, 1, true), white); horn.position.y = -0.21; craft.add(horn);
  const lamp = new Mesh(new SphereGeometry(0.024, 16, 10), hdr(0.4, 2.6, 1.6)); lamp.position.set(0, 0.19, 0); craft.add(lamp);
  [base, mast, joint, bowl, hull].forEach((m) => { m.castShadow = true; });
  g.add(base, mast, joint, dish, craft);
  // the signal coming down
  const waves = Array.from({ length: 4 }, () => {
    const m = new Mesh(new TorusGeometry(0.2, 0.009, 8, 64), new MeshBasicMaterial({ color: new Color(1.1, 1.0, 2.4), transparent: true, depthWrite: false, blending: AdditiveBlending }));
    m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), aim); g.add(m); return m;
  });
  g.userData.tick = (t) => {
    waves.forEach((w, i) => { const u = (t * 0.32 + i / 4) % 1; w.position.copy(at).addScaledVector(aim, reach * (0.84 - u * 0.5)); w.scale.setScalar(0.5 + u * 1.5); w.material.opacity = Math.sin(u * Math.PI) * 0.8; });
    craft.rotation.set(0.25, -0.35 + Math.sin(t * 0.4) * 0.15, 0.32); craft.position.y = sat.y + Math.sin(t * 0.9) * 0.025;
    lamp.visible = t % 1.4 < 0.7;
    g.rotation.y = -0.1 + Math.sin(t * 0.3) * 0.12; g.position.set(0.1, -0.02, 0);
  };
  g.userData.fit = 1.06;
  return g;
}

/* ───────── 10 · Movie OTT distribution: one movie, in sync on every screen ───────── */
function buildScreens(mobile) {
  const g = new Group();
  const [tex, paint] = liveTexture(768, 432, (c, w, h, t) => {
    drawFilm(c, w, h, t * 3);
    const v = c.createLinearGradient(0, h * 0.6, 0, h); v.addColorStop(0, "rgba(4,6,14,0)"); v.addColorStop(1, "rgba(4,6,14,.85)");
    c.fillStyle = v; c.fillRect(0, h * 0.6, w, h * 0.4);
    c.fillStyle = "#fff"; c.font = `700 40px ${F}`; c.fillText("Your movie", 40, h - 74);
    c.fillStyle = "rgba(255,255,255,.28)"; roundRect(c, 40, h - 46, w - 80, 8, 4); c.fill();
    c.fillStyle = "#8fd3ff"; roundRect(c, 40, h - 46, Math.max(10, (w - 80) * ((t * 0.04) % 1)), 8, 4); c.fill();
  });
  const device = (w, h, depth, r, mat) => {
    const d = new Group();
    const body = new Mesh(new RoundedBoxGeometry(w + 0.07, h + 0.07, depth, mobile ? 3 : 6, r), mat); body.castShadow = true;
    const face = new Mesh(new PlaneGeometry(w, h), screenMat(tex)); face.position.z = depth / 2 + 0.003;
    d.add(body, face); return d;
  };
  const tv = device(2.5, 1.406, 0.07, 0.03, M.graphite()); tv.position.set(0, 0.42, -0.35);
  const neck = new Mesh(new RoundedBoxGeometry(0.34, 0.5, 0.05, 3, 0.02), M.titanium()); neck.position.set(0, -0.5, -0.4);
  const foot = new Mesh(new RoundedBoxGeometry(1.1, 0.04, 0.5, 3, 0.02), M.titanium()); foot.position.set(0, -0.76, -0.35); foot.castShadow = true;
  const tablet = device(1.02, 0.574, 0.05, 0.02, M.titanium()); tablet.position.set(0.95, -0.42, 0.42);
  const phone = device(0.62, 0.349, 0.045, 0.02, M.titanium()); phone.position.set(-0.98, -0.5, 0.5);
  g.add(tv, neck, foot, tablet, phone);
  g.userData.tick = (t, dt) => {
    paint(t, dt);
    tablet.rotation.set(-0.16, -0.25, 0); tablet.position.y = -0.42 + Math.sin(t * 1.1) * 0.03;
    phone.rotation.set(-0.16, 0.3, 0); phone.position.y = -0.5 + Math.sin(t * 1.1 + 1.6) * 0.03;
    g.rotation.y = Math.sin(t * 0.35) * 0.12; g.position.y = -0.42;
  };
  g.userData.fit = 1.12;
  return g;
}

/* ───────── 11 · Web series: a season stepping forward, episode by episode ───────── */
function buildEpisodes(mobile) {
  const g = new Group(), N = 6;
  const geo = new RoundedBoxGeometry(1.9, 1.07, 0.05, mobile ? 3 : 5, 0.025), face = new PlaneGeometry(1.84, 1.01);
  const cards = Array.from({ length: N }, (_, i) => {
    const tex = labelTexture(640, 352, (c, w, h) => {
      drawFilm(c, w, h, 20 + i * 17, PALETTES[(i + 1) % PALETTES.length]);
      const v = c.createLinearGradient(0, h * 0.35, 0, h); v.addColorStop(0, "rgba(4,6,14,0)"); v.addColorStop(1, "rgba(4,6,14,.88)");
      c.fillStyle = v; c.fillRect(0, 0, w, h);
      c.fillStyle = "#8fd3ff"; c.font = `600 24px ${MONO}`; c.fillText(`S1 · E${i + 1}`, 34, h - 82);
      c.fillStyle = "#fff"; c.font = `700 46px ${F}`; c.fillText(`Episode ${i + 1}`, 34, h - 34);
      c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.arc(w - 66, h - 58, 30, 0, 7); c.fill();
      c.fillStyle = "#0b1430"; c.beginPath(); c.moveTo(w - 75, h - 73); c.lineTo(w - 51, h - 58); c.lineTo(w - 75, h - 43); c.fill();
    });
    const card = new Group();
    const body = new Mesh(geo, new MeshPhysicalMaterial({ color: 0x3a4566, metalness: 0.6, roughness: 0.35, clearcoat: 0.8, transparent: true })); body.castShadow = true;
    const f = new Mesh(face, new MeshBasicMaterial({ map: tex, transparent: true })); f.position.z = 0.028;
    card.add(body, f); g.add(card);
    return { card, mats: [body.material, f.material], f };
  });
  g.userData.tick = (t) => {
    const u = t / 2.4, k = Math.min(1, (u % 1) / 0.4), step = Math.floor(u) + k * k * (3 - 2 * k);
    cards.forEach(({ card, mats, f }, i) => {
      const o = ((((i - step + 1) % N) + N) % N) - 1; // -1 leaving · 0 front · N-2 far back
      const out = Math.max(0, -o), back = Math.max(0, o);
      card.position.set(back * 0.16, -0.32 + back * 0.3 - out * 0.35, 0.85 - back * 0.42 + out * 0.35);
      card.rotation.x = -0.1 - out * 0.5;
      const op = Math.min(1, 1 - out) * Math.min(1, Math.max(0, N - 1 - o));
      mats.forEach((m) => { m.opacity = op; }); card.visible = op > 0.01;
      f.material.color.setScalar(1.02 - Math.min(0.72, back * 0.2));
      card.renderOrder = 10 - Math.round(o);
    });
    g.rotation.set(0.05, -0.38 + Math.sin(t * 0.3) * 0.12, 0); g.position.set(-0.25, -0.35, 0);
  };
  g.userData.fit = 1.08;
  return g;
}

/* ───────── 12 · Theatre distribution: a small auditorium, house lights down ───────── */
function buildTheatre(mobile) {
  const g = new Group();
  const [tex, paint] = liveTexture(720, 306, (c, w, h, t) => drawFilm(c, w, h, t * 3, PALETTES[2]));
  const wall = new Group(); wall.position.set(0, -0.5, -1.0); wall.rotation.x = -0.26; g.add(wall); // leans back toward the lens
  const screen = new Mesh(new PlaneGeometry(2.5, 1.06), screenMat(tex, 1.15)); screen.position.set(0, 1.0, 0);
  const frame = new Mesh(new RoundedBoxGeometry(2.62, 1.18, 0.08, 3, 0.02), satin(0x10131d, 0.7)); frame.position.set(0, 1.0, -0.05); frame.castShadow = true;
  const curtainGeo = new PlaneGeometry(0.42, 1.7, mobile ? 24 : 48, 1), cp = curtainGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 48) * 0.035);
  curtainGeo.computeVertexNormals();
  const cloth = new MeshPhysicalMaterial({ color: 0x8c1226, roughness: 0.75, sheen: 1, sheenColor: new Color(0xff5a6a), sheenRoughness: 0.4, side: DoubleSide });
  [-1.46, 1.46].forEach((x) => { const m = new Mesh(curtainGeo, cloth); m.position.set(x, 0.86, 0.05); m.castShadow = true; wall.add(m); });
  wall.add(screen, frame);
  // raked floor and seats
  const RAKE = 0.03, rows = 5, per = 9;
  const seat = new MeshPhysicalMaterial({ color: 0xc01c34, roughness: 0.7, sheen: 1, sheenColor: new Color(0xff7a86), sheenRoughness: 0.5 });
  const floorMat = new MeshPhysicalMaterial({ color: 0x1b2133, roughness: 0.85 });
  const backs = new InstancedMesh(new RoundedBoxGeometry(0.2, 0.26, 0.06, 3, 0.025), seat, rows * per);
  const pads = new InstancedMesh(new RoundedBoxGeometry(0.2, 0.06, 0.18, 2, 0.02), seat, rows * per);
  backs.castShadow = true;
  const d = new Object3D(), lamps = [];
  for (let r = 0; r < rows; r++) {
    const y = -0.72 + r * RAKE, z = -0.35 + r * 0.36;
    const step = new Mesh(new BoxGeometry(2.7, 0.16 + r * RAKE, 0.36), floorMat); step.position.set(0, y - (0.16 + r * RAKE) / 2, z); step.receiveShadow = true; g.add(step);
    [-1.28, 1.28].forEach((x) => { const l = new Mesh(new BoxGeometry(0.03, 0.012, 0.2), hdr(2.2, 1.3, 0.5)); l.position.set(x, y + 0.008, z); g.add(l); lamps.push(l); });
    for (let i = 0; i < per; i++) {
      const o = i - (per - 1) / 2, k = r * per + i;
      d.position.set(o * 0.262, y + 0.2, z + 0.1 - o * o * 0.006); d.rotation.set(0.14, -o * 0.02, 0); d.updateMatrix(); backs.setMatrixAt(k, d.matrix);
      d.position.set(o * 0.262, y + 0.09, z - 0.02 - o * o * 0.006); d.rotation.set(0, -o * 0.02, 0); d.updateMatrix(); pads.setMatrixAt(k, d.matrix);
    }
  }
  g.add(backs, pads);
  const spill = new PointLight(0xff9a6a, 2.4, 5, 1.2); spill.position.set(0, 0.75, -0.35); g.add(spill);
  // projector beam: bright at the booth, fading out toward the screen corners
  const beam = new CylinderGeometry(0.03, 1, 2.75, 4, 1, true); beam.rotateY(Math.PI / 4); beam.rotateX(Math.PI / 2);
  const beamMesh = new Mesh(beam, new ShaderMaterial({
    transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, uniforms: { uK: { value: 0.1 } },
    vertexShader: "varying float vK; void main(){ vK = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying float vK; uniform float uK; void main(){ gl_FragColor = vec4(vec3(1.0, 0.8, 0.66), uK * vK * vK); }",
  }));
  beamMesh.scale.set(1.77, 0.75, 1); beamMesh.position.set(0, 0.5, 0.38); g.add(beamMesh);
  g.userData.tick = (t, dt) => {
    paint(t, dt);
    spill.intensity = 2.4 + Math.sin(t * 2.3) * 0.4 + Math.sin(t * 5.1) * 0.2;
    beamMesh.material.uniforms.uK.value = 0.1 + Math.sin(t * 7) * 0.01;
    g.rotation.set(0.4, -0.3 + Math.sin(t * 0.3) * 0.12, 0); g.position.set(0, -0.12, 0);
  };
  g.userData.fit = 1.05;
  return g;
}

/* ───────── 13 · Movie marketing: a director's megaphone, mid-announcement ───────── */
function buildMegaphone(mobile, stage) {
  const g = new Group(), horn = new Group(), seg = mobile ? 64 : 128;
  const outer = [], n = 28;
  for (let i = 0; i <= n; i++) { const u = i / n; outer.push(new Vector2(0.17 + 0.3 * u + 0.36 * Math.pow(u, 5), u * 1.55)); }
  const shell = new Mesh(new LatheGeometry(outer, seg), stage.dim(new MeshPhysicalMaterial({ color: 0xe8ecf6, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25, side: DoubleSide }), 0.6));
  const band = new Mesh(new LatheGeometry(outer.slice(8, 15).map((p) => new Vector2(p.x + 0.006, p.y)), seg), satin(0x2f6bff, 0.3));
  const rim = new Mesh(new TorusGeometry(outer[n].x, 0.032, 16, seg), M.brass()); rim.rotation.x = Math.PI / 2; rim.position.y = 1.55;
  const driver = new Mesh(new CylinderGeometry(0.27, 0.23, 0.4, 64), satin(0x2a3350, 0.4)); driver.position.y = -0.16;
  const collar = new Mesh(new TorusGeometry(0.265, 0.022, 12, 64), M.steel()); collar.rotation.x = Math.PI / 2; collar.position.y = 0.05;
  const cone = new Mesh(new SphereGeometry(0.13, 32, 16), M.brass()); cone.position.y = 0.5;
  const grip = new Mesh(new RoundedBoxGeometry(0.62, 0.17, 0.17, 4, 0.07), satin(0x2a3350, 0.5)); grip.position.set(0.52, 0.02, 0); grip.rotation.z = -0.18;
  const trigger = new Mesh(new RoundedBoxGeometry(0.16, 0.05, 0.08, 2, 0.02), satin(0xff5a4f, 0.3)); trigger.position.set(0.46, 0.14, 0); trigger.rotation.z = -0.18;
  horn.add(shell, band, rim, driver, collar, cone, grip, trigger);
  [shell, driver, grip].forEach((m) => { m.castShadow = true; });
  const waves = Array.from({ length: 4 }, () => {
    const m = new Mesh(new TorusGeometry(0.8, 0.011, 10, seg), new MeshBasicMaterial({ color: new Color(0.7, 1.5, 2.4), transparent: true, depthWrite: false, blending: AdditiveBlending }));
    m.rotation.x = Math.PI / 2; horn.add(m); return m;
  });
  horn.rotation.z = -Math.PI / 2 + 0.24; horn.position.set(-0.95, -0.2, 0);
  g.add(horn);
  g.userData.tick = (t) => {
    waves.forEach((w, i) => { const u = (t * 0.38 + i / 4) % 1; w.position.y = 1.62 + u * 0.95; w.scale.setScalar(1 + u * 0.35); w.material.opacity = Math.sin(u * Math.PI) * 0.85; });
    horn.position.y = -0.22 + Math.sin(t * 1.2) * 0.03;
    trigger.position.y = 0.14 - Math.max(0, Math.sin(t * 2.4)) * 0.02;
    g.rotation.set(0.05, -0.62 + Math.sin(t * 0.35) * 0.16, 0);
  };
  g.userData.fit = 1.08;
  return g;
}

/* ───────── 14 · Games: a controller being played ───────── */
function buildController(mobile, stage) {
  const g = new Group();
  const s = new Shape();
  s.moveTo(0, 0.44);
  s.bezierCurveTo(0.35, 0.44, 0.4, 0.56, 0.72, 0.54); s.bezierCurveTo(1.12, 0.5, 1.24, 0.1, 1.36, -0.42);
  s.bezierCurveTo(1.46, -0.9, 1.12, -1.04, 0.92, -0.74); s.bezierCurveTo(0.76, -0.5, 0.68, -0.36, 0.42, -0.36);
  s.lineTo(-0.42, -0.36);
  s.bezierCurveTo(-0.68, -0.36, -0.76, -0.5, -0.92, -0.74); s.bezierCurveTo(-1.12, -1.04, -1.46, -0.9, -1.36, -0.42);
  s.bezierCurveTo(-1.24, 0.1, -1.12, 0.5, -0.72, 0.54); s.bezierCurveTo(-0.4, 0.56, -0.35, 0.44, 0, 0.44);
  const body = new Mesh(new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelOffset: -0.04, bevelSegments: mobile ? 5 : 12, curveSegments: mobile ? 16 : 40 }), stage.dim(new MeshPhysicalMaterial({ color: 0xb3bccf, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 }), 0.3));
  body.geometry.translate(0, 0, -0.08); body.castShadow = true; body.receiveShadow = true;
  const top = 0.21, dark = stage.dim(satin(0x1a2030, 0.45), 0.4);
  const pad = new Mesh(new RoundedBoxGeometry(0.62, 0.34, 0.04, 4, 0.018), dark); pad.position.set(0, 0.2, top);
  const bar = new Mesh(new RoundedBoxGeometry(0.62, 0.022, 0.02, 2, 0.008), hdr(0.35, 1.0, 2.8)); bar.position.set(0, 0.005, top + 0.012);
  g.add(body, pad, bar);
  // thumbsticks
  const capProf = [[0, 0.13], [0.1, 0.13], [0.13, 0.15], [0.155, 0.145], [0.165, 0.115], [0.14, 0.09], [0.07, 0.07], [0.06, 0]].map(([x, y]) => new Vector2(x, y));
  const stick = (x) => {
    const well = new Mesh(new TorusGeometry(0.185, 0.022, 14, 64), M.steel()); well.position.set(x, -0.16, top + 0.002);
    const floor = new Mesh(new CylinderGeometry(0.18, 0.18, 0.02, 48), dark); floor.rotation.x = Math.PI / 2; floor.position.set(x, -0.16, top);
    const st = new Group(); st.position.set(x, -0.16, top);
    const cap = new Mesh(new LatheGeometry(capProf, 48), new MeshPhysicalMaterial({ color: 0x232c42, roughness: 0.5, clearcoat: 0.5, side: DoubleSide })); cap.rotation.x = Math.PI / 2; cap.castShadow = true;
    st.add(cap); g.add(well, floor, st); return st;
  };
  const L = stick(-0.43), R = stick(0.43);
  // d-pad, one bevelled cross
  const c = new Shape(), a = 0.055, b = 0.17;
  [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  const dpad = new Mesh(new ExtrudeGeometry(c, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3 }), dark); dpad.position.set(-0.85, 0.16, top - 0.005); dpad.castShadow = true; g.add(dpad);
  const btns = [["#4ff0b5", 0, 0.15], ["#ff7aa8", 0.15, 0], ["#8fd3ff", 0, -0.15], ["#ffcc66", -0.15, 0]].map(([hex, x, y]) => {
    const m = new Mesh(new CylinderGeometry(0.066, 0.07, 0.06, 40), new MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.3, roughness: 0.2, clearcoat: 1 }));
    m.rotation.x = Math.PI / 2; m.position.set(0.85 + x, 0.16 + y, top + 0.02); g.add(m); return m;
  });
  [-0.8, 0.8].forEach((x) => { const m = new Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.2, 4, 0.06), dark); m.position.set(x, 0.56, -0.05); m.rotation.z = x < 0 ? 0.05 : -0.05; m.castShadow = true; g.add(m); });
  g.userData.tick = (t) => {
    L.rotation.set(Math.sin(t * 1.9) * 0.28, Math.cos(t * 1.4) * 0.3, 0);
    R.rotation.set(Math.cos(t * 1.3) * 0.22, Math.sin(t * 2.1) * 0.28, 0);
    btns.forEach((m, i) => { const p = Math.max(0, Math.sin(t * 2.6 - i * 1.57)) ** 6; m.position.z = top + 0.02 - p * 0.025; m.material.emissiveIntensity = 0.3 + p * 1.6; });
    g.rotation.set(-0.42 + Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.5) * 0.28, Math.sin(t * 0.7) * 0.05);
    g.position.y = 0.12 + Math.sin(t * 1.1) * 0.04;
  };
  g.userData.fit = 1.12;
  return g;
}

const BUILDERS = [buildReel, buildTurntable, buildSatellite, buildScreens, buildEpisodes, buildTheatre, buildMegaphone, buildController];

/** phones skip the bloom chain here: eight more half-float buffers would cost more memory than the glow is worth */
export const initCinemaView = (canvas, i) => initModelView(canvas, BUILDERS[i], isMobile() ? { bloom: false } : undefined);
