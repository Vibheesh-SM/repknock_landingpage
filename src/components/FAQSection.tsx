import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { FAQS } from '../data/content';

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="w-full py-12 bg-transparent ">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-[#0B0C10] border border-white/10 rounded-2xl p-6 mb-6 shadow-[0_20px_50px_-15px_rgba(255,85,0,0.18)]">
          <div className="text-xs font-mono-code font-bold text-[#FF9900] mb-1">
            FREQUENTLY ASKED QUESTIONS
          </div>
          <h2 className="font-display text-3xl sm:text-4xl text-white">
            REPKNOCK SYSTEM DETAILS
          </h2>
        </div>

        <div className="space-y-2.5 font-mono-code">
          {FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className="border border-white/10 rounded-xl bg-[#0B0C10] overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className={`w-full p-3.5 text-left flex items-center justify-between gap-4 font-bold text-xs sm:text-sm border-b transition-colors cursor-pointer ${
                    isOpen ? 'bg-[#FF5500] text-white border-black' : 'bg-[#050507] text-zinc-300 border-transparent hover:bg-[#0A1224]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[10px] px-1.5 py-0.5 border border-black bg-black text-[#FF9900]">
                      0{index + 1}
                    </span>
                    <span>{faq.q}</span>
                  </span>
                  {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                </button>

                {isOpen && (
                  <div className="p-4 bg-[#0B0C10] text-zinc-400 text-xs leading-relaxed border-t border-white/10">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
