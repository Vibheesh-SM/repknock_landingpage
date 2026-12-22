// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { Boundary, Json } from './ui';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('shows a value nested too deeply to print as a line of text, so the rest of the page stays', () => {
  let deep: unknown = 1;
  for (let i = 0; i < 200_000; i++) deep = [deep];
  render(<Json value={deep} />);
  expect(screen.getByText('This value is nested too deeply to show.')).toBeTruthy();
});

it('cuts a very long value and says so', () => {
  render(<Json value={'x'.repeat(200_000)} />);
  const text = document.querySelector('pre')!.textContent!;
  expect(text.length).toBeLessThan(51_000);
  expect(text).toMatch(/cut here: 200002 characters in all$/);
});

it('draws the page again on Try again', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}); // React reports what the boundary caught
  let broken = true;
  const Page = () => {
    if (broken) throw new Error('odd data');
    return <p>fine</p>;
  };
  render(<Boundary><Page /></Boundary>);
  expect(screen.getByRole('alert').textContent).toBe('This page could not be shown: odd data');
  broken = false;
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByText('fine')).toBeTruthy();
});
