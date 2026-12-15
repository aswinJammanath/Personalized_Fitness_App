import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePoseLandmarker } from './hooks/usePoseLandmarker';
import type { SquatState } from '../biomechanics/analyzers/squatAnalyzer';
import type { AudioMode } from '../../types';
import { audioCoach } from '../audio-coach/audioCoach';
import styles from './CameraCoach.module.css';

export interface CameraCoachProps {
  exerciseName?: string;
  targetReps?: number;
  currentSet?: number;
  totalSets?: number;
  audioMode?: AudioMode;
  onAudioModeChange?: (mode: AudioMode) => void;
  onSquatComplete?: (validReps: number) => void;
  onTargetRepsReached?: (validReps: number) => void;
  onClose?: () => void;
}

const SQUAT_STATE_LABELS: Record<SquatState, string> = {
  IDLE: 'Ready',
  DESCENDING: 'Lowering',
  BOTTOM: 'Hold / Drive',
  ASCENDING: 'Rising',
};

const AUDIO_MODE_LABELS: { mode: AudioMode; label: string }[] = [
  { mode: 'voice_chimes', label: 'Voice + Chimes' },
  { mode: 'chimes_only', label: 'Chimes Only' },
  { mode: 'muted', label: 'Sound Off' },
];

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
  targetReps,
  currentSet,
  totalSets,
  audioMode: controlledAudioMode,
  onAudioModeChange,
  onSquatComplete,
  onTargetRepsReached,
  onClose,
}) => {
  const {
    landmarks,
    isProcessing,
    isModelReady,
    error,
    squatAnalysis,
    positionCue,
    cameraStatus,
    analyzeFrame,
    requestCameraAccess,
    resetAnalysis,
  } = usePoseLandmarker(exerciseName);

  const [localAudioMode, setLocalAudioMode] = useState<AudioMode>(() =>
    audioCoach.getAudioMode()
  );
  const activeAudioMode = controlledAudioMode ?? localAudioMode;

  const [targetReached, setTargetReached] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>(0);
  const prevRepsRef = useRef<number>(0);
  const targetReachedRef = useRef<boolean>(false);

  const [cameraReady, setCameraReady] = useState(false);

  const handleSelectAudioMode = (mode: AudioMode) => {
    audioCoach.setAudioMode(mode);
    setLocalAudioMode(mode);
    onAudioModeChange?.(mode);
  };

  const handleResetCounter = useCallback(() => {
    resetAnalysis();
    prevRepsRef.current = 0;
    targetReachedRef.current = false;
    setTargetReached(false);
    audioCoach.resetCooldowns();
  }, [resetAnalysis]);

  // Reset rep tracking automatically when advancing to a new set or exercise
  useEffect(() => {
    handleResetCounter();
  }, [exerciseName, currentSet, handleResetCounter]);

  const startCamera = useCallback(async () => {
    const stream = await requestCameraAccess();
    if (!stream) return;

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

  // Announce valid reps & trigger stop-workout audio when expected reps are reached
  useEffect(() => {
    if (squatAnalysis.validReps <= prevRepsRef.current) return;

    const newReps = squatAnalysis.validReps;
    prevRepsRef.current = newReps;

    audioCoach.announceRep(newReps, targetReps, activeAudioMode);
    onSquatComplete?.(newReps);

    if (targetReps && newReps >= targetReps && !targetReachedRef.current) {
      targetReachedRef.current = true;
      setTargetReached(true);
      onTargetRepsReached?.(newReps);
    }
  }, [
    squatAnalysis.validReps,
    targetReps,
    activeAudioMode,
    onSquatComplete,
    onTargetRepsReached,
  ]);

  // Trigger audio posture guidance with 4s cooldown while exercising
  useEffect(() => {
    if (!positionCue || targetReachedRef.current) return;
    if (positionCue.severity === 'correction') {
      audioCoach.announceFormCue(positionCue.key, positionCue.message, activeAudioMode);
    }
  }, [positionCue, activeAudioMode]);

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
            <div>
              <h2 className={styles.title}>{exerciseName}</h2>
              {currentSet != null && totalSets != null && (
                <p className={styles.setSubtitle}>
                  Set {currentSet} of {totalSets}
                  {targetReps ? ` • Goal ${targetReps} reps` : ''}
                </p>
              )}
            </div>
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

          {/* Sound Prompt Preference Selector */}
          <div className={styles.audioBar} role="group" aria-label="Sound prompt mode">
            {AUDIO_MODE_LABELS.map((item) => {
              const selected = activeAudioMode === item.mode;
              return (
                <button
                  key={item.mode}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectAudioMode(item.mode)}
                  className={`${styles.audioPill} ${selected ? styles.audioPillActive : ''}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Target Reached Stop Alert */}
          {targetReached && (
            <div role="status" className={styles.targetBanner}>
              <span>
                Target reached ({squatAnalysis.validReps}/{targetReps})! Stop this set and rest.
              </span>
            </div>
          )}

          <div className={styles.statusPanel}>
            <div className={`${styles.stateBadge} ${getStateColor()}`}>
              {!isModelReady
                ? 'Loading AI Pose Model...'
                : isProcessing
                  ? 'Analyzing...'
                  : SQUAT_STATE_LABELS[squatAnalysis.state]}
            </div>

            {positionCue && !targetReached && (
              <div
                className={
                  positionCue.severity === 'correction'
                    ? styles.formIssues
                    : styles.positionTip
                }
              >
                <div className={styles.formIssue}>{positionCue.message}</div>
              </div>
            )}

            <div className={styles.metrics}>
              <div className={styles.metric}>
                <span className={styles.metricLabel}>Valid Reps</span>
                <span className={styles.metricValue}>
                  {targetReps
                    ? `${squatAnalysis.validReps} / ${targetReps}`
                    : squatAnalysis.validReps}
                </span>
              </div>

              <div className={styles.metric}>
                <span className={styles.metricLabel}>Depth Score</span>
                <span className={styles.metricValue}>
                  {Math.round(squatAnalysis.depthScore * 100)}%
                </span>
              </div>
            </div>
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
            onClick={handleResetCounter}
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
