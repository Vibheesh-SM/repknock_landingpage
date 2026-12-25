import type { Session } from '@supabase/supabase-js';
import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';

import { wasConnected } from './lib/waitlistFlag';
import { BugReports } from './pages/BugReports';
import { Config } from './pages/Config';
import { Duels } from './pages/Duels';
import { Economy } from './pages/Economy';
import { Ghosts } from './pages/Ghosts';
import { Gifts } from './pages/Gifts';
import { GymsEvents } from './pages/GymsEvents';
import { Logs } from './pages/Logs';
import { Overview } from './pages/Overview';
import { Players } from './pages/Players';
import { Purchases } from './pages/Purchases';
import { Reports } from './pages/Reports';
import { Seasons } from './pages/Seasons';
import { Social } from './pages/Social';
import { Boundary, GHOST, Muted, PRIMARY, Problem } from './pages/ui';
import { onAuthError, rpc, supabase } from './supabase';

export type Tab =
  | 'Overview'
  | 'Players'
  | 'Duels'
  | 'Social'
  | 'Economy'
  | 'Purchases'
  | 'Gifts & VIP'
  | 'Seasons'
  | 'Ghosts'
  | 'Reports'
  | 'Bug reports'
  | 'Gyms & events'
  | 'Waitlist'
  | 'Logs'
  | 'Config';

// The waitlist is in Firebase, which only its tab (and sign-out after connecting) loads.
const Waitlist = lazy(() =>
  import('./pages/Waitlist').then(
    (m) => ({ default: m.Waitlist }),
    () => ({ default: () => <Problem>The waitlist tab did not load. Reload the page.</Problem> }),
  ),
);

/** One component per tab, in the order the tabs are shown. */
const PAGES: Record<Tab, ComponentType> = {
  Overview,
  Players,
  Duels,
  Social,
  Economy,
  Purchases,
  'Gifts & VIP': Gifts,
  Seasons,
  Ghosts,
  Reports,
  'Bug reports': BugReports,
  'Gyms & events': GymsEvents,
  Waitlist,
  Logs,
  Config,
};
const TABS = Object.keys(PAGES) as Tab[];

type Who = { super: boolean; email: string | null };
type Access = { userId: string; who: Who | null; error: string | null };

