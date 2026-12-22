import { getDocFromServer, getDocsFromServer } from 'firebase/firestore';
import { signInWithPopup, signOut } from 'firebase/auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBaseEnrolledOffset } from '../lib/enrollment';
import { checkAdmin, connectWaitlist, disconnect, enrolledOffset, waitlistPage, waitlistStats } from './firebaseAdmin';

const auth = vi.hoisted(() => ({ currentUser: null as { uid: string } | null }));
vi.mock('../lib/firebase', () => ({ getFirebaseAuth: () => auth, getFirebaseDb: () => 'db' }));
vi.mock('firebase/auth', () => ({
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
// A query is kept as the list of what was asked for.
vi.mock('firebase/firestore', () => ({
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

beforeEach(() => {
  vi.clearAllMocks();
  auth.currentUser = null;
});
afterEach(() => {
  vi.unstubAllEnvs();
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
