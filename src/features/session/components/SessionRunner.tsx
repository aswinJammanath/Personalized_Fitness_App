import React, { useState, useEffect, useCallback } from 'react';
import type { WorkoutSessionLog, WorkoutPlan } from '../../../types';
import { sessionEngine } from '../engine/sessionEngine';
import { workoutSessionRepository } from '../../../services/storage/workoutSessionRepository';

export interface SessionRunnerProps {
  workoutPlan: WorkoutPlan;
  onResume?: () => void;
  onComplete?: (session: WorkoutSessionLog) => void;
  onStop?: (session: WorkoutSessionLog) => void;
}

export const SessionRunner: React.FC<SessionRunnerProps> = ({
  workoutPlan,
  onResume,
  onComplete,
  onStop,
}) => {
  const [session, setSession] = useState<WorkoutSessionLog | null>(null);
  const [restTimerEndTime, setRestTimerEndTime] = useState<number | null>(null);
  const [remainingRestMs, setRemainingRestMs] = useState<number>(0);

  // Initialize or load existing session
  useEffect(() => {
    const savedSession = workoutSessionRepository.getSession();

    if (savedSession && savedSession.workoutPlanId === workoutPlan.id) {
      // Resume existing session and restore any active rest timer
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
      // Create new session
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
        setSession(prev => (prev ? sessionEngine.endRestTimer(prev) : null));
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

  // Calculate rest time remaining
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
    const updatedSession = sessionEngine.startSession(session);
    setSession(updatedSession);
  };

  const handlePause = () => {
    if (!session) return;
    const updatedSession = sessionEngine.pauseSession(session);
    setSession(updatedSession);
  };

  const handleResume = () => {
    if (!session) return;
    const updatedSession = sessionEngine.resumeSession(session);
    setSession(updatedSession);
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
    const updatedSession = sessionEngine.incrementSet(session);
    setSession(updatedSession);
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

  const handleEndRestTimer = () => {
    if (!session) return;
    const updatedSession = sessionEngine.endRestTimer(session);
    setSession(updatedSession);
    setRestTimerEndTime(null);
    setRemainingRestMs(0);
  };

  const sessionState = session?.state ?? 'idle';

  if (!session) {
    return <div className="p-4">Loading session...</div>;
  }

  const progress = sessionEngine.getSessionProgress(session, workoutPlan) * 100;
  const displayedExerciseNumber =
    workoutPlan.exercises.length > 0
      ? Math.min(session.currentExerciseIndex + 1, workoutPlan.exercises.length)
      : 0;

  return (
    <div className="p-4 space-y-4">
      {/* Session Controls */}
      <div className="flex gap-2">
        {sessionState === 'idle' && (
          <button
            onClick={handleStart}
            className="bg-green-500 text-white px-4 py-2 rounded"
          >
            Start Session
          </button>
        )}
        {sessionState === 'active' && (
          <>
            <button
              onClick={handlePause}
              className="bg-yellow-500 text-white px-4 py-2 rounded"
            >
              Pause
            </button>
            <button
              onClick={handleStop}
              className="bg-red-500 text-white px-4 py-2 rounded"
            >
              Stop
            </button>
          </>
        )}
        {sessionState === 'paused' && (
          <>
            <button
              onClick={handleResume}
              className="bg-green-500 text-white px-4 py-2 rounded"
            >
              Resume
            </button>
            <button
              onClick={handleStop}
              className="bg-red-500 text-white px-4 py-2 rounded"
            >
              Stop
            </button>
          </>
        )}
        {(sessionState === 'completed' || sessionState === 'stopped') && (
          <button
            onClick={handleRestart}
            className="bg-blue-500 text-white px-4 py-2 rounded"
          >
            Restart
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded h-4">
        <div
          className="bg-blue-500 h-4 rounded transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-sm text-gray-600">
        Progress: {Math.round(progress)}% |{' '}
        Exercise {displayedExerciseNumber} of {workoutPlan.exercises.length}
      </div>

      {/* Current Exercise */}
      {currentExercise && (
        <div className="border rounded p-4">
          <h3 className="text-lg font-semibold">{currentExercise.name}</h3>
          <p className="text-sm text-gray-600">
            Sets: {session.currentSet}/{currentExercise.sets} | 
            Reps: {currentExercise.reps}
          </p>
          <p className="text-sm text-gray-500">{currentExercise.formTip}</p>
          
          {/* Set Controls */}
          <div className="mt-4 flex gap-2">
            {sessionState === 'active' && session.currentSet < currentExercise.sets && (
              <button 
                onClick={handleIncrementSet}
                className="bg-purple-500 text-white px-3 py-1 rounded text-sm"
              >
                + Set
              </button>
            )}
            {sessionState === 'active' && session.currentSet >= currentExercise.sets && (
              <button 
                onClick={handleCompleteExercise}
                className="bg-indigo-500 text-white px-3 py-1 rounded text-sm"
              >
                Complete Exercise
              </button>
            )}
          </div>

          {/* Rest Timer */}
          <div className="mt-4 p-3 bg-gray-50 rounded">
            <div className="flex justify-between items-center">
              <span className="font-medium">Rest Time</span>
              <span className="font-mono text-lg">
                {session.restTimerRunning ? getRestTimeDisplay() : `${currentExercise.restSeconds}s`}
              </span>
            </div>
            
            <div className="mt-2 flex gap-2">
              {sessionState === 'active' && !session.restTimerRunning && (
                <button 
                  onClick={handleStartRestTimer}
                  className="bg-teal-500 text-white px-3 py-1 rounded text-sm flex-1"
                >
                  Start Rest Timer
                </button>
              )}
              {sessionState === 'active' && session.restTimerRunning && (
                <button 
                  onClick={handleEndRestTimer}
                  className="bg-orange-500 text-white px-3 py-1 rounded text-sm flex-1"
                >
                  End Rest Timer
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* State Display */}
      <div className="text-xs text-gray-500">
        Status: {sessionState} | Started: {session.startTime.toLocaleTimeString()}
        {session.endTime && ` | Ended: ${session.endTime.toLocaleTimeString()}`}
      </div>
    </div>
  );
};