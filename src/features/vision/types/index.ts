import { SquatState } from '../../biomechanics/analyzers/squatAnalyzer';
import type { PoseLandmark as CorePoseLandmark } from '../../../types';

// Vision-specific PoseLandmark (compatible with MediaPipe)
export type PoseLandmark = CorePoseLandmark;

// Camera state types
export type CameraState = {
  hasPermission: boolean;
  isActive: boolean;
  error?: string;
  videoElement?: HTMLVideoElement;
};

export type CameraContextValue = CameraState & {
  requestPermission: () => Promise<boolean>;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  toggleCamera: () => Promise<void>;
  latencyMs: number;
  getVideoElement: () => HTMLVideoElement | null;
};

// Vision-specific form analysis result (extends core FormAnalysis for UI display)
export type VisionFormAnalysis = {
  exerciseType: 'squat' | 'pushup' | 'plank';
  state: SquatState;
  metrics: {
    depthScore: number;
    kneeAngle: number;
    hipAngle: number;
    torsoAngle: number;
  };
  issues: VisionFormIssue[];
  timestamp: number;
};

export type VisionFormIssue = {
  type: string;
  severity: 'warning' | 'error' | 'success';
  message: string;
};

export type UsePoseLandmarkerOptimizedReturn = {
  landmarks: PoseLandmark[] | null;
  isDetecting: boolean;
  detectionError: string | null;
  poseAnalysis: VisionFormAnalysis | null;
  feedback: string[];
};

export type VisionExerciseProps = {
  exerciseName: 'squat';
  targetReps?: number;
  onFormIssue?: (issue: VisionFormIssue) => void;
  onComplete?: (analysis: VisionFormAnalysis) => void;
  className?: string;
  showCameraFeed?: boolean;
  targetLatencyMs?: number;
};