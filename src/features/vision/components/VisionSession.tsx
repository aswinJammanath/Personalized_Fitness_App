import React, { useState, useEffect, useCallback } from 'react';
import { CameraProvider, useCamera } from '../context/CameraContext';
import { usePoseLandmarkerOptimized } from '../hooks/usePoseLandmarkerOptimized';
import { analyzeFormFeedback } from '../utils/formAnalyzer';
import type { VisionExerciseProps, VisionFormAnalysis } from '../types';

// Inner component that uses the camera context
const VisionExerciseInner: React.FC<VisionExerciseProps & { onUpdate?: (analysis: VisionFormAnalysis) => void }> = ({
  exerciseName,
  targetReps,
  onFormIssue,
  onComplete,
  className,
  onUpdate,
}) => {
  const camera = useCamera();
  const [repCount, setRepCount] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [lastValidRepTime, setLastValidRepTime] = useState<number>(0);
  const prevAnalysisRef = React.useRef<{
    validReps: number;
    lastRepTime: number;
  }>({ validReps: 0, lastRepTime: 0 });

  // Initialize pose detection
  const { landmarks: _landmarks, isDetecting: _isDetecting, detectionError, poseAnalysis, feedback } = usePoseLandmarkerOptimized(
    camera,
    {},
    exerciseName
  );

  // Track rep count based on squat state machine
  useEffect(() => {
    if (!poseAnalysis) return;

    const currentReps = (poseAnalysis as any).validReps || repCount;
    
    if (currentReps > prevAnalysisRef.current.validReps) {
      setRepCount(currentReps);
      setLastValidRepTime(Date.now());
      prevAnalysisRef.current = {
        validReps: currentReps,
        lastRepTime: Date.now(),
      };
    }
  }, [poseAnalysis, repCount]);

  // Check for completion (target reps reached with no form issues)
  useEffect(() => {
    if (!poseAnalysis || !targetReps) return;

    // Check if we've completed reps without errors in the last 3 seconds
    const timeSinceLastRep = Date.now() - lastValidRepTime;
    const hasErrors = (poseAnalysis as any).issues?.some((i: any) => i.severity === 'error');

    if (repCount >= targetReps && timeSinceLastRep > 3000 && !hasErrors) {
      setSessionActive(false);
      onComplete?.(poseAnalysis);
    }
  }, [poseAnalysis, repCount, targetReps, lastValidRepTime, onComplete]);

  // Handle form issues
  useEffect(() => {
    if (!poseAnalysis) return;

    const { issue, suggestion, priority: _priority } = analyzeFormFeedback(poseAnalysis as any, exerciseName);

    if (issue && onFormIssue) {
      onFormIssue({
        ...issue,
        message: `${issue.message}: ${suggestion}`,
      });
    }

    onUpdate?.(poseAnalysis as any);
  }, [poseAnalysis, exerciseName, onFormIssue, onUpdate]);

  const handleStart = useCallback(async () => {
    if (!camera.hasPermission) {
      await camera.requestPermission();
    }
    if (!camera.isActive) {
      await camera.startCamera();
    }
    setSessionActive(true);
  }, [camera]);

  const handleStop = useCallback(() => {
    setSessionActive(false);
   if (repCount >= (targetReps || 1)) {
      const analysis: VisionFormAnalysis = {
        exerciseType: exerciseName,
        state: 'IDLE' as any,
        metrics: {
          depthScore: 1,
          kneeAngle: 90,
          hipAngle: 180,
          torsoAngle: 0,
        },
        issues: [],
        timestamp: Date.now(),
      };
      onComplete?.(analysis);
    }
  }, [repCount, targetReps, onComplete, exerciseName]);

  return (
    <div className={`vision-session ${className || ''}`}>
      {/* Video Feed */}
      <div className="video-container">
        <CameraProvider targetLatencyMs={camera.latencyMs}>
          <div className="video-wrapper">
            {/* Video element is rendered by CameraProvider */}
          </div>
        </CameraProvider>
      </div>

      {/* Overlay UI */}
      {sessionActive && (
        <div className="overlay">
          <div className="status-indicator">
            <span className="status-dot"></span>
            <span>{camera.isActive ? 'Tracking' : 'Starting...'}</span>
          </div>

          {poseAnalysis && (
            <div className="analysis-overlay">
              <div className="feedback-message">
                {feedback || 'Adjusting...'}
              </div>

              <div className="metrics">
                <div className="metric">
                  <span className="label">Reps</span>
                  <span className="value">{repCount}{targetReps ? `/${targetReps}` : ''}</span>
                </div>
                {exerciseName === 'squat' && (
                  <div className="metric">
                    <span className="label">Depth</span>
                    <span className="value">
                      {Math.round((poseAnalysis as any).metrics?.depthScore * 100)}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="controls">
        {sessionActive ? (
          <button onClick={handleStop} className="stop-button">
            Stop
          </button>
        ) : (
          <button onClick={handleStart} className="start-button">
            {camera.hasPermission ? 'Resume' : 'Start Exercise'}
          </button>
        )}
      </div>

      {/* Error State */}
      {detectionError && (
        <div className="error-message">
          Camera error: {detectionError}
        </div>
      )}

      {/* Permission State */}
      {!camera.hasPermission && (
        <div className="permission-prompt">
          <p>Camera access required for form coaching</p>
          <button onClick={() => camera.requestPermission()}>
            Grant Permission
          </button>
        </div>
      )}
    </div>
  );
};

// Main component that wraps with CameraProvider
export const VisionSession: React.FC<VisionExerciseProps> = ({
  exerciseName,
  targetReps,
  onFormIssue,
  onComplete,
  className,
}) => {
  return (
    <VisionExerciseInner
      exerciseName={exerciseName}
      targetReps={targetReps}
      onFormIssue={onFormIssue}
      onComplete={onComplete}
      className={className}
    />
  );
};

// Hook for using vision session
export const useVisionSession = () => {
  const camera = useCamera();
  const { landmarks, isDetecting, detectionError, poseAnalysis, feedback } = usePoseLandmarkerOptimized(camera);

  return {
    camera,
    landmarks,
    isDetecting,
    detectionError,
    poseAnalysis,
    feedback,
  };
};