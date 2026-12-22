// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useLoad } from './useLoad';

afterEach(cleanup);

/** A loader whose answers the test gives by hand, one per call. */
function manual() {
  const calls: { resolve: (v: string) => void; reject: (e: Error) => void }[] = [];
  const load = vi.fn(() => new Promise<string>((resolve, reject) => calls.push({ resolve, reject })));
  return { calls, load };
}

const open = (load: () => Promise<string>) =>
  renderHook(({ id }) => useLoad(load, [id]), { initialProps: { id: 1 } });

describe('useLoad', () => {
  it('ignores a late answer to the old deps', async () => {
    const { calls, load } = manual();
    const hook = open(load);
    hook.rerender({ id: 2 });
    await act(async () => calls[1].resolve('new'));
    await act(async () => calls[0].resolve('old'));
    expect(hook.result.current.data).toBe('new');
  });

  it('a failed request for old deps does not replace newer data', async () => {
    const { calls, load } = manual();
    const hook = open(load);
    hook.rerender({ id: 2 });
    await act(async () => calls[1].resolve('new'));
    await act(async () => calls[0].reject(new Error('late failure')));
    expect(hook.result.current).toMatchObject({ data: 'new', error: null });
  });

  it('starts empty for new deps', async () => {
    const { calls, load } = manual();
    const hook = open(load);
    await act(async () => calls[0].resolve('one'));
    expect(hook.result.current.data).toBe('one');
    hook.rerender({ id: 2 });
    expect(hook.result.current).toMatchObject({ data: null, error: null });
  });

  it('keeps the data while reloading, and after a failed reload says why', async () => {
    const { calls, load } = manual();
    const hook = open(load);
    await act(async () => calls[0].resolve('one'));
    act(() => hook.result.current.reload());
    expect(load).toHaveBeenCalledTimes(2);
    expect(hook.result.current).toMatchObject({ data: 'one', error: null });
    await act(async () => calls[1].reject(new Error('offline')));
    expect(hook.result.current).toMatchObject({ data: 'one', error: 'offline' });
    act(() => hook.result.current.reload());
    await waitFor(() => expect(hook.result.current.error).toBeNull());
  });

  it('does nothing when unmounted while pending', async () => {
    const { calls, load } = manual();
    const hook = open(load);
    const before = hook.result.current;
    hook.unmount();
    await act(async () => calls[0].resolve('late'));
    expect(hook.result.current).toBe(before);
  });

  it('gives the same reload function on every render', async () => {
    const { calls, load } = manual();
    const hook = open(load);
    const { reload } = hook.result.current;
    await act(async () => calls[0].resolve('one'));
    hook.rerender({ id: 2 });
    expect(hook.result.current.reload).toBe(reload);
  });
});
