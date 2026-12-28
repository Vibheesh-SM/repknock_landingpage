import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { TypeRevealText } from './TypeReveal';

const FAQS = [
  {
    q: 'How does the AI rep judge prevent cheating?',
    a: 'Our on-device pose model tracks shoulder, elbow, and wrist angles at 60 FPS and only counts a rep after a full 90° bend and lockout.',
  },
  {
    q: 'How do daily streaks and streak freezes work?',
    a: 'Do more than 5 push-ups in a day, solo or in online duels, and your streak goes up by 1. A streak freeze you already have saves a day you miss. Get freezes with dumbbells or the VIP Pass.',
  },
  {
    q: 'How do I get avatar muscles, outfits, and emotes?',
    a: 'Muscles grow from your counted reps. Outfits, emotes, and gear are in the Shop for dumbbells, and some also for coins. You earn coins in Quick Matches and from new levels and ranks.',
  },
  {
    q: 'How do State and National leaderboards update?',
    a: 'Every 120-second ranked 1v1 duel adjusts your Rating Points (RP) within your tier bracket and updates your Gym Guild, State, and All-India leaderboard placement.',
  },
  {
    q: 'Is my camera feed uploaded or stored?',
    a: 'Never. All computer vision runs locally on your device—zero video frames ever leave your phone.',
  },
  {
    q: 'When does beta access open?',
    a: 'Waitlist members receive early Android APK and iOS TestFlight invites ahead of launch.',
  },
];

export function CompactFAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="faq"
      className="min-h-screen w-full flex items-center justify-center px-5 sm:px-8 py-20 overflow-x-hidden"
    >
      <motion.div
        initial={shouldReduceMotion ? undefined : { opacity: 0, x: 96 }}
        whileInView={shouldReduceMotion ? undefined : { opacity: 1, x: 0 }}
        viewport={{ once: false, amount: 0.15 }}
        transition={{ type: 'spring', stiffness: 190, damping: 24 }}
        className="max-w-xl w-full"
        style={{ willChange: 'transform, opacity' }}
      >
        <TypeRevealText
          as="h2"
          text="FAQ"
          className="font-display text-4xl sm:text-5xl font-extrabold text-[#F5F6FA] mb-6"
          charDelay={0.03}
        />

        <div className="divide-y divide-[#B4B9D6]/10 border-t border-b border-[#B4B9D6]/10">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between text-left text-base sm:text-lg font-semibold text-[#F5F6FA] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#FF5500]' : 'text-[#767CA3]'
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                      animate={shouldReduceMotion ? undefined : { opacity: 1, height: 'auto' }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 text-sm sm:text-base text-[#B4B9D6] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
