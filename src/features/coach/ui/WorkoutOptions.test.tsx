import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import WorkoutOptions from './WorkoutOptions';
import type { SessionDuration, UserProfile } from '../../../types';
import { generateWorkoutOptions } from '../../../features/coach/engine/recommendationEngine';

vi.mock('../../../features/coach/engine/recommendationEngine', () => ({
  generateWorkoutOptions: vi.fn(),
}));

const defaultProfile: UserProfile = {
  id: 'profile-1',
  goal: 'fat_loss',
  experience: 'beginner',
  equipment: ['bodyweight', 'dumbbells'],
  duration: 30,
  injuries: ['none'],
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

describe('WorkoutOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render 3 workout options when profile generates valid options', () => {
      const mockOptions = [
        { id: 'balanced', name: 'balanced', title: 'Balanced Workout', totalDuration: 30 },
        { id: 'hiit', name: 'hiit', title: 'High-Intensity Interval', totalDuration: 20 },
        { id: 'low_impact', name: 'low_impact', title: 'Low-Impact Recovery', totalDuration: 25 },
      ];
      vi.mocked(generateWorkoutOptions).mockReturnValue(mockOptions as ReturnType<typeof generateWorkoutOptions>);

      const { container } = render(<WorkoutOptions profile={defaultProfile} />);

      const optionButtons = container.querySelectorAll('.workout-option-btn');
      expect(optionButtons).toHaveLength(3);
      expect(optionButtons[0]).toHaveAttribute('aria-checked', 'true');
      optionButtons.forEach((btn) => {
        expect(btn).toBeInTheDocument();
      });
    });

    it('should display empty state when no workout options are available', () => {
      vi.mocked(generateWorkoutOptions).mockReturnValue([]);

      const noOptionsProfile: UserProfile = {
        ...defaultProfile,
        equipment: ['bodyweight'],
      };

      const { container } = render(<WorkoutOptions profile={noOptionsProfile} />);

      const emptyState = container.querySelector('.workout-options-empty');
      expect(emptyState).toBeInTheDocument();
      expect(emptyState).toHaveTextContent(
        'No workout options available. Please adjust your profile settings.'
      );
    });

    it('should display workout option titles', () => {
      const mockOptions = [
        { id: 'balanced', name: 'balanced', title: 'Balanced Workout', totalDuration: 30 },
        { id: 'hiit', name: 'hiit', title: 'High-Intensity Interval', totalDuration: 20 },
        { id: 'low_impact', name: 'low_impact', title: 'Low-Impact Recovery', totalDuration: 25 },
      ];
      vi.mocked(generateWorkoutOptions).mockReturnValue(mockOptions as ReturnType<typeof generateWorkoutOptions>);

      render(<WorkoutOptions profile={defaultProfile} />);

      const optionTitles = screen.getAllByRole('radio', {
        name: /Balanced Workout|High-Intensity Interval|Low-Impact Recovery/,
      });

      expect(optionTitles).toHaveLength(3);
      expect(optionTitles[0]).toHaveTextContent('Balanced Workout');
      expect(optionTitles[1]).toHaveTextContent('High-Intensity Interval');
      expect(optionTitles[2]).toHaveTextContent('Low-Impact Recovery');
    });
  });

  describe('interactions', () => {
    it('should handle option selection', () => {
      const mockOptions = [
        { id: 'balanced', name: 'balanced', title: 'Balanced Workout', totalDuration: 30 },
        { id: 'hiit', name: 'hiit', title: 'High-Intensity Interval', totalDuration: 20 },
        { id: 'low_impact', name: 'low_impact', title: 'Low-Impact Recovery', totalDuration: 25 },
      ];
      vi.mocked(generateWorkoutOptions).mockReturnValue(mockOptions as ReturnType<typeof generateWorkoutOptions>);

      render(<WorkoutOptions profile={defaultProfile} />);

      const optionButtons = screen.getAllByRole('radio', {
        name: /Balanced Workout|High-Intensity Interval|Low-Impact Recovery/,
      });

      expect(optionButtons[0]).toHaveAttribute('aria-checked', 'true');

      const event = new MouseEvent('click', {
        bubbles: true,
      });
      optionButtons[0].dispatchEvent(event);

      expect(optionButtons[0]).toHaveAttribute('aria-checked', 'true');
    });

    it('should be accessible with proper ARIA attributes', () => {
      const mockOptions = [
        { id: 'balanced', name: 'balanced', title: 'Balanced Workout', totalDuration: 30 },
        { id: 'hiit', name: 'hiit', title: 'High-Intensity Interval', totalDuration: 20 },
        { id: 'low_impact', name: 'low_impact', title: 'Low-Impact Recovery', totalDuration: 25 },
      ];
      vi.mocked(generateWorkoutOptions).mockReturnValue(mockOptions as ReturnType<typeof generateWorkoutOptions>);

      render(<WorkoutOptions profile={defaultProfile} />);

      const optionButtons = screen.getAllByRole('radio', {
        name: /Balanced Workout/,
      });

      optionButtons.forEach((btn, index) => {
        expect(btn).toHaveAttribute('role', 'radio');
        expect(btn).toHaveAttribute('aria-checked', index === 0 ? 'true' : 'false');
      });
    });
  });

  describe('input validation', () => {
    it('should throw when profile is not provided', () => {
      expect(() => render(<WorkoutOptions profile={undefined as unknown as UserProfile} />)).toThrow(
        'WorkoutOptions: profile is required'
      );
    });

    it('should throw when duration is not positive', () => {
      const invalidProfile: UserProfile = {
        ...defaultProfile,
        duration: -5 as unknown as SessionDuration,
      };

      expect(() => render(<WorkoutOptions profile={invalidProfile} />)).toThrow(
        'WorkoutOptions: duration must be positive'
      );
    });

    it('should throw when no equipment is specified', () => {
      const noEquipmentProfile: UserProfile = {
        ...defaultProfile,
        equipment: [],
      };

      expect(() => render(<WorkoutOptions profile={noEquipmentProfile} />)).toThrow(
        'WorkoutOptions: at least one equipment item must be specified'
      );
    });
  });

  describe('responsive behavior', () => {
    it('should render options in a grid layout', () => {
      const mockOptions = [
        { id: 'balanced', name: 'balanced', title: 'Balanced Workout', totalDuration: 30 },
        { id: 'hiit', name: 'hiit', title: 'High-Intensity Interval', totalDuration: 20 },
        { id: 'low_impact', name: 'low_impact', title: 'Low-Impact Recovery', totalDuration: 25 },
      ];
      vi.mocked(generateWorkoutOptions).mockReturnValue(mockOptions as ReturnType<typeof generateWorkoutOptions>);

      const { container } = render(<WorkoutOptions profile={defaultProfile} />);

      const grid = container.querySelector('.workout-options__grid');
      expect(grid).toBeInTheDocument();
    });

    it('should have proper section labeling', () => {
      const mockOptions = [
        { id: 'balanced', name: 'balanced', title: 'Balanced Workout', totalDuration: 30 },
        { id: 'hiit', name: 'hiit', title: 'High-Intensity Interval', totalDuration: 20 },
        { id: 'low_impact', name: 'low_impact', title: 'Low-Impact Recovery', totalDuration: 25 },
      ];
      vi.mocked(generateWorkoutOptions).mockReturnValue(mockOptions as ReturnType<typeof generateWorkoutOptions>);

      render(<WorkoutOptions profile={defaultProfile} />);

      const section = screen.getByRole('region', {
        name: /Workout selection options/,
      });
      expect(section).toBeInTheDocument();
    });
  });
});
