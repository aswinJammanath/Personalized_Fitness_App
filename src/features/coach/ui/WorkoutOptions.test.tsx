import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import WorkoutOptions from './WorkoutOptions';
import type { UserProfile } from '../../../types/fitness';
import { generateWorkoutOptions } from '../../../features/coach/engine/recommendationEngine';

// Mock generateWorkoutOptions at module level - this must be before the component import
vi.mock('../../../features/coach/engine/recommendationEngine', () => ({
  generateWorkoutOptions: vi.fn(),
}));

const defaultProfile: UserProfile = {
  goal: 'fat_loss',
  experienceLevel: 'beginner',
  equipment: ['bodyweight', 'dumbbells'],
  sessionDuration: 30,
  constraints: ['none'],
};

describe('WorkoutOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render 3 workout options when profile generates valid options', () => {
      const mockOptions = [
        { id: 'balanced', title: 'Balanced Workout', estimatedDuration: 30 },
        { id: 'hiit', title: 'High-Intensity Interval', estimatedDuration: 20 },
        { id: 'low_impact', title: 'Low-Impact Recovery', estimatedDuration: 25 },
      ];
      ;(generateWorkoutOptions as any).mockReturnValue(mockOptions);

      const { container } = render(
        <WorkoutOptions profile={defaultProfile} />
      );

      // Should have 3 option buttons
      const optionButtons = container.querySelectorAll(
        '.workout-option-btn'
      );
      expect(optionButtons).toHaveLength(3);

      // First option should be selected by default
      expect(optionButtons[0]).toHaveAttribute('aria-checked', 'true');

      // Check that titles are rendered
      optionButtons.forEach((btn, _index) => {
        expect(btn).toBeInTheDocument();
      });
    });

    it('should display empty state when no workout options are available', () => {
      // Mock generateWorkoutOptions to return empty array
      ;(generateWorkoutOptions as any).mockReturnValue([]);

      const noOptionsProfile: UserProfile = {
        goal: 'fat_loss',
        experienceLevel: 'beginner',
        equipment: ['bodyweight'], // Has equipment, passes validation
        sessionDuration: 30,
        constraints: ['none'],
      };

      const { container } = render(
        <WorkoutOptions profile={noOptionsProfile} />
      );

      // Should show empty state message
      const emptyState = container.querySelector(
        '.workout-options-empty'
      );
      expect(emptyState).toBeInTheDocument();
      expect(emptyState).toHaveTextContent(
        'No workout options available. Please adjust your profile settings.'
      );
    });

    it('should display workout option titles', () => {
      const mockOptions = [
        { id: 'balanced', title: 'Balanced Workout', estimatedDuration: 30 },
        { id: 'hiit', title: 'High-Intensity Interval', estimatedDuration: 20 },
        { id: 'low_impact', title: 'Low-Impact Recovery', estimatedDuration: 25 },
      ];
      ;(generateWorkoutOptions as any).mockReturnValue(mockOptions);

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
        { id: 'balanced', title: 'Balanced Workout', estimatedDuration: 30 },
        { id: 'hiit', title: 'High-Intensity Interval', estimatedDuration: 20 },
        { id: 'low_impact', title: 'Low-Impact Recovery', estimatedDuration: 25 },
      ];
      ;(generateWorkoutOptions as any).mockReturnValue(mockOptions);

      render(<WorkoutOptions profile={defaultProfile} />);

      const optionButtons = screen.getAllByRole('radio', {
        name: /Balanced Workout|High-Intensity Interval|Low-Impact Recovery/,
      });

      // First option should be initially selected
      expect(optionButtons[0]).toHaveAttribute('aria-checked', 'true');

      // Click the first option to select it
      const event = new MouseEvent('click', {
        bubbles: true,
      });
      optionButtons[0].dispatchEvent(event);

      // Option should be marked as selected
      expect(optionButtons[0]).toHaveAttribute('aria-checked', 'true');
    });

    it('should be accessible with proper ARIA attributes', () => {
      const mockOptions = [
        { id: 'balanced', title: 'Balanced Workout', estimatedDuration: 30 },
        { id: 'hiit', title: 'High-Intensity Interval', estimatedDuration: 20 },
        { id: 'low_impact', title: 'Low-Impact Recovery', estimatedDuration: 25 },
      ];
      ;(generateWorkoutOptions as any).mockReturnValue(mockOptions);

      render(<WorkoutOptions profile={defaultProfile} />);

      const optionButtons = screen.getAllByRole('radio', {
        name: /Balanced Workout/,
      });

      // Each button should have proper ARIA attributes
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

    it('should throw when sessionDuration is not positive', () => {
      const invalidProfile: UserProfile = {
        ...defaultProfile,
        sessionDuration: -5,
      };

      expect(() => render(<WorkoutOptions profile={invalidProfile} />)).toThrow(
        'WorkoutOptions: sessionDuration must be positive'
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
        { id: 'balanced', title: 'Balanced Workout', estimatedDuration: 30 },
        { id: 'hiit', title: 'High-Intensity Interval', estimatedDuration: 20 },
        { id: 'low_impact', title: 'Low-Impact Recovery', estimatedDuration: 25 },
      ];
      ;(generateWorkoutOptions as any).mockReturnValue(mockOptions);

      const { container } = render(
        <WorkoutOptions profile={defaultProfile} />
      );

      const grid = container.querySelector('.workout-options__grid');
      expect(grid).toBeInTheDocument();
    });

    it('should have proper section labeling', () => {
      const mockOptions = [
        { id: 'balanced', title: 'Balanced Workout', estimatedDuration: 30 },
        { id: 'hiit', title: 'High-Intensity Interval', estimatedDuration: 20 },
        { id: 'low_impact', title: 'Low-Impact Recovery', estimatedDuration: 25 },
      ];
      ;(generateWorkoutOptions as any).mockReturnValue(mockOptions);

      render(<WorkoutOptions profile={defaultProfile} />);

      const section = screen.getByRole('region', {
        name: /Workout selection options/,
      });
      expect(section).toBeInTheDocument();
    });
  });
});