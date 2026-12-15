import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import { EnrolledFaceCount } from './EnrolledFaceCount';
import { GOLDEN_PALETTE } from '../lib/goldenPalette';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ContinuousScrollStoryProps {
  onJoinWaitlist: () => void;
  onViewCard: () => void;
}

function getTimeUntilNewYear() {
  const now = new Date();
  const nextYear = now.getFullYear() + 1;
  const target = new Date(nextYear, 0, 1, 0, 0, 0, 0);
  const diff = Math.max(0, target.getTime() - now.getTime());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds };
}

function TickingSegment({ value, reduceMotion }: { value: string; reduceMotion: boolean }) {
  if (reduceMotion) {
    return <span className="inline-block tabular-nums">{value}</span>;
  }

  return (
    <span className="relative inline-flex overflow-hidden h-[1.15em] items-center justify-center min-w-[1.25em]">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="inline-block tabular-nums"
          style={{ willChange: 'transform, opacity' }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Pinned horizontal edge-in / edge-out choreography:
 * Details stay locked vertically in one place (never moving up or down),
 * emerging from left/right screen edges and retracting back into the edges
 * as the user scrolls.
 */
export function ContinuousScrollStory({ onJoinWaitlist, onViewCard }: ContinuousScrollStoryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [countdown, setCountdown] = useState(getTimeUntilNewYear);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getTimeUntilNewYear());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      const setupTimeline = (isDesktop: boolean) => {
        ScrollTrigger.config({ ignoreMobileResize: true });
        const slideX = isDesktop ? 180 : 56;

        // Ensure panels 2 & 3 start hidden so only Panel 1 is visible initially
        gsap.set('.edge-panel-1', { x: 0, autoAlpha: 1 });
        gsap.set('.edge-panel-2', { x: slideX, autoAlpha: 0 });
        gsap.set('.edge-panel-3', { x: -slideX, autoAlpha: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            id: 'arena-pin',
            trigger: containerRef.current,
            start: 'top top',
            end: isDesktop ? '+=260%' : '+=220%',
            pin: true,
            anticipatePin: 1,
            scrub: 0.9,
          },
        });

        // 1. Panel 1 holds briefly, then slides out completely
        tl.to('.edge-panel-1', {
          x: -slideX,
          autoAlpha: 0,
          duration: 0.22,
          ease: 'power2.in',
        }, 0.14)

          // 2. Panel 2 enters alone
          .to(
            '.edge-panel-2',
            {
              x: 0,
              autoAlpha: 1,
              duration: 0.24,
              ease: 'power3.out',
            },
            0.28
          )
          // Panel 2 slides out completely
          .to(
            '.edge-panel-2',
            {
              x: slideX,
              autoAlpha: 0,
              duration: 0.22,
              ease: 'power2.in',
            },
            0.56
          )

          // 3. Panel 3 enters alone and stays until unpin
          .to(
            '.edge-panel-3',
            {
              x: 0,
              autoAlpha: 1,
              duration: 0.24,
              ease: 'power3.out',
            },
            0.68
          )
          .to(
            '.edge-panel-3',
            {
              x: -slideX,
              autoAlpha: 0,
              duration: 0.08,
              ease: 'power2.in',
            },
            0.96
          );

        ScrollTrigger.refresh();
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        setupTimeline(true);
      });

      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
        setupTimeline(false);
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <section
      id="arena"
      ref={containerRef}
      className={`relative z-10 w-full ${
        shouldReduceMotion ? 'min-h-screen' : 'h-screen'
      } overflow-hidden flex items-center`}
    >
      <div
        className={`relative w-full h-full px-5 sm:px-10 md:px-12 ${
          shouldReduceMotion ? 'flex flex-col gap-16 py-24' : ''
        }`}
      >
        {/* DETAIL 1 — Left Edge (Enters/Exits Left Edge) */}
        <div
          className={`edge-panel-1 ${
            shouldReduceMotion
              ? ''
              : 'absolute inset-x-5 sm:inset-x-10 inset-y-0 md:right-auto md:left-10 lg:left-14 pt-20 md:pt-0'
          } flex items-center`}
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="max-w-2xl space-y-4 sm:space-y-6 text-left">
            <h1 className="font-display text-4xl sm:text-7xl lg:text-8xl font-extrabold text-[#F5F6FA] tracking-tight leading-[0.98] drop-shadow-[0_0_24px_rgba(245,246,250,0.146)]">
              Every battle starts on the floor.
            </h1>

            <p className="text-[#B4B9D6] text-base sm:text-xl max-w-lg leading-relaxed">
              120-second live push-up duels judged on-device.
            </p>

            {/* Text-Free Hexagonal/Diamond HUD Countdown with Ticking Animation */}
            <div className="relative py-1 flex items-center justify-start">
              <div className="relative inline-flex items-center justify-center px-8 sm:px-12 py-3.5 sm:py-5">
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  viewBox="0 0 360 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polygon
                    points="180,-12 225,14 135,14"
                    fill="none"
                    stroke={GOLDEN_PALETTE.orange}
                    strokeWidth="2"
                    strokeOpacity="0.854"
                  />
                  <polygon
                    points="180,112 215,88 145,88"
                    fill="none"
                    stroke={GOLDEN_PALETTE.amber}
                    strokeWidth="2"
                    strokeOpacity="0.854"
                  />
                  <polygon points="180,104 190,92 170,92" fill={GOLDEN_PALETTE.ink} fillOpacity="0.854" />
                  <polygon
                    points="26,8 334,8 356,50 334,92 26,92 4,50"
                    fill={GOLDEN_PALETTE.void}
                    fillOpacity="0.96"
                    stroke={GOLDEN_PALETTE.orange}
                    strokeWidth="3"
                  />
                  <polygon
                    points="32,14 328,14 346,50 328,86 32,86 14,50"
                    fill="none"
                    stroke={GOLDEN_PALETTE.inkSecondary}
                    strokeWidth="1"
                    strokeOpacity={GOLDEN_PALETTE.alpha.phi2}
                  />
                </svg>

                <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 font-mono-code text-xl sm:text-4xl font-black tracking-wider text-[#F5F6FA] drop-shadow-[0_0_16px_rgba(255,85,0,0.55)]">
                  <TickingSegment value={pad(countdown.days)} reduceMotion={shouldReduceMotion} />
                  <span className="text-[#FF5500] animate-pulse">:</span>
                  <TickingSegment value={pad(countdown.hours)} reduceMotion={shouldReduceMotion} />
                  <span className="text-[#FF5500] animate-pulse">:</span>
                  <TickingSegment value={pad(countdown.minutes)} reduceMotion={shouldReduceMotion} />
                  <span className="text-[#FF5500] animate-pulse">:</span>
                  <TickingSegment value={pad(countdown.seconds)} reduceMotion={shouldReduceMotion} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 sm:gap-10 pt-1 border-t border-[#B4B9D6]/15">
              {[
                { value: '120s', label: 'LIVE DUELS' },
                { value: '90°', label: 'AI DEPTH LOCK' },
                { value: '0%', label: 'CLOUD VIDEO' },
              ].map((stat) => (
                <div key={stat.label} className="pt-3 sm:pt-4">
                  <div className="font-mono-code text-2xl sm:text-4xl font-bold text-[#F5F6FA]">{stat.value}</div>
                  <div className="font-mono-code text-[10px] sm:text-xs tracking-[0.16em] text-[#767CA3] mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-7 gap-y-5">
              <motion.button
                type="button"
                onClick={onJoinWaitlist}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="inline-flex items-center gap-2 px-8 py-4 bg-[#FF5500] hover:bg-[#D94800] text-[#F5F6FA] font-mono-code text-sm font-bold tracking-[0.14em] uppercase shadow-[0_0_28px_-4px_rgba(255,85,0,0.618)] cursor-pointer shrink-0"
                style={{
                  clipPath:
                    'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                  willChange: 'transform',
                }}
              >
                <span>Join waitlist</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <button
                type="button"
                onClick={onViewCard}
                className="inline-flex items-center gap-2 px-6 py-4 bg-black/60 hover:bg-black/80 border border-[#B4B9D6]/25 hover:border-[#FFAA00]/60 text-[#F5F6FA] font-mono-code text-sm font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors shrink-0"
                style={{
                  clipPath:
                    'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                }}
              >
                <span>View card</span>
              </button>

              <EnrolledFaceCount size="lg" />
            </div>
          </div>
        </div>

        {/* DETAIL 2 — Bottom-Right Edge (Right-Aligned Text, Sticks to Right Edge) */}
        <div
          id="ai-judge"
          className={`edge-panel-2 ${
            shouldReduceMotion
              ? ''
              : 'absolute inset-x-5 sm:inset-x-10 inset-y-0 md:inset-y-auto md:left-auto md:bottom-10 md:right-10 lg:right-14 pt-20 md:pt-0'
          } flex items-center md:items-end`}
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="max-w-lg w-full space-y-5 text-left md:text-right">
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold text-[#F5F6FA] leading-[1.02]">
              90° depth. Zero half-reps.
            </h2>

            <p className="text-[#B4B9D6] text-base sm:text-xl leading-relaxed">
              Every rep is verified locally on your device at 60 FPS with zero cloud video stored.
            </p>

            <div className="flex flex-wrap gap-10 pt-2 border-t border-[#B4B9D6]/10 md:justify-end">
              <div className="pt-3">
                <div className="font-mono-code text-3xl sm:text-4xl font-bold text-[#F5F6FA]">60 FPS</div>
                <div className="text-sm text-[#767CA3] mt-1">On-device inference</div>
              </div>
              <div className="pt-3">
                <div className="font-mono-code text-3xl sm:text-4xl font-bold text-[#FF5500]">90°</div>
                <div className="text-sm text-[#767CA3] mt-1">Verified lockout</div>
              </div>
            </div>
          </div>
        </div>

        {/* DETAIL 3 — Bottom-Left Edge (Left-Aligned Text, Sticks to Left Edge) */}
        <div
          id="matchups"
          className={`edge-panel-3 ${
            shouldReduceMotion
              ? ''
              : 'absolute inset-x-5 sm:inset-x-10 inset-y-0 md:inset-y-auto md:right-auto md:bottom-10 md:left-10 lg:left-14 pt-20 md:pt-0'
          } flex items-center md:items-end`}
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="max-w-xl w-full space-y-6 text-left">
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold text-[#F5F6FA] leading-[1.02]">
              1v1 live matchups.
            </h2>

            <p className="text-[#B4B9D6] text-base sm:text-xl leading-relaxed">
              Battle rivals head-to-head and climb gym and national leaderboards.
            </p>

            <div className="space-y-4 pt-2 border-t border-[#B4B9D6]/10">
              <div className="pt-3">
                <div className="flex items-center justify-between text-sm font-mono-code text-[#B4B9D6] mb-2">
                  <span>@ARJUN_99</span>
                  <span className="text-[#F5F6FA] font-bold">48 reps</span>
                </div>
                <div className="h-2 bg-[#B4B9D6]/10 overflow-hidden">
                  <div className="h-full w-4/5 bg-gradient-to-r from-[#FF5500] to-[#FFAA00]" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm font-mono-code text-[#767CA3] mb-2">
                  <span>@KABIR_FIT</span>
                  <span className="text-[#B4B9D6] font-bold">44 reps</span>
                </div>
                <div className="h-2 bg-[#B4B9D6]/10 overflow-hidden">
                  <div className="h-full w-3/4 bg-[#5E68B8]/65" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
