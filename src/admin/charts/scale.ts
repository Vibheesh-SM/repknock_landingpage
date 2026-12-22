/** Pure arithmetic and labels for the charts (tested in scale.test.ts). */

/** A value that can be drawn: finite and not negative, else 0. */
export const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

export const clamp = (v: number, low: number, high: number): number => Math.min(Math.max(v, low), high);

/** The axis top for `n`: the next of 1, 2, 4, 5 or 10 times a power of ten. 1 when there is nothing to show. */
export function niceMax(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 5].map((m) => m * power).find((top) => top >= n) ?? 10 * power;
}

/** `count` equal steps from 0 to `max`, both included. */
export function ticks(max: number, count = 4): number[] {
  const steps = count >= 1 ? Math.floor(count) : 1;
  return Array.from({ length: steps + 1 }, (_, i) => Number(((max * i) / steps).toPrecision(12)));
}

/**
 * Axis values from at or below `min` to at or above `max`, all multiples of one nice step, so that zero is
 * among them whenever the range reaches it. `whole` keeps the step at 1 or more, for counts.
 */
export function niceTicks(min: number, max: number, whole: boolean): number[] {
  const nice = niceMax((max - min) / 4);
  const step = whole ? Math.max(1, Math.ceil(nice)) : nice;
  const first = Math.floor(min / step);
  const last = Math.max(Math.ceil(max / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

const DAY_MS = 86_400_000;
const utc = (day: string) => (/^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : Number.NaN);

/**
 * The `days` calendar days ending at `today` (YYYY-MM-DD), oldest first: the row of that day, or `empty()`
 * with the day. The arithmetic is in UTC, so the browser's time zone cannot move a day.
 */
export function fillDays<T>(rows: { day: string }[], days: number, today: string, empty: () => T): (T & { day: string })[] {
  const end = utc(today);
  if (Number.isNaN(end) || !(days >= 1)) return [];
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: Math.floor(days) }, (_, i) => {
    const day = new Date(end - (Math.floor(days) - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return (byDay.get(day) ?? { ...empty(), day }) as T & { day: string };
  });
}

/**
 * Long rows (one per day and kind) as one row per day, which is what `fillDays` and `<Bars>` take. Repeats
 * are added up. The days are oldest first; the keys are ordered by their total, largest first.
 */
export function pivotDays<T extends { day: string; n: number }>(
  rows: T[],
  keyOf: (row: T) => string,
): { rows: { day: string; values: Record<string, number> }[]; keys: string[] } {
  const days = new Map<string, Map<string, number>>();
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = keyOf(row);
    const day = days.get(row.day) ?? new Map<string, number>();
    days.set(row.day, day.set(key, (day.get(key) ?? 0) + num(row.n)));
    totals.set(key, (totals.get(key) ?? 0) + num(row.n));
  }
  return {
    rows: [...days].sort(([a], [b]) => a.localeCompare(b)).map(([day, values]) => ({ day, values: Object.fromEntries(values) })),
    keys: [...totals].sort(([a, m], [b, n]) => n - m || String(a).localeCompare(String(b))).map(([key]) => key),
  };
}

export type Segment = { key: string; start: number; end: number };

/** For each row, one segment per key, each starting where the one before it ended. */
export function stack(rows: Record<string, number>[], keys: string[]): Segment[][] {
  return rows.map((row) => {
    let end = 0;
    return keys.map((key) => {
      const start = end;
      end += num(row[key]);
      return { key, start, end };
    });
  });
}

/** "2026-12-05" as "5 Dec". */
export function dayLabel(day: string): string {
  const at = utc(day);
  return Number.isNaN(at) ? day : new Date(at).toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
}

/** A number for a value readout: Indian digit grouping. */
export const amount = (v: number): string => v.toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** A number for an axis: in full under 10,000, then 10K, 2M. */
export const axisNumber = (v: number): string =>
  Math.abs(v) < 10_000 ? amount(v) : v.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 });
