import { ScrollTrigger } from 'gsap/ScrollTrigger';

export interface NavItem {
  id: string;
  label: string;
  page: number;
  pinProgress: number | null;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'arena', label: 'Arena', page: 1, pinProgress: 0 },
  { id: 'ai-judge', label: 'AI Judge', page: 2, pinProgress: 0.42 },
  { id: 'matchups', label: 'Matchups', page: 3, pinProgress: 0.8 },
  { id: 'features', label: 'Features', page: 4, pinProgress: null },
  { id: 'faq', label: 'FAQ', page: 6, pinProgress: null },
];

/**
 * Smoothly scrolls either to a pinned #arena-pin progress beat or to a section ID.
 */
export function scrollToNavItem(
  e: React.MouseEvent<HTMLElement>,
  item: NavItem
): void {
  const arenaTrigger = ScrollTrigger.getById('arena-pin');
  if (item.pinProgress !== null && arenaTrigger) {
    e.preventDefault();
    const targetY =
      arenaTrigger.start + (arenaTrigger.end - arenaTrigger.start) * item.pinProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
    return;
  }

  const el = document.getElementById(item.id);
  if (el) {
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth' });
  }
}
