import React, { useEffect, useRef, useState } from 'react';
import { Flame, Swords, UserCog, Sparkles, Trophy } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { FEATURE_CARDS, type FeatureCardSpec } from '../data/content';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CARD_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  tracker: Flame,
  duels: Swords,
  avatar: UserCog,
  'game-ui': Sparkles,
  rankings: Trophy,
};

const CARD_FOCUS_PROGRESS = [0.09, 0.29, 0.49, 0.69, 0.89] as const;

type DeviceOrientationPermissionAPI = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function MinimalFeatureCard({
  card,
  index,
  isInteractive,
  shouldReduceMotion,
  gyroTilt,
  onRequestGyro,
}: {
  card: FeatureCardSpec;
  index: number;
  isInteractive: boolean;
  shouldReduceMotion: boolean;
  gyroTilt: { rx: number; ry: number } | null;
  onRequestGyro: () => void;
}) {
  const Icon = CARD_ICONS[card.id] ?? Flame;
  const cardRef = useRef<HTMLDivElement>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24, mass: 0.6 });

  useEffect(() => {
    if (shouldReduceMotion || !isInteractive) {
      rawRotateX.set(0);
      rawRotateY.set(0);
      return;
    }
    if (gyroTilt) {
      rawRotateX.set(gyroTilt.rx);
      rawRotateY.set(gyroTilt.ry);
    }
  }, [gyroTilt, isInteractive, shouldReduceMotion, rawRotateX, rawRotateY]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !isInteractive || e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(clamp(nx * 20, -10, 10));
    rawRotateX.set(clamp(-ny * 20, -10, 10));
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={onRequestGyro}
      onClick={onRequestGyro}
      style={
        shouldReduceMotion
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 1000,
              transformStyle: 'preserve-3d',
              willChange: 'transform',
            }
      }
      className="relative w-full min-h-[320px] sm:min-h-[420px] lg:min-h-[470px] flex flex-col justify-between rounded-3xl bg-black/82 backdrop-blur-xl p-7 sm:p-10 lg:p-12 select-none shadow-[0_28px_80px_-20px_rgba(0,0,0,0.95)]"
    >
      <div>
        {/* Minimal Header: Icon + Index */}
        <div className="flex items-center justify-between mb-5 sm:mb-7">
          <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-[#F5F6FA]/90" />
          <span className="font-mono-code text-xs sm:text-sm text-[#767CA3] tracking-widest">
            {card.number}
          </span>
        </div>

        <h3 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F5F6FA] tracking-tight leading-tight">
          {card.title}
        </h3>
        <p className="text-xs sm:text-base font-mono-code text-[#767CA3] tracking-wide mt-1.5 sm:mt-2">
          {card.subtitle}
        </p>
      </div>

      {/* Scroll-Revealed Plain Text Lines */}
      <div className="space-y-4 sm:space-y-6 mt-6 sm:mt-8">
        {card.lines.map((line, lIdx) => (
          <div
            key={line.label}
            className={`deck-line-${index}-${lIdx + 1}`}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="text-base sm:text-xl font-semibold text-[#F5F6FA]">{line.label}</div>
            <p className="text-xs sm:text-base text-[#B4B9D6] leading-relaxed mt-0.5 sm:mt-1">
              {line.detail}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function FeatureDeckSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [activeCard, setActiveCard] = useState(0);
  const [gyroTilt, setGyroTilt] = useState<{ rx: number; ry: number } | null>(null);
  const [gyroListening, setGyroListening] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (!isCoarsePointer) return false;
    const OrientationEvent = window.DeviceOrientationEvent as DeviceOrientationPermissionAPI | undefined;
    return Boolean(OrientationEvent && typeof OrientationEvent.requestPermission !== 'function');
  });
  const baseOrientationRef = useRef<{ beta: number; gamma: number } | null>(null);

  useEffect(() => {
    if (!gyroListening || shouldReduceMotion) return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      if (!baseOrientationRef.current) {
        baseOrientationRef.current = { beta: e.beta, gamma: e.gamma };
      }
      const dBeta = e.beta - baseOrientationRef.current.beta;
      const dGamma = e.gamma - baseOrientationRef.current.gamma;

      setGyroTilt({
        rx: clamp(-dBeta * 0.35, -10, 10),
        ry: clamp(dGamma * 0.35, -10, 10),
      });
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [gyroListening, shouldReduceMotion]);

  const handleRequestGyro = async () => {
    if (shouldReduceMotion || gyroListening || typeof window === 'undefined') return;
    const OrientationEvent = window.DeviceOrientationEvent as DeviceOrientationPermissionAPI | undefined;
    if (OrientationEvent && typeof OrientationEvent.requestPermission === 'function') {
      try {
        const result = await OrientationEvent.requestPermission();
        if (result === 'granted') {
          setGyroListening(true);
        }
      } catch {
        // Ignore if permission denied or unavailable
      }
    }
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      const setupDeckTimeline = (isDesktop: boolean) => {
        ScrollTrigger.config({ ignoreMobileResize: true });

        const sideX = isDesktop ? 560 : 120;
        const farX = isDesktop ? 1020 : 220;
        const sideAlpha = isDesktop ? 0.25 : 0;
        const sideScale = isDesktop ? 0.84 : 0.92;
        const sideRot = isDesktop ? 14 : 0;
        const total = FEATURE_CARDS.length;

        FEATURE_CARDS.forEach((_, i) => {
          const cardSel = `.deck-card-${i}`;
          if (i === 0) {
            gsap.set(cardSel, { x: 0, scale: 1, rotateY: 0, autoAlpha: 1, zIndex: 20 });
            gsap.set(`.deck-line-${i}-1`, { autoAlpha: 0, y: 14 });
            gsap.set(`.deck-line-${i}-2`, { autoAlpha: 0, y: 16 });
          } else if (i === 1) {
            gsap.set(cardSel, {
              x: sideX,
              scale: sideScale,
              rotateY: -sideRot,
              autoAlpha: sideAlpha,
              zIndex: 10,
            });
            gsap.set(`.deck-line-${i}-1`, { autoAlpha: 0, y: 14 });
            gsap.set(`.deck-line-${i}-2`, { autoAlpha: 0, y: 16 });
          } else {
            gsap.set(cardSel, {
              x: farX,
              scale: 0.72,
              rotateY: -sideRot,
              autoAlpha: 0,
              zIndex: 1,
            });
            gsap.set(`.deck-line-${i}-1`, { autoAlpha: 0, y: 14 });
            gsap.set(`.deck-line-${i}-2`, { autoAlpha: 0, y: 16 });
          }
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            id: 'feature-deck-pin',
            trigger: containerRef.current,
            start: 'top top',
            end: isDesktop ? '+=320%' : '+=280%',
            pin: true,
            anticipatePin: 1,
            scrub: 0.75,
            onUpdate: (self) => {
              const p = self.progress;
              const nextIdx =
                p < 0.2 ? 0 : p < 0.4 ? 1 : p < 0.6 ? 2 : p < 0.8 ? 3 : 4;
              setActiveCard((prev) => (prev === nextIdx ? prev : nextIdx));
            },
          },
        });

        for (let i = 0; i < total; i++) {
          const base = i * 0.2;

          // Reveal the two text lines one by one inside the focused card
          tl.to(
            `.deck-line-${i}-1`,
            { autoAlpha: 1, y: 0, duration: 0.045, ease: 'power2.out' },
            base + 0.005
          ).to(
            `.deck-line-${i}-2`,
            { autoAlpha: 1, y: 0, duration: 0.045, ease: 'power2.out' },
            base + 0.04
          );

          if (i < total - 1) {
            const shiftAt = base + 0.125;
            const shiftDur = 0.075;

            if (i - 1 >= 0) {
              tl.to(
                `.deck-card-${i - 1}`,
                {
                  x: -farX,
                  scale: 0.72,
                  rotateY: sideRot,
                  autoAlpha: 0,
                  zIndex: 1,
                  duration: shiftDur,
                  ease: 'power2.inOut',
                },
                shiftAt
              );
            }

            tl.to(
              `.deck-card-${i}`,
              {
                x: -sideX,
                scale: sideScale,
                rotateY: sideRot,
                autoAlpha: sideAlpha,
                zIndex: 10,
                duration: shiftDur,
                ease: 'power2.inOut',
              },
              shiftAt
            ).to(
              `.deck-card-${i + 1}`,
              {
                x: 0,
                scale: 1,
                rotateY: 0,
                autoAlpha: 1,
                zIndex: 20,
                duration: shiftDur,
                ease: 'power2.inOut',
              },
              shiftAt
            );

            if (i + 2 < total) {
              tl.to(
                `.deck-card-${i + 2}`,
                {
                  x: sideX,
                  scale: sideScale,
                  rotateY: -sideRot,
                  autoAlpha: sideAlpha,
                  zIndex: 10,
                  duration: shiftDur,
                  ease: 'power2.inOut',
                },
                shiftAt
              );
            }
          }
        }

        ScrollTrigger.refresh();
      };

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        setupDeckTimeline(true);
      });

      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
        setupDeckTimeline(false);
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const jumpToCard = (index: number) => {
    const trigger = ScrollTrigger.getById('feature-deck-pin');
    if (trigger) {
      const targetY =
        trigger.start + (trigger.end - trigger.start) * CARD_FOCUS_PROGRESS[index];
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="features"
      ref={containerRef}
      className={`relative z-10 w-full ${
        shouldReduceMotion ? 'min-h-screen py-24' : 'h-screen'
      } overflow-hidden flex flex-col justify-center pt-24 pb-8 px-5 sm:px-10`}
    >
      <div className="max-w-7xl mx-auto w-full flex flex-col items-center">
        <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-[#F5F6FA] tracking-tight text-center mb-5 sm:mb-8">
          Features
        </h2>

        {/* Unified Pinned One-by-One Card Stage (Desktop + Mobile) */}
        {!shouldReduceMotion ? (
          <>
            <div
              className="relative w-full h-[350px] sm:h-[440px] lg:h-[490px] flex items-center justify-center"
              style={{ perspective: '1400px' }}
            >
              {FEATURE_CARDS.map((card, index) => {
                const isActive = activeCard === index;
                return (
                  <div
                    key={card.id}
                    className={`deck-card-${index} absolute w-[calc(100vw-2.5rem)] max-w-[400px] md:max-w-none md:w-[480px] lg:w-[540px] ${
                      isActive ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
                  >
                    <MinimalFeatureCard
                      card={card}
                      index={index}
                      isInteractive={isActive}
                      shouldReduceMotion={shouldReduceMotion}
                      gyroTilt={gyroTilt}
                      onRequestGyro={handleRequestGyro}
                    />
                  </div>
                );
              })}
            </div>

            {/* Minimal Dot Indicators */}
            <div className="flex items-center gap-2.5 mt-6 sm:mt-8">
              {FEATURE_CARDS.map((card, idx) => {
                const isActive = activeCard === idx;
                return (
                  <button
                    key={card.id}
                    type="button"
                    aria-label={card.title}
                    onClick={() => jumpToCard(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      isActive
                        ? 'w-7 bg-[#F5F6FA]'
                        : 'w-2 bg-[#B4B9D6]/25 hover:bg-[#B4B9D6]/55'
                    }`}
                  />
                );
              })}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            {FEATURE_CARDS.map((card, index) => (
              <div key={card.id} className="w-full max-w-[500px] mx-auto">
                <MinimalFeatureCard
                  card={card}
                  index={index}
                  isInteractive={false}
                  shouldReduceMotion={shouldReduceMotion}
                  gyroTilt={null}
                  onRequestGyro={handleRequestGyro}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
