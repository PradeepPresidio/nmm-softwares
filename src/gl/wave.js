import { InstancedMesh, Object3D, Color, DirectionalLight, PointLight, Vector2, Vector3, Raycaster, Plane, MeshPhysicalMaterial, Fog } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStage, reducedMotion } from "./stage.js";

/**
 * A field of bevelled machined blocks (one instanced draw call) driven by
 * interfering waves; the pointer drops ripples into it. Each block's tint is
 * pushed per-instance so crests catch an HDR glow that the bloom pass picks up.
 */
export function initWave(canvas) {
  const BG = "#06080f";
  const stage = createStage(canvas, { background: BG, fov: 28, exposure: 1, shadows: false, bloom: { strength: 0.5, radius: 0.6, threshold: 0.95 } });
  const { scene, camera, mobile } = stage;
  const still = reducedMotion();
  scene.fog = new Fog(BG, 14, 34);

  const NX = mobile ? 30 : 46, NZ = mobile ? 14 : 20, S = 0.52;
  const geo = new RoundedBoxGeometry(S * 0.9, 1.6, S * 0.9, mobile ? 2 : 3, 0.06);
  const mat = new MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 });
  const mesh = new InstancedMesh(geo, mat, NX * NZ);
  mesh.castShadow = mesh.receiveShadow = false;
  scene.add(mesh);
  const d = new Object3D(), c = new Color();
  for (let i = 0; i < NX * NZ; i++) mesh.setColorAt(i, c.set(0x1a2440));

  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(-6, 10, 6);
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 40 });
  key.shadow.radius = 4; key.shadow.bias = -0.0004;
  scene.add(key);
  const glow = new PointLight(0x2f6bff, 35, 16, 1.4); glow.position.set(0, 3, 0); scene.add(glow);

  // ripples dropped by the pointer
  const ripples = [];
  const ray = new Raycaster(), ndc = new Vector2(), hit = new Vector3(), plane = new Plane(new Vector3(0, 1, 0), 0);
  let lastDrop = 0, pointer = null;
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) pointer = hit.clone();
  });

  const base = new Color(0x0d1428), crest = new Color(0.35, 0.75, 2.6), mid = new Color(0x2f6bff);
  stage.onResize = () => { camera.fov = innerWidth < 960 ? 34 : 28; camera.updateProjectionMatrix(); };
  stage.onTick((t, dt) => {
    const time = still ? 2 : t;
    if (innerWidth < 960) { camera.position.set(0, 17, 15); camera.lookAt(0, -1.2, -0.5); }
    else { camera.position.set(Math.sin(time * 0.05) * 1.5, 10.5, 15.5); camera.lookAt(0, -1.2, -1.5); }
    if (pointer && time - lastDrop > 0.18) { ripples.push({ p: pointer, t: time }); lastDrop = time; pointer = null; }
    while (ripples.length && time - ripples[0].t > 4) ripples.shift();
    glow.position.x = Math.sin(time * 0.3) * 6;
    let i = 0;
    for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++, i++) {
      const px = (x - (NX - 1) / 2) * S, pz = (z - (NZ - 1) / 2) * S;
      let y = Math.sin(px * 0.45 + time * 0.9) * 0.35 + Math.cos(pz * 0.6 - time * 0.7) * 0.3 + Math.sin((px + pz) * 0.25 + time * 0.5) * 0.25;
      for (const r of ripples) {
        const age = time - r.t, dist = Math.hypot(px - r.p.x, pz - r.p.z);
        const front = dist - age * 4.5;
        y += Math.exp(-front * front * 1.4) * Math.exp(-age * 0.9) * 0.9;
      }
      d.position.set(px, y - 1.2, pz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      const k = Math.max(0, Math.min(1, (y - 0.25) / 0.9));
      c.copy(base).lerp(mid, Math.min(1, k * 1.4));
      if (k > 0.55) c.lerp(crest, (k - 0.55) / 0.45);
      mesh.setColorAt(i, c);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  });
  return stage;
}
