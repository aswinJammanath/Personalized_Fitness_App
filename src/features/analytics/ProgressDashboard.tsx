import React from 'react';
import {
  buildActivityHeatmap,
  computeStreakDays,
  getMuscleVolumeCounts,
  type WorkoutHistoryEntry,
} from '../../services/storage/workoutHistoryRepository';
import { MuscleMapSvg } from './MuscleMapSvg';

export interface ProgressDashboardProps {
  history: WorkoutHistoryEntry[];
  onClearHistory?: () => void;
}

const XP_PER_WORKOUT = 50;
const XP_PER_LEVEL = 150;

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  history,
  onClearHistory,
}) => {
  const streak = computeStreakDays(history);
  const totalWorkouts = history.length;
  const totalMinutes = history.reduce((sum, item) => sum + item.durationMinutes, 0);
  const totalXp = totalWorkouts * XP_PER_WORKOUT;
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const levelProgressPct = Math.round(((totalXp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);
  const xpToNext = XP_PER_LEVEL - (totalXp % XP_PER_LEVEL);

  const heatmap = buildActivityHeatmap(history, 12);
  const muscleCounts = getMuscleVolumeCounts(history);
  const trainedMuscles = Object.keys(muscleCounts);

  const milestones = [1, 4, 12, 26];

  return (
    <section className="space-y-5" aria-label="Progress and Consistency">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="surface-card p-4">
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--fg-3)' }}>
            Active Streak
          </p>
          <p className="text-3xl font-bold tabular-nums mt-1" style={{ color: 'var(--accent)' }}>
            {streak} {streak === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--fg-2)' }}>
            Keep moving daily to grow your streak
          </p>
        </div>

        <div className="surface-card p-4">
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--fg-3)' }}>
            Workouts Logged
          </p>
          <p className="text-3xl font-bold tabular-nums mt-1">{totalWorkouts}</p>
          <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--fg-2)' }}>
            {totalMinutes} total minutes trained
          </p>
        </div>

        <div className="surface-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--fg-3)' }}>
              Level {level}
            </p>
            <span className="text-xs tabular-nums" style={{ color: 'var(--accent)' }}>
              {totalXp} XP
            </span>
          </div>
          <div
            className="w-full h-2.5 rounded-full mt-3 overflow-hidden"
            style={{ backgroundColor: 'var(--surface-2)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${levelProgressPct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
          <p className="text-xs mt-2 tabular-nums" style={{ color: 'var(--fg-2)' }}>
            {xpToNext} XP to Level {level + 1}
          </p>
        </div>
      </div>

      {/* Milestone Badges */}
      <div className="surface-card p-4">
        <h3 className="text-sm font-semibold mb-3">Consistency Milestones</h3>
        <div className="flex flex-wrap gap-2">
          {milestones.map((target) => {
            const unlocked = totalWorkouts >= target;
            return (
              <span
                key={target}
                className="px-3 py-1.5 rounded-full text-xs font-medium tabular-nums"
                style={{
                  backgroundColor: unlocked ? 'var(--accent-soft)' : 'var(--surface-2)',
                  color: unlocked ? 'var(--accent)' : 'var(--fg-3)',
                  border: `1px solid ${unlocked ? 'var(--accent)' : 'var(--hair)'}`,
                }}
              >
                {unlocked ? '★ ' : ''}{target} {target === 1 ? 'Workout' : 'Workouts'}
              </span>
            );
          })}
        </div>
      </div>

      {/* Activity Heatmap & Muscle Balance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="surface-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">12-Week Activity Heatmap</h3>
            <span className="text-xs" style={{ color: 'var(--fg-3)' }}>
              Last 84 days
            </span>
          </div>
          <div
            className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto py-1"
            role="img"
            aria-label="12-week workout activity heatmap"
          >
            {heatmap.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.count} workout${day.count === 1 ? '' : 's'}`}
                className="w-3.5 h-3.5 rounded-[3px]"
                style={{
                  backgroundColor:
                    day.count === 0 ? 'var(--surface-2)' : 'var(--accent)',
                  opacity:
                    day.count === 0 ? 0.8 : day.count === 1 ? 0.65 : 1,
                }}
              />
            ))}
          </div>
        </div>

        <div className="surface-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Muscles Trained</h3>
            <span className="text-xs" style={{ color: 'var(--fg-3)' }}>
              {trainedMuscles.length > 0 ? `${trainedMuscles.length} groups` : 'No sessions yet'}
            </span>
          </div>
          <MuscleMapSvg highlightedMuscles={trainedMuscles} />
        </div>
      </div>

      {/* Recent Workouts */}
      <div className="surface-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Recent Sessions</h3>
          {history.length > 0 && onClearHistory && (
            <button
              type="button"
              onClick={onClearHistory}
              className="btn-ghost px-3 py-1 text-xs"
            >
              Clear History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--fg-2)' }}>
            Complete a workout session to start building your streak and muscle map.
          </p>
        ) : (
          <ul className="divide-y" style={{ borderColor: 'var(--hair-soft)' }}>
            {history.slice(0, 6).map((item) => (
              <li
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-medium">{item.planTitle}</p>
                  <p className="text-xs" style={{ color: 'var(--fg-3)' }}>
                    {new Date(item.completedAt).toLocaleDateString()} •{' '}
                    {item.exercisesCompleted}/{item.totalExercises} exercises
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--accent)' }}>
                  +{XP_PER_WORKOUT} XP
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
