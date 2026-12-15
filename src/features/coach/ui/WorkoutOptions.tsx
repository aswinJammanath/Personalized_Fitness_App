import { useState } from 'react';
import type { UserProfile, WorkoutPlan } from '../../../types';
import { generateWorkoutOptions } from '../../../features/coach/engine/recommendationEngine';

/**
 * Props for the WorkoutOptions component.
 */
export interface WorkoutOptionsProps {
  /** User profile used to generate workout options. */
  profile: UserProfile;
  /** Called whenever a workout option is selected. */
  onSelectPlan?: (plan: WorkoutPlan) => void;
  /** Called when the user starts the selected workout. */
  onStartWorkout?: (plan: WorkoutPlan) => void;
}

/**
 * State for a single workout option.
 */
interface WorkoutOptionState {
  id: string;
  title: string;
  selected: boolean;
  estimatedDuration: number;
}

/**
 * Renders 3 interactive workout options generated from the user's profile.
 * Users can select one option to proceed with that workout plan.
 */
export function WorkoutOptions({
  profile,
  onSelectPlan,
  onStartWorkout,
}: WorkoutOptionsProps): React.ReactElement {
  if (!profile) {
    throw new Error('WorkoutOptions: profile is required');
  }

  if (profile.duration <= 0) {
    throw new Error('WorkoutOptions: duration must be positive');
  }

  if (profile.equipment.length === 0) {
    throw new Error('WorkoutOptions: at least one equipment item must be specified');
  }

  const options = generateWorkoutOptions(profile);

  const [selectedId, setSelectedId] = useState<string | null>(
    options.length > 0 ? options[0].id : null
  );

  if (options.length === 0) {
    return (
      <div
        role="alert"
        className="workout-options-empty bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-lg"
      >
        No workout options available. Please adjust your profile settings.
      </div>
    );
  }

  const optionData = options.map((plan): WorkoutOptionState => ({
    id: plan.id,
    title: plan.title ?? plan.name,
    selected: plan.id === selectedId,
    estimatedDuration: plan.totalDuration,
  }));

  const selectedPlan = options.find((plan) => plan.id === selectedId) ?? options[0];

  const selectById = (id: string) => {
    setSelectedId(id);
    const chosen = options.find((plan) => plan.id === id);
    if (chosen) {
      onSelectPlan?.(chosen);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const ids = optionData.map((option) => option.id);
    const currentIndex = ids.indexOf(selectedId ?? ids[0]);

    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % ids.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + ids.length) % ids.length;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      selectById(ids[nextIndex]);
    }
  };

  return (
    <section
      className="workout-options space-y-4"
      aria-label="Workout selection options"
    >
      <h2 className="workout-options__title text-xl font-semibold text-gray-900">
        Choose a Workout
      </h2>
      <div
        className="workout-options__grid grid gap-3 sm:grid-cols-3"
        role="radiogroup"
        aria-label="Workout options"
        onKeyDown={handleKeyDown}
      >
        {optionData.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`workout-option-btn text-left border rounded-lg p-4 transition-colors ${
              option.selected
                ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
            role="radio"
            aria-checked={option.selected}
            tabIndex={option.selected ? 0 : -1}
            onClick={() => selectById(option.id)}
          >
            <span className="workout-option-btn__title block font-medium text-gray-900">
              {option.title}
            </span>
            <span className="workout-option-btn__duration block text-sm text-gray-600 mt-1">
              {option.estimatedDuration} min
            </span>
          </button>
        ))}
      </div>

      {selectedPlan && (
        <div className="bg-white border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-gray-900">
                {selectedPlan.title ?? selectedPlan.name}
              </h3>
              {selectedPlan.description && (
                <p className="text-sm text-gray-600">{selectedPlan.description}</p>
              )}
            </div>
            {selectedPlan.estimatedCalories != null && (
              <span className="text-xs font-medium bg-gray-100 text-gray-700 px-2.5 py-1 rounded">
                ~{selectedPlan.estimatedCalories} kcal
              </span>
            )}
          </div>

          {selectedPlan.exercises && selectedPlan.exercises.length > 0 && (
            <ul className="divide-y text-sm">
              {selectedPlan.exercises.map((exercise) => (
                <li key={exercise.id} className="py-2 flex justify-between items-center gap-4">
                  <div>
                    <p className="font-medium text-gray-900">{exercise.name}</p>
                    <p className="text-xs text-gray-500">{exercise.formTip}</p>
                  </div>
                  <span className="text-xs font-mono text-gray-700 whitespace-nowrap">
                    {exercise.sets} x {exercise.reps} ({exercise.restSeconds}s rest)
                  </span>
                </li>
              ))}
            </ul>
          )}

          {onStartWorkout && (
            <button
              type="button"
              onClick={() => onStartWorkout(selectedPlan)}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 px-4 rounded"
            >
              Start Selected Workout
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Default exports for testing and composition.
 */
export default WorkoutOptions;
