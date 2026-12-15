import React from 'react';
import { X, ShieldCheck, ArrowRight } from 'lucide-react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import type { EnrollmentReceipt } from '../lib/enrollment';
import repknockLogo from '../assets/repknock-logo.png';

interface DigitalCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipt: EnrollmentReceipt | null;
  onJoinWaitlist: () => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export const DigitalCardModal: React.FC<DigitalCardModalProps> = ({
  isOpen,
  onClose,
  receipt,
  onJoinWaitlist,
}) => {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 22 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 22 });
  const sheenBg = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255, 85, 0, 0.18), rgba(255, 170, 0, 0.06) 42%, transparent 72%)`;

  if (!isOpen) return null;

  const enrollmentNum = receipt?.enrollmentNumber ?? 268;
  const formattedNum = `#${String(enrollmentNum).padStart(3, '0')}`;
  const callsign = receipt?.callsign ? `@${receipt.callsign}` : '@YOUR_CALLSIGN';
  const platform = receipt?.platform ?? 'ANDROID';
  const specialty = receipt?.specialty ?? 'EARLY FOUNDER';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const nx = px / 100 - 0.5;
    const ny = py / 100 - 0.5;

    rawRotateY.set(clamp(nx * 20, -10, 10));
    rawRotateX.set(clamp(-ny * 20, -10, 10));
    sheenX.set(px);
    sheenY.set(py);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    sheenX.set(50);
    sheenY.set(50);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 sm:px-6"
      role="dialog"
      aria-modal="true"
      aria-label="Early User Digital Card"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[560px]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close card"
          className="absolute -top-11 right-0 inline-flex items-center gap-1.5 text-xs font-mono-code text-[#B4B9D6] hover:text-[#F5F6FA] cursor-pointer"
        >
          <span>CLOSE</span>
          <X className="w-4 h-4" />
        </button>

        <motion.div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={
            shouldReduceMotion
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  transformPerspective: 1200,
                  transformStyle: 'preserve-3d',
                  willChange: 'transform',
                }
          }
          className="relative w-full aspect-[1.586/1] rounded-3xl bg-black/88 backdrop-blur-xl p-6 sm:p-9 flex flex-col justify-between shadow-[0_36px_100px_-20px_rgba(255,85,0,0.32)] overflow-hidden select-none"
        >
          {/* Subtle Orange Glossy Shimmer */}
          {!shouldReduceMotion && (
            <motion.div
              className="pointer-events-none absolute inset-0"
              style={{ background: sheenBg }}
              aria-hidden="true"
            />
          )}

          {/* Oversized Matte Repknock Logo wrapping the right edge (half visible) */}
          <img
            src={repknockLogo}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute z-[1] -right-28 sm:-right-32 top-1/2 -translate-y-1/2 w-56 h-56 sm:w-72 sm:h-72 object-contain opacity-20"
          />

          {/* Top Row: Brand Logo + Enrollment Number */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <img
                src={repknockLogo}
                alt="RepKnock"
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
              />
              <span className="font-mono-code text-xs sm:text-sm font-bold tracking-[0.22em] text-[#F5F6FA]">
                REPKNOCK
              </span>
            </div>

            <span className="font-mono-code text-base sm:text-xl font-black text-[#FFAA00] tracking-widest">
              {formattedNum}
            </span>
          </div>

          {/* Middle Row: Callsign */}
          <div className="relative z-10 my-auto space-y-1.5 max-w-[78%]">
            <div className="font-mono-code text-[10px] sm:text-xs tracking-[0.18em] text-[#767CA3] uppercase">
              {receipt ? 'VERIFIED EARLY MEMBER' : 'FOUNDER CARD PREVIEW'}
            </div>
            <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-[#F5F6FA] tracking-tight truncate">
              {callsign}
            </h3>
          </div>

          {/* Bottom Row: Specialty, Platform & Status */}
          <div className="relative z-10 flex items-end justify-between gap-4 pt-3 sm:pt-4 border-t border-[#B4B9D6]/15 font-mono-code">
            <div className="flex items-center gap-6 sm:gap-8">
              <div>
                <div className="text-[#767CA3] text-[9px] sm:text-[10px] tracking-[0.16em]">
                  SPECIALTY
                </div>
                <div className="text-[#F5F6FA] text-xs sm:text-sm font-bold mt-0.5">
                  {specialty}
                </div>
              </div>
              <div>
                <div className="text-[#767CA3] text-[9px] sm:text-[10px] tracking-[0.16em]">
                  PLATFORM
                </div>
                <div className="text-[#F5F6FA] text-xs sm:text-sm font-bold mt-0.5">
                  {platform}
                </div>
              </div>
            </div>

            {receipt ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[#FFAA00] font-bold shrink-0">
                <ShieldCheck className="w-4 h-4" />
                <span>RESERVED</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJoinWaitlist();
                }}
                className="inline-flex items-center gap-1 text-xs text-[#FF5500] hover:text-[#FFAA00] font-bold cursor-pointer shrink-0"
              >
                <span>Claim now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
