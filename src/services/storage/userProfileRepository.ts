import type { UserProfile } from '../../types';

const STORAGE_KEY = 'fitness_user_profile';

export const userProfileRepository = {
  saveProfile: (profile: UserProfile): void => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  },

  getProfile: (): UserProfile | null => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;
    try {
      const parsed = JSON.parse(data);
      return {
        ...parsed,
        goal: parsed.goal || 'fat_loss',
        experience: parsed.experience || 'beginner',
        equipment: Array.isArray(parsed.equipment) && parsed.equipment.length > 0
          ? parsed.equipment
          : ['bodyweight'],
        duration: parsed.duration || parsed.sessionDuration || 30,
        injuries: Array.isArray(parsed.injuries)
          ? parsed.injuries
          : Array.isArray(parsed.constraints)
            ? parsed.constraints
            : ['none'],
        createdAt: parsed.createdAt ? new Date(parsed.createdAt) : new Date(),
      };
    } catch (e) {
      console.error('Failed to parse user profile', e);
      return null;
    }
  },

  hasProfile: (): boolean => {
    return localStorage.getItem(STORAGE_KEY) !== null;
  },
};
