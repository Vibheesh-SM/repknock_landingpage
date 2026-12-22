// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkAdmin, connectWaitlist, disconnect, onFirebaseUser, waitlistPage, waitlistStats, type WaitlistEntry } from '../firebaseAdmin';
import { istDay } from '../lib/format';
import { rpc } from '../supabase';
import { Waitlist } from './Waitlist';

vi.mock('../supabase', () => ({ rpc: vi.fn() }));
vi.mock('../firebaseAdmin', () => ({
  checkAdmin: vi.fn(),
  connectWaitlist: vi.fn(),
  disconnect: vi.fn(),
  onFirebaseUser: vi.fn(),
  waitlistPage: vi.fn(),
  waitlistStats: vi.fn(),
}));
vi.setConfig({ testTimeout: 20_000 });

type User = { uid: string; email: string | null } | null;
let user: User;
let listener: (u: User) => void;
const setUser = (u: User) => {
  user = u;
  act(() => listener(u));
};
const ME = { uid: 'uid-123', email: 'admin@example.com' };
const EVIL = '<img src=x onerror=alert(1)>';

const entry = (i: number, more: Partial<WaitlistEntry> = {}): WaitlistEntry => ({
  email: `p${i}@example.com`,
  callsign: `P_${i}`,
  platform: 'ANDROID',
  enrollmentNumber: 268 + i,
  createdAt: new Date(Date.now() - i * 1000).toISOString(),
  ...more,
});
type Page = Awaited<ReturnType<typeof waitlistPage>>;
const page = (rows: WaitlistEntry[], last: unknown = null) => ({ rows, last }) as Page;
const fire = (code: string) => Object.assign(new Error(`Firebase: ${code}`), { code });

const exports_ = () => vi.mocked(rpc).mock.calls.map(([, args]) => args);
const connectButton = () => screen.getByRole('button', { name: 'Connect waitlist (Google)' });
const open = () => render(<Waitlist />, { wrapper: StrictMode });
/** Signing in makes Firebase report the account before the popup's answer arrives. */
const popupGives = (answer: 'ok' | 'not_admin') =>
  vi.mocked(connectWaitlist).mockImplementation(async () => {
    user = ME;
    listener(ME);
    return answer;
  });
const connect = () => act(async () => void fireEvent.click(connectButton()));

