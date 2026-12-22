// @vitest-environment jsdom
// The real Supabase client, so these also check that it reports a failed return the way we read it.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetched = vi.fn<typeof fetch>();

// Signing out also ends the waitlist's Firebase session; the real SDK stays out of these tests.
const firebase = vi.hoisted(() => ({ disconnect: vi.fn<() => Promise<void>>() }));
vi.mock('./firebaseAdmin', () => firebase);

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
    expect((await screen.findByRole('alert')).textContent).toBe(`Sign-in failed: ${why}`);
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
    expect((await screen.findByRole('alert')).textContent).toBe('Sign-in failed: code challenge does not match');
  });

  it('shows no message on an ordinary visit, and leaves an anchor alone', async () => {
    await openAt('/admin/#top');
    await screen.findByRole('button', { name: 'Sign in with Google' });
    await new Promise((done) => setTimeout(done, 20));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(address()).toBe('/admin/#top');
  });
});

const USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated' };
const part = (v: object) => btoa(JSON.stringify(v)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;
/** A made-up session, as the client stores it. Nothing checks its signature here. */
const session = () => ({
  access_token: `${part({ alg: 'HS256' })}.${part({ sub: USER.id, exp: inAnHour() })}.c2ln`,
  refresh_token: 'r',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: inAnHour(),
  user: USER,
});
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const DASHBOARD = { onlineNow: 0, activeToday: 0, active7d: 0, players: 0, banned: 0, paidUsers: 0, payersEver: 0, duelsToday: 0, gyms: 0, products: [] };

/** A fake server: `whoami` answers admin_whoami; the first tab gets empty figures. */
function serve(whoami: () => Response) {
  fetched.mockReset().mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith('/rpc/admin_whoami')) return whoami();
    if (url.endsWith('/rpc/admin_dashboard')) return json(DASHBOARD);
    if (url.endsWith('/rpc/admin_series')) return json([]);
    if (url.includes('/auth/v1/user')) return json(USER);
    return json({});
  });
}

