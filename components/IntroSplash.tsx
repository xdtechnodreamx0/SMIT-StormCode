'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { STORAGE_KEYS } from '@/lib/storage';
import { KarachiNetworkBlueprint } from './TransitEmblems';

const STATUS_STEPS = [
  'Syncing 6 Karachi transit corridors...',
  'Locking 19 verified BRT & Peoples Bus hubs...',
  'Calibrating PKR fares & condition modes...',
  'Ready for departure',
];

interface IntroSplashProps {
  replayKey: number;
  onComplete: () => void;
}

export function IntroSplash({ replayKey, onComplete }: IntroSplashProps) {
  const [visible, setVisible] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const isReplay = replayKey > 0;
    if (!isReplay) {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
          onCompleteRef.current();
          return;
        }
        if (window.sessionStorage.getItem(STORAGE_KEYS.introSeen) === '1') {
          onCompleteRef.current();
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
    const t2 = setTimeout(() => setStepIdx(2), 1260);
    const t3 = setTimeout(() => setStepIdx(3), 1860);
    const tDone = setTimeout(() => {
      try {
        window.sessionStorage.setItem(STORAGE_KEYS.introSeen, '1');
      } catch {
        // ignore
      }
      setVisible(false);
      onCompleteRef.current();
    }, 2400);

    return () => {
      clearTimeout(tShow);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(tDone);
    };
  }, [replayKey]);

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
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[1300] flex flex-col items-center justify-center overflow-hidden bg-[#0b1120] px-6 text-[#eef0ff]"
        >
          {/* Ambient radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,0.18)_0%,rgba(16,185,129,0.08)_46%,transparent_72%)]"
          />

          <button
            type="button"
            onClick={handleSkip}
            className="absolute top-6 right-6 z-20 rounded-lg border border-[#2a3040] bg-[#151b2b]/90 px-4 py-2 text-xs font-medium text-[#a5abbf] shadow-[0_6px_18px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-sm transition-colors hover:border-[#06b6d4] hover:text-[#eef0ff]"
          >
            Skip Intro
          </button>

          <div className="relative z-10 flex w-full max-w-xl flex-col items-center text-center">
            {/* 3D Isometric Karachi Corridor Blueprint */}
            <motion.div
              initial={{ opacity: 1, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              <KarachiNetworkBlueprint animated />
            </motion.div>

            {/* Brand Title Lockup */}
            <motion.h1
              initial={{ opacity: 1, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 font-display text-4xl tracking-tight text-[#eef0ff] sm:text-[46px]"
            >
              Safar <span className="text-[#06b6d4]">Saathi</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 1, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.36 }}
              className="mt-1 text-sm text-[#a5abbf]"
            >
              Karachi Transit Companion · 19 Verified Stops · 6 Corridors
            </motion.p>

            {/* Compact unboxed capability summary */}
            <motion.p
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.24, duration: 0.36 }}
              className="mt-3 text-xs text-[#a5abbf]/85"
            >
              Green Line BRT · Peoples Bus R2–R10 · Urdu / Roman Urdu AI · Live Google Maps
            </motion.p>

            {/* Progress bar & step readout */}
            <div className="mt-7 w-72 sm:w-80">
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#1f2937]">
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
            Pre-seeded Karachi corridor model (SMTA-inspired) · Saylani IT CodeStorm
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
