import type { PoseLandmark } from '../../../types';
import { POSE_LANDMARKS } from '../constants';
import {
  calculateElbowAngle,
  calculateHipAngle,
  calculateTorsoAngle,
} from './angleCalculator';
import { analyzeSquat, type SquatAnalysis, type SquatState } from './squatAnalyzer';

export interface PositionCue {
  key: string;
  message: string;
  severity: 'info' | 'correction';
}

export interface ExercisePositionAnalysis extends SquatAnalysis {
  positionCue: PositionCue | null;
}

const isUpperBodyPress = (exerciseName: string): boolean =>
  /push-?up|press/i.test(exerciseName);

const isLowerBodySquatOrLunge = (exerciseName: string): boolean =>
  /squat|lunge/i.test(exerciseName);

const isVisible = (lm: PoseLandmark | undefined): boolean =>
  Boolean(lm && (lm.visibility ?? 1) >= 0.35);

export function analyzeExercisePosition(
  landmarks: PoseLandmark[],
  exerciseName: string,
  previousState: SquatAnalysis
): ExercisePositionAnalysis {
  if (landmarks.length < 29) {
    return {
      ...previousState,
      positionCue: {
        key: 'visibility',
        message: 'Step back so your full body is visible in the camera',
        severity: 'correction',
      },
    };
  }

  const rightShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const rightHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];
  const rightKnee = landmarks[POSE_LANDMARKS.RIGHT_KNEE];

  if (!isVisible(rightShoulder) || !isVisible(rightHip)) {
    return {
      ...previousState,
      positionCue: {
        key: 'visibility',
        message: 'Center yourself in frame with shoulders and hips visible',
        severity: 'correction',
      },
    };
  }

  if (isLowerBodySquatOrLunge(exerciseName)) {
    if (!isVisible(rightKnee)) {
      return {
        ...previousState,
        positionCue: {
          key: 'visibility_knees',
          message: 'Step back slightly so your knees and hips are visible',
          severity: 'correction',
        },
      };
    }

    const squat = analyzeSquat(landmarks, previousState);
    if (squat.formIssues.length > 0) {
      const firstIssue = squat.formIssues[0];
      const key = firstIssue.toLowerCase().includes('chest')
        ? 'chest_up'
        : firstIssue.toLowerCase().includes('knee')
          ? 'knees_out'
          : 'go_deeper';
      return {
        ...squat,
        positionCue: { key, message: firstIssue, severity: 'correction' },
      };
    }

    const phaseCue: Record<SquatState, PositionCue | null> = {
      IDLE: null,
      DESCENDING: {
        key: 'phase_descend',
        message: 'Lower hips smoothly with chest up',
        severity: 'info',
      },
      BOTTOM: {
        key: 'phase_bottom',
        message: 'Good depth — drive up through your heels',
        severity: 'info',
      },
      ASCENDING: null,
    };

    return {
      ...squat,
      positionCue: phaseCue[squat.state],
    };
  }

  if (isUpperBodyPress(exerciseName)) {
    const elbowAngle = calculateElbowAngle(landmarks, false) ?? calculateElbowAngle(landmarks, true);
    if (elbowAngle === null) {
      return {
        ...previousState,
        positionCue: {
          key: 'visibility_arms',
          message: 'Keep your shoulders, elbows, and wrists in view',
          severity: 'correction',
        },
      };
    }

    let nextState = previousState.state;
    let validReps = previousState.validReps;
    const formIssues: string[] = [];

    if (nextState === 'IDLE' && elbowAngle < 145) {
      nextState = 'DESCENDING';
    } else if (nextState === 'DESCENDING' && elbowAngle <= 95) {
      nextState = 'BOTTOM';
    } else if (nextState === 'BOTTOM' && elbowAngle > 120) {
      nextState = 'ASCENDING';
    } else if (nextState === 'ASCENDING' && elbowAngle > 155) {
      nextState = 'IDLE';
      validReps++;
    }

    const hipAngle = calculateHipAngle(landmarks, false);
    if (hipAngle !== null && hipAngle < 145 && /push-?up/i.test(exerciseName)) {
      formIssues.push('Keep hips level and brace your core');
    }

    return {
      state: nextState,
      validReps,
      depthScore: elbowAngle <= 95 ? 1 : Math.max(0, 1 - (elbowAngle - 95) / 85),
      formIssues,
      positionCue:
        formIssues.length > 0
          ? { key: 'hips_level', message: formIssues[0], severity: 'correction' }
          : nextState === 'BOTTOM'
            ? { key: 'press_up', message: 'Good depth — press up smoothly', severity: 'info' }
            : null,
    };
  }

  // General posture / plank / core alignment guidance
  const torsoAngle = calculateTorsoAngle(landmarks, false);
  if (torsoAngle !== null && Math.abs(torsoAngle) > 35 && /plank|superman|bridge/i.test(exerciseName)) {
    const hipAngle = calculateHipAngle(landmarks, false);
    if (hipAngle !== null && hipAngle < 145 && /plank/i.test(exerciseName)) {
      return {
        ...previousState,
        formIssues: ['Keep your body in a straight line — avoid sagging hips'],
        positionCue: {
          key: 'plank_line',
          message: 'Keep your body in a straight line and engage your core',
          severity: 'correction',
        },
      };
    }
  }

  return {
    ...previousState,
    formIssues: [],
    positionCue: {
      key: 'posture_good',
      message: 'Good alignment — move under control',
      severity: 'info',
    },
  };
}
