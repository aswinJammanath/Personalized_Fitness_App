import { UserProfile, Exercise, WorkoutPlan } from '../../../types/fitness';
import { EXERCISES } from '../../../data/exercises';

// Simple contraindication mapping
const CONTRAINDICATIONS: Record<string, string[]> = {
  'knee': ['squats'],
  'lower_back': ['barbell_deadlift'],
  'shoulder': ['pushups', 'dumbbell_press']
};

export function filterExercises(exercises: Exercise[], profile: UserProfile): Exercise[] {
  return exercises.filter(exercise => {
    // Check equipment
    const hasEquipment = exercise.equipmentNeeded.every(eq => profile.equipment.includes(eq));
    if (!hasEquipment) return false;

    // Check injuries
    const isRestricted = profile.constraints.some(constraint => {
      const restricted = CONTRAINDICATIONS[constraint] || [];
      return restricted.includes(exercise.id);
    });
    if (isRestricted) return false;

    return true;
  });
}

export function generateWorkoutOptions(profile: UserProfile): WorkoutPlan[] {
  const availableExercises = filterExercises(EXERCISES, profile);
  
  if (availableExercises.length < 3) {
    // Fallback or handle insufficient exercises
    return [];
  }

  // Generate 3 simple options
  const options: WorkoutPlan[] = [
    {
      id: 'balanced',
      title: 'Balanced Workout',
      exercises: availableExercises.slice(0, 3).map(ex => ({ exercise: ex, sets: 3, reps: '10' })),
      estimatedDuration: profile.sessionDuration,
    },
    {
      id: 'hiit',
      title: 'High-Intensity Interval',
      exercises: availableExercises.slice(0, 3).map(ex => ({ exercise: ex, sets: 4, reps: '15' })),
      estimatedDuration: profile.sessionDuration,
    },
    {
      id: 'low_impact',
      title: 'Low-Impact Recovery',
      exercises: availableExercises.slice(0, 3).map(ex => ({ exercise: ex, sets: 2, reps: '8' })),
      estimatedDuration: profile.sessionDuration,
    }
  ];

  return options;
}
