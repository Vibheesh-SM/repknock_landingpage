import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useActivePage } from '../lib/activePage';
import { type NavItem, scrollToNavItem } from '../lib/navigation';
import { GOLDEN_PALETTE } from '../lib/goldenPalette';

const PAGE_TITLES: Record<number, NavItem> = {
  1: { id: 'arena', label: 'Arena', page: 1, pinProgress: 0 },
  2: { id: 'ai-judge', label: 'AI Judge', page: 2, pinProgress: 0.42 },
  3: { id: 'matchups', label: 'Matchups', page: 3, pinProgress: 0.8 },
  4: { id: 'features', label: 'Features', page: 4, pinProgress: null },
  5: { id: 'pre-register', label: 'Waitlist', page: 5, pinProgress: null },
  6: { id: 'faq', label: 'FAQ', page: 6, pinProgress: null },
};

const ITEM_WILL_CHANGE_STYLE = { willChange: 'transform, opacity' };
const TOP_SLICE_STYLE = {
  clipPath: 'polygon(0 0, 100% 0, 100% 45%, 0 45%)',
  willChange: 'transform, opacity',
};
const MID_SLICE_STYLE = {
  clipPath: 'polygon(0 38%, 100% 38%, 100% 68%, 0 68%)',
  willChange: 'transform, opacity',
};
const BOTTOM_SLICE_STYLE = {
  clipPath: 'polygon(0 60%, 100% 60%, 100% 100%, 0 100%)',
  willChange: 'transform, opacity',
};

const GLITCH_GLYPHS = 'AX01/#_▓░';

interface GlitchLabelProps {
  label: string;
  reduceMotion: boolean;
}

function GlitchLabel({ label, reduceMotion }: GlitchLabelProps) {
  const [glitchFrame, setGlitchFrame] = useState<{ step: number; text: string } | null>(null);

  useEffect(() => {
    if (reduceMotion) return;

    const totalSteps = 14;
    let step = 0;

    const intervalId = window.setInterval(() => {
      step += 1;
      if (step >= totalSteps) {
        window.clearInterval(intervalId);
        setGlitchFrame(null);
        return;
      }

      const progress = step / totalSteps;
      const lockedCount = Math.floor(progress * label.length);
      const scrambled = label
        .split('')
        .map((char, idx) => {
          if (char === ' ') return char;
          // Brief mid-glitch re-scramble burst around step 6-8 for longer glitch feel
          const reGlitch = step >= 6 && step <= 8 && idx === Math.max(0, lockedCount - 1);
          if (idx < lockedCount && !reGlitch) return char;
          const glyphIndex = (idx * 3 + step * 5) % GLITCH_GLYPHS.length;
          return GLITCH_GLYPHS[glyphIndex];
        })
        .join('');

      setGlitchFrame({ step, text: scrambled });
    }, 50);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [label, reduceMotion]);

  if (reduceMotion) {
    return <span>{label}</span>;
  }

  const displayText = glitchFrame ? glitchFrame.text : label;

  return (
    <span className="relative inline-block">
      <motion.span
        key={`${label}-main`}
        initial={{ x: 8, skewX: -12, opacity: 0.236, color: GOLDEN_PALETTE.orange }}
        animate={{
          x: [8, -6, 5, -4, 3, -1, 0],
          skewX: [-12, 9, -6, 4, -2, 0],
          opacity: [0.236, 1, 0.5, 1, 0.72, 1],
          color: [
            GOLDEN_PALETTE.orange,
            GOLDEN_PALETTE.ink,
            GOLDEN_PALETTE.amber,
            GOLDEN_PALETTE.ink,
            GOLDEN_PALETTE.orangeTint,
            GOLDEN_PALETTE.ink,
          ],
        }}
        transition={{ duration: 0.72, ease: 'easeOut' }}
        className="relative z-10 inline-block"
        style={ITEM_WILL_CHANGE_STYLE}
      >
        {displayText}
      </motion.span>

      <motion.span
        key={`${label}-slice-orange`}
        aria-hidden="true"
        initial={{ x: -9, opacity: 0.95 }}
        animate={{
          x: [-9, 7, -6, 5, -3, 1, 0],
          opacity: [0.95, 0.85, 0.9, 0.618, 0.382, 0],
        }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 text-[#FF5500] select-none"
        style={TOP_SLICE_STYLE}
      >
        {displayText}
      </motion.span>

      <motion.span
        key={`${label}-slice-amber`}
        aria-hidden="true"
        initial={{ x: 9, opacity: 0.9 }}
        animate={{
          x: [9, -8, 6, -4, 3, -1, 0],
          opacity: [0.9, 0.75, 0.85, 0.55, 0.382, 0],
        }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 text-[#FFAA00] select-none"
        style={BOTTOM_SLICE_STYLE}
      >
        {displayText}
      </motion.span>

      <motion.span
        key={`${label}-slice-glow`}
        aria-hidden="true"
        initial={{ x: -4, opacity: 0.85 }}
        animate={{
          x: [-4, 6, -5, 3, -2, 0],
          opacity: [0.85, 0.5, 0.75, 0.236, 0],
        }}
        transition={{ duration: 0.68, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 text-[#FF9661] select-none"
        style={MID_SLICE_STYLE}
      >
        {displayText}
      </motion.span>
    </span>
  );
}

/**
 * Top-anchored current page title display using the same monumental italic
 * display font as PageCounter, transitioning with a Golden-Ratio orange glitch reveal.
 */
export function SectionCarousel() {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const activePage = useActivePage();
  const currentItem = PAGE_TITLES[activePage] ?? PAGE_TITLES[1];

  return (
    <aside
      aria-label="Current section"
      className="fixed top-[66px] sm:top-[74px] left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none flex items-center justify-center"
    >
      <AnimatePresence mode="wait">
        <motion.a
          key={currentItem.id}
          href={`#${currentItem.id}`}
          onClick={(e) => scrollToNavItem(e, currentItem)}
          initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: 6, transition: { duration: 0.14 } }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto whitespace-nowrap leading-none font-display italic font-black uppercase text-2xl sm:text-4xl md:text-5xl tracking-tight text-[#F5F6FA] drop-shadow-[0_0_28px_rgba(255,85,0,0.618)]"
          style={ITEM_WILL_CHANGE_STYLE}
        >
          <GlitchLabel label={currentItem.label} reduceMotion={shouldReduceMotion} />
        </motion.a>
      </AnimatePresence>
    </aside>
  );
}
