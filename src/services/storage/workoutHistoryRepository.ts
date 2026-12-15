export interface WorkoutHistoryEntry {
  id: string;
  workoutPlanId: string;
  planTitle: string;
  completedAt: string; // ISO date string
  durationMinutes: number;
  exercisesCompleted: number;
  totalExercises: number;
  estimatedCalories: number;
  muscleGroups: string[];
}

export interface HeatmapDay {
  date: string; // YYYY-MM-DD
  count: number;
}

const HISTORY_KEY = 'fitness_workout_history';

const toLocalDayKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const workoutHistoryRepository = {
  getHistory: (): WorkoutHistoryEntry[] => {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  recordWorkout: (entry: WorkoutHistoryEntry): WorkoutHistoryEntry[] => {
    const existing = workoutHistoryRepository.getHistory();
    // Avoid recording the same session id twice
    const deduped = existing.filter((item) => item.id !== entry.id);
    const updated = [entry, ...deduped];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  },

  clearHistory: (): void => {
    localStorage.removeItem(HISTORY_KEY);
  },
};

export const computeStreakDays = (
  history: WorkoutHistoryEntry[],
  referenceDate: Date = new Date()
): number => {
  if (history.length === 0) return 0;

  const activeDays = new Set(
    history.map((entry) => toLocalDayKey(new Date(entry.completedAt)))
  );

  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  // Allow streak to continue if user hasn't trained yet today but trained yesterday
  if (!activeDays.has(toLocalDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDays.has(toLocalDayKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDays.has(toLocalDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

export const buildActivityHeatmap = (
  history: WorkoutHistoryEntry[],
  weeks: number = 12,
  referenceDate: Date = new Date()
): HeatmapDay[] => {
  const counts = new Map<string, number>();
  for (const entry of history) {
    const key = toLocalDayKey(new Date(entry.completedAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const totalDays = weeks * 7;
  const days: HeatmapDay[] = [];
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  start.setDate(start.getDate() - (totalDays - 1));

  for (let i = 0; i < totalDays; i++) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);
    const key = toLocalDayKey(current);
    days.push({ date: key, count: counts.get(key) ?? 0 });
  }

  return days;
};

export const getMuscleVolumeCounts = (
  history: WorkoutHistoryEntry[]
): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const entry of history) {
    for (const muscle of entry.muscleGroups) {
      const normalized = muscle.toLowerCase();
      counts[normalized] = (counts[normalized] ?? 0) + Math.max(1, entry.exercisesCompleted);
    }
  }
  return counts;
};
