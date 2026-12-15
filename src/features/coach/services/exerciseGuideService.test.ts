import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  fetchExerciseGuide,
  getImmediateGuideImages,
  FREE_EXERCISE_DB_MAP,
} from './exerciseGuideService';
import { EXERCISES } from '../../../data/exercises';

describe('exerciseGuideService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('maps superman_hold and core exercises directly to exact free-exercise-db IDs', () => {
    expect(FREE_EXERCISE_DB_MAP.superman_hold).toBe('Superman');
    expect(FREE_EXERCISE_DB_MAP.pushups).toBe('Pushups');
    expect(FREE_EXERCISE_DB_MAP.squats).toBe('Bodyweight_Squat');
    expect(FREE_EXERCISE_DB_MAP.band_pull_apart).toBe('Band_Pull_Apart');

    const supermanImages = getImmediateGuideImages('superman_hold');
    expect(supermanImages).toEqual([
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Superman/0.jpg',
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Superman/1.jpg',
    ]);
  });

  it('maps almost all exercises in EXERCISES without fuzzy mismatches', () => {
    const mappedCount = EXERCISES.filter((ex) => Boolean(FREE_EXERCISE_DB_MAP[ex.id])).length;
    expect(mappedCount).toBeGreaterThanOrEqual(EXERCISES.length - 1);
  });

  it('returns null for unmapped IDs rather than guessing a mismatched exercise', async () => {
    expect(getImmediateGuideImages('bird_dog')).toEqual([]);
    const result = await fetchExerciseGuide('bird_dog');
    expect(result).toBeNull();
  });

  it('fetches exact instructions and images for mapped exercises', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => [
          {
            id: 'Superman',
            name: 'Superman',
            images: ['Superman/0.jpg', 'Superman/1.jpg'],
            instructions: ['Lie face down.', 'Raise arms and legs simultaneously.'],
          },
        ],
      }))
    );

    const guide = await fetchExerciseGuide('superman_hold');
    expect(guide?.name).toBe('Superman');
    expect(guide?.instructions).toHaveLength(2);
    expect(guide?.images[0]).toContain('/Superman/0.jpg');
  });
});
