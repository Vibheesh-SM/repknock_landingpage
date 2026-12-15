import React from 'react';
import { Crosshair, Eye, ShieldCheck } from 'lucide-react';

export const AntiCheatShowcase: React.FC = () => {
  return (
    <section id="anti-cheat" className="w-full py-12 border-b border-[#B4B9D6]/10 bg-[#050509]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-6 mb-8 shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="bg-[#FF5500] text-[#F5F6FA] font-mono-code font-bold text-xs px-2.5 py-0.5 border border-black uppercase">
              SPEC C5 // THE CORE OF REPKNOCK
            </span>
            <span className="text-xs font-mono-code text-[#FFAA00]">
              REAL-TIME 60 FPS COMPUTER VISION
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl text-[#F5F6FA]">
            ANTI-CHEAT & SKELETAL REP VALIDATION
          </h2>
          <p className="font-mono-code text-xs sm:text-sm text-[#B4B9D6] mt-2 max-w-2xl">
            In competitive fitness, a half-rep is zero reps. Repknock isolates 33 anatomical landmarks directly on your device to guarantee fairness.
          </p>
        </div>

        {/* Feature Grid - 3 Clean Golden-Ratio Obsidian Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1 */}
          <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)] flex flex-col justify-between hover:shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)] transition-all">
            <div>
              <div className="w-10 h-10 bg-[#FF5500] text-[#F5F6FA] border border-[#B4B9D6]/10 rounded-xl flex items-center justify-center font-bold mb-4 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
                <Crosshair className="w-5 h-5 text-[#FFAA00]" />
              </div>
              <h3 className="font-display text-lg text-[#F5F6FA] mb-2">90° ELBOW EXTENSION GATE</h3>
              <p className="font-mono-code text-xs text-[#B4B9D6] leading-relaxed mb-4">
                Calculates the geometric angle between shoulder, elbow, and wrist to confirm full depth before registering rep completion.
              </p>
            </div>
            <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2.5 font-mono-code text-xs space-y-1">
              <div className="flex justify-between text-[#767CA3]">
                <span>DEPTH THRESHOLD:</span>
                <span className="text-[#FFAA00] font-bold">&le; 90° EXTENSION</span>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)] flex flex-col justify-between hover:shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)] transition-all">
            <div>
              <div className="w-10 h-10 bg-[#FF5500] text-[#F5F6FA] border border-[#B4B9D6]/10 rounded-xl flex items-center justify-center font-bold mb-4 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
                <Eye className="w-5 h-5 text-[#FFAA00]" />
              </div>
              <h3 className="font-display text-lg text-[#F5F6FA] mb-2">T-SHIRT SAGGING DETECTOR</h3>
              <p className="font-mono-code text-xs text-[#B4B9D6] leading-relaxed mb-4">
                Locks onto skeletal joints instead of fabric contours. Sagging shirts or hip dips cannot fake chest-to-ground depth.
              </p>
            </div>
            <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2.5 font-mono-code text-xs space-y-1">
              <div className="flex justify-between text-[#767CA3]">
                <span>TORSO INTEGRITY:</span>
                <span className="text-[#FFAA00] font-bold">PELVIC AXIS LOCK</span>
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)] flex flex-col justify-between hover:shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)] transition-all">
            <div>
              <div className="w-10 h-10 bg-[#FF5500] text-[#F5F6FA] border border-[#B4B9D6]/10 rounded-xl flex items-center justify-center font-bold mb-4 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
                <ShieldCheck className="w-5 h-5 text-[#FFAA00]" />
              </div>
              <h3 className="font-display text-lg text-[#F5F6FA] mb-2">CRYPTOGRAPHIC AUDIT</h3>
              <p className="font-mono-code text-xs text-[#B4B9D6] leading-relaxed mb-4">
                Telemetry and rep frequency timestamps are signed and server-verified. Memory alterations and video loops trigger instant quarantine.
              </p>
            </div>
            <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2.5 font-mono-code text-xs space-y-1">
              <div className="flex justify-between text-[#767CA3]">
                <span>TRANSMISSION:</span>
                <span className="text-[#FFAA00] font-bold">HMAC TELEMETRY</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
