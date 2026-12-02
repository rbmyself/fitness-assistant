import React, { useEffect, useMemo, useState } from 'react';
import {
  AthleteProfile,
  CompletedSet,
  EquipmentMode,
  MealEntry,
  MuscleGroup,
  TrainingFocus,
  computeBmr,
  computeMacroKcal,
  computeMuscleFatigue,
  computeSessionSummary,
  computeTdee,
  generateAdaptiveRitual
} from './domain/fitnessEngine';
import {
  DEFAULT_PROFILE,
  INITIAL_BASELINE_FATIGUE,
  INITIAL_COMPLETED_SETS,
  INITIAL_MEALS,
  QUICK_MEAL_PRESETS
} from './data/presets';

type ActiveTab = 'ritual' | 'ledger' | 'vigil';

const STORAGE_KEY = 'kiroween-fitness-assistant-v1';

interface PersistedState {
  profile: AthleteProfile;
  equipment: EquipmentMode;
  focus: TrainingFocus;
  readiness: number;
  completedSets: CompletedSet[];
  meals: MealEntry[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.profile && Array.isArray(parsed.completedSets) && Array.isArray(parsed.meals)) {
        return {
          profile: parsed.profile,
          equipment: parsed.equipment ?? 'barbell',
          focus: parsed.focus ?? 'upper',
          readiness: parsed.readiness ?? 7,
          completedSets: parsed.completedSets,
          meals: parsed.meals
        };
      }
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
  return {
    profile: DEFAULT_PROFILE,
    equipment: 'barbell',
    focus: 'upper',
    readiness: 7,
    completedSets: INITIAL_COMPLETED_SETS,
    meals: INITIAL_MEALS
  };
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface SpectralRingProps {
  label: string;
  valueText: string;
  progressRatio: number;
  variant?: 'ember' | 'spectral';
}

function SpectralRing({
  label,
  valueText,
  progressRatio,
  variant = 'ember'
}: SpectralRingProps) {
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progressRatio));
  const offset = circumference * (1 - clamped);

  return (
    <div className="ring-item">
      <svg className="ring-svg" viewBox="0 0 68 68" aria-hidden="true">
        <circle className="ring-track" cx="34" cy="34" r={radius} />
        <circle
          className={
            variant === 'spectral' ? 'ring-progress-spectral' : 'ring-progress-ember'
          }
          cx="34"
          cy="34"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 34 34)"
        />
      </svg>
      <span className="ring-value tabular">{valueText}</span>
      <span className="ring-label">{label}</span>
    </div>
  );
}

