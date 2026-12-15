/**
 * Pure TypeScript angle calculation utilities for biomechanics analysis.
 * All functions are pure with zero React/DOM dependencies.
 */

import type { PoseLandmark } from '../../../types';

// Joint type constants for readability
export type Joint = 'left_shoulder' | 'right_shoulder' | 'left_elbow' | 'right_elbow' | 
                   'left_hip' | 'right_hip' | 'left_knee' | 'right_knee' |
                   'left_ankle' | 'right_ankle' | 'left_wrist' | 'right_wrist' |
                   'left_hip_peak' | 'right_hip_peak' | 'left_foot_idx' | 'right_foot_idx';

// MediaPipe PoseLandmark indices
const JOINT_INDICES: Record<Joint, number> = {
  left_shoulder: 11,
  right_shoulder: 12,
  left_elbow: 13,
  right_elbow: 14,
  left_hip: 23,
  right_hip: 24,
  left_knee: 25,
  right_knee: 26,
  left_ankle: 27,
  right_ankle: 28,
  left_wrist: 15,
  right_wrist: 16,
  left_hip_peak: 25, // Approximate for hip angle calculation
  right_hip_peak: 26,
  left_foot_idx: 31,
  right_foot_idx: 32,
};

/**
 * Calculate angle at a joint given three landmarks (should be in pixel coordinates)
 * Returns angle in degrees (0-180)
 */
export const calculateAngle = (
  a: PoseLandmark,
  b: PoseLandmark, // Joint at vertex
  c: PoseLandmark
): number => {
  const abX = a.x - b.x;
  const abY = a.y - b.y;
  const bcX = c.x - b.x;
  const bcY = c.y - b.y;

  const dotProduct = abX * bcX + abY * bcY;
  const magnitudeA = Math.sqrt(abX * abX + abY * abY);
  const magnitudeC = Math.sqrt(bcX * bcX + bcY * bcY);

  if (magnitudeA < 0.001 || magnitudeC < 0.001) {
    return 0;
  }

  const cosineTheta = dotProduct / (magnitudeA * magnitudeC);
  const clampedCosine = Math.max(-1, Math.min(1, cosineTheta));
  const angleRad = Math.acos(clampedCosine);
  
  return (angleRad * 180) / Math.PI;
};

/**
 * Get a landmark by joint type from an array of landmarks
 */
export const getLandmark = (landmarks: PoseLandmark[], joint: Joint): PoseLandmark | null => {
  const index = JOINT_INDICES[joint];
  if (index < 0 || index >= landmarks.length) return null;
  return landmarks[index];
};

/**
 * Calculate knee angle for squat analysis
 */
export const calculateKneeAngle = (
  landmarks: PoseLandmark[],
  isLeft: boolean
): number | null => {
  const hip = getLandmark(landmarks, isLeft ? 'left_hip' : 'right_hip');
  const knee = getLandmark(landmarks, isLeft ? 'left_knee' : 'right_knee');
  const ankle = getLandmark(landmarks, isLeft ? 'left_ankle' : 'right_ankle');

  if (!hip || !knee || !ankle) return null;
  
  return calculateAngle(hip, knee, ankle);
};

/**
 * Calculate hip angle for squat analysis
 */
export const calculateHipAngle = (
  landmarks: PoseLandmark[],
  isLeft: boolean
): number | null => {
  const shoulder = getLandmark(landmarks, isLeft ? 'left_shoulder' : 'right_shoulder');
  const hip = getLandmark(landmarks, isLeft ? 'left_hip' : 'right_hip');
  const knee = getLandmark(landmarks, isLeft ? 'left_knee' : 'right_knee');

  if (!shoulder || !hip || !knee) return null;
  
  return calculateAngle(shoulder, hip, knee);
};

/**
 * Calculate angle between hip, shoulder, and elbow for push-up analysis
 */
export const calculateElbowAngle = (
  landmarks: PoseLandmark[],
  isLeft: boolean
): number | null => {
  const shoulder = getLandmark(landmarks, isLeft ? 'left_shoulder' : 'right_shoulder');
  const elbow = getLandmark(landmarks, isLeft ? 'left_elbow' : 'right_elbow');
  const wrist = getLandmark(landmarks, isLeft ? 'left_wrist' : 'right_wrist');

  if (!shoulder || !elbow || !wrist) return null;
  
  return calculateAngle(shoulder, elbow, wrist);
};

/**
 * Check if knee is tracking in-line with foot and toe (valgus/varus detection)
 * Returns true if knee tracking is good (within acceptable range)
 */
export const checkKneeTracking = (
  landmarks: PoseLandmark[],
  isLeft: boolean,
  tolerance: number = 0.1
): boolean => {
  const hip = getLandmark(landmarks, isLeft ? 'left_hip' : 'right_hip');
  const knee = getLandmark(landmarks, isLeft ? 'left_knee' : 'right_knee');
  const ankle = getLandmark(landmarks, isLeft ? 'left_ankle' : 'right_ankle');

  if (!hip || !knee || !ankle) return true;

  // Check if knee is between hip and ankle (good tracking)
  // Simple heuristic: the x position of knee should be between hip and ankle
  const hipX = hip.x;
  const kneeX = knee.x;
  const ankleX = ankle.x;

  const minX = Math.min(hipX, ankleX);
  const maxX = Math.max(hipX, ankleX);

  return kneeX >= minX - tolerance && kneeX <= maxX + tolerance;
};

/**
 * Calculate angle between two points (shoulder to hip vector relative to vertical)
 * Used for checking torso alignment
 */
export const calculateTorsoAngle = (
  landmarks: PoseLandmark[],
  isLeft: boolean
): number | null => {
  const shoulder = getLandmark(landmarks, isLeft ? 'left_shoulder' : 'right_shoulder');
  const hip = getLandmark(landmarks, isLeft ? 'left_hip' : 'right_hip');

  if (!shoulder || !hip) return null;
  
  // Calculate angle relative to vertical
  const dx = hip.x - shoulder.x;
  const dy = hip.y - shoulder.y;
  
  const angleRad = Math.atan2(dx, dy);
  return (angleRad * 180) / Math.PI;
};