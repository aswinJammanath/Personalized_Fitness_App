import type { UserProfile, Exercise, WorkoutPlan } from '../../../types';
import { EXERCISES } from '../../../data/exercises';

// Contraindication mapping by injury constraint
const CONTRAINDICATIONS: Record<string, string[]> = {
  knee: ['squats'],
  lower_back: ['barbell_deadlift'],
  shoulder: ['pushups', 'dumbbell_press'],
};

export function filterExercises(exercises: Exercise[], profile: UserProfile): Exercise[] {
  const hasFullGym = profile.equipment.includes('full_gym');

  return exercises.filter((exercise) => {
    const hasEquipment =
      hasFullGym || exercise.equipment.every((eq) => profile.equipment.includes(eq));
    if (!hasEquipment) return false;

    const isRestricted = profile.injuries.some((injury) => {
      const restricted = CONTRAINDICATIONS[injury] || [];
      return restricted.includes(exercise.id);
    });
    return !isRestricted;
  });
}

export function generateWorkoutOptions(profile: UserProfile): WorkoutPlan[] {
  const availableExercises = filterExercises(EXERCISES, profile);

  if (availableExercises.length < 3) {
    return [];
  }

  const baseExercises = availableExercises.slice(0, 3);
  const caloriesBase = Math.round(profile.duration * 7);

  return [
    {
      id: 'balanced',
      name: 'balanced',
      title: 'Balanced Workout',
      exercises: baseExercises.map((ex) => ({ ...ex, sets: 3, reps: 10 })),
      totalDuration: profile.duration,
      estimatedCalories: caloriesBase,
      effortLevel: 3,
      description: 'Well-rounded strength and conditioning mix matched to your gear.',
    },
    {
      id: 'hiit',
      name: 'hiit',
      title: 'High-Intensity Interval',
      exercises: baseExercises.map((ex) => ({ ...ex, sets: 4, reps: 15, restSeconds: 30 })),
      totalDuration: profile.duration,
      estimatedCalories: Math.round(caloriesBase * 1.3),
      effortLevel: 4,
      description: 'Higher volume with shorter rests to keep your heart rate elevated.',
    },
    {
      id: 'low_impact',
      name: 'low_impact',
      title: 'Low-Impact Recovery',
      exercises: baseExercises.map((ex) => ({ ...ex, sets: 2, reps: 8, restSeconds: 60 })),
      totalDuration: profile.duration,
      estimatedCalories: Math.round(caloriesBase * 0.75),
      effortLevel: 2,
      description: 'Controlled sets and longer recovery for joint-friendly movement.',
    },
  ];
}
