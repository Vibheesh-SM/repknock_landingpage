import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useActivePage } from '../lib/activePage';

const PAGES = [1, 2, 3, 4, 5, 6];

function getEdgeOffsetForPage(page: number): string {
  switch (page) {
    case 1:
      return '-38vw';
    case 2:
      return '38vw';
    case 3:
      return '-38vw';
    case 4:
      return '38vw';
    case 5:
      return '-36vw';
    case 6:
      return '36vw';
    default:
      return '0vw';
  }
}

/**
 * Monumental italic numbers-only carousel (1..6, no leading zeroes) anchored
 * in the top corners, synced directly to the visible section on screen.
 */
export function PageCounter() {
  const shouldReduceMotion = useReducedMotion();
  const page = useActivePage();
  const targetShiftX = getEdgeOffsetForPage(page);

  return (
    <div
      className="fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 z-[5] pointer-events-none select-none flex items-start justify-center"
      style={{ perspective: '800px' }}
      aria-live="polite"
      aria-label={`Page ${page} of ${PAGES.length}`}
    >
      <motion.div
        animate={shouldReduceMotion ? undefined : { x: targetShiftX }}
        transition={{ type: 'spring', stiffness: 120, damping: 22 }}
        className="relative w-36 h-36 sm:h-44 flex items-center justify-center"
        style={{ willChange: 'transform' }}
      >
        {PAGES.map((num) => {
          const offset = num - page;
          const absOffset = Math.abs(offset);
          const label = String(num);

          const targetY = offset * 76;
          const targetScale = offset === 0 ? 1 : absOffset === 1 ? 0.45 : 0.2;
          const targetOpacity = offset === 0 ? 0.618 : absOffset === 1 ? 0.146 : 0;
          const targetRotateX = offset * -28;

          if (shouldReduceMotion) {
            if (offset !== 0) return null;
            return (
              <span
                key={num}
                className="font-display italic text-6xl sm:text-8xl md:text-[7rem] lg:text-[8.5rem] font-black text-[#F5F6FA]/70 tabular-nums leading-none drop-shadow-[0_0_28px_rgba(255,85,0,0.618)]"
              >
                {label}
              </span>
            );
          }

          return (
            <motion.span
              key={num}
              initial={false}
              animate={{
                y: targetY,
                scale: targetScale,
                opacity: targetOpacity,
                rotateX: targetRotateX,
              }}
              transition={{ type: 'spring', stiffness: 240, damping: 25 }}
              className={`absolute font-display italic text-6xl sm:text-8xl md:text-[7rem] lg:text-[8.5rem] font-black tabular-nums leading-none ${
                offset === 0
                  ? 'text-[#F5F6FA] drop-shadow-[0_0_28px_rgba(255,85,0,0.618)]'
                  : 'text-[#B4B9D6]'
              }`}
              style={{ willChange: 'transform, opacity' }}
            >
              {label}
            </motion.span>
          );
        })}
      </motion.div>
    </div>
  );
}
