import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  AthleteProfile,
  CompletedSet,
  EquipmentMode,
  MuscleGroup,
  TrainingFocus,
  computeBmr,
  computeMacroKcal,
  computeMuscleFatigue,
  computeSessionSummary,
  computeTdee,
  generateAdaptiveRitual
} from './fitnessEngine';

describe('Fitness Assistant — Property-Based Tests (PBT)', () => {
  it('enforces the 4P + 4C + 9F macronutrient energy identity and monotonicity', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 500 }),
        fc.integer({ min: 0, max: 800 }),
        fc.integer({ min: 0, max: 300 }),
        fc.integer({ min: 1, max: 50 }),
        (p, c, f, deltaP) => {
          const base = computeMacroKcal(p, c, f);
          const increased = computeMacroKcal(p + deltaP, c, f);
          expect(base).toBe(4 * p + 4 * c + 9 * f);
          expect(increased).toBe(base + 4 * deltaP);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('maintains Mifflin-St Jeor TDEE monotonicity with body mass and active workout kcal', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 40, max: 160 }),
        fc.integer({ min: 140, max: 215 }),
        fc.integer({ min: 18, max: 80 }),
        fc.constantFrom<5 | -161>(5, -161),
        fc.constantFrom(1.2, 1.375, 1.55, 1.725),
        fc.integer({ min: 0, max: 1500 }),
        (massKg, heightCm, ageYears, sexConstant, activityMultiplier, activeKcal) => {
          const baseProfile: AthleteProfile = {
            massKg,
            heightCm,
            ageYears,
            sexConstant,
            activityMultiplier,
            proteinTargetG: 150,
            volumeTargetKg: 5000,
            activeKcalTarget: 500
          };
          const heavierProfile: AthleteProfile = {
            ...baseProfile,
            massKg: massKg + 5
          };

          const bmr = computeBmr(massKg, heightCm, ageYears, sexConstant);
          const tdeeBase = computeTdee(baseProfile, activeKcal);
          const tdeeHeavier = computeTdee(heavierProfile, activeKcal);
          const tdeeMoreActive = computeTdee(baseProfile, activeKcal + 200);

          expect(bmr).toBeGreaterThan(500);
          expect(tdeeHeavier).toBeGreaterThan(tdeeBase);
          expect(tdeeMoreActive).toBeGreaterThan(tdeeBase);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('guarantees progressive-overload volume additivity for completed sets', () => {
    const muscleArb = fc.constantFrom<MuscleGroup>(
      'chest',
      'back',
      'legs',
      'shoulders',
      'arms',
      'core'
    );

    const setArb: fc.Arbitrary<CompletedSet> = fc.record({
      id: fc.uuid(),
      exerciseId: fc.constant('ex-1'),
      exerciseName: fc.constant('Test Lift'),
      primaryMuscle: muscleArb,
      weightKg: fc.integer({ min: 0, max: 250 }),
      reps: fc.integer({ min: 1, max: 30 }),
      completedAtIso: fc.constant('2026-12-02T00:00:00.000Z')
    });

    fc.assert(
      fc.property(fc.array(setArb, { maxLength: 20 }), setArb, (sets, extraSet) => {
        const before = computeSessionSummary(sets, 100);
        const after = computeSessionSummary([...sets, extraSet], 100);

        expect(after.totalSets).toBe(before.totalSets + 1);
        expect(after.totalVolumeKg).toBe(
          before.totalVolumeKg + Math.round(extraSet.weightKg * extraSet.reps)
        );
        expect(after.activeKcal).toBeGreaterThan(before.activeKcal);
      }),
      { numRuns: 150 }
    );
  });

  it('clamps muscle fatigue strictly within [0, 100] and attenuates volume at low readiness', () => {
    const muscleArb = fc.constantFrom<MuscleGroup>(
      'chest',
      'back',
      'legs',
      'shoulders',
      'arms',
      'core'
    );
    const setArb: fc.Arbitrary<CompletedSet> = fc.record({
      id: fc.uuid(),
      exerciseId: fc.constant('ex-heavy'),
      exerciseName: fc.constant('Heavy Squat'),
      primaryMuscle: muscleArb,
      secondaryMuscle: muscleArb,
      weightKg: fc.integer({ min: 0, max: 300 }),
      reps: fc.integer({ min: 1, max: 40 }),
      completedAtIso: fc.constant('2026-12-02T00:00:00.000Z')
    });

    fc.assert(
      fc.property(
        fc.array(setArb, { maxLength: 40 }),
        fc.constantFrom<EquipmentMode>('barbell', 'dumbbell', 'bodyweight'),
        fc.constantFrom<TrainingFocus>('upper', 'lower', 'conditioning', 'mobility'),
        (sets, equipment, focus) => {
          const reports = computeMuscleFatigue(sets, { legs: 90, chest: -10 });
          expect(reports).toHaveLength(6);
          for (const rep of reports) {
            expect(rep.fatigueScore).toBeGreaterThanOrEqual(0);
            expect(rep.fatigueScore).toBeLessThanOrEqual(100);
          }

          const lowReadinessRitual = generateAdaptiveRitual(equipment, focus, 2);
          const highReadinessRitual = generateAdaptiveRitual(equipment, focus, 9);
          expect(lowReadinessRitual.length).toBeGreaterThan(0);
          lowReadinessRitual.forEach((ex, i) => {
            expect(ex.targetSets).toBeLessThan(highReadinessRitual[i].targetSets);
            expect(ex.suggestedWeightKg).toBeLessThanOrEqual(
              highReadinessRitual[i].suggestedWeightKg
            );
          });
        }
      ),
      { numRuns: 120 }
    );
  });
});
