// Core domain types for Personalized Fitness App

export type GoalType = 'fat_loss' | 'hypertrophy' | 'strength' | 'mobility'
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced'
export type EquipmentType = 'bodyweight' | 'dumbbells' | 'barbell' | 'resistance_bands' | 'full_gym'
export type InjuryConstraint = 'knee' | 'lower_back' | 'shoulder' | 'none'
export type SessionDuration = 15 | 30 | 45 | 60

export type WorkoutOptionType = 'balanced' | 'express' | 'hiit' | 'low_impact'

export interface UserProfile {
  id: string
  goal: GoalType
  experience: ExperienceLevel
  equipment: EquipmentType[]
  duration: SessionDuration
  injuries: InjuryConstraint[]
  createdAt: Date
}

export interface Exercise {
  id: string
  name: string
  muscleGroups: string[]
  equipment: EquipmentType[]
  sets: number
  reps: number | string // number for timed exercises
  restSeconds: number
  formTip: string
  difficulty: number // 1-5 scale
  alternateForId?: string // if this is an alternative for another exercise
}

export interface WorkoutPlan {
  id: string
  name: WorkoutOptionType
  title?: string
  exercises: Exercise[]
  totalDuration: number
  estimatedCalories: number
  effortLevel: number // 1-5 scale
  description: string
}

export interface PoseLandmark {
  x: number // 0-1 normalized
  y: number // 0-1 normalized
  z: number
  visibility?: number
}

export interface FormAnalysis {
  exerciseId: string
  formScore: number // 0-100
  flaggedIssues: FormIssue[]
  validReps: number
  totalReps: number
}

export interface FormIssue {
  type: string
  description: string
  confidence: number
  message: string
}

export type SessionState = 'idle' | 'active' | 'paused' | 'completed' | 'stopped'

export interface WorkoutSessionLog {
  id: string
  workoutPlanId: string
  startTime: Date
  endTime?: Date
  state: SessionState
  currentExerciseIndex: number
  currentSet: number
  completedExercises: Set<string>
  restTimerRunning: boolean
  restTimerStartTime?: number
  remainingRestSeconds?: number
}

export type AudioMode = 'voice_chimes' | 'chimes_only' | 'muted'

export interface CameraStatus {
  available: boolean
  permission: 'granted' | 'denied' | 'prompt'
  error?: string
}