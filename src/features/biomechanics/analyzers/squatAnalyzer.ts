import type { PoseLandmark } from '../../../types';
import { POSE_LANDMARKS } from '../constants';
import {
  calculateAngle,
  calculateTorsoAngle,
  checkKneeTracking,
} from './angleCalculator';

export type SquatState = 'IDLE' | 'DESCENDING' | 'BOTTOM' | 'ASCENDING';

export interface SquatAnalysis {
  state: SquatState;
  validReps: number;
  depthScore: number; // 0-1
  formIssues: string[];
  reachedBottom?: boolean;
}

const isUsableLandmark = (lm: PoseLandmark | undefined): lm is PoseLandmark =>
  Boolean(lm && (lm.visibility ?? 1) >= 0.35 && (lm.x !== 0 || lm.y !== 0));

export const analyzeSquat = (
  landmarks: PoseLandmark[],
  previousState: SquatAnalysis
): SquatAnalysis => {
  if (landmarks.length <= Math.max(...Object.values(POSE_LANDMARKS))) {
    return previousState;
  }

  const hip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const knee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
  const ankle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  const shoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];

  const kneeAngle = calculateAngle(hip, knee, ankle);
  let newState = previousState.state;
  let validReps = previousState.validReps;
  let reachedBottom = previousState.reachedBottom ?? false;
  const formIssues: string[] = [];

  if (newState === 'IDLE' && kneeAngle < 160) {
    newState = 'DESCENDING';
    reachedBottom = false;
  } else if (newState === 'DESCENDING' && kneeAngle <= 95) {
    newState = 'BOTTOM';
    reachedBottom = true;
  } else if (newState === 'DESCENDING' && kneeAngle > 165) {
    // Returned to standing without hitting proper depth
    newState = 'IDLE';
    if (!reachedBottom) {
      formIssues.push('Go deeper — bend knees closer to 90 degrees');
    }
    reachedBottom = false;
  } else if (newState === 'BOTTOM' && kneeAngle > 120) {
    newState = 'ASCENDING';
  } else if (newState === 'ASCENDING' && kneeAngle > 160) {
    newState = 'IDLE';
    validReps++;
    reachedBottom = false;
  }

  // Check torso lean and knee alignment only when shoulder & leg landmarks are genuinely tracked
  if (
    (newState === 'DESCENDING' || newState === 'BOTTOM' || newState === 'ASCENDING') &&
    isUsableLandmark(shoulder) &&
    isUsableLandmark(hip) &&
    isUsableLandmark(knee) &&
    isUsableLandmark(ankle)
  ) {
    const torsoAngle = calculateTorsoAngle(landmarks, false);
    if (torsoAngle !== null && Math.abs(torsoAngle) > 38) {
      formIssues.push('Chest up — keep your torso upright');
    }
    if (!checkKneeTracking(landmarks, false, 0.14)) {
      formIssues.push('Push knees outward over your toes');
    }
  }

  return {
    state: newState,
    validReps,
    depthScore: kneeAngle <= 95 ? 1 : Math.max(0, 1 - (kneeAngle - 95) / 85),
    formIssues,
    reachedBottom,
  };
};
