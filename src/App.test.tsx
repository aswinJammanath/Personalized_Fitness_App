import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from './App';
import { userProfileRepository } from './services/storage/userProfileRepository';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('walks through onboarding, workout selection, session completion, and progress view', () => {
    render(<App />);

    expect(screen.getByText('Your Fitness Profile')).toBeInTheDocument();

    // Toggle an onboarding card/pill
    fireEvent.click(screen.getByRole('button', { name: /Strength/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete Setup' }));

    expect(screen.getByText('Choose a Workout')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start Selected Workout' }));

    expect(screen.getByRole('button', { name: 'Start Session' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Camera Coach' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    expect(screen.getByText(/Status: active/)).toBeInTheDocument();

    // Navigate to Progress dashboard
    fireEvent.click(screen.getByRole('button', { name: 'View streak and progress' }));
    expect(screen.getByText('12-Week Activity Heatmap')).toBeInTheDocument();
    expect(screen.getByText('Muscles Trained')).toBeInTheDocument();
  });

  it('toggles light/dark theme and opens Edit Profile when profile exists', () => {
    userProfileRepository.saveProfile({
      id: 'existing-1',
      goal: 'strength',
      experience: 'intermediate',
      equipment: ['bodyweight', 'dumbbells'],
      duration: 45,
      injuries: ['none'],
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });

    render(<App />);

    expect(screen.getByText('Choose a Workout')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle color theme' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(screen.getAllByRole('button', { name: 'Edit Profile' })[0]);
    expect(screen.getByText('Your Fitness Profile')).toBeInTheDocument();

    // Switch equipment exclusively to Resistance Bands and add Knee + Shoulder constraints
    fireEvent.click(screen.getByRole('button', { name: /Bodyweight/ }));
    fireEvent.click(screen.getByRole('button', { name: /Dumbbells/ }));
    fireEvent.click(screen.getByRole('button', { name: /Resistance Bands/ }));
    fireEvent.click(screen.getByRole('button', { name: /Knee/ }));
    fireEvent.click(screen.getByRole('button', { name: /Shoulder/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete Setup' }));

    // Workouts should still be populated with safe resistance band exercises
    expect(screen.getByText('Choose a Workout')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Selected Workout' })).toBeInTheDocument();
  });
});
