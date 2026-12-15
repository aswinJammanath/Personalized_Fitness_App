import { describe, it, expect, beforeEach } from 'vitest';
import {
  workoutHistoryRepository,
  computeStreakDays,
  buildActivityHeatmap,
  getMuscleVolumeCounts,
  type WorkoutHistoryEntry,
} from './workoutHistoryRepository';

const makeEntry = (daysAgo: number, id: string): WorkoutHistoryEntry => {
  const date = new Date(2026, 11, 15 - daysAgo, 10, 0, 0);
  return {
    id,
    workoutPlanId: 'balanced',
    planTitle: 'Balanced Workout',
    completedAt: date.toISOString(),
    durationMinutes: 30,
    exercisesCompleted: 3,
    totalExercises: 3,
    estimatedCalories: 210,
    muscleGroups: ['chest', 'quads'],
  };
};

describe('workoutHistoryRepository & gamification helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('records and deduplicates workout history entries', () => {
    const entry = makeEntry(0, 'session-1');
    workoutHistoryRepository.recordWorkout(entry);
    workoutHistoryRepository.recordWorkout(entry);

    const history = workoutHistoryRepository.getHistory();
    expect(history).toHaveLength(1);
    expect(history[0].id).toBe('session-1');
  });

  it('computes consecutive daily streaks accurately', () => {
    const ref = new Date(2026, 11, 15, 12, 0, 0);
    const history = [makeEntry(0, 's1'), makeEntry(1, 's2'), makeEntry(3, 's3')];

    expect(computeStreakDays(history, ref)).toBe(2);
    expect(computeStreakDays([], ref)).toBe(0);
  });

  it('builds a 12-week (84-day) activity heatmap and muscle volume map', () => {
    const ref = new Date(2026, 11, 15, 12, 0, 0);
    const history = [makeEntry(0, 's1'), makeEntry(0, 's2')];
    const heatmap = buildActivityHeatmap(history, 12, ref);

    expect(heatmap).toHaveLength(84);
    expect(heatmap[heatmap.length - 1].count).toBe(2);
    expect(getMuscleVolumeCounts(history)).toEqual({ chest: 6, quads: 6 });
  });
});
