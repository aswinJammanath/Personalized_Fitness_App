import React, { useState, useEffect, useRef } from 'react';
import { usePoseLandmarker } from './hooks/usePoseLandmarker';
import { SquatState } from '../biomechanics/analyzers/squatAnalyzer';
import styles from './CameraCoach.module.css';

export interface CameraCoachProps {
  exerciseName?: string;
  onSquatComplete?: (validReps: number) => void;
  onClose?: () => void;
}

const SQUAT_STATE_LABELS: Record<SquatState, string> = {
  IDLE: 'Ready',
  DESCENDING: 'Squat down',
  BOTTOM: 'At bottom - push up',
  ASCENDING: 'Standing up',
};

export const CameraCoach: React.FC<CameraCoachProps> = ({
  exerciseName = 'Squats',
  onSquatComplete,
  onClose,
}) => {
  const { isProcessing, error, squatAnalysis, cameraStatus, analyzeFrame, requestCameraAccess, resetAnalysis, close } = usePoseLandmarker();
  // Note: landmarks are not used directly in this component (used internally by hook)
  const videoRef = useRef<HTMLVideoElement>(null);
  const _animationFrameRef = useRef<number>(0);

  const [cameraReady, setCameraReady] = useState(false);

  // Handle camera access and video setup
  useEffect(() => {
    const setupCamera = async () => {
      const granted = await requestCameraAccess();
      if (granted && videoRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          setCameraReady(true);
          startAnalysisLoop();
        } catch (err) {
          console.error('Failed to start video:', err);
        }
      }
    };

    setupCamera();

    return () => {
      if (_animationFrameRef.current) {
        cancelAnimationFrame(_animationFrameRef.current);
      }
      close();
    };
  }, [requestCameraAccess, close]);

  // Analysis loop
  const startAnalysisLoop = () => {
    if (!videoRef.current || !cameraReady) return;

    const analyze = async () => {
      if (videoRef.current) {
        const timestamp = videoRef.current.currentTime * 1000 || Date.now();
        await analyzeFrame(videoRef.current, timestamp);
      }
      _animationFrameRef.current = requestAnimationFrame(analyze);
    };

    analyze();
  };

  // Check for squat completion
  useEffect(() => {
    if (squatAnalysis.state === 'IDLE' && squatAnalysis.validReps > 0 && onSquatComplete) {
      onSquatComplete(squatAnalysis.validReps);
    }
  }, [squatAnalysis.state, squatAnalysis.validReps, onSquatComplete]);

  /**
   * Render landmark connections - to be implemented for canvas overlay
   * Currently commented out as canvas overlay is not yet implemented
   */
  // const renderLandmarks = (): React.ReactNode => {
  //   if (!landmarks) return null;
  //   const connections: [number, number][] = [
  //     [11, 13, 15], [11, 23], [23, 25, 27], // Left arm and leg
  //     [12, 14, 16], [12, 24], [24, 26, 28], // Right arm and leg
  //   ];
  //   const getLandmarkPos = (idx: number) => {
  //     const lm = landmarks[idx];
  //     if (!lm) return null;
  //     return { x: lm.x, y: lm.y };
  //   };
  //   return null;
  // };

  const getStateColor = (): string => {
    const state = squatAnalysis?.state ?? 'IDLE';
    switch (state) {
      case 'IDLE':
        return styles.stateBadgeIdle;
      case 'DESCENDING':
        return styles.stateBadgeDescending;
      case 'BOTTOM':
        return styles.stateBadgeBottom;
      case 'ASCENDING':
        return styles.stateBadgeAscending;
      default:
        return '';
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.overlay}>
        {/* Video element - hidden but processed */}
        <video
          ref={videoRef}
          className={styles.video}
          autoPlay
          playsInline
          muted
          style={{ display: 'none' }}
        />

        {/* Canvas for landmark visualization */}
        <canvas
          className={styles.canvas}
          width={640}
          height={480}
        />

        {/* UI Overlay */}
        <div className={styles.overlayContent}>
          <div className={styles.header}>
            <h2 className={styles.title}>{exerciseName}</h2>
            {onClose && (
              <button 
                onClick={onClose}
                className={styles.closeButton}
                aria-label="Close camera coach"
              >
                ×
              </button>
            )}
          </div>

          {/* Status Display */}
          <div className={styles.statusPanel}>
            <div className={`${styles.stateBadge} ${getStateColor()}`}>
              {isProcessing ? 'Analyzing...' : SQUAT_STATE_LABELS[squatAnalysis.state]}
            </div>

            <div className={styles.metrics}>
              <div className={styles.metric}>
                <span className={styles.metricLabel}>Valid Reps</span>
                <span className={styles.metricValue}>{squatAnalysis.validReps}</span>
              </div>

              <div className={styles.metric}>
                <span className={styles.metricLabel}>Depth Score</span>
                <span className={styles.metricValue}>
                  {Math.round(squatAnalysis.depthScore * 100)}%
                </span>
              </div>
            </div>

            {squatAnalysis.formIssues.length > 0 && (
              <div className={styles.formIssues}>
                {squatAnalysis.formIssues.map((issue, idx) => (
                  <div key={idx} className={styles.formIssue}>{issue}</div>
                ))}
              </div>
            )}
          </div>

          {/* Camera Status */}
          {!cameraReady && (
            <div className={styles.cameraPrompt}>
              <p>
                {cameraStatus.permission === 'denied' 
                  ? 'Camera access denied. Please enable camera permissions.'
                  : 'Waiting for camera access...'
                }
              </p>
              {cameraStatus.permission !== 'granted' && (
                <button 
                  onClick={() => requestCameraAccess()}
                  className={styles.requestButton}
                >
                  Enable Camera
                </button>
              )}
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className={styles.error}>
              <p>Error: {error}</p>
            </div>
          )}

          {/* Reset Button */}
          <button
            onClick={resetAnalysis}
            className={styles.resetButton}
            disabled={isProcessing}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};