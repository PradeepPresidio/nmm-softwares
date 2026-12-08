# NMM Softwares — website (v2)

```bash
npm install
npm run dev       # http://localhost:5173
npm run build && npm run preview   # production build on http://localhost:4173
```

## What's inside
- **Vite + vanilla JS + Three.js.** No frameworks and no 3D model files: every object is procedural.
- **`src/gl/stage.js`**: the shared real-time stage.
  - PBR renderer with a PMREM studio environment and soft PCF shadows.
  - 4× MSAA half-float post chain: UnrealBloom, then ACES tone mapping.
  - Adaptive pixel ratio.
  - Renders only while on screen and while the tab is visible.
- **`src/gl/hero.js`**: the hero "engine".
  - Liquid-metal core displaced in the vertex shader (simplex noise, with normals re-derived on the GPU).
  - Gimbal rings with instanced ticks, a lathe-turned pedestal and energy conduits.
  - Six clickable glass (transmission) service modules.
- **`src/gl/showcase.js`**: six procedural service models with spring transitions and drag-to-rotate.
  - A phone with a live UI.
  - Phase-locked meshing gears.
  - An exploded web-page layer stack.
  - A server rack.
  - A swatch fan.
  - A QA shield.
- **`src/gl/wave.js`**: the final CTA, a single instanced draw call of bevelled blocks with pointer ripples.
- **`src/ui/devops.js`**: the simulated deploy/outage pipeline. **`src/ui/engage.js`**: pricing, the EMI calculator and the WhatsApp brief.
- **`src/data.js`**: all service and industry copy, taken from the company profile PDF.

## Notes
- The DevOps demo and the EMI split are illustrative, and are labelled that way on the page.
- Nothing animates in on scroll. Content is always visible; motion lives in the 3D and in small looping visuals.
- `prefers-reduced-motion` freezes the 3D to a still frame and stops the CSS loops.
- The v1 design is archived in `.v1-backup/`.
