# Implementation Tasks — Fitness Assistant

- [x] **T1 · Token System & Atmospheric Base**
  - Author `tokens.css` with locked OKLCH surfaces, warm parchment ink, ember/spectral accents, 4pt spacing scale, and named motion curves.
  - Configure Google Fonts (`Fraunces`, `Geist`, `JetBrains Mono`) with `display=swap` in `index.html`.
- [x] **T2 · Deterministic Fitness & Nutrition Engine (`src/domain/fitnessEngine.ts`)**
  - Implement `computeBmr`, `computeTdee`, and `computeMacroKcal`.
  - Implement `generateAdaptiveRitual(equipment, focus, readiness)` with low-readiness volume attenuation.
  - Implement `computeSessionSummary` and `computeMuscleFatigue` across all six anatomical groups.
- [x] **T3 · Property-Based Test Suite (`src/domain/fitnessEngine.test.ts`)**
  - Add `fast-check` properties verifying macro calorie identity, TDEE monotonicity, readiness scaling, and `[0, 100]` fatigue bounds.
- [x] **T4 · Interactive Costume Contest Application (`src/App.tsx`)**
  - Build floating pill navigation (`Ritual Chamber`, `Alchemist's Ledger`, `Shadow Vigil`) + persistent Vitality Streak readout.
  - Build interactive set completion, rest countdown timer (`+15s`, pause, skip), and Spectral Progress Rings.
  - Build interactive Mifflin-St Jeor TDEE calculator, macro logger, and anatomical SVG muscle fatigue silhouette.
- [x] **T5 · CI & GitHub Pages Deployment**
  - Configure Vite relative base (`./`) and `.github/workflows/deploy-pages.yml` running `npm run verify && npm run build`.
