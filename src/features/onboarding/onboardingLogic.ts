import { UserProfile } from '../../types';

export const validateProfile = (profile: Partial<UserProfile>): string[] => {
  const errors: string[] = [];
  
  if (!profile.goal) errors.push('Goal is required');
  if (!profile.experience) errors.push('Experience level is required');
  if (!profile.equipment || profile.equipment.length === 0) errors.push('At least one piece of equipment is required');
  if (!profile.duration) errors.push('Session duration is required');
  
  return errors;
};

export const createProfile = (data: Omit<UserProfile, 'id' | 'createdAt'>): UserProfile => {
  return {
    ...data,
    id: crypto.randomUUID(),
    createdAt: new Date(),
  };
};