/** Removes what a sign-in return left in the address, so a reload does not repeat it. */
function dropSignInReturnFromAddress() {
  const names = ['error', 'error_code', 'error_description'];
  const url = new URL(location.href);
  url.searchParams.delete('code'); // the exchange is over by now, whether or not it worked
  const hash = new URLSearchParams(url.hash.slice(1));
  names.forEach((name) => url.searchParams.delete(name));
  // An ordinary anchor is not a list of parameters: rewrite the hash only if it holds one of these.
  if (names.some((name) => hash.has(name))) {
    names.forEach((name) => hash.delete(name));
    url.hash = hash.toString();
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

// Set while the SIGNED_OUT on its way is one we asked for, and have dealt with already.
let ourSignOut = false;

function signOut() {
  ourSignOut = true;
  // Local scope: signing out here must not sign the same account out of the phone app.
  void supabase.auth.signOut({ scope: 'local' });
  endWaitlist(); // here too: it must not depend on Supabase managing to sign out
}

// A waitlist sign-in made in this browser ends with the admin's; without one, Firebase is not even
// downloaded. Best effort: it must not hold up or fail a sign-out.
function endWaitlist() {
  if (wasConnected()) void import('./firebaseAdmin').then((m) => m.disconnect()).catch(() => {});
}

function Center({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="neo-blue-card w-full max-w-md space-y-4 p-6 break-words">{children}</div>
    </main>
  );
}

/**
 * RepKnock admin. Sign in with Google; the server says who you are (`admin_whoami`). Only the super
 * admin sees the tabs. Every read is checked again on the server, so this page only decides layout.
 */
export function AdminApp() {
  // undefined until the stored session has been read.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [access, setAccess] = useState<Access | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<Tab>('Overview');
  const userId = session?.user.id;

  useEffect(() => {
    let live = true;
    // The session itself arrives here, starting with INITIAL_SESSION.
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // Also when Supabase ends the session itself, or another tab signs out.
      if (event === 'SIGNED_OUT' && !ourSignOut) endWaitlist();
      if (event === 'SIGNED_OUT' || s) ourSignOut = false;
      setSession(s);
      if (s) setNotice(null); // what went wrong before no longer matters
    });
    // Read before the client can tidy the address.
    const returned = new URLSearchParams(location.search).has('code');
    // That event carries no reason, so ask why a sign-in return or a stored session did not work.
    void (async () => {
      const started = await supabase.auth.initialize();
      const stored = await supabase.auth.getSession();
      if (!live) return;
      const failure = started.error ?? stored.error;
      if (!stored.data.session) {
        if (failure) setNotice(`Sign-in failed: ${failure.message}`);
        else if (returned) setNotice('Sign-in did not finish. Try again.');
        // Signed out, for sure: a Firebase sign-out that failed before is tried again. Not on a sign-in
        // return, nor when a stored session could not be read just now.
        if (!returned && !failure) endWaitlist();
      }
      dropSignInReturnFromAddress();
    })();
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // Declared before the access check, so that call is covered too.
  useEffect(
    () =>
      onAuthError(() => {
        setNotice('Your session ended. Sign in again.');
        setAccess(null);
        setSession(null);
        signOut();
      }),
    [],
  );

  // Keyed on the account, not the session object: a token refresh must not reload the page.
  useEffect(() => {
    if (!userId) return;
    let live = true;
    rpc<Who>('admin_whoami')
      .then((who) => {
        if (live) setAccess({ userId, who, error: null });
      })
      .catch((e: Error) => {
        if (live) setAccess({ userId, who: null, error: e.message });
      });
    return () => {
      live = false;
    };
  }, [userId, attempt]);

  if (session === undefined) return <Center>Loading…</Center>;
  if (!session) {
    const signIn = () => {
      setNotice(null);
      void supabase.auth
        .signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/admin/', queryParams: { prompt: 'select_account' } } })
        .then(({ error }) => error && setNotice(`Sign-in failed: ${error.message}`));
    };
    return (
      <Center>
        <h1 className="text-2xl">RepKnock Admin</h1>
        <p className="text-(--ink-secondary)">For the RepKnock team.</p>
        {notice ? <p role="alert">{notice}</p> : null}
        <button type="button" className={PRIMARY} onClick={signIn}>
          Sign in with Google
        </button>
      </Center>
    );
  }

  const current = access?.userId === userId ? access : null;
  if (!current) return <Center>Checking your access…</Center>;
  if (current.error !== null) {
    const retry = () => {
      setAccess(null);
      setAttempt((n) => n + 1);
    };
    return (
      <Center>
        <p role="alert" className="text-(--accent-crimson)">
          {current.error}
        </p>
        <div className="flex gap-2">
          <button type="button" className={PRIMARY} onClick={retry}>
            Try again
          </button>
          <button type="button" className={GHOST} onClick={signOut}>
            Sign out
          </button>
        </div>
      </Center>
    );
  }
  if (current.who?.super !== true) {
    return (
      <Center>
        <p>This account has no admin access.</p>
        <p className="font-mono-code text-(--ink-secondary)">{session.user.email}</p>
        <button type="button" className={GHOST} onClick={signOut}>
          Sign out
        </button>
      </Center>
    );
  }

  const Page = PAGES[tab];
  return (
    <>
      <header className="border-b border-(--border-medium) bg-(--bg-surface) px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg">RepKnock Admin</h1>
          <div className="flex min-w-0 items-center gap-3 text-sm">
            <span className="truncate text-(--ink-muted)">{session.user.email}</span>
            <button type="button" className={GHOST} onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
        {/* One scrolling row on a phone, wrapped rows on a laptop. */}
        <nav aria-label="Sections" className="mt-3 flex gap-1 overflow-x-auto p-1 md:flex-wrap">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              aria-current={t === tab ? 'page' : undefined}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm whitespace-nowrap ${
                t === tab ? 'bg-(--bg-elevated) font-bold text-(--accent-orange)' : 'text-(--ink-secondary) hover:text-(--ink-primary)'
              }`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl min-w-0 p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl">{tab}</h2>
          <p className="text-xs text-(--ink-muted)">Times are in India time.</p>
        </div>
        <Boundary key={tab}>
          <Suspense fallback={<Muted>Loading…</Muted>}>
            <Page />
          </Suspense>
        </Boundary>
      </main>
    </>
  );
}
