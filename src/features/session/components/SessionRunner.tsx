import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { WorkoutSessionLog, WorkoutPlan, Exercise, SessionState } from '../../../types';
import { sessionEngine } from '../engine/sessionEngine';
import { workoutSessionRepository } from '../../../services/storage/workoutSessionRepository';
import { ExerciseGuideDialog } from '../../coach/ui/ExerciseGuideDialog';

export interface SessionRunnerProps {
  workoutPlan: WorkoutPlan;
  onResume?: () => void;
  onComplete?: (session: WorkoutSessionLog) => void;
  onStop?: (session: WorkoutSessionLog) => void;
  onActiveExerciseChange?: (info: {
    exercise: Exercise | null;
    currentSet: number;
    state: SessionState;
  }) => void;
  recordCameraSetSignal?: number;
}

export const SessionRunner: React.FC<SessionRunnerProps> = ({
  workoutPlan,
  onResume,
  onComplete,
  onStop,
  onActiveExerciseChange,
  recordCameraSetSignal = 0,
}) => {
  const [session, setSession] = useState<WorkoutSessionLog | null>(null);
  const [restTimerEndTime, setRestTimerEndTime] = useState<number | null>(null);
  const [remainingRestMs, setRemainingRestMs] = useState<number>(0);
  const [showExerciseGuide, setShowExerciseGuide] = useState(false);

  // Initialize or load existing session
  useEffect(() => {
    const savedSession = workoutSessionRepository.getSession();

    if (savedSession && savedSession.workoutPlanId === workoutPlan.id) {
      if (savedSession.restTimerRunning && savedSession.restTimerStartTime != null) {
        const savedExercise = sessionEngine.getCurrentExercise(savedSession, workoutPlan);
        const durationSeconds = savedSession.remainingRestSeconds ?? savedExercise?.restSeconds ?? 30;
        const endTime = savedSession.restTimerStartTime + durationSeconds * 1000;

        if (endTime > Date.now()) {
          setSession(savedSession);
          setRestTimerEndTime(endTime);
          setRemainingRestMs(endTime - Date.now());
        } else {
          setSession(sessionEngine.endRestTimer(savedSession));
          setRestTimerEndTime(null);
          setRemainingRestMs(0);
        }
      } else {
        setSession(savedSession);
        setRestTimerEndTime(null);
        setRemainingRestMs(0);
      }
    } else {
      const newSession = sessionEngine.createInitialSession(workoutPlan.id);
      setSession(newSession);
      setRestTimerEndTime(null);
      setRemainingRestMs(0);
    }
    // Re-initialize only when the selected workout plan ID changes
  }, [workoutPlan.id]);

  // Save session on state changes
  useEffect(() => {
    if (session) {
      workoutSessionRepository.saveSession(session);
    }
  }, [session]);

  // Rest timer interval
  useEffect(() => {
    if (!session?.restTimerRunning || !restTimerEndTime) {
      setRemainingRestMs(0);
      return;
    }

    const updateRemaining = (): boolean => {
      const remaining = restTimerEndTime - Date.now();
      if (remaining <= 0) {
        setSession((prev) => (prev ? sessionEngine.endRestTimer(prev) : null));
        setRestTimerEndTime(null);
        setRemainingRestMs(0);
        return true;
      }
      setRemainingRestMs(remaining);
      return false;
    };

    if (updateRemaining()) {
      return;
    }

    const interval = setInterval(() => {
      if (updateRemaining()) {
        clearInterval(interval);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [session?.restTimerRunning, restTimerEndTime]);

  const currentExercise = session
    ? sessionEngine.getCurrentExercise(session, workoutPlan)
    : null;

  const lastHandledCameraSignalRef = useRef<number>(recordCameraSetSignal);

  useEffect(() => {
    if (!session) return;
    onActiveExerciseChange?.({
      exercise: currentExercise,
      currentSet: session.currentSet,
      state: session.state,
    });
  }, [
    session?.currentExerciseIndex,
    session?.currentSet,
    session?.state,
    currentExercise,
    onActiveExerciseChange,
    session,
  ]);

  // Automatically record a completed set when CameraCoach signals target reps reached
  useEffect(() => {
    if (recordCameraSetSignal === lastHandledCameraSignalRef.current) return;
    lastHandledCameraSignalRef.current = recordCameraSetSignal;
    if (!session || session.state !== 'active' || !currentExercise) return;

    if (session.currentSet < currentExercise.sets) {
      const incremented = sessionEngine.incrementSet(session);
      const withRest = sessionEngine.startRestTimer(incremented, workoutPlan);
      setSession(withRest);
      const durationMs = (currentExercise.restSeconds || 30) * 1000;
      setRestTimerEndTime(Date.now() + durationMs);
      setRemainingRestMs(durationMs);
    } else {
      const completed = sessionEngine.completeExercise(session, workoutPlan);
      setSession(completed);
      setRestTimerEndTime(null);
      setRemainingRestMs(0);
      if (completed.state === 'completed') {
        onComplete?.(completed);
      }
    }
  }, [recordCameraSetSignal, session, currentExercise, workoutPlan, onComplete]);

  const getRestTimeDisplay = useCallback(() => {
    if (!session?.restTimerRunning || !restTimerEndTime) return '0:00';
    const remaining = Math.max(0, remainingRestMs);
    const totalSeconds = Math.ceil(remaining / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [session?.restTimerRunning, restTimerEndTime, remainingRestMs]);

  const handleStart = () => {
    if (!session) return;
    setSession(sessionEngine.startSession(session));
  };

  const handlePause = () => {
    if (!session) return;
    setSession(sessionEngine.pauseSession(session));
  };

  const handleResume = () => {
    if (!session) return;
    setSession(sessionEngine.resumeSession(session));
    onResume?.();
  };

  const handleStop = () => {
    if (!session) return;
    const stoppedSession = sessionEngine.stopSession(
      session.restTimerRunning ? sessionEngine.endRestTimer(session) : session
    );
    setSession(stoppedSession);
    setRestTimerEndTime(null);
    setRemainingRestMs(0);
    onStop?.(stoppedSession);
  };

  const handleRestart = () => {
    workoutSessionRepository.clearSession();
    setSession(sessionEngine.createInitialSession(workoutPlan.id));
    setRestTimerEndTime(null);
    setRemainingRestMs(0);
  };

  const handleCompleteExercise = () => {
    if (!session) return;
    const updatedSession = sessionEngine.completeExercise(session, workoutPlan);
    setSession(updatedSession);
    setRestTimerEndTime(null);
    setRemainingRestMs(0);

    if (updatedSession.state === 'completed') {
      onComplete?.(updatedSession);
    }
  };

  const handleIncrementSet = () => {
    if (!session) return;
    setSession(sessionEngine.incrementSet(session));
  };

  const handleStartRestTimer = () => {
    if (!session) return;

    const updatedSession = sessionEngine.startRestTimer(session, workoutPlan);
    setSession(updatedSession);

    const activeExercise = sessionEngine.getCurrentExercise(session, workoutPlan);
    if (activeExercise && updatedSession.restTimerRunning) {
      const durationMs = (activeExercise.restSeconds || 30) * 1000;
      setRestTimerEndTime(Date.now() + durationMs);
      setRemainingRestMs(durationMs);
    }
  };

  const handleAdjustRestTimer = (deltaSeconds: number) => {
    if (!session?.restTimerRunning || !restTimerEndTime) return;
    const nextEnd = restTimerEndTime + deltaSeconds * 1000;
    const nextRemaining = nextEnd - Date.now();
    if (nextRemaining <= 0) {
      handleEndRestTimer();
      return;
    }
    setRestTimerEndTime(nextEnd);
    setRemainingRestMs(nextRemaining);
  };

  const handleEndRestTimer = () => {
    if (!session) return;
    setSession(sessionEngine.endRestTimer(session));
    setRestTimerEndTime(null);
    setRemainingRestMs(0);
  };

  const sessionState = session?.state ?? 'idle';

  if (!session) {
    return <div className="p-5">Loading session...</div>;
  }

  const progress = sessionEngine.getSessionProgress(session, workoutPlan) * 100;
  const displayedExerciseNumber =
    workoutPlan.exercises.length > 0
      ? Math.min(session.currentExerciseIndex + 1, workoutPlan.exercises.length)
      : 0;

  return (
    <div className="p-5 space-y-5">
      {/* Session Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {sessionState === 'idle' && (
            <button
              type="button"
              onClick={handleStart}
              className="btn-accent px-5 py-2.5 text-sm"
            >
              Start Session
            </button>
          )}
          {sessionState === 'active' && (
            <>
              <button
                type="button"
                onClick={handlePause}
                className="btn-ghost px-4 py-2 text-sm"
              >
                Pause
              </button>
              <button
                type="button"
                onClick={handleStop}
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.16)',
                  color: 'var(--danger)',
                  border: '1px solid var(--danger)',
                }}
              >
                Stop
              </button>
            </>
          )}
          {sessionState === 'paused' && (
            <>
              <button
                type="button"
                onClick={handleResume}
                className="btn-accent px-5 py-2 text-sm"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={handleStop}
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.16)',
                  color: 'var(--danger)',
                  border: '1px solid var(--danger)',
                }}
              >
                Stop
              </button>
            </>
          )}
          {(sessionState === 'completed' || sessionState === 'stopped') && (
            <button
              type="button"
              onClick={handleRestart}
              className="btn-accent px-5 py-2 text-sm"
            >
              Restart
            </button>
          )}
        </div>

        <span
          className="text-xs font-medium px-3 py-1 rounded-full capitalize"
          style={{
            backgroundColor: 'var(--surface-2)',
            color: sessionState === 'active' ? 'var(--accent)' : 'var(--fg-2)',
            border: '1px solid var(--hair)',
          }}
        >
          {sessionState}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div
          className="w-full rounded-full h-2.5 overflow-hidden"
          style={{ backgroundColor: 'var(--surface-2)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progress}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>
        <div className="text-xs tabular-nums" style={{ color: 'var(--fg-2)' }}>
          Progress: {Math.round(progress)}% | Exercise {displayedExerciseNumber} of{' '}
          {workoutPlan.exercises.length}
        </div>
      </div>

      {/* Current Exercise */}
      {currentExercise && (
        <div className="surface-elevated p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold">{currentExercise.name}</h3>
                <button
                  type="button"
                  onClick={() => setShowExerciseGuide((prev) => !prev)}
                  className="btn-ghost px-2.5 py-0.5 text-xs"
                  aria-label={`View form guide for ${currentExercise.name}`}
                >
                  ⓘ Guide
                </button>
              </div>
              <p className="text-sm tabular-nums mt-0.5" style={{ color: 'var(--fg-2)' }}>
                Sets: {session.currentSet}/{currentExercise.sets} | Reps:{' '}
                {currentExercise.reps}
              </p>
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: currentExercise.sets }, (_, i) => {
                const setNumber = i + 1;
                const done = setNumber < session.currentSet;
                const current = setNumber === session.currentSet;
                return (
                  <span
                    key={setNumber}
                    className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center tabular-nums"
                    style={{
                      backgroundColor:
                        done || current ? 'var(--accent-soft)' : 'var(--surface)',
                      color: done || current ? 'var(--accent)' : 'var(--fg-3)',
                      border: `1px solid ${current ? 'var(--accent)' : 'var(--hair)'}`,
                    }}
                  >
                    {done ? '✓' : setNumber}
                  </span>
                );
              })}
            </div>
          </div>

          <p className="text-sm" style={{ color: 'var(--fg-3)' }}>
            {currentExercise.formTip}
          </p>

          {showExerciseGuide && (
            <ExerciseGuideDialog
              exercise={currentExercise}
              onClose={() => setShowExerciseGuide(false)}
            />
          )}

          {/* Set Controls */}
          <div className="flex flex-wrap gap-2">
            {sessionState === 'active' && session.currentSet < currentExercise.sets && (
              <button
                type="button"
                onClick={handleIncrementSet}
                className="btn-accent px-5 py-2.5 text-sm"
              >
                + Set
              </button>
            )}
            {sessionState === 'active' && session.currentSet >= currentExercise.sets && (
              <button
                type="button"
                onClick={handleCompleteExercise}
                className="btn-accent px-5 py-2.5 text-sm"
              >
                Complete Exercise
              </button>
            )}
          </div>

          {/* Rest Timer */}
          <div
            className="p-4 rounded-xl space-y-3"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--hair)',
            }}
          >
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium" style={{ color: 'var(--fg-2)' }}>
                Rest Time
              </span>
              <span
                className="font-mono text-2xl font-bold tabular-nums"
                style={{
                  color: session.restTimerRunning ? 'var(--accent)' : 'var(--fg)',
                }}
              >
                {session.restTimerRunning
                  ? getRestTimeDisplay()
                  : `${currentExercise.restSeconds}s`}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {sessionState === 'active' && !session.restTimerRunning && (
                <button
                  type="button"
                  onClick={handleStartRestTimer}
                  className="btn-ghost px-4 py-2 text-xs flex-1"
                >
                  Start Rest Timer
                </button>
              )}
              {sessionState === 'active' && session.restTimerRunning && (
                <>
                  <button
                    type="button"
                    onClick={() => handleAdjustRestTimer(-15)}
                    className="btn-ghost px-3 py-2 text-xs tabular-nums"
                  >
                    -15s
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustRestTimer(15)}
                    className="btn-ghost px-3 py-2 text-xs tabular-nums"
                  >
                    +15s
                  </button>
                  <button
                    type="button"
                    onClick={handleEndRestTimer}
                    className="btn-accent px-4 py-2 text-xs flex-1"
                  >
                    End Rest Timer
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* State Display */}
      <div className="text-xs tabular-nums" style={{ color: 'var(--fg-3)' }}>
        Status: {sessionState} | Started: {session.startTime.toLocaleTimeString()}
        {session.endTime && ` | Ended: ${session.endTime.toLocaleTimeString()}`}
      </div>
    </div>
  );
};