beforeEach(() => {
  vi.resetAllMocks();
  user = null;
  vi.mocked(onFirebaseUser).mockImplementation((cb) => {
    listener = cb;
    cb(user);
    return () => {};
  });
  vi.mocked(waitlistStats).mockResolvedValue({ total: 12, android: 9, ios: 3, shown: 279 });
  vi.mocked(waitlistPage).mockResolvedValue(page([entry(0), entry(1, { platform: 'IOS' })]));
  vi.mocked(rpc).mockResolvedValue(undefined as never);
  vi.mocked(disconnect).mockResolvedValue(undefined);
  popupGives('ok');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const fact = (label: string) => screen.getByText(label).nextElementSibling!.textContent;

describe('Waitlist totals', () => {
  it('shows the real counts and the shown number, with no sign-in and nothing read or logged', async () => {
    open();
    expect(await screen.findByText('Shown on the landing page (real + 267)')).toBeTruthy();
    expect(fact('Real sign-ups')).toBe('12');
    expect(fact('Real Android')).toBe('9');
    expect(fact('Real iOS')).toBe('3');
    expect(fact('Shown on the landing page (real + 267)')).toBe('279');
    expect(connectWaitlist).not.toHaveBeenCalled();
    expect(waitlistPage).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('says why when the count cannot be read, and offers it again', async () => {
    vi.mocked(waitlistStats).mockRejectedValue(new Error('client is offline'));
    open();
    expect((await screen.findByRole('alert')).textContent).toBe('client is offline');
    vi.mocked(waitlistStats).mockResolvedValue({ total: 1, android: 1, ios: 0, shown: 268 });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh count' }));
    expect(await screen.findByText('268')).toBeTruthy();
  });
});

describe('Waitlist list', () => {
  it('opens the popup from the click itself, and loads and logs one page once for a double click', async () => {
    open();
    act(() => {
      fireEvent.click(connectButton());
      // Already called, before anything was awaited.
      expect(connectWaitlist).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole('button', { name: /Connect waitlist|Waiting/ }));
    });
    expect(await screen.findByRole('cell', { name: 'p0@example.com' })).toBeTruthy();
    expect(connectWaitlist).toHaveBeenCalledTimes(1);
    expect(waitlistPage).toHaveBeenCalledTimes(1);
    expect(exports_()).toEqual([{ p_kind: 'view_waitlist', p_rows: 2 }]);
    expect(screen.queryByRole('button', { name: 'Older' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Connect waitlist (Google)' })).toBeNull();
  });

  it('pages with "Older" from the last entry, logging each page once', async () => {
    const cursor = { id: 'p99' };
    vi.mocked(waitlistPage)
      .mockResolvedValueOnce(page(Array.from({ length: 100 }, (_, i) => entry(i)), cursor))
      .mockResolvedValueOnce(page([entry(100)]));
    open();
    await connect();
    expect(screen.getByText(/Only the 100 newest sign-ups are loaded/)).toBeTruthy();
    const older = screen.getByText('Older', { selector: 'button' });
    await act(async () => {
      fireEvent.click(older);
      fireEvent.click(older);
    });
    expect(screen.getByText('p100@example.com')).toBeTruthy();
    expect(vi.mocked(waitlistPage).mock.calls).toEqual([[undefined], [cursor]]);
    expect(exports_()).toEqual([
      { p_kind: 'view_waitlist', p_rows: 100 },
      { p_kind: 'view_waitlist', p_rows: 1 },
    ]);
    expect(screen.queryByText('Older', { selector: 'button' })).toBeNull();
    expect(screen.queryByText(/newest sign-ups are loaded/)).toBeNull();
  });

  it('keeps the rows and says so when an older page fails', async () => {
    vi.mocked(waitlistPage)
      .mockResolvedValueOnce(page(Array.from({ length: 100 }, (_, i) => entry(i)), {}))
      .mockRejectedValueOnce(fire('unavailable'));
    open();
    await connect();
    await act(async () => void fireEvent.click(screen.getByText('Older', { selector: 'button' })));
    expect(screen.getByRole('alert').textContent).toMatch(/network/i);
    expect(screen.getByText('p99@example.com')).toBeTruthy();
    expect(screen.getByText('Older', { selector: 'button' })).toBeTruthy();
  });

  const NOT_LOGGED = 'Viewing the waitlist could not be logged: offline';

  it('says so when viewing could not be logged', async () => {
    vi.mocked(rpc).mockRejectedValue(new Error('offline'));
    open();
    await connect();
    expect(screen.getByRole('alert').textContent).toBe(NOT_LOGGED);
    expect(screen.getByRole('cell', { name: 'p0@example.com' })).toBeTruthy();
  });

  it('keeps saying so after a later page was logged, until a new list or Disconnect', async () => {
    vi.mocked(waitlistPage)
      .mockResolvedValueOnce(page(Array.from({ length: 100 }, (_, i) => entry(i)), {}))
      .mockResolvedValue(page([entry(100)]));
    vi.mocked(rpc).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(disconnect).mockImplementation(async () => listener(null));
    open();
    await connect();
    await act(async () => void fireEvent.click(screen.getByText('Older', { selector: 'button' })));
    expect(screen.getByText('p100@example.com')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(NOT_LOGGED);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Disconnect' })));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('drops the line when a new list arrives', async () => {
    vi.mocked(rpc).mockRejectedValueOnce(new Error('offline'));
    open();
    await connect();
    setUser({ uid: 'someone-else', email: 'other@example.com' });
    // Still true of what was read before.
    expect(screen.getByRole('alert').textContent).toBe(NOT_LOGGED);
    vi.mocked(checkAdmin).mockResolvedValue('ok');
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Load list' })));
    expect(screen.getByRole('cell', { name: 'p0@example.com' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not say a discarded page is shown', async () => {
    let answer!: (p: Page) => void;
    vi.mocked(waitlistPage).mockReturnValue(new Promise((done) => (answer = done)));
    vi.mocked(rpc).mockRejectedValue(new Error('offline'));
    open();
    await connect();
    setUser(null);
    await act(async () => answer(page([entry(0)])));
    expect(screen.queryByText('p0@example.com')).toBeNull();
    expect(screen.getByRole('alert').textContent).toBe(NOT_LOGGED);
  });

  it('shows hostile text as text, and copes with a missing join time, which the chart leaves out', async () => {
    vi.mocked(waitlistPage).mockResolvedValue(page([entry(0, { callsign: EVIL }), entry(1, { createdAt: null, enrollmentNumber: null, platform: '' })]));
    open();
    await connect();
    expect(screen.getByRole('cell', { name: EVIL })).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    const row = screen.getByRole('cell', { name: 'p1@example.com' }).closest('tr')!;
    expect([...row.querySelectorAll('td')].map((td) => td.textContent)).toEqual(['p1@example.com', 'P_1', '—', '—', '—']);
    const chart = screen.getByRole('figure', { name: /Sign-ups per day/ });
    expect(within(chart).getByRole('row', { name: new RegExp(istDay(Date.now())!) }).textContent).toBe(`${istDay(Date.now())}10`);
    expect(screen.getByText(/Entries with no join time are not listed/)).toBeTruthy();
  });

  it('charts Android and iOS from the loaded rows, and says it does', async () => {
    open();
    await connect();
    const chart = screen.getByRole('figure', { name: 'Sign-ups per day, from the 2 rows loaded, last 30 days' });
    expect([...chart.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['Android', 'iOS']);
  });
});

describe('Waitlist problems', () => {
  const steps = () => screen.getByText(/create the document/).closest('div')!;

  it('shows the steps and the uid to copy to an account with no admins document, and checks again without a popup', async () => {
    popupGives('not_admin');
    vi.mocked(checkAdmin).mockResolvedValue('ok');
    open();
    await connect();
    expect(screen.getByRole('alert').textContent).toMatch(/not a waitlist admin/);
    // Signed in by now: no second popup on offer.
    expect(screen.queryByRole('button', { name: 'Connect waitlist (Google)' })).toBeNull();
    expect(steps().textContent).toContain('admins/uid-123');
    expect(steps().textContent).toContain('firebase deploy --only firestore:rules');
    expect(screen.getByText('uid-123', { selector: 'code' })).toBeTruthy();
    expect(waitlistPage).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Check again' })));
    expect(connectWaitlist).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('cell', { name: 'p0@example.com' })).toBeTruthy();
  });

  it('says the rules are not deployed when the admins document cannot be read, with the steps', async () => {
    vi.mocked(connectWaitlist).mockImplementation(async () => {
      listener(ME);
      throw fire('permission-denied');
    });
    open();
    await connect();
    expect(screen.getByRole('alert').textContent).toMatch(/rules are not deployed/);
    expect(steps().textContent).toContain('admins/uid-123');
    expect(screen.getByRole('button', { name: 'Check again' })).toBeTruthy();
  });

  it.each([
    ['auth/popup-blocked', /browser blocked/],
    ['auth/popup-closed-by-user', /closed before/],
    ['auth/cancelled-popup-request', /closed before/],
    ['auth/network-request-failed', /network/i],
    ['unavailable', /network/i],
    ['auth/unauthorized-domain', /auth\/unauthorized-domain/],
  ])('%s has its own message and a way to try again', async (code, message) => {
    vi.mocked(connectWaitlist).mockRejectedValueOnce(fire(code));
    open();
    await connect();
    expect(screen.getByRole('alert').textContent).toMatch(message);
    await connect();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('cell', { name: 'p0@example.com' })).toBeTruthy();
  });

  it('says in its own words that the admin session could not be checked', async () => {
    vi.mocked(connectWaitlist).mockRejectedValueOnce(Object.assign(new Error('Your admin session could not be checked.'), { code: 'admin/session' }));
    open();
    await connect();
    expect(screen.getByRole('alert').textContent).toBe('Your admin session could not be checked.');
  });

  it('says the list was refused when the list read is denied', async () => {
    vi.mocked(waitlistPage).mockRejectedValue(fire('permission-denied'));
    open();
    await connect();
    expect(screen.getByRole('alert').textContent).toMatch(/refused to send the list/);
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Load list' })).toBeTruthy();
  });
});

describe('Waitlist session', () => {
  it('shows a session that is already there and offers Disconnect, but loads nothing unasked', async () => {
    user = ME;
    open();
    expect(screen.getByText(/admin@example\.com/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Disconnect' })).toBeTruthy();
    expect(waitlistPage).not.toHaveBeenCalled();
    expect(checkAdmin).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Connect waitlist (Google)' })).toBeNull();
  });

  it('loads the list for a session that is already there on a click, with no popup', async () => {
    user = ME;
    vi.mocked(checkAdmin).mockResolvedValue('ok');
    open();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Load list' })));
    expect(screen.getByRole('cell', { name: 'p0@example.com' })).toBeTruthy();
    expect(checkAdmin).toHaveBeenCalledTimes(1);
    expect(connectWaitlist).not.toHaveBeenCalled();
    expect(exports_()).toEqual([{ p_kind: 'view_waitlist', p_rows: 2 }]);
  });

  it.each([
    ['signs out', null],
    ['changes account', { uid: 'someone-else', email: 'other@example.com' }],
  ])('drops a problem about the old account when another tab %s', async (_, next) => {
    popupGives('not_admin');
    open();
    await connect();
    setUser(next);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(/create the document/)).toBeNull();
  });

  it('keeps Connect off until Firebase has said who is signed in', () => {
    vi.mocked(onFirebaseUser).mockImplementation((cb) => {
      listener = cb;
      return () => {};
    });
    open();
    expect((connectButton() as HTMLButtonElement).disabled).toBe(true);
    setUser(null);
    expect((connectButton() as HTMLButtonElement).disabled).toBe(false);
  });

  it('clears the list on Disconnect', async () => {
    vi.mocked(disconnect).mockImplementation(async () => listener(null));
    open();
    await connect();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Disconnect' })));
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('p0@example.com')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Disconnect' })).toBeNull();
    expect(connectButton()).toBeTruthy();
  });

  it('clears the list when the session ends or changes elsewhere', async () => {
    open();
    await connect();
    setUser({ uid: 'someone-else', email: 'other@example.com' });
    expect(screen.queryByText('p0@example.com')).toBeNull();
    expect(screen.getByRole('button', { name: 'Load list' })).toBeTruthy();
  });

  it('does not show a page that arrives after the session ended', async () => {
    let answer!: (p: Page) => void;
    vi.mocked(waitlistPage).mockReturnValue(new Promise((done) => (answer = done)));
    open();
    await connect();
    setUser(null);
    await act(async () => answer(page([entry(0)])));
    expect(screen.queryByText('p0@example.com')).toBeNull();
    // It was read, so it is still logged.
    expect(exports_()).toEqual([{ p_kind: 'view_waitlist', p_rows: 1 }]);
  });

  it('loads nothing if the tab was left while the popup was open', async () => {
    let answer!: (a: 'ok') => void;
    vi.mocked(connectWaitlist).mockReturnValue(new Promise((done) => (answer = done)));
    const view = open();
    await connect();
    view.unmount();
    await act(async () => answer('ok'));
    expect(waitlistPage).not.toHaveBeenCalled();
  });
});

describe('Waitlist CSV', () => {
  const saved: string[] = [];
  beforeEach(() => {
    saved.length = 0;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      void blob.text().then((t) => saved.push(t));
      return 'blob:x';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('holds the loaded rows with formulas guarded and IST join times, and is logged', async () => {
    vi.mocked(waitlistPage).mockResolvedValue(
      page([entry(0, { email: '+sum@example.com', createdAt: '2026-12-21T20:00:00.000Z' }), entry(1, { createdAt: null, enrollmentNumber: null })]),
    );
    open();
    await connect();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Download CSV' })));
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toBe(
      'email,callsign,platform,number,joined_ist\r\n"\'+sum@example.com",P_0,ANDROID,268,2026-12-22 01:30\r\np1@example.com,P_1,ANDROID,,\r\n',
    );
    expect(exports_().at(-1)).toEqual({ p_kind: 'waitlist', p_rows: 2 });
  });

  it('says so when the download could not be logged', async () => {
    open();
    await connect();
    vi.mocked(rpc).mockRejectedValue(new Error('offline'));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Download CSV' })));
    expect(screen.getByRole('alert').textContent).toBe('The CSV was downloaded, but the download could not be logged: offline');
  });
});
