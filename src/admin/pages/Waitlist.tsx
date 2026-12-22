/** The sign-ups made on the public site: counts for anyone on this page, the list for a Firebase admin. */
import { useEffect, useRef, useState } from 'react';

import { Bars } from '../charts/Bars';
import {
  checkAdmin,
  connectWaitlist,
  disconnect,
  onFirebaseUser,
  waitlistPage,
  waitlistStats,
  type FirebaseUser,
  type WaitlistEntry,
} from '../firebaseAdmin';
import { saveCsv } from '../lib/download';
import { fmtTime, isoToLocal, toCsv } from '../lib/format';
import { PAGE } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { countByDay, daySeries, today } from './days';
import { Older } from './Paged';
import { ActionMessage, Card, DataTable, Facts, GHOST, LoadState, Long, Mono, Muted, PRIMARY, Problem } from './ui';
import { useAction } from './useAction';

type List = { rows: WaitlistEntry[]; last: Awaited<ReturnType<typeof waitlistPage>>['last']; more: boolean };
/** What stands in the way. `setup` means this account can be made an admin by the steps shown with it. */
type Trouble = { text: string; setup?: boolean };

const CSV_COLUMNS = ['email', 'callsign', 'platform', 'number', 'joined_ist'] as const;
const PLATFORMS: Record<string, string> = { ANDROID: 'Android', IOS: 'iOS' };
/** The most days the chart draws. */
const CHART_DAYS = 90;

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');

/** A Firebase failure in words. `denied` says what a permission error means where it happened. */
function explain(e: unknown, denied: Trouble): Trouble {
  switch (codeOf(e)) {
    case 'auth/popup-blocked':
      return { text: 'The browser blocked the Google window. Allow pop-ups for this site, then connect again.' };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { text: 'The Google window was closed before the sign-in finished. Connect again.' };
    case 'auth/network-request-failed':
    case 'unavailable':
      return { text: 'Could not reach Firebase. Check the network connection and try again.' };
    case 'permission-denied':
      return denied;
    case 'admin/session':
      return { text: message(e) };
    default:
      return { text: `Firebase failed: ${message(e)}` };
  }
}

const NOT_ADMIN: Trouble = { text: 'This Google account is not a waitlist admin.', setup: true };
const NO_RULES: Trouble = {
  text: 'Firebase refused the admin check: the waitlist rules are not deployed yet.',
  setup: true,
};
const REFUSED: Trouble = { text: 'Firebase refused to send the list. The admins document or the rules may have changed.' };

