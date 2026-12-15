import { describe, it, expect } from 'vitest';
import { filterExercises, generateWorkoutOptions } from './recommendationEngine';
import type { EquipmentType, GoalType, UserProfile } from '../../../types';
import { EXERCISES } from '../../../data/exercises';

describe('recommendationEngine', () => {
  const mockProfile: UserProfile = {
    id: 'profile-1',
    goal: 'fat_loss',
    experience: 'beginner',
    equipment: ['bodyweight', 'dumbbells'],
    duration: 30,
    injuries: ['none'],
    createdAt: new Date('2026-01-01T00:00:00Z'),
  };

  describe('filterExercises', () => {
    it('should filter exercises based on equipment', () => {
      const filtered = filterExercises(EXERCISES, mockProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).toContain('pushups');
      expect(ids).toContain('squats');
      expect(ids).toContain('dumbbell_press');
      expect(ids).toContain('plank');
      expect(ids).not.toContain('barbell_deadlift');
    });

    it('should filter exercises based on knee constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        injuries: ['knee'],
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).not.toContain('squats');
      expect(ids).not.toContain('goblet_squat');
      expect(ids).toContain('glute_bridge');
    });

    it('should filter exercises based on lower_back constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        equipment: ['bodyweight', 'dumbbells', 'barbell'],
        injuries: ['lower_back'],
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).not.toContain('barbell_deadlift');
      expect(ids).not.toContain('dumbbell_rdl');
      expect(ids).toContain('dead_bug');
    });

    it('should filter exercises based on shoulder constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        injuries: ['shoulder'],
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).not.toContain('pushups');
      expect(ids).not.toContain('dumbbell_press');
      expect(ids).toContain('dumbbell_floor_press');
    });

    it('should allow all exercises for full_gym equipment', () => {
      const fullGymProfile: UserProfile = {
        ...mockProfile,
        equipment: ['full_gym'],
      };
      const filtered = filterExercises(EXERCISES, fullGymProfile);
      expect(filtered).toHaveLength(EXERCISES.length);
    });

    it('should return empty array when no equipment available', () => {
      const noEquipmentProfile: UserProfile = {
        ...mockProfile,
        equipment: [],
      };
      const filtered = filterExercises(EXERCISES, noEquipmentProfile);
      expect(filtered).toEqual([]);
    });
  });

  describe('generateWorkoutOptions', () => {
    it('should generate 3 workout options', () => {
      const options = generateWorkoutOptions(mockProfile);
      expect(options).toHaveLength(3);
      expect(options[0].title).toBe('Balanced Workout');
      expect(options[1].title).toBe('High-Intensity Interval');
      expect(options[2].title).toBe('Low-Impact Recovery');
    });

    it('should return empty array only when zero equipment is provided', () => {
      const limitedProfile: UserProfile = {
        ...mockProfile,
        equipment: [],
      };
      expect(generateWorkoutOptions(limitedProfile)).toEqual([]);
    });

    it('should never return empty options for any single equipment with multiple injuries', () => {
      const equipmentChoices: EquipmentType[] = [
        'bodyweight',
        'dumbbells',
        'barbell',
        'resistance_bands',
        'full_gym',
      ];

      for (const eq of equipmentChoices) {
        const profile: UserProfile = {
          ...mockProfile,
          equipment: [eq],
          injuries: ['knee', 'lower_back', 'shoulder'],
        };
        const options = generateWorkoutOptions(profile);
        expect(options).toHaveLength(3);
        options.forEach((plan) => {
          expect(plan.exercises.length).toBeGreaterThanOrEqual(3);
        });
      }
    });

    it('should scale exercise count with session duration', () => {
      const shortOptions = generateWorkoutOptions({ ...mockProfile, duration: 15 });
      const longOptions = generateWorkoutOptions({ ...mockProfile, duration: 60 });

      expect(shortOptions[0].exercises).toHaveLength(3);
      expect(longOptions[0].exercises).toHaveLength(6);
    });

    it('should adapt sets and reps to user goal and experience', () => {
      const goals: GoalType[] = ['strength', 'hypertrophy', 'fat_loss', 'mobility'];
      for (const goal of goals) {
        const beginner = generateWorkoutOptions({
          ...mockProfile,
          goal,
          experience: 'beginner',
        });
        const advanced = generateWorkoutOptions({
          ...mockProfile,
          goal,
          experience: 'advanced',
        });
        expect(advanced[0].exercises[0].sets).toBeGreaterThan(
          beginner[0].exercises[0].sets
        );
      }

      const strength = generateWorkoutOptions({
        ...mockProfile,
        goal: 'strength',
        experience: 'intermediate',
      });
      const fatLoss = generateWorkoutOptions({
        ...mockProfile,
        goal: 'fat_loss',
        experience: 'intermediate',
      });

      const strengthNumericEx = strength[0].exercises.find((e) => typeof e.reps === 'number');
      const fatLossNumericEx = fatLoss[0].exercises.find((e) => typeof e.reps === 'number');
      expect(strengthNumericEx?.reps).toBe(6);
      expect(fatLossNumericEx?.reps).toBe(14);
    });

    it('should differentiate Balanced, HIIT, and Low-Impact options', () => {
      const options = generateWorkoutOptions(mockProfile);

      expect(options[1].exercises[0].sets).toBeGreaterThanOrEqual(
        options[0].exercises[0].sets
      );
      expect(options[1].exercises[0].restSeconds).toBe(30);
      expect(options[2].exercises[0].restSeconds).toBe(60);
      expect(options[1].estimatedCalories).toBeGreaterThan(options[0].estimatedCalories);
      expect(options[0].estimatedCalories).toBeGreaterThan(options[2].estimatedCalories);
    });

    it('should execute generateWorkoutOptions in under 50ms', () => {
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        generateWorkoutOptions(mockProfile);
      }
      const avgTime = (performance.now() - start) / 100;
      expect(avgTime).toBeLessThan(50);
    });
  });
});
