/**
 * Form analysis utilities for real-time coaching feedback.
 * Converts biomechanics analysis into actionable coaching messages.
 */

import type { PoseLandmark } from '../../../types';
import { POSE_LANDMARKS } from '../../biomechanics/constants';
import { calculateAngle } from '../../biomechanics/analyzers/angleCalculator';
import type { VisionFormAnalysis, VisionFormIssue } from '../types';

export interface FormFeedback {
  issue?: VisionFormIssue;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
}

// Threshold constants for squat analysis
const SQUAT_THRESHOLDS = {
  DEPTH: 90, // degrees at knee for proper depth
  TORSO_TILT: 15, // degrees forward lean tolerance
  KNEE_TRACKING: 0.1, // lateral distance ratio tolerance
} as const;

/**
 * Analyzes form issues from a squat analysis and generates feedback.
 */
export const analyzeFormFeedback = (
  analysis: VisionFormAnalysis | null,
  exercise: 'squat' | 'pushup' | 'plank'
): FormFeedback => {
  if (!analysis) {
    return {
      suggestion: 'Position yourself in view of the camera',
      priority: 'low',
    };
  }

  switch (exercise) {
    case 'squat':
      return generateSquatFeedback(analysis);
    case 'pushup':
      return generatePushupFeedback(analysis);
    case 'plank':
      return generatePlankFeedback(analysis);
    default:
      return {
        suggestion: 'Start your exercise',
        priority: 'low',
      };
  }
};

/**
 * Generates real-time feedback for squat form.
 */
const generateSquatFeedback = (analysis: VisionFormAnalysis): FormFeedback => {
  const { metrics, state, issues } = analysis;
  const highPriorityIssues = issues.filter(i => i.severity === 'error');
  const mediumPriorityIssues = issues.filter(i => i.severity === 'warning');

  // State-based feedback
  const stateFeedback: Record<typeof state, string> = {
    IDLE: 'Get ready to begin',
    DESCENDING: 'Lower down with control - keep knees over toes',
    BOTTOM: 'Pause at the bottom - brace your core',
    ASCENDING: 'Drive up through your heels - squeeze glutes',
  };

  // High priority form corrections
  if (highPriorityIssues.length > 0) {
    const issue = highPriorityIssues[0];
    return {
      issue,
      suggestion: getSquatCorrection(issue.type),
      priority: 'high',
    };
  }

  // Medium priority suggestions
  if (mediumPriorityIssues.length > 0) {
    const issue = mediumPriorityIssues[0];
    return {
      issue,
      suggestion: getSquatCorrection(issue.type),
      priority: 'medium',
    };
  }

  // Depth feedback
  if (metrics.depthScore < 0.7 && state === 'BOTTOM') {
    return {
      issue: {
        type: 'depth',
        severity: 'warning',
        message: 'Go deeper for full range of motion',
      },
      suggestion: 'Lower until thighs are parallel to the floor',
      priority: 'medium',
    };
  }

  // General state feedback
  return {
    suggestion: stateFeedback[state] || 'Continue your exercise',
    priority: 'low',
  };
};

/**
 * Generates feedback for pushup form.
 */
const generatePushupFeedback = (analysis: VisionFormAnalysis): FormFeedback => {
  const { state, issues, metrics } = analysis;
  const highPriorityIssues = issues.filter(i => i.severity === 'error');

  if (highPriorityIssues.length > 0) {
    const issue = highPriorityIssues[0];
    return {
      issue,
      suggestion: getPushupCorrection(issue.type),
      priority: 'high',
    };
  }

  if (metrics.torsoAngle > 5) {
    return {
      issue: {
        type: 'hip_drop',
        severity: 'warning',
        message: 'Keep your hips level',
      },
      suggestion: 'Engage your core and keep hips squared',
      priority: 'medium',
    };
  }

  return {
    suggestion: state === 'ASCENDING' ? 'Press up through your palms' : 'Lower down with control',
    priority: 'low',
  };
};

/**
 * Generates feedback for plank form.
 */
const generatePlankFeedback = (analysis: VisionFormAnalysis): FormFeedback => {
  const { issues, metrics } = analysis;
  const highPriorityIssues = issues.filter(i => i.severity === 'error');

  if (highPriorityIssues.length > 0) {
    const issue = highPriorityIssues[0];
    return {
      issue,
      suggestion: getPlankCorrection(issue.type),
      priority: 'high',
    };
  }

  if (metrics.torsoAngle > 5 || metrics.depthScore < 0.8) {
    return {
      suggestion: 'Maintain a straight line from head to heels',
      priority: 'medium',
    };
  }

  return {
    suggestion: 'Hold your plank position',
    priority: 'low',
  };
};

/**
 * Correction suggestions for squat form issues.
 */
