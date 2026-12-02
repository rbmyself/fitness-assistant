# System Design — Fitness Assistant

## 1. Architectural Separation

To combine atmospheric Costume Contest aesthetics with rock-solid fitness math, the codebase separates **deterministic domain engines** from **stateful UI presentation**:

```
src/
├── domain/
│   ├── fitnessEngine.ts       # Pure functions: TDEE, macros, adaptive rituals, muscle fatigue
│   └── fitnessEngine.test.ts  # Property-based tests (fast-check) + unit invariants
├── data/
│   └── presets.ts             # Curated ritual templates, preset meals, initial demo state
├── App.tsx                    # Workbench shell: Ritual Chamber, Alchemist's Ledger, Shadow Vigil
├── main.tsx                   # React 19 root mount
└── styles.css                 # Hallmark atmospheric styles consuming ../tokens.css
```

## 2. Domain Invariants (Verified via Property-Based Testing)

1. **Macro Energy Identity**: For all non-negative `(p, c, f)`, `computeMacroKcal(p, c, f) === Math.round(4 * p + 4 * c + 9 * f)` and is monotonically non-decreasing in each macro.
2. **TDEE Monotonicity**: Holding age and physiological constant fixed, `computeTdee` strictly increases with `massKg`, `heightCm`, `activityMultiplier`, and `workoutActiveKcal`.
3. **Volume Non-Negativity & Additivity**: Adding a completed set `(weightKg >= 0, reps >= 1)` increases total training volume by exactly `Math.round(weightKg * reps)`.
4. **Fatigue Bounding**: Regardless of set count or load, `computeMuscleFatigue` always clamps every muscle group score within `[0, 100]`.

## 3. Costume Contest Visual System

- **Genre**: Atmospheric Nocturne (`Midnight` / Obsidian Grimoire)
- **Typography (2+1 Rule)**:
  - Display: `Fraunces` (roman `font-style: normal`, weight 700)
  - Body: `Geist` (weight 400 / 500)
  - Outlier: `JetBrains Mono` (wordmark sigil + tabular timers/metrics)
- **Surface Hierarchy**: Elevation via OKLCH lightness steps (`14% -> 18% -> 22%`) rather than muddy drop shadows or glassmorphism.
- **Accent Discipline**: Ember (`--color-accent`) marks active rituals, focus rings, and vitality progress; spectral violet (`--color-spectral`) marks recovery advisories.
