import { fmtTime } from '../lib/format';
import { NoData } from './parts';
import { seriesName } from './series';

/** The dot beside an event. Decoration only: the kind is always written next to it. */
const DOTS: Record<string, string> = {
  duel: 'var(--series-1)',
  wallet: 'var(--series-3)',
  purchase: 'var(--series-3)',
  grant: 'var(--series-3)',
  friend_request: 'var(--series-4)',
  friend_accept: 'var(--series-4)',
  block: 'var(--series-4)',
};

/** Events down the page, in the order given (the server sends the newest first). Every value is on screen. */
export function Timeline({ items }: { items: { at: string; kind: string; summary: string }[] }) {
  if (items.length === 0) return <NoData />;
  return (
    <ol aria-label="Timeline" className="m-0 list-none p-0">
      {items.map((item, i) => (
        <li key={i} className="relative border-l border-(--border-medium) pb-4 pl-4 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute top-1 -left-1 size-2 rounded-full"
            style={{ background: (Object.hasOwn(DOTS, item.kind) && DOTS[item.kind]) || 'var(--ink-muted)' }}
          />
          <div className="flex flex-wrap gap-x-3 text-xs">
            <span className="font-bold wrap-anywhere text-(--ink-secondary)">{seriesName(item.kind).replaceAll('_', ' ')}</span>
            <time className="font-mono-code text-(--ink-muted)" dateTime={item.at ?? undefined}>
              {fmtTime(item.at)}
            </time>
          </div>
          <p className="text-sm wrap-anywhere">{item.summary}</p>
        </li>
      ))}
    </ol>
  );
}
