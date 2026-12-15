import React, { useState, useEffect } from 'react';
import type { UserProfile, WorkoutPlan, WorkoutSessionLog } from './types';
import { userProfileRepository } from './services/storage/userProfileRepository';
import {
  workoutHistoryRepository,
  computeStreakDays,
  type WorkoutHistoryEntry,
} from './services/storage/workoutHistoryRepository';
import { OnboardingForm } from './features/onboarding/OnboardingForm';
import { WorkoutOptions } from './features/coach/ui/WorkoutOptions';
import { SessionRunner } from './features/session/components/SessionRunner';
import { CameraCoach } from './features/camera-coach';
import { ProgressDashboard } from './features/analytics/ProgressDashboard';

type AppView = 'onboarding' | 'options' | 'session' | 'progress';
type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'fitness_theme_mode';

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
  const [history, setHistory] = useState<WorkoutHistoryEntry[]>(() =>
    workoutHistoryRepository.getHistory()
  );
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const streakDays = computeStreakDays(history);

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

  const recordSessionOutcome = (outcome: WorkoutSessionLog) => {
    setLastOutcome(outcome);
    if (!selectedPlan) return;
    if (outcome.state === 'completed' || outcome.completedExercises.size > 0) {
      const muscles = Array.from(
        new Set(selectedPlan.exercises.flatMap((ex) => ex.muscleGroups))
      );
      const updated = workoutHistoryRepository.recordWorkout({
        id: outcome.id,
        workoutPlanId: selectedPlan.id,
        planTitle: selectedPlan.title ?? selectedPlan.name,
        completedAt: (outcome.endTime ?? new Date()).toISOString(),
        durationMinutes: selectedPlan.totalDuration,
        exercisesCompleted: outcome.completedExercises.size,
        totalExercises: selectedPlan.exercises.length,
        estimatedCalories: selectedPlan.estimatedCalories,
        muscleGroups: muscles,
      });
      setHistory(updated);
    }
  };

  const navButtonStyle = (active: boolean) => ({
    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
    color: active ? 'var(--accent)' : 'var(--fg-2)',
    borderColor: active ? 'var(--accent)' : 'transparent',
  });

  return (
    <div className="min-h-screen pb-24 sm:pb-10">
      {/* Sticky Glassmorphic Header */}
      <header className="glass-bar sticky top-0 z-30 border-b">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
              aria-hidden="true"
            >
              PF
            </span>
            <div>
              <h1 className="text-sm sm:text-base font-bold leading-tight tracking-tight">
                Personalized Fitness Coach
              </h1>
              <p className="text-[11px] hidden sm:block" style={{ color: 'var(--fg-3)' }}>
                Local-first planner, form coach & progress tracker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView('progress')}
              className="px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
              aria-label="View streak and progress"
            >
              🔥 {streakDays}d streak
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="btn-ghost px-3 py-1 text-xs"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>

        {/* Desktop Sub-Navigation */}
        {profile && (
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex max-w-4xl mx-auto px-4 pb-2.5 gap-2"
          >
            <button
              type="button"
              onClick={() => {
                setShowCameraCoach(false);
                setView('options');
              }}
              className="px-3.5 py-1 rounded-full text-xs font-medium border"
              style={navButtonStyle(view === 'options')}
            >
              Workouts
            </button>
            {selectedPlan && (
              <button
                type="button"
                onClick={() => setView('session')}
                className="px-3.5 py-1 rounded-full text-xs font-medium border"
                style={navButtonStyle(view === 'session')}
              >
                Active Session
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowCameraCoach(false);
                setView('progress');
              }}
              className="px-3.5 py-1 rounded-full text-xs font-medium border"
              style={navButtonStyle(view === 'progress')}
            >
              Progress
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCameraCoach(false);
                setView('onboarding');
              }}
              className="px-3.5 py-1 rounded-full text-xs font-medium border"
              style={navButtonStyle(view === 'onboarding')}
            >
              Edit Profile
            </button>
          </nav>
        )}
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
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
            <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  {selectedPlan.title ?? selectedPlan.name}
                </h2>
                <p className="text-xs tabular-nums" style={{ color: 'var(--fg-2)' }}>
                  {selectedPlan.totalDuration} min • {selectedPlan.exercises.length} exercises
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCameraCoach(false);
                    setView('options');
                  }}
                  className="btn-ghost px-3.5 py-1.5 text-xs"
                >
                  Choose Another Workout
                </button>
                <button
                  type="button"
                  onClick={() => setShowCameraCoach((prev) => !prev)}
                  className="btn-accent px-4 py-1.5 text-xs"
                >
                  {showCameraCoach ? 'Hide Camera Coach' : 'Open Camera Coach'}
                </button>
              </div>
            </div>

            {lastOutcome && (
              <div
                role="status"
                className="surface-card p-4 text-sm flex flex-wrap items-center justify-between gap-2"
                style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
              >
                <span>
                  Session {lastOutcome.state} ({lastOutcome.completedExercises.size} of{' '}
                  {selectedPlan.exercises.length} exercises completed).
                </span>
                <button
                  type="button"
                  onClick={() => setView('progress')}
                  className="btn-ghost px-3 py-1 text-xs"
                >
                  View Progress →
                </button>
              </div>
            )}

            <div className="surface-card">
              <SessionRunner
                workoutPlan={selectedPlan}
                onComplete={recordSessionOutcome}
                onStop={recordSessionOutcome}
              />
            </div>

            {showCameraCoach && (
              <div className="surface-card p-3">
                <CameraCoach
                  exerciseName={selectedPlan.exercises[0]?.name ?? 'Squats'}
                  onClose={() => setShowCameraCoach(false)}
                />
              </div>
            )}
          </div>
        )}

        {view === 'progress' && (
          <ProgressDashboard
            history={history}
            onClearHistory={() => {
              workoutHistoryRepository.clearHistory();
              setHistory([]);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      {profile && (
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden glass-bar fixed bottom-0 inset-x-0 z-30 border-t px-3 py-2 flex justify-around items-center"
        >
          <button
            type="button"
            onClick={() => {
              setShowCameraCoach(false);
              setView('options');
            }}
            className="px-3 py-1.5 rounded-full text-xs font-medium"
            style={navButtonStyle(view === 'options')}
          >
            Workouts
          </button>
          {selectedPlan && (
            <button
              type="button"
              onClick={() => setView('session')}
              className="btn-accent px-4 py-1.5 text-xs"
            >
              Active
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowCameraCoach(false);
              setView('progress');
            }}
            className="px-3 py-1.5 rounded-full text-xs font-medium"
            style={navButtonStyle(view === 'progress')}
          >
            Progress
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCameraCoach(false);
              setView('onboarding');
            }}
            className="px-3 py-1.5 rounded-full text-xs font-medium"
            style={navButtonStyle(view === 'onboarding')}
          >
            Profile
          </button>
        </nav>
      )}
    </div>
  );
};

export default App;
