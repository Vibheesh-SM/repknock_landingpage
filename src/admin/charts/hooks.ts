import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

/** The width of the element given this ref, so a chart is drawn in real pixels and its text stays readable. */
export function useWidth(fallback = 600) {
  const [width, setWidth] = useState(fallback);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!element) return;
    // Measured at once: the observer only reports when a frame is drawn, which a background tab never does.
    // jsdom reports 0 and has no observer: the fallback width stays.
    if (element.clientWidth > 0) setWidth(element.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    observer.current = new ResizeObserver(([entry]) => {
      const next = entry?.contentRect.width ?? 0;
      if (next > 0) setWidth(next);
    });
    observer.current.observe(element);
  }, []);
  return [ref, width] as const;
}

/**
 * Which of `count` marks is being read out, by pointer or keyboard. The chart is one tab stop; the arrow
 * keys, Home and End move within it, so 90 days are not 90 stops. Focus starts at the last (newest) mark.
 */
export function useActive(count: number) {
  const [at, setAt] = useState<number | null>(null);
  const active = at === null || count === 0 ? null : Math.min(at, count - 1);
  return {
    active,
    setActive: setAt,
    props: {
      tabIndex: 0,
      onFocus: () => setAt((old) => old ?? count - 1),
      onBlur: () => setAt(null),
      // Only a mouse moving away clears it: a finger "leaves" as it lifts, and the tapped mark must stay.
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType === 'mouse') setAt(null);
      },
      onKeyDown: (e: KeyboardEvent) => {
        const from = active ?? count - 1;
        const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 }[e.key];
        if (e.key === 'Escape') setAt(null);
        if (to === undefined) return;
        e.preventDefault();
        setAt(Math.max(0, Math.min(to, count - 1)));
      },
    },
  };
}
