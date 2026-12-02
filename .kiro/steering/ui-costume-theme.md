# UI Costume Theme Steering — Obsidian Grimoire

## Token Discipline
- Every color, font family, spacing unit, border radius, and easing curve MUST reference a CSS custom property declared in `tokens.css`.
- Never hardcode `#000000`, `#ffffff`, or raw hex/rgb literals inside components or stylesheets.

## Typography & Contrast
- Headings (`h1`, `h2`, `h3`) use `--font-display` (`Fraunces`) in upright roman style (`font-style: normal` — never italic headers).
- Body copy uses `--font-body` (`Geist`) at `>= 4.5:1` WCAG contrast against `--color-paper` and `--color-paper-2`.
- Weights, reps, calories, and countdown timers use `--font-outlier` (`JetBrains Mono`) with `font-variant-numeric: tabular-nums`.

## Motion & Accessibility
- Animate only `transform` and `opacity` using `--ease-out`, `--ease-in`, or `--ease-in-out`.
- Provide instant `:focus-visible` outlines (`>= 3:1` contrast) and full `@media (prefers-reduced-motion: reduce)` support.
- Ensure zero horizontal scroll from `320px` mobile viewports upward (`overflow-x: clip` on `html, body`).
