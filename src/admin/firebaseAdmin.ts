/**
 * The waitlist lives in the landing page's Firebase project. Only the Waitlist tab and sign-out import
 * this, both on demand, so the other tabs load no Firebase. Who may read the list is decided by
 * firestore.rules: an `admins/<uid>` document.
 *
 * The admin has a Firebase app of its own, named 'admin': its Google sign-in is stored apart from the
 * public site's, so neither ends or changes the other, and it starts no Analytics.
 */
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  startAfter,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

import { firebaseConfig } from '../lib/firebaseConfig';
import { PAGE } from './lib/paging';
import { rememberConnected } from './lib/waitlistFlag';
import { supabase } from './supabase';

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

const APP = 'admin';
const app = (): FirebaseApp => getApps().find((a) => a.name === APP) ?? initializeApp(firebaseConfig, APP);
const auth = (): Auth => getAuth(app());
const db = (): Firestore => getFirestore(app());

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
  rememberConnected(true);
  // The admin may have signed out while the popup was open: then no Firebase session stays behind.
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    await disconnect();
    // An error says nothing about whether the admin signed out.
    const said = error
      ? `Your admin session could not be checked, so Firebase was signed out. Connect again. (${error.message})`
      : 'You signed out of the admin page, so Firebase was signed out too.';
    throw Object.assign(new Error(said), { code: 'admin/session' });
  }
  return checkAdmin();
}

/** Ends the admin's Firebase session. The public site's own sign-in stays as it is. */
export async function disconnect(): Promise<void> {
  await signOut(auth());
  rememberConnected(false);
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
