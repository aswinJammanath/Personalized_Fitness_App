import { useState } from 'react';
import type { Exercise, UserProfile, WorkoutPlan } from '../../../types';
import { generateWorkoutOptions } from '../../../features/coach/engine/recommendationEngine';
import { MuscleMapSvg } from '../../analytics/MuscleMapSvg';
import {
  fetchWgerExerciseGuide,
  type WgerExerciseGuide,
} from '../services/wgerExerciseService';

export interface WorkoutOptionsProps {
  /** User profile used to generate workout options. */
  profile: UserProfile;
  /** Called whenever a workout option is selected. */
  onSelectPlan?: (plan: WorkoutPlan) => void;
  /** Called when the user starts the selected workout. */
  onStartWorkout?: (plan: WorkoutPlan) => void;
}

interface WorkoutOptionState {
  id: string;
  title: string;
  selected: boolean;
  estimatedDuration: number;
}

/**
 * Renders 3 interactive workout options generated from the user's profile,
 * with muscle-map preview and an interactive exercise learning guide.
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
  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);
  const [wgerGuide, setWgerGuide] = useState<WgerExerciseGuide | null>(null);
  const [loadingGuide, setLoadingGuide] = useState(false);

  if (options.length === 0) {
    return (
      <div
        role="alert"
        className="workout-options-empty surface-card p-5 text-sm"
        style={{ borderColor: 'var(--warn)', color: 'var(--warn)' }}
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
  const selectedExercises = selectedPlan?.exercises ?? [];
  const targetMuscles = Array.from(
    new Set(selectedExercises.flatMap((ex) => ex.muscleGroups ?? []))
  );

  const selectById = (id: string) => {
    setSelectedId(id);
    const chosen = options.find((plan) => plan.id === id);
    if (chosen) {
      onSelectPlan?.(chosen);
    }
  };

  const handleOpenGuide = async (exercise: Exercise) => {
    setGuideExercise(exercise);
    setWgerGuide(null);
    setLoadingGuide(true);
    const guide = await fetchWgerExerciseGuide(exercise.name);
    setWgerGuide(guide);
    setLoadingGuide(false);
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
      className="workout-options space-y-5"
      aria-label="Workout selection options"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="workout-options__title text-2xl font-bold tracking-tight">
            Choose a Workout
          </h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--fg-2)' }}>
            Tailored to your equipment and joint constraints.
          </p>
        </div>
      </div>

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
            className="workout-option-btn text-left p-4 rounded-2xl transition-all"
            style={{
              backgroundColor: option.selected ? 'var(--accent-soft)' : 'var(--surface)',
              border: `1px solid ${option.selected ? 'var(--accent)' : 'var(--hair)'}`,
            }}
            role="radio"
            aria-checked={option.selected}
            tabIndex={option.selected ? 0 : -1}
            onClick={() => selectById(option.id)}
          >
            <span className="workout-option-btn__title block font-semibold text-base">
              {option.title}
            </span>
            <span
              className="workout-option-btn__duration block text-xs tabular-nums mt-1"
              style={{ color: option.selected ? 'var(--accent)' : 'var(--fg-2)' }}
            >
              {option.estimatedDuration} min
            </span>
          </button>
        ))}
      </div>

      {selectedPlan && (
        <div className="surface-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 flex-1 min-w-[200px]">
              <h3 className="text-lg font-bold">
                {selectedPlan.title ?? selectedPlan.name}
              </h3>
              {selectedPlan.description && (
                <p className="text-sm" style={{ color: 'var(--fg-2)' }}>
                  {selectedPlan.description}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                {selectedPlan.estimatedCalories != null && (
                  <span
                    className="text-xs font-medium px-2.5 py-1 rounded-full tabular-nums"
                    style={{
                      backgroundColor: 'var(--surface-2)',
                      color: 'var(--fg-2)',
                      border: '1px solid var(--hair-soft)',
                    }}
                  >
                    ~{selectedPlan.estimatedCalories} kcal
                  </span>
                )}
                {targetMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    className="text-xs font-medium px-2.5 py-1 rounded-full capitalize"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    {muscle}
                  </span>
                ))}
              </div>
            </div>

            {targetMuscles.length > 0 && (
              <div className="surface-elevated p-2">
                <MuscleMapSvg highlightedMuscles={targetMuscles} compact />
              </div>
            )}
          </div>

          {selectedExercises.length > 0 && (
            <ul className="divide-y" style={{ borderColor: 'var(--hair-soft)' }}>
              {selectedExercises.map((exercise, index) => (
                <li
                  key={exercise.id}
                  className="py-3 flex flex-wrap justify-between items-center gap-3"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center tabular-nums shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--surface-2)',
                        color: 'var(--fg-2)',
                      }}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-sm">{exercise.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--fg-3)' }}>
                        {exercise.formTip}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs font-mono tabular-nums"
                      style={{ color: 'var(--fg-2)' }}
                    >
                      {exercise.sets} x {exercise.reps} ({exercise.restSeconds}s)
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleOpenGuide(exercise)}
                      className="btn-ghost px-2.5 py-1 text-xs"
                      aria-label={`Learn ${exercise.name}`}
                    >
                      ⓘ Guide
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {onStartWorkout && (
            <button
              type="button"
              onClick={() => onStartWorkout(selectedPlan)}
              className="btn-accent w-full py-3 px-6 text-sm"
            >
              Start Selected Workout
            </button>
          )}
        </div>
      )}

      {/* Exercise Learning Guide Modal */}
      {guideExercise && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${guideExercise.name} exercise guide`}
          className="surface-card p-5 space-y-3"
          style={{ borderColor: 'var(--accent)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold">{guideExercise.name} — Form Guide</h4>
            <button
              type="button"
              onClick={() => setGuideExercise(null)}
              className="btn-ghost px-3 py-1 text-xs"
            >
              Close
            </button>
          </div>
          <p className="text-sm" style={{ color: 'var(--fg-2)' }}>
            <strong>Form Cue:</strong> {guideExercise.formTip}
          </p>
          <p className="text-xs" style={{ color: 'var(--fg-3)' }}>
            Target muscles: {guideExercise.muscleGroups.join(', ')} •{' '}
            {guideExercise.sets} sets × {guideExercise.reps} reps • Rest{' '}
            {guideExercise.restSeconds}s
          </p>

          {loadingGuide && (
            <p className="text-xs" style={{ color: 'var(--fg-3)' }}>
              Fetching exercise details from wger.de...
            </p>
          )}

          {wgerGuide && (
            <div className="surface-elevated p-3 space-y-2">
              {wgerGuide.imageUrl && (
                <img
                  src={wgerGuide.imageUrl}
                  alt={wgerGuide.name}
                  className="max-h-40 rounded-lg object-contain bg-white p-2"
                />
              )}
              {wgerGuide.description && (
                <p className="text-xs leading-relaxed" style={{ color: 'var(--fg-2)' }}>
                  {wgerGuide.description}
                </p>
              )}
              <p className="text-[11px]" style={{ color: 'var(--fg-3)' }}>
                Source:{' '}
                <a
                  href={wgerGuide.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  wger.de (CC-BY-SA 3.0)
                </a>
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default WorkoutOptions;
