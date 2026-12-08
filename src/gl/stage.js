import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, ACESFilmicToneMapping, PCFSoftShadowMap,
  PMREMGenerator, WebGLRenderTarget, HalfFloatType, Clock, SRGBColorSpace,
  Mesh, PlaneGeometry, SphereGeometry, MeshBasicMaterial, BackSide, DoubleSide,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/**
 * A photographic softbox studio rendered into a cube map: black cyclorama,
 * a wide key overhead, a tall strip to one side and a cool rim behind. Metals
 * pick up long, crisp highlight streaks instead of a generic room.
 */
function studio() {
  const env = new Scene();
  env.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: 0x030408, side: BackSide })));
  const box = (w, h, k, hex, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(9, 2.2, 2.5, 0xffffff, 0, 7, 4);      // key, top-front
  box(0.7, 9, 2, 0xffffff, -8, 1, 2);     // strip, left
  box(0.5, 7, 2.2, 0xdfe8ff, 8, 0.5, -1); // kicker, right
  box(5, 5, 3, 0x6f8bff, 2, 2, -8);       // rim, back, cool
  box(14, 1, 0.6, 0x8fb2ff, 0, -6, 2);    // faint floor bounce
  return env;
}

export const isMobile = () => matchMedia("(max-width: 760px), (pointer: coarse)").matches;
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A self-contained real-time stage: PBR renderer, image-based lighting from a
 * prefiltered (PMREM) studio environment, soft shadows, and an HDR post chain
 * (4× MSAA half-float target → bloom → ACES tone mapping + sRGB output).
 * It renders only while on screen and the tab is visible.
 */
export function createStage(canvas, {
  background = "#07090f", fov = 32, exposure = 1, shadows = true,
  bloom = { strength: 0.55, radius: 0.6, threshold: 0.82 }, envIntensity = 1, maxDpr = 2,
} = {}) {
  const mobile = isMobile();
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.info.autoReset = false;
  let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : maxDpr);
  renderer.setPixelRatio(dpr);

  const scene = new Scene();
  scene.background = new Color(background);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0).texture;
  scene.environmentIntensity = envIntensity;
  pmrem.dispose();

  const camera = new PerspectiveCamera(fov, 1, 0.1, 200);

  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = bloom ? new UnrealBloomPass(undefined, bloom.strength, bloom.radius, bloom.threshold) : null;
  if (bloomPass) composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const ticks = [];
  const host = canvas.parentElement;
  let w = 0, h = 0;
  const resize = () => {
    w = host.clientWidth; h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    api.onResize?.(w, h);
  };
  new ResizeObserver(resize).observe(host);

  // render only when it can be seen
  let onScreen = false, raf = 0, running = false;
  const clock = new Clock(false);
  const frames = [];
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const t = clock.elapsedTime;
    for (const f of ticks) f(t, dt);
    renderer.info.reset();
    composer.render(dt);
    // adaptive resolution: step the pixel ratio down once if frames are slow
    frames.push(dt);
    if (frames.length === 120) {
      const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
      frames.length = 0;
      if (avg > 1 / 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); renderer.setPixelRatio(dpr); resize(); }
      api.fps = Math.round(1 / avg);
    }
  };
  const sync = () => {
    const want = onScreen && !document.hidden;
    if (want && !running) { running = true; clock.start(); raf = requestAnimationFrame(frame); }
    else if (!want && running) { running = false; clock.stop(); cancelAnimationFrame(raf); }
  };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { rootMargin: "120px" }).observe(host);
  document.addEventListener("visibilitychange", sync);

  const api = {
    renderer, scene, camera, composer, bloom: bloomPass, mobile, fps: 60, env: scene.environment,
    /** bind the environment per material so its reflection strength can be tuned individually */
    dim(mat, k) { mat.envMap = scene.environment; mat.envMapIntensity = k; return mat; },
    get size() { return { w, h }; },
    onTick(f) { ticks.push(f); },
    /** render a single frame immediately (used for first paint and reduced motion) */
    renderOnce() { resize(); composer.render(0); },
    triangles() { return renderer.info.render.triangles; },
  };
  queueMicrotask(resize);
  return api;
}
