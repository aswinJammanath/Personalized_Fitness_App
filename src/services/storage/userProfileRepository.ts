import { UserProfile } from '../../types';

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
      // Basic validation could be added here
      return {
        ...parsed,
        createdAt: new Date(parsed.createdAt),
      };
    } catch (e) {
      console.error('Failed to parse user profile', e);
      return null;
    }
  },

  hasProfile: (): boolean => {
    return localStorage.getItem(STORAGE_KEY) !== null;
  }
};
