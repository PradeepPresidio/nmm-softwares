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
 * a wide key overhead, a tall strip to one side and a cool rim behind.
 */
function studio() {
  const env = new Scene();
  env.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: 0x030408, side: BackSide })));
  const box = (w, h, k, hex, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(9, 2.2, 2.5, 0xffffff, 0, 7, 4);    // key, top-front
  box(0.7, 9, 2, 0xffffff, -8, 1, 2);     // strip, left
  box(0.5, 7, 2.2, 0xdfe8ff, 8, 0.5, -1); // kicker, right
  box(5, 5, 3, 0x6f8bff, 2, 2, -8);       // rim, back, cool
  box(14, 1, 0.6, 0x8fb2ff, 0, -6, 2);    // faint floor bounce
  return env;
}

export const isMobile = () => matchMedia("(max-width: 760px), (pointer: coarse)").matches;
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One GPU context for the whole page.
 *
 * Browsers cap live WebGL contexts (phones especially), and every context pays
 * for its own shaders, environment map and memory. Instead, a single offscreen
 * renderer draws every 3D view in turn, into the bottom-left corner of its
 * drawing buffer, and the pixels are copied straight into that view's own 2D
 * canvas in the same frame. Views are plain DOM elements, so they scroll with
 * the page with no lag, and a view that is off-screen costs nothing.
 */
let engine = null;
function getEngine() {
  if (engine) return engine;
  const mobile = isMobile();
  const gl = document.createElement("canvas");
  const renderer = new WebGLRenderer({ canvas: gl, antialias: true, powerPreference: "high-performance", stencil: false, alpha: false });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.info.autoReset = false;
  renderer.autoClear = true;
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio(), 0).texture;
  pmrem.dispose();

  const maxDpr = mobile ? 1.5 : 2;
  let dpr = Math.min(devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  let bufW = 1, bufH = 1;
  const ensure = (w, h) => {
    if (w <= bufW && h <= bufH) return;
    bufW = Math.max(bufW, Math.ceil(w)); bufH = Math.max(bufH, Math.ceil(h));
    renderer.setSize(bufW, bufH, false);
  };

  const views = new Set();
  const clock = new Clock();
  let raf = 0, frames = [], fps = 60;
  const frame = () => {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 1 / 20);
    let any = false;
    for (const v of views) {
      if (!v.visible || !v.w || !v.h) continue;
      any = true;
      v.t += dt;
      for (const f of v.ticks) f(v.t, dt);
      v.draw();
    }
    if (any) {
      frames.push(dt);
      if (frames.length === 90) {
        const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
        frames = [];
        fps = Math.round(1 / avg);
        // adaptive resolution: step the pixel ratio down while frames are slow
        if (avg > 1 / 42 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); bufW = bufH = 1; views.forEach((v) => v.resize()); }
      }
      raf = requestAnimationFrame(frame);
    }
  };
  const wake = () => { if (!raf && !document.hidden) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });

  engine = { renderer, env, mobile, views, ensure, wake, get dpr() { return dpr; }, get fps() { return fps; } };
  return engine;
}

/**
 * A 3D view drawn by the shared engine into `canvas` (a 2D canvas).
 * Same API the scenes were written against: scene, camera, onTick, onResize, dim…
 * `bloom: false` renders straight to the buffer with MSAA (cheap, for small views).
 */
export function createStage(canvas, {
  background = "#07090f", fov = 32, exposure = 1,
  bloom = { strength: 0.55, radius: 0.6, threshold: 0.82 }, envIntensity = 1,
} = {}) {
  const E = getEngine();
  const { renderer, mobile } = E;
  const ctx = canvas.getContext("2d", { alpha: false });

  const scene = new Scene();
  scene.background = new Color(background);
  scene.environment = E.env;
  scene.environmentIntensity = envIntensity;
  const camera = new PerspectiveCamera(fov, 1, 0.1, 200);

  let composer = null, bloomPass = null;
  if (bloom) {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: mobile ? 2 : 4 });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(undefined, bloom.strength, bloom.radius, bloom.threshold);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  const host = canvas.parentElement;
  let tris = 0;
  const view = {
    w: 0, h: 0, t: 0, visible: false, ticks: [],
    resize() {
      const w = host.clientWidth, h = host.clientHeight;
      view.w = w; view.h = h;
      if (!w || !h) return;
      const d = E.dpr;
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      E.ensure(w, h);
      if (composer) { composer.setPixelRatio(d); composer.setSize(w, h); }
      camera.aspect = w / h; camera.updateProjectionMatrix();
      api.onResize?.(w, h);
    },
    draw() {
      const { w, h } = view;
      renderer.toneMappingExposure = exposure;
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      renderer.setScissorTest(true);
      renderer.info.reset();
      if (composer) composer.render(1 / 60); else renderer.render(scene, camera);
      renderer.setScissorTest(false);
      tris = renderer.info.render.triangles;
      const src = renderer.domElement, cw = canvas.width, ch = canvas.height;
      ctx.drawImage(src, 0, src.height - ch, cw, ch, 0, 0, cw, ch);
    },
  };
  new ResizeObserver(() => { view.resize(); if (view.visible) view.draw(); }).observe(host);
  new IntersectionObserver(([e]) => { view.visible = e.isIntersecting; if (view.visible) E.wake(); }, { rootMargin: "80px" }).observe(host);
  E.views.add(view);

  const api = {
    renderer, scene, camera, composer, bloom: bloomPass, mobile, env: E.env,
    get fps() { return E.fps; },
    /** bind the environment per material so its reflection strength can be tuned individually */
    dim(mat, k) { mat.envMap = E.env; mat.envMapIntensity = k; return mat; },
    get size() { return { w: view.w, h: view.h }; },
    onTick(f) { view.ticks.push(f); },
    renderOnce() { view.resize(); if (view.w) { for (const f of view.ticks) f(0, 0); view.draw(); } },
    triangles() { return tris; },
  };
  queueMicrotask(() => { view.resize(); E.wake(); });
  return api;
}
