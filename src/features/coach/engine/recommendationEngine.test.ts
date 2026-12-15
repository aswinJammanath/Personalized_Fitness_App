import { describe, it, expect } from 'vitest';
import { filterExercises, generateWorkoutOptions } from './recommendationEngine';
import type { UserProfile } from '../../../types';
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
    });

    it('should filter exercises based on lower_back constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        injuries: ['lower_back'],
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).not.toContain('barbell_deadlift');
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
    });

    it('should filter exercises based on multiple constraints', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        injuries: ['knee', 'shoulder'],
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).not.toContain('squats');
      expect(ids).not.toContain('pushups');
      expect(ids).not.toContain('dumbbell_press');
    });

    it('should exclude exercises requiring unavailable equipment', () => {
      const limitedEquipmentProfile: UserProfile = {
        ...mockProfile,
        equipment: ['bodyweight'],
      };
      const filtered = filterExercises(EXERCISES, limitedEquipmentProfile);
      const ids = filtered.map((ex) => ex.id);
      expect(ids).toContain('pushups');
      expect(ids).toContain('squats');
      expect(ids).toContain('plank');
      expect(ids).not.toContain('dumbbell_press');
      expect(ids).not.toContain('barbell_deadlift');
    });

    it('should allow all exercises for full_gym equipment', () => {
      const fullGymProfile: UserProfile = {
        ...mockProfile,
        equipment: ['full_gym'],
      };
      const filtered = filterExercises(EXERCISES, fullGymProfile);
      expect(filtered).toHaveLength(EXERCISES.length);
    });

    it('should return all exercises when equipment matches and no constraints', () => {
      const fullGearProfile: UserProfile = {
        ...mockProfile,
        goal: 'strength',
        experience: 'advanced',
        equipment: ['bodyweight', 'dumbbells', 'barbell'],
        duration: 60,
        injuries: ['none'],
      };
      const filtered = filterExercises(EXERCISES, fullGearProfile);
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

    it('should handle empty constraints array', () => {
      const profileWithEmptyConstraints: UserProfile = {
        ...mockProfile,
        injuries: [],
      };
      const filtered = filterExercises(EXERCISES, profileWithEmptyConstraints);
      expect(filtered.length).toBeGreaterThan(0);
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

    it('should have correct IDs for workout options', () => {
      const options = generateWorkoutOptions(mockProfile);
      expect(options[0].id).toBe('balanced');
      expect(options[1].id).toBe('hiit');
      expect(options[2].id).toBe('low_impact');
    });

    it('should return empty array when insufficient exercises', () => {
      const limitedProfile: UserProfile = {
        ...mockProfile,
        equipment: [],
      };
      const options = generateWorkoutOptions(limitedProfile);
      expect(options).toEqual([]);
    });

    it('should return empty array when fewer than 3 exercises are available', () => {
      const veryLimitedProfile: UserProfile = {
        ...mockProfile,
        equipment: ['bodyweight'],
        injuries: ['shoulder', 'knee'],
      };
      const options = generateWorkoutOptions(veryLimitedProfile);
      expect(options).toEqual([]);
    });

    it('should have correct totalDuration from profile', () => {
      const profileWithDuration: UserProfile = {
        ...mockProfile,
        duration: 45,
      };
      const options = generateWorkoutOptions(profileWithDuration);
      expect(options[0].totalDuration).toBe(45);
      expect(options[1].totalDuration).toBe(45);
      expect(options[2].totalDuration).toBe(45);
    });

    it('should have exercises with correct structure', () => {
      const options = generateWorkoutOptions(mockProfile);
      options.forEach((option) => {
        expect(option.exercises).toBeDefined();
        option.exercises.forEach((exercise) => {
          expect(exercise.id).toBeDefined();
          expect(exercise.sets).toBeDefined();
          expect(exercise.reps).toBeDefined();
        });
      });
    });

    it('should have different sets/reps for each workout type', () => {
      const options = generateWorkoutOptions(mockProfile);

      // Balanced: 3 sets, 10 reps
      options[0].exercises.forEach((ex) => {
        expect(ex.sets).toBe(3);
        expect(ex.reps).toBe(10);
      });

      // HIIT: 4 sets, 15 reps
      options[1].exercises.forEach((ex) => {
        expect(ex.sets).toBe(4);
        expect(ex.reps).toBe(15);
      });

      // Low-impact: 2 sets, 8 reps
      options[2].exercises.forEach((ex) => {
        expect(ex.sets).toBe(2);
        expect(ex.reps).toBe(8);
      });
    });

    it('should use first 3 available exercises for each workout', () => {
      const options = generateWorkoutOptions(mockProfile);

      const exerciseIds = options[0].exercises.map((e) => e.id);
      expect(exerciseIds).toEqual(options[1].exercises.map((e) => e.id));
      expect(exerciseIds).toEqual(options[2].exercises.map((e) => e.id));
    });
  });

  describe('performance', () => {
    it('should execute filterExercises in under 50ms', () => {
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        filterExercises(EXERCISES, mockProfile);
      }
      const end = performance.now();
      const avgTime = (end - start) / 100;
      expect(avgTime).toBeLessThan(50);
    });

    it('should execute generateWorkoutOptions in under 50ms', () => {
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        generateWorkoutOptions(mockProfile);
      }
      const end = performance.now();
      const avgTime = (end - start) / 100;
      expect(avgTime).toBeLessThan(50);
    });
  });

  describe('integration', () => {
    it('should combine equipment and constraint filtering correctly', () => {
      const profile: UserProfile = {
        ...mockProfile,
        equipment: ['bodyweight', 'dumbbells'],
        injuries: ['shoulder'],
      };
      const filtered = filterExercises(EXERCISES, profile);
      const ids = filtered.map((ex) => ex.id);

      expect(ids).not.toContain('pushups');
      expect(ids).not.toContain('dumbbell_press');
      expect(ids).not.toContain('barbell_deadlift');
      expect(ids).toContain('squats');
      expect(ids).toContain('plank');
    });

    it('should handle full gym equipment with multiple constraints', () => {
      const profile: UserProfile = {
        ...mockProfile,
        goal: 'strength',
        experience: 'intermediate',
        equipment: ['bodyweight', 'dumbbells', 'barbell'],
        duration: 60,
        injuries: ['knee', 'lower_back'],
      };
      const filtered = filterExercises(EXERCISES, profile);
      const ids = filtered.map((ex) => ex.id);

      expect(ids).toContain('pushups');
      expect(ids).toContain('dumbbell_press');
      expect(ids).not.toContain('squats');
      expect(ids).not.toContain('barbell_deadlift');
    });
  });
});
