import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthRetryableFetchError } from '@supabase/supabase-js';

import { replyLost } from './lib/errors';
import { isAuthError, onAuthError, rpc } from './supabase';

const answer = vi.hoisted(() => vi.fn());
const getSession = vi.hoisted(() => vi.fn());
vi.mock('@supabase/supabase-js', async (original) => ({
  ...(await original<typeof import('@supabase/supabase-js')>()),
  createClient: () => ({ rpc: answer, auth: { getSession } }),
}));

describe('rpc', () => {
  const handler = vi.fn();
  beforeEach(() => {
    answer.mockClear();
    handler.mockReset();
    getSession.mockReset().mockResolvedValue({ data: { session: null }, error: null });
    onAuthError(handler);
  });

  it('returns the data', async () => {
    answer.mockResolvedValue({ data: [1], error: null, status: 200 });
    await expect(rpc('admin_x')).resolves.toEqual([1]);
    expect(handler).not.toHaveBeenCalled();
  });

  it('reports an expired session once per call and still throws', async () => {
    answer.mockResolvedValue({ data: null, error: { message: 'JWT expired', code: 'PGRST301' }, status: 401 });
    await expect(rpc('admin_x')).rejects.toThrow('JWT expired');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when the refusal came from a refresh that may yet succeed', async () => {
    answer.mockResolvedValue({ data: null, error: { message: 'permission denied for function admin_x', code: '42501' }, status: 401 });
    getSession.mockResolvedValue({ data: { session: null }, error: new AuthRetryableFetchError('Failed to fetch', 0) });
    const failure = await rpc('admin_x').catch((e: unknown) => e);
    expect(failure).toHaveProperty('message', 'Could not renew your session. Check the connection and try again.');
    expect(isAuthError(failure)).toBe(false);
    expect(replyLost(failure)).toBe(false); // the server did answer: it refused
    expect(handler).not.toHaveBeenCalled();
    expect(answer).toHaveBeenCalledTimes(1);
  });

  it('hands an abort signal to the request', async () => {
    const abortSignal = vi.fn().mockResolvedValue({ data: 1, error: null, status: 200 });
    answer.mockReturnValue({ abortSignal });
    const { signal } = new AbortController();
    await expect(rpc('admin_x', {}, signal)).resolves.toBe(1);
    expect(abortSignal).toHaveBeenCalledWith(signal);
  });

  it('leaves other refusals to the caller', async () => {
    answer.mockResolvedValue({ data: null, error: { message: 'not_admin', code: '42501' }, status: 403 });
    await expect(rpc('admin_x')).rejects.toThrow('not_admin');
    expect(handler).not.toHaveBeenCalled();
  });
});
