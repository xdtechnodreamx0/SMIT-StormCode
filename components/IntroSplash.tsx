'use client';

import { useEffect, useState } from 'react';
import { STORAGE_KEYS } from '@/lib/storage';

const STATUS_STEPS = [
  'Syncing Karachi corridors...',
  'Calibrating PKR fares...',
  'Ready',
];

interface IntroSplashProps {
  onComplete: () => void;
}

export function IntroSplash({ onComplete }: IntroSplashProps) {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
        onComplete();
        return;
      }
      if (window.sessionStorage.getItem(STORAGE_KEYS.introSeen) === '1') {
        onComplete();
        return;
      }
    } catch {
      // sessionStorage may be blocked in restricted contexts
    }

    const tShow = setTimeout(() => setVisible(true), 0);
    const t1 = setTimeout(() => setStepIdx(1), 620);
    const t2 = setTimeout(() => setStepIdx(2), 1320);
    const tFade = setTimeout(() => {
      setFading(true);
      try {
        window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
      } catch {
        // ignore storage errors
      }
    }, 1520);
    const tDone = setTimeout(() => {
      setVisible(false);
      onComplete();
    }, 1900);

    return () => {
      clearTimeout(tShow);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(tFade);
      clearTimeout(tDone);
    };
  }, [onComplete]);

  const handleSkip = () => {
    try {
      window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
    } catch {
      // ignore storage errors
    }
    setFading(true);
    setTimeout(() => {
      setVisible(false);
      onComplete();
    }, 180);
  };

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Safar Saathi"
      className={`fixed inset-0 z-[1200] flex flex-col items-center justify-center bg-[#0b1120] transition-all duration-300 ease-out ${
        fading ? 'pointer-events-none scale-[1.03] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle architectural transit grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #2a3040 1px, transparent 1px), linear-gradient(to bottom, #2a3040 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(6,182,212,0.22)_0%,rgba(16,185,129,0.08)_45%,transparent_72%)]"
      />

      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-6 right-6 z-10 rounded-lg border border-[#2a3040] bg-[#151b2b]/80 px-4 py-2 text-xs font-medium text-[#a5abbf] backdrop-blur-sm transition-colors duration-150 hover:border-[#06b6d4] hover:text-[#eef0ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06b6d4]"
      >
        Skip
      </button>

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Stylized glowing S route mark transitioning Cyan -> Emerald */}
        <svg
          width="116"
          height="116"
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          className="mb-6 drop-shadow-[0_0_24px_rgba(6,182,212,0.45)]"
        >
          <defs>
            <linearGradient id="safar-s-grad" x1="20" y1="16" x2="98" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
          <path
            d="M84 26H46C34 26 26 33 26 43C26 53 34 60 46 60H74C86 60 94 67 94 77C94 87 86 94 74 94H36"
            stroke="rgba(42,48,64,0.6)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="anim-draw-s"
            d="M84 26H46C34 26 26 33 26 43C26 53 34 60 46 60H74C86 60 94 67 94 77C94 87 86 94 74 94H36"
            stroke="url(#safar-s-grad)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="84" cy="26" r="5" fill="#0b1120" stroke="#06b6d4" strokeWidth="3" />
          <circle cx="60" cy="60" r="4.5" fill="#0b1120" stroke="#06b6d4" strokeWidth="2.5" />
          <circle cx="36" cy="94" r="5" fill="#0b1120" stroke="#10b981" strokeWidth="3" />
        </svg>

        <h1 className="anim-rise font-display text-4xl tracking-tight text-[#eef0ff] sm:text-[42px]">
          Safar <span className="text-[#06b6d4]">Saathi</span>
        </h1>
        <p className="anim-rise mt-1.5 text-sm tracking-wide text-[#a5abbf]">
          Karachi Transit Companion
        </p>

        {/* Minimal 2px progress bar + cycling status text */}
        <div className="mt-8 w-64">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#2a3040]">
            <div className="anim-progress h-full w-full bg-gradient-to-r from-[#06b6d4] to-[#10b981]" />
          </div>
          <p className="mt-3 font-mono text-xs tabular-nums text-[#a5abbf]">
            {STATUS_STEPS[stepIdx]}
          </p>
        </div>
      </div>

      <p className="absolute bottom-6 text-xs text-[#a5abbf]/75">
        Pre-seeded Karachi corridor model (SMTA-inspired)
      </p>
    </div>
  );
}
