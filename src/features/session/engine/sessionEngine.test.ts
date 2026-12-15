import { describe, it, expect, vi } from 'vitest';
import { sessionEngine } from './sessionEngine';
import { WorkoutSessionLog, WorkoutPlan, SessionState } from '../../../types';

// Helper to create a mock workout plan
const createMockWorkoutPlan = (exerciseCount: number = 3): WorkoutPlan => {
  return {
    id: 'test-plan-1',
    name: 'balanced',
    exercises: Array.from({ length: exerciseCount }, (_, i) => ({
      id: `exercise-${i}`,
      name: `Exercise ${i}`,
      muscleGroups: ['full_body'],
      equipment: ['bodyweight'],
      sets: 3,
      reps: 10,
      restSeconds: 60,
      formTip: 'Keep form strict',
      difficulty: 3,
    })),
    totalDuration: 30,
    estimatedCalories: 200,
    effortLevel: 3,
    description: 'Test workout plan',
  };
};

// Helper to create a mock session
const createMockSession = (overrides: Partial<WorkoutSessionLog> = {}): WorkoutSessionLog => {
  return {
    id: 'test-session-1',
    workoutPlanId: 'test-plan-1',
    startTime: new Date(),
    state: 'idle',
    currentExerciseIndex: 0,
    currentSet: 1,
    completedExercises: new Set<string>(),
    restTimerRunning: false,
    ...overrides,
  };
};

