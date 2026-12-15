export { VisionSession } from './components/VisionSession';
export { CameraProvider, useCamera } from './context/CameraContext';
export { usePoseLandmarkerOptimized } from './hooks/usePoseLandmarkerOptimized';

// Re-export vision-specific types
export type {
  CameraState,
  VisionFormAnalysis,
  VisionFormIssue,
  VisionExerciseProps,
  UsePoseLandmarkerOptimizedReturn,
} from './types';

// Re-export core types for convenience
export type { PoseLandmark } from '../../types';