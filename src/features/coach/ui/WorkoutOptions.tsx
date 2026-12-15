import { useState } from 'react';
import { UserProfile } from '../../../types/fitness';
import { generateWorkoutOptions } from '../../../features/coach/engine/recommendationEngine';

/**
 * Props for the WorkoutOptions component.
 */
export interface WorkoutOptionsProps {
  /** User profile used to generate workout options. */
  profile: UserProfile;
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
 *
 * Complies with CALIBRATE.md:
 * - Strict typing, no `any`
 * - Input validation
 * - Small, atomic component
 * - Accessible controls with keyboard support (radiogroup + arrow keys)
 * - Responsive layout
 */
export function WorkoutOptions({ profile }: WorkoutOptionsProps): React.ReactElement {
  // Validate profile inputs
  if (!profile) {
    throw new Error('WorkoutOptions: profile is required');
  }

  if (profile.sessionDuration <= 0) {
    throw new Error('WorkoutOptions: sessionDuration must be positive');
  }

  if (profile.equipment.length === 0) {
    throw new Error('WorkoutOptions: at least one equipment item must be specified');
  }

  // Generate 3 workout options from the recommendation engine
  const options = generateWorkoutOptions(profile);

  // Track selected option id (default to first option when available).
  // Hook is called before any conditional return to satisfy the Rules of Hooks.
  const [selectedId, setSelectedId] = useState<string | null>(
    options.length > 0 ? options[0].id : null
  );

  if (options.length === 0) {
    return (
      <div role="alert" className="workout-options-empty">
        No workout options available. Please adjust your profile settings.
      </div>
    );
  }

  const optionData = options.map((plan): WorkoutOptionState => ({
    id: plan.id,
    title: plan.title,
    selected: plan.id === selectedId,
    estimatedDuration: plan.estimatedDuration,
  }));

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
      setSelectedId(ids[nextIndex]);
    }
  };

  return (
    <section className="workout-options" aria-label="Workout selection options">
      <h2 className="workout-options__title">Choose a Workout</h2>
      <div
        className="workout-options__grid"
        role="radiogroup"
        aria-label="Workout options"
        onKeyDown={handleKeyDown}
      >
        {optionData.map((option) => (
          <button
            key={option.id}
            type="button"
            className="workout-option-btn"
            role="radio"
            aria-checked={option.selected}
            tabIndex={option.selected ? 0 : -1}
            onClick={() => setSelectedId(option.id)}
          >
            <span className="workout-option-btn__title">{option.title}</span>
            <span className="workout-option-btn__duration">
              {option.estimatedDuration} min
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Default exports for testing and composition.
 */
export default WorkoutOptions;