import React from 'react';
import { motion } from 'framer-motion';
import { Zap, ShieldCheck, ArrowRight, Play, Trophy, Crosshair, Sparkles } from 'lucide-react';
import { SplitScreenSim } from './SplitScreenSim';

interface HeroProps {
  onOpenWaitlist: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenWaitlist }) => {
  return (
    <section className="w-full relative pt-8 pb-14 bg-[#050509] border-b-4 border-black overflow-hidden">
      {/* Background radial orange ambient glow (phi^-4 opacity) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-[#FF5500]/15 blur-[130px] pointer-events-none rounded-full" />
      <div className="absolute inset-0 bg-tech-grid opacity-30 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Top Badges Ribbon */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-wrap items-center gap-2 mb-6"
        >
          <span className="bg-[#0A0B14] text-[#FFAA00] font-mono-code font-bold text-xs px-3 py-1 border border-[#FF5500] flex items-center gap-2 shadow-[2px_2px_0_0_#000]">
            <span className="w-2 h-2 rounded-full bg-[#FFAA00] animate-pulse" />
            COMPETITIVE 1v1 PUSH-UP ARENA
          </span>
          <span className="bg-[#050509] text-[#8A93D6] font-mono-code text-xs px-3 py-1 border border-[#232742] hidden sm:inline-block">
            ON-DEVICE POSE ESTIMATION • NO CLOUD VIDEO STORAGE
          </span>
        </motion.div>

        {/* Hero Title and Subtitle */}
        <div className="max-w-4xl mb-8">
          <motion.h1 
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black text-[#F5F6FA] leading-[0.94] tracking-tighter"
          >
            DROP DOWN.<br />
            <span className="text-gradient-electric inline-block my-1 drop-shadow-[0_4px_16px_rgba(255,85,0,0.382)]">
              REP OUT.
            </span><br />
            <span className="text-[#F5F6FA]">KNOCK OUT.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="font-mono-code text-sm sm:text-base text-[#B4B9D6] max-w-2xl mt-4 leading-relaxed font-medium"
          >
            Two players face off on a live split-screen against a strict 2-minute timer. On-device computer vision judges depth, detects sagging form, and rejects half-reps. Win streaks claim ranks and national glory.
          </motion.p>

          {/* Action CTAs */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="flex flex-wrap items-center gap-3 mt-7"
          >
            <button
              onClick={onOpenWaitlist}
              className="neo-blue-btn bg-[#FF5500] text-[#F5F6FA] hover:bg-[#D94800] px-7 py-4 text-sm sm:text-base font-black flex items-center gap-2 cursor-pointer shadow-[5px_5px_0_0_#000]"
            >
              <Zap className="w-5 h-5 text-[#FFAA00] fill-current" />
              <span>JOIN EARLY BETA</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <a
              href="#test-judge"
              className="neo-white-btn bg-[#0A0B14] text-[#B4B9D6] hover:text-[#F5F6FA] hover:bg-[#111322] px-6 py-4 text-sm sm:text-base font-black flex items-center gap-2 border-2 border-[#232742] cursor-pointer shadow-[5px_5px_0_0_#000]"
            >
              <Crosshair className="w-5 h-5 text-[#FFAA00]" />
              <span>TEST THE AI JUDGE</span>
            </a>
          </motion.div>
        </div>

        {/* 4 Minimal Metric Chips */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 font-mono-code"
        >
          <div className="bg-[#0A0B14] border-2 border-black p-3 shadow-[4px_4px_0_0_#FF5500]">
            <div className="text-[10px] text-[#767CA3]">MATCH DURATION</div>
            <div className="text-2xl font-black text-[#F5F6FA]">120 SEC</div>
          </div>
          <div className="bg-[#0A0B14] border-2 border-black p-3 shadow-[4px_4px_0_0_#FF5500]">
            <div className="text-[10px] text-[#767CA3]">DEPTH STANDARD</div>
            <div className="text-2xl font-black text-[#FFAA00]">90° ELBOW</div>
          </div>
          <div className="bg-[#0A0B14] border-2 border-black p-3 shadow-[4px_4px_0_0_#FF5500]">
            <div className="text-[10px] text-[#767CA3]">INFERENCE RATE</div>
            <div className="text-2xl font-black text-[#F5F6FA]">60 FPS</div>
          </div>
          <div className="bg-[#0A0B14] border-2 border-black p-3 shadow-[4px_4px_0_0_#FF5500]">
            <div className="text-[10px] text-[#767CA3]">SUNDAY ARENA</div>
            <div className="text-2xl font-black text-[#FFAA00]">250 SLOTS</div>
          </div>
        </motion.div>

        {/* Live Split-Screen Simulator */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.55 }}
          className="mt-2"
        >
          <SplitScreenSim />
        </motion.div>
      </div>
    </section>
  );
};