describe('sessionEngine', () => {
  describe('createInitialSession', () => {
    it('should create a session with idle state', () => {
      const session = sessionEngine.createInitialSession('test-plan-1');
      
      expect(session.state).toBe('idle');
      expect(session.workoutPlanId).toBe('test-plan-1');
      expect(session.currentExerciseIndex).toBe(0);
      expect(session.currentSet).toBe(1);
      expect(session.completedExercises.size).toBe(0);
      expect(session.restTimerRunning).toBe(false);
      expect(session.id).toBeDefined();
      expect(session.startTime).toBeInstanceOf(Date);
    });

    it('should generate unique session IDs', () => {
      const session1 = sessionEngine.createInitialSession('plan-1');
      const session2 = sessionEngine.createInitialSession('plan-2');
      
      expect(session1.id).not.toBe(session2.id);
    });
  });

  describe('startSession', () => {
    it('should start session from idle state', () => {
      const session = createMockSession({ state: 'idle' });
      const started = sessionEngine.startSession(session);
      
      expect(started.state).toBe('active');
      expect(started.startTime).toBeInstanceOf(Date);
    });

    it('should start session from paused state', () => {
      const pausedSession = createMockSession({ state: 'paused', startTime: new Date('2024-01-01T10:00:00Z') });
      const started = sessionEngine.startSession(pausedSession);
      
      expect(started.state).toBe('active');
      expect(started.startTime).toBeInstanceOf(Date);
    });

    it('should not start session from active state', () => {
      const activeSession = createMockSession({ state: 'active' });
      const result = sessionEngine.startSession(activeSession);
      
      expect(result).toBe(activeSession);
    });

    it('should not start session from completed state', () => {
      const completedSession = createMockSession({ state: 'completed' });
      const result = sessionEngine.startSession(completedSession);
      
      expect(result).toBe(completedSession);
    });

    it('should not start session from stopped state', () => {
      const stoppedSession = createMockSession({ state: 'stopped' });
      const result = sessionEngine.startSession(stoppedSession);
      
      expect(result).toBe(stoppedSession);
    });
  });

  describe('pauseSession', () => {
    it('should pause session from active state', () => {
      const session = createMockSession({ state: 'active' });
      const paused = sessionEngine.pauseSession(session);
      
      expect(paused.state).toBe('paused');
    });

    it('should not pause session from idle state', () => {
      const idleSession = createMockSession({ state: 'idle' });
      const result = sessionEngine.pauseSession(idleSession);
      
      expect(result).toBe(idleSession);
    });

    it('should not pause session from paused state', () => {
      const pausedSession = createMockSession({ state: 'paused' });
      const result = sessionEngine.pauseSession(pausedSession);
      
      expect(result).toBe(pausedSession);
    });

    it('should not pause session from completed state', () => {
      const completedSession = createMockSession({ state: 'completed' });
      const result = sessionEngine.pauseSession(completedSession);
      
      expect(result).toBe(completedSession);
    });

    it('should not pause session from stopped state', () => {
      const stoppedSession = createMockSession({ state: 'stopped' });
      const result = sessionEngine.pauseSession(stoppedSession);
      
      expect(result).toBe(stoppedSession);
    });
  });

  describe('resumeSession', () => {
    it('should resume session from paused state', () => {
      const pausedSession = createMockSession({ state: 'paused' });
      const resumed = sessionEngine.resumeSession(pausedSession);
      
      expect(resumed.state).toBe('active');
    });

    it('should not resume session from idle state', () => {
      const idleSession = createMockSession({ state: 'idle' });
      const result = sessionEngine.resumeSession(idleSession);
      
      expect(result).toBe(idleSession);
    });

    it('should not resume session from active state', () => {
      const activeSession = createMockSession({ state: 'active' });
      const result = sessionEngine.resumeSession(activeSession);
      
      expect(result).toBe(activeSession);
    });

    it('should not resume session from completed state', () => {
      const completedSession = createMockSession({ state: 'completed' });
      const result = sessionEngine.resumeSession(completedSession);
      
      expect(result).toBe(completedSession);
    });

    it('should not resume session from stopped state', () => {
      const stoppedSession = createMockSession({ state: 'stopped' });
      const result = sessionEngine.resumeSession(stoppedSession);
      
      expect(result).toBe(stoppedSession);
    });
  });

  describe('stopSession', () => {
    it('should stop session from idle state', () => {
      const session = createMockSession({ state: 'idle' });
      const stopped = sessionEngine.stopSession(session);
      
      expect(stopped.state).toBe('stopped');
      expect(stopped.endTime).toBeInstanceOf(Date);
    });

    it('should stop session from active state', () => {
      const session = createMockSession({ state: 'active' });
      const stopped = sessionEngine.stopSession(session);
      
      expect(stopped.state).toBe('stopped');
      expect(stopped.endTime).toBeInstanceOf(Date);
    });

    it('should stop session from paused state', () => {
      const session = createMockSession({ state: 'paused' });
      const stopped = sessionEngine.stopSession(session);
      
      expect(stopped.state).toBe('stopped');
      expect(stopped.endTime).toBeInstanceOf(Date);
    });

    it('should stop session from completed state', () => {
      const session = createMockSession({ state: 'completed' });
      const stopped = sessionEngine.stopSession(session);
      
      expect(stopped.state).toBe('stopped');
    });

    it('should overwrite previous endTime when stopping completed session', () => {
      const oldTime = new Date('2024-01-01T10:00:00Z');
      const session = createMockSession({ state: 'completed', endTime: oldTime });
      const stopped = sessionEngine.stopSession(session);
      
      expect(stopped.endTime).toBeInstanceOf(Date);
      expect(stopped.endTime!.getTime()).toBeGreaterThan(oldTime.getTime());
    });
  });

  describe('state transition graph', () => {
    it('should allow full session lifecycle: idle -> active -> paused -> active -> stopped', () => {
      let session = sessionEngine.createInitialSession('test-plan');
      
      expect(session.state).toBe('idle');
      
      session = sessionEngine.startSession(session);
      expect(session.state).toBe('active');
      
      session = sessionEngine.pauseSession(session);
      expect(session.state).toBe('paused');
      
      session = sessionEngine.resumeSession(session);
      expect(session.state).toBe('active');
      
      session = sessionEngine.stopSession(session);
      expect(session.state).toBe('stopped');
    });

    it('should prevent starting from completed or stopped states', () => {
      const completedSession = createMockSession({ state: 'completed' });
      const stoppedSession = createMockSession({ state: 'stopped' });
      
      expect(sessionEngine.startSession(completedSession)).toBe(completedSession);
      expect(sessionEngine.startSession(stoppedSession)).toBe(stoppedSession);
    });

    it('should prevent resuming from non-paused states', () => {
      const states: SessionState[] = ['idle', 'active', 'completed', 'stopped'];
      
      states.forEach(state => {
        const session = createMockSession({ state });
        const result = sessionEngine.resumeSession(session);
        expect(result).toBe(session);
      });
    });

    it('should prevent pausing from non-active states', () => {
      const states: SessionState[] = ['idle', 'paused', 'completed', 'stopped'];
      
      states.forEach(state => {
        const session = createMockSession({ state });
        const result = sessionEngine.pauseSession(session);
        expect(result).toBe(session);
      });
    });
  });

  describe('completeExercise', () => {
    const workoutPlan = createMockWorkoutPlan(3);
    
    it('should complete current exercise and move to next', () => {
      const session = createMockSession({ 
        state: 'active',
        currentExerciseIndex: 0,
        completedExercises: new Set()
      });
      
      const result = sessionEngine.completeExercise(session, workoutPlan);
      
      expect(result.completedExercises.has('exercise-0')).toBe(true);
      expect(result.currentExerciseIndex).toBe(1);
      expect(result.currentSet).toBe(1);
      expect(result.restTimerRunning).toBe(false);
    });

    it('should mark session completed when all exercises done', () => {
      const session = createMockSession({
        state: 'active',
        currentExerciseIndex: 2,
        completedExercises: new Set(['exercise-0', 'exercise-1'])
      });
      
      const result = sessionEngine.completeExercise(session, workoutPlan);
      
      expect(result.state).toBe('completed');
      expect(result.endTime).toBeInstanceOf(Date);
    });

    it('should not complete exercise in completed state', () => {
      const completedSession = createMockSession({ state: 'completed' });
      const result = sessionEngine.completeExercise(completedSession, workoutPlan);
      
      expect(result).toBe(completedSession);
    });

    it('should not complete exercise in stopped state', () => {
      const stoppedSession = createMockSession({ state: 'stopped' });
      const result = sessionEngine.completeExercise(stoppedSession, workoutPlan);
      
      expect(result).toBe(stoppedSession);
    });

    it('should handle out of bounds exercise index', () => {
      const session = createMockSession({
        state: 'active',
        currentExerciseIndex: 10
      });
      
      const result = sessionEngine.completeExercise(session, workoutPlan);
      
      expect(result.state).toBe('completed');
    });
  });

  describe('incrementSet and resetToNextExercise', () => {
    it('should increment current set', () => {
      const session = createMockSession({ currentSet: 1, state: 'active' });
      const result = sessionEngine.incrementSet(session);
      
      expect(result.currentSet).toBe(2);
    });

    it('should reset current set to 1', () => {
      const session = createMockSession({ currentSet: 3, state: 'active' });
      const result = sessionEngine.resetToNextExercise(session);
      
      expect(result.currentSet).toBe(1);
    });

    it('should not modify session in completed state', () => {
      const completedSession = createMockSession({ state: 'completed', currentSet: 3 });
      
      expect(sessionEngine.incrementSet(completedSession)).toBe(completedSession);
      expect(sessionEngine.resetToNextExercise(completedSession)).toBe(completedSession);
    });

    it('should not modify session in stopped state', () => {
      const stoppedSession = createMockSession({ state: 'stopped', currentSet: 2 });
      
      expect(sessionEngine.incrementSet(stoppedSession)).toBe(stoppedSession);
      expect(sessionEngine.resetToNextExercise(stoppedSession)).toBe(stoppedSession);
    });
  });

  describe('rest timer management', () => {
    const workoutPlan = createMockWorkoutPlan(2);
    
    it('should start rest timer', () => {
      const session = createMockSession({ 
        state: 'active',
        restTimerRunning: false
      });
      
      const result = sessionEngine.startRestTimer(session, workoutPlan);
      
      expect(result.restTimerRunning).toBe(true);
      expect(result.restTimerStartTime).toBeDefined();
      expect(result.remainingRestSeconds).toBe(60);
    });

    it('should end rest timer', () => {
      const session = createMockSession({
        state: 'active',
        restTimerRunning: true,
        restTimerStartTime: Date.now(),
        remainingRestSeconds: 60
      });
      
      const result = sessionEngine.endRestTimer(session);
      
      expect(result.restTimerRunning).toBe(false);
      expect(result.restTimerStartTime).toBeUndefined();
      expect(result.remainingRestSeconds).toBeUndefined();
    });

    it('should toggle rest timer - start from off', () => {
      const session = createMockSession({ state: 'active', restTimerRunning: false });
      const result = sessionEngine.toggleRestTimer(session, workoutPlan);
      
      expect(result.restTimerRunning).toBe(true);
    });

    it('should toggle rest timer - end when running', () => {
      const session = createMockSession({ 
        state: 'active', 
        restTimerRunning: true,
        restTimerStartTime: Date.now(),
        remainingRestSeconds: 60
      });
      const result = sessionEngine.toggleRestTimer(session, workoutPlan);
      
      expect(result.restTimerRunning).toBe(false);
    });

    it('should not start rest timer in completed state', () => {
      const session = createMockSession({ state: 'completed', restTimerRunning: false });
      const result = sessionEngine.startRestTimer(session, workoutPlan);
      
      expect(result).toBe(session);
    });

    it('should not start rest timer in stopped state', () => {
      const session = createMockSession({ state: 'stopped', restTimerRunning: false });
      const result = sessionEngine.startRestTimer(session, workoutPlan);
      
      expect(result).toBe(session);
    });

    it('should not start rest timer when no current exercise', () => {
      const session = createMockSession({
        state: 'active',
        currentExerciseIndex: 100
      });
      
      const result = sessionEngine.startRestTimer(session, workoutPlan);
      
      expect(result).toBe(session);
    });

    it('should allow rest timer in active state only', () => {
      const states: SessionState[] = ['idle', 'paused', 'completed', 'stopped'];
      
      const session = createMockSession({ restTimerRunning: false });
      states.forEach(state => {
        const testSession = { ...session, state };
        expect(sessionEngine.canStartRestTimer(testSession)).toBe(false);
      });
    });

    it('should not allow rest timer when already running', () => {
      const session = createMockSession({
        state: 'active',
        restTimerRunning: true
      });
      
      expect(sessionEngine.canStartRestTimer(session)).toBe(false);
    });

    it('should allow rest timer when active and not running', () => {
      const session = createMockSession({
        state: 'active',
        restTimerRunning: false
      });
      
      expect(sessionEngine.canStartRestTimer(session)).toBe(true);
    });
  });

  describe('getSessionProgress', () => {
    it('should return 0 for empty workout plan', () => {
      const emptyPlan: WorkoutPlan = { ...createMockWorkoutPlan(0), exercises: [] };
      const session = createMockSession();
      
      const progress = sessionEngine.getSessionProgress(session, emptyPlan);
      
      expect(progress).toBe(0);
    });

    it('should calculate progress correctly', () => {
      const workoutPlan = createMockWorkoutPlan(4);
      const session = createMockSession({
        completedExercises: new Set(['exercise-0', 'exercise-1'])
      });
      
      const progress = sessionEngine.getSessionProgress(session, workoutPlan);
      
      expect(progress).toBe(0.5);
    });

    it('should cap progress at 1', () => {
      const workoutPlan = createMockWorkoutPlan(2);
      const session = createMockSession({
        completedExercises: new Set(['exercise-0', 'exercise-1', 'exercise-extra'])
      });
      
      const progress = sessionEngine.getSessionProgress(session, workoutPlan);
      
      expect(progress).toBe(1);
    });

    it('should return 0 with no completed exercises', () => {
      const workoutPlan = createMockWorkoutPlan(3);
      const session = createMockSession({ completedExercises: new Set() });
      
      const progress = sessionEngine.getSessionProgress(session, workoutPlan);
      
      expect(progress).toBe(0);
    });
  });

  describe('getCurrentExercise', () => {
    it('should return current exercise', () => {
      const workoutPlan = createMockWorkoutPlan(3);
      const session = createMockSession({ currentExerciseIndex: 1 });
      
      const exercise = sessionEngine.getCurrentExercise(session, workoutPlan);
      
      expect(exercise).toBeTruthy();
      expect(exercise?.id).toBe('exercise-1');
    });

    it('should return null for negative index', () => {
      const workoutPlan = createMockWorkoutPlan(3);
      const session = createMockSession({ currentExerciseIndex: -1 });
      
      const exercise = sessionEngine.getCurrentExercise(session, workoutPlan);
      
      expect(exercise).toBeNull();
    });

    it('should return null for out of bounds index', () => {
      const workoutPlan = createMockWorkoutPlan(3);
      const session = createMockSession({ currentExerciseIndex: 10 });
      
      const exercise = sessionEngine.getCurrentExercise(session, workoutPlan);
      
      expect(exercise).toBeNull();
    });
  });
});