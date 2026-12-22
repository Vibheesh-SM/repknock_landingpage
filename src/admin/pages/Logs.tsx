/** What happened: the admin's own actions, one player's events, and what failed on the server. */
import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { pivotDays } from '../charts/scale';
import { fmtTime, istDay } from '../lib/format';
import { cursor, offset } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { dayEnd, daySeries, dayStart, today } from './days';
import { BotsSwitch, Choice, PagedList } from './Paged';
import { PlayerTimeline } from './PlayerPage';
import { Card, DataTable, Field, GHOST, INPUT, Json, LINK, LoadState, Long, Mono, Muted, PRIMARY } from './ui';

const VIEWS = ['Admin activity', 'Player timeline', 'Server errors'] as const;

export function Logs() {
  const [view, setView] = useState<(typeof VIEWS)[number]>('Admin activity');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button key={v} type="button" aria-pressed={v === view} className={v === view ? PRIMARY : GHOST} onClick={() => setView(v)}>
            {v}
          </button>
        ))}
      </div>
      {view === 'Admin activity' ? <Activity /> : view === 'Player timeline' ? <Timelines /> : <ServerErrors />}
    </div>
  );
}

/**
 * A day chart of `{day, n}` rows with one series per name. The `known` names come first and are always
 * there, so each keeps its look; a name not among them is added after.
 */
function PerDay<T extends { day: string; n: number }>({
  title,
  rows,
  keyOf,
  known,
  tone,
}: {
  title: string;
  rows: T[];
  keyOf: (row: T) => string;
  known: string[];
  tone?: 'error';
}) {
  const pivot = pivotDays(rows, keyOf);
  const keys = [...known, ...pivot.keys.filter((k) => !known.includes(k)).sort()];
  return (
    <div>
      <Bars title={title} keys={keys} data={daySeries(pivot.rows, keys, 30, today())} tone={tone} />
    </div>
  );
}

/** Every action the server writes to its audit log, the ones that matter most first. */
const ACTIONS = [
  'view_player',
  'view_duel',
  'grant',
  'ban',
  'resolve_report',
  'unban',
  'resolve_bug_report',
  'export',
  'view_waitlist',
  'gym_create',
  'gym_edit',
  'gym_owners',
  'gym_location',
  'tournament_create',
  'tournament_edit',
  'tournament_cancel',
];

type Action = { at: string; id: string; actor: string | null; actor_email: string | null; action: string; target: string | null; detail: object | null };

function Activity() {
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [n, setN] = useState(0);
  const series = useLoad(() => rpc<{ day: string; action: string; n: number }[]>('admin_audit_series', { p_days: 30 }), []);
  // p_action is always sent, null for all: without it the server's older function answers instead.
  const filters = { p_action: action || null, p_from: dayStart(from), p_to: dayEnd(to) };
  const actions = [...new Set([...ACTIONS, ...(series.data ?? []).map((r) => r.action)])];

  return (
    <>
      <LoadState data={series.data} error={series.error} />
      {series.data && <PerDay title="Admin actions per day by type, all actions, last 30 days" rows={series.data} keyOf={(r) => r.action} known={ACTIONS} />}
      <div className="flex flex-wrap items-end gap-2">
        <Choice label="Action" value={action} options={[['', 'all'], ...actions.map((a) => [a, a] as [string, string])]} onChange={setAction} />
        <Field label="From day">
          <input className={INPUT} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To day">
          <input className={INPUT} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <button
          type="button"
          className={GHOST}
          onClick={() => {
            setN(n + 1);
            series.reload();
          }}
        >
          Refresh
        </button>
      </div>
      <Card title="Actions">
        <PagedList key={JSON.stringify([filters, n])} load={(last: Action | null) => rpc<Action[]>('admin_audit_log', { ...filters, ...cursor(last) })}>
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['Who', (a) => <Long>{a.actor_email ?? a.actor ?? '—'}</Long>],
                ['Action', (a) => <Mono>{a.action}</Mono>],
                ['Target', (a) => <Long>{a.target ?? '—'}</Long>],
                ['Detail', (a) => <Detail value={a.detail} />],
                ['When', (a) => <Mono>{fmtTime(a.at)}</Mono>],
              ]}
              empty="No actions match."
            />
          )}
        </PagedList>
      </Card>
    </>
  );
}

/** A row's stored detail; nothing for an empty one. */
function Detail({ value }: { value: object | null }) {
  if (!value || Object.keys(value).length === 0) return '—';
  return (
    <div className="max-w-md min-w-52">
      <Json value={value} />
    </div>
  );
}

type Found = { id: string; short_code: string; name: string; email: string | null };

