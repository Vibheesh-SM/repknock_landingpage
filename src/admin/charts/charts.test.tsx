// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Bars } from './Bars';
import { Line } from './Line';
import { RepTimeline } from './RepTimeline';
import { Timeline } from './Timeline';

afterEach(cleanup);

/** Nothing drawn may be a broken number or a negative size. */
function expectDrawable(container: HTMLElement) {
  for (const el of container.querySelectorAll('svg, svg *')) {
    for (const { name, value } of el.attributes) {
      expect(value, `${el.tagName} ${name}`).not.toMatch(/NaN|Infinity|undefined/);
      if (/^(width|height|r|rx)$/.test(name)) expect(value, `${el.tagName} ${name}`).not.toMatch(/^-/);
    }
  }
}

const days = (n: number, value: (i: number) => number = () => 1) =>
  Array.from({ length: n }, (_, i) => ({
    day: new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10),
    values: { quick: value(i), ghost: 0 },
  }));

describe('Bars', () => {
  it('says so when there is no data', () => {
    render(<Bars data={[]} keys={['a']} title="Duels" />);
    expect(screen.getByText('No data yet')).toBeTruthy();
    cleanup();
    render(<Bars data={days(3)} keys={[]} title="Duels" />);
    expect(screen.getByText('No data yet')).toBeTruthy();
  });

  it.each([
    ['all zeros', days(7, () => 0)],
    ['one day', days(1)],
    ['one very large value', days(30, (i) => (i === 4 ? 1e12 : 1))],
    ['90 days', days(90, (i) => i)],
    ['bad values', days(3, (i) => [Number.NaN, -5, Number.POSITIVE_INFINITY][i]!)],
  ])('draws %s', (_, data) => {
    const { container } = render(<Bars data={data} keys={['quick', 'ghost']} title="Duels" />);
    expectDrawable(container);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(data.length);
  });

  it('draws 90 days in a narrow space with keys it does not have', () => {
    const { container } = render(<Bars data={days(90)} keys={['quick', 'missing', 'null']} title="Duels" />);
    expectDrawable(container);
    expect(screen.getAllByText('unknown').length).toBeGreaterThan(0);
  });

  it('draws the keys after the fifth as Other, and keeps each in the table', () => {
    const keys = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const data = [{ day: '2026-12-01', values: Object.fromEntries(keys.map((k) => [k, 1])) }];
    const { container } = render(<Bars data={data} keys={keys} title="Actions" />);
    const legend = [...container.querySelectorAll('li')].map((li) => li.textContent);
    expect(legend).toEqual(['a', 'b', 'c', 'd', 'e', 'Other']);
    expect([...container.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Day', ...keys]);
    expectDrawable(container);
  });

  it('keeps the tapped day after the finger lifts', () => {
    render(<Bars data={days(3, (i) => i + 1)} keys={['quick']} title="Duels" />);
    const chart = screen.getByRole('group', { name: /Duels/ });
    // A touch leaves the element on lift, and takes focus only after that.
    fireEvent.pointerDown(chart, { clientX: 40, pointerType: 'touch' });
    fireEvent.pointerLeave(chart, { pointerType: 'touch' });
    fireEvent.focus(chart);
    expect(screen.getByRole('status').textContent).toContain('1 quick');
    fireEvent.pointerLeave(chart, { pointerType: 'mouse' });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('folds after four in the error tone, so no two series look the same', () => {
    const keys = ['a', 'b', 'c', 'd', 'e', 'f'];
    const data = [{ day: '2026-12-01', values: Object.fromEntries(keys.map((k) => [k, 1])) }];
    const { container } = render(<Bars tone="error" data={data} keys={keys} title="Errors" />);
    expect([...container.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['a', 'b', 'c', 'd', 'Other']);
    const fills = [...container.querySelectorAll('li rect')].map((r) => r.getAttribute('style'));
    expect(new Set(fills).size).toBe(fills.length);
  });

  it('reads a day out on focus, and moves with the arrow keys', () => {
    render(<Bars data={days(3, (i) => i + 1)} keys={['quick']} title="Duels" />);
    const chart = screen.getByRole('group', { name: /Duels/ });
    fireEvent.focus(chart);
    expect(screen.getByRole('status').textContent).toContain('3 quick');
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(screen.getByRole('status').textContent).toContain('2 quick');
    fireEvent.keyDown(chart, { key: 'Home' });
    expect(screen.getByRole('status').textContent).toContain('1 quick');
    fireEvent.blur(chart);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Line', () => {
  it('says so when there is no point to draw', () => {
    render(<Line series={[{ name: 'a', points: [{ x: 1, y: Number.NaN }] }]} title="Trophies" />);
    expect(screen.getByText('No data yet')).toBeTruthy();
    cleanup();
    render(<Line series={[]} title="Trophies" />);
    expect(screen.getByText('No data yet')).toBeTruthy();
  });

  it.each([
    ['one point', [{ x: 5, y: 3 }]],
    ['all zeros', [{ x: 1, y: 0 }, { x: 2, y: 0 }]],
    ['a very large value', [{ x: 1, y: 1 }, { x: 2, y: 1e12 }]],
    ['values below zero', [{ x: 1, y: -30 }, { x: 2, y: 10 }]],
  ])('draws %s', (_, points) => {
    const { container } = render(<Line series={[{ name: 'a', points }, { name: 'b', points: [] }]} title="Trophies" />);
    fireEvent.focus(screen.getByRole('group', { name: /Trophies/ }));
    expectDrawable(container);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(points.length);
  });
});

describe('Timeline', () => {
  it('says so when empty, and takes unknown and missing kinds', () => {
    render(<Timeline items={[]} />);
    expect(screen.getByText('No data yet')).toBeTruthy();
    cleanup();
    const items = [
      { at: 'not a time', kind: null as unknown as string, summary: '<img src=x onerror=alert(1)>' },
      { at: '2026-12-01T10:00:00Z', kind: 'constructor', summary: 'x'.repeat(300) },
      { at: '2026-12-01T10:00:00Z', kind: 'friend_request', summary: 'to A' },
    ];
    const { container } = render(<Timeline items={items} />);
    expect(screen.getByText('unknown')).toBeTruthy();
    expect(screen.getByText('friend request')).toBeTruthy();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('RepTimeline', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const players = [
    { id: 'a', name: evil },
    { id: 'b', name: 'A very long player name '.repeat(8) },
  ];
  const rep = (player: string, tMs: number, kept = true) => ({ player, tMs, kept, receivedAt: '2026-12-01T10:00:13Z' });
  const times = { startsAt: '2026-12-01T10:00:00Z', endsAt: '2026-12-01T10:01:00Z' };

  it('says so when there are no reps', () => {
    render(<RepTimeline {...times} reps={[]} players={players} />);
    expect(screen.getByText('No data yet')).toBeTruthy();
  });

  it('clamps reps to the axis, lists each in the table, and draws dropped ones hollow', () => {
    const reps = [rep('a', -500), rep('a', 75_000, false), rep('b', Number.NaN)];
    const { container } = render(<RepTimeline {...times} reps={reps} players={players} />);
    expectDrawable(container);
    expect(container.querySelector('img')).toBeNull();
    const table = container.querySelector('table')!.textContent!;
    expect(table).toContain('-0.5 s');
    expect(table).toContain('75.0 s');
    expect(table).toContain('13.0 s');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
    // Two players' ticks, plus one of each in the legend.
    expect(container.querySelectorAll('[data-rep="dropped"]')).toHaveLength(2);
    expect(container.querySelector('[data-rep="dropped"]')!.getAttribute('fill')).toBe('none');
    // The plot's ticks only: the legend draws its own around 0 and shifts them into place.
    const plotted = [...container.querySelectorAll('[data-rep]')].filter((el) => !el.closest('li'));
    expect(plotted).toHaveLength(3);
    for (const tick of plotted) {
      expect(Number(tick.getAttribute('x'))).toBeGreaterThanOrEqual(0);
      expect(Number(tick.getAttribute('x'))).toBeLessThanOrEqual(600);
    }
  });

  it('gives a player it was not told about a row of their own', () => {
    const { container } = render(<RepTimeline startsAt={null} endsAt={null} reps={[rep('zzz', 1000)]} players={[players[0]!, null]} />);
    expectDrawable(container);
    expect(screen.getAllByText('Unknown player zzz').length).toBeGreaterThan(0);
  });

  it('reads a rep out on focus and moves with the arrow keys', () => {
    render(<RepTimeline {...times} reps={[rep('a', 1000), rep('a', 2000, false)]} players={players} />);
    const chart = screen.getByRole('group', { name: /Reps/ });
    fireEvent.focus(chart);
    expect(screen.getByRole('status').textContent).toContain('2.0 s dropped');
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(screen.getByRole('status').textContent).toContain('1.0 s counted');
  });
});
