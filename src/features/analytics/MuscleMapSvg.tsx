import React from 'react';

export interface MuscleMapSvgProps {
  highlightedMuscles: string[];
  compact?: boolean;
}

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({
  highlightedMuscles,
  compact = false,
}) => {
  const active = new Set(highlightedMuscles.map((m) => m.toLowerCase()));

  const fillFor = (muscle: string) =>
    active.has(muscle) ? 'var(--accent)' : 'var(--surface-2)';

  const opacityFor = (muscle: string) => (active.has(muscle) ? 0.92 : 0.7);

  const width = compact ? 110 : 180;
  const height = compact ? 110 : 180;

  return (
    <div className="flex items-center justify-center gap-4" aria-label="Target muscle diagram">
      {/* Front Silhouette */}
      <svg
        width={width}
        height={height}
        viewBox="0 0 120 180"
        role="img"
        aria-label="Front muscle map"
      >
        {/* Head & Neck */}
        <circle cx="60" cy="20" r="12" fill="var(--surface-2)" stroke="var(--hair)" />
        {/* Shoulders */}
        <ellipse
          cx="34"
          cy="48"
          rx="10"
          ry="8"
          fill={fillFor('shoulders')}
          opacity={opacityFor('shoulders')}
          stroke="var(--hair)"
        />
        <ellipse
          cx="86"
          cy="48"
          rx="10"
          ry="8"
          fill={fillFor('shoulders')}
          opacity={opacityFor('shoulders')}
          stroke="var(--hair)"
        />
        {/* Chest */}
        <path
          d="M40 42 H80 L76 66 H44 Z"
          fill={fillFor('chest')}
          opacity={opacityFor('chest')}
          stroke="var(--hair)"
        />
        {/* Core */}
        <rect
          x="46"
          y="68"
          width="28"
          height="32"
          rx="6"
          fill={fillFor('core')}
          opacity={opacityFor('core')}
          stroke="var(--hair)"
        />
        {/* Arms */}
        <rect
          x="22"
          y="58"
          width="12"
          height="42"
          rx="5"
          fill={fillFor('triceps')}
          opacity={opacityFor('triceps')}
          stroke="var(--hair)"
        />
        <rect
          x="86"
          y="58"
          width="12"
          height="42"
          rx="5"
          fill={fillFor('triceps')}
          opacity={opacityFor('triceps')}
          stroke="var(--hair)"
        />
        {/* Quads */}
        <rect
          x="40"
          y="104"
          width="17"
          height="54"
          rx="7"
          fill={fillFor('quads')}
          opacity={opacityFor('quads')}
          stroke="var(--hair)"
        />
        <rect
          x="63"
          y="104"
          width="17"
          height="54"
          rx="7"
          fill={fillFor('quads')}
          opacity={opacityFor('quads')}
          stroke="var(--hair)"
        />
        <text x="60" y="174" textAnchor="middle" fontSize="9" fill="var(--fg-3)">
          FRONT
        </text>
      </svg>

      {/* Back Silhouette */}
      {!compact && (
        <svg
          width={width}
          height={height}
          viewBox="0 0 120 180"
          role="img"
          aria-label="Back muscle map"
        >
          <circle cx="60" cy="20" r="12" fill="var(--surface-2)" stroke="var(--hair)" />
          {/* Upper/Mid Back */}
          <path
            d="M36 42 H84 L76 82 H44 Z"
            fill={fillFor('back')}
            opacity={opacityFor('back')}
            stroke="var(--hair)"
          />
          {/* Triceps */}
          <rect
            x="22"
            y="54"
            width="12"
            height="42"
            rx="5"
            fill={fillFor('triceps')}
            opacity={opacityFor('triceps')}
            stroke="var(--hair)"
          />
          <rect
            x="86"
            y="54"
            width="12"
            height="42"
            rx="5"
            fill={fillFor('triceps')}
            opacity={opacityFor('triceps')}
            stroke="var(--hair)"
          />
          {/* Glutes */}
          <rect
            x="40"
            y="84"
            width="40"
            height="22"
            rx="8"
            fill={fillFor('glutes')}
            opacity={opacityFor('glutes')}
            stroke="var(--hair)"
          />
          {/* Hamstrings */}
          <rect
            x="41"
            y="108"
            width="16"
            height="50"
            rx="7"
            fill={fillFor('hamstrings')}
            opacity={opacityFor('hamstrings')}
            stroke="var(--hair)"
          />
          <rect
            x="63"
            y="108"
            width="16"
            height="50"
            rx="7"
            fill={fillFor('hamstrings')}
            opacity={opacityFor('hamstrings')}
            stroke="var(--hair)"
          />
          <text x="60" y="174" textAnchor="middle" fontSize="9" fill="var(--fg-3)">
            BACK
          </text>
        </svg>
      )}
    </div>
  );
};
