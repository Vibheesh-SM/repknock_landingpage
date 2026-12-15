import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Computes the active page (1..6) directly from the pinned #arena-pin / #feature-deck-pin
 * ScrollTriggers and the live viewport positions of #features, #pre-register, and #faq.
 */
export function detectActivePage(): number {
  const arenaTrigger = ScrollTrigger.getById('arena-pin');
  if (arenaTrigger && (arenaTrigger.isActive || arenaTrigger.progress < 0.99)) {
    const p = arenaTrigger.progress;
    if (p < 0.24) return 1;
    if (p < 0.62) return 2;
    return 3;
  }

  const featureDeckTrigger = ScrollTrigger.getById('feature-deck-pin');
  if (featureDeckTrigger && featureDeckTrigger.isActive) {
    return 4;
  }

  const faqEl = document.getElementById('faq');
  if (faqEl) {
    const faqRect = faqEl.getBoundingClientRect();
    if (faqRect.top <= window.innerHeight * 0.35) {
      return 6;
    }
  }

  const waitlistEl = document.getElementById('pre-register');
  if (waitlistEl) {
    const waitlistRect = waitlistEl.getBoundingClientRect();
    if (waitlistRect.top <= window.innerHeight * 0.55) {
      return 5;
    }
  }

  const featuresEl = document.getElementById('features');
  if (featuresEl) {
    const featuresRect = featuresEl.getBoundingClientRect();
    if (featuresRect.top <= window.innerHeight * 0.6) {
      return 4;
    }
  }

  const matchupsEl = document.getElementById('matchups');
  if (matchupsEl) {
    const matchupsRect = matchupsEl.getBoundingClientRect();
    if (matchupsRect.top <= window.innerHeight * 0.55) {
      return 3;
    }
  }

  const aiJudgeEl = document.getElementById('ai-judge');
  if (aiJudgeEl) {
    const aiJudgeRect = aiJudgeEl.getBoundingClientRect();
    if (aiJudgeRect.top <= window.innerHeight * 0.55) {
      return 2;
    }
  }

  return 1;
}

/**
 * Subscribes to ScrollTrigger updates and returns the currently visible page (1..5).
 */
export function useActivePage(): number {
  const [page, setPage] = useState(1);
  const prevPageRef = useRef(1);

  useEffect(() => {
    const updatePage = () => {
      const nextPage = detectActivePage();
      if (nextPage !== prevPageRef.current) {
        prevPageRef.current = nextPage;
        setPage(nextPage);
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      refreshPriority: -2,
      invalidateOnRefresh: true,
      onUpdate: updatePage,
    });

    updatePage();

    return () => {
      trigger.kill();
    };
  }, []);

  return page;
}
