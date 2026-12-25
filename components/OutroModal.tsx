'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  Compass,
  Copy,
  RotateCcw,
  X,
} from 'lucide-react';
import { CONDITION_META } from '@/data/karachi-routes';
import type { ConditionMode, RouteOption } from '@/types/transit';
import { TripArcPreview } from './TransitEmblems';

const BURST_PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * 360) / 10;
  const rad = (angle * Math.PI) / 180;
  const dist = i % 2 === 0 ? 54 : 42;
  return {
    id: i,
    x: Math.cos(rad) * dist,
    y: Math.sin(rad) * dist,
    color: i % 3 === 0 ? '#06b6d4' : i % 3 === 1 ? '#10b981' : '#f59e0b',
  };
});

interface OutroModalProps {
  open: boolean;
  onClose: () => void;
  onPlanAnother: () => void;
  onReportFeedback: () => void;
  onReplayIntro: () => void;
  route: RouteOption | null;
  originName: string;
  destinationName: string;
  carBaselineFarePkr: number;
  co2SavedKg: number;
  condition: ConditionMode;
}

export function OutroModal({
  open,
  onClose,
  onPlanAnother,
  onReportFeedback,
  onReplayIntro,
  route,
  originName,
  destinationName,
  carBaselineFarePkr,
  co2SavedKg,
  condition,
}: OutroModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const chosenFare =
    route?.mode === 'RideHail' && route.rideHailDetail
      ? route.rideHailDetail.bikeFarePkr
      : (route?.farePkrRange[0] ?? 0);
  const savedVsCar = Math.max(0, Math.round(carBaselineFarePkr - chosenFare));

  const handleCopy = async () => {
    if (!route) return;
    const summary = `Safar Saathi Trip Summary\n${originName} → ${destinationName}\nMode: ${route.name} (${CONDITION_META[condition].label})\nTime: ${route.estimatedMinutes} mins | Fare: PKR ${chosenFare} | Saved: PKR ${savedVsCar} & ${co2SavedKg.toFixed(1)} kg CO₂`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked in restricted context
    }
  };

  return (
    <AnimatePresence>
      {open && route && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outro-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[950] flex items-center justify-center p-4 backdrop-blur-sm"
          style={{ backgroundColor: 'var(--ss-backdrop)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="safar-card-3d relative w-full max-w-[492px] rounded-2xl border border-border-main bg-card p-6 text-center"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trip summary"
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Animated emerald checkmark ring + restrained burst */}
            <div className="relative mx-auto mb-2.5 flex h-20 w-20 items-center justify-center">
              {BURST_PARTICLES.map((p) => (
                <motion.span
                  key={p.id}
                  aria-hidden="true"
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                  animate={{ x: p.x, y: p.y, scale: [0, 1.1, 0], opacity: [1, 0.85, 0] }}
                  transition={{ duration: 0.85, delay: 0.18, ease: 'easeOut' }}
                  className="absolute h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
              ))}
              <div
                aria-hidden="true"
                className="anim-halo absolute h-16 w-16 rounded-full border border-ok/60 bg-ok-tint/60"
              />
              <svg width="68" height="68" viewBox="0 0 72 72" fill="none" aria-hidden="true">
                <circle cx="36" cy="36" r="30" stroke="var(--ss-ok-tint)" strokeWidth="4" />
                <circle
                  cx="36"
                  cy="36"
                  r="30"
                  stroke="var(--ss-ok)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  transform="rotate(-90 36 36)"
                  className="anim-check-ring"
                />
                <path
                  d="M23 36.5L32 45.5L49 28.5"
                  stroke="var(--ss-ok)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="anim-check-tick"
                />
              </svg>
            </div>

            <motion.h2
              id="outro-modal-title"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="font-display text-2xl text-ink"
            >
              Safe Journey Completed
            </motion.h2>
            <p
              dir="rtl"
              className="mt-0.5 font-urdu text-lg leading-loose text-ok-text"
            >
              !سفر ساتھی کے ساتھ سفر کا شکریہ
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {route.name} · {CONDITION_META[condition].label}
            </p>

            {/* 3D Curved Route Arc Visual */}
            <div className="mt-4">
              <TripArcPreview
                originLabel={originName}
                destinationLabel={destinationName}
                distanceKm={route.distanceKm}
              />
            </div>

            {/* 4 Recessed 3D Impact Telemetry Tiles */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="safar-well-3d rounded-xl border border-border-main bg-panel p-2.5">
                <p className="text-[11px] text-ink-muted">Duration</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
                  {route.estimatedMinutes}m
                </p>
              </div>
              <div className="safar-well-3d rounded-xl border border-border-main bg-panel p-2.5">
                <p className="text-[11px] text-ink-muted">Est. Fare</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
                  Rs {chosenFare}
                </p>
              </div>
              <div className="safar-well-3d rounded-xl border border-border-main bg-panel p-2.5">
                <p className="text-[11px] text-ink-muted">PKR Saved</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ok-text">
                  +{savedVsCar}
                </p>
              </div>
              <div className="safar-well-3d rounded-xl border border-border-main bg-panel p-2.5">
                <p className="text-[11px] text-ink-muted">CO₂ Saved</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-accent-text">
                  {co2SavedKg.toFixed(1)}kg
                </p>
              </div>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onPlanAnother}
                className="safar-btn-primary-3d flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-95"
              >
                <Compass className="h-4 w-4" />
                <span>Plan Another Route</span>
              </button>
              <button
                type="button"
                onClick={onReportFeedback}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border-main bg-elevated px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:border-warn hover:text-warn-text"
              >
                <AlertTriangle className="h-4 w-4 text-warn" />
                <span>Report Feedback</span>
              </button>
            </div>

            <div className="mt-3 flex items-center justify-center gap-4 text-xs text-ink-muted">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex items-center gap-1.5 transition-colors hover:text-ink"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Summary copied!' : 'Copy Summary'}</span>
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onReplayIntro}
                className="flex items-center gap-1.5 transition-colors hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay Intro</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
