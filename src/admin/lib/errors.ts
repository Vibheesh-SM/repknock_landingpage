/**
 * Whether a failed call may have been carried out all the same. It was refused when the database or
 * PostgREST named an error code (with whatever status: most P0 codes come as 500), when the answer is an
 * HTTP 4xx, or when it says so itself. A network failure or a gateway's answer leaves it unknown.
 */
export function replyLost(e: unknown): boolean {
  const { status, code, refused } = (e ?? {}) as { status?: unknown; code?: unknown; refused?: unknown };
  if (refused === true || (typeof code === 'string' && code !== '')) return false;
  return !(typeof status === 'number' && status >= 400 && status < 500);
}

/** True when the server did not accept the session, so the page has to ask for a new sign-in. */
export function isAuthError(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false;
  const { status, message } = e as { status?: unknown; message?: unknown };
  return status === 401 || (typeof message === 'string' && /jwt expired|invalid jwt|not signed in/i.test(message));
}
