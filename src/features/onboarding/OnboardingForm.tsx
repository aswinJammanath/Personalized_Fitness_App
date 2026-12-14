import React, { useState } from 'react';
import { GoalType, ExperienceLevel, EquipmentType, InjuryConstraint, SessionDuration } from '../../types';
import { validateProfile, createProfile } from './onboardingLogic';
import { userProfileRepository } from '../../services/storage/userProfileRepository';

export const OnboardingForm: React.FC = () => {
  const [goal, setGoal] = useState<GoalType>('fat_loss');
  const [experience, setExperience] = useState<ExperienceLevel>('beginner');
  const [equipment, setEquipment] = useState<EquipmentType[]>(['bodyweight']);
  const [duration, setDuration] = useState<SessionDuration>(30);
  const [injuries, setInjuries] = useState<InjuryConstraint[]>(['none']);
  const [errors, setErrors] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const profileData = { goal, experience, equipment, duration, injuries };
    const validationErrors = validateProfile(profileData);
    
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    const newProfile = createProfile(profileData);
    userProfileRepository.saveProfile(newProfile);
    window.location.reload(); // Simple way to trigger a re-render/app state refresh
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4">
      {errors.length > 0 && (
        <div className="text-red-500">
          {errors.map(err => <p key={err}>{err}</p>)}
        </div>
      )}
      
      {/* Goal Selector */}
      <div>
        <label className="block">Goal</label>
        <select value={goal} onChange={(e) => setGoal(e.target.value as GoalType)} className="border p-2 w-full">
          <option value="fat_loss">Fat Loss</option>
          <option value="hypertrophy">Hypertrophy</option>
          <option value="strength">Strength</option>
          <option value="mobility">Mobility</option>
        </select>
      </div>

      {/* Experience Selector */}
      <div>
        <label className="block">Experience Level</label>
        <select value={experience} onChange={(e) => setExperience(e.target.value as ExperienceLevel)} className="border p-2 w-full">
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {/* Equipment Selector */}
      <div>
        <label className="block">Equipment (Select multiple)</label>
        <select 
          multiple 
          value={equipment} 
          onChange={(e) => setEquipment(Array.from(e.target.selectedOptions, option => option.value as EquipmentType))}
          className="border p-2 w-full"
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
        <label className="block">Session Duration (minutes)</label>
        <select value={duration} onChange={(e) => setDuration(Number(e.target.value) as SessionDuration)} className="border p-2 w-full">
          <option value={15}>15</option>
          <option value={30}>30</option>
          <option value={45}>45</option>
          <option value={60}>60</option>
        </select>
      </div>

      {/* Injuries Selector */}
      <div>
        <label className="block">Injuries (Select multiple)</label>
        <select 
          multiple 
          value={injuries} 
          onChange={(e) => setInjuries(Array.from(e.target.selectedOptions, option => option.value as InjuryConstraint))}
          className="border p-2 w-full"
        >
          <option value="none">None</option>
          <option value="knee">Knee</option>
          <option value="lower_back">Lower Back</option>
          <option value="shoulder">Shoulder</option>
        </select>
      </div>
      
      <button type="submit" className="bg-blue-500 text-white p-2 rounded w-full">Complete Setup</button>
    </form>
  );
};
