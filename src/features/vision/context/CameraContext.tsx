import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import type { CameraContextValue, CameraState } from '../types';

const CameraContext = createContext<CameraContextValue | null>(null);

interface CameraProviderProps {
  children: React.ReactNode;
  targetLatencyMs?: number;
}

export const CameraProvider: React.FC<CameraProviderProps> = ({
  children,
  targetLatencyMs = 50,
}) => {
  const [state, setState] = useState<CameraState>({
    hasPermission: false,
    isActive: false,
  });
  const [latencyMs, setLatencyMs] = useState(targetLatencyMs);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const latencyHistoryRef = useRef<number[]>([]);

  // Calculate adaptive latency based on actual performance
  const _updateLatency = useCallback((frameTime: number) => {
    latencyHistoryRef.current.push(frameTime);
    if (latencyHistoryRef.current.length > 30) {
      latencyHistoryRef.current.shift();
    }
    const avg = latencyHistoryRef.current.reduce((a, b) => a + b, 0) / latencyHistoryRef.current.length;
    setLatencyMs(Math.max(16, Math.min(100, Math.round(avg * 1.2))));
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setState(prev => ({ ...prev, hasPermission: true, error: undefined }));
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Camera permission denied';
      setState(prev => ({ ...prev, hasPermission: false, error: errorMessage }));
      return false;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!streamRef.current) {
      const hasPermission = await requestPermission();
      if (!hasPermission) return;
    }

    try {
      if (videoRef.current && streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        await videoRef.current.play();
        setState(prev => ({ ...prev, isActive: true, videoElement: videoRef.current! }));
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start camera';
      setState(prev => ({ ...prev, isActive: false, error: errorMessage }));
    }
  }, [requestPermission]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setState(prev => ({ ...prev, isActive: false, videoElement: undefined }));
  }, []);

  const toggleCamera = useCallback(async () => {
    if (state.isActive) {
      stopCamera();
    } else {
      await startCamera();
    }
  }, [state.isActive, startCamera, stopCamera]);

  // Expose video element ref for external use
  const getVideoElement = useCallback(() => videoRef.current, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const value: CameraContextValue = {
    ...state,
    latencyMs,
    requestPermission,
    startCamera,
    stopCamera,
    toggleCamera,
    getVideoElement,
  };

  return (
    <CameraContext.Provider value={value}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scaleX(-1)', // Mirror for selfie view
        }}
      />
      {children}
    </CameraContext.Provider>
  );
};

export const useCamera = (): CameraContextValue => {
  const context = useContext(CameraContext);
  if (!context) {
    throw new Error('useCamera must be used within a CameraProvider');
  }
  return context;
};