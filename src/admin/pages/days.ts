/** Turns rows into the fixed-key day series `<Bars>` takes, so a series keeps its colour in any range. */
import { fillDays } from '../charts/scale';
import { istDay, localToIso } from '../lib/format';

export type DayValues = { day: string; values: Record<string, number> };

/** The `days` days ending at `today`, each with every key of `keys`. */
export function daySeries(rows: DayValues[], keys: readonly string[], days: number, today: string): DayValues[] {
  const zero = () => Object.fromEntries(keys.map((k) => [k, 0]));
  return fillDays(rows, days, today, () => ({ values: zero() }));
}

/** How many of `times` fall on each India day, under `keyOf`. */
export function countByDay<T>(items: T[], timeOf: (item: T) => string, keyOf: (item: T) => string): DayValues[] {
  const byDay = new Map<string, Record<string, number>>();
  for (const item of items) {
    const day = istDay(timeOf(item));
    if (!day) continue;
    const values = byDay.get(day) ?? {};
    const key = keyOf(item);
    values[key] = (values[key] ?? 0) + 1;
    byDay.set(day, values);
  }
  return [...byDay].map(([day, values]) => ({ day, values }));
}

export const today = () => istDay(Date.now())!;

/** The first instant of an India day, and of the day after it; null for no day. */
export const dayStart = (day: string) => (day ? localToIso(`${day}T00:00`) : null);
export const dayEnd = (day: string) => {
  const start = dayStart(day);
  return start && new Date(Date.parse(start) + 86_400_000).toISOString();
};
