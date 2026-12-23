import {
  Group, Mesh, IcosahedronGeometry, TorusGeometry, BoxGeometry, SphereGeometry, PlaneGeometry, LatheGeometry,
  TubeGeometry, CatmullRomCurve3, Vector2, Vector3, Color, Fog, DirectionalLight, PointLight, InstancedMesh, Object3D,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShaderMaterial, AdditiveBlending, DoubleSide, Raycaster,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStage, reducedMotion } from "./stage.js";
import { liquidMetal, canvasTexture, roundRect } from "./materials.js";

const SERVICES = [
  ["App Development", "</>"], ["Maintenance", "↻"], ["Websites", "◰"],
  ["Hosting & DevOps", "⇡"], ["UI/UX Design", "◐"], ["QA & Testing", "✓"],
  ["Movies & OTT", "▶", "07–12"], ["Games", "✛", "13"],
];

// orbit slot per module, so movies and games open beside the core rather than behind it
const SLOT = [0, 2, 4, 5, 6, 7, 3, 1];

export function initHeroScene(canvas, { onSelect, hud } = {}) {
  const BG = "#06080f";
  const stage = createStage(canvas, { background: BG, fov: 30, exposure: matchMedia("(max-width: 760px)").matches ? 0.9 : 1.05, bloom: { strength: 0.42, radius: 0.5, threshold: 1.0 }, envIntensity: 1 });
  const { scene, camera, mobile } = stage;
  const still = reducedMotion();
  scene.fog = new Fog(BG, 13, 30);

  /* ── lighting: key with soft shadows + two coloured rims that orbit ── */
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 9, 6);
  key.castShadow = !mobile;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  scene.add(key);
  const rimA = new PointLight(0x2f6bff, 10, 14, 1.6), rimB = new PointLight(0x9a7dff, 8, 14, 1.6);
  scene.add(rimA, rimB);

  const F = -2.78; // floor height
  const rig = new Group();
  scene.add(rig);

  /* ── floor: brushed dark metal with an emissive engineering grid ── */
  const grid = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(120,160,255,0.55)"; c.lineWidth = 2;
    c.strokeRect(0, 0, w, h);
    c.strokeStyle = "rgba(120,160,255,0.16)"; c.lineWidth = 1;
    for (let i = 1; i < 8; i++) { const p = (i * w) / 8; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); }
  }, { repeat: true });
  grid.repeat.set(14, 14);
  const floor = new Mesh(new PlaneGeometry(56, 56), stage.dim(new MeshStandardMaterial({
    color: 0x05070d, metalness: 0.5, roughness: 0.42, emissive: 0x3a5cff, emissiveIntensity: 0.4, emissiveMap: grid,
  }), 0.25));
  floor.rotation.x = -Math.PI / 2; floor.position.y = F; floor.receiveShadow = true;
  scene.add(floor);

  /* ── pedestal: a turned (lathe) part with stepped bevels and an emissive inlay ── */
  const prof = [[0, 0], [1.9, 0], [1.95, 0.05], [1.95, 0.16], [1.7, 0.2], [1.55, 0.22], [1.5, 0.3], [1.2, 0.34], [1.15, 0.4], [0.6, 0.44], [0, 0.44]]
    .map(([x, y]) => new Vector2(x, y));
  const steel = new MeshPhysicalMaterial({ color: 0x2c3448, metalness: 1, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const pedestal = new Mesh(new LatheGeometry(prof, mobile ? 64 : 192), steel);
  pedestal.position.y = F; pedestal.castShadow = pedestal.receiveShadow = true;
  rig.add(pedestal);
  const inlay = new Mesh(new TorusGeometry(1.62, 0.018, 12, 256), new MeshBasicMaterial({ color: new Color(0.35, 0.75, 2.4) }));
  inlay.rotation.x = Math.PI / 2; inlay.position.y = F + 0.215;
  rig.add(inlay);

  /* ── the core: liquid metal on a dense icosphere ── */
  const coreMat = stage.dim(liquidMetal({ amp: 0.1, freq: 0.75, color: 0x8f9bb3, roughness: 0.1 }), 0.7);
  const core = new Mesh(new IcosahedronGeometry(1.0, mobile ? 24 : 96), coreMat);
  core.castShadow = true;
  rig.add(core);

  /* ── gimbal: three nested rings with bezel ticks, each spinning on its own axis ── */
  const ringMat = stage.dim(new MeshPhysicalMaterial({ color: 0xb4c0dc, metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06 }), 0.6);
  const tickMat = new MeshStandardMaterial({ color: 0x8a96b4, metalness: 1, roughness: 0.3 });
  const beadMat = new MeshBasicMaterial({ color: new Color(0.4, 0.9, 1.8) });
  const dummy = new Object3D();
  const gimbal = [1.62, 2.02, 2.42].map((r, k) => {
    const g = new Group();
    const ring = new Mesh(new TorusGeometry(r, 0.05, mobile ? 16 : 40, mobile ? 160 : 420), ringMat);
    ring.castShadow = true;
    g.add(ring);
    const n = (mobile ? 24 : 48) + k * (mobile ? 6 : 12);
    const ticks = new InstancedMesh(new RoundedBoxGeometry(0.03, 0.07, 0.07, 2, 0.008), tickMat, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, long = i % 4 === 0;
      dummy.position.set(Math.cos(a) * (r + 0.09), Math.sin(a) * (r + 0.09), 0);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.scale.set(1, long ? 1.8 : 1, 1);
      dummy.updateMatrix(); ticks.setMatrixAt(i, dummy.matrix);
    }
    ticks.castShadow = true;
    g.add(ticks);
    const beads = [0].map(() => { const b = new Mesh(new SphereGeometry(0.055, 16, 10), beadMat); g.add(b); return b; });
    g.userData = { r, beads, speed: [0.35, -0.27, 0.21][k] };
    rig.add(g);
    return g;
  });

  /* ── energy conduits from the floor into the core, with travelling pulses ── */
  const conduitMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uBoost;
      void main(){
        float d = fract(vUv.x * 3.0 - uTime * (0.55 + uBoost));
        float pulse = smoothstep(0.0, 0.08, d) * smoothstep(0.32, 0.08, d);
        float base = 0.12 + 0.1 * smoothstep(0.0, 1.0, vUv.x);
        gl_FragColor = vec4(vec3(0.35, 0.8, 2.6) * (base + pulse * (1.8 + uBoost * 3.0)), base + pulse);
      }`,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const curve = new CatmullRomCurve3([
      new Vector3(Math.cos(a) * 7, F + 0.02, Math.sin(a) * 7),
      new Vector3(Math.cos(a) * 3.6, F + 0.05, Math.sin(a) * 3.6),
      new Vector3(Math.cos(a) * 2.05, F + 0.25, Math.sin(a) * 2.05),
      new Vector3(Math.cos(a) * 0.9, F + 0.46, Math.sin(a) * 0.9),
    ]);
    rig.add(new Mesh(new TubeGeometry(curve, mobile ? 60 : 160, 0.022, mobile ? 6 : 10), conduitMat));
  }

  /* ── glass service modules orbiting the core; hover lifts, click opens the service ── */
  const glass = new MeshPhysicalMaterial({
    color: 0xdfe8ff, metalness: 0, roughness: 0.22, transmission: 1, thickness: 0.25, ior: 1.45,
    clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: new Color(0x9db8ff), attenuationDistance: 2.4, specularIntensity: 1,
  });
  const slab = new RoundedBoxGeometry(1.7, 0.95, 0.12, 6, 0.07);
  const modules = SERVICES.map(([name, , no], i) => {
    const g = new Group();
    const body = new Mesh(slab, glass);
    body.castShadow = true;
    const tex = canvasTexture(640, 356, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "rgba(143,211,255,0.9)";
      c.font = "600 30px 'JetBrains Mono Variable', monospace";
      c.fillText(no ?? String(i + 1).padStart(2, "0"), 34, 58);
      c.fillStyle = "#fff";
      c.font = "700 62px 'Inter Tight Variable', sans-serif";
      c.fillText(name, 34, 230);
      c.strokeStyle = "rgba(143,211,255,0.35)"; c.lineWidth = 2;
      roundRect(c, 6, 6, w - 12, h - 12, 26); c.stroke();
    });
    const face = new Mesh(new PlaneGeometry(1.62, 0.9), new MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.01, color: new Color(0.95, 0.95, 0.95) }));
    face.position.z = 0.065;
    g.add(body, face);
    g.userData = { i, phase: (SLOT[i] / SERVICES.length) * Math.PI * 2, lift: 0, face, tex };
    body.userData.module = g;
    rig.add(g);
    return g;
  });
  // fonts may still be loading on first draw: repaint the labels when they are ready
  document.fonts?.ready.then(() => modules.forEach((m, i) => m.userData.tex.userData.redraw((c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "rgba(143,211,255,0.9)"; c.font = "600 30px 'JetBrains Mono Variable', monospace";
    c.fillText(SERVICES[i][2] ?? String(i + 1).padStart(2, "0"), 34, 58);
    c.fillStyle = "#fff";
    c.font = "700 62px 'Inter Tight Variable', sans-serif"; c.fillText(SERVICES[i][0], 34, 230);
    c.strokeStyle = "rgba(143,211,255,0.35)"; c.lineWidth = 2; roundRect(c, 6, 6, w - 12, h - 12, 26); c.stroke();
  })));

  /* ── camera rig + pointer ── */
  const ptr = new Vector2(), ptrS = new Vector2();
  const ray = new Raycaster();
  let hovered = null, pulse = 0;
  const bodies = modules.map((m) => m.children[0]);
  canvas.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(bodies.filter((b) => b.parent.visible), false)[0];
    hovered = hit ? hit.object.userData.module : null;
    canvas.classList.toggle("is-hot", !!hovered);
  });
  canvas.addEventListener("pointerleave", () => { ptr.set(0, 0); hovered = null; });
  canvas.addEventListener("click", () => {
    if (hovered) { onSelect?.(hovered.userData.i); pulse = 1; }
    else pulse = 1; // a click anywhere sends a shockwave through the core
  });

  const look = new Vector3(0, -0.45, 0);
  let narrow = false;
  stage.onResize = (w, h) => {
    // keep the whole assembly framed on narrow screens
    narrow = w / h < 1.2;
    camera.fov = narrow ? 46 : 30;
    camera.updateProjectionMatrix();
  };

  let hudT = 0;
  stage.onTick((t, dt) => {
    const time = still ? 4 : t;
    ptrS.lerp(ptr, Math.min(1, dt * 6));
    const yaw = 0.35 + Math.sin(time * 0.08) * 0.25 + ptrS.x * 0.35;
    const dist = camera.aspect < 1.2 ? 11.5 : 13.2;
    camera.position.set(Math.sin(yaw) * dist, 1.6 + ptrS.y * 0.8, Math.cos(yaw) * dist);
    camera.lookAt(look);

    pulse = Math.max(0, pulse - dt * 1.2);
    coreMat.userData.uniforms.uTime.value = time;
    coreMat.userData.uniforms.uPulse.value = pulse * 0.22;
    conduitMat.uniforms.uTime.value = time;
    conduitMat.uniforms.uBoost.value = pulse;
    core.rotation.y = time * 0.15;
    core.position.y = 0.05 + Math.sin(time * 0.9) * 0.06;

    gimbal[0].rotation.set(time * 0.31, time * 0.17, 0);
    gimbal[1].rotation.set(Math.PI / 2 + Math.sin(time * 0.2) * 0.4, time * -0.23, time * 0.11);
    gimbal[2].rotation.set(time * -0.13, Math.PI / 3, time * 0.19);
    gimbal.forEach((g) => g.userData.beads.forEach((b, k) => {
      const a = time * g.userData.speed * 3 + (k / 3) * Math.PI * 2;
      b.position.set(Math.cos(a) * g.userData.r, Math.sin(a) * g.userData.r, 0);
    }));

    modules.forEach((m) => {
      const u = m.userData;
      const a = u.phase + time * 0.12;
      u.lift += ((m === hovered ? 1 : 0) - u.lift) * Math.min(1, dt * 8);
      m.position.set(Math.cos(a) * 5.4, -0.2 + Math.sin(time * 0.7 + u.i) * 0.12 + u.lift * 0.35, Math.sin(a) * 4.2);
      // never let a module sit between the camera and the core
      const cl = Math.hypot(camera.position.x, camera.position.z) || 1, cx = camera.position.x / cl, cz = camera.position.z / cl;
      const depth = m.position.x * cx + m.position.z * cz, lateral = Math.abs(m.position.x * cz - m.position.z * cx);
      const front = Math.max(0, Math.min(1, (depth - 1.2) / 1.4)) * Math.max(0, Math.min(1, 1 - (lateral - 1.4) / 1.6));
      m.visible = !narrow && front < 0.9;
      u.face.material.opacity = 1 - front;
      m.lookAt(camera.position.x, m.position.y, camera.position.z);
      m.scale.setScalar((1 + u.lift * 0.12) * (1 - front * 0.6));
      u.face.material.color.setScalar(0.95 + u.lift * 0.4);
    });

    rimA.position.set(Math.cos(time * 0.4) * 4, 1.5, Math.sin(time * 0.4) * 4);
    rimB.position.set(Math.cos(time * 0.4 + Math.PI) * 4, -0.5, Math.sin(time * 0.4 + Math.PI) * 4);

    if (hud && (hudT += dt) > 0.5) {
      hudT = 0;
      hud.textContent = `${(stage.triangles() / 1000).toFixed(0)}k tris · ${stage.fps} fps · WebGL2 · PBR + bloom`;
    }
  });
  stage.pulse = (v = 0.3) => { pulse = Math.max(pulse, v * 3); };
  return stage;
}
