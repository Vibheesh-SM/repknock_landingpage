/**
 * The waitlist lives in the landing page's Firebase project. Only the Waitlist tab and sign-out import
 * this, both on demand, so the other tabs load no Firebase. Who may read the list is decided by
 * firestore.rules: an `admins/<uid>` document.
 */
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  startAfter,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

import { getFirebaseAuth, getFirebaseDb } from '../lib/firebase';
import { PAGE } from './lib/paging';

export type WaitlistStats = { total: number; android: number; ios: number; shown: number };
export type WaitlistEntry = {
  email: string;
  callsign: string;
  platform: string;
  enrollmentNumber: number | null;
  /** ISO time; null when the entry has no join time. */
  createdAt: string | null;
};
export type FirebaseUser = { uid: string; email: string | null } | null;

// Both are null only without a configuration, and lib/firebase.ts always has one.
const auth = (): Auth => getFirebaseAuth()!;
const db = (): Firestore => getFirebaseDb()!;

const count = (v: unknown) => (typeof v === 'number' ? v : 0);
const text = (v: unknown) => (typeof v === 'string' ? v : '');

/** What the landing page adds to the real count. The same rule as getBaseEnrolledOffset in lib/enrollment.ts. */
export function enrolledOffset(): number {
  const parsed = Number.parseInt(String(import.meta.env.VITE_ENROLLED_OFFSET ?? ''), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 267;
}

/** The public counter: no sign-in needed. From the server, so being offline is an error and not zeros. */
export async function waitlistStats(): Promise<WaitlistStats> {
  const data = (await getDocFromServer(doc(db(), 'stats', 'waitlist'))).data() ?? {};
  const total = count(data.totalCount);
  return { total, android: count(data.androidCount), ios: count(data.iosCount), shown: total + enrolledOffset() };
}

/** Calls `cb` once Firebase knows who is signed in, and on every change. Returns the unsubscribe. */
export function onFirebaseUser(cb: (user: FirebaseUser) => void): () => void {
  return onAuthStateChanged(auth(), (u) => cb(u ? { uid: u.uid, email: u.email } : null));
}

/** Whether the signed-in Firebase account has its `admins/<uid>` document. */
export async function checkAdmin(): Promise<'ok' | 'not_admin'> {
  const uid = auth().currentUser?.uid;
  if (!uid) return 'not_admin';
  return (await getDocFromServer(doc(db(), 'admins', uid))).exists() ? 'ok' : 'not_admin';
}

/** Call it from the click itself: the popup opens before anything is awaited, or the browser blocks it. */
export async function connectWaitlist(): Promise<'ok' | 'not_admin'> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth(), provider);
  return checkAdmin();
}

/** Signs out of Firebase only. The landing page on this origin shares that session, so it ends there too. */
export async function disconnect(): Promise<void> {
  await signOut(auth());
}

function toEntry(snap: QueryDocumentSnapshot): WaitlistEntry {
  const d = snap.data();
  const at: unknown = d.createdAt;
  const millis = (at as { toMillis?: unknown } | null | undefined)?.toMillis;
  return {
    email: text(d.email) || snap.id,
    callsign: text(d.callsign),
    platform: text(d.platform),
    enrollmentNumber: typeof d.enrollmentNumber === 'number' ? d.enrollmentNumber : null,
    createdAt: typeof millis === 'function' ? new Date((at as { toMillis: () => number }).toMillis()).toISOString() : null,
  };
}

/** 100 entries, newest first. Firestore leaves out an entry that has no `createdAt` at all. */
export async function waitlistPage(after?: QueryDocumentSnapshot): Promise<{ rows: WaitlistEntry[]; last: QueryDocumentSnapshot | undefined }> {
  const found = await getDocsFromServer(
    query(collection(db(), 'waitlist'), orderBy('createdAt', 'desc'), ...(after ? [startAfter(after)] : []), limit(PAGE)),
  );
  return { rows: found.docs.map(toEntry), last: found.docs.at(-1) };
}
