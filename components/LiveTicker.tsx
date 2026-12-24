'use client';

import type { HazardReport, TransitCorridor } from '@/types/transit';

interface LiveTickerProps {
  corridors: TransitCorridor[];
  hazards: HazardReport[];
}

export function LiveTicker({ corridors, hazards }: LiveTickerProps) {
  const items: string[] = [
    ...corridors.slice(0, 4).map(
      (c) => `${c.shortCode}: ~${c.baseHeadwayMins} min headway`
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
      className="relative hidden h-9 shrink-0 items-center overflow-hidden border-t border-[#2a3040] bg-[#0e1525] lg:flex"
    >
      <div className="relative z-20 flex h-full shrink-0 items-center border-r border-[#2a3040] bg-[#0e1525] px-4 text-xs font-semibold text-[#10b981]">
        Transit Feed
      </div>
      <div className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[#0e1525] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#0e1525] to-transparent"
        />
        <div className="safar-marquee items-center gap-6 px-4 text-xs text-[#a5abbf]">
          {looped.map((text, idx) => (
            <span key={`${idx}-${text}`} className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <span className="h-1 w-1 rounded-full bg-[#414658]" aria-hidden="true" />
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
