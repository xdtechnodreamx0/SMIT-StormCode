'use client';

import type { ConditionMode } from '@/types/transit';

// Precomputed deterministic raindrop specs (pure, zero render randomness)
const RAINDROPS = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: `${(i * 2.95) % 100}%`,
  height: `${36 + ((i * 19) % 44)}px`,
  duration: `${0.7 + ((i * 13) % 7) * 0.11}s`,
  delay: `${-((i * 23) % 14) * 0.12}s`,
  opacity: 0.25 + ((i * 7) % 5) * 0.11,
}));

export function WeatherOverlay({ condition }: { condition: ConditionMode }) {
  if (condition === 'rain') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[360] overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(56,189,248,0.14), transparent 55%), linear-gradient(to bottom, rgba(7,18,27,0.32), rgba(7,18,27,0.08) 45%, rgba(7,18,27,0.36))',
          }}
        />
        {RAINDROPS.map((d) => (
          <span
            key={d.id}
            className="safar-rain-drop"
            style={{
              left: d.left,
              height: d.height,
              animationDuration: d.duration,
              animationDelay: d.delay,
              opacity: d.opacity,
            }}
          />
        ))}
      </div>
    );
  }

  if (condition === 'rush') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[360]"
        style={{
          background:
            'radial-gradient(circle at 80% 10%, rgba(245,158,11,0.14), transparent 48%), linear-gradient(to bottom, rgba(20,14,10,0.18), transparent 40%, rgba(245,158,11,0.08))',
        }}
      />
    );
  }

  if (condition === 'day') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[360]"
        style={{
          background:
            'radial-gradient(circle at 20% 0%, rgba(255,255,255,0.22), transparent 45%)',
        }}
      />
    );
  }

  return null;
}
