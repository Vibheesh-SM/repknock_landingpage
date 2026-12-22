import { describe, expect, it } from 'vitest';

import { markReps } from './duel';

const START = '2026-12-20T10:00:00.000+00:00';
const END = '2026-12-20T10:01:00.000+00:00';
const rep = (seq: number, tMs: number, receivedMs = tMs + 100, player = 'a') => ({
  player,
  seq,
  tMs,
  depthDeg: null,
  receivedAt: new Date(Date.parse(START) + receivedMs).toISOString(),
});
const kept = (out: ReturnType<typeof markReps>) => out.reps.filter((r) => r.kept).map((r) => r.seq);

describe('markReps', () => {
  it('keeps every rep when the result has no dropped count, or it is zero', () => {
    const reps = [rep(1, 100), rep(2, 150), rep(3, 99_000)];
    for (const result of [null, undefined, { cancelled: 'not_ready' }, { dropped: {} }, { dropped: { a: 0 } }])
      expect(kept(markReps(reps, START, END, result))).toEqual([1, 2, 3]);
  });

  it("replays the judge's rule: too soon after a kept rep, or received too late", () => {
    // seq 2 is 599 ms after seq 1; seq 3 is 600 ms after it; seq 4 arrives 1.5 s after the end; seq 5 1 ms later.
    const reps = [rep(3, 1600), rep(1, 1000), rep(2, 1599), rep(4, 3000, 61_500), rep(5, 4000, 61_501)];
    const out = markReps(reps, START, END, { dropped: { a: 2 } });
    expect(kept(out).sort()).toEqual([1, 3, 4]);
    expect(out.unsure).toEqual([]);
  });

  it('drops reps received before the start and past the hundredth', () => {
    const reps = [rep(1, 0, -1), ...Array.from({ length: 101 }, (_, i) => rep(i + 2, i * 600, 1000))];
    const out = markReps(reps, START, END, { dropped: { a: 2 } });
    expect(kept(out)).toHaveLength(100);
    expect(out.unsure).toEqual([]);
  });

  it('says whose marks do not add up to the count of the server, player by player', () => {
    const reps = [rep(1, 1000), rep(2, 5000), rep(1, 1000, 1100, 'b'), rep(2, 1100, 1200, 'b')];
    expect(markReps(reps, START, END, { dropped: { a: 1, b: 1 } }).unsure).toEqual(['a']);
    expect(markReps(reps, null, null, { dropped: { b: 1 } }).unsure).toEqual(['b']);
  });

  it('warns when the kept reps do not add up to the stored count, except for a recording', () => {
    const reps = [rep(1, 1000), rep(2, 5000), rep(1, 1000, 1100, 'b')];
    const result = { dropped: { a: 0, b: 0 }, counted: { a: 1, b: 17 } };
    expect(markReps(reps, START, END, result).unsure).toEqual(['a', 'b']);
    expect(markReps(reps, START, END, result, 'b').unsure).toEqual(['a']);
    expect(markReps(reps, START, END, { dropped: {}, counted: { a: 2, b: 1 } }).unsure).toEqual([]);
  });
});

it('marks nothing, and says it is unsure, when the stored drop count is not a number', () => {
  const rep = { player: 'p', seq: 1, tMs: 1000, depthDeg: null, receivedAt: '2026-12-20T10:00:05Z' };
  const out = markReps([rep], '2026-12-20T10:00:04Z', '2026-12-20T10:01:04Z', { dropped: { p: { toString: 1, valueOf: 1 } } });
  expect(out.reps.map((r) => r.kept)).toEqual([true]);
  expect(out.unsure).toEqual(['p']);
});
