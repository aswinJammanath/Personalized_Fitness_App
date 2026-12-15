import { WorkoutSessionLog, SessionState } from '../../types';

const STORAGE_KEY = 'fitness_workout_session';

export const workoutSessionRepository = {
  saveSession: (session: WorkoutSessionLog): void => {
    const serialized = {
      ...session,
      startTime: session.startTime.toISOString(),
      endTime: session.endTime?.toISOString(),
      completedExercises: Array.from(session.completedExercises),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
  },

  getSession: (): WorkoutSessionLog | null => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;
    try {
      const parsed = JSON.parse(data);
      return {
        ...parsed,
        startTime: new Date(parsed.startTime),
        endTime: parsed.endTime ? new Date(parsed.endTime) : undefined,
        completedExercises: new Set(parsed.completedExercises),
      };
    } catch (e) {
      console.error('Failed to parse workout session', e);
      return null;
    }
  },

  updateSessionState: (sessionId: string, state: SessionState): void => {
    const session = workoutSessionRepository.getSession();
    if (session && session.id === sessionId) {
      session.state = state;
      if (state === 'completed' || state === 'stopped') {
        session.endTime = new Date();
      }
      workoutSessionRepository.saveSession(session);
    }
  },

  clearSession: (): void => {
    localStorage.removeItem(STORAGE_KEY);
  },

  hasSession: (): boolean => {
    return localStorage.getItem(STORAGE_KEY) !== null;
  },
};