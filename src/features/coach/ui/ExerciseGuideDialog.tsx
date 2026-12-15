import React, { useEffect, useState } from 'react';
import type { Exercise } from '../../../types';
import {
  fetchExerciseGuide,
  getImmediateGuideImages,
  type ExerciseGuide,
} from '../services/exerciseGuideService';

export interface ExerciseGuideDialogProps {
  exercise: Exercise;
  onClose: () => void;
}

export const ExerciseGuideDialog: React.FC<ExerciseGuideDialogProps> = ({
  exercise,
  onClose,
}) => {
  const [guide, setGuide] = useState<ExerciseGuide | null>(null);
  const [loading, setLoading] = useState(true);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFrameIndex(0);

    fetchExerciseGuide(exercise.id).then((result) => {
      if (active) {
        setGuide(result);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [exercise.id]);

  const images = guide?.images?.length
    ? guide.images
    : getImmediateGuideImages(exercise.id);

  useEffect(() => {
    if (!isAnimating || images.length < 2) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % images.length);
    }, 950);
    return () => clearInterval(timer);
  }, [isAnimating, images.length]);

  const activeImage = images[frameIndex % Math.max(1, images.length)];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${exercise.name} exercise guide`}
      className="surface-card p-5 space-y-3"
      style={{ borderColor: 'var(--accent)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-base font-bold">{exercise.name} — Form Guide</h4>
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost px-3 py-1 text-xs"
        >
          Close
        </button>
      </div>

      <p className="text-sm" style={{ color: 'var(--fg-2)' }}>
        <strong>Form Cue:</strong> {exercise.formTip}
      </p>
      <p className="text-xs" style={{ color: 'var(--fg-3)' }}>
        Target muscles: {exercise.muscleGroups.join(', ')} • {exercise.sets} sets ×{' '}
        {exercise.reps} reps • Rest {exercise.restSeconds}s
      </p>

      {images.length > 0 && (
        <div className="surface-elevated p-3 space-y-2.5">
          <div className="relative flex justify-center bg-black/40 rounded-lg overflow-hidden">
            <img
              src={activeImage}
              alt={`${exercise.name} step ${frameIndex + 1}`}
              className="max-h-56 w-auto object-contain rounded"
            />
            <span
              className="absolute bottom-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{ backgroundColor: 'rgba(0,0,0,0.75)', color: '#fff' }}
            >
              {frameIndex === 0 ? 'Start Position' : 'End Position'}
            </span>
          </div>

          {images.length > 1 && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setIsAnimating(false);
                      setFrameIndex(idx);
                    }}
                    className="px-2.5 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor:
                        frameIndex === idx ? 'var(--accent-soft)' : 'var(--surface)',
                      color: frameIndex === idx ? 'var(--accent)' : 'var(--fg-2)',
                      border: `1px solid ${frameIndex === idx ? 'var(--accent)' : 'var(--hair)'}`,
                    }}
                  >
                    {idx === 0 ? 'Start' : 'Finish'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIsAnimating((prev) => !prev)}
                className="btn-ghost px-3 py-1 text-xs"
              >
                {isAnimating ? 'Pause Demo' : 'Play Demo'}
              </button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <p className="text-xs" style={{ color: 'var(--fg-3)' }}>
          Loading step-by-step instructions...
        </p>
      )}

      {guide && guide.instructions.length > 0 && (
        <ol
          className="list-decimal list-inside space-y-1 text-xs leading-relaxed"
          style={{ color: 'var(--fg-2)' }}
        >
          {guide.instructions.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      )}

      {guide && (
        <p className="text-[11px]" style={{ color: 'var(--fg-3)' }}>
          Demo & instructions:{' '}
          <a
            href={guide.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            free-exercise-db (Public Domain)
          </a>
        </p>
      )}
    </div>
  );
};
