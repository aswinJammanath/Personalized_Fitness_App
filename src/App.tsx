import React, { useState, useEffect, useCallback } from 'react';
import type { AudioMode, Exercise, SessionState, UserProfile, WorkoutPlan, WorkoutSessionLog } from './types';
import { userProfileRepository } from './services/storage/userProfileRepository';
import {
  workoutHistoryRepository,
  computeStreakDays,
  type WorkoutHistoryEntry,
} from './services/storage/workoutHistoryRepository';
import { audioCoach } from './features/audio-coach/audioCoach';
import { OnboardingForm } from './features/onboarding/OnboardingForm';
import { WorkoutOptions } from './features/coach/ui/WorkoutOptions';
import { SessionRunner } from './features/session/components/SessionRunner';
import { CameraCoach } from './features/camera-coach';
import { ProgressDashboard } from './features/analytics/ProgressDashboard';

type AppView = 'onboarding' | 'options' | 'session' | 'progress';
type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'fitness_theme_mode';

const AUDIO_MODE_CYCLE: AudioMode[] = ['voice_chimes', 'chimes_only', 'muted'];
const AUDIO_BADGE_LABELS: Record<AudioMode, string> = {
  voice_chimes: '🔊 Voice + Chimes',
  chimes_only: '🔔 Chimes Only',
  muted: '🔇 Muted',
};

const parseTargetReps = (reps: number | string | undefined): number | undefined => {
  if (typeof reps === 'number') return reps;
  if (typeof reps === 'string') {
    const parsed = parseInt(reps, 10);
    return Number.isFinite(parsed) && parsed > 0 && !reps.toLowerCase().includes('s')
      ? parsed
      : undefined;
  }
  return undefined;
};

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
  const [activeExerciseInfo, setActiveExerciseInfo] = useState<{
    exercise: Exercise | null;
    currentSet: number;
    state: SessionState;
  }>({ exercise: null, currentSet: 1, state: 'idle' });
  const [cameraSetSignal, setCameraSetSignal] = useState(0);
  const [audioMode, setAudioMode] = useState<AudioMode>(() => audioCoach.getAudioMode());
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

  const handleAudioModeChange = (nextMode: AudioMode) => {
    audioCoach.setAudioMode(nextMode);
    setAudioMode(nextMode);
  };

  const handleCycleAudioMode = () => {
    const idx = AUDIO_MODE_CYCLE.indexOf(audioMode);
    const next = AUDIO_MODE_CYCLE[(idx + 1) % AUDIO_MODE_CYCLE.length];
    handleAudioModeChange(next);
  };

  const handleActiveExerciseChange = useCallback(
    (info: { exercise: Exercise | null; currentSet: number; state: SessionState }) => {
      setActiveExerciseInfo(info);
    },
    []
  );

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
              onClick={handleCycleAudioMode}
              className="btn-ghost px-3 py-1 text-xs"
              aria-label="Cycle audio prompt mode"
            >
              {AUDIO_BADGE_LABELS[audioMode]}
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
                onActiveExerciseChange={handleActiveExerciseChange}
                recordCameraSetSignal={cameraSetSignal}
              />
            </div>

            {showCameraCoach && (
              <div className="surface-card p-3">
                <CameraCoach
                  exerciseName={
                    activeExerciseInfo.exercise?.name ??
                    selectedPlan.exercises[0]?.name ??
                    'Squats'
                  }
                  targetReps={parseTargetReps(
                    activeExerciseInfo.exercise?.reps ?? selectedPlan.exercises[0]?.reps
                  )}
                  currentSet={activeExerciseInfo.currentSet}
                  totalSets={
                    activeExerciseInfo.exercise?.sets ?? selectedPlan.exercises[0]?.sets
                  }
                  audioMode={audioMode}
                  onAudioModeChange={handleAudioModeChange}
                  onTargetRepsReached={() => setCameraSetSignal((n) => n + 1)}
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
