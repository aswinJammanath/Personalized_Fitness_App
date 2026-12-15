import { describe, it, expect, test } from 'vitest';
import { filterExercises, generateWorkoutOptions } from './recommendationEngine';
import { UserProfile } from '../../../types/fitness';
import { EXERCISES } from '../../../data/exercises';

describe('recommendationEngine', () => {
  const mockProfile: UserProfile = {
    goal: 'fat_loss',
    experienceLevel: 'beginner',
    equipment: ['bodyweight', 'dumbbells'],
    sessionDuration: 30,
    constraints: ['none'],
  };

  describe('filterExercises', () => {
    it('should filter exercises based on equipment', () => {
      const filtered = filterExercises(EXERCISES, mockProfile);
      // Should include pushups, squats, dumbbell_press, plank. 
      // Should exclude barbell_deadlift (requires barbell).
      const ids = filtered.map(ex => ex.id);
      expect(ids).toContain('pushups');
      expect(ids).toContain('squats');
      expect(ids).toContain('dumbbell_press');
      expect(ids).toContain('plank');
      expect(ids).not.toContain('barbell_deadlift');
    });

    it('should filter exercises based on knee constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        constraints: ['knee']
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map(ex => ex.id);
      expect(ids).not.toContain('squats');
    });

    it('should filter exercises based on lower_back constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        constraints: ['lower_back']
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map(ex => ex.id);
      expect(ids).not.toContain('barbell_deadlift');
    });

    it('should filter exercises based on shoulder constraint', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        constraints: ['shoulder']
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map(ex => ex.id);
      expect(ids).not.toContain('pushups');
      expect(ids).not.toContain('dumbbell_press');
    });

    it('should filter exercises based on multiple constraints', () => {
      const restrictedProfile: UserProfile = {
        ...mockProfile,
        constraints: ['knee', 'shoulder']
      };
      const filtered = filterExercises(EXERCISES, restrictedProfile);
      const ids = filtered.map(ex => ex.id);
      expect(ids).not.toContain('squats');
      expect(ids).not.toContain('pushups');
      expect(ids).not.toContain('dumbbell_press');
    });

    it('should exclude exercises requiring unavailable equipment', () => {
      const limitedEquipmentProfile: UserProfile = {
        ...mockProfile,
        equipment: ['bodyweight'] // Only bodyweight, no dumbbells
      };
      const filtered = filterExercises(EXERCISES, limitedEquipmentProfile);
      const ids = filtered.map(ex => ex.id);
      expect(ids).toContain('pushups');
      expect(ids).toContain('squats');
      expect(ids).toContain('plank');
      expect(ids).not.toContain('dumbbell_press'); // Requires dumbbells
      expect(ids).not.toContain('barbell_deadlift'); // Requires barbell
    });

    it('should return all exercises when equipment matches and no constraints', () => {
      const fullGearProfile: UserProfile = {
        goal: 'strength',
        experienceLevel: 'advanced',
        equipment: ['bodyweight', 'dumbbells', 'barbell'],
        sessionDuration: 60,
        constraints: ['none']
      };
      const filtered = filterExercises(EXERCISES, fullGearProfile);
      expect(filtered).toHaveLength(EXERCISES.length);
    });

    it('should return empty array when no equipment available', () => {
      const noEquipmentProfile: UserProfile = {
        ...mockProfile,
        equipment: []
      };
      const filtered = filterExercises(EXERCISES, noEquipmentProfile);
      expect(filtered).toEqual([]);
    });

    it('should handle empty constraints array', () => {
      const profileWithEmptyConstraints: UserProfile = {
        ...mockProfile,
        constraints: []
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
        equipment: [], // No equipment
      };
      const options = generateWorkoutOptions(limitedProfile);
      expect(options).toEqual([]);
    });

    it('should return empty array when exactly 2 exercises available', () => {
      const veryLimitedProfile: UserProfile = {
        ...mockProfile,
        equipment: ['bodyweight'], // Only pushups, squats, plank available (3+)
        constraints: ['shoulder', 'knee'] // Restricts pushups and squats
      };
      const filtered = filterExercises(EXERCISES, veryLimitedProfile);
      // After filtering: pushups (restricted), squats (restricted), plank (ok), dumbbell_press (no equipment), barbell_deadlift (no equipment)
      // Only plank remains
      const options = generateWorkoutOptions(veryLimitedProfile);
      expect(options).toEqual([]);
    });

    it('should have correct estimated duration from profile', () => {
      const profileWithDuration: UserProfile = {
        ...mockProfile,
        sessionDuration: 45
      };
      const options = generateWorkoutOptions(profileWithDuration);
      expect(options[0].estimatedDuration).toBe(45);
      expect(options[1].estimatedDuration).toBe(45);
      expect(options[2].estimatedDuration).toBe(45);
    });

    it('should have exercises with correct structure', () => {
      const options = generateWorkoutOptions(mockProfile);
      options.forEach(option => {
        expect(option.exercises).toBeDefined();
        option.exercises.forEach(exercise => {
          expect(exercise.exercise).toBeDefined();
          expect(exercise.sets).toBeDefined();
          expect(exercise.reps).toBeDefined();
        });
      });
    });

    it('should have different sets/reps for each workout type', () => {
      const options = generateWorkoutOptions(mockProfile);
      
      // Balanced: 3 sets, 10 reps
      options[0].exercises.forEach(ex => {
        expect(ex.sets).toBe(3);
        expect(ex.reps).toBe('10');
      });

      // HIIT: 4 sets, 15 reps
      options[1].exercises.forEach(ex => {
        expect(ex.sets).toBe(4);
        expect(ex.reps).toBe('15');
      });

      // Low-impact: 2 sets, 8 reps
      options[2].exercises.forEach(ex => {
        expect(ex.sets).toBe(2);
        expect(ex.reps).toBe('8');
      });
    });

    it('should use first 3 available exercises for each workout', () => {
      const options = generateWorkoutOptions(mockProfile);
      
      // All workouts should use the same base exercises (first 3 available)
      const exerciseIds = options[0].exercises.map(e => e.exercise.id);
      expect(exerciseIds).toEqual(options[1].exercises.map(e => e.exercise.id));
      expect(exerciseIds).toEqual(options[2].exercises.map(e => e.exercise.id));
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
        goal: 'fat_loss',
        experienceLevel: 'beginner',
        equipment: ['bodyweight', 'dumbbells'],
        sessionDuration: 30,
        constraints: ['shoulder'] // Should restrict pushups and dumbbell_press
      };
      const filtered = filterExercises(EXERCISES, profile);
      const ids = filtered.map(ex => ex.id);
      
      // These should be filtered out
      expect(ids).not.toContain('pushups'); // Shoulder constraint
      expect(ids).not.toContain('dumbbell_press'); // Shoulder constraint
      expect(ids).not.toContain('barbell_deadlift'); // Equipment constraint
      
      // These should remain
      expect(ids).toContain('squats');
      expect(ids).toContain('plank');
    });

    it('should handle full gym equipment with multiple constraints', () => {
      const profile: UserProfile = {
        goal: 'strength',
        experienceLevel: 'intermediate',
        equipment: ['bodyweight', 'dumbbells', 'barbell'],
        sessionDuration: 60,
        constraints: ['knee', 'lower_back']
      };
      const filtered = filterExercises(EXERCISES, profile);
      const ids = filtered.map(ex => ex.id);
      
      expect(ids).toContain('pushups');
      expect(ids).toContain('dumbbell_press');
      expect(ids).not.toContain('squats'); // Knee constraint
      expect(ids).not.toContain('barbell_deadlift'); // Lower back constraint
    });
  });
});
