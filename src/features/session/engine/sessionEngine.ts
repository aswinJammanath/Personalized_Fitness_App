import { SessionState, WorkoutSessionLog, WorkoutPlan, Exercise } from '../../../types';
import { workoutPlanRepository } from '../../../services/storage/workoutPlanRepository';
import { workoutSessionRepository } from '../../../services/storage/workoutSessionRepository';

export interface SessionEngine {
  createInitialSession: (workoutPlanId: string) => WorkoutSessionLog;
  startSession: (session: WorkoutSessionLog) => WorkoutSessionLog;
  pauseSession: (session: WorkoutSessionLog) => WorkoutSessionLog;
  resumeSession: (session: WorkoutSessionLog) => WorkoutSessionLog;
  stopSession: (session: WorkoutSessionLog) => WorkoutSessionLog;
  completeExercise: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan) => WorkoutSessionLog;
  incrementSet: (session: WorkoutSessionLog) => WorkoutSessionLog;
  resetToNextExercise: (session: WorkoutSessionLog) => WorkoutSessionLog;
  startRestTimer: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan) => WorkoutSessionLog;
  endRestTimer: (session: WorkoutSessionLog) => WorkoutSessionLog;
  toggleRestTimer: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan) => WorkoutSessionLog;
  getSessionProgress: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan) => number;
  getCurrentExercise: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan) => Exercise | null;
  canStartRestTimer: (session: WorkoutSessionLog) => boolean;
}

export const sessionEngine: SessionEngine = {
  createInitialSession: (workoutPlanId: string): WorkoutSessionLog => {
    return {
      id: crypto.randomUUID(),
      workoutPlanId,
      startTime: new Date(),
      state: 'idle',
      currentExerciseIndex: 0,
      currentSet: 1,
      completedExercises: new Set<string>(),
      restTimerRunning: false,
    };
  },

  startSession: (session: WorkoutSessionLog): WorkoutSessionLog => {
    if (session.state !== 'idle' && session.state !== 'paused') {
      return session;
    }
    return {
      ...session,
      startTime: new Date(),
      state: 'active',
    };
  },

  pauseSession: (session: WorkoutSessionLog): WorkoutSessionLog => {
    if (session.state !== 'active') {
      return session;
    }
    return {
      ...session,
      state: 'paused',
    };
  },

  resumeSession: (session: WorkoutSessionLog): WorkoutSessionLog => {
    if (session.state !== 'paused') {
      return session;
    }
    return {
      ...session,
      state: 'active',
    };
  },

  stopSession: (session: WorkoutSessionLog): WorkoutSessionLog => {
    return {
      ...session,
      state: 'stopped',
      endTime: new Date(),
    };
  },

  completeExercise: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan): WorkoutSessionLog => {
    if (session.state === 'completed' || session.state === 'stopped') {
      return session;
    }

    const exerciseId = workoutPlan.exercises[session.currentExerciseIndex]?.id;
    if (!exerciseId) {
      return {
        ...session,
        state: 'completed',
        endTime: new Date(),
      };
    }

    const updatedCompletedExercises = new Set(session.completedExercises);
    updatedCompletedExercises.add(exerciseId);

    const nextIndex = session.currentExerciseIndex + 1;
    if (nextIndex >= workoutPlan.exercises.length) {
      return {
        ...session,
        currentExerciseIndex: nextIndex,
        completedExercises: updatedCompletedExercises,
        state: 'completed',
        endTime: new Date(),
      };
    }

    return {
      ...session,
      currentExerciseIndex: nextIndex,
      currentSet: 1,
      completedExercises: updatedCompletedExercises,
      restTimerRunning: false,
      restTimerStartTime: undefined,
      remainingRestSeconds: undefined,
    };
  },

  incrementSet: (session: WorkoutSessionLog): WorkoutSessionLog => {
    if (session.state === 'completed' || session.state === 'stopped') {
      return session;
    }

    return {
      ...session,
      currentSet: session.currentSet + 1,
    };
  },

  resetToNextExercise: (session: WorkoutSessionLog): WorkoutSessionLog => {
    if (session.state === 'completed' || session.state === 'stopped') {
      return session;
    }

    return {
      ...session,
      currentSet: 1,
    };
  },

  startRestTimer: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan): WorkoutSessionLog => {
    if (session.state === 'completed' || session.state === 'stopped') {
      return session;
    }

    const currentExercise = workoutPlan.exercises[session.currentExerciseIndex];
    if (!currentExercise) {
      return session;
    }

    return {
      ...session,
      restTimerRunning: true,
      restTimerStartTime: Date.now(),
      remainingRestSeconds: currentExercise.restSeconds,
    };
  },

  endRestTimer: (session: WorkoutSessionLog): WorkoutSessionLog => {
    return {
      ...session,
      restTimerRunning: false,
      restTimerStartTime: undefined,
      remainingRestSeconds: undefined,
    };
  },

  toggleRestTimer: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan): WorkoutSessionLog => {
    if (session.restTimerRunning) {
      return sessionEngine.endRestTimer(session);
    }
    return sessionEngine.startRestTimer(session, workoutPlan);
  },

  getSessionProgress: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan): number => {
    if (workoutPlan.exercises.length === 0) {
      return 0;
    }
    const completedCount = session.completedExercises.size;
    return Math.min(completedCount / workoutPlan.exercises.length, 1);
  },

  getCurrentExercise: (session: WorkoutSessionLog, workoutPlan: WorkoutPlan): Exercise | null => {
    if (session.currentExerciseIndex < 0 || session.currentExerciseIndex >= workoutPlan.exercises.length) {
      return null;
    }
    return workoutPlan.exercises[session.currentExerciseIndex];
  },

  canStartRestTimer: (session: WorkoutSessionLog): boolean => {
    return session.state === 'active' && !session.restTimerRunning;
  },
};