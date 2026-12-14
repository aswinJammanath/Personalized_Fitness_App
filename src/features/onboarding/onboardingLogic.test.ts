import { describe, it, expect } from 'vitest';
import { validateProfile, createProfile } from './onboardingLogic';
import { UserProfile } from '../../types';

describe('onboardingLogic', () => {
  describe('validateProfile', () => {
    it('should return errors for empty profile', () => {
      const errors = validateProfile({});
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should return no errors for complete profile', () => {
      const profile: Partial<UserProfile> = {
        goal: 'fat_loss',
        experience: 'beginner',
        equipment: ['bodyweight'],
        duration: 30,
        injuries: ['none']
      };
      const errors = validateProfile(profile);
      expect(errors.length).toBe(0);
    });
  });

  describe('createProfile', () => {
    it('should create a valid profile object', () => {
      const data = {
        goal: 'fat_loss' as 'fat_loss',
        experience: 'beginner' as 'beginner',
        equipment: ['bodyweight'] as ('bodyweight' | 'dumbbells' | 'barbell' | 'resistance_bands' | 'full_gym')[],
        duration: 30 as 15 | 30 | 45 | 60,
        injuries: ['none'] as ('knee' | 'lower_back' | 'shoulder' | 'none')[],
      };
      const profile = createProfile(data);
      expect(profile.id).toBeDefined();
      expect(profile.createdAt).toBeInstanceOf(Date);
      expect(profile.goal).toBe(data.goal);
    });
  });
});
