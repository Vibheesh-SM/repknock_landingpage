import React from 'react';
import { Crown, Trophy, Check, Ticket, Sparkles } from 'lucide-react';
import { VIP_PERKS, RANK_TIERS } from '../data/content';

interface VIPProps {
  onOpenWaitlist: () => void;
}

export const VIPClubTournaments: React.FC<VIPProps> = ({ onOpenWaitlist }) => {
  return (
    <section id="vip-tournaments" className="w-full py-12 bg-transparent ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-6 mb-8 shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FF5500] text-[#F5F6FA] font-mono-code font-bold text-xs px-2.5 py-0.5 border border-black uppercase">
                O5 & O6 SPECS
              </span>
              <span className="text-xs font-mono-code text-[#FFAA00]">
                ₹249 INTRODUCTORY VIP PASS
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#F5F6FA]">
              VIP CLUB & 250-SLOT SUNDAY ARENA
            </h2>
          </div>
          <button
            onClick={onOpenWaitlist}
            className="neo-blue-btn bg-[#FF5500] text-[#F5F6FA] hover:bg-[#D94800] px-5 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]"
          >
            <Crown className="w-4 h-4 text-[#FFAA00]" />
            CLAIM EARLY PASS
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: VIP Pass Ticket */}
          <div className="lg:col-span-5 bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)] text-[#F5F6FA]">
            <div className="border-b-2 border-[#B4B9D6]/10 pb-3 mb-4 flex items-center justify-between">
              <div>
                <span className="bg-[#FF5500] text-[#F5F6FA] text-[10px] font-mono-code font-bold px-2 py-0.5 border border-black">
                  OFFICIAL SEASON PASS
                </span>
                <div className="font-display text-2xl font-black mt-1">REPKNOCK VIP</div>
              </div>
              <div className="text-right font-mono-code">
                <span className="text-xs text-[#767CA3] line-through">₹499</span>
                <div className="text-3xl font-black text-[#FFAA00]">₹249</div>
                <span className="text-[10px] text-[#767CA3]">PER MONTH</span>
              </div>
            </div>

            {/* Perks */}
            <div className="space-y-2 mb-5 font-mono-code text-xs">
              {VIP_PERKS.map((perk, index) => (
                <div
                  key={index}
                  className="p-2.5 border border-[#B4B9D6]/10 bg-[#050509] flex items-start gap-2.5"
                >
                  <Check className="w-4 h-4 shrink-0 text-[#FFAA00] mt-0.5" />
                  <span className="text-[#B4B9D6] uppercase text-[11px] font-bold">{perk.label}</span>
                </div>
              ))}
            </div>

            <button
              onClick={onOpenWaitlist}
              className="w-full py-3 neo-blue-btn bg-[#FF5500] text-[#F5F6FA] hover:bg-[#D94800] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]"
            >
              <Sparkles className="w-4 h-4 text-[#FFAA00]" />
              <span>PRE-ORDER VIP PASS</span>
            </button>
          </div>

          {/* Right Column: Tournament Bracket & Rank Ladder */}
          <div className="lg:col-span-7 space-y-5">
            {/* Sunday Tournament */}
            <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
              <div className="flex items-center justify-between border-b border-[#B4B9D6]/10 pb-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-[#FF5500] border border-black flex items-center justify-center font-bold">
                    <Trophy className="w-5 h-5 text-[#F5F6FA]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono-code text-[#FFAA00] font-bold">
                      SWISS-SYSTEM BRACKET
                    </span>
                    <h3 className="font-display text-xl text-[#F5F6FA]">THE 250-SLOT SUNDAY ARENA</h3>
                  </div>
                </div>
                <div className="text-right font-mono-code text-xs text-[#FFAA00] font-bold">
                  BI-WEEKLY 18:00 IST
                </div>
              </div>

              <p className="font-mono-code text-xs text-[#B4B9D6] leading-relaxed mb-4">
                Structured like competitive chess tournaments. 250 verified athletes face off in rapid 120-second push-up heats with automated bracket pairings.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-code text-center text-xs">
                <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2">
                  <div className="text-[#767CA3] text-[10px]">CAPACITY</div>
                  <div className="text-base font-bold text-[#F5F6FA]">250 SEATS</div>
                </div>
                <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2">
                  <div className="text-[#767CA3] text-[10px]">PRIZE POOL</div>
                  <div className="text-base font-bold text-[#FFAA00]">50,000 PTS</div>
                </div>
                <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2">
                  <div className="text-[#767CA3] text-[10px]">ROUND TIMER</div>
                  <div className="text-base font-bold text-[#F5F6FA]">120 SEC</div>
                </div>
                <div className="bg-[#050509] border border-[#B4B9D6]/10 p-2">
                  <div className="text-[#767CA3] text-[10px]">VERIFICATION</div>
                  <div className="text-base font-bold text-[#FFAA00]">AI + AUDIT</div>
                </div>
              </div>
            </div>

            {/* Rank Ladder */}
            <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
              <div className="text-xs font-mono-code font-bold text-[#B4B9D6] mb-3">
                RANK TIERS & RATING POINTS (RP)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-code text-xs">
                {RANK_TIERS.map((tier, idx) => (
                  <div
                    key={idx}
                    className="bg-[#050509] border border-[#B4B9D6]/10 p-2.5 relative"
                  >
                    <div className="font-bold text-[#F5F6FA] text-xs">{tier.name}</div>
                    <div className="text-[10px] text-[#767CA3]">{tier.points}</div>
                    <div className="flex justify-between text-[10px] mt-1 pt-1 border-t border-[#B4B9D6]/10">
                      <span className="text-[#FFAA00]">{tier.winPoints}</span>
                      <span className="text-[#767CA3]">{tier.lossPoints}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
