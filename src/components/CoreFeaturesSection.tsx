import React from 'react';
import { APP_SPECS_P0 } from '../data/content';
import { ShieldCheck, Crosshair, Swords, Users, Trophy, Sparkles } from 'lucide-react';

export const CoreFeaturesSection: React.FC = () => {
  return (
    <section className="w-full py-10 bg-[#050509] border-b-4 border-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="bg-[#FF5500] text-[#F5F6FA] border-4 border-black p-4 sm:p-6 mb-6 shadow-[8px_8px_0_0_#000]">
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-[#050509] text-[#FFAA00] font-mono-code font-black text-xs px-2 py-0.5 border border-black uppercase">
              SPECIFICATION BLUEPRINT // SECTIONS C1 - C6
            </span>
            <span className="bg-[#0A0B14] text-[#F5F6FA] font-mono-code text-xs px-2 py-0.5 font-bold border border-black">
              P0 LAUNCH REQUIREMENTS
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-black leading-none text-[#050509]">
            THE 6 PILLARS OF COMPETITIVE REPKNOCK
          </h2>
          <p className="font-mono-code text-xs sm:text-sm text-[#050509] font-bold mt-2 max-w-3xl">
            Derived directly from the developer handoff notes. Everything built for speed, biometric precision, and battle-royale excitement.
          </p>
        </div>

        {/* Dense 6-Grid Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {APP_SPECS_P0.map((item) => (
            <div
              key={item.id}
              className="bg-[#0A0B14] border-4 border-black p-5 shadow-[6px_6px_0_0_#000] hover:shadow-[6px_6px_0_0_#FF5500] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3 border-b-2 border-[#232742] pb-2">
                  <span className={`${item.bg} text-[#050509] font-mono-code font-black text-xs px-2 py-0.5 border-2 border-black`}>
                    SPEC {item.id}
                  </span>
                  <span className="font-mono-code text-[11px] text-[#767CA3] font-bold">
                    {item.tag}
                  </span>
                </div>
                <h3 className="font-display text-xl text-[#F5F6FA] mb-2 leading-tight">
                  {item.title}
                </h3>
                <p className="font-mono-code text-xs text-[#B4B9D6] leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t-2 border-[#16192B] font-mono-code text-[10px] text-[#767CA3] flex items-center justify-between">
                <span>STATUS: VERIFIED SPEC</span>
                <span className="text-[#FFAA00]">PRIORITY: P0 CORE</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
