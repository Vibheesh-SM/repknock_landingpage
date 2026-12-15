import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';

export type Platform = 'ANDROID' | 'IOS';

export const CALLSIGN_REGEX = /^[A-Z0-9_]{3,20}$/;
export const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export interface EnrollmentReceipt {
  email: string;
  callsign: string;
  platform: Platform;
  enrollmentNumber: number;
  specialty: string;
  persisted: boolean;
}

export interface WaitlistStats {
  totalCount: number;
  androidCount: number;
  iosCount: number;
  displayTotal: number;
  isLive: boolean;
}

export type EnrollmentErrorCode =
  | 'INVALID_EMAIL'
  | 'INVALID_CALLSIGN'
  | 'CALLSIGN_TAKEN'
  | 'EMAIL_EXISTS'
  | 'UNKNOWN';

export class EnrollmentError extends Error {
  readonly code: EnrollmentErrorCode;

  constructor(code: EnrollmentErrorCode, message: string) {
    super(message);
    this.name = 'EnrollmentError';
    this.code = code;
  }
}

export function getBaseEnrolledOffset(): number {
  const raw = import.meta.env.VITE_ENROLLED_OFFSET;
  if (raw === undefined || raw === '') return 267;
  const parsed = Number.parseInt(String(raw), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 267;
}

export function normalizeCallsign(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '_');
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export async function checkCallsignAvailability(
  rawCallsign: string
): Promise<'available' | 'taken' | 'invalid' | 'offline'> {
  const clean = normalizeCallsign(rawCallsign);
  if (!CALLSIGN_REGEX.test(clean)) {
    return 'invalid';
  }

  const db = getFirebaseDb();
  if (!db) {
    return 'offline';
  }

  const snap = await getDoc(doc(db, 'callsigns', clean));
  return snap.exists() ? 'taken' : 'available';
}

export function subscribeToWaitlistStats(
  onChange: (stats: WaitlistStats) => void
): Unsubscribe {
  const offset = getBaseEnrolledOffset();
  const db = getFirebaseDb();

  if (!db) {
    onChange({
      totalCount: 0,
      androidCount: 0,
      iosCount: 0,
      displayTotal: offset,
      isLive: false,
    });
    return () => {};
  }

  const statsRef = doc(db, 'stats', 'waitlist');
  return onSnapshot(
    statsRef,
    (snap) => {
      const data = snap.exists() ? snap.data() : {};
      const totalCount = typeof data.totalCount === 'number' ? data.totalCount : 0;
      const androidCount = typeof data.androidCount === 'number' ? data.androidCount : 0;
      const iosCount = typeof data.iosCount === 'number' ? data.iosCount : 0;

      onChange({
        totalCount,
        androidCount,
        iosCount,
        displayTotal: offset + totalCount,
        isLive: true,
      });
    },
    () => {
      onChange({
        totalCount: 0,
        androidCount: 0,
        iosCount: 0,
        displayTotal: offset,
        isLive: false,
      });
    }
  );
}

export function subscribeToUserEnrollment(
  rawEmail: string,
  onChange: (receipt: EnrollmentReceipt | null) => void
): Unsubscribe {
  const cleanEmail = normalizeEmail(rawEmail);
  const db = getFirebaseDb();
  if (!db || !cleanEmail) {
    return () => {};
  }

  return onSnapshot(
    doc(db, 'waitlist', cleanEmail),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      const data = snap.data();
      const receipt: EnrollmentReceipt = {
        email: typeof data.email === 'string' ? data.email : cleanEmail,
        callsign: typeof data.callsign === 'string' ? data.callsign : 'FIGHTER',
        platform: data.platform === 'IOS' ? 'IOS' : 'ANDROID',
        enrollmentNumber:
          typeof data.enrollmentNumber === 'number'
            ? data.enrollmentNumber
            : getBaseEnrolledOffset() + 1,
        specialty: typeof data.specialty === 'string' ? data.specialty : 'EARLY FOUNDER',
        persisted: true,
      };
      onChange(receipt);
    },
    () => {
      // Ignore permission/network errors on listener
    }
  );
}

/**
 * Atomically reserves a unique callsign, increments `stats/waitlist`,
 * and records the waitlist entry in `waitlist/{emailId}`.
 */
export async function enrollWaitlistUser(input: {
  email: string;
  callsign: string;
  platform: Platform;
}): Promise<EnrollmentReceipt> {
  const cleanEmail = normalizeEmail(input.email);
  const cleanCallsign = normalizeCallsign(input.callsign);
  const { platform } = input;

  if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 254) {
    throw new EnrollmentError('INVALID_EMAIL', 'Enter a valid email address to join the waitlist.');
  }

  if (!CALLSIGN_REGEX.test(cleanCallsign)) {
    throw new EnrollmentError(
      'INVALID_CALLSIGN',
      'Callsign must be 3–20 characters using only letters, numbers, or underscores.'
    );
  }

  const db = getFirebaseDb();
  if (!db) {
    return {
      email: cleanEmail,
      callsign: cleanCallsign,
      platform,
      enrollmentNumber: getBaseEnrolledOffset() + 1,
      specialty: 'EARLY FOUNDER',
      persisted: false,
    };
  }

  const statsRef = doc(db, 'stats', 'waitlist');
  const callsignRef = doc(db, 'callsigns', cleanCallsign);
  const waitlistRef = doc(db, 'waitlist', cleanEmail);

  try {
    return await runTransaction(db, async (tx) => {
      const [statsSnap, callsignSnap] = await Promise.all([
        tx.get(statsRef),
        tx.get(callsignRef),
      ]);

      if (callsignSnap.exists()) {
        throw new EnrollmentError(
          'CALLSIGN_TAKEN',
          `@${cleanCallsign} is already reserved. Choose a different callsign.`
        );
      }

      const prevStats = statsSnap.exists() ? statsSnap.data() : {};
      const prevTotal = typeof prevStats.totalCount === 'number' ? prevStats.totalCount : 0;
      const prevAndroid = typeof prevStats.androidCount === 'number' ? prevStats.androidCount : 0;
      const prevIos = typeof prevStats.iosCount === 'number' ? prevStats.iosCount : 0;

      const nextTotal = prevTotal + 1;
      const now = serverTimestamp();

      tx.set(statsRef, {
        totalCount: nextTotal,
        androidCount: prevAndroid + (platform === 'ANDROID' ? 1 : 0),
        iosCount: prevIos + (platform === 'IOS' ? 1 : 0),
        lastCallsign: cleanCallsign,
        updatedAt: now,
      });

      tx.set(callsignRef, {
        callsign: cleanCallsign,
        platform,
        createdAt: now,
      });

      tx.set(waitlistRef, {
        email: cleanEmail,
        callsign: cleanCallsign,
        platform,
        enrollmentNumber: getBaseEnrolledOffset() + nextTotal,
        specialty: 'EARLY FOUNDER',
        createdAt: now,
      });

      return {
        email: cleanEmail,
        callsign: cleanCallsign,
        platform,
        enrollmentNumber: getBaseEnrolledOffset() + nextTotal,
        specialty: 'EARLY FOUNDER',
        persisted: true,
      };
    });
  } catch (err: unknown) {
    if (err instanceof EnrollmentError) {
      throw err;
    }

    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    if (code === 'permission-denied') {
      throw new EnrollmentError(
        'EMAIL_EXISTS',
        'This email is already on the beta waitlist.'
      );
    }

    throw new EnrollmentError(
      'UNKNOWN',
      'Could not save your waitlist spot. Please try again.'
    );
  }
}
