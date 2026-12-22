import { useId, type PointerEvent } from 'react';

import { useActive, useWidth } from './hooks';
import { Figure, Hatching, Legend, NoData, SrTable, Tooltip } from './parts';
import { amount, axisNumber, clamp, dayLabel, niceMax, num, stack, ticks } from './scale';
import { ERROR_SLOTS, fillOf, look, seriesName, SLOTS } from './series';

const HEIGHT = 200;
const TOP = 8;
const BOTTOM = 22;
const GAP = 2;

/** A segment from `y` down `h`, with the top corners rounded by `r` (the data end of a stack). */
function barPath(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * Stacked bars, one per day. The first five keys have their own look, in the order given, and a sixth is
 * grey; from seven keys on, those after the fifth are drawn together as "All others". `tone="error"` draws them
 * in crimson, which has four looks: a fifth key is grey, and from six on those after the fourth are "All others".
 * The keys in "All others" are named under the legend, and the readout gives each one's value. The table always
 * lists every key.
 */
export function Bars({
  data,
  keys,
  title,
  tone = 'default',
}: {
  data: { day: string; values: Record<string, number> }[];
  keys: string[];
  title: string;
  tone?: 'default' | 'error';
}) {
  const id = useId();
  const [ref, width] = useWidth();
  const { active, setActive, props } = useActive(data.length);
  if (data.length === 0 || keys.length === 0) {
    return (
      <Figure title={title}>
        <NoData />
      </Figure>
    );
  }

  const rows = data.map((d) => d.values ?? {});
  // One key more than there are looks keeps its name, in grey; past that the grey place is "All others".
  const own = tone === 'error' ? ERROR_SLOTS : SLOTS;
  const folded = keys.length > own + 1;
  const names = folded ? [...keys.slice(0, own).map(seriesName), 'All others'] : keys.map(seriesName);
  const shown = stack(rows, keys).map((segments) => {
    const values = segments.map((s) => s.end - s.start);
    return folded ? [...values.slice(0, own), values.slice(own).reduce((a, b) => a + b, 0)] : values;
  });
  const rest = folded ? keys.slice(own) : [];
  const looks = names.map((_, i) => look(i, tone));
  const totals = shown.map((values) => values.reduce((a, b) => a + b, 0));

  const max = niceMax(Math.max(...totals));
  const axis = ticks(max, max <= 5 && Number.isInteger(max) ? max : max % 4 === 0 ? 4 : 5);
  const left = Math.max(...axis.map((t) => axisNumber(t).length)) * 7 + 8;
  const plot = Math.max(width - left, 1);
  const band = plot / data.length;
  const gap = band >= 4 ? GAP : 0;
  const bar = clamp(band - gap, 1, 24);
  const base = HEIGHT - BOTTOM;
  const y = (v: number) => base - (v / max) * (base - TOP);
  const centre = (i: number) => left + band * i + band / 2;
  const labelled = [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setActive(clamp(Math.floor((x - left) / band) || 0, 0, data.length - 1));
  };

  return (
    <Figure title={title}>
      <div ref={ref} className="relative min-w-0">
        <svg
          {...props}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          role="group"
          aria-label={`${title}. Arrow keys read one day at a time.`}
          width="100%"
          height={HEIGHT}
          className="block touch-pan-y overflow-visible"
        >
          <Hatching looks={looks} id={id} />
          {axis.map((t) => (
            <g key={t}>
              <line x1={left} x2={left + plot} y1={y(t)} y2={y(t)} stroke="var(--border-medium)" />
              <text x={left - 6} y={y(t) + 3} textAnchor="end" className="font-mono-code fill-(--ink-muted) text-[10px] tabular-nums">
                {axisNumber(t)}
              </text>
            </g>
          ))}
          {active !== null && <rect x={left + band * active} y={TOP} width={band} height={base - TOP} fill="var(--border-medium)" />}
          {shown.map((values, i) => {
            let end = 0;
            const top = values.reduce((last, v, k) => (v > 0 ? k : last), -1);
            return values.map((value, k) => {
              if (value <= 0) return null;
              const from = y(end);
              end += value;
              const to = y(end);
              // The gap is taken from the top of the segment below, when there is room for it.
              const h = Math.max(from - to - (k === top || from - to <= GAP + 1 ? 0 : GAP), 0);
              const r = k === top ? Math.min(4, bar / 2, h) : 0;
              return <path key={`${i}-${k}`} d={barPath(centre(i) - bar / 2, from - h, bar, h, r)} style={{ fill: fillOf(looks[k]!, id, k) }} />;
            });
          })}
          {labelled.map((i) => (
            <text
              key={i}
              x={i === 0 ? left : i === data.length - 1 ? left + plot : centre(i)}
              y={HEIGHT - 6}
              textAnchor={data.length === 1 ? 'start' : i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}
              className="font-mono-code fill-(--ink-muted) text-[10px]"
            >
              {dayLabel(data[i]!.day)}
            </text>
          ))}
        </svg>
        <Tooltip x={active === null ? null : centre(active)} width={width}>
          {active !== null && (
            <>
              <div>{dayLabel(data[active]!.day)}</div>
              {names.map((name, k) => (
                <div key={k}>
                  <strong className="font-mono-code text-(--ink-primary)">{amount(shown[active]![k]!)}</strong> {name}
                </div>
              ))}
              {/* What "All others" is made of that day, side by side so a dozen kinds stay short. */}
              {rest.some((key) => num(rows[active]![key]) > 0) && (
                <div className="flex flex-wrap gap-x-2 border-l border-(--border-medium) pl-2">
                  {rest.map((key, k) =>
                    num(rows[active]![key]) > 0 ? (
                      <span key={k} className="min-w-0">
                        <strong className="font-mono-code text-(--ink-primary)">{amount(num(rows[active]![key]))}</strong> {seriesName(key)}
                      </span>
                    ) : null,
                  )}
                </div>
              )}
              {names.length > 1 && (
                <div>
                  <strong className="font-mono-code text-(--ink-primary)">{amount(totals[active]!)}</strong> total
                </div>
              )}
            </>
          )}
        </Tooltip>
      </div>
      {names.length > 1 && (
        <Legend
          items={names.map((name, k) => ({
            name,
            swatch: <rect width="16" height="10" rx="2" style={{ fill: fillOf(looks[k]!, id, k) }} />,
          }))}
        />
      )}
      {folded && <p className="mt-1 text-xs wrap-anywhere text-(--ink-muted)">All others: {rest.map(seriesName).join(', ')}</p>}
      <SrTable
        caption={title}
        head={['Day', ...keys.map(seriesName)]}
        rows={data.map((d, i) => [d.day, ...keys.map((key) => amount(num(rows[i]![key])))])}
      />
    </Figure>
  );
}
