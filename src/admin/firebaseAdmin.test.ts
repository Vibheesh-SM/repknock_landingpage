import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, signOut } from 'firebase/auth';
import { getDocFromServer, getDocsFromServer, getFirestore } from 'firebase/firestore';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBaseEnrolledOffset } from '../lib/enrollment';
import { getFirebaseApp, getFirebaseAuth, getFirebaseDb } from '../lib/firebase';
import { firebaseConfig } from '../lib/firebaseConfig';
import { checkAdmin, connectWaitlist, disconnect, enrolledOffset, waitlistPage, waitlistStats } from './firebaseAdmin';
import { wasConnected } from './lib/waitlistFlag';

const auth = vi.hoisted(() => ({ currentUser: null as { uid: string } | null }));
// The public site's own app, which the admin must leave alone. (enrollment.ts, below, imports it.)
vi.mock('../lib/firebase', () => ({ getFirebaseApp: vi.fn(), getFirebaseAuth: vi.fn(), getFirebaseDb: vi.fn() }));
const apps = vi.hoisted(() => [] as { name: string }[]);
vi.mock('firebase/app', () => ({
  getApps: vi.fn(() => apps),
  initializeApp: vi.fn((_config: unknown, name: string) => {
    const app = { name };
    apps.push(app);
    return app;
  }),
}));
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => auth),
  GoogleAuthProvider: class {
    params: object = {};
    setCustomParameters(params: object) {
      this.params = params;
    }
  },
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}));
// The admin's own (Supabase) session.
const getSession = vi.hoisted(() => vi.fn());
vi.mock('./supabase', () => ({ supabase: { auth: { getSession } } }));
// A query is kept as the list of what was asked for.
vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => 'db'),
  doc: (_db: unknown, ...path: string[]) => path.join('/'),
  collection: (_db: unknown, name: string) => name,
  query: (...parts: unknown[]) => parts,
  orderBy: (field: string, direction: string) => `orderBy ${field} ${direction}`,
  limit: (n: number) => `limit ${n}`,
  startAfter: (after: { id: string }) => `startAfter ${after.id}`,
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
}));

const snapshot = (data: object | null) => ({ exists: () => data !== null, data: () => data ?? undefined });
const answerDoc = (data: object | null) => vi.mocked(getDocFromServer).mockResolvedValue(snapshot(data) as never);
const entry = (id: string, data: object) => ({ id, data: () => data });
const answerList = (docs: object[]) => vi.mocked(getDocsFromServer).mockResolvedValue({ docs } as never);

