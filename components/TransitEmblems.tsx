'use client';

interface IsometricHubBadgeProps {
  code: string;
  color: string;
  size?: 'sm' | 'md';
}

/**
 * Tactile 3D isometric corridor/hub emblem used across Karachi corridors,
 * route comparator cards, and station badges.
 */
export function IsometricHubBadge({
  code,
  color,
  size = 'md',
}: IsometricHubBadgeProps) {
  const px = size === 'sm' ? 28 : 36;
  const label = code.slice(0, 6);
  const fontSize = label.length > 4 ? 7 : label.length > 3 ? 8 : 9;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
    >
      {/* Shaded right extrusion face */}
      <path d="M20 36L35 28V16L20 24V36Z" fill="rgba(0,0,0,0.42)" />
      {/* Shaded left extrusion face */}
      <path d="M20 36L5 28V16L20 24V36Z" fill="rgba(0,0,0,0.28)" />
      {/* Top isometric deck */}
      <path
        d="M20 4L35 12V28L20 36L5 28V12L20 4Z"
        fill="var(--ss-elevated)"
        stroke={color}
        strokeWidth="1.7"
      />
      {/* Specular top diamond highlight */}
      <path
        d="M20 6L33 13L20 20L7 13L20 6Z"
        fill={color}
        fillOpacity="0.16"
      />
      {/* Accent top ridge */}
      <path
        d="M20 6L33 13"
        stroke="rgba(255,255,255,0.4)"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <text
        x="20"
        y="22.5"
        textAnchor="middle"
        fill="var(--ss-text)"
        fontSize={fontSize}
        fontWeight="700"
        fontFamily="var(--font-red-hat-mono), ui-monospace, monospace"
        letterSpacing="-0.02em"
      >
        {label}
      </text>
    </svg>
  );
}

/**
 * Tilted 3D isometric Karachi corridor topology motif depicting the 6 pre-seeded
 * transit lines (GL-BRT, OL-BRT, R2, R3, R4, R10) and key hub nodes.
 */
export function KarachiNetworkBlueprint({ animated = true }: { animated?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="safar-iso-stage pointer-events-none mx-auto w-full max-w-[520px] select-none"
    >
      <svg
        viewBox="0 0 520 220"
        fill="none"
        className={`h-auto w-full ${animated ? 'safar-iso-tilt' : ''}`}
      >
        <defs>
          <linearGradient id="bp-gl" x1="120" y1="20" x2="260" y2="185" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id="bp-pb" x1="250" y1="40" x2="430" y2="165" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#2dd4bf" />
          </linearGradient>
          <filter id="bp-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Isometric base telemetry grid */}
        <g stroke="rgba(148,163,184,0.14)" strokeWidth="1">
          {[35, 70, 105, 140, 175].map((y) => (
            <line key={`h-${y}`} x1="40" y1={y} x2="480" y2={y} />
          ))}
          {[80, 140, 200, 260, 320, 380, 440].map((x) => (
            <line key={`v-${x}`} x1={x} y1="22" x2={x} y2="195" />
          ))}
        </g>

        {/* R3 Shahrah-e-Faisal */}
        <path
          d="M250 118 L345 110 L442 132"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeDasharray="6 6"
          opacity="0.72"
        />

        {/* R2 / R4 Peoples Bus cross-city */}
        <path
          d="M196 50 L318 68 L362 128 L252 178"
          stroke="url(#bp-pb)"
          strokeWidth="3"
          strokeDasharray="8 6"
          className={animated ? 'anim-draw-route-slow' : undefined}
          opacity="0.88"
        />

        {/* R10 Clifton Coastal Corridor */}
        <path
          d="M250 118 L244 156 L220 192"
          stroke="#2dd4bf"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* OL-BRT Orange Line Feeder */}
        <path
          d="M126 74 L196 86 L236 88"
          stroke="#f59e0b"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#bp-glow)"
        />

        {/* GL-BRT Green Line Spine */}
        <path
          d="M168 24 L196 50 L226 76 L236 88 L246 108 L250 118 L244 148"
          stroke="url(#bp-gl)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#bp-glow)"
          className={animated ? 'anim-draw-s' : undefined}
        />

        {/* Animated transit packet along Green Line */}
        {animated && (
          <circle r="4.5" fill="#ffffff" filter="url(#bp-glow)">
            <animateMotion
              dur="3.4s"
              repeatCount="indefinite"
              path="M168 24 L196 50 L226 76 L236 88 L246 108 L250 118 L244 148"
            />
          </circle>
        )}

        {/* Isometric Hub Nodes */}
        {[
          { x: 168, y: 24, label: 'Surjani', color: '#06b6d4' },
          { x: 126, y: 74, label: 'IT Park', color: '#f59e0b' },
          { x: 236, y: 88, label: 'Nazimabad', color: '#06b6d4' },
          { x: 318, y: 68, label: 'NIPA', color: '#10b981' },
          { x: 250, y: 118, label: 'Numaish', color: '#38bdf8' },
          { x: 244, y: 148, label: 'Saddar', color: '#10b981' },
          { x: 442, y: 132, label: 'Drigh Rd', color: '#10b981' },
          { x: 220, y: 192, label: 'Clifton', color: '#2dd4bf' },
        ].map((n) => (
          <g key={n.label}>
            <circle cx={n.x} cy={n.y} r="8" fill={n.color} fillOpacity="0.2" />
            <circle
              cx={n.x}
              cy={n.y}
              r="4.2"
              fill="#0b1120"
              stroke={n.color}
              strokeWidth="2.2"
            />
            <text
              x={n.x + 11}
              y={n.y + 3}
              fill="rgba(238,240,255,0.85)"
              fontSize="10"
              fontFamily="var(--font-red-hat-mono), ui-monospace, monospace"
            >
              {n.label}
            </text>
          </g>
        ))}

        {/* Hazard warning beacon near Lasbela */}
        <circle cx="246" cy="108" r="7" stroke="#ef4444" strokeWidth="1.5" opacity="0.7" />
        <circle cx="246" cy="108" r="2.8" fill="#ef4444" />
      </svg>
    </div>
  );
}

/**
 * Compact curved route arc connecting origin and destination inside OutroModal.
 */
export function TripArcPreview({
  originLabel,
  destinationLabel,
  distanceKm,
}: {
  originLabel: string;
  destinationLabel: string;
  distanceKm: number;
}) {
  return (
    <div className="safar-well-3d rounded-xl border border-border-main px-3.5 py-2.5">
      <svg viewBox="0 0 360 44" fill="none" className="h-11 w-full" aria-hidden="true">
        <defs>
          <linearGradient id="outro-arc-grad" x1="20" y1="30" x2="340" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--ss-accent)" />
            <stop offset="100%" stopColor="var(--ss-ok)" />
          </linearGradient>
        </defs>
        <path
          d="M24 30 Q 180 -6 336 30"
          stroke="var(--ss-border-strong)"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        <path
          d="M24 30 Q 180 -6 336 30"
          stroke="url(#outro-arc-grad)"
          strokeWidth="3"
          strokeLinecap="round"
          className="anim-draw-s"
        />
        <circle cx="24" cy="30" r="6" fill="var(--ss-card)" stroke="var(--ss-accent)" strokeWidth="2.5" />
        <circle cx="336" cy="30" r="6" fill="var(--ss-card)" stroke="var(--ss-ok)" strokeWidth="2.5" />
        <text
          x="180"
          y="36"
          textAnchor="middle"
          fill="var(--ss-text-muted)"
          fontSize="10"
          fontFamily="var(--font-red-hat-mono), ui-monospace, monospace"
        >
          {distanceKm.toFixed(1)} km journey
        </text>
      </svg>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] font-medium text-ink">
        <span className="max-w-[44%] truncate">{originLabel}</span>
        <span className="max-w-[44%] truncate text-right">{destinationLabel}</span>
      </div>
    </div>
  );
}
