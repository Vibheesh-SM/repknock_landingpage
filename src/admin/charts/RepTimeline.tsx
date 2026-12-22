import type { PointerEvent } from 'react';

import { asText, fmtTime } from '../lib/format';
import { useActive, useWidth } from './hooks';
import { Figure, Legend, NoData, SrTable, Tooltip } from './parts';
import { clamp, ticks } from './scale';
import { look } from './series';

/** The axis is a duel's 60 seconds, whatever the reps say. */
const END_MS = 60_000;
const SIDE = 8;
const ROW = 28;

/** `note` stands in place of the counts for a player whose reps are not there to show. */
type Player = { id: string; name: string | null; note?: string };
type Rep = { player: string; tMs: number; receivedAt: string | null; kept: boolean };

const seconds = (ms: number) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)} s` : '—');

/** A counted rep is a solid tick, a dropped one a wider outline: the shape says it, not the colour. */
function Mark({ x = 0, y = 0, kept, color = 'var(--ink-secondary)' }: { x?: number; y?: number; kept: boolean; color?: string }) {
  return kept ? (
    <rect data-rep="counted" x={x - 2} y={y - 9} width="4" height="18" rx="1" style={{ fill: color }} />
  ) : (
    <rect data-rep="dropped" x={x - 4} y={y - 8} width="8" height="16" rx="1" fill="none" strokeWidth="1.5" style={{ stroke: color }} />
  );
}

/**
 * One row of ticks per player on a 0–60 s axis. A rep outside the axis is drawn at its edge and keeps its
 * real time in the readout and the table. Reps of someone who is not in `players` get a row of their own.
 * Without a judgement (`judged` false) every rep is only "received".
 */
export function RepTimeline({
  startsAt,
  endsAt,
  reps,
  players,
  judged = true,
}: {
  startsAt: string | null;
  endsAt: string | null;
  reps: Rep[];
  players: (Player | null | undefined)[];
  judged?: boolean;
}) {
  const [ref, width] = useWidth();
  const known = players.filter((p): p is Player => !!p);
  const strangers = [...new Set(reps.map((r) => r.player))].filter((id) => !known.some((p) => p.id === id));
  const rows = [
    ...known.map((p) => ({ id: p.id, name: p.name || 'unnamed', note: p.note })),
    ...strangers.map((id) => ({ id, name: `Unknown player ${asText(id ?? '').slice(0, 8)}`.trim(), note: undefined })),
  ].map((row, i) => ({
    ...row,
    color: i < 2 ? look(i).color : 'var(--ink-muted)',
    reps: reps.filter((r) => r.player === row.id).sort((a, b) => a.tMs - b.tMs),
  }));
  // Every rep in reading order: the arrow keys walk this list.
  const flat = rows.flatMap((row, r) => row.reps.map((rep) => ({ rep, r })));
  const { active, setActive, props } = useActive(flat.length);
  const title = 'Reps over the duel';
  // A note (a ghost's recording) says why a row is empty, so the rows are still worth drawing.
  if (flat.length === 0 && !rows.some((row) => row.note)) {
    return (
      <Figure title={title}>
        <NoData />
      </Figure>
    );
  }

  const plot = Math.max(width - 2 * SIDE, 1);
  const x = (ms: number) => SIDE + (clamp(Number.isFinite(ms) ? ms : 0, 0, END_MS) / END_MS) * plot;
  const start = startsAt ? Date.parse(startsAt) : Number.NaN;
  const received = (at: string | null) => (at ? seconds(Date.parse(at) - start) : '—');
  const state = (rep: Rep) => (!judged ? 'received' : rep.kept ? 'counted' : 'dropped');
  const read = active === null ? null : flat[active]!;

  const onPointerMove = (e: PointerEvent<SVGSVGElement>, r: number) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let best: number | null = null;
    flat.forEach((f, i) => {
      if (f.r === r && (best === null || Math.abs(x(f.rep.tMs) - px) < Math.abs(x(flat[best]!.rep.tMs) - px))) best = i;
    });
    setActive(best);
  };

  return (
    <Figure title={title}>
      <p className="font-mono-code mb-2 text-xs text-(--ink-muted)">
        Started {fmtTime(startsAt)} · ended {fmtTime(endsAt)}
      </p>
      <div ref={ref} className="min-w-0">
        <div {...props} role="group" aria-label={`${title}. Arrow keys read one rep at a time.`}>
          {rows.map((row, r) => (
            <div key={r} className="mb-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                <span className="flex min-w-0 items-center gap-1.5 text-(--ink-secondary)">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: row.color }} />
                  <span className="min-w-0 truncate" title={row.name}>
                    {row.name}
                  </span>
                </span>
                <span className="font-mono-code text-(--ink-muted)">
                  {row.note && row.reps.length === 0
                    ? row.note
                    : judged
                      ? `${row.reps.filter((rep) => rep.kept).length} counted, ${row.reps.filter((rep) => !rep.kept).length} dropped`
                      : `${row.reps.length} received`}
                </span>
              </div>
              <div>
                <svg
                  width="100%"
                  height={ROW}
                  aria-hidden="true"
                  className="block touch-pan-y overflow-visible"
                  onPointerMove={(e) => onPointerMove(e, r)}
                  onPointerDown={(e) => onPointerMove(e, r)}
                >
                  {/* The whole row is the target, not only the thin ticks. */}
                  <rect width="100%" height={ROW} fill="transparent" />
                  <line x1={SIDE} x2={SIDE + plot} y1={ROW / 2} y2={ROW / 2} stroke="var(--border-medium)" />
                  {row.reps.map((rep, i) => (
                    <Mark key={i} x={x(rep.tMs)} y={ROW / 2} kept={rep.kept} color={row.color} />
                  ))}
                  {read?.r === r && (
                    <rect x={x(read.rep.tMs) - 7} y="1" width="14" height={ROW - 2} rx="3" fill="none" stroke="var(--ink-primary)" />
                  )}
                </svg>
                {/* The readout hangs below the row, so it does not cover the ticks. */}
                <div className="relative">
                  <Tooltip x={read?.r === r ? x(read.rep.tMs) : null} width={width}>
                    {read?.r === r && (
                      <>
                        <div>{row.name}</div>
                        <div>
                          <strong className="font-mono-code text-(--ink-primary)">{seconds(read.rep.tMs)}</strong> {judged && state(read.rep)}
                        </div>
                        <div>received {received(read.rep.receivedAt)}</div>
                      </>
                    )}
                  </Tooltip>
                </div>
              </div>
            </div>
          ))}
        </div>
        <svg width="100%" height="14" aria-hidden="true" className="block overflow-visible">
          {ticks(60, 4).map((s) => (
            <text
              key={s}
              x={x(s * 1000)}
              y="11"
              textAnchor={s === 0 ? 'start' : s === 60 ? 'end' : 'middle'}
              className="font-mono-code fill-(--ink-muted) text-[10px]"
            >
              {s} s
            </text>
          ))}
        </svg>
      </div>
      <Legend
        items={(judged
          ? [
              { name: 'counted', swatch: <Mark kept /> },
              { name: 'dropped', swatch: <Mark kept={false} /> },
            ]
          : [{ name: 'received', swatch: <Mark kept /> }]
        ).map(({ name, swatch }) => ({
          name,
          // A tick is taller than the 10 px key, so it is drawn smaller there.
          swatch: <g transform="translate(8 5) scale(0.55)">{swatch}</g>,
        }))}
      />
      <SrTable
        caption={title}
        head={['Player', 'Time in the duel', 'Received after the start', 'State']}
        rows={flat.map(({ rep, r }) => [rows[r]!.name, seconds(rep.tMs), received(rep.receivedAt), state(rep)])}
      />
    </Figure>
  );
}
