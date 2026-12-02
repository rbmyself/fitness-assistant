import {
  AthleteProfile,
  CompletedSet,
  MealEntry,
  MuscleGroup
} from '../domain/fitnessEngine';

export const DEFAULT_PROFILE: AthleteProfile = {
  massKg: 74,
  heightCm: 178,
  ageYears: 27,
  sexConstant: 5,
  activityMultiplier: 1.55,
  proteinTargetG: 155,
  volumeTargetKg: 5200,
  activeKcalTarget: 550
};

export const INITIAL_BASELINE_FATIGUE: Record<MuscleGroup, number> = {
  chest: 46,
  back: 34,
  legs: 76,
  shoulders: 44,
  arms: 28,
  core: 32
};

export const INITIAL_COMPLETED_SETS: CompletedSet[] = [
  {
    id: 'seed-set-1',
    exerciseId: 'bb-incline-press',
    exerciseName: 'Incline Barbell Press',
    primaryMuscle: 'chest',
    secondaryMuscle: 'shoulders',
    weightKg: 65,
    reps: 8,
    completedAtIso: '2026-12-02T19:12:00.000Z'
  },
  {
    id: 'seed-set-2',
    exerciseId: 'bb-incline-press',
    exerciseName: 'Incline Barbell Press',
    primaryMuscle: 'chest',
    secondaryMuscle: 'shoulders',
    weightKg: 65,
    reps: 8,
    completedAtIso: '2026-12-02T19:15:00.000Z'
  },
  {
    id: 'seed-set-3',
    exerciseId: 'bb-pendlay-row',
    exerciseName: 'Pendlay Bent Row',
    primaryMuscle: 'back',
    secondaryMuscle: 'arms',
    weightKg: 60,
    reps: 8,
    completedAtIso: '2026-12-02T19:20:00.000Z'
  }
];

export const INITIAL_MEALS: MealEntry[] = [
  {
    id: 'meal-1',
    name: 'Charred Salmon, Black Rice & Edamame Bowl',
    proteinG: 46,
    carbsG: 58,
    fatG: 18,
    loggedAtLabel: '12:40'
  },
  {
    id: 'meal-2',
    name: 'Skyr Curd, Tart Cherries & Roasted Walnuts',
    proteinG: 34,
    carbsG: 29,
    fatG: 11,
    loggedAtLabel: '16:30'
  },
  {
    id: 'meal-3',
    name: 'Whey Isolate & Espresso Pre-Session Draught',
    proteinG: 28,
    carbsG: 18,
    fatG: 3,
    loggedAtLabel: '18:45'
  }
];

export const QUICK_MEAL_PRESETS: Omit<MealEntry, 'id' | 'loggedAtLabel'>[] = [
  {
    name: 'Seared Sirloin & Roasted Sweet Potato',
    proteinG: 42,
    carbsG: 48,
    fatG: 14
  },
  {
    name: 'Tofu, Buckwheat Soba & Sesame Greens',
    proteinG: 29,
    carbsG: 54,
    fatG: 12
  },
  {
    name: 'Casein Night-Recovery Pudding',
    proteinG: 32,
    carbsG: 14,
    fatG: 4
  }
];