/** Search for a player, then their timeline. It does not open the player page, so no view is audited. */
function Timelines() {
  const [q, setQ] = useState('');
  const [bots, setBots] = useState(false);
  const [search, setSearch] = useState<{ q: string; n: number } | null>(null);
  const [player, setPlayer] = useState<Found | null>(null);

  return (
    <>
      {player && (
        <>
          <button type="button" className={GHOST} onClick={() => setPlayer(null)}>
            Back to the search
          </button>
          <h3 className="text-xl wrap-anywhere">{player.name || player.short_code}</h3>
          <PlayerTimeline player={player.id} />
        </>
      )}
      <div className="space-y-4" hidden={player !== null}>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch({ q, n: (search?.n ?? 0) + 1 });
          }}
        >
          <Field label="Search by name, player code (RA-…) or email" className="grow basis-60">
            <input className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <button type="submit" className={PRIMARY}>
            Search
          </button>
          <BotsSwitch on={bots} onChange={setBots} />
        </form>
        {search && (
          <Card title="Players found">
            <PagedList
              key={JSON.stringify([search, bots])}
              load={(_: Found | null, loaded) => rpc<Found[]>('admin_players', { p_query: search.q, p_with_bots: bots, ...offset(loaded) })}
              keyOf={(p) => p.id}
              more="More"
            >
              {(rows) => (
                <DataTable
                  rows={rows}
                  columns={[
                    [
                      'Player',
                      (p) => (
                        <button type="button" className={LINK} onClick={() => setPlayer(p)}>
                          {p.name || p.short_code}
                        </button>
                      ),
                    ],
                    ['Code', (p) => <Mono>{p.short_code}</Mono>],
                    ['Email', (p) => p.email ?? '—'],
                  ]}
                  empty="No one matches."
                />
              )}
            </PagedList>
          </Card>
        )}
      </div>
    </>
  );
}

/** Where the server's errors come from: the two edge functions and the minute job's copy of their replies. */
const SOURCES = ['finish-duel', 'verify-purchase', 'minute job → function'];
const CRON_CAP = 50;

type ServerError = { at: string; id: string; source: string; code: number | null; message: string; detail: object | null };
type CronRun = { runId: number; jobName: string | null; status: string; message: string | null; startedAt: string | null };

const bad = (text: string | null) => (
  <Long>
    <span className="text-(--accent-crimson)">{text ?? '—'}</span>
  </Long>
);

function ServerErrors() {
  const [source, setSource] = useState('');
  const [n, setN] = useState(0);
  // Errors are kept 90 days, so every source seen in that time can be picked; the chart shows the last 30.
  const series = useLoad(() => rpc<{ day: string; source: string; n: number }[]>('admin_error_series', { p_days: 90 }), []);
  const cron = useLoad(() => rpc<CronRun[]>('admin_cron_failures', { p_limit: CRON_CAP }), []);
  const sources = [...new Set([...SOURCES, ...(series.data ?? []).map((r) => r.source)])];
  const since = istDay(Date.parse(today()) - 29 * 86_400_000)!;

  return (
    <>
      <LoadState data={series.data} error={series.error} />
      {series.data && (
        <PerDay title="Server errors per day by source, last 30 days" rows={series.data.filter((r) => r.day >= since)} keyOf={(r) => r.source} known={SOURCES} tone="error" />
      )}
      <div className="flex flex-wrap items-end gap-2">
        <Choice label="Source" value={source} options={[['', 'all'], ...sources.map((s) => [s, s] as [string, string])]} onChange={setSource} />
        <button
          type="button"
          className={GHOST}
          onClick={() => {
            setN(n + 1);
            series.reload();
            cron.reload();
          }}
        >
          Refresh
        </button>
      </div>
      <Card title="Errors">
        <Muted>A failure can appear twice: once from the function and once from the minute job's copy.</Muted>
        <PagedList
          key={JSON.stringify([source, n])}
          load={(last: ServerError | null) => rpc<ServerError[]>('admin_server_errors', { p_source: source || null, ...cursor(last) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['When', (e) => <Mono>{fmtTime(e.at)}</Mono>],
                ['Source', (e) => e.source],
                ['Code', (e) => <Mono>{e.code ?? '—'}</Mono>],
                ['Message', (e) => bad(e.message)],
                ['Detail', (e) => <Detail value={e.detail} />],
              ]}
              empty="No errors are stored."
            />
          )}
        </PagedList>
      </Card>
      <Card title="Failed cron runs">
        <LoadState data={cron.data} error={cron.error} />
        {cron.data && (
          <DataTable
            rows={cron.data}
            columns={[
              ['Started', (r) => <Mono>{fmtTime(r.startedAt)}</Mono>],
              ['Job', (r) => r.jobName ?? '—'],
              ['Run', (r) => <Mono>{r.runId}</Mono>],
              ['Status', (r) => r.status],
              ['Message', (r) => bad(r.message)],
            ]}
            empty="No failed cron runs."
            cap={CRON_CAP}
          />
        )}
      </Card>
    </>
  );
}
