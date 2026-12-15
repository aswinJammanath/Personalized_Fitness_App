import { Exercise } from '../types/fitness';

export const EXERCISES: Exercise[] = [
  {
    id: 'pushups',
    name: 'Push-ups',
    targetMuscleGroups: ['chest', 'triceps', 'shoulders'],
    equipmentNeeded: ['bodyweight'],
    formTips: ['Keep back straight', 'Lower chest to floor'],
  },
  {
    id: 'squats',
    name: 'Squats',
    targetMuscleGroups: ['quads', 'glutes'],
    equipmentNeeded: ['bodyweight'],
    formTips: ['Keep heels down', 'Chest up'],
  },
  {
    id: 'dumbbell_press',
    name: 'Dumbbell Press',
    targetMuscleGroups: ['chest', 'triceps'],
    equipmentNeeded: ['dumbbells'],
    formTips: ['Control the weight', 'Full range of motion'],
  },
  {
    id: 'barbell_deadlift',
    name: 'Barbell Deadlift',
    targetMuscleGroups: ['back', 'glutes', 'hamstrings'],
    equipmentNeeded: ['barbell'],
    formTips: ['Keep back neutral', 'Lift with legs'],
  },
  {
    id: 'plank',
    name: 'Plank',
    targetMuscleGroups: ['core'],
    equipmentNeeded: ['bodyweight'],
    formTips: ['Keep body in straight line', 'Engage core'],
  }
];
