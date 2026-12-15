import type { UserProfile, Exercise, WorkoutPlan, GoalType, ExperienceLevel } from '../../../types';
import { EXERCISES } from '../../../data/exercises';

// Contraindication mapping by injury constraint
const CONTRAINDICATIONS: Record<string, string[]> = {
  knee: ['squats', 'reverse_lunges', 'goblet_squat', 'barbell_squat', 'band_squat'],
  lower_back: ['barbell_deadlift', 'dumbbell_rdl', 'superman_hold'],
  shoulder: [
    'pushups',
    'pike_pushups',
    'dumbbell_press',
    'barbell_bench_press',
    'band_chest_press',
  ],
};

const GOAL_PROGRAMMING: Record<
  GoalType,
  { setsOffset: number; reps: number; timedReps: string; restSeconds: number }
> = {
  strength: { setsOffset: 1, reps: 6, timedReps: '35s', restSeconds: 75 },
  hypertrophy: { setsOffset: 0, reps: 10, timedReps: '40s', restSeconds: 60 },
  fat_loss: { setsOffset: 0, reps: 14, timedReps: '35s', restSeconds: 35 },
  mobility: { setsOffset: 0, reps: 10, timedReps: '30s', restSeconds: 45 },
};

const EXPERIENCE_BASE_SETS: Record<ExperienceLevel, number> = {
  beginner: 2,
  intermediate: 3,
  advanced: 4,
};

const EXPERIENCE_TARGET_DIFFICULTY: Record<ExperienceLevel, number> = {
  beginner: 2,
  intermediate: 3,
  advanced: 4,
};

const DURATION_EXERCISE_COUNT: Record<number, number> = {
  15: 3,
  30: 4,
  45: 5,
  60: 6,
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

function selectBalancedExercises(
  available: Exercise[],
  profile: UserProfile,
  targetCount: number,
  preferLowImpact: boolean
): Exercise[] {
  const targetDifficulty = preferLowImpact
    ? 1.5
    : EXPERIENCE_TARGET_DIFFICULTY[profile.experience];
  const prefersNonBodyweight = profile.equipment.some((eq) => eq !== 'bodyweight');

  const scored = [...available].sort((a, b) => {
    const score = (ex: Exercise) => {
      let s = 0;
      s -= Math.abs(ex.difficulty - targetDifficulty) * 2;
      if (prefersNonBodyweight && ex.equipment.some((eq) => eq !== 'bodyweight')) {
        s += 2;
      }
      if (profile.goal === 'mobility' && ex.difficulty <= 2) {
        s += 2;
      }
      if (profile.goal === 'strength' && ex.difficulty >= 3) {
        s += 2;
      }
      return s;
    };
    return score(b) - score(a);
  });

  // First pass: diversify across primary muscle groups so workouts are well-rounded
  const selected: Exercise[] = [];
  const coveredMuscles = new Set<string>();

  for (const ex of scored) {
    if (selected.length >= targetCount) break;
    const primary = ex.muscleGroups[0];
    if (primary && !coveredMuscles.has(primary)) {
      selected.push(ex);
      coveredMuscles.add(primary);
    }
  }

  // Second pass: fill remaining slots up to targetCount
  for (const ex of scored) {
    if (selected.length >= targetCount) break;
    if (!selected.some((item) => item.id === ex.id)) {
      selected.push(ex);
    }
  }

  return selected;
}

function programExercise(
  exercise: Exercise,
  profile: UserProfile,
  variant: 'balanced' | 'hiit' | 'low_impact'
): Exercise {
  const goalConfig = GOAL_PROGRAMMING[profile.goal];
  const baseSets = EXPERIENCE_BASE_SETS[profile.experience] + goalConfig.setsOffset;
  const isTimed = typeof exercise.reps === 'string';

  if (variant === 'hiit') {
    return {
      ...exercise,
      sets: Math.min(5, baseSets + 1),
      reps: isTimed ? '40s' : Math.min(20, goalConfig.reps + 4),
      restSeconds: 30,
    };
  }

  if (variant === 'low_impact') {
    return {
      ...exercise,
      sets: Math.max(2, baseSets - 1),
      reps: isTimed ? '25s' : Math.max(8, goalConfig.reps - 2),
      restSeconds: 60,
    };
  }

  return {
    ...exercise,
    sets: Math.min(5, Math.max(2, baseSets)),
    reps: isTimed ? goalConfig.timedReps : goalConfig.reps,
    restSeconds: goalConfig.restSeconds,
  };
}

export function generateWorkoutOptions(profile: UserProfile): WorkoutPlan[] {
  const availableExercises = filterExercises(EXERCISES, profile);

  if (availableExercises.length === 0) {
    return [];
  }

  const targetCount = Math.min(
    availableExercises.length,
    DURATION_EXERCISE_COUNT[profile.duration] ?? 4
  );

  const balancedSelection = selectBalancedExercises(
    availableExercises,
    profile,
    targetCount,
    false
  );
  const lowImpactSelection = selectBalancedExercises(
    availableExercises,
    profile,
    targetCount,
    true
  );

  const caloriesBase = Math.round(profile.duration * 7);

  return [
    {
      id: 'balanced',
      name: 'balanced',
      title: 'Balanced Workout',
      exercises: balancedSelection.map((ex) => programExercise(ex, profile, 'balanced')),
      totalDuration: profile.duration,
      estimatedCalories: caloriesBase,
      effortLevel: profile.experience === 'advanced' ? 4 : 3,
      description: `Balanced ${profile.goal.replace('_', ' ')} session tailored to your ${profile.experience} level.`,
    },
    {
      id: 'hiit',
      name: 'hiit',
      title: 'High-Intensity Interval',
      exercises: balancedSelection.map((ex) => programExercise(ex, profile, 'hiit')),
      totalDuration: profile.duration,
      estimatedCalories: Math.round(caloriesBase * 1.3),
      effortLevel: 4,
      description: 'Higher volume with 30s rest periods to elevate conditioning and stamina.',
    },
    {
      id: 'low_impact',
      name: 'low_impact',
      title: 'Low-Impact Recovery',
      exercises: lowImpactSelection.map((ex) => programExercise(ex, profile, 'low_impact')),
      totalDuration: profile.duration,
      estimatedCalories: Math.round(caloriesBase * 0.75),
      effortLevel: 2,
      description: 'Joint-friendly movements with controlled tempo and longer recovery.',
    },
  ];
}
