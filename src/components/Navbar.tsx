import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { LogIn, LogOut } from 'lucide-react';
import { useActivePage } from '../lib/activePage';
import { NAV_ITEMS, scrollToNavItem } from '../lib/navigation';
import repknockLogo from '../assets/repknock-logo.png';

interface NavbarProps {
  onOpenWaitlist: () => void;
  authUser: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

const WAITLIST_BTN_STYLE = {
  clipPath:
    'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
  willChange: 'transform',
};

export const Navbar: React.FC<NavbarProps> = ({
  onOpenWaitlist,
  authUser,
  onSignIn,
  onSignOut,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const activePage = useActivePage();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-[#050509]/85 backdrop-blur-xl border-b border-[#B4B9D6]/10'
          : 'bg-transparent'
      }`}
    >
      <div className="w-full px-5 sm:px-10 md:px-12 h-16 flex items-center justify-between gap-4">
        <a href="#" className="flex items-center gap-3 shrink-0">
          <img
            src={repknockLogo}
            alt="RepKnock"
            className="w-8 h-8 object-contain"
          />
          <span className="font-mono-code text-base font-bold tracking-[0.22em] text-[#F5F6FA]">
            REPKNOCK
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-10 text-xs font-mono-code tracking-[0.16em] uppercase"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.page;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => scrollToNavItem(e, item)}
                className={`py-1 transition-colors ${
                  isActive
                    ? 'text-[#F5F6FA] font-semibold'
                    : 'text-[#767CA3] font-medium hover:text-[#B4B9D6]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {authUser ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${authUser.email ?? 'Google User'} (click to sign out)`}
              className="inline-flex items-center gap-2 px-3 py-2 border border-[#B4B9D6]/20 hover:border-[#FF5500]/60 bg-[#0A0B14]/80 text-[#F5F6FA] font-mono-code text-xs cursor-pointer transition-colors"
            >
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt=""
                  className="w-4 h-4 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <span className="hidden sm:inline max-w-[110px] truncate">
                {authUser.displayName ?? authUser.email}
              </span>
              <LogOut className="w-3.5 h-3.5 text-[#767CA3]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#B4B9D6]/20 hover:border-[#FFAA00]/60 bg-[#0A0B14]/70 text-[#F5F6FA] font-mono-code text-xs font-bold tracking-[0.1em] uppercase cursor-pointer transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-[#FFAA00]" />
              <span>Sign in</span>
            </button>
          )}

          <motion.button
            type="button"
            onClick={onOpenWaitlist}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="shrink-0 bg-[#FF5500] hover:bg-[#D94800] text-[#F5F6FA] px-5 py-2 font-mono-code text-xs font-bold tracking-[0.12em] uppercase cursor-pointer shadow-[0_0_22px_-4px_rgba(255,85,0,0.618)]"
            style={WAITLIST_BTN_STYLE}
          >
            Join waitlist
          </motion.button>
        </div>
      </div>
    </header>
  );
};
