/** Remembers that this browser has a waitlist sign-in, so that signing out knows to load Firebase and end it. */
const KEY = 'repknock-admin-waitlist';

export function rememberConnected(connected: boolean): void {
  try {
    if (connected) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is refused: `wasConnected` then says yes.
  }
}

/** True when it cannot tell: an extra download is better than a session left open. */
export function wasConnected(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true;
  }
}
