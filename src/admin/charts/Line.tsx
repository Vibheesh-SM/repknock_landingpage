import type { PointerEvent } from 'react';

import { fmtTime } from '../lib/format';
import { useActive, useWidth } from './hooks';
import { Figure, Legend, NoData, SrTable, Tooltip } from './parts';
import { amount, axisNumber, niceTicks } from './scale';
import { look, seriesName, SLOTS } from './series';

const HEIGHT = 200;
const TOP = 8;
const BOTTOM = 22;
const SIDE = 8;

/** An x value as text: a time when it is large enough to be epoch milliseconds, else a number. */
const xLabel = (x: number) => (x > 1e11 ? fmtTime(x) : amount(x));

/**
 * One line per series over a shared x axis, for the first five: more could not be told apart, so the rest
 * are named in a note and their values stay in the readout and the table. Points that are not numbers are
 * left out.
 */
export function Line({ series, title }: { series: { name: string; points: { x: number; y: number }[] }[]; title: string }) {
  const [ref, width] = useWidth();
  const lines = series.map((s) => ({
    name: seriesName(s.name),
    points: s.points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).sort((a, b) => a.x - b.x),
  }));
  const drawn = lines.slice(0, SLOTS);
  const all = drawn.flatMap((l) => l.points);
  const xs = [...new Set(lines.flatMap((l) => l.points).map((p) => p.x))].sort((a, b) => a - b);
  const { active, setActive, props } = useActive(xs.length);
  if (xs.length === 0) {
    return (
      <Figure title={title}>
        <NoData />
      </Figure>
    );
  }

  const highest = all.reduce((m, p) => Math.max(m, p.y), 0);
  const lowest = all.reduce((m, p) => Math.min(m, p.y), 0);
  const axis = niceTicks(lowest, highest, all.every((p) => Number.isInteger(p.y)));
  const min = axis[0]!;
  const max = axis.at(-1)!;
  const left = Math.max(...axis.map((t) => axisNumber(t).length)) * 7 + 8;
  const plot = Math.max(width - left - SIDE, 1);
  const first = xs[0]!;
  const range = xs[xs.length - 1]! - first;
  // One x value only: it sits in the middle.
  const x = (v: number) => left + (range > 0 ? ((v - first) / range) * plot : plot / 2);
  const base = HEIGHT - BOTTOM;
  const y = (v: number) => base - ((v - min) / (max - min)) * (base - TOP);
  const looks = drawn.map((_, i) => look(i));
  const valueAt = (k: number, at: number) => lines[k]!.points.find((p) => p.x === at)?.y;

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setActive(xs.reduce((best, v, i) => (Math.abs(x(v) - px) < Math.abs(x(xs[best]!) - px) ? i : best), 0));
  };
  const marker = (k: number, px: number, py: number) => (
    <circle key={`m${k}`} cx={px} cy={py} r="4" strokeWidth="2" stroke="var(--bg-surface)" style={{ fill: looks[k]!.color }} />
  );

  return (
    <Figure title={title}>
      <div ref={ref} className="relative min-w-0">
        <svg
          {...props}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          role="group"
          aria-label={`${title}. Arrow keys read one point at a time.`}
          width="100%"
          height={HEIGHT}
          className="block touch-pan-y overflow-visible"
        >
          {axis.map((t) => (
            <g key={t}>
              <line x1={left} x2={left + plot} y1={y(t)} y2={y(t)} stroke="var(--border-medium)" />
              <text x={left - 6} y={y(t) + 3} textAnchor="end" className="font-mono-code fill-(--ink-muted) text-[10px] tabular-nums">
                {axisNumber(t)}
              </text>
            </g>
          ))}
          {active !== null && <line x1={x(xs[active]!)} x2={x(xs[active]!)} y1={TOP} y2={base} stroke="var(--ink-muted)" />}
          {drawn.map((line, k) => (
            <g key={k}>
              <polyline
                points={line.points.map((p) => `${x(p.x)},${y(p.y)}`).join(' ')}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={looks[k]!.dash}
                style={{ stroke: looks[k]!.color }}
              />
              {line.points.length > 0 && marker(k, x(line.points.at(-1)!.x), y(line.points.at(-1)!.y))}
              {active !== null && valueAt(k, xs[active]!) !== undefined && marker(k, x(xs[active]!), y(valueAt(k, xs[active]!)!))}
            </g>
          ))}
          <text x={range > 0 ? left : x(first)} y={HEIGHT - 6} textAnchor={range > 0 ? 'start' : 'middle'} className="font-mono-code fill-(--ink-muted) text-[10px]">
            {xLabel(first)}
          </text>
          {range > 0 && (
            <text x={left + plot} y={HEIGHT - 6} textAnchor="end" className="font-mono-code fill-(--ink-muted) text-[10px]">
              {xLabel(xs[xs.length - 1]!)}
            </text>
          )}
        </svg>
        <Tooltip x={active === null ? null : x(xs[active]!)} width={width}>
          {active !== null && (
            <>
              <div>{xLabel(xs[active]!)}</div>
              {lines.map((line, k) => {
                const v = valueAt(k, xs[active]!);
                return (
                  <div key={k}>
                    <strong className="font-mono-code text-(--ink-primary)">{v === undefined ? '—' : amount(v)}</strong> {line.name}
                  </div>
                );
              })}
            </>
          )}
        </Tooltip>
      </div>
      {lines.length > 1 && (
        <Legend
          items={drawn.map((line, k) => ({
            name: line.name,
            swatch: <line x1="0" x2="16" y1="5" y2="5" strokeWidth="2" strokeDasharray={looks[k]!.dash} style={{ stroke: looks[k]!.color }} />,
          }))}
        />
      )}
      {lines.length > drawn.length && (
        <p className="mt-1 text-xs wrap-anywhere text-(--ink-muted)">
          {`Not drawn: ${lines.slice(SLOTS).map((l) => l.name).join(', ')}. Their values are in the readout and the table.`}
        </p>
      )}
      <SrTable
        caption={title}
        head={['At', ...lines.map((l) => l.name)]}
        rows={xs.map((at) => [xLabel(at), ...lines.map((_, k) => (valueAt(k, at) === undefined ? '—' : amount(valueAt(k, at)!)))])}
      />
    </Figure>
  );
}
