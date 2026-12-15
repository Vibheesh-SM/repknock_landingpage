import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { GOLDEN_PALETTE } from '../lib/goldenPalette';

/**
 * Full-screen heartbeat ECG line loading reveal styled with the Golden Ratio palette (#050509 / #FF5500 / #F5F6FA).
 */
export function ECGRevealLoader() {
  const shouldReduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(!shouldReduceMotion);

  useEffect(() => {
    if (shouldReduceMotion) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisible(false);
    }, 1350);

    return () => clearTimeout(timer);
  }, [shouldReduceMotion]);

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="ecg-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-[100] bg-[#050509] flex flex-col items-center justify-center pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          {/* Subtle Center Glow (phi^-4 opacity) */}
          <div className="pointer-events-none absolute w-80 h-32 bg-[#FF5500]/15 blur-3xl" />

          {/* Heartbeat ECG Waveform */}
          <div className="relative w-full max-w-xl px-6">
            <svg
              viewBox="0 0 600 140"
              className="w-full h-auto overflow-visible drop-shadow-[0_0_16px_rgba(255,85,0,0.764)]"
            >
              {/* Dim baseline guide (phi^-5 opacity) */}
              <line
                x1="0"
                y1="75"
                x2="600"
                y2="75"
                stroke={GOLDEN_PALETTE.inkSecondary}
                strokeOpacity={GOLDEN_PALETTE.alpha.phi5}
                strokeWidth="1"
              />

              {/* Animated Primary Orange ECG Pulse */}
              <motion.path
                d="M 0 75 L 175 75 L 195 62 L 212 82 L 228 75 L 252 75 L 266 90 L 284 12 L 302 126 L 318 65 L 332 75 L 365 75 L 382 55 L 402 75 L 600 75"
                fill="none"
                stroke={GOLDEN_PALETTE.orange}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: GOLDEN_PALETTE.alpha.phi2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Crisp Ink Highlight Overlay */}
              <motion.path
                d="M 252 75 L 266 90 L 284 12 L 302 126 L 318 65 L 332 75"
                fill="none"
                stroke={GOLDEN_PALETTE.ink}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.95 }}
                transition={{ duration: 0.45, delay: 0.38, ease: 'easeOut' }}
              />
            </svg>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
