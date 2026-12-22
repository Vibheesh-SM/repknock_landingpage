import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';

import { isAuthError } from './lib/errors';

export { isAuthError };

// Both values are public by design (the app ships them): every table is closed to them and every
// admin_* function checks that the signed-in account is in `admins`.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://tmwfkpnvdrkptbzsznhi.supabase.co';
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRtd2ZrcG52ZHJrcHRienN6bmhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDkxNzcsImV4cCI6MjExMjMyNTE3N30.Kl_TbJ91Oue6d02HazO2RDs16vRqkEBBGvg1DNLkMKM';

export const supabase: SupabaseClient = createClient(url, key, {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, storageKey: 'repknock-admin-auth' },
});

let authErrorHandler: (() => void) | null = null;

/** Registers what to do when a call finds the session no longer accepted. Returns the unregister. */
export function onAuthError(handler: () => void): () => void {
  authErrorHandler = handler;
  return () => {
    if (authErrorHandler === handler) authErrorHandler = null;
  };
}

/** Calls a server function; throws its message on refusal, and when `signal` aborts the request. */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}, signal?: AbortSignal): Promise<T> {
  const request = supabase.rpc(fn, args);
  const { data, error, status } = await (signal ? request.abortSignal(signal) : request);
  if (error) {
    const failure = Object.assign(new Error(error.message), { status, code: error.code });
    if (isAuthError(failure)) {
      // If the token could not be refreshed just now, the call went out with the public key alone
      // and was refused. The stored session may still recover, so keep it and let the caller retry.
      const { error: renewal } = await supabase.auth.getSession();
      // No status, so that it is not taken for an ended session; still a refusal.
      if (isAuthRetryableFetchError(renewal)) {
        throw Object.assign(new Error('Could not renew your session. Check the connection and try again.'), { refused: true });
      }
      authErrorHandler?.();
    }
    throw failure;
  }
  return data as T;
}