const getSquatCorrection = (issueType: string): string => {
  const corrections: Record<string, string> = {
    knee_valgus: 'Push your knees outward, as if spreading the floor between your heels',
    knee_varus: 'Keep knees aligned with your toes - do not let them cave inward',
    forward_lean: 'Lean back slightly, engage your core before you descend',
    depth: 'Lower until your thighs are parallel to the floor',
    torso_tilt: 'Chest up, keep your head up - look forward',
    heel_raise: 'Keep your weight on your heels, press through them',
  };
  return corrections[issueType] || 'Adjust your form based on the feedback';
};

/**
 * Correction suggestions for pushup form issues.
 */
const getPushupCorrection = (issueType: string): string => {
  const corrections: Record<string, string> = {
    hip_drop: 'Keep your hips level - do not let them sag or hike up',
    shoulder_tilt: 'Position your hands directly under your shoulders',
    elbow_angle: 'Keep elbows at about 45 degrees from your body',
    head_position: 'Keep your neck neutral, look at the floor ahead',
  };
  return corrections[issueType] || 'Adjust your body alignment';
};

/**
 * Correction suggestions for plank form issues.
 */
const getPlankCorrection = (issueType: string): string => {
  const corrections: Record<string, string> = {
    hip_drop: 'Lift your hips to create a straight line from head to heels',
    shoulder_tilt: 'Position your forearms directly under your shoulders',
    hip_sag: 'Engage your core to keep your hips from dropping',
  };
  return corrections[issueType] || 'Maintain proper body alignment';
};

/**
 * Checks for squat-specific form issues from landmarks.
 * Returns detailed analysis for feedback generation.
 */
export const checkSquatForm = (
  landmarks: PoseLandmark[],
  kneeAngle: number,
  _hipAngle: number,
  torsoAngle: number
): VisionFormIssue[] => {
  const issues: VisionFormIssue[] = [];

  // Knee tracking
  if (landmarks.length > 0) {
    const leftKnee = landmarks[POSE_LANDMARKS.LEFT_KNEE];
    const rightKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
    const leftAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
    const rightAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];

    if (leftKnee && rightKnee && leftAnkle && rightAnkle) {
      // Check for knee valgus (inward collapse)
      const kneeDistance = Math.abs(leftKnee.x - rightKnee.x);
      const ankleDistance = Math.abs(leftAnkle.x - rightAnkle.x);
      const kneeTrackingRatio = kneeDistance / (ankleDistance || 1);

      if (kneeTrackingRatio > SQUAT_THRESHOLDS.KNEE_TRACKING) {
        issues.push({
          type: 'knee_valgus',
          severity: 'error',
          message: 'Knees collapsing inward',
        });
      }
    }
  }

  // Depth check
  if (kneeAngle > SQUAT_THRESHOLDS.DEPTH) {
    issues.push({
      type: 'depth',
      severity: 'warning',
      message: 'Not reaching full depth',
    });
  }

  // Forward lean check
  if (Math.abs(torsoAngle) > SQUAT_THRESHOLDS.TORSO_TILT) {
    issues.push({
      type: 'forward_lean',
      severity: 'warning',
      message: 'Too much forward lean',
    });
  }

  return issues;
};

/**
 * Calculates form metrics from landmarks for feedback.
 */
export const calculateFormMetrics = (
  landmarks: PoseLandmark[],
  _exercise: 'squat' | 'pushup' | 'plank'
): VisionFormAnalysis['metrics'] => {
  if (!landmarks || landmarks.length < 33) {
    return {
      depthScore: 0,
      kneeAngle: 180,
      hipAngle: 180,
      torsoAngle: 0,
    };
  }

  const hip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const knee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];
  const ankle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  const shoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];

  const kneeAngle = hip && knee && ankle
    ? calculateAngle(hip, knee, ankle)
    : 180;

  const hipAngle = calculateHipAngle(landmarks);
  const torsoAngle = calculateTorsoAngle(shoulder, hip);

  // Depth score: 1 at proper depth (90 deg), 0 at full extension (180 deg)
  const depthScore = kneeAngle <= 90 ? 1 : Math.max(0, 1 - (kneeAngle - 90) / 90);

  return {
    depthScore,
    kneeAngle,
    hipAngle,
    torsoAngle,
  };
};

// Import helper functions from angle calculator
function calculateHipAngle(landmarks: PoseLandmark[]): number {
  const hip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const shoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const ankle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  
  if (hip && shoulder && ankle) {
    return calculateAngle(shoulder, hip, ankle);
  }
  return 180;
}

function calculateTorsoAngle(shoulder: PoseLandmark, hip: PoseLandmark): number {
  if (!shoulder || !hip) return 0;
  // Approximate torso angle relative to vertical
  return (shoulder.y - hip.y) * 180 / Math.PI;
}