import React from 'react';
import { motion } from 'framer-motion';

interface TickerTapeProps {
  items: string[];
}

export const TickerTape: React.FC<TickerTapeProps> = ({ items }) => {
  return (
    <div className="overflow-hidden select-none py-2.5 font-mono-code font-bold text-xs tracking-wider bg-[#020612] text-zinc-400 border-y-2 border-[#FF5500]/60 shadow-[0_2px_15px_rgba(255, 85, 0,0.15)]">
      <div className="animate-marquee flex items-center">
        {[...items, ...items, ...items].map((text, idx) => (
          <div key={idx} className="flex items-center gap-4 shrink-0 px-6">
            <span className="text-white hover:text-[#FF9900] transition-colors">{text}</span>
            <span className="w-1.5 h-1.5 bg-[#FF5500] inline-block rotate-45" />
          </div>
        ))}
      </div>
    </div>
  );
};
