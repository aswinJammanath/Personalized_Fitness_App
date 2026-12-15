import { describe, it, expect } from 'vitest';
import { analyzeExercisePosition } from './positionCoach';
import type { PoseLandmark } from '../../../types';
import type { SquatAnalysis } from './squatAnalyzer';

const makeLm = (x: number, y: number, visibility = 1): PoseLandmark => ({
  x,
  y,
  z: 0,
  visibility,
});

const emptyPose = (): PoseLandmark[] =>
  Array.from({ length: 33 }, () => makeLm(0.5, 0.5, 1));

describe('analyzeExercisePosition', () => {
  const initial: SquatAnalysis = {
    state: 'IDLE',
    validReps: 0,
    depthScore: 0,
    formIssues: [],
  };

  it('asks user to step back when key landmarks are not visible', () => {
    const pose = emptyPose();
    pose[12] = makeLm(0.5, 0.2, 0.1);
    const result = analyzeExercisePosition(pose, 'Squats', initial);

    expect(result.positionCue?.key).toBe('visibility');
    expect(result.positionCue?.severity).toBe('correction');
  });

  it('counts push-up reps using elbow angle and gives depth guidance', () => {
    const pose = emptyPose();
    // Extended arms: shoulder (0.5,0.2), elbow (0.5,0.4), wrist (0.5,0.6) -> 180 deg
    pose[12] = makeLm(0.5, 0.2);
    pose[14] = makeLm(0.5, 0.4);
    pose[16] = makeLm(0.5, 0.6);
    pose[24] = makeLm(0.5, 0.5);
    pose[26] = makeLm(0.5, 0.8);

    let state = analyzeExercisePosition(pose, 'Push-ups', initial);
    expect(state.state).toBe('IDLE');

    // Descending: elbow bent ~126 deg
    pose[14] = makeLm(0.6, 0.4);
    state = analyzeExercisePosition(pose, 'Push-ups', state);
    expect(state.state).toBe('DESCENDING');

    // Bottom: elbow bent 90 deg -> shoulder(0.5,0.2), elbow(0.7,0.4), wrist(0.5,0.6)
    pose[14] = makeLm(0.7, 0.4);
    state = analyzeExercisePosition(pose, 'Push-ups', state);
    expect(state.state).toBe('BOTTOM');
    expect(state.positionCue?.key).toBe('press_up');

    // Ascending
    pose[14] = makeLm(0.6, 0.4);
    state = analyzeExercisePosition(pose, 'Push-ups', state);
    expect(state.state).toBe('ASCENDING');

    // Back to extended
    pose[14] = makeLm(0.5, 0.4);
    state = analyzeExercisePosition(pose, 'Push-ups', state);
    expect(state.state).toBe('IDLE');
    expect(state.validReps).toBe(1);
  });
});
