import { beforeEach, describe, expect, it, vi } from 'vitest';

import { onAuthError, rpc } from './supabase';

const answer = vi.hoisted(() => vi.fn());
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: answer }) }));

describe('rpc', () => {
  const handler = vi.fn();
  beforeEach(() => {
    handler.mockReset();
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

  it('leaves other refusals to the caller', async () => {
    answer.mockResolvedValue({ data: null, error: { message: 'not_admin', code: '42501' }, status: 403 });
    await expect(rpc('admin_x')).rejects.toThrow('not_admin');
    expect(handler).not.toHaveBeenCalled();
  });
});
