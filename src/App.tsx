import React, { useState } from 'react';
import type { UserProfile, WorkoutPlan, WorkoutSessionLog } from './types';
import { userProfileRepository } from './services/storage/userProfileRepository';
import { OnboardingForm } from './features/onboarding/OnboardingForm';
import { WorkoutOptions } from './features/coach/ui/WorkoutOptions';
import { SessionRunner } from './features/session/components/SessionRunner';
import { CameraCoach } from './features/camera-coach';

type AppView = 'onboarding' | 'options' | 'session';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(() =>
    userProfileRepository.getProfile()
  );
  const [view, setView] = useState<AppView>(() =>
    userProfileRepository.getProfile() ? 'options' : 'onboarding'
  );
  const [selectedPlan, setSelectedPlan] = useState<WorkoutPlan | null>(null);
  const [lastOutcome, setLastOutcome] = useState<WorkoutSessionLog | null>(null);
  const [showCameraCoach, setShowCameraCoach] = useState(false);

  const handleProfileComplete = (savedProfile: UserProfile) => {
    setProfile(savedProfile);
    setSelectedPlan(null);
    setLastOutcome(null);
    setView('options');
  };

  const handleStartWorkout = (plan: WorkoutPlan) => {
    setSelectedPlan(plan);
    setLastOutcome(null);
    setShowCameraCoach(false);
    setView('session');
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Personalized Fitness Coach</h1>
            <p className="text-xs text-gray-500">
              Local-first workout planner & guided session runner
            </p>
          </div>
          <div className="flex gap-2">
            {view === 'session' && (
              <button
                type="button"
                onClick={() => {
                  setShowCameraCoach(false);
                  setView('options');
                }}
                className="text-sm border border-gray-300 bg-white hover:bg-gray-50 px-3 py-1.5 rounded"
              >
                Choose Another Workout
              </button>
            )}
            {profile && view !== 'onboarding' && (
              <button
                type="button"
                onClick={() => {
                  setShowCameraCoach(false);
                  setView('onboarding');
                }}
                className="text-sm border border-gray-300 bg-white hover:bg-gray-50 px-3 py-1.5 rounded"
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {view === 'onboarding' && (
          <OnboardingForm
            initialProfile={profile}
            onComplete={handleProfileComplete}
          />
        )}

        {view === 'options' && profile && (
          <WorkoutOptions
            profile={profile}
            onStartWorkout={handleStartWorkout}
          />
        )}

        {view === 'session' && selectedPlan && (
          <div className="space-y-4">
            <div className="bg-white border rounded-lg p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">
                  {selectedPlan.title ?? selectedPlan.name}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedPlan.totalDuration} min • {selectedPlan.exercises.length} exercises
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCameraCoach((prev) => !prev)}
                className="text-sm bg-gray-900 hover:bg-gray-800 text-white px-3 py-1.5 rounded"
              >
                {showCameraCoach ? 'Hide Camera Coach' : 'Open Camera Coach'}
              </button>
            </div>

            {lastOutcome && (
              <div
                role="status"
                className="bg-green-50 border border-green-200 text-green-900 p-3 rounded text-sm"
              >
                Session {lastOutcome.state} ({lastOutcome.completedExercises.size} of{' '}
                {selectedPlan.exercises.length} exercises completed).
              </div>
            )}

            <div className="bg-white border rounded-lg">
              <SessionRunner
                workoutPlan={selectedPlan}
                onComplete={(completed) => setLastOutcome(completed)}
                onStop={(stopped) => setLastOutcome(stopped)}
              />
            </div>

            {showCameraCoach && (
              <div className="bg-white border rounded-lg p-4">
                <CameraCoach
                  exerciseName={selectedPlan.exercises[0]?.name ?? 'Squats'}
                  onClose={() => setShowCameraCoach(false)}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
