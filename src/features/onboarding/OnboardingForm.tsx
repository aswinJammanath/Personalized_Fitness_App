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

  return (
    <form onSubmit={handleSubmit} className="bg-white border rounded-lg p-6 space-y-4 shadow-sm">
      <h2 className="text-xl font-semibold text-gray-900">Your Fitness Profile</h2>

      {errors.length > 0 && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">
          {errors.map((err) => (
            <p key={err}>{err}</p>
          ))}
        </div>
      )}

      {/* Goal Selector */}
      <div>
        <label htmlFor="onboarding-goal" className="block text-sm font-medium text-gray-700 mb-1">
          Goal
        </label>
        <select
          id="onboarding-goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value as GoalType)}
          className="border rounded p-2 w-full"
        >
          <option value="fat_loss">Fat Loss</option>
          <option value="hypertrophy">Hypertrophy</option>
          <option value="strength">Strength</option>
          <option value="mobility">Mobility</option>
        </select>
      </div>

      {/* Experience Selector */}
      <div>
        <label htmlFor="onboarding-experience" className="block text-sm font-medium text-gray-700 mb-1">
          Experience Level
        </label>
        <select
          id="onboarding-experience"
          value={experience}
          onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
          className="border rounded p-2 w-full"
        >
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {/* Equipment Selector */}
      <div>
        <label htmlFor="onboarding-equipment" className="block text-sm font-medium text-gray-700 mb-1">
          Equipment (Select multiple)
        </label>
        <select
          id="onboarding-equipment"
          multiple
          value={equipment}
          onChange={(e) =>
            setEquipment(
              Array.from(e.target.selectedOptions, (option) => option.value as EquipmentType)
            )
          }
          className="border rounded p-2 w-full"
        >
          <option value="bodyweight">Bodyweight</option>
          <option value="dumbbells">Dumbbells</option>
          <option value="barbell">Barbell</option>
          <option value="resistance_bands">Resistance Bands</option>
          <option value="full_gym">Full Gym</option>
        </select>
      </div>

      {/* Duration Selector */}
      <div>
        <label htmlFor="onboarding-duration" className="block text-sm font-medium text-gray-700 mb-1">
          Session Duration (minutes)
        </label>
        <select
          id="onboarding-duration"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value) as SessionDuration)}
          className="border rounded p-2 w-full"
        >
          <option value={15}>15</option>
          <option value={30}>30</option>
          <option value={45}>45</option>
          <option value={60}>60</option>
        </select>
      </div>

      {/* Injuries Selector */}
      <div>
        <label htmlFor="onboarding-injuries" className="block text-sm font-medium text-gray-700 mb-1">
          Injuries (Select multiple)
        </label>
        <select
          id="onboarding-injuries"
          multiple
          value={injuries}
          onChange={(e) =>
            setInjuries(
              Array.from(e.target.selectedOptions, (option) => option.value as InjuryConstraint)
            )
          }
          className="border rounded p-2 w-full"
        >
          <option value="none">None</option>
          <option value="knee">Knee</option>
          <option value="lower_back">Lower Back</option>
          <option value="shoulder">Shoulder</option>
        </select>
      </div>

      <button
        type="submit"
        className="bg-blue-600 hover:bg-blue-700 text-white font-medium p-2.5 rounded w-full"
      >
        Complete Setup
      </button>
    </form>
  );
};
