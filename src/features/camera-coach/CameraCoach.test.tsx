import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { CameraCoach } from './CameraCoach';
import { audioCoach } from '../audio-coach/audioCoach';

const mockClose = vi.fn();
const mockDetectForVideo = vi.fn((): { landmarks: unknown[] } => ({ landmarks: [] }));
const mockCreateFromOptions = vi.fn(async (_wasm: unknown, _options: unknown) => ({
  detectForVideo: mockDetectForVideo,
  close: mockClose,
}));
const mockForVisionTasks = vi.fn(async (_basePath: string) => ({
  wasmLoaderPath: '/mediapipe/wasm/vision_wasm_internal.js',
  wasmBinaryPath: '/mediapipe/wasm/vision_wasm_internal.wasm',
}));

vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: {
    forVisionTasks: (...args: [string]) => mockForVisionTasks(...args),
  },
  PoseLandmarker: {
    createFromOptions: (...args: [unknown, unknown]) => mockCreateFromOptions(...args),
  },
}));

const makePose = (hipY: number, kneeX: number, kneeY: number, ankleX: number, ankleY: number) => {
  const arr = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
  arr[12] = { x: 0.5, y: 0.1, z: 0, visibility: 1 }; // shoulder
  arr[24] = { x: 0.5, y: hipY, z: 0, visibility: 1 }; // hip
  arr[26] = { x: kneeX, y: kneeY, z: 0, visibility: 1 }; // knee
  arr[28] = { x: ankleX, y: ankleY, z: 0, visibility: 1 }; // ankle
  return arr;
};

describe('CameraCoach', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    audioCoach.resetCooldowns();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop: vi.fn() }],
        })),
      },
    });
    HTMLMediaElement.prototype.play = vi.fn(async () => undefined);
  });

  it('initializes MediaPipe PoseLandmarker using local WASM fileset and valid model URL', async () => {
    render(<CameraCoach exerciseName="Squats" />);

    await waitFor(() => {
      expect(mockForVisionTasks).toHaveBeenCalledWith('/mediapipe/wasm');
      expect(mockCreateFromOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          wasmLoaderPath: expect.stringContaining('/mediapipe/wasm/'),
        }),
        expect.objectContaining({
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          },
          runningMode: 'VIDEO',
        })
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Ready')).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('allows user to switch sound prompt preferences', async () => {
    render(<CameraCoach exerciseName="Squats" targetReps={10} />);

    const mutedBtn = screen.getByRole('button', { name: 'Sound Off' });
    fireEvent.click(mutedBtn);
    expect(mutedBtn).toHaveAttribute('aria-pressed', 'true');
    expect(audioCoach.getAudioMode()).toBe('muted');

    const chimesBtn = screen.getByRole('button', { name: 'Chimes Only' });
    fireEvent.click(chimesBtn);
    expect(chimesBtn).toHaveAttribute('aria-pressed', 'true');
    expect(audioCoach.getAudioMode()).toBe('chimes_only');
  });

  it('triggers stop alert and audio announcement when target reps are reached', async () => {
    const announceRepSpy = vi.spyOn(audioCoach, 'announceRep').mockImplementation(() => undefined);
    const onTargetRepsReached = vi.fn();

    const standing = makePose(0.2, 0.5, 0.5, 0.5, 0.8);
    const descending = makePose(0.2, 0.65, 0.5, 0.5, 0.8);
    const bottom = makePose(0.2, 0.8, 0.5, 1.1, 0.2);

    const sequence = [standing, descending, bottom, descending, standing];
    let frameIdx = 0;
    mockDetectForVideo.mockImplementation(() => {
      const lm = sequence[Math.min(frameIdx, sequence.length - 1)];
      frameIdx++;
      return { landmarks: [lm] };
    });

    // Ensure video element reports ready dimensions in jsdom
    let rafCallback: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const { container } = render(
      <CameraCoach
        exerciseName="Squats"
        targetReps={1}
        currentSet={1}
        totalSets={3}
        onTargetRepsReached={onTargetRepsReached}
      />
    );

    const video = container.querySelector('video')!;
    Object.defineProperty(video, 'readyState', { value: 4, configurable: true });
    Object.defineProperty(video, 'videoWidth', { value: 640, configurable: true });
    Object.defineProperty(video, 'videoHeight', { value: 480, configurable: true });

    await waitFor(() => {
      expect(screen.getByText('Ready')).toBeInTheDocument();
    });

    // Step through 1 full squat rep via rAF ticks
    for (let i = 0; i < sequence.length; i++) {
      await act(async () => {
        rafCallback?.(100 + i * 20);
      });
    }

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Target reached (1/1)! Stop this set and rest.'
      );
    });
    expect(onTargetRepsReached).toHaveBeenCalledWith(1);
    expect(announceRepSpy).toHaveBeenCalledWith(1, 1, 'voice_chimes');
  });

  it('displays an error alert if PoseLandmarker fails to initialize', async () => {
    mockCreateFromOptions.mockRejectedValueOnce(new Error('Network offline'));

    render(<CameraCoach exerciseName="Squats" />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Error: Network offline');
    });
  });
});
