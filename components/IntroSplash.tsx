'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bus, MapPin, Sparkles, TrainFront } from 'lucide-react';
import { STORAGE_KEYS } from '@/lib/storage';

const STATUS_STEPS = [
  'Syncing Karachi corridors...',
  'Calibrating PKR fares & surge modes...',
  'Loading Green Line & Peoples Bus...',
  'Ready for departure',
];

const FEATURE_TAGS = [
  { icon: TrainFront, label: 'Green Line BRT', color: 'text-[#06b6d4]' },
  { icon: Bus, label: 'Peoples Bus R2–R10', color: 'text-[#10b981]' },
  { icon: MapPin, label: '19 Verified Stops', color: 'text-[#f59e0b]' },
  { icon: Sparkles, label: 'Urdu / Roman Urdu AI', color: 'text-[#38bdf8]' },
];

interface IntroSplashProps {
  replayKey: number;
  onComplete: () => void;
}

export function IntroSplash({ replayKey, onComplete }: IntroSplashProps) {
  const [visible, setVisible] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const isReplay = replayKey > 0;
    if (!isReplay) {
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
        // ignore restricted storage
      }
    }

    const tShow = setTimeout(() => {
      setStepIdx(0);
      setVisible(true);
    }, 0);
    const t1 = setTimeout(() => setStepIdx(1), 620);
    const t2 = setTimeout(() => setStepIdx(2), 1280);
    const t3 = setTimeout(() => setStepIdx(3), 1920);
    const tDone = setTimeout(() => {
      try {
        window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
      } catch {
        // ignore
      }
      setVisible(false);
      onComplete();
    }, 2480);

    return () => {
      clearTimeout(tShow);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(tDone);
    };
  }, [replayKey, onComplete]);

  const handleSkip = () => {
    try {
      window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
    } catch {
      // ignore
    }
    setVisible(false);
    onComplete();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`intro-${replayKey}`}
          role="status"
          aria-live="polite"
          aria-label="Loading Safar Saathi"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[1300] flex flex-col items-center justify-center overflow-hidden bg-[#0b1120] px-6 text-[#eef0ff]"
        >
          {/* Architectural coordinate grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #2a3040 1px, transparent 1px), linear-gradient(to bottom, #2a3040 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          {/* Radar pulse rings */}
          <div
            aria-hidden="true"
            className="anim-radar pointer-events-none absolute h-72 w-72 rounded-full border border-[#06b6d4]/30"
          />
          <div
            aria-hidden="true"
            className="anim-radar pointer-events-none absolute h-72 w-72 rounded-full border border-[#10b981]/25"
            style={{ animationDelay: '0.7s' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(6,182,212,0.22)_0%,rgba(16,185,129,0.1)_42%,transparent_72%)]"
          />

          <button
            type="button"
            onClick={handleSkip}
            className="absolute top-6 right-6 z-20 rounded-lg border border-[#2a3040] bg-[#151b2b]/90 px-4 py-2 text-xs font-medium text-[#a5abbf] backdrop-blur-sm transition-colors hover:border-[#06b6d4] hover:text-[#eef0ff]"
          >
            Skip Intro
          </button>

          <div className="relative z-10 flex max-w-md flex-col items-center text-center">
            {/* Glowing animated S route emblem */}
            <svg
              width="124"
              height="124"
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
              className="mb-5 drop-shadow-[0_0_28px_rgba(6,182,212,0.5)]"
            >
              <defs>
                <linearGradient
                  id="intro-s-grad"
                  x1="20"
                  y1="16"
                  x2="98"
                  y2="104"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="55%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <path
                d="M84 26H46C34 26 26 33 26 43C26 53 34 60 46 60H74C86 60 94 67 94 77C94 87 86 94 74 94H36"
                stroke="rgba(42,48,64,0.65)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="anim-draw-s"
                d="M84 26H46C34 26 26 33 26 43C26 53 34 60 46 60H74C86 60 94 67 94 77C94 87 86 94 74 94H36"
                stroke="url(#intro-s-grad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="84" cy="26" r="5.5" fill="#0b1120" stroke="#06b6d4" strokeWidth="3" />
              <circle cx="60" cy="60" r="4.5" fill="#0b1120" stroke="#38bdf8" strokeWidth="2.5" />
              <circle cx="36" cy="94" r="5.5" fill="#0b1120" stroke="#10b981" strokeWidth="3" />
            </svg>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-4xl tracking-tight text-[#eef0ff] sm:text-[44px]"
            >
              Safar <span className="text-[#06b6d4]">Saathi</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38, duration: 0.45 }}
              className="mt-1.5 text-sm tracking-wide text-[#a5abbf]"
            >
              Karachi Transit Command Center
            </motion.p>

            {/* Staggered corridor capability pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {FEATURE_TAGS.map((tag, i) => {
                const Icon = tag.icon;
                return (
                  <motion.span
                    key={tag.label}
                    initial={{ opacity: 0, y: 8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.48 + i * 0.12, duration: 0.36 }}
                    className="flex items-center gap-1.5 rounded-full border border-[#2a3040] bg-[#111827]/85 px-3 py-1 text-xs text-[#eef0ff]/90"
                  >
                    <Icon className={`h-3.5 w-3.5 ${tag.color}`} />
                    <span>{tag.label}</span>
                  </motion.span>
                );
              })}
            </div>

            {/* Minimal progress bar + animated step label */}
            <div className="mt-8 w-72">
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#2a3040]">
                <div className="anim-progress h-full w-full bg-gradient-to-r from-[#06b6d4] via-[#38bdf8] to-[#10b981]" />
              </div>
              <motion.p
                key={stepIdx}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 font-mono text-xs tabular-nums text-[#a5abbf]"
              >
                {STATUS_STEPS[stepIdx]}
              </motion.p>
            </div>
          </div>

          <p className="absolute bottom-6 text-xs text-[#a5abbf]/75">
            Pre-seeded Karachi corridor model · Day, Night, Rain &amp; Rush modes
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
