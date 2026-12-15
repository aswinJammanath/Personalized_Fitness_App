import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { SessionRunner } from './SessionRunner';
import type { WorkoutPlan } from '../../../types';

const createMockPlan = (): WorkoutPlan => ({
  id: 'plan-1',
  name: 'balanced',
  totalDuration: 30,
  estimatedCalories: 220,
  effortLevel: 3,
  description: 'Balanced workout',
  exercises: [
    {
      id: 'ex-1',
      name: 'Push-ups',
      muscleGroups: ['chest'],
      equipment: ['bodyweight'],
      sets: 2,
      reps: 10,
      restSeconds: 30,
      formTip: 'Keep your core tight',
      difficulty: 2,
    },
    {
      id: 'ex-2',
      name: 'Squats',
      muscleGroups: ['legs'],
      equipment: ['bodyweight'],
      sets: 1,
      reps: 12,
      restSeconds: 45,
      formTip: 'Keep heels planted',
      difficulty: 2,
    },
  ],
});

describe('SessionRunner', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts, progresses through sets and exercises, and completes the session', () => {
    const onComplete = vi.fn();
    const plan = createMockPlan();

    render(<SessionRunner workoutPlan={plan} onComplete={onComplete} />);

    expect(screen.getByText('Push-ups')).toBeInTheDocument();
    expect(screen.getByText(/Status: idle/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    expect(screen.getByText(/Status: active/)).toBeInTheDocument();
    expect(screen.getByText(/Sets: 1\/2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Set' }));
    expect(screen.getByText(/Sets: 2\/2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Complete Exercise' }));
    expect(screen.getByText('Squats')).toBeInTheDocument();
    expect(screen.getByText(/Progress: 50%/)).toBeInTheDocument();
    expect(screen.getByText(/Exercise 2 of 2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Complete Exercise' }));
    expect(screen.getByText(/Status: completed/)).toBeInTheDocument();
    expect(screen.getByText(/Progress: 100%/)).toBeInTheDocument();
    expect(screen.getByText(/Exercise 2 of 2/)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('pauses, resumes, stops, and restarts the session', () => {
    const onResume = vi.fn();
    const onStop = vi.fn();
    const plan = createMockPlan();

    render(<SessionRunner workoutPlan={plan} onResume={onResume} onStop={onStop} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText(/Status: paused/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Status: active/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Status: stopped/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByText(/Status: idle/)).toBeInTheDocument();
  });

  it('runs and completes the rest timer countdown', () => {
    vi.useFakeTimers();
    const plan = createMockPlan();

    render(<SessionRunner workoutPlan={plan} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start Rest Timer' }));

    expect(screen.getByText('0:30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'End Rest Timer' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('0:25')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(25000);
    });
    expect(screen.getByText('30s')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Rest Timer' })).toBeInTheDocument();
  });
});
