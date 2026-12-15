import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, ShieldCheck, Trophy } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ScrollStoryShowcaseProps {
  onJoinWaitlist: () => void;
}

const PHASE_CAPTIONS = [
  { range: '01', text: 'Every battle starts on the floor.' },
  { range: '02', text: 'Tracked rep by rep. Built for speed.' },
  { range: '03', text: '1v1 live matchups. Zero excuses.' },
  { range: '04', text: 'Lock in your spot before launch.' },
];

export function ScrollStoryShowcase({ onJoinWaitlist }: ScrollStoryShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [activePhase, setActivePhase] = useState(shouldReduceMotion ? 3 : 0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
        () => {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top top',
              end: '+=300%',
              pin: true,
              scrub: 1,
              onUpdate: (self) => {
                const p = self.progress;
                if (p < 0.25) setActivePhase(0);
                else if (p < 0.55) setActivePhase(1);
                else if (p < 0.85) setActivePhase(2);
                else setActivePhase(3);
              },
            },
          });

          // Phase 1 (0.00 - 0.25): Arena grid and base floor mat snap in
          tl.fromTo(
            '.assembly-floor',
            { autoAlpha: 0, scale: 0.92, y: 30 },
            { autoAlpha: 1, scale: 1, y: 0, duration: 0.25, ease: 'power2.out' }
          )
            // Phase 2 (0.25 - 0.55): Pose-tracking frame, joint markers, and rep-counter HUD lock in
            .fromTo(
              '.assembly-pose',
              { autoAlpha: 0, y: 32, scale: 0.95 },
              { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power2.out' }
            )
            // Phase 3 (0.55 - 0.85): Left and right 1v1 challenger panels, streak badges, and score bars
            .fromTo(
              '.assembly-challenger-left',
              { autoAlpha: 0, x: -48 },
              { autoAlpha: 1, x: 0, duration: 0.25, ease: 'power3.out' }
            )
            .fromTo(
              '.assembly-challenger-right',
              { autoAlpha: 0, x: 48 },
              { autoAlpha: 1, x: 0, duration: 0.25, ease: 'power3.out' },
              '<'
            )
            // Phase 4 (0.85 - 1.00): Full 2D match board completes
            .fromTo(
              '.assembly-cta',
              { autoAlpha: 0, y: 20 },
              { autoAlpha: 1, y: 0, duration: 0.15, ease: 'power2.out' }
            );
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  return (
    <section
      id="story-showcase"
      ref={containerRef}
      className="relative w-full min-h-screen bg-[#040711] border-b-4 border-black overflow-hidden py-14 md:py-16 flex flex-col justify-center"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 w-full">
        {/* Swapping Phase Caption */}
        <div className="text-center mb-8">
          <p className="font-mono-code text-xs text-[#FF9900] tracking-widest mb-2">
            PHASE {PHASE_CAPTIONS[activePhase].range} / 04
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-black text-[#F0F4FF] tracking-tight">
            {PHASE_CAPTIONS[activePhase].text}
          </h2>
        </div>

        {/* 2D Scroll-Assembled Match Board */}
        <div className="relative bg-[#080D1A] border-3 border-black p-5 sm:p-8 shadow-[10px_10px_0_0_#FF5500]">
          {/* Phase 1: Arena Grid & Base Floor Mat */}
          <div
            className="assembly-floor relative rounded-none border-2 border-[#142347] bg-[#040711] p-4 sm:p-6 overflow-hidden"
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#FF5500_1.5px,transparent_1.5px)] [background-size:18px_18px]" />

            {/* Phase 3: Left & Right 1v1 Challenger Panels */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div
                className="md:col-span-4 assembly-challenger-left bg-[#080D1A] border-2 border-black p-4 shadow-[4px_4px_0_0_#FF5500]"
                style={{ willChange: 'transform, opacity' }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-code text-xs font-bold text-[#F0F4FF]">@ARJUN_99</span>
                  <span className="inline-flex items-center gap-1 bg-[#FF5500] text-white font-mono-code text-[11px] font-bold px-2 py-0.5">
                    <Flame className="w-3 h-3" /> 14 STREAK
                  </span>
                </div>
                <div className="font-mono-code text-3xl font-black text-[#F0F4FF]">48 REPS</div>
                <div className="mt-2 h-2 bg-[#040711] border border-black overflow-hidden">
                  <div className="h-full w-4/5 bg-[#FF5500]" />
                </div>
              </div>

              {/* Phase 2: Pose-Tracking Frame, Joint Markers & Rep-Counter HUD */}
              <div
                className="md:col-span-4 assembly-pose bg-[#040711] border-2 border-[#FF5500] p-4 flex flex-col items-center justify-center"
                style={{ willChange: 'transform, opacity' }}
              >
                <div className="flex items-center gap-2 font-mono-code text-[11px] text-[#FF9900] font-bold mb-2">
                  <ShieldCheck className="w-4 h-4 text-[#FF5500]" />
                  <span>90° ELBOW LOCK • AI JUDGE</span>
                </div>
                <svg className="w-full h-36" viewBox="0 0 260 130">
                  <line x1="60" y1="50" x2="120" y2="75" stroke="#FF9900" strokeWidth="3" />
                  <line x1="120" y1="75" x2="190" y2="95" stroke="#FF5500" strokeWidth="3" />
                  <circle cx="60" cy="50" r="8" className="fill-[#FF5500]/40 stroke-[#FF9900] stroke-2" />
                  <circle cx="120" cy="75" r="5" className="fill-[#FF5500]" />
                  <circle cx="190" cy="95" r="5" className="fill-[#FF5500]" />
                  <line x1="20" y1="112" x2="240" y2="112" stroke="#FF5500" strokeWidth="1.5" strokeDasharray="4 4" />
                </svg>
                <div className="font-mono-code text-xs text-[#F0F4FF] font-bold">
                  VALID REP • 1.2s TEMPO
                </div>
              </div>

              <div
                className="md:col-span-4 assembly-challenger-right bg-[#080D1A] border-2 border-black p-4 shadow-[4px_4px_0_0_#FF9900]"
                style={{ willChange: 'transform, opacity' }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-code text-xs font-bold text-[#F0F4FF]">@KABIR_FIT</span>
                  <span className="inline-flex items-center gap-1 bg-[#142347] text-[#FF9900] font-mono-code text-[11px] font-bold px-2 py-0.5">
                    <Trophy className="w-3 h-3" /> RANK #04
                  </span>
                </div>
                <div className="font-mono-code text-3xl font-black text-[#F0F4FF]">44 REPS</div>
                <div className="mt-2 h-2 bg-[#040711] border border-black overflow-hidden">
                  <div className="h-full w-3/4 bg-[#FF9900]" />
                </div>
              </div>
            </div>
          </div>

          {/* Phase 4: CTA into Beta Signup */}
          <div
            className="assembly-cta mt-6 flex flex-col sm:flex-row items-center justify-between gap-4"
            style={{ willChange: 'transform, opacity' }}
          >
            <p className="text-sm text-[#C2D4FF]">
              Ready to test your form in live 1v1 push-up battles?
            </p>
            <motion.button
              type="button"
              onClick={onJoinWaitlist}
              whileHover={shouldReduceMotion ? undefined : { scale: 1.02, y: -2 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className="px-6 py-3 bg-[#FF5500] hover:bg-[#CC4400] text-white font-mono-code text-sm font-bold border-2 border-black shadow-[4px_4px_0_0_#000] cursor-pointer"
              style={{ willChange: 'transform' }}
            >
              Join waitlist
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
