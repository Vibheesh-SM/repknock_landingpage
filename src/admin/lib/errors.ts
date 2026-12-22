/** True when the server did not accept the session, so the page has to ask for a new sign-in. */
export function isAuthError(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false;
  const { status, message } = e as { status?: unknown; message?: unknown };
  return status === 401 || (typeof message === 'string' && /jwt expired|invalid jwt|not signed in/i.test(message));
}
