import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AudioCoachService } from './audioCoach';

describe('AudioCoachService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('persists and retrieves user audio mode preference', () => {
    const coach = new AudioCoachService();
    expect(coach.getAudioMode()).toBe('voice_chimes');

    coach.setAudioMode('muted');
    expect(coach.getAudioMode()).toBe('muted');

    coach.setAudioMode('chimes_only');
    expect(coach.getAudioMode()).toBe('chimes_only');
  });

  it('enforces a 4-second cooldown per form cue and respects muted mode', () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      text: string;
      rate = 1;
      pitch = 1;
      constructor(text: string) {
        this.text = text;
      }
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak, cancel },
    });

    const coach = new AudioCoachService();

    // Muted never speaks
    expect(coach.announceFormCue('chest_up', 'Chest up', 'muted', 1000)).toBe(false);
    expect(speak).not.toHaveBeenCalled();

    // First cue at t=1000 speaks
    expect(coach.announceFormCue('chest_up', 'Chest up', 'voice_chimes', 1000)).toBe(true);
    expect(speak).toHaveBeenCalledTimes(1);

    // Within 4 seconds -> suppressed
    expect(coach.announceFormCue('chest_up', 'Chest up', 'voice_chimes', 3500)).toBe(false);
    expect(speak).toHaveBeenCalledTimes(1);

    // After 4 seconds -> speaks again
    expect(coach.announceFormCue('chest_up', 'Chest up', 'voice_chimes', 5500)).toBe(true);
    expect(speak).toHaveBeenCalledTimes(2);
  });

  it('triggers a priority stop announcement when target reps are reached', () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      text: string;
      rate = 1;
      pitch = 1;
      constructor(text: string) {
        this.text = text;
      }
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak, cancel },
    });

    const coach = new AudioCoachService();
    const spyAlert = vi.spyOn(coach, 'playTargetReachedAlert').mockImplementation(() => undefined);

    coach.announceRep(10, 10, 'voice_chimes');

    expect(spyAlert).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
  });
});
