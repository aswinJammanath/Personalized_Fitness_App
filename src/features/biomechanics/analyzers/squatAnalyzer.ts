import { PoseLandmark } from '../../../types';
import { POSE_LANDMARKS } from '../constants';
import { calculateAngle } from './angleCalculator';

export type SquatState = 'IDLE' | 'DESCENDING' | 'BOTTOM' | 'ASCENDING';

export interface SquatAnalysis {
  state: SquatState;
  validReps: number;
  depthScore: number; // 0-1
  formIssues: string[];
}

export const analyzeSquat = (
  landmarks: PoseLandmark[],
  previousState: SquatAnalysis
): SquatAnalysis => {
  if (landmarks.length <= Math.max(...Object.values(POSE_LANDMARKS))) {
    return previousState;
  }

  // Use right side as default (or average if both visible)
  const hip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const knee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
  const ankle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

  const kneeAngle = calculateAngle(hip, knee, ankle);
  let newState = previousState.state;
  let validReps = previousState.validReps;

  // Simple state machine
  if (newState === 'IDLE' && kneeAngle < 160) {
    newState = 'DESCENDING';
  } else if (newState === 'DESCENDING' && kneeAngle <= 90) {
    newState = 'BOTTOM';
  } else if (newState === 'BOTTOM' && kneeAngle > 120) {
    newState = 'ASCENDING';
  } else if (newState === 'ASCENDING' && kneeAngle > 160) {
    newState = 'IDLE';
    validReps++;
  }

  return {
    state: newState,
    validReps,
    depthScore: kneeAngle < 90 ? 1 : Math.max(0, 1 - (kneeAngle - 90) / 90),
    formIssues: [],
  };
};
