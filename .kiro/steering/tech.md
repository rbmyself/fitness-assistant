# Technical Steering — Stack & Quality Gates

## Stack
- **Runtime & Bundler**: Vite 6 + React 19 + TypeScript 5.7 (`strict: true`)
- **Styling**: Token-driven CSS (`tokens.css` + `src/styles.css`) with zero runtime CSS-in-JS overhead
- **Testing**: Vitest + `fast-check` for property-based testing (PBT) of physiological and training formulas
- **Deployment**: Static build (`base: './'`) deployed via GitHub Actions to GitHub Pages

## Engineering Rules
- Keep all physiological formulas (`computeBmr`, `computeTdee`, `computeMacroKcal`, `computeMuscleFatigue`) pure and deterministic in `src/domain/fitnessEngine.ts`.
- Never place `.kiro/` in `.gitignore`.
- Run `npm run verify` (`tsc --noEmit && vitest run`) before any commit or build.