describe('AdminApp gate', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('repknock-admin-auth', JSON.stringify(session()));
    vi.stubGlobal('fetch', fetched);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the tabs to the super admin', async () => {
    serve(() => json({ super: true }));
    await openAt('/admin/');
    await screen.findByRole('navigation', { name: 'Sections' });
  });

  it('refuses a signed-in account that is not super', async () => {
    serve(() => json({ super: false }));
    await openAt('/admin/');
    await screen.findByText('This account has no admin access.');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('says why when the access check fails, and does not say "no access"', async () => {
    serve(() => json({ message: 'server is down' }, 500));
    await openAt('/admin/');
    expect((await screen.findByRole('alert')).textContent).toBe('server is down');
    expect(screen.queryByText(/no admin access/)).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  const signOutOfAdmin = async () => {
    serve(() => json({ super: true }));
    await openAt('/admin/');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await screen.findByRole('button', { name: 'Sign in with Google' });
  };

  it.each([
    ['fails', () => Promise.reject(new Error('unreachable'))],
    ['never answers', () => new Promise<void>(() => {})],
  ])('ends a connected waitlist session on sign-out, and signs out even when that %s', async (_, answer) => {
    localStorage.setItem('repknock-admin-waitlist', '1');
    firebase.disconnect.mockReset().mockImplementation(answer);
    await signOutOfAdmin();
    await vi.waitFor(() => expect(firebase.disconnect).toHaveBeenCalledTimes(1));
  });

  it('does not even import Firebase on sign-out when the waitlist was never connected here', async () => {
    const imported = vi.fn(() => firebase);
    vi.resetModules();
    vi.doMock('./firebaseAdmin', imported); // a factory of this test's own: it runs on the first import
    await signOutOfAdmin();
    await act(() => vi.dynamicImportSettled());
    expect(imported).not.toHaveBeenCalled();
  });

  /** Ends the session the way Supabase does by itself, with no button of ours. */
  const sessionEndsByItself = async () => {
    serve(() => json({ super: true }));
    await openAt('/admin/');
    await screen.findByRole('button', { name: 'Sign out' });
    const { supabase } = await import('./supabase'); // the same client the app is using
    await act(() => supabase.auth.signOut({ scope: 'local' }));
    await screen.findByRole('button', { name: 'Sign in with Google' });
    await act(() => vi.dynamicImportSettled());
  };

  it('ends a connected waitlist session when Supabase ends the admin session itself', async () => {
    localStorage.setItem('repknock-admin-waitlist', '1');
    firebase.disconnect.mockReset().mockResolvedValue(undefined);
    await sessionEndsByItself();
    await vi.waitFor(() => expect(firebase.disconnect).toHaveBeenCalledTimes(1));
  });

  it('leaves Firebase alone then too, when the waitlist was never connected here', async () => {
    firebase.disconnect.mockReset().mockResolvedValue(undefined);
    await sessionEndsByItself();
    expect(firebase.disconnect).not.toHaveBeenCalled();
  });

  it('says a tab could not be shown, with why, and the other tabs keep working', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // React reports what the boundary caught
    serve(() => json({ super: true }));
    const served = fetched.getMockImplementation()!;
    fetched.mockImplementation(async (input, init) =>
      String(input).endsWith('/rpc/admin_dashboard') ? json({ ...DASHBOARD, products: 5 }) : served(input, init),
    );
    await openAt('/admin/');
    expect((await screen.findByRole('alert')).textContent).toMatch(/^This page could not be shown: ./);
    fireEvent.click(screen.getByRole('button', { name: 'Config' }));
    await screen.findByText('Season pass rules');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  /** A visit with nothing stored, or with what a sign-in return leaves in the address. */
  const startSignedOut = async (path: string) => {
    localStorage.removeItem('repknock-admin-auth');
    serve(() => json({ super: true }));
    firebase.disconnect.mockReset().mockResolvedValue(undefined);
    await openAt(path);
    await screen.findByRole('button', { name: 'Sign in with Google' });
    await act(() => new Promise((done) => setTimeout(done, 20)));
    await act(() => vi.dynamicImportSettled());
  };

  it('tries the waitlist sign-out again at start-up when there is no session', async () => {
    localStorage.setItem('repknock-admin-waitlist', '1');
    await startSignedOut('/admin/');
    await vi.waitFor(() => expect(firebase.disconnect).toHaveBeenCalledTimes(1));
  });

  it('does not at start-up when the waitlist was never connected', async () => {
    await startSignedOut('/admin/');
    expect(firebase.disconnect).not.toHaveBeenCalled();
  });

  it('does not during a sign-in return that has brought no session', async () => {
    localStorage.setItem('repknock-admin-waitlist', '1');
    await startSignedOut('/admin/?code=abc');
    expect(firebase.disconnect).not.toHaveBeenCalled();
  });

  it('returns to sign-in on a 401, without the "Sign-in failed" prefix', async () => {
    serve(() => json({ message: 'JWT expired' }, 401));
    await openAt('/admin/');
    await screen.findByRole('button', { name: 'Sign in with Google' });
    expect(screen.getByRole('alert').textContent).toBe('Your session ended. Sign in again.');
  });
});

describe('AdminApp sign-in notice', () => {
  beforeEach(() => {
    localStorage.clear();
    serve(() => json({ super: false }));
    vi.stubGlobal('fetch', fetched);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  // Without this Google takes the browser's only account, and there is no way to choose another.
  it('asks Google which account to use', async () => {
    await openAt('/admin/');
    const button = await screen.findByRole('button', { name: 'Sign in with Google' });
    const { supabase } = await import('./supabase'); // the same client the app is using
    const signIn = vi.spyOn(supabase.auth, 'signInWithOAuth').mockResolvedValue({ data: { provider: 'google', url: null }, error: null } as never);
    fireEvent.click(button);
    expect(signIn).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: location.origin + '/admin/', queryParams: { prompt: 'select_account' } },
    });
  });

  it('is gone once a session has arrived', async () => {
    await openAt('/admin/?error=access_denied&error_description=refused');
    await screen.findByRole('alert');
    const { supabase } = await import('./supabase'); // the same client the app is using
    await act(() => supabase.auth.setSession(session()));
    await screen.findByText('This account has no admin access.');
    await act(() => supabase.auth.signOut({ scope: 'local' }));
    await screen.findByRole('button', { name: 'Sign in with Google' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says sign-in did not finish when a code comes back and no session results', async () => {
    await openAt('/admin/?code=abc'); // no stored verifier, so there is nothing to exchange it with
    expect((await screen.findByRole('alert')).textContent).toBe('Sign-in did not finish. Try again.');
    await vi.waitFor(() => expect(address()).toBe('/admin/'));
  });
});

describe('AdminApp times', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('repknock-admin-auth', JSON.stringify(session()));
    serve(() => json({ super: true }));
    vi.stubGlobal('fetch', fetched);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('says once that times are in India time', async () => {
    await openAt('/admin/');
    await screen.findByRole('navigation', { name: 'Sections' });
    expect(screen.getAllByText('Times are in India time.')).toHaveLength(1);
  });
});