export function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('ritual');
  const [profile, setProfile] = useState<AthleteProfile>(initial.profile);
  const [equipment, setEquipment] = useState<EquipmentMode>(initial.equipment);
  const [focus, setFocus] = useState<TrainingFocus>(initial.focus);
  const [readiness, setReadiness] = useState<number>(initial.readiness);
  const [completedSets, setCompletedSets] = useState<CompletedSet[]>(initial.completedSets);
  const [meals, setMeals] = useState<MealEntry[]>(initial.meals);

  // Per-exercise weight/rep draft inputs
  const [draftInputs, setDraftInputs] = useState<
    Record<string, { weightKg: number; reps: number }>
  >({});
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);

  // Rest timer state
  const [restRemainingSec, setRestRemainingSec] = useState<number>(0);
  const [restRunning, setRestRunning] = useState<boolean>(false);
  const [restFinishedAlert, setRestFinishedAlert] = useState<boolean>(false);
  const [lastRestExercise, setLastRestExercise] = useState<string>('Incline Barbell Press');

  // Custom meal form state
  const [mealName, setMealName] = useState<string>('');
  const [mealProtein, setMealProtein] = useState<string>('35');
  const [mealCarbs, setMealCarbs] = useState<string>('45');
  const [mealFat, setMealFat] = useState<string>('12');
  const [mealError, setMealError] = useState<string>('');

  useEffect(() => {
    try {
      const stateToSave: PersistedState = {
        profile,
        equipment,
        focus,
        readiness,
        completedSets,
        meals
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, equipment, focus, readiness, completedSets, meals]);

  useEffect(() => {
    if (!restRunning || restRemainingSec <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setRestRemainingSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          setRestFinishedAlert(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning, restRemainingSec]);

  const ritualExercises = useMemo(
    () => generateAdaptiveRitual(equipment, focus, readiness),
    [equipment, focus, readiness]
  );

  const sessionSummary = useMemo(
    () => computeSessionSummary(completedSets, 210),
    [completedSets]
  );

  const bmr = useMemo(
    () =>
      computeBmr(
        profile.massKg,
        profile.heightCm,
        profile.ageYears,
        profile.sexConstant
      ),
    [profile]
  );

  const tdee = useMemo(
    () => computeTdee(profile, sessionSummary.activeKcal),
    [profile, sessionSummary.activeKcal]
  );

  const nutritionTotals = useMemo(() => {
    let proteinG = 0;
    let carbsG = 0;
    let fatG = 0;
    for (const m of meals) {
      proteinG += m.proteinG;
      carbsG += m.carbsG;
      fatG += m.fatG;
    }
    return {
      proteinG,
      carbsG,
      fatG,
      intakeKcal: computeMacroKcal(proteinG, carbsG, fatG)
    };
  }, [meals]);

  const fatigueReports = useMemo(
    () => computeMuscleFatigue(completedSets, INITIAL_BASELINE_FATIGUE),
    [completedSets]
  );

  const fatigueByMuscle = useMemo(() => {
    const map = {} as Record<MuscleGroup, (typeof fatigueReports)[number]>;
    for (const item of fatigueReports) {
      map[item.muscle] = item;
    }
    return map;
  }, [fatigueReports]);

  const vitalityStreakDays = 6 + (completedSets.length >= 4 ? 1 : 0);

  function handleLogSet(ex: (typeof ritualExercises)[number]) {
    const draft = draftInputs[ex.id] ?? {
      weightKg: ex.suggestedWeightKg,
      reps: ex.targetReps
    };
    const newSet: CompletedSet = {
      id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      exerciseName: ex.name,
      primaryMuscle: ex.primaryMuscle,
      secondaryMuscle: ex.secondaryMuscle,
      weightKg: Math.max(0, Number(draft.weightKg) || 0),
      reps: Math.max(1, Math.round(Number(draft.reps) || 1)),
      completedAtIso: new Date().toISOString()
    };
    setCompletedSets((prev) => [newSet, ...prev]);
    setLastRestExercise(ex.name);
    setRestRemainingSec(ex.restSeconds);
    setRestRunning(true);
    setRestFinishedAlert(false);
    setJustLoggedId(ex.id);
    window.setTimeout(() => {
      setJustLoggedId((curr) => (curr === ex.id ? null : curr));
    }, 900);
  }

  function handleRemoveSet(id: string) {
    setCompletedSets((prev) => prev.filter((s) => s.id !== id));
  }

  function handleAddMeal(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = mealName.trim();
    const p = Number(mealProtein);
    const c = Number(mealCarbs);
    const f = Number(mealFat);
    if (!trimmed) {
      setMealError('Enter a meal description before logging.');
      return;
    }
    if (Number.isNaN(p) || Number.isNaN(c) || Number.isNaN(f) || p < 0 || c < 0 || f < 0) {
      setMealError('Macros must be zero or positive numbers.');
      return;
    }
    setMealError('');
    const now = new Date();
    const label = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const entry: MealEntry = {
      id: `meal-${Date.now()}`,
      name: trimmed,
      proteinG: Math.round(p),
      carbsG: Math.round(c),
      fatG: Math.round(f),
      loggedAtLabel: label
    };
    setMeals((prev) => [entry, ...prev]);
    setMealName('');
  }

  function handleQuickMeal(preset: (typeof QUICK_MEAL_PRESETS)[number]) {
    const now = new Date();
    const label = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setMeals((prev) => [
      {
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        loggedAtLabel: label,
        ...preset
      },
      ...prev
    ]);
  }

  function handleResetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    setProfile(DEFAULT_PROFILE);
    setEquipment('barbell');
    setFocus('upper');
    setReadiness(7);
    setCompletedSets(INITIAL_COMPLETED_SETS);
    setMeals(INITIAL_MEALS);
    setRestRunning(false);
    setRestRemainingSec(0);
    setRestFinishedAlert(false);
  }

  function zoneClass(muscle: MuscleGroup): string {
    const st = fatigueByMuscle[muscle]?.status ?? 'fresh';
    return `zone-${st}`;
  }

  return (
    <div className="app-shell">
      <header className="nav-wrap" role="banner">
        <div className="wordmark">
          <span className="wordmark-sigil" aria-hidden="true" />
          <span>Fitness Assistant</span>
          <span className="wordmark-tag">KIROWEEN · GRIMOIRE</span>
        </div>

        <nav className="nav-tabs" role="tablist" aria-label="Coaching chambers">
          <button
            type="button"
            role="tab"
            className="nav-pill"
            aria-selected={activeTab === 'ritual'}
            onClick={() => setActiveTab('ritual')}
          >
            Ritual Chamber
          </button>
          <button
            type="button"
            role="tab"
            className="nav-pill"
            aria-selected={activeTab === 'ledger'}
            onClick={() => setActiveTab('ledger')}
          >
            Alchemist’s Ledger
          </button>
          <button
            type="button"
            role="tab"
            className="nav-pill"
            aria-selected={activeTab === 'vigil'}
            onClick={() => setActiveTab('vigil')}
          >
            Shadow Vigil
          </button>
        </nav>

        <div className="streak-chip tabular" title="Consecutive training streak">
          <span className="streak-dot" aria-hidden="true" />
          <span>Vitality Flame · {vitalityStreakDays}d</span>
        </div>
      </header>

      <section className="hero-workbench reveal">
        <div>
          <h1 className="hero-title">
            Train in the <span className="hero-accent-word">nocturne</span>.
          </h1>
          <p className="hero-sub">
            Obsidian-calibrated workout rituals, Mifflin-St Jeor energy balance, and localized
            muscle recovery tracking built for low-light gyms — zero spreadsheet glare.
          </p>
        </div>

        <div className="rings-panel" aria-label="Daily spectral progress">
          <SpectralRing
            label="Active Kcal"
            valueText={`${sessionSummary.activeKcal}/${profile.activeKcalTarget}`}
            progressRatio={sessionSummary.activeKcal / profile.activeKcalTarget}
            variant="ember"
          />
          <SpectralRing
            label="Protein (g)"
            valueText={`${nutritionTotals.proteinG}/${profile.proteinTargetG}`}
            progressRatio={nutritionTotals.proteinG / profile.proteinTargetG}
            variant="spectral"
          />
          <SpectralRing
            label="Volume (kg)"
            valueText={`${sessionSummary.totalVolumeKg}`}
            progressRatio={sessionSummary.totalVolumeKg / profile.volumeTargetKg}
            variant="ember"
          />
        </div>
      </section>

      {activeTab === 'ritual' && (
        <main className="workbench-grid reveal" aria-label="Ritual Chamber">
          <section className="surface-panel">
            <div className="panel-head">
              <h2 className="panel-title">Adaptive Workout Ritual</h2>
              <span className="panel-caption">
                {readiness <= 4
                  ? 'Low readiness detected — deload volume active'
                  : readiness >= 8
                    ? 'Peak readiness — progressive overload bonus set unlocked'
                    : 'Balanced readiness — standard hypertrophy prescription'}
              </span>
            </div>

            <div className="controls-bar">
              <label className="field-group">
                <span className="field-label">Equipment Sanctuary</span>
                <select
                  className="select-control"
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value as EquipmentMode)}
                >
                  <option value="barbell">Barbell &amp; Rack</option>
                  <option value="dumbbell">Dumbbells Only</option>
                  <option value="bodyweight">Bodyweight Nocturne</option>
                </select>
              </label>

              <label className="field-group">
                <span className="field-label">Muscle Split Focus</span>
                <select
                  className="select-control"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value as TrainingFocus)}
                >
                  <option value="upper">Upper Push &amp; Pull</option>
                  <option value="lower">Lower Strength</option>
                  <option value="conditioning">Metabolic Conditioning</option>
                  <option value="mobility">Restorative Mobility</option>
                </select>
              </label>

              <label className="field-group">
                <span className="field-label tabular">
                  Daily Readiness · {readiness} / 10
                </span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={readiness}
                  onChange={(e) => setReadiness(Number(e.target.value))}
                  className="range-control"
                />
              </label>
            </div>

            <div className="exercise-list">
              {ritualExercises.map((ex) => {
                const doneCount = completedSets.filter(
                  (s) => s.exerciseId === ex.id
                ).length;
                const draft = draftInputs[ex.id] ?? {
                  weightKg: ex.suggestedWeightKg,
                  reps: ex.targetReps
                };

                return (
                  <article key={ex.id} className="exercise-row">
                    <div className="exercise-top">
                      <div>
                        <h3 className="exercise-name">{ex.name}</h3>
                        <p className="exercise-cue">{ex.cue}</p>
                      </div>
                      <span className="muscle-pill">
                        {ex.primaryMuscle.toUpperCase()} · {ex.targetSets}×{ex.targetReps}
                      </span>
                    </div>

                    <div className="set-logger-row">
                      <label className="field-group">
                        <span className="field-label">Load (kg)</span>
                        <input
                          type="number"
                          min={0}
                          step={2.5}
                          className="input-control set-logger-input tabular"
                          value={draft.weightKg}
                          onChange={(e) =>
                            setDraftInputs((prev) => ({
                              ...prev,
                              [ex.id]: {
                                weightKg: Number(e.target.value),
                                reps: draft.reps
                              }
                            }))
                          }
                        />
                      </label>

                      <label className="field-group">
                        <span className="field-label">Reps</span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          className="input-control set-logger-input tabular"
                          value={draft.reps}
                          onChange={(e) =>
                            setDraftInputs((prev) => ({
                              ...prev,
                              [ex.id]: {
                                weightKg: draft.weightKg,
                                reps: Number(e.target.value)
                              }
                            }))
                          }
                        />
                      </label>

                      <button
                        type="button"
                        className="btn btn-primary"
                        data-state={justLoggedId === ex.id ? 'success' : undefined}
                        onClick={() => handleLogSet(ex)}
                      >
                        {justLoggedId === ex.id ? 'Ember Logged' : 'Complete Set'}
                      </button>

                      <div
                        className="set-dots"
                        aria-label={`${doneCount} of ${ex.targetSets} sets completed`}
                      >
                        {Array.from({ length: ex.targetSets }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`set-dot ${idx < doneCount ? 'set-dot-done' : ''}`}
                          />
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <aside className="sidebar-stack">
            <section className="surface-panel">
              <div className="panel-head">
                <h2 className="panel-title">Spectral Rest Timer</h2>
                <span className="panel-caption">{lastRestExercise}</span>
              </div>

              <div
                className="timer-box"
                data-finished={restFinishedAlert ? 'true' : 'false'}
              >
                <div className="timer-digits tabular">
                  {formatClock(restRemainingSec)}
                </div>
                <p className="panel-caption">
                  {restFinishedAlert
                    ? 'Recovery window complete — ready for next working set.'
                    : restRunning
                      ? 'Parasympathetic breath cadence: 4s nasal inhale · 6s exhale.'
                      : 'Complete any set to auto-start its calibrated rest interval.'}
                </p>
                <div className="timer-actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      if (restRemainingSec === 0) {
                        setRestRemainingSec(90);
                        setRestRunning(true);
                        setRestFinishedAlert(false);
                      } else {
                        setRestRunning((r) => !r);
                      }
                    }}
                  >
                    {restRemainingSec === 0
                      ? 'Start 01:30'
                      : restRunning
                        ? 'Pause'
                        : 'Resume'}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setRestRemainingSec((s) => s + 15);
                      setRestFinishedAlert(false);
                    }}
                  >
                    +15s
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={restRemainingSec === 0 && !restFinishedAlert}
                    onClick={() => {
                      setRestRunning(false);
                      setRestRemainingSec(0);
                      setRestFinishedAlert(false);
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>
            </section>

            <section className="surface-panel">
              <div className="panel-head">
                <h2 className="panel-title">Tonight’s Ledger</h2>
                <span className="panel-caption tabular">
                  {completedSets.length} sets · {sessionSummary.totalVolumeKg} kg
                </span>
              </div>

              <ul className="log-list">
                {completedSets.slice(0, 7).map((s) => (
                  <li key={s.id} className="log-item">
                    <span>
                      {s.exerciseName}{' '}
                      <strong className="tabular">
                        {s.weightKg > 0 ? `${s.weightKg}kg × ${s.reps}` : `BW × ${s.reps}`}
                      </strong>
                    </span>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleRemoveSet(s.id)}
                    >
                      Undo
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </main>
      )}

      {activeTab === 'ledger' && (
        <main className="workbench-grid reveal" aria-label="Alchemist's Ledger">
          <section className="surface-panel">
            <div className="panel-head">
              <h2 className="panel-title">Mifflin-St Jeor Energy Engine</h2>
              <span className="panel-caption tabular">
                BMR {bmr} kcal · Dynamic TDEE {tdee} kcal
              </span>
            </div>

            <div className="formula-callout">
              <span className="field-label">Deterministic Energy Equation</span>
              <code className="formula-code">
                TDEE = (10 × {profile.massKg}kg + 6.25 × {profile.heightCm}cm − 5 ×{' '}
                {profile.ageYears}y {profile.sexConstant >= 0 ? '+ 5' : '− 161'}) ×{' '}
                {profile.activityMultiplier} + 0.35 × {sessionSummary.activeKcal}kcal ={' '}
                {tdee} kcal/day
              </code>
            </div>

            <div className="metrics-grid">
              <label className="field-group">
                <span className="field-label">Body Mass (kg)</span>
                <input
                  type="number"
                  min={35}
                  max={220}
                  className="input-control tabular"
                  value={profile.massKg}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, massKg: Number(e.target.value) || 35 }))
                  }
                />
              </label>

              <label className="field-group">
                <span className="field-label">Height (cm)</span>
                <input
                  type="number"
                  min={130}
                  max={230}
                  className="input-control tabular"
                  value={profile.heightCm}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, heightCm: Number(e.target.value) || 130 }))
                  }
                />
              </label>

              <label className="field-group">
                <span className="field-label">Age (years)</span>
                <input
                  type="number"
                  min={16}
                  max={95}
                  className="input-control tabular"
                  value={profile.ageYears}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, ageYears: Number(e.target.value) || 18 }))
                  }
                />
              </label>

              <label className="field-group">
                <span className="field-label">Physiology Constant (s)</span>
                <select
                  className="select-control tabular"
                  value={profile.sexConstant}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      sexConstant: Number(e.target.value) === -161 ? -161 : 5
                    }))
                  }
                >
                  <option value={5}>+5 (Male reference)</option>
                  <option value={-161}>−161 (Female reference)</option>
                </select>
              </label>

              <label className="field-group">
                <span className="field-label">Activity Multiplier</span>
                <select
                  className="select-control tabular"
                  value={profile.activityMultiplier}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      activityMultiplier: Number(e.target.value)
                    }))
                  }
                >
                  <option value={1.2}>1.20 · Desk-bound</option>
                  <option value={1.375}>1.375 · Lightly active</option>
                  <option value={1.55}>1.55 · Moderate training</option>
                  <option value={1.725}>1.725 · High frequency</option>
                </select>
              </label>

              <label className="field-group">
                <span className="field-label">Protein Target (g)</span>
                <input
                  type="number"
                  min={60}
                  max={320}
                  className="input-control tabular"
                  value={profile.proteinTargetG}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      proteinTargetG: Math.max(60, Number(e.target.value) || 60)
                    }))
                  }
                />
              </label>
            </div>

            <div className="panel-head">
              <h3 className="exercise-name">Quick Provision Rations</h3>
              <span className="panel-caption">One-tap macro logging (4P + 4C + 9F)</span>
            </div>
            <div className="preset-chips">
              {QUICK_MEAL_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="btn"
                  onClick={() => handleQuickMeal(preset)}
                >
                  + {preset.name} ({preset.proteinG}g P)
                </button>
              ))}
            </div>

            <form onSubmit={handleAddMeal} className="controls-bar">
              <label className="field-group">
                <span className="field-label">Meal / Ration Name</span>
                <input
                  type="text"
                  placeholder="e.g. Grilled mackerel & quinoa"
                  className="input-control"
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                />
              </label>

              <div className="set-logger-row">
                <label className="field-group">
                  <span className="field-label">P (g)</span>
                  <input
                    type="number"
                    min={0}
                    className="input-control set-logger-input tabular"
                    value={mealProtein}
                    onChange={(e) => setMealProtein(e.target.value)}
                  />
                </label>
                <label className="field-group">
                  <span className="field-label">C (g)</span>
                  <input
                    type="number"
                    min={0}
                    className="input-control set-logger-input tabular"
                    value={mealCarbs}
                    onChange={(e) => setMealCarbs(e.target.value)}
                  />
                </label>
                <label className="field-group">
                  <span className="field-label">F (g)</span>
                  <input
                    type="number"
                    min={0}
                    className="input-control set-logger-input tabular"
                    value={mealFat}
                    onChange={(e) => setMealFat(e.target.value)}
                  />
                </label>
              </div>

              <div className="field-group" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  data-state={mealError ? 'error' : undefined}
                >
                  Log Provision
                </button>
                {mealError && <span className="field-label">{mealError}</span>}
              </div>
            </form>
          </section>

          <aside className="sidebar-stack">
            <section className="surface-panel">
              <div className="panel-head">
                <h2 className="panel-title">Daily Balance</h2>
                <span className="panel-caption tabular">
                  {nutritionTotals.intakeKcal} / {tdee} kcal
                </span>
              </div>

              <p className="exercise-cue" style={{ marginBottom: 'var(--space-md)' }}>
                Net delta:{' '}
                <strong className="tabular">
                  {nutritionTotals.intakeKcal - tdee >= 0 ? '+' : ''}
                  {nutritionTotals.intakeKcal - tdee} kcal
                </strong>{' '}
                ({nutritionTotals.proteinG}g protein · {nutritionTotals.carbsG}g carbs ·{' '}
                {nutritionTotals.fatG}g fat).
              </p>

              <ul className="log-list">
                {meals.map((m) => (
                  <li key={m.id} className="log-item">
                    <div>
                      <div>{m.name}</div>
                      <span className="field-label tabular">
                        {m.loggedAtLabel} · {m.proteinG}P / {m.carbsG}C / {m.fatG}F ·{' '}
                        {computeMacroKcal(m.proteinG, m.carbsG, m.fatG)} kcal
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn"
                      onClick={() =>
                        setMeals((prev) => prev.filter((item) => item.id !== m.id))
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </main>
      )}

      {activeTab === 'vigil' && (
        <section className="surface-panel reveal" aria-label="Shadow Vigil">
          <div className="panel-head">
            <h2 className="panel-title">Shadow Fatigue &amp; Muscle Recovery Silhouette</h2>
            <span className="panel-caption">
              Updates live as sets are logged in the Ritual Chamber
            </span>
          </div>

          <div className="vigil-layout">
            <figure className="silhouette-stage" style={{ margin: 0 }}>
              <svg
                className="silhouette-svg"
                viewBox="0 0 220 360"
                role="img"
                aria-label="Six-zone anatomical muscle fatigue map"
              >
                {/* Head */}
                <circle
                  cx="110"
                  cy="34"
                  r="20"
                  fill="var(--color-paper-2)"
                  stroke="var(--color-rule-strong)"
                  strokeWidth="1.5"
                />
                {/* Shoulders */}
                <rect
                  x="48"
                  y="62"
                  width="32"
                  height="26"
                  rx="10"
                  className={zoneClass('shoulders')}
                />
                <rect
                  x="140"
                  y="62"
                  width="32"
                  height="26"
                  rx="10"
                  className={zoneClass('shoulders')}
                />
                {/* Chest */}
                <rect
                  x="76"
                  y="64"
                  width="68"
                  height="42"
                  rx="10"
                  className={zoneClass('chest')}
                />
                {/* Back / Lats flares */}
                <polygon
                  points="68,94 76,106 78,154 64,136"
                  className={zoneClass('back')}
                />
                <polygon
                  points="152,94 144,106 142,154 156,136"
                  className={zoneClass('back')}
                />
                {/* Core */}
                <rect
                  x="80"
                  y="110"
                  width="60"
                  height="64"
                  rx="10"
                  className={zoneClass('core')}
                />
                {/* Arms */}
                <rect
                  x="42"
                  y="92"
                  width="24"
                  height="78"
                  rx="10"
                  className={zoneClass('arms')}
                />
                <rect
                  x="154"
                  y="92"
                  width="24"
                  height="78"
                  rx="10"
                  className={zoneClass('arms')}
                />
                {/* Legs */}
                <rect
                  x="74"
                  y="182"
                  width="32"
                  height="142"
                  rx="12"
                  className={zoneClass('legs')}
                />
                <rect
                  x="114"
                  y="182"
                  width="32"
                  height="142"
                  rx="12"
                  className={zoneClass('legs')}
                />
              </svg>
              <figcaption className="panel-caption">
                Violet zones indicate Shadow Fatigue (&ge; 72%)
              </figcaption>
            </figure>

            <div className="fatigue-cards">
              {fatigueReports.map((rep) => (
                <article
                  key={rep.muscle}
                  className="fatigue-row"
                  data-status={rep.status}
                >
                  <div className="exercise-top">
                    <strong>{rep.label}</strong>
                    <span className={`status-tag status-tag-${rep.status} tabular`}>
                      {rep.fatigueScore}% ·{' '}
                      {rep.status === 'shadow-fatigue'
                        ? 'SHADOW FATIGUE'
                        : rep.status === 'primed'
                          ? 'PRIMED'
                          : 'FRESH'}
                    </span>
                  </div>
                  <div className="fatigue-bar-track" aria-hidden="true">
                    <div
                      className="fatigue-bar-fill"
                      style={{ transform: `scaleX(${rep.fatigueScore / 100})` }}
                    />
                  </div>
                  <p className="panel-caption">{rep.recommendation}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className="statement-footer">
        <span>
          The instrument is dark; the discipline is yours. Crafted with Kiro specs, steering,
          and hooks for Kiroween 2026.
        </span>
        <button type="button" className="btn" onClick={handleResetDemo}>
          Reset Demo Data
        </button>
      </footer>
    </div>
  );
}
