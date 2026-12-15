import React, { useState, useEffect, useCallback } from 'react';
import { SessionState, WorkoutSessionLog, WorkoutPlan, Exercise } from '../../../../types';
import { sessionEngine } from '../engine/sessionEngine';
import { workoutPlanRepository } from '../../../../services/storage/workoutPlanRepository';
import { workoutSessionRepository } from '../../../../services/storage/workoutSessionRepository';

interface SessionRunnerProps {
  workoutPlanId: string;
  onResume?: () => void;
  onComplete?: (session: WorkoutSessionLog) => void;
  onStop?: (session: WorkoutSessionLog) => void;
}

export const SessionRunner: React.FC<SessionRunnerProps> = ({
  workoutPlanId,
  onResume,
  onComplete,
  onStop,
}) => {
  const [session, setSession] = useState<WorkoutSessionLog | null>(null);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [restTimerEndTime, setRestTimerEndTime] = useState<number | null>(null);

  // Load workout plan
  useEffect(() => {
    const plan = workoutPlanRepository.getPlanById(workoutPlanId);
    setWorkoutPlan(plan);
  }, [workoutPlanId]);

  // Initialize or load existing session
  useEffect(() => {
    const savedSession = workoutSessionRepository.getSession();
    
    if (savedSession && savedSession.workoutPlanId === workoutPlanId) {
      // Resume existing session
      setSession(savedSession);
    } else {
      // Create new session
      const newSession = sessionEngine.createInitialSession(workoutPlanId);
      setSession(newSession);
    }
  }, [workoutPlanId]);

  // Save session on state changes
  useEffect(() => {
    if (session) {
      workoutSessionRepository.saveSession(session);
    }
  }, [session]);

  // Rest timer interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (session?.restTimerRunning && restTimerEndTime) {
      interval = setInterval(() => {
        const now = Date.now();
        const remaining = restTimerEndTime - now;
        
        if (remaining <= 0) {
          // Rest timer completed
          setSession(prev => prev ? sessionEngine.endRestTimer(prev) : null);
          setRestTimerEndTime(null);
          if (interval) clearInterval(interval);
        } else {
          setCurrentTime(remaining);
        }
      }, 100);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [session?.restTimerRunning, restTimerEndTime]);

  const currentExercise = workoutPlan ? session ? sessionEngine.getCurrentExercise(session, workoutPlan) : null : null;

  // Calculate rest time remaining
  const getRestTimeDisplay = useCallback(() => {
    if (!session?.restTimerRunning || !restTimerEndTime) return '0:00';
    const remaining = Math.max(0, restTimerEndTime - Date.now());
    const minutes = Math.floor(remaining / 1000 / 60);
    const seconds = Math.floor((remaining / 1000) % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [session, restTimerEndTime]);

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
    const updatedSession = sessionEngine.stopSession(session);
    setSession(updatedSession);
    onStop?.(updatedSession);
  };

  const handleCompleteExercise = () => {
    if (!session || !workoutPlan) return;
    const updatedSession = sessionEngine.completeExercise(session, workoutPlan);
    setSession(updatedSession);
    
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
    if (!session || !workoutPlan) return;
    
    const updatedSession = sessionEngine.startRestTimer(session, workoutPlan);
    setSession(updatedSession);
    
    const currentExercise = sessionEngine.getCurrentExercise(session, workoutPlan);
    if (currentExercise) {
      const durationMs = (currentExercise.restSeconds || 30) * 1000;
      setRestTimerEndTime(Date.now() + durationMs);
    }
  };

  const handleEndRestTimer = () => {
    if (!session) return;
    const updatedSession = sessionEngine.endRestTimer(session);
    setSession(updatedSession);
    setRestTimerEndTime(null);
  };

  const sessionState = session?.state ?? 'idle';
  const canStart = sessionState === 'idle' || sessionState === 'paused';
  const canPause = sessionState === 'active';
  const canResume = sessionState === 'paused';
  const canStop = sessionState === 'active' || sessionState === 'paused';
  const canComplete = sessionState === 'active';

  if (!session || !workoutPlan) {
    return <div className="p-4">Loading session...</div>;
  }

  const progress = workoutPlan.exercises.length > 0 
    ? (session.completedExercises.size / workoutPlan.exercises.length) * 100 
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
        {sessionState === 'completed' && (
          <button 
            onClick={() => {
              workoutSessionRepository.clearSession();
              window.location.reload();
            }}
            className="bg-blue-500 text-white px-4 py-2 rounded"
          >
            Restart
          </button>
        )}
        {sessionState === 'stopped' && (
          <button 
            onClick={() => {
              workoutSessionRepository.clearSession();
              window.location.reload();
            }}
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
        Progress: {Math.round(progress)}% | 
        Exercise {session.currentExerciseIndex + 1} of {workoutPlan.exercises.length}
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