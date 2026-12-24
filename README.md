# Bridge Deck Pour & Screed

Standalone interactive 3D diorama illustrating bridge deck concrete placement, ACI 305R evaporation rate (Menzel formula) plastic shrinkage cracking, wet curing mitigation, and steel girder dead-load camber deflection over an early-morning misty river valley.

> **Educational visualization only** — not for bridge deck design, camber approval, or PE sign-off. Always defer to project plans, specifications, and the Engineer of Record.

## Features

- **ACI 305R / Menzel Evaporation Model:** Adjust **Ambient Air Temperature**, **Relative Humidity**, **Wind Speed**, and toggle **Fogger & Burlap** wet curing to watch effective evaporation rates against the typical `0.20 lb/ft²/h` (`0.98 kg/m²/h`) plastic shrinkage threshold—with a live shrinkage crack web emerging on the fresh concrete deck when exceeded.
- **Girder Camber & Pour Sequence:** Compare **Symmetrical / Balanced**, **Continuous End-to-End**, and **Midspan Heavy (Unbalanced)** pour sequences while scrubbing **Pour Progress** (`10%–98%`) to see all 5 weathering-steel plate girders, SIP decking, and wet concrete flex in real time.
- **Dawn River Valley 3D Diorama:** Layered bedrock/clay river channel, reflective dawn water with ripples, drifting valley mist, 44 low-poly pines/birches, granite riprap abutments, twin hammerhead river piers, animated Bid-Well truss roller screed, concrete boom pump truck, spinning ready-mix trucks, and dawn light towers.
- **Dual Unit System:** Live **US Customary / SI Metric** toggle (`°F`/`°C`, `mph`/`km/h`, `lb/ft²/h`/`kg/m²/h`, `in`/`mm`).
- **Performance:** Vanilla Three.js + Vite ES modules, capped pixel ratio (`1.5`), baked shadow map (`autoUpdate = false`), zero per-frame allocations, and zero live-HUD backdrop blurs.
- **Discreet Video Export:** Press `R` (or click the small footer `Rec` trigger) to run a 16-second automated orbit export in `1:1` or `16:9` at `1080p`, `2K`, or `4K`.

## Local Development

```bash
npm install
npm run dev
```

Build for static hosting (e.g., GitHub Pages with `base: './'`):

```bash
npm run build
npm run preview
```
