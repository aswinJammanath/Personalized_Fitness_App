import React, { useState } from 'react';
import type {
  GoalType,
  ExperienceLevel,
  EquipmentType,
  InjuryConstraint,
  SessionDuration,
  UserProfile,
} from '../../types';
import { validateProfile, createProfile } from './onboardingLogic';
import { userProfileRepository } from '../../services/storage/userProfileRepository';

export interface OnboardingFormProps {
  initialProfile?: UserProfile | null;
  onComplete?: (profile: UserProfile) => void;
}

const GOAL_OPTIONS: { value: GoalType; label: string; hint: string }[] = [
  { value: 'fat_loss', label: 'Fat Loss', hint: 'Burn calories & condition' },
  { value: 'hypertrophy', label: 'Hypertrophy', hint: 'Build lean muscle volume' },
  { value: 'strength', label: 'Strength', hint: 'Increase raw power' },
  { value: 'mobility', label: 'Mobility', hint: 'Move smoothly & recover' },
];

const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const EQUIPMENT_OPTIONS: { value: EquipmentType; label: string }[] = [
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'dumbbells', label: 'Dumbbells' },
  { value: 'barbell', label: 'Barbell' },
  { value: 'resistance_bands', label: 'Resistance Bands' },
  { value: 'full_gym', label: 'Full Gym' },
];

const DURATION_OPTIONS: SessionDuration[] = [15, 30, 45, 60];

const INJURY_OPTIONS: { value: InjuryConstraint; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'knee', label: 'Knee' },
  { value: 'lower_back', label: 'Lower Back' },
  { value: 'shoulder', label: 'Shoulder' },
];

export const OnboardingForm: React.FC<OnboardingFormProps> = ({
  initialProfile,
  onComplete,
}) => {
  const [goal, setGoal] = useState<GoalType>(initialProfile?.goal ?? 'fat_loss');
  const [experience, setExperience] = useState<ExperienceLevel>(
    initialProfile?.experience ?? 'beginner'
  );
  const [equipment, setEquipment] = useState<EquipmentType[]>(
    initialProfile?.equipment ?? ['bodyweight']
  );
  const [duration, setDuration] = useState<SessionDuration>(
    initialProfile?.duration ?? 30
  );
  const [injuries, setInjuries] = useState<InjuryConstraint[]>(
    initialProfile?.injuries ?? ['none']
  );
  const [errors, setErrors] = useState<string[]>([]);

  const toggleEquipment = (item: EquipmentType) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((eq) => eq !== item) : [...prev, item]
    );
  };

  const toggleInjury = (item: InjuryConstraint) => {
    if (item === 'none') {
      setInjuries(['none']);
      return;
    }
    setInjuries((prev) => {
      const withoutNone = prev.filter((inj) => inj !== 'none');
      if (withoutNone.includes(item)) {
        const next = withoutNone.filter((inj) => inj !== item);
        return next.length > 0 ? next : ['none'];
      }
      return [...withoutNone, item];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const profileData = { goal, experience, equipment, duration, injuries };
    const validationErrors = validateProfile(profileData);

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    const newProfile = createProfile(profileData);
    userProfileRepository.saveProfile(newProfile);

    if (onComplete) {
      onComplete(newProfile);
    } else {
      window.location.reload();
    }
  };

  const pillStyle = (selected: boolean) => ({
    backgroundColor: selected ? 'var(--accent-soft)' : 'var(--surface-2)',
    color: selected ? 'var(--accent)' : 'var(--fg)',
    border: `1px solid ${selected ? 'var(--accent)' : 'var(--hair)'}`,
  });

  return (
    <form onSubmit={handleSubmit} className="surface-card p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Your Fitness Profile</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--fg-2)' }}>
          Tap to customize your goals, gear, and joint safety filters.
        </p>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="p-3 rounded-xl text-sm"
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid var(--danger)',
            color: 'var(--danger)',
          }}
        >
          {errors.map((err) => (
            <p key={err}>{err}</p>
          ))}
        </div>
      )}

      {/* Goal */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Primary Goal</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {GOAL_OPTIONS.map((option) => {
            const selected = goal === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setGoal(option.value)}
                className="text-left p-3.5 rounded-xl transition-colors"
                style={pillStyle(selected)}
              >
                <span className="block font-semibold text-sm">{option.label}</span>
                <span className="block text-xs mt-0.5" style={{ color: 'var(--fg-2)' }}>
                  {option.hint}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Experience */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Experience Level</legend>
        <div className="grid grid-cols-3 gap-2">
          {EXPERIENCE_OPTIONS.map((option) => {
            const selected = experience === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setExperience(option.value)}
                className="py-2.5 px-3 rounded-full text-sm font-medium transition-colors"
                style={pillStyle(selected)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Equipment */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Available Equipment</legend>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_OPTIONS.map((option) => {
            const selected = equipment.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleEquipment(option.value)}
                className="py-2 px-4 rounded-full text-sm font-medium transition-colors"
                style={pillStyle(selected)}
              >
                {selected ? '✓ ' : ''}
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Duration */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Session Duration</legend>
        <div className="grid grid-cols-4 gap-2">
          {DURATION_OPTIONS.map((mins) => {
            const selected = duration === mins;
            return (
              <button
                key={mins}
                type="button"
                aria-pressed={selected}
                onClick={() => setDuration(mins)}
                className="py-2.5 rounded-full text-sm font-medium tabular-nums transition-colors"
                style={pillStyle(selected)}
              >
                {mins} min
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Injuries */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Joint / Injury Constraints</legend>
        <div className="flex flex-wrap gap-2">
          {INJURY_OPTIONS.map((option) => {
            const selected = injuries.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleInjury(option.value)}
                className="py-2 px-4 rounded-full text-sm font-medium transition-colors"
                style={pillStyle(selected)}
              >
                {selected ? '✓ ' : ''}
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <button type="submit" className="btn-accent w-full py-3 px-6 text-sm">
        Complete Setup
      </button>
    </form>
  );
};
