'use client';

import { motion } from 'motion/react';
import {
  CheckCircle2,
  CornerUpRight,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { formatDistance, formatDuration } from '@/lib/maps-utils';
import type { ComputedLiveRoute } from '@/types/transit';

interface NavigationHUDProps {
  route: ComputedLiveRoute;
  originName: string;
  destinationName: string;
  progress: number; // 0..1
  paused: boolean;
  speed: 1 | 2 | 4;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onFinish: () => void;
  onExit: () => void;
}

export function NavigationHUD({
  route,
  originName,
  destinationName,
  progress,
  paused,
  speed,
  onTogglePause,
  onCycleSpeed,
  onFinish,
  onExit,
}: NavigationHUDProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const remainingMeters = route.distanceMeters * (1 - clamped);
  const remainingMillis = route.durationMillis * (1 - clamped);

  const stepIndex =
    route.steps.length > 0
      ? Math.min(route.steps.length - 1, Math.floor(clamped * route.steps.length))
      : -1;
  const activeStep = stepIndex >= 0 ? route.steps[stepIndex] : null;
  const arrived = clamped >= 0.995;

  return (
    <motion.div
      role="region"
      aria-label="Live turn-by-turn navigation"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      className="pointer-events-auto absolute top-3 left-1/2 z-[620] w-[calc(100%-24px)] max-w-[460px] -translate-x-1/2 overflow-hidden rounded-2xl border border-ok/55 bg-panel/96 shadow-2xl backdrop-blur-md"
    >
      {/* Active Turn Instruction Header */}
      <div className="flex items-start justify-between gap-3 bg-ok-tint/80 px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ok text-canvas">
            {arrived ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <CornerUpRight className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-snug text-ink">
              {arrived
                ? `Arrived at ${destinationName}!`
                : activeStep?.instruction || `Head toward ${destinationName}`}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-ink-muted">
              {originName} → {destinationName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit navigation"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-panel/60 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-border-main">
        <motion.div
          className="h-full bg-gradient-to-r from-accent via-ok to-ok"
          style={{ width: `${Math.round(clamped * 100)}%` }}
        />
      </div>

      {/* Remaining ETA / Distance + Controls */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-lg font-bold tabular-nums text-ok-text">
            {arrived ? '0 min' : formatDuration(remainingMillis)}
          </span>
          <span className="font-mono text-xs tabular-nums text-ink-muted">
            {arrived ? '0 m' : formatDistance(remainingMeters)} left
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCycleSpeed}
            title="Adjust navigation preview speed"
            className="rounded-lg border border-border-main bg-elevated px-2 py-1 font-mono text-[11px] font-semibold text-ink hover:border-accent"
          >
            {speed}×
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Resume navigation' : 'Pause navigation'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-elevated text-ink hover:border-accent"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onFinish}
            className="rounded-lg bg-ok px-3 py-1.5 text-xs font-bold text-canvas hover:opacity-90"
          >
            Finish
          </button>
        </div>
      </div>
    </motion.div>
  );
}
