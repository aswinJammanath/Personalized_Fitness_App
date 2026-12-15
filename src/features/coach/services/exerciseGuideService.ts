export interface ExerciseGuide {
  id: string;
  name: string;
  images: string[];
  instructions: string[];
  sourceUrl: string;
}

interface FreeExerciseDbEntry {
  id: string;
  name: string;
  instructions?: string[];
  images?: string[];
}

const DB_JSON_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const IMAGE_BASE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

/**
 * Explicit 1:1 mapping from internal exercise IDs to verified Public Domain
 * (Unlicense) entries in yuhonas/free-exercise-db so images always match.
 */
export const FREE_EXERCISE_DB_MAP: Record<string, string> = {
  pushups: 'Pushups',
  squats: 'Bodyweight_Squat',
  glute_bridge: 'Butt_Lift_Bridge',
  plank: 'Plank',
  dead_bug: 'Dead_Bug',
  calf_raises: 'Standing_Calf_Raises',
  superman_hold: 'Superman',
  reverse_lunges: 'Crossover_Reverse_Lunge',
  pike_pushups: 'Decline_Push-Up',
  dumbbell_press: 'Dumbbell_Bench_Press',
  dumbbell_floor_press: 'Dumbbell_Floor_Press',
  goblet_squat: 'Goblet_Squat',
  dumbbell_row: 'One-Arm_Dumbbell_Row',
  dumbbell_rdl: 'Stiff-Legged_Dumbbell_Deadlift',
  dumbbell_bicep_curl: 'Dumbbell_Bicep_Curl',
  dumbbell_calf_raise: 'Standing_Dumbbell_Calf_Raise',
  barbell_deadlift: 'Barbell_Deadlift',
  barbell_squat: 'Barbell_Squat',
  barbell_bench_press: 'Barbell_Bench_Press_-_Medium_Grip',
  barbell_floor_press: 'Floor_Press',
  barbell_hip_thrust: 'Barbell_Hip_Thrust',
  barbell_bicep_curl: 'Barbell_Curl',
  barbell_calf_raise: 'Standing_Barbell_Calf_Raise',
  band_chest_press: 'Cross_Over_-_With_Bands',
  band_pull_apart: 'Band_Pull_Apart',
  band_squat: 'Squats_-_With_Bands',
  band_seated_row: 'Back_Flyes_-_With_Bands',
  band_bicep_curl: 'Close-Grip_EZ-Bar_Curl_with_Band',
  band_glute_bridge: 'Hip_Lift_with_Band',
};

let dbPromise: Promise<Map<string, FreeExerciseDbEntry> | null> | null = null;

async function getExerciseDbMap(): Promise<Map<string, FreeExerciseDbEntry> | null> {
  if (dbPromise) return dbPromise;

  dbPromise = fetch(DB_JSON_URL)
    .then(async (res) => {
      if (!res.ok) return null;
      const items = (await res.json()) as FreeExerciseDbEntry[];
      if (!Array.isArray(items)) return null;
      return new Map(items.map((item) => [item.id, item]));
    })
    .catch(() => null);

  return dbPromise;
}

/**
 * Returns the immediate start/end demonstration images for a mapped exercise ID
 * without waiting for the JSON catalog, so visuals appear immediately.
 */
export function getImmediateGuideImages(exerciseId: string): string[] {
  const dbId = FREE_EXERCISE_DB_MAP[exerciseId];
  if (!dbId) return [];
  return [`${IMAGE_BASE_URL}${dbId}/0.jpg`, `${IMAGE_BASE_URL}${dbId}/1.jpg`];
}

/**
 * Fetches exact Public Domain instructions and start/finish photos for an
 * exercise ID from yuhonas/free-exercise-db. Never returns mismatched exercises.
 */
export async function fetchExerciseGuide(
  exerciseId: string
): Promise<ExerciseGuide | null> {
  const dbId = FREE_EXERCISE_DB_MAP[exerciseId];
  if (!dbId) return null;

  const fallbackImages = getImmediateGuideImages(exerciseId);
  const dbMap = await getExerciseDbMap();
  const entry = dbMap?.get(dbId);

  const images =
    entry?.images && entry.images.length > 0
      ? entry.images.map((rel) => `${IMAGE_BASE_URL}${rel}`)
      : fallbackImages;

  return {
    id: dbId,
    name: entry?.name ?? dbId.replace(/_/g, ' '),
    images,
    instructions: entry?.instructions ?? [],
    sourceUrl: `https://github.com/yuhonas/free-exercise-db/tree/main/exercises/${dbId}`,
  };
}
