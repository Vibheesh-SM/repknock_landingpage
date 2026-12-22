/** What the charts share: the titled frame, hatching, legend, readout and the screen-reader table. */
import { useId, type ReactNode } from 'react';

import type { Look } from './series';

export function Figure({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <figure className="neo-blue-card m-0 min-w-0 p-4" aria-labelledby={id}>
      <figcaption id={id} className="mb-2 text-sm font-bold wrap-anywhere text-(--ink-secondary)">
        {title}
      </figcaption>
      {children}
    </figure>
  );
}

export function NoData() {
  return <p className="py-6 text-center text-sm text-(--ink-muted)">No data yet</p>;
}

/** Patterns for the hatched series: lines or dots in the surface colour over the series colour. */
export function Hatching({ looks, id }: { looks: Look[]; id: string }) {
  return (
    <defs>
      {looks.map((look, slot) =>
        look.texture === 'solid' ? null : (
          <pattern
            key={slot}
            id={`${id}-${slot}`}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform={look.texture === 'back' ? 'rotate(-45)' : 'rotate(45)'}
          >
            <rect width="6" height="6" style={{ fill: look.color }} />
            {look.texture === 'dots' ? (
              <circle cx="3" cy="3" r="1.5" style={{ fill: 'var(--bg-surface)' }} />
            ) : (
              <rect width="2" height="6" style={{ fill: 'var(--bg-surface)' }} />
            )}
          </pattern>
        ),
      )}
    </defs>
  );
}

/** `swatch` draws the key mark in a 16 × 10 box. */
export function Legend({ items }: { items: { name: string; swatch: ReactNode }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-(--ink-secondary)">
      {items.map((item, i) => (
        <li key={i} className="flex min-w-0 items-center gap-1.5">
          <svg width="16" height="10" aria-hidden="true" className="shrink-0">
            {item.swatch}
          </svg>
          <span className="min-w-0 wrap-anywhere">{item.name}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The readout over a chart, at `x` of `width` pixels. It slides left as `x` grows, so it stays inside. The
 * region stays in the page while empty (`x` null): a screen reader only announces changes to one that is
 * already there.
 */
export function Tooltip({ x, width, children }: { x: number | null; width: number; children: ReactNode }) {
  const share = x !== null && width > 0 ? Math.max(0, Math.min(x / width, 1)) * 100 : 0;
  return (
    <div
      role="status"
      className={`pointer-events-none absolute top-0 z-10 w-max max-w-[min(16rem,100%)] text-xs wrap-anywhere text-(--ink-secondary) ${
        x === null ? '' : 'rounded-lg border border-(--border-medium) bg-(--bg-elevated) px-2 py-1'
      }`}
      style={{ left: `${share}%`, transform: `translateX(-${share}%)` }}
    >
      {x === null ? null : children}
    </div>
  );
}

/** Every value of the chart as a table, for screen readers. */
export function SrTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
