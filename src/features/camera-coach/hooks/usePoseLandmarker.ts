import { useState, useEffect, useRef, useCallback } from 'react';
import type { PoseLandmarker, PoseLandmarkerResult, WasmFileset } from '@mediapipe/tasks-vision';
import type { SquatAnalysis } from '../../biomechanics/analyzers/squatAnalyzer';
import { analyzeSquat } from '../../biomechanics/analyzers/squatAnalyzer';
import type { PoseLandmark, CameraStatus } from '../../../types';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

export interface PoseLandmarkerState {
  landmarks: PoseLandmark[] | null;
  isProcessing: boolean;
  error?: string;
  squatAnalysis?: SquatAnalysis;
}

const initialSquatState: SquatAnalysis = {
  state: 'IDLE',
  validReps: 0,
  depthScore: 0,
  formIssues: [],
};

// Convert NormalizedLandmark[] to PoseLandmark[]
const convertLandmarks = (normalizedLandmarks: NormalizedLandmark[]): PoseLandmark[] => {
  return normalizedLandmarks.map(lm => ({
    x: lm.x,
    y: lm.y,
    z: lm.z,
    visibility: lm.visibility,
  }));
};

export const usePoseLandmarker = () => {
  const [landmarks, setLandmarks] = useState<PoseLandmark[] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [squatAnalysis, setSquatAnalysis] = useState<SquatAnalysis>(initialSquatState);
  
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const squatStateRef = useRef<SquatAnalysis>(initialSquatState);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>({
    available: false,
    permission: 'prompt',
  });

  // Initialize the landmarker
  useEffect(() => {
    let isMounted = true;

    const initLandmarker = async () => {
      try {
        // Dynamic import to handle potential SSR issues
        const { PoseLandmarker } = await import('@mediapipe/tasks-vision');

        // Create WasmFileset for the pose landmarker model
        const wasmFileset: WasmFileset = {
          wasmLoaderPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/pose_landmarker.wasmLoader.js',
          wasmBinaryPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/pose_landmarker.wasm',
        };

        landmarkerRef.current = await PoseLandmarker.createFromOptions(wasmFileset, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe_models/pose_landmarker/landmarker/float16/latest/landmarker.task',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputSegmentationMasks: false,
        });

        if (isMounted) {
          setCameraStatus(prev => ({ ...prev, available: true }));
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to initialize pose landmarker');
          setCameraStatus(prev => ({ 
            ...prev, 
            available: false, 
            error: err instanceof Error ? err.message : 'Initialization failed' 
          }));
        }
      }
    };

    initLandmarker();

    return () => {
      isMounted = false;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
    };
  }, []);

  const processLandmarks = useCallback((newLandmarks: PoseLandmark[]) => {
    setIsProcessing(true);
    
    setLandmarks(newLandmarks);

    // Run squat analysis
    const previousState = squatStateRef.current;
    const analysis = analyzeSquat(newLandmarks, previousState);
    squatStateRef.current = analysis;
    setSquatAnalysis(analysis);

    setIsProcessing(false);
  }, []);

  const analyzeFrame = useCallback(async (videoElement: HTMLVideoElement, timestamp: number): Promise<boolean> => {
    if (!landmarkerRef.current) {
      return false;
    }

    try {
      setIsProcessing(true);
      
      const result: PoseLandmarkerResult = await landmarkerRef.current.detectForVideo(videoElement, timestamp);
      
      if (result && result.landmarks && result.landmarks.length > 0) {
        // Convert NormalizedLandmark[][] to PoseLandmark[]
        const poseLandmarks = convertLandmarks(result.landmarks[0]);
        processLandmarks(poseLandmarks);
        setIsProcessing(false);
        return true;
      }
      
      setIsProcessing(false);
      return false;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Frame analysis failed');
      setIsProcessing(false);
      return false;
    }
  }, [processLandmarks]);

  const requestCameraAccess = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera not supported in this browser');
      setCameraStatus(prev => ({ ...prev, permission: 'denied', error: 'Camera not supported' }));
      return false;
    }

    try {
      await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setCameraStatus(prev => ({ ...prev, permission: 'granted' }));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Camera access denied');
      setCameraStatus(prev => ({ ...prev, permission: 'denied', error: err instanceof Error ? err.message : 'Camera access denied' }));
      return false;
    }
  }, []);

  const resetAnalysis = useCallback(() => {
    squatStateRef.current = initialSquatState;
    setSquatAnalysis(initialSquatState);
  }, []);

  const close = useCallback(() => {
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
  }, []);

  return {
    landmarks,
    isProcessing,
    error,
    squatAnalysis,
    cameraStatus,
    analyzeFrame,
    requestCameraAccess,
    resetAnalysis,
    close,
  };
};