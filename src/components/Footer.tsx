import React from 'react';
import { ArrowUp } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full border-t border-[#B4B9D6]/10 py-6 px-5 sm:px-8 text-xs text-[#767CA3]">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <span>© 2026 RepKnock</span>
        <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* Plain files in public/, not routes. The terms are one document: terms of service and T&C. */}
          <a href="terms.html" className="py-1 text-[#B4B9D6] hover:text-[#FF5500] transition-colors">
            Terms &amp; Conditions
          </a>
          <a href="privacy.html" className="py-1 text-[#B4B9D6] hover:text-[#FF5500] transition-colors">
            Privacy Policy
          </a>
        </nav>
        <button
          type="button"
          onClick={scrollToTop}
          className="inline-flex items-center gap-1.5 text-[#B4B9D6] hover:text-[#FF5500] transition-colors cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>Back to top</span>
        </button>
      </div>
    </footer>
  );
};
