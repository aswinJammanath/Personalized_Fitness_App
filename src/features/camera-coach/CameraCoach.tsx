import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePoseLandmarker } from './hooks/usePoseLandmarker';
import type { SquatState } from '../biomechanics/analyzers/squatAnalyzer';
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

const POSE_CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

export const CameraCoach: React.FC<CameraCoachProps> = ({
  exerciseName = 'Squats',
  onSquatComplete,
  onClose,
}) => {
  const {
    landmarks,
    isProcessing,
    isModelReady,
    error,
    squatAnalysis,
    cameraStatus,
    analyzeFrame,
    requestCameraAccess,
    resetAnalysis,
  } = usePoseLandmarker();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>(0);

  const [cameraReady, setCameraReady] = useState(false);

  const startCamera = useCallback(async () => {
    const stream = await requestCameraAccess();
    if (!stream) return;

    // Stop any previous stream before assigning a new one
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    streamRef.current = stream;

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      try {
        await videoRef.current.play();
        setCameraReady(true);
      } catch (err) {
        console.error('Failed to start video:', err);
      }
    }
  }, [requestCameraAccess]);

  // Request camera on mount and stop all tracks on unmount
  useEffect(() => {
    let active = true;

    const init = async () => {
      if (active) {
        await startCamera();
      }
    };

    init();

    return () => {
      active = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setCameraReady(false);
    };
  }, [startCamera]);

  // Run pose detection loop once both camera stream and MediaPipe model are ready
  useEffect(() => {
    if (!cameraReady || !isModelReady) return;

    let running = true;

    const tick = () => {
      if (!running) return;
      if (videoRef.current) {
        analyzeFrame(videoRef.current, performance.now());
      }
      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [cameraReady, isModelReady, analyzeFrame]);

  // Draw live skeleton overlay onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!landmarks || landmarks.length === 0) return;

    const strokeColor =
      squatAnalysis.formIssues.length > 0
        ? '#ef4444'
        : squatAnalysis.state === 'BOTTOM' || squatAnalysis.state === 'ASCENDING'
          ? '#a3e635'
          : '#22c55e';

    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = 3;

    for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
      const start = landmarks[startIdx];
      const end = landmarks[endIdx];
      if (!start || !end) continue;
      if ((start.visibility ?? 1) < 0.3 || (end.visibility ?? 1) < 0.3) continue;

      ctx.beginPath();
      ctx.moveTo((1 - start.x) * canvas.width, start.y * canvas.height);
      ctx.lineTo((1 - end.x) * canvas.width, end.y * canvas.height);
      ctx.stroke();
    }

    for (const lm of landmarks) {
      if ((lm.visibility ?? 1) < 0.3) continue;
      ctx.beginPath();
      ctx.arc((1 - lm.x) * canvas.width, lm.y * canvas.height, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [landmarks, squatAnalysis.formIssues.length, squatAnalysis.state]);

  // Notify when a squat rep completes
  useEffect(() => {
    if (squatAnalysis.state === 'IDLE' && squatAnalysis.validReps > 0 && onSquatComplete) {
      onSquatComplete(squatAnalysis.validReps);
    }
  }, [squatAnalysis.state, squatAnalysis.validReps, onSquatComplete]);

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
        <video
          ref={videoRef}
          className={styles.video}
          autoPlay
          playsInline
          muted
        />

        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={640}
          height={480}
        />

        <div className={styles.overlayContent}>
          <div className={styles.header}>
            <h2 className={styles.title}>{exerciseName}</h2>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className={styles.closeButton}
                aria-label="Close camera coach"
              >
                ×
              </button>
            )}
          </div>

          <div className={styles.statusPanel}>
            <div className={`${styles.stateBadge} ${getStateColor()}`}>
              {!isModelReady
                ? 'Loading AI Pose Model...'
                : isProcessing
                  ? 'Analyzing...'
                  : SQUAT_STATE_LABELS[squatAnalysis.state]}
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
                  <div key={idx} className={styles.formIssue}>
                    {issue}
                  </div>
                ))}
              </div>
            )}
          </div>

          {!cameraReady && (
            <div className={styles.cameraPrompt}>
              <p>
                {cameraStatus.permission === 'denied'
                  ? 'Camera access denied. Please enable camera permissions.'
                  : 'Waiting for camera access...'}
              </p>
              {cameraStatus.permission !== 'granted' && (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className={styles.requestButton}
                >
                  Enable Camera
                </button>
              )}
            </div>
          )}

          {error && (
            <div role="alert" className={styles.error}>
              <p>Error: {error}</p>
            </div>
          )}

          <button
            type="button"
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
