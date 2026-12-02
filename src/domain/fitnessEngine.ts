export type EquipmentMode = 'barbell' | 'dumbbell' | 'bodyweight';
export type TrainingFocus = 'upper' | 'lower' | 'conditioning' | 'mobility';
export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core';

export interface AthleteProfile {
  massKg: number;
  heightCm: number;
  ageYears: number;
  sexConstant: 5 | -161;
  activityMultiplier: number;
  proteinTargetG: number;
  volumeTargetKg: number;
  activeKcalTarget: number;
}

export interface RitualExercise {
  id: string;
  name: string;
  cue: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscle?: MuscleGroup;
  targetSets: number;
  targetReps: number;
  suggestedWeightKg: number;
  restSeconds: number;
}

export interface CompletedSet {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscle?: MuscleGroup;
  weightKg: number;
  reps: number;
  completedAtIso: string;
}

export interface MealEntry {
  id: string;
  name: string;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedAtLabel: string;
}

export interface MuscleFatigueReport {
  muscle: MuscleGroup;
  label: string;
  fatigueScore: number;
  status: 'fresh' | 'primed' | 'shadow-fatigue';
  recommendation: string;
}

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Pectoral Vault',
  back: 'Posterior Chain & Lats',
  legs: 'Quads & Hamstrings',
  shoulders: 'Deltoid Crown',
  arms: 'Brachial Pillars',
  core: 'Trunk Stabilizers'
};

/**
 * Deterministic macronutrient energy identity: 4 kcal/g P + 4 kcal/g C + 9 kcal/g F.
 */
export function computeMacroKcal(proteinG: number, carbsG: number, fatG: number): number {
  const p = Math.max(0, proteinG);
  const c = Math.max(0, carbsG);
  const f = Math.max(0, fatG);
  return Math.round(4 * p + 4 * c + 9 * f);
}

/**
 * Mifflin-St Jeor Basal Metabolic Rate (kcal/day).
 */
export function computeBmr(
  massKg: number,
  heightCm: number,
  ageYears: number,
  sexConstant: 5 | -161
): number {
  const safeMass = Math.max(30, massKg);
  const safeHeight = Math.max(120, heightCm);
  const safeAge = Math.max(14, ageYears);
  return Math.round(10 * safeMass + 6.25 * safeHeight - 5 * safeAge + sexConstant);
}

/**
 * Dynamic Total Daily Energy Expenditure incorporating baseline activity and logged session effort.
 */
export function computeTdee(profile: AthleteProfile, workoutActiveKcal: number): number {
  const bmr = computeBmr(
    profile.massKg,
    profile.heightCm,
    profile.ageYears,
    profile.sexConstant
  );
  const safeMultiplier = Math.max(1.1, profile.activityMultiplier);
  const safeWorkout = Math.max(0, workoutActiveKcal);
  return Math.round(bmr * safeMultiplier + safeWorkout * 0.35);
}

/**
 * Aggregates completed sets into session volume (kg) and estimated active kilocalories.
 */
export function computeSessionSummary(
  sets: CompletedSet[],
  baselineActiveKcal = 0
): {
  totalSets: number;
  totalVolumeKg: number;
  activeKcal: number;
} {
  let addedVolume = 0;
  let effortKcal = 0;

  for (const s of sets) {
    const w = Math.max(0, s.weightKg);
    const r = Math.max(0, Math.round(s.reps));
    const setVolume = Math.round(w * r);
    addedVolume += setVolume;
    // Bodyweight sets (w === 0) still expend metabolic energy per repetition
    const loadFactor = w > 0 ? w * 0.045 : 1.65;
    effortKcal += Math.max(6, Math.round(r * (1.15 + loadFactor * 0.18)));
  }

  return {
    totalSets: sets.length,
    totalVolumeKg: addedVolume,
    activeKcal: Math.max(0, Math.round(baselineActiveKcal + effortKcal))
  };
}

interface MovementTemplate {
  id: string;
  name: string;
  cue: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscle?: MuscleGroup;
  baseSets: number;
  baseReps: number;
  baseWeightKg: Record<EquipmentMode, number>;
  restSeconds: number;
}

const MOVEMENT_LIBRARY: Record<TrainingFocus, Record<EquipmentMode, MovementTemplate[]>> = {
  upper: {
    barbell: [
      {
        id: 'bb-incline-press',
        name: 'Incline Barbell Press',
        cue: '2s eccentric descent; drive elbows at 45 degrees without flaring.',
        primaryMuscle: 'chest',
        secondaryMuscle: 'shoulders',
        baseSets: 4,
        baseReps: 8,
        baseWeightKg: { barbell: 65, dumbbell: 26, bodyweight: 0 },
        restSeconds: 105
      },
      {
        id: 'bb-pendlay-row',
        name: 'Pendlay Bent Row',
        cue: 'Brace trunk parallel to floor; pull bar cleanly to lower sternum.',
        primaryMuscle: 'back',
        secondaryMuscle: 'arms',
        baseSets: 4,
        baseReps: 8,
        baseWeightKg: { barbell: 60, dumbbell: 24, bodyweight: 0 },
        restSeconds: 90
      },
      {
        id: 'bb-overhead-press',
        name: 'Strict Overhead Press',
        cue: 'Squeeze glutes and ribs down; lock bar directly above midfoot.',
        primaryMuscle: 'shoulders',
        secondaryMuscle: 'arms',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 42.5, dumbbell: 18, bodyweight: 0 },
        restSeconds: 90
      }
    ],
    dumbbell: [
      {
        id: 'db-neutral-press',
        name: 'Neutral-Grip Floor Press',
        cue: 'Pause triceps lightly on floor for 1s to eliminate shoulder shear.',
        primaryMuscle: 'chest',
        secondaryMuscle: 'arms',
        baseSets: 4,
        baseReps: 10,
        baseWeightKg: { barbell: 60, dumbbell: 24, bodyweight: 0 },
        restSeconds: 90
      },
      {
        id: 'db-chest-row',
        name: 'Chest-Supported Row',
        cue: 'Sweep elbows toward hips; hold peak scapular retraction for 1s.',
        primaryMuscle: 'back',
        secondaryMuscle: 'shoulders',
        baseSets: 4,
        baseReps: 12,
        baseWeightKg: { barbell: 55, dumbbell: 22, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'db-arnold-press',
        name: 'Seated Arnold Press',
        cue: 'Smooth rotational path; stop 2cm shy of lockout to retain tension.',
        primaryMuscle: 'shoulders',
        secondaryMuscle: 'arms',
        baseSets: 3,
        baseReps: 12,
        baseWeightKg: { barbell: 40, dumbbell: 16, bodyweight: 0 },
        restSeconds: 75
      }
    ],
    bodyweight: [
      {
        id: 'bw-tempo-pushup',
        name: 'Deficit Tempo Push-Up',
        cue: '3s controlled lowering; keep hollow-body plank from heels to crown.',
        primaryMuscle: 'chest',
        secondaryMuscle: 'core',
        baseSets: 4,
        baseReps: 15,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'bw-inverted-row',
        name: 'Rings / Table Inverted Row',
        cue: 'Drive chest to bar height while keeping hips fully extended.',
        primaryMuscle: 'back',
        secondaryMuscle: 'arms',
        baseSets: 4,
        baseReps: 12,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'bw-pike-press',
        name: 'Elevated Pike Shoulder Press',
        cue: 'Stack hips high; lower crown toward fingertips in a tripod path.',
        primaryMuscle: 'shoulders',
        secondaryMuscle: 'arms',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 75
      }
    ]
  },
  lower: {
    barbell: [
      {
        id: 'bb-back-squat',
        name: 'High-Bar Back Squat',
        cue: 'Root tripod foot; descend with controlled knee travel past toes.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'core',
        baseSets: 4,
        baseReps: 6,
        baseWeightKg: { barbell: 95, dumbbell: 32, bodyweight: 0 },
        restSeconds: 120
      },
      {
        id: 'bb-rdl',
        name: 'Romanian Deadlift',
        cue: 'Push hips straight back until hamstrings lock; shave bar along thighs.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'back',
        baseSets: 4,
        baseReps: 8,
        baseWeightKg: { barbell: 85, dumbbell: 30, bodyweight: 0 },
        restSeconds: 105
      },
      {
        id: 'bb-ab-rollout',
        name: 'Barbell Hollow Rollout',
        cue: 'Keep posterior pelvic tilt; extend only as far as lumbar stays quiet.',
        primaryMuscle: 'core',
        secondaryMuscle: 'shoulders',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 20, dumbbell: 0, bodyweight: 0 },
        restSeconds: 60
      }
    ],
    dumbbell: [
      {
        id: 'db-bulgarian-split',
        name: 'Bulgarian Split Squat',
        cue: 'Slight torso lean; drive cleanly through front mid-foot.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'core',
        baseSets: 4,
        baseReps: 10,
        baseWeightKg: { barbell: 60, dumbbell: 20, bodyweight: 0 },
        restSeconds: 90
      },
      {
        id: 'db-stiff-dl',
        name: 'Dumbbell B-Stance Hinge',
        cue: 'Load 80% onto working hip; maintain neutral cervical spine.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'back',
        baseSets: 3,
        baseReps: 12,
        baseWeightKg: { barbell: 65, dumbbell: 24, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'db-suitcase-carry',
        name: 'Offset Suitcase March',
        cue: 'Resist lateral rib tilt; deliberate 2s single-leg pauses.',
        primaryMuscle: 'core',
        secondaryMuscle: 'arms',
        baseSets: 3,
        baseReps: 16,
        baseWeightKg: { barbell: 40, dumbbell: 24, bodyweight: 0 },
        restSeconds: 60
      }
    ],
    bodyweight: [
      {
        id: 'bw-shrimp-squat',
        name: 'Paused Skater Squat',
        cue: '3s descent; hover rear knee 2cm above floor before concentric drive.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'core',
        baseSets: 4,
        baseReps: 10,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'bw-nordic-eccentric',
        name: 'Nordic Hamstring Slider',
        cue: 'Keep hips locked inline with knees; control eccentric extension.',
        primaryMuscle: 'legs',
        baseSets: 3,
        baseReps: 12,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'bw-deadbug',
        name: 'Contralateral Dead-Bug Hold',
        cue: 'Exhale fully for 4s at full limb extension; press low back down.',
        primaryMuscle: 'core',
        baseSets: 3,
        baseReps: 14,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 45
      }
    ]
  },
  conditioning: {
    barbell: [
      {
        id: 'bb-thruster',
        name: 'Barbell Cluster Thruster',
        cue: 'Transfer leg drive seamlessly overhead; breathe at top lockout.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'shoulders',
        baseSets: 4,
        baseReps: 10,
        baseWeightKg: { barbell: 40, dumbbell: 16, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'bb-hang-clean-pull',
        name: 'Hang High Pull',
        cue: 'Snap hips violently before shrugging; keep bar close to torso.',
        primaryMuscle: 'back',
        secondaryMuscle: 'legs',
        baseSets: 4,
        baseReps: 8,
        baseWeightKg: { barbell: 55, dumbbell: 20, bodyweight: 0 },
        restSeconds: 75
      },
      {
        id: 'bb-plank-drag',
        name: 'Plate Plank Pull-Through',
        cue: 'Wide stance; slide weight across without hip rotation.',
        primaryMuscle: 'core',
        secondaryMuscle: 'shoulders',
        baseSets: 3,
        baseReps: 14,
        baseWeightKg: { barbell: 15, dumbbell: 14, bodyweight: 0 },
        restSeconds: 60
      }
    ],
    dumbbell: [
      {
        id: 'db-devil-press',
        name: 'Alternating Dumbbell Snatch',
        cue: 'Zip bell close to midline; punch ceiling cleanly with stacked wrist.',
        primaryMuscle: 'shoulders',
        secondaryMuscle: 'legs',
        baseSets: 4,
        baseReps: 12,
        baseWeightKg: { barbell: 35, dumbbell: 18, bodyweight: 0 },
        restSeconds: 60
      },
      {
        id: 'db-renegade-row',
        name: 'Renegade Plank Row',
        cue: 'Anchor non-working hand hard into floor; zero pelvic twist.',
        primaryMuscle: 'back',
        secondaryMuscle: 'core',
        baseSets: 3,
        baseReps: 12,
        baseWeightKg: { barbell: 40, dumbbell: 16, bodyweight: 0 },
        restSeconds: 60
      },
      {
        id: 'db-goblet-cyclist',
        name: 'Goblet Tempo Squat',
        cue: 'Continuous tension — no lockout pause at top for metabolic density.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'core',
        baseSets: 3,
        baseReps: 15,
        baseWeightKg: { barbell: 50, dumbbell: 22, bodyweight: 0 },
        restSeconds: 60
      }
    ],
    bodyweight: [
      {
        id: 'bw-burpee-broad',
        name: 'Sprawl to Broad Tuck',
        cue: 'Land softly in athletic mid-squat; reset breath between reps.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'chest',
        baseSets: 4,
        baseReps: 12,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 60
      },
      {
        id: 'bw-bear-crawl',
        name: 'Hovering Bear-Plank Tap',
        cue: 'Knees 3cm off floor; slow shoulder taps without sway.',
        primaryMuscle: 'core',
        secondaryMuscle: 'shoulders',
        baseSets: 4,
        baseReps: 16,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 45
      },
      {
        id: 'bw-diamond-push',
        name: 'Close-Stance Tricep Push-Up',
        cue: 'Keep elbows grazing ribs; full protraction at top.',
        primaryMuscle: 'arms',
        secondaryMuscle: 'chest',
        baseSets: 3,
        baseReps: 14,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 60
      }
    ]
  },
  mobility: {
    barbell: [
      {
        id: 'mob-overhead-squat',
        name: 'Empty-Bar Overhead Squat Pry',
        cue: '3s pause in bottom position; press bar actively to open thoracic spine.',
        primaryMuscle: 'shoulders',
        secondaryMuscle: 'legs',
        baseSets: 3,
        baseReps: 8,
        baseWeightKg: { barbell: 20, dumbbell: 8, bodyweight: 0 },
        restSeconds: 45
      },
      {
        id: 'mob-jefferson-curl',
        name: 'Light Segmental Jefferson Curl',
        cue: 'Articulate vertebra by vertebra with slow nasal exhale.',
        primaryMuscle: 'back',
        secondaryMuscle: 'legs',
        baseSets: 3,
        baseReps: 8,
        baseWeightKg: { barbell: 15, dumbbell: 8, bodyweight: 0 },
        restSeconds: 45
      },
      {
        id: 'mob-cossack',
        name: 'Goblet Cossack Squat Flow',
        cue: 'Keep grounded heel planted; rotate opposite toes skyward.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'core',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 15, dumbbell: 10, bodyweight: 0 },
        restSeconds: 45
      }
    ],
    dumbbell: [
      {
        id: 'mob-windmill',
        name: 'Light Overhead Windmill',
        cue: 'Keep eyes locked on bell; hinge smoothly into posterior hip.',
        primaryMuscle: 'core',
        secondaryMuscle: 'shoulders',
        baseSets: 3,
        baseReps: 8,
        baseWeightKg: { barbell: 15, dumbbell: 10, bodyweight: 0 },
        restSeconds: 45
      },
      {
        id: 'mob-pullover-stretch',
        name: 'Thoracic Bench Pullover',
        cue: 'Inhale into ribcage expansion; pause gently at comfortable end-range.',
        primaryMuscle: 'chest',
        secondaryMuscle: 'back',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 15, dumbbell: 12, bodyweight: 0 },
        restSeconds: 45
      },
      {
        id: 'mob-db-cossack',
        name: 'Counterbalance Cossack Squat',
        cue: 'Hold light bell forward to sink upright into adductor stretch.',
        primaryMuscle: 'legs',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 15, dumbbell: 10, bodyweight: 0 },
        restSeconds: 45
      }
    ],
    bodyweight: [
      {
        id: 'mob-worlds-greatest',
        name: 'Thoracic Lunge Rotation',
        cue: 'Drop elbow inside ankle, then sweep fingertips toward ceiling.',
        primaryMuscle: 'back',
        secondaryMuscle: 'legs',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 35
      },
      {
        id: 'mob-90-90',
        name: '90/90 Hip Capsule Transitions',
        cue: 'Stay tall through sternum; rotate femurs without hand support.',
        primaryMuscle: 'legs',
        secondaryMuscle: 'core',
        baseSets: 3,
        baseReps: 12,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 35
      },
      {
        id: 'mob-scap-cars',
        name: 'Prone Scapular Swimmers',
        cue: 'Hover thumbs clear of floor from overhead Y to lower-back handcuff.',
        primaryMuscle: 'shoulders',
        secondaryMuscle: 'back',
        baseSets: 3,
        baseReps: 10,
        baseWeightKg: { barbell: 0, dumbbell: 0, bodyweight: 0 },
        restSeconds: 35
      }
    ]
  }
};

/**
 * Generates an equipment- and readiness-calibrated workout ritual.
 * Low readiness (<= 4) automatically trims volume and load to prevent overtraining.
 */
export function generateAdaptiveRitual(
  equipment: EquipmentMode,
  focus: TrainingFocus,
  readiness: number
): RitualExercise[] {
  const clampedReadiness = Math.min(10, Math.max(1, Math.round(readiness)));
  const templates = MOVEMENT_LIBRARY[focus][equipment];

  const isLowReadiness = clampedReadiness <= 4;
  const isPeakReadiness = clampedReadiness >= 8;

  const loadScale = isLowReadiness ? 0.8 : isPeakReadiness ? 1.05 : 1.0;

  return templates.map((tpl) => {
    const adjustedSets = isLowReadiness
      ? Math.max(2, tpl.baseSets - 1)
      : isPeakReadiness
        ? tpl.baseSets + 1
        : tpl.baseSets;

    const rawWeight = tpl.baseWeightKg[equipment] * loadScale;
    const roundedWeight = rawWeight > 0 ? Math.max(2.5, Math.round(rawWeight / 2.5) * 2.5) : 0;

    return {
      id: tpl.id,
      name: tpl.name,
      cue: isLowReadiness ? `[Deload Tempo] ${tpl.cue}` : tpl.cue,
      primaryMuscle: tpl.primaryMuscle,
      secondaryMuscle: tpl.secondaryMuscle,
      targetSets: adjustedSets,
      targetReps: isLowReadiness ? Math.max(6, tpl.baseReps - 2) : tpl.baseReps,
      suggestedWeightKg: roundedWeight,
      restSeconds: isLowReadiness ? tpl.restSeconds + 15 : tpl.restSeconds
    };
  });
}