export function Waitlist() {
  const stats = useLoad(waitlistStats, []);
  // undefined until Firebase has said who is signed in; Connect waits for that.
  const [user, setUser] = useState<FirebaseUser | undefined>(undefined);
  const [list, setList] = useState<List | null>(null);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [unlogged, setUnlogged] = useState<string | null>(null);
  const session = useAction();
  const csv = useAction();
  const here = useRef(true);
  /** Counts Firebase account changes: a page asked for under an earlier one is not shown. */
  const account = useRef(0);
  const uid = useRef<string | undefined>(undefined);

  useEffect(() => {
    here.current = true;
    const stop = onFirebaseUser((next) => {
      // Signing in from here also changes the account; only a list already asked for has to go.
      if (uid.current !== next?.uid) {
        account.current += 1;
        setList(null);
        setTrouble(null); // it was about the old account
      }
      uid.current = next?.uid;
      setUser(next);
    });
    return () => {
      here.current = false;
      stop();
    };
  }, []);

  /** Reads one page after `before`, shows it, and logs that it was seen. */
  const loadPage = async (before: List | null) => {
    if (!here.current) return;
    const asked = account.current;
    setTrouble(null);
    let page: Awaited<ReturnType<typeof waitlistPage>>;
    try {
      page = await waitlistPage(before?.last);
    } catch (e) {
      if (asked === account.current) setTrouble(explain(e, REFUSED));
      return;
    }
    if (asked === account.current) {
      setList({ rows: [...(before?.rows ?? []), ...page.rows], last: page.last, more: page.rows.length >= PAGE });
      // A new list starts clean; an older page added to it leaves an earlier failure on show.
      if (!before) setUnlogged(null);
    }
    try {
      await rpc('admin_log_export', { p_kind: 'view_waitlist', p_rows: page.rows.length });
    } catch (e) {
      // True also of a page that arrived too late to be shown.
      setUnlogged(`Viewing the waitlist could not be logged: ${message(e)}`);
    }
  };

  // `ask` runs before the first await, so a popup it opens still belongs to the click.
  const connect = (ask: typeof connectWaitlist) =>
    void session.run(async () => {
      const answer = ask();
      setTrouble(null);
      try {
        if ((await answer) === 'ok') await loadPage(null);
        else setTrouble(NOT_ADMIN);
      } catch (e) {
        setTrouble(explain(e, NO_RULES));
      }
    });
  const older = () => void session.run(() => loadPage(list));
  const leave = () =>
    void session.run(async () => {
      setTrouble(null);
      setUnlogged(null);
      await disconnect();
    });

  return (
    <div className="space-y-4">
      <Card title="Sign-ups">
        <LoadState data={stats.data} error={stats.error} />
        {stats.data && (
          <Facts
            items={[
              ['Real sign-ups', <Mono key="total">{stats.data.total}</Mono>],
              ['Real Android', <Mono key="android">{stats.data.android}</Mono>],
              ['Real iOS', <Mono key="ios">{stats.data.ios}</Mono>],
              [`Shown on the landing page (real + ${stats.data.shown - stats.data.total})`, <Mono key="shown">{stats.data.shown}</Mono>],
            ]}
          />
        )}
        <button type="button" className={GHOST} onClick={stats.reload}>
          Refresh count
        </button>
      </Card>

      <Card title="Waitlist">
        {user && (
          <div className="flex flex-wrap items-center gap-2">
            <Muted>
              Signed in to Firebase as <span className="wrap-anywhere">{user.email ?? user.uid}</span>. This sign-in is the admin page's own,
              apart from the public site's.
            </Muted>
            <button type="button" className={GHOST} disabled={session.busy} onClick={leave}>
              Disconnect
            </button>
          </div>
        )}
        <ActionMessage msg={session.msg} />
        {trouble && <Problem>{trouble.text}</Problem>}
        {trouble?.setup && user && <Setup uid={user.uid} />}
        {unlogged && <Problem>{unlogged}</Problem>}
        {!list && (
          <div className="flex flex-wrap gap-2">
            {/* Signed in already: ask with that account. Disconnect is the way to another one. */}
            <button
              type="button"
              className={PRIMARY}
              disabled={user === undefined || session.busy}
              onClick={() => connect(user ? checkAdmin : connectWaitlist)}
            >
              {session.busy ? 'Waiting for Firebase…' : !user ? 'Connect waitlist (Google)' : trouble?.setup ? 'Check again' : 'Load list'}
            </button>
          </div>
        )}
        {list && (
          <>
            <button
              type="button"
              className={PRIMARY}
              disabled={csv.busy || list.rows.length === 0}
              onClick={() => void csv.run(() => download(list.rows))}
            >
              Download CSV
            </button>
            <ActionMessage msg={csv.msg} />
            <Muted>
              Numbers are the ones people were told, the added offset included. Entries with no join time are not listed, so the real count
              above can be higher than this list.
            </Muted>
            {list.more && (
              <Muted>
                Only the {list.rows.length} newest sign-ups are loaded; the CSV and the chart hold these. The oldest day charted may be
                incomplete.
              </Muted>
            )}
            <PerDay rows={list.rows} more={list.more} />
            <DataTable
              rows={list.rows}
              columns={[
                ['Email', (r) => <Long>{r.email}</Long>],
                ['Callsign', (r) => <Long>{r.callsign || '—'}</Long>],
                ['Platform', (r) => PLATFORMS[r.platform] ?? (r.platform || '—')],
                ['Number', (r) => <Mono>{r.enrollmentNumber ?? '—'}</Mono>],
                ['Joined', (r) => <Mono>{fmtTime(r.createdAt)}</Mono>],
              ]}
              empty="No sign-ups."
            />
            <Older list={{ partial: list.more, busy: session.busy, msg: null, next: older }} />
          </>
        )}
      </Card>
    </div>
  );
}

async function download(rows: WaitlistEntry[]) {
  const cells = rows.map((r) => ({
    email: r.email,
    callsign: r.callsign,
    platform: r.platform,
    number: r.enrollmentNumber,
    joined_ist: r.createdAt ? isoToLocal(r.createdAt).replace('T', ' ') : '',
  }));
  saveCsv(`repknock-waitlist-${today()}.csv`, toCsv(cells, CSV_COLUMNS));
  try {
    await rpc('admin_log_export', { p_kind: 'waitlist', p_rows: rows.length });
  } catch (e) {
    throw new Error(`The CSV was downloaded, but the download could not be logged: ${message(e)}`);
  }
}

/** The steps of the design's §6, for someone with access to the Firebase project. */
function Setup({ uid }: { uid: string }) {
  return (
    <div className="space-y-2 rounded-lg border border-(--border-medium) p-3 text-sm">
      <p>To turn the list on, someone with access to the Firebase project repknock-enrollment does both of these:</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>
          In Firestore, create the document <Mono>admins/{uid}</Mono> (its contents do not matter).
        </li>
        <li>
          From the website's repository, run <Mono>firebase deploy --only firestore:rules</Mono>
        </li>
      </ol>
      <p>
        This account's Firebase uid: <code className="font-mono-code break-all select-all">{uid}</code>
      </p>
    </div>
  );
}

/** Sign-ups per India day by platform, from the loaded rows only. */
function PerDay({ rows, more }: { rows: WaitlistEntry[]; more: boolean }) {
  const dated = rows.filter((r): r is WaitlistEntry & { createdAt: string } => r.createdAt !== null);
  const counts = countByDay(
    dated,
    (r) => r.createdAt,
    (r) => PLATFORMS[r.platform] ?? 'unknown',
  );
  const keys = ['Android', 'iOS', ...(counts.some((d) => d.values.unknown) ? ['unknown'] : [])];
  const oldest = counts.map((d) => d.day).sort()[0];
  const span = oldest ? Math.round((Date.parse(today()) - Date.parse(oldest)) / 86_400_000) + 1 : 0;
  // A day before the oldest loaded row is not zero when there are more rows to load, so it is not drawn.
  const days = Math.min(CHART_DAYS, more ? span : Math.max(span, 30));
  return (
    <div>
      <Bars title={`Sign-ups per day, from the ${rows.length} rows loaded, last ${days} days`} keys={keys} data={daySeries(counts, keys, days, today())} />
    </div>
  );
}
