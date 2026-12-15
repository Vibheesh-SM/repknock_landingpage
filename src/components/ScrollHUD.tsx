import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring, useReducedMotion } from 'framer-motion';

/**
 * Fixed top tactical orange scroll progress bar.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const shouldReduceMotion = useReducedMotion();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#FF5500] via-[#FFAA00] to-[#FF5500] z-50 origin-left shadow-[0_0_12px_rgba(255,85,0,0.618)]"
      style={{ scaleX, willChange: 'transform' }}
    />
  );
}

interface ScrollSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Reusable scroll-triggered reveal wrapper with spring physics and reduced-motion support.
 */
export function ScrollSection({ children, className = '', delay = 0 }: ScrollSectionProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        type: 'spring',
        stiffness: 240,
        damping: 26,
        delay,
      }}
      style={{ willChange: 'transform, opacity' }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cybernetic Countdown & Energy Shard HUD styled with the Golden Ratio palette.
 */
export function CyberneticCountdownHUD() {
  const shouldReduceMotion = useReducedMotion();
  const [timeLeft, setTimeLeft] = useState({ days: 18, hours: 14, mins: 27, secs: 42 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.secs > 0) return { ...prev, secs: prev.secs - 1 };
        if (prev.mins > 0) return { ...prev, mins: prev.mins - 1, secs: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, mins: 59, secs: 59 };
        if (prev.days > 0) return { days: prev.days - 1, hours: 23, mins: 59, secs: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#050509] border-b-4 border-black overflow-hidden">
      {/* Background radial glow (phi^-4 opacity) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,85,0,0.146)_0%,transparent_61.8%)]" />

      {/* Animated geometric energy shards */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
        viewBox="0 0 1200 400"
        preserveAspectRatio="xMidYMid slice"
      >
        <motion.path
          d="M 100 350 L 360 200 L 290 215 Z"
          fill="#FF5500"
          initial={{ opacity: 0.236, x: -20 }}
          whileInView={{ opacity: 0.618, x: 0 }}
          transition={{ duration: 0.8 }}
        />
        <motion.path
          d="M 1100 50 L 840 200 L 910 185 Z"
          fill="#FF5500"
          initial={{ opacity: 0.236, x: 20 }}
          whileInView={{ opacity: 0.618, x: 0 }}
          transition={{ duration: 0.8 }}
        />
        <line x1="60" y1="370" x2="420" y2="170" stroke="#F5F6FA" strokeWidth="2" strokeOpacity="0.382" />
        <line x1="1140" y1="30" x2="780" y2="230" stroke="#F5F6FA" strokeWidth="2" strokeOpacity="0.382" />
      </svg>

      <div className="relative z-10 max-w-4xl mx-auto px-4 flex flex-col items-center text-center">
        {/* Diamond / Hexagonal HUD Frame */}
        <motion.div
          initial={shouldReduceMotion ? undefined : { scale: 0.92, opacity: 0 }}
          whileInView={shouldReduceMotion ? undefined : { scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          className="relative px-8 sm:px-16 py-8 sm:py-10 bg-[#0A0B14]/90 border-2 border-[#FF5500] shadow-[0_0_40px_rgba(255,85,0,0.236)]"
          style={{
            clipPath: 'polygon(6% 0%, 94% 0%, 100% 50%, 94% 100%, 6% 100%, 0% 50%)',
            willChange: 'transform, opacity',
          }}
        >
          <p className="font-mono-code text-xs sm:text-sm tracking-[0.28em] text-[#FFAA00] font-bold uppercase mb-2">
            COUNTDOWN BEGINS
          </p>

          <div className="font-mono-code text-4xl sm:text-6xl md:text-7xl font-black tracking-widest text-[#F5F6FA] drop-shadow-[0_0_18px_rgba(255,85,0,0.382)]">
            {pad(timeLeft.days)}:{pad(timeLeft.hours)}:{pad(timeLeft.mins)}:{pad(timeLeft.secs)}
          </div>

          <div className="mt-4 flex items-center justify-center gap-3 text-xs font-mono-code tracking-widest text-[#B4B9D6]">
            <span className="inline-block w-2 h-2 bg-[#FF5500] animate-pulse" />
            <span>THE MOMENT APPROACHES • TRAINING SEQUENCE ACTIVE</span>
            <span className="inline-block w-2 h-2 bg-[#FF5500] animate-pulse" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
