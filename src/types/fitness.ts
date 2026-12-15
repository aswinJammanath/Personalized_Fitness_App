export type Goal = 'fat_loss' | 'hypertrophy' | 'strength' | 'mobility';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'bodyweight' | 'dumbbells' | 'barbell' | 'resistance_bands' | 'full_gym';
export type JointConstraint = 'knee' | 'lower_back' | 'shoulder' | 'none';

export interface UserProfile {
  goal: Goal;
  experienceLevel: ExperienceLevel;
  equipment: Equipment[];
  sessionDuration: number; // in minutes
  constraints: JointConstraint[];
}

export interface Exercise {
  id: string;
  name: string;
  targetMuscleGroups: string[];
  equipmentNeeded: Equipment[];
  formTips: string[];
  sets?: number;
  reps?: string;
}

export interface WorkoutPlan {
  id: string;
  title: string;
  exercises: { exercise: Exercise; sets: number; reps: string }[];
  estimatedDuration: number;
}