const stored = new Map<string, string>();
beforeEach(() => {
  vi.clearAllMocks();
  auth.currentUser = null;
  getSession.mockResolvedValue({ data: { session: {} }, error: null });
  stored.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => void stored.set(k, v),
    removeItem: (k: string) => void stored.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('the admin Firebase app', () => {
  it('is one app of its own, with the same project, and never the public site\'s', async () => {
    answerDoc({});
    answerList([]);
    apps.length = 0;
    apps.push({ name: '[DEFAULT]' });
    await waitlistStats();
    await waitlistPage();
    await disconnect();
    expect(initializeApp).toHaveBeenCalledTimes(1);
    expect(initializeApp).toHaveBeenCalledWith(firebaseConfig, 'admin');
    expect(getApps).toHaveBeenCalled();
    for (const [app] of [...vi.mocked(getAuth).mock.calls, ...vi.mocked(getFirestore).mock.calls]) expect(app).toEqual({ name: 'admin' });
    for (const theirs of [getFirebaseApp, getFirebaseAuth, getFirebaseDb]) expect(theirs).not.toHaveBeenCalled();
  });
});

describe('the "has connected" flag', () => {
  it('is set by a sign-in, admin or not, and cleared by Disconnect', async () => {
    vi.mocked(signInWithPopup).mockResolvedValue({} as never);
    expect(wasConnected()).toBe(false);
    await connectWaitlist();
    expect(wasConnected()).toBe(true);
    await disconnect();
    expect(wasConnected()).toBe(false);
  });

  it('is not set by a popup that failed, and stays when signing out failed', async () => {
    vi.mocked(signInWithPopup).mockRejectedValueOnce(new Error('closed'));
    await expect(connectWaitlist()).rejects.toThrow('closed');
    expect(wasConnected()).toBe(false);
    vi.mocked(signInWithPopup).mockResolvedValue({} as never);
    await connectWaitlist();
    vi.mocked(signOut).mockRejectedValueOnce(new Error('storage is full'));
    await expect(disconnect()).rejects.toThrow();
    expect(wasConnected()).toBe(true);
  });

  it('counts as connected when the storage cannot be read', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    expect(wasConnected()).toBe(true);
  });
});

describe('waitlistStats', () => {
  it('maps the counter, and shows the total plus 267 as the landing page does', async () => {
    answerDoc({ totalCount: 12, androidCount: 9, iosCount: 3, lastCallsign: 'X' });
    expect(await waitlistStats()).toEqual({ total: 12, android: 9, ios: 3, shown: 279 });
    expect(getDocFromServer).toHaveBeenCalledWith('stats/waitlist');
  });

  it('counts nothing when there is no counter yet', async () => {
    answerDoc(null);
    expect(await waitlistStats()).toEqual({ total: 0, android: 0, ios: 0, shown: 267 });
  });

  // The admin bundle may not import enrollment.ts, so its rule is copied; this keeps the two the same.
  it('reads the offset exactly as the landing page does', () => {
    for (const raw of [undefined, '', '300', '0', 'x', '-1', '12abc']) {
      vi.stubEnv('VITE_ENROLLED_OFFSET', raw);
      expect(enrolledOffset(), String(raw)).toBe(getBaseEnrolledOffset());
    }
  });
});

describe('connectWaitlist', () => {
  const popup = () =>
    vi.mocked(signInWithPopup).mockImplementation(async () => {
      auth.currentUser = { uid: 'u1' };
      return {} as never;
    });

  it('opens the Google popup before anything is awaited, and asks which account', () => {
    popup();
    answerDoc({});
    void connectWaitlist();
    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    expect(vi.mocked(signInWithPopup).mock.calls[0]![1]).toMatchObject({ params: { prompt: 'select_account' } });
  });

  it('is ok with an admins document for the account, and not_admin without one', async () => {
    popup();
    answerDoc({});
    expect(await connectWaitlist()).toBe('ok');
    expect(getDocFromServer).toHaveBeenCalledWith('admins/u1');
    answerDoc(null);
    expect(await checkAdmin()).toBe('not_admin');
  });

  it('leaves no Firebase session when the admin signed out while the popup was open', async () => {
    popup();
    answerDoc({});
    getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(connectWaitlist()).rejects.toThrow('signed out');
    expect(signOut).toHaveBeenCalledWith(auth);
    expect(wasConnected()).toBe(false);
    expect(getDocFromServer).not.toHaveBeenCalled();
  });

  it('does not claim the admin signed out when the session could not be checked, and still leaves no Firebase session', async () => {
    popup();
    getSession.mockResolvedValue({ data: { session: null }, error: new Error('fetch failed') });
    await expect(connectWaitlist()).rejects.toThrow(
      /^Your admin session could not be checked, so Firebase was signed out\. Connect again\. \(fetch failed\)$/,
    );
    expect(signOut).toHaveBeenCalledWith(auth);
    expect(wasConnected()).toBe(false);
  });

  it('asks for the admin session only after the popup has resolved', async () => {
    let close!: () => void;
    vi.mocked(signInWithPopup).mockReturnValue(new Promise<void>((done) => (close = done)) as never);
    answerDoc({});
    const connecting = connectWaitlist();
    expect(getSession).not.toHaveBeenCalled();
    close();
    await connecting;
    expect(getSession).toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('disconnect signs out of Firebase', async () => {
    await disconnect();
    expect(signOut).toHaveBeenCalledWith(auth);
  });
});

describe('waitlistPage', () => {
  it('asks for 100, newest first, and then for those after the last one', async () => {
    const docs = [entry('a@example.com', {}), entry('b@example.com', {})];
    answerList(docs);
    const first = await waitlistPage();
    expect(getDocsFromServer).toHaveBeenLastCalledWith(['waitlist', 'orderBy createdAt desc', 'limit 100']);
    expect(first.last).toBe(docs[1]);
    await waitlistPage(first.last);
    expect(getDocsFromServer).toHaveBeenLastCalledWith(['waitlist', 'orderBy createdAt desc', 'startAfter b@example.com', 'limit 100']);
  });

  it('takes the join time from a Timestamp only', async () => {
    const full = { email: 'a@example.com', callsign: 'ONE', platform: 'IOS', enrollmentNumber: 268 };
    answerList([
      entry('a@example.com', { ...full, createdAt: { toMillis: () => Date.parse('2026-12-01T00:00:00Z') } }),
      entry('b@example.com', {}),
      entry('c@example.com', { createdAt: null, enrollmentNumber: '9' }),
      entry('d@example.com', { createdAt: 'yesterday' }),
    ]);
    const { rows } = await waitlistPage();
    expect(rows[0]).toEqual({ ...full, createdAt: '2026-12-01T00:00:00.000Z' });
    expect(rows[1]).toEqual({ email: 'b@example.com', callsign: '', platform: '', enrollmentNumber: null, createdAt: null });
    expect(rows.slice(2).map((r) => [r.createdAt, r.enrollmentNumber])).toEqual([[null, null], [null, null]]);
  });
});
