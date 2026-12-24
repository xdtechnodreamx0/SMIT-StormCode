'use client';

import { useEffect } from 'react';
import { AlertTriangle, Compass, X } from 'lucide-react';
import type { RouteOption } from '@/types/transit';

interface OutroModalProps {
  open: boolean;
  onClose: () => void;
  onPlanAnother: () => void;
  onReportFeedback: () => void;
  route: RouteOption | null;
  carBaselineFarePkr: number;
  co2SavedKg: number;
}

export function OutroModal({
  open,
  onClose,
  onPlanAnother,
  onReportFeedback,
  route,
  carBaselineFarePkr,
  co2SavedKg,
}: OutroModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !route) return null;

  const chosenFareMid =
    route.mode === 'RideHail' && route.rideHailDetail
      ? route.rideHailDetail.bikeFarePkr
      : route.farePkrRange[0];
  const savedVsCar = Math.max(0, Math.round(carBaselineFarePkr - chosenFareMid));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outro-modal-title"
      className="fixed inset-0 z-[950] flex items-center justify-center bg-[#0b1120]/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[440px] rounded-2xl border border-[#2a3040] bg-[#111827] p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close trip summary"
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#a5abbf] transition-colors hover:bg-[#151b2b] hover:text-[#eef0ff]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Animated emerald checkmark ring with single soft halo pulse */}
        <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
          <div
            aria-hidden="true"
            className="anim-halo absolute inset-0 rounded-full border border-[#10b981]/60 bg-[#003824]/50"
          />
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
            <circle cx="36" cy="36" r="30" stroke="#003824" strokeWidth="4" />
            <circle
              cx="36"
              cy="36"
              r="30"
              stroke="#10b981"
              strokeWidth="4"
              strokeLinecap="round"
              transform="rotate(-90 36 36)"
              className="anim-check-ring"
            />
            <path
              d="M23 36.5L32 45.5L49 28.5"
              stroke="#10b981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="anim-check-tick"
            />
          </svg>
        </div>

        <h2 id="outro-modal-title" className="font-display text-2xl text-[#eef0ff]">
          Safe Journey Completed
        </h2>
        <p
          dir="rtl"
          className="mt-1 font-urdu text-lg leading-loose text-[#6ffbbe]"
        >
          !سفر ساتھی کے ساتھ سفر کا شکریہ
        </p>
        <p className="mt-1 text-xs text-[#a5abbf]">
          {route.name} · {route.distanceKm.toFixed(1)} km corridor
        </p>

        {/* 3 tabular-nums summary tiles */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#2a3040] bg-[#0e1525] p-3">
            <p className="text-[11px] text-[#a5abbf]">Duration</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#eef0ff]">
              {route.estimatedMinutes}m
            </p>
          </div>
          <div className="rounded-xl border border-[#2a3040] bg-[#0e1525] p-3">
            <p className="text-[11px] text-[#a5abbf]">PKR Saved</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#6ffbbe]">
              {savedVsCar}
            </p>
          </div>
          <div className="rounded-xl border border-[#2a3040] bg-[#0e1525] p-3">
            <p className="text-[11px] text-[#a5abbf]">CO₂ Saved</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#acedff]">
              {co2SavedKg.toFixed(1)}kg
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onPlanAnother}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#06b6d4] px-4 py-2.5 text-xs font-semibold text-[#001f26] transition-colors hover:bg-[#22d3ee]"
          >
            <Compass className="h-4 w-4" />
            <span>Plan Another Route</span>
          </button>
          <button
            type="button"
            onClick={onReportFeedback}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#2a3040] bg-[#151b2b] px-4 py-2.5 text-xs font-medium text-[#eef0ff] transition-colors hover:border-[#f59e0b]/60 hover:text-[#ffdcbf]"
          >
            <AlertTriangle className="h-4 w-4 text-[#f59e0b]" />
            <span>Report Feedback</span>
          </button>
        </div>
      </div>
    </div>
  );
}
