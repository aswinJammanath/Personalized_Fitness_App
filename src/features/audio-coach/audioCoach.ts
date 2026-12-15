import type { AudioMode } from '../../types';

const AUDIO_MODE_STORAGE_KEY = 'fitness_audio_mode';
const CUE_COOLDOWN_MS = 4000;

export class AudioCoachService {
  private lastCueTimestamps = new Map<string, number>();
  private lastSpeechTimestamp = -Infinity;
  private audioCtx: AudioContext | null = null;

  getAudioMode(): AudioMode {
    if (typeof localStorage === 'undefined') return 'voice_chimes';
    const saved = localStorage.getItem(AUDIO_MODE_STORAGE_KEY);
    if (saved === 'voice_chimes' || saved === 'chimes_only' || saved === 'muted') {
      return saved;
    }
    return 'voice_chimes';
  }

  setAudioMode(mode: AudioMode): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUDIO_MODE_STORAGE_KEY, mode);
    }
    if (mode !== 'voice_chimes' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => undefined);
    }
    return this.audioCtx;
  }

  playTone(frequency: number, durationSec: number, delaySec: number = 0): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.02);
    } catch {
      // Ignore AudioContext errors if browser blocks autoplay before gesture
    }
  }

  playRepChime(): void {
    this.playTone(523.25, 0.1, 0); // C5
    this.playTone(659.25, 0.14, 0.09); // E5
  }

  playTargetReachedAlert(): void {
    this.playTone(523.25, 0.12, 0); // C5
    this.playTone(659.25, 0.12, 0.12); // E5
    this.playTone(783.99, 0.28, 0.24); // G5
  }

  playCorrectionTone(): void {
    this.playTone(329.63, 0.18, 0); // E4 gentle alert
  }

  canTriggerCue(cueKey: string, now: number = Date.now(), cooldownMs: number = CUE_COOLDOWN_MS): boolean {
    const prev = this.lastCueTimestamps.get(cueKey);
    if (prev !== undefined && now - prev < cooldownMs) {
      return false;
    }
    this.lastCueTimestamps.set(cueKey, now);
    return true;
  }

  speakCue(
    cueKey: string,
    text: string,
    mode: AudioMode,
    options: { priority?: boolean; now?: number; cooldownMs?: number } = {}
  ): boolean {
    if (mode !== 'voice_chimes') return false;

    const now = options.now ?? Date.now();
    const cooldownMs = options.cooldownMs ?? CUE_COOLDOWN_MS;

    if (!this.canTriggerCue(cueKey, now, cooldownMs)) {
      return false;
    }

    // Prevent overlapping speech unless it's a high-priority stop alert
    if (!options.priority && now - this.lastSpeechTimestamp < 2200) {
      return false;
    }

    this.lastSpeechTimestamp = now;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }

    try {
      if (options.priority) {
        window.speechSynthesis.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  announceRep(repCount: number, targetReps: number | undefined, mode: AudioMode): void {
    if (mode === 'muted') return;

    if (targetReps && repCount >= targetReps) {
      this.playTargetReachedAlert();
      this.speakCue(
        'target_reached',
        `Target ${targetReps} reps reached. Stop your set and rest.`,
        mode,
        { priority: true, cooldownMs: 1500 }
      );
      return;
    }

    this.playRepChime();
    if (mode === 'voice_chimes') {
      this.speakCue(`rep_${repCount}`, `${repCount}`, mode, {
        priority: false,
        cooldownMs: 500,
      });
    }
  }

  announceFormCue(cueKey: string, message: string, mode: AudioMode, now: number = Date.now()): boolean {
    if (mode === 'muted') return false;

    if (mode === 'chimes_only') {
      if (!this.canTriggerCue(cueKey, now)) return false;
      this.playCorrectionTone();
      return true;
    }

    return this.speakCue(cueKey, message, mode, { now });
  }

  resetCooldowns(): void {
    this.lastCueTimestamps.clear();
    this.lastSpeechTimestamp = -Infinity;
  }
}

export const audioCoach = new AudioCoachService();
