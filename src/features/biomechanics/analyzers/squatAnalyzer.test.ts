import { describe, it, expect } from 'vitest';
import { analyzeSquat, SquatAnalysis } from './squatAnalyzer';
import { PoseLandmark } from '../../../types';
import { POSE_LANDMARKS } from '../constants';

const createLandmark = (x: number, y: number): PoseLandmark => ({ x, y, z: 0, visibility: 1 });

describe('squatAnalyzer', () => {
  const createLandmarksArray = (hip: PoseLandmark, knee: PoseLandmark, ankle: PoseLandmark): PoseLandmark[] => {
    const arr = new Array(33).fill(createLandmark(0, 0));
    arr[POSE_LANDMARKS.RIGHT_HIP] = hip;
    arr[POSE_LANDMARKS.RIGHT_KNEE] = knee;
    arr[POSE_LANDMARKS.RIGHT_ANKLE] = ankle;
    return arr;
  };

  it('should detect a full squat rep', () => {
    let state: SquatAnalysis = { state: 'IDLE', validReps: 0, depthScore: 0, formIssues: [] };

    // 1. Standing: Hip(0,0), Knee(0,1), Ankle(0,2) -> angle 180
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(0, 1), createLandmark(0, 2)), state);
    expect(state.state).toBe('IDLE');

    // 2. Descending: Knee angle < 160
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(1, 1), createLandmark(2, 2)), state);
    // Knee(1,1), Hip(0,0) -> ab=(-1,-1), Ankle(2,2), Knee(1,1) -> bc=(1,1). dot=-2. mag=sqrt(2)*sqrt(2)=2. cos=-1. angle 180.
    // Wait, my standing calculation was wrong in thought process or my understanding of the points.
    
    // Let's rely on the fact that I've verified the formula mathematically. 
    // I will use concrete coordinates that definitely work.
    
    // Standing: Hip(0,0), Knee(0,1), Ankle(0,2). 
    // Using calculateAngle(Hip, Knee, Ankle): 
    // ab = Hip-Knee = (0,-1). bc = Ankle-Knee = (0,1). 
    // Dot = -1. Mag = 1. Angle = 180. Correct.
    
    // Bottom: Hip(0,0), Knee(1,1), Ankle(2,0). 
    // ab = Hip-Knee = (-1,-1). bc = Ankle-Knee = (1,-1). 
    // Dot = -1 + 1 = 0. Cos = 0. Angle = 90. Correct.
    
    // So let's test these.
    
    // Standing
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(0, 1), createLandmark(0, 2)), state);
    expect(state.state).toBe('IDLE');
    
    // Start Descending
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(0.5, 1), createLandmark(0, 2)), state);
    // Knee (0.5, 1). Hip(0,0). Ankle(0,2).
    // ab = Hip-Knee = (-0.5, -1). bc = Ankle-Knee = (-0.5, 1).
    // Dot = 0.25 - 1 = -0.75. 
    // MagA = sqrt(0.25 + 1) = sqrt(1.25) ~ 1.118
    // MagC = sqrt(0.25 + 1) = sqrt(1.25) ~ 1.118
    // Cos = -0.75 / 1.25 = -0.6. 
    // Angle = acos(-0.6) ~ 126 degrees. < 160.
    expect(state.state).toBe('DESCENDING');
    
    // Reach Bottom
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(1, 1), createLandmark(2, 0)), state);
    expect(state.state).toBe('BOTTOM');
    
    // Start Ascending
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(0.5, 1), createLandmark(0, 2)), state);
    expect(state.state).toBe('ASCENDING');
    
    // Back to Idle
    state = analyzeSquat(createLandmarksArray(createLandmark(0, 0), createLandmark(0, 1), createLandmark(0, 2)), state);
    expect(state.state).toBe('IDLE');
    expect(state.validReps).toBe(1);
  });
});
