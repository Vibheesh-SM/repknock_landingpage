import { describe, expect, it, vi } from 'vitest';

import { dayLabel, fillDays, niceMax, pivotDays, stack, ticks } from './scale';

describe('niceMax', () => {
  it('rounds up to a clean axis top', () => {
    expect(niceMax(37)).toBe(40);
    expect(niceMax(40)).toBe(40);
    expect(niceMax(3)).toBe(4);
    expect(niceMax(1_000_001)).toBe(2_000_000);
  });

  it('is 1 when there is nothing to show', () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(-5)).toBe(1);
    expect(niceMax(Number.NaN)).toBe(1);
    expect(niceMax(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe('ticks', () => {
  it('splits 0..max evenly', () => {
    expect(ticks(40, 4)).toEqual([0, 10, 20, 30, 40]);
    expect(ticks(1, 1)).toEqual([0, 1]);
    expect(ticks(1, 0)).toEqual([0, 1]);
  });
});

describe('fillDays', () => {
  const empty = () => ({ n: 0 });

  it('fills the missing days with empty(), oldest first, ending today', () => {
    const rows = [{ day: '2026-03-01', n: 2 }, { day: '2026-02-27', n: 1 }, { day: '2020-01-01', n: 9 }];
    expect(fillDays(rows, 3, '2026-03-01', empty)).toEqual([
      { day: '2026-02-27', n: 1 },
      { day: '2026-02-28', n: 0 },
      { day: '2026-03-01', n: 2 },
    ]);
  });

  it('counts calendar days whatever the browser time zone', () => {
    for (const zone of ['Pacific/Kiritimati', 'America/Sao_Paulo', 'Asia/Kolkata']) {
      vi.stubEnv('TZ', zone);
      expect(fillDays([], 3, '2026-01-01', empty).map((r) => r.day)).toEqual(['2025-12-30', '2025-12-31', '2026-01-01']);
    }
    vi.unstubAllEnvs();
  });

  it('gives nothing for no days or a day that cannot be read', () => {
    expect(fillDays([], 0, '2026-01-01', empty)).toEqual([]);
    expect(fillDays([], -3, '2026-01-01', empty)).toEqual([]);
    expect(fillDays([], 3, 'yesterday', empty)).toEqual([]);
  });
});

describe('stack', () => {
  it('sums in key order', () => {
    expect(stack([{ b: 3, a: 2 }], ['a', 'b'])).toEqual([
      [
        { key: 'a', start: 0, end: 2 },
        { key: 'b', start: 2, end: 5 },
      ],
    ]);
  });

  it('counts missing, negative and non-numbers as 0', () => {
    const [row] = stack([{ a: Number.NaN, b: -4 }], ['a', 'b', 'c', 'constructor']);
    expect(row!.map((s) => s.end)).toEqual([0, 0, 0, 0]);
  });
});

describe('dayLabel', () => {
  it('writes the calendar day, and leaves anything else as it is', () => {
    expect(dayLabel('2026-12-05')).toMatch(/^5 Dec/);
    expect(dayLabel('soon')).toBe('soon');
  });
});

describe('pivotDays', () => {
  const rows = [
    { day: '2026-03-01', kind: 'ban', n: 1 },
    { day: '2026-02-27', kind: 'view_player', n: 4 },
    { day: '2026-03-01', kind: 'view_player', n: 2 },
    { day: '2026-03-01', kind: 'view_player', n: 3 },
    { day: '2026-03-01', kind: '__proto__', n: 2 },
  ];

  it('makes one row per day, adds repeats, and orders the keys by total', () => {
    const { rows: days, keys } = pivotDays(rows, (r) => r.kind);
    expect(keys).toEqual(['view_player', '__proto__', 'ban']);
    expect(days.map((d) => d.day)).toEqual(['2026-02-27', '2026-03-01']);
    expect(Object.entries(days[1]!.values).sort()).toEqual([['__proto__', 2], ['ban', 1], ['view_player', 5]]);
  });

  it('gives rows that fillDays keeps whole', () => {
    const { rows: days } = pivotDays(rows, (r) => r.kind);
    const filled = fillDays(days, 3, '2026-03-01', () => ({ values: {} as Record<string, number> }));
    expect(filled.map((d) => d.values.view_player ?? 0)).toEqual([4, 0, 5]);
  });

  it('gives nothing for no rows, and counts a bad n as 0', () => {
    expect(pivotDays([], () => 'a')).toEqual({ rows: [], keys: [] });
    expect(pivotDays([{ day: '2026-03-01', n: Number.NaN }], () => 'a').rows[0]!.values).toEqual({ a: 0 });
  });
});