/**
 * Computes per-muscle fatigue scores strictly clamped within [0, 100].
 */
export function computeMuscleFatigue(
  sets: CompletedSet[],
  baselineFatigue: Partial<Record<MuscleGroup, number>> = {}
): MuscleFatigueReport[] {
  const groups: MuscleGroup[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'];
  const accum: Record<MuscleGroup, number> = {
    chest: baselineFatigue.chest ?? 0,
    back: baselineFatigue.back ?? 0,
    legs: baselineFatigue.legs ?? 0,
    shoulders: baselineFatigue.shoulders ?? 0,
    arms: baselineFatigue.arms ?? 0,
    core: baselineFatigue.core ?? 0
  };

  for (const s of sets) {
    const reps = Math.max(0, s.reps);
    const weightBonus = s.weightKg > 0 ? Math.min(10, s.weightKg * 0.08) : 3.5;
    const primaryStrain = Math.max(4, reps * 0.85 + weightBonus);
    accum[s.primaryMuscle] += primaryStrain;
    if (s.secondaryMuscle) {
      accum[s.secondaryMuscle] += primaryStrain * 0.45;
    }
  }

  return groups.map((muscle) => {
    const score = Math.min(100, Math.max(0, Math.round(accum[muscle])));
    let status: MuscleFatigueReport['status'] = 'fresh';
    let recommendation = 'Cleared for progressive overload sets (RPE 7.5–8.5).';

    if (score >= 72) {
      status = 'shadow-fatigue';
      recommendation =
        'Shadow Fatigue threshold crossed — schedule 36h recovery or switch to Active Mobility.';
    } else if (score >= 42) {
      status = 'primed';
      recommendation =
        'Moderate accumulated load — prioritize crisp form and full rest intervals.';
    }

    return {
      muscle,
      label: MUSCLE_LABELS[muscle],
      fatigueScore: score,
      status,
      recommendation
    };
  });
}
