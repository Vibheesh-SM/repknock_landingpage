import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SideEmergeBlockProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Slides a content block in from the right edge of the viewport on scroll.
 */
export function SideEmergeBlock({ children, className = '' }: SideEmergeBlockProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 96 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: false, amount: 0.08 }}
      transition={{ type: 'spring', stiffness: 190, damping: 24 }}
      className={className}
      style={{ willChange: 'transform, opacity' }}
    >
      {children}
    </motion.div>
  );
}

interface TypeRevealTextProps {
  text: string;
  as?: 'h1' | 'h2' | 'p';
  className?: string;
  charDelay?: number;
}

/**
 * Character-by-character typewriter reveal synchronized with scroll-in-view.
 */
export function TypeRevealText({
  text,
  as = 'h2',
  className = '',
  charDelay = 0.022,
}: TypeRevealTextProps) {
  const shouldReduceMotion = useReducedMotion();
  const Tag = motion[as];

  if (shouldReduceMotion) {
    const PlainTag = as;
    return <PlainTag className={className}>{text}</PlainTag>;
  }

  const words = text.split(' ');

  return (
    <Tag
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.3 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: charDelay,
          },
        },
      }}
      className={className}
      aria-label={text}
    >
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap mr-[0.26em]">
          {word.split('').map((char, cIdx) => (
            <motion.span
              key={`${cIdx}-${char}`}
              variants={{
                hidden: { opacity: 0, x: 14 },
                visible: {
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
                },
              }}
              className="inline-block"
              style={{ willChange: 'transform, opacity' }}
            >
              {char}
            </motion.span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
