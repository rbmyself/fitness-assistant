# Fitness Assistant — Obsidian Training Grimoire

> Built with **Kiro** for **Kiroween 2026** (*Costume Contest* Category) · Licensed under **MIT**

**Fitness Assistant** is an atmospheric, nocturnal personal workout, nutrition, and recovery coach crafted for low-light gyms and evening training routines. Instead of blinding white spreadsheet dashboards, it pairs deterministic sports-science calculations with a bespoke gothic dark-mode interface where completing sets fuels your **Vitality Flame** and neglecting recovery awakens **Shadow Fatigue**.

---

## Key Features

- **Ritual Chamber (Adaptive Workout Coach)**: Generates equipment-aware (`Barbell & Rack`, `Dumbbells Only`, `Bodyweight Nocturne`) and readiness-calibrated (`1–10`) strength, conditioning, and mobility routines with interactive set logging and a live tabular rest timer (`+15s`, pause, skip).
- **Alchemist's Ledger (Mifflin-St Jeor TDEE & Macro Engine)**: Computes dynamic Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE) alongside deterministic macronutrient tracking (`4P + 4C + 9F`) and **Spectral Progress Rings**.
- **Shadow Vigil (Anatomical Fatigue & Recovery Advisor)**: Maps cumulative set volume onto a 6-zone anatomical SVG silhouette (`Chest`, `Back`, `Legs`, `Shoulders`, `Arms`, `Core`) and prescribes targeted deload or mobility protocols before overtraining sets in.
- **Gym-Ready Obsidian UI**: Locked OKLCH design tokens (`tokens.css`), WCAG AA contrast ratios, full keyboard focus rings, and `prefers-reduced-motion` support.

---

## Built with Kiro (`/.kiro`)

The root [`/.kiro`](./.kiro) directory is tracked in Git and documents our spec-driven workflow:

- **Specs (`.kiro/specs/fitness-assistant/`)**:
  - [`requirements.md`](./.kiro/specs/fitness-assistant/requirements.md) — EARS-formatted functional and accessibility requirements
  - [`design.md`](./.kiro/specs/fitness-assistant/design.md) — Domain architecture, mathematical invariants, and token rules
  - [`tasks.md`](./.kiro/specs/fitness-assistant/tasks.md) — Spec-to-implementation checklist
- **Steering (`.kiro/steering/`)**:
  - [`product.md`](./.kiro/steering/product.md), [`tech.md`](./.kiro/steering/tech.md), [`ui-costume-theme.md`](./.kiro/steering/ui-costume-theme.md)
- **Agent Hooks (`.kiro/hooks/`)**:
  - [`validate-domain-and-theme.kiro.hook`](./.kiro/hooks/validate-domain-and-theme.kiro.hook) — Triggers `npm run verify` on source/token edits
- **Property-Based Testing (`fast-check` + `Vitest`)**:
  - [`src/domain/fitnessEngine.test.ts`](./src/domain/fitnessEngine.test.ts) verifies TDEE monotonicity, `4P + 4C + 9F` calorie identity, progressive-overload volume additivity, and `[0, 100]` muscle fatigue clamping across randomized inputs.

---

## Quick Start

```bash
npm install
npm run verify   # TypeScript strict check + Vitest property-based test suite
npm run dev      # Start local Vite dev server
npm run build    # Build static bundle into ./dist
```

## License

Released under the [MIT License](./LICENSE).
