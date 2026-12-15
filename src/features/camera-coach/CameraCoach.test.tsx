import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { CameraCoach } from './CameraCoach';

const mockClose = vi.fn();
const mockDetectForVideo = vi.fn(() => ({ landmarks: [] }));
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

describe('CameraCoach', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('displays an error alert if PoseLandmarker fails to initialize', async () => {
    mockCreateFromOptions.mockRejectedValueOnce(new Error('Network offline'));

    render(<CameraCoach exerciseName="Squats" />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Error: Network offline');
    });
  });
});
