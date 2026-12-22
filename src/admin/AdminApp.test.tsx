// @vitest-environment jsdom
// The real Supabase client, so these also check that it reports a failed return the way we read it.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetched = vi.fn<typeof fetch>();

async function openAt(path: string) {
  window.history.replaceState(null, '', path);
  vi.resetModules(); // a new client, which reads the address as it starts
  const { AdminApp } = await import('./AdminApp');
  render(<AdminApp />);
}
const address = () => location.pathname + location.search + location.hash;

describe('AdminApp after a sign-in return', () => {
  beforeEach(() => {
    localStorage.clear();
    fetched.mockReset().mockRejectedValue(new Error('no network in tests'));
    vi.stubGlobal('fetch', fetched);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('says why when consent was refused, as plain text, and tidies the address', async () => {
    const why = 'Access denied <img src=x onerror=alert(1)>';
    const params = new URLSearchParams({ error: 'access_denied', error_code: 'access_denied', error_description: why });
    await openAt(`/admin/?keep=1&${params}#${params}`);
    expect((await screen.findByRole('alert')).textContent).toBe(why);
    expect(document.querySelector('img')).toBeNull();
    await vi.waitFor(() => expect(address()).toBe('/admin/?keep=1'));
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeTruthy();
  });

  it('says why when the code exchange failed', async () => {
    localStorage.setItem('repknock-admin-auth-code-verifier', JSON.stringify('verifier'));
    fetched.mockReset().mockResolvedValue(
      new Response(JSON.stringify({ code: 'bad_code_verifier', msg: 'code challenge does not match' }), { status: 400 }),
    );
    await openAt('/admin/?code=abc');
    expect((await screen.findByRole('alert')).textContent).toBe('code challenge does not match');
  });

  it('shows no message on an ordinary visit, and leaves an anchor alone', async () => {
    await openAt('/admin/#top');
    await screen.findByRole('button', { name: 'Sign in with Google' });
    await new Promise((done) => setTimeout(done, 20));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(address()).toBe('/admin/#top');
  });
});
