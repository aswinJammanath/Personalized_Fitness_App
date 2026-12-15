import { useState, useEffect, useCallback, useRef } from 'react';
import type { 
  UsePoseLandmarkerOptimizedReturn, 
  CameraState, 
  VisionFormAnalysis,
  PoseLandmark,
} from '../types';
import type { PoseLandmarker as MediaPipePoseLandmarker } from '@mediapipe/tasks-vision';
import { POSE_LANDMARKS } from '../../biomechanics/constants';
import { analyzeSquat, SquatAnalysis, SquatState } from '../../biomechanics/analyzers/squatAnalyzer';

type VisionConfig = {
  enableMirror: boolean;
  minConfidence: number;
  modelComplexity: 0 | 1 | 2;
};

const DEFAULT_CONFIG: VisionConfig = {
  enableMirror: true,
  minConfidence: 0.5,
  modelComplexity: 1,
};

// Latency history ref for performance tracking
const latencyHistoryRef = {
  current: [] as number[],
};

export const usePoseLandmarkerOptimized = (
  cameraState: CameraState,
  config: Partial<VisionConfig> = {},
  exercise: 'squat' = 'squat'
): UsePoseLandmarkerOptimizedReturn => {
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };
  const [landmarks, setLandmarks] = useState<PoseLandmark[] | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState<string | null>(null);
  const [poseAnalysis, setPoseAnalysis] = useState<VisionFormAnalysis | null>(null);
  const [feedback, setFeedback] = useState<string[]>([]);
  const landmarkerRef = useRef<any>(null);
  const frameIdRef = useRef<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevAnalysisRef = useRef<SquatAnalysis>({
    state: 'IDLE',
    validReps: 0,
    depthScore: 0,
    formIssues: [],
  });
  const performanceRef = useRef<{ frameCount: number; lastFrameTime: number }>({
    frameCount: 0,
    lastFrameTime: 0,
  });

  // Initialize MediaPipe tasks-vision pose landmarker
  useEffect(() => {
    let mounted = true;

    const initLandmarker = async () => {
      try {
        // Dynamic import for ESM compatibility
        const { PoseLandmarker } = await import('@mediapipe/tasks-vision');

        landmarkerRef.current = await PoseLandmarker.createFromOptions(
          {
            wasmLoaderPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/pose_landmarker/pose_landmarker_liteWasm.js',
            wasmBinaryPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/pose_landmarker/pose_landmarker_liteWasm.wasm',
          },
          {
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/vision/pose_landmarker_lite.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: mergedConfig.minConfidence,
            minTrackingConfidence: mergedConfig.minConfidence,
          }
        );

        if (mounted) {
          setIsDetecting(true);
        }
      } catch (error) {
        if (mounted) {
          setDetectionError(error instanceof Error ? error.message : 'Failed to initialize pose landmarker');
        }
      }
    };

    initLandmarker();

    return () => {
      mounted = false;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
    };
  }, [mergedConfig.minConfidence]);

  // Process pose detection for each video frame
  const processFrame = useCallback((video: HTMLVideoElement) => {
    if (!landmarkerRef.current || !cameraState.isActive) return;

    const timestamp = performance.now();

    landmarkerRef.current.detect(video).then((result: any) => {
      if (!result.poseLandmarks || result.poseLandmarks.length === 0) return;

      const rawLandmarks = result.poseLandmarks[0];
      
      // Convert to our landmark format
      const poseLandmarks = rawLandmarks.map((lm: MediaPipePoseLandmarker[number]) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z ?? 0,
        visibility: lm.visibility ?? 0,
      }));

      setLandmarks(poseLandmarks);

      // Run exercise-specific analysis
      if (exercise === 'squat' && poseLandmarks.length > Math.max(...Object.values(POSE_LANDMARKS))) {
        const analysis = analyzeSquat(poseLandmarks, prevAnalysisRef.current);
        prevAnalysisRef.current = analysis;
        
        setPoseAnalysis({
          exerciseType: 'squat',
          state: analysis.state,
          metrics: {
            depthScore: analysis.depthScore,
            kneeAngle: analysis.formIssues.length > 0 ? 90 : 100, // Simplified
            hipAngle: 180,
            torsoAngle: 0,
          },
          issues: analysis.formIssues.map(issue => ({
            type: issue as any,
            severity: 'warning' as const,
            message: issue,
          })),
          timestamp: Date.now(),
        });

        // Generate feedback
        const feedbackMessages: Record<SquatState, string> = {
          IDLE: 'Get ready to squat',
          DESCENDING: 'Lower down with control',
          BOTTOM: 'Pause at the bottom',
          ASCENDING: 'Drive up through your heels',
        };

        setFeedback([feedbackMessages[analysis.state] || '']);
      }

      // Performance tracking
      const frameTime = performance.now() - timestamp;
      performanceRef.current.frameCount++;
      if (performanceRef.current.lastFrameTime > 0) {
        const latency = frameTime;
        if (latency > 0) {
          latencyHistoryRef.current.push(latency);
          if (latencyHistoryRef.current.length > 30) {
            latencyHistoryRef.current.shift();
          }
        }
      }
      performanceRef.current.lastFrameTime = frameTime;
    });
  }, [cameraState, exercise]);

  // Frame processing loop
  useEffect(() => {
    if (!cameraState.isActive || !isDetecting) return;

    const video = cameraState.videoElement;
    if (!video) return;

    videoRef.current = video;

    const processLoop = () => {
      if (cameraState.isActive && isDetecting) {
        processFrame(video);
        frameIdRef.current = requestAnimationFrame(processLoop);
      }
    };

    frameIdRef.current = requestAnimationFrame(processLoop);

    return () => {
      if (frameIdRef.current) {
        cancelAnimationFrame(frameIdRef.current);
      }
    };
  }, [cameraState, isDetecting, processFrame]);

  // Update pose analysis based on landmarks changes
  useEffect(() => {
    if (landmarks && exercise === 'squat') {
      // Analysis happens in processFrame for real-time updates
    }
  }, [landmarks, exercise]);

  return {
    landmarks,
    isDetecting,
    detectionError,
    poseAnalysis,
    feedback,
  };
};