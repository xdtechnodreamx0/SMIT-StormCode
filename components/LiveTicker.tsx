'use client';

import { CONDITION_META } from '@/data/karachi-routes';
import type { ConditionMode, HazardReport, TransitCorridor } from '@/types/transit';

interface LiveTickerProps {
  corridors: TransitCorridor[];
  hazards: HazardReport[];
  condition: ConditionMode;
}

export function LiveTicker({ corridors, hazards, condition }: LiveTickerProps) {
  const meta = CONDITION_META[condition];
  const items: string[] = [
    `Mode: ${meta.label}${meta.surgeMultiplier > 1.05 ? ` (${meta.surgeMultiplier.toFixed(2)}× surge)` : ''}`,
    ...corridors.slice(0, 4).map(
      (c) => `${c.shortCode}: ~${condition === 'rain' ? c.baseHeadwayMins + 3 : c.baseHeadwayMins} min headway`
    ),
    ...hazards.slice(0, 6).map(
      (h) => `${h.category} (${h.severity}) at ${h.locationLabel || 'Karachi corridor'}`
    ),
  ];

  // Duplicate list for seamless continuous marquee loop
  const looped = [...items, ...items];

  return (
    <div
      aria-label="Live transit updates"
      className="relative hidden h-9 shrink-0 items-center overflow-hidden border-t border-border-main bg-panel shadow-[inset_0_1px_0_var(--ss-edge-specular)] transition-colors duration-200 lg:flex"
    >
      <div className="relative z-20 flex h-full shrink-0 items-center gap-2 border-r border-border-main bg-panel px-4 text-xs font-semibold text-ok">
        <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
        <span>Transit Feed</span>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6"
          style={{
            background: 'linear-gradient(to right, var(--ss-panel), transparent)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8"
          style={{
            background: 'linear-gradient(to left, var(--ss-panel), transparent)',
          }}
        />
        <div className="safar-marquee items-center gap-6 px-4 text-xs text-ink-muted">
          {looped.map((text, idx) => (
            <span key={`${idx}-${text}`} className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <span className="h-1 w-1 rounded-full bg-border-strong" aria-hidden="true" />
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
