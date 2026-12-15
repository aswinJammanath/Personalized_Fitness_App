import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  PoseLandmarker as PoseLandmarkerType,
  PoseLandmarkerResult,
  NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import type { SquatAnalysis } from '../../biomechanics/analyzers/squatAnalyzer';
import {
  analyzeExercisePosition,
  type PositionCue,
} from '../../biomechanics/analyzers/positionCoach';
import type { PoseLandmark, CameraStatus } from '../../../types';

export interface PoseLandmarkerState {
  landmarks: PoseLandmark[] | null;
  isProcessing: boolean;
  error?: string;
  squatAnalysis?: SquatAnalysis;
}

const MEDIAPIPE_WASM_PATH = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const POSE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const initialSquatState: SquatAnalysis = {
  state: 'IDLE',
  validReps: 0,
  depthScore: 0,
  formIssues: [],
};

const convertLandmarks = (normalizedLandmarks: NormalizedLandmark[]): PoseLandmark[] => {
  return normalizedLandmarks.map((lm) => ({
    x: lm.x,
    y: lm.y,
    z: lm.z,
    visibility: lm.visibility,
  }));
};

export const usePoseLandmarker = (exerciseName: string = 'Squats') => {
  const [landmarks, setLandmarks] = useState<PoseLandmark[] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isModelReady, setIsModelReady] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [squatAnalysis, setSquatAnalysis] = useState<SquatAnalysis>(initialSquatState);
  const [positionCue, setPositionCue] = useState<PositionCue | null>(null);

  const landmarkerRef = useRef<PoseLandmarkerType | null>(null);
  const squatStateRef = useRef<SquatAnalysis>(initialSquatState);
  const lastTimestampRef = useRef<number>(0);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>({
    available: false,
    permission: 'prompt',
  });

  useEffect(() => {
    let isMounted = true;

    const initLandmarker = async () => {
      try {
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);

        const created = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_LANDMARKER_MODEL_URL,
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputSegmentationMasks: false,
        });

        if (!isMounted) {
          created.close();
          return;
        }

        landmarkerRef.current = created;
        setIsModelReady(true);
        setError(undefined);
        setCameraStatus((prev) => ({ ...prev, available: true }));
      } catch (err) {
        if (isMounted) {
          const message =
            err instanceof Error ? err.message : 'Failed to initialize pose landmarker';
          setIsModelReady(false);
          setError(message);
          setCameraStatus((prev) => ({
            ...prev,
            available: false,
            error: message,
          }));
        }
      }
    };

    initLandmarker();

    return () => {
      isMounted = false;
      setIsModelReady(false);
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  const processLandmarks = useCallback(
    (newLandmarks: PoseLandmark[]) => {
      setLandmarks(newLandmarks);

      const previousState = squatStateRef.current;
      const analysis = analyzeExercisePosition(newLandmarks, exerciseName, previousState);
      squatStateRef.current = analysis;
      setSquatAnalysis({
        state: analysis.state,
        validReps: analysis.validReps,
        depthScore: analysis.depthScore,
        formIssues: analysis.formIssues,
        reachedBottom: analysis.reachedBottom,
      });
      setPositionCue(analysis.positionCue);
    },
    [exerciseName]
  );

  const analyzeFrame = useCallback(
    (videoElement: HTMLVideoElement, timestamp: number): boolean => {
      if (
        !landmarkerRef.current ||
        videoElement.readyState < 2 ||
        videoElement.videoWidth === 0 ||
        videoElement.videoHeight === 0
      ) {
        return false;
      }

      try {
        const safeTimestamp = Math.max(
          Math.round(timestamp),
          lastTimestampRef.current + 1
        );
        lastTimestampRef.current = safeTimestamp;

        const result: PoseLandmarkerResult = landmarkerRef.current.detectForVideo(
          videoElement,
          safeTimestamp
        );

        if (result?.landmarks && result.landmarks.length > 0) {
          const poseLandmarks = convertLandmarks(result.landmarks[0]);
          processLandmarks(poseLandmarks);
          return true;
        }

        setLandmarks(null);
        setPositionCue({
          key: 'no_person',
          message: 'Position yourself inside the camera view',
          severity: 'info',
        });
        return false;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Frame analysis failed');
        setIsProcessing(false);
        return false;
      }
    },
    [processLandmarks]
  );

  const requestCameraAccess = useCallback(async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera not supported in this browser');
      setCameraStatus((prev) => ({
        ...prev,
        permission: 'denied',
        error: 'Camera not supported',
      }));
      return null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      setError(undefined);
      setCameraStatus((prev) => ({ ...prev, permission: 'granted', error: undefined }));
      return stream;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Camera access denied';
      setError(message);
      setCameraStatus((prev) => ({
        ...prev,
        permission: 'denied',
        error: message,
      }));
      return null;
    }
  }, []);

  const resetAnalysis = useCallback(() => {
    squatStateRef.current = initialSquatState;
    setSquatAnalysis(initialSquatState);
    setPositionCue(null);
    setLandmarks(null);
  }, []);

  const close = useCallback(() => {
    setIsProcessing(false);
    setIsModelReady(false);
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
  }, []);

  return {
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
    close,
  };
};
