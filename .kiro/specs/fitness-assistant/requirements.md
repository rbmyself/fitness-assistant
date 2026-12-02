# Requirements Specification — Fitness Assistant (Kiroween 2026 · Costume Contest)

## Overview

**Fitness Assistant** reimagines personal strength, nutrition, and recovery coaching as an atmospheric nocturnal grimoire tailored for low-light gyms and evening training sessions. Every visual choice in the **Costume Contest** theme directly enhances focus, contrast, and workout ergonomics.

## EARS Functional & Design Requirements

### R1 · Adaptive Workout Ritual Generation
- **WHEN** an athlete selects available equipment (`barbell`, `dumbbell`, or `bodyweight`), a training focus (`upper`, `lower`, `conditioning`, or `mobility`), and a daily readiness score (`1–10`), **THE SYSTEM SHALL** generate a structured workout ritual with calibrated set counts, rep targets, and rest intervals.
- **IF** daily readiness is `<= 4`, **THEN THE SYSTEM SHALL** automatically attenuate working volume and prioritize restorative tempo cues to prevent overtraining.

### R2 · Live Set Logging, Vitality Flame & Rest Timer
- **WHEN** an athlete marks a set complete with weight (`kg`) and repetitions, **THE SYSTEM SHALL** accumulate total session volume (`weight * reps`), increment estimated active kilocalories, trigger the ember completion state, and start the exercise's rest countdown timer.
- **WHILE** the rest timer is active, **THE SYSTEM SHALL** display tabular numerals (`tabular-nums`) and support `+15s`, `Pause/Resume`, and `Skip Rest` controls without layout shift.

### R3 · Mifflin-St Jeor TDEE & Deterministic Macro Engine
- **WHEN** athlete profile metrics (`massKg`, `heightCm`, `ageYears`, `sexConstant`, `activityMultiplier`) or logged workout kcal change, **THE SYSTEM SHALL** compute BMR and dynamic TDEE via:
  `BMR = 10 * massKg + 6.25 * heightCm - 5 * ageYears + sexConstant`
  `TDEE = round(BMR * activityMultiplier + loggedWorkoutKcal * 0.35)`
- **WHEN** macronutrients (`proteinG`, `carbsG`, `fatG`) are logged, **THE SYSTEM SHALL** compute deterministic energy intake as `4 * proteinG + 4 * carbsG + 9 * fatG` kcal.

### R4 · Shadow Fatigue & Muscle Recovery Advisor
- **WHEN** sets are completed for a movement targeting specific muscle groups (`chest`, `back`, `legs`, `shoulders`, `arms`, `core`), **THE SYSTEM SHALL** update per-muscle fatigue scores clamped strictly to `[0, 100]`.
- **IF** any muscle group reaches fatigue `>= 72`, **THEN THE SYSTEM SHALL** flag that region as `Shadow Fatigue` on the anatomical SVG silhouette and surface a concrete deload or mobility prescription.

### R5 · Costume Contest Obsidian UI & Accessibility
- **THE SYSTEM SHALL** enforce locked OKLCH tokens (`tokens.css`) on dark obsidian surfaces (`L = 14%–22%`), warm parchment ink (`L = 94%`), and WCAG AA contrast ratios (`>= 4.5:1` for body text, `>= 3:1` for UI boundaries and focus rings).
- **WHERE** `prefers-reduced-motion: reduce` is enabled, **THE SYSTEM SHALL** collapse spatial transitions into `<= 150ms` opacity crossfades.
