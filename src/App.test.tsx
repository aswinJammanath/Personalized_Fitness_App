import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from './App';
import { userProfileRepository } from './services/storage/userProfileRepository';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('walks through onboarding, workout selection, and starting a session', () => {
    render(<App />);

    // Starts at onboarding when no saved profile exists
    expect(screen.getByText('Your Fitness Profile')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Complete Setup' }));

    // Transitions to workout options
    expect(screen.getByText('Choose a Workout')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Selected Workout' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start Selected Workout' }));

    // Transitions to active session runner
    expect(screen.getByRole('button', { name: 'Start Session' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Camera Coach' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    expect(screen.getByText(/Status: active/)).toBeInTheDocument();
  });

  it('loads directly into workout options when a profile is already saved', () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Edit Profile' }));
    expect(screen.getByText('Your Fitness Profile')).toBeInTheDocument();
  });
});
