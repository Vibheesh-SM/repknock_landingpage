/** One duel: both players, what the server stored, and every rep it received. */
import { useRef, useState, type ReactNode } from 'react';

import { RepTimeline } from '../charts/RepTimeline';
import { markReps, type DuelRep } from '../lib/duel';
import { asText, fmtTime } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { Boundary, Card, DataTable, Facts, GHOST, Json, LINK, LoadState, Long, Mono, Muted, Pill, Problem } from './ui';

type Player = { id: string; shortCode: string | null; name: string | null; isBot: boolean | null };
type Result = {
  outcome?: Record<string, string>;
  counted?: Record<string, number>;
  dropped?: Record<string, number>;
  reason?: string;
  ranked?: boolean;
  cancelled?: string;
  notReady?: string[];
};
/** The duel is the table's own row, so its keys are the column names. */
type Duel = {
  duel: {
    id: string;
    kind: string;
    status: string;
    a?: string;
    b?: string;
    a_ready?: boolean;
    b_ready?: boolean;
    a_state?: string | null;
    b_state?: string | null;
    a_seen_at?: string | null;
    b_seen_at?: string | null;
    a_left?: boolean;
    b_left?: boolean;
    created_at?: string;
    starts_at?: string | null;
    ends_at?: string | null;
    ghost_run?: string | null;
    result?: Result | null;
  };
  a?: Player | null;
  b?: Player | null;
  reps?: DuelRep[];
};

/** A duel id that opens the duel. */
export function DuelLink({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <button type="button" className={LINK} aria-label={`Open duel ${id}`} title={id} onClick={() => onOpen(id)}>
      <Mono>{id.slice(0, 8)}</Mono>
    </button>
  );
}

/**
 * Shows a duel in place of its children, which stay mounted and hidden: going back loses no loaded page
 * or typed field, and does not ask the server again (opening a player is audited).
 */
export function DuelHost({ children }: { children: (open: (id: string) => void, hidden: boolean) => ReactNode }) {
  const [duel, setDuel] = useState<string | null>(null);
  return (
    <>
      {duel && <DuelPage id={duel} onClose={() => setDuel(null)} />}
      <div className="space-y-4" hidden={duel !== null}>
        {children(setDuel, duel !== null)}
      </div>
    </>
  );
}

export function DuelPage(props: { id: string; onClose?: () => void }) {
  return (
    <Boundary key={props.id} onBack={props.onClose}>
      <DuelView {...props} />
    </Boundary>
  );
}

function DuelView({ id, onClose }: { id: string; onClose?: () => void }) {
  // Opening a duel is audited, so one opening asks once, also when React runs the effect twice.
  const request = useRef<Promise<Duel> | null>(null);
  const { data, error, reload } = useLoad(() => (request.current ??= rpc<Duel>('admin_duel', { p_id: id })), [id]);
  const retry = () => {
    request.current = null;
    reload();
  };

  return (
    <div className="space-y-4">
      {onClose && (
        <button type="button" className={GHOST} onClick={onClose} autoFocus>
          Back
        </button>
      )}
      <LoadState data={data} error={error} />
      {error && (
        <button type="button" className={GHOST} onClick={retry}>
          Try again
        </button>
      )}
      {data && (data.duel ? <Detail data={data} /> : <Problem>The server sent no duel.</Problem>)}
    </div>
  );
}

const when = (t: string | null | undefined) => <Mono>{fmtTime(t)}</Mono>;

function Detail({ data }: { data: Duel }) {
  const d = data.duel;
  const result = d.result ?? null;
  const ghost = d.kind === 'ghost';
  const sides = (
    [
      [data.a, d.a, d.a_ready, d.a_state, d.a_seen_at, d.a_left],
      [data.b, d.b, d.b_ready, d.b_state, d.b_seen_at, d.b_left],
    ] as const
  ).map(([player, column, ready, state, seenAt, left], i) => {
    const id = player?.id ?? column ?? '';
    const recording = ghost && i === 1;
    const name = player?.name || player?.shortCode || id.slice(0, 8) || 'unknown';
    return { id, player, ready, state, seenAt, left, recording, name: recording ? `${name} (recording)` : name };
  });
  // The result is stored JSON: its values are read as unknown.
  const nameOf = (id: unknown) => sides.find((s) => s.id === id)?.name ?? asText(id).slice(0, 8);
  // Only a judged duel says which reps count.
  const judged = !!result?.dropped;
  const { reps, unsure } = markReps(data.reps ?? [], d.starts_at, d.ends_at, result, sides.find((s) => s.recording)?.id);
  const start = Date.parse(d.starts_at ?? '');
  const seconds = (ms: number) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)} s` : '—');

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xl">
          {d.kind} duel, {d.status}
        </h3>
        {result?.ranked ? <Pill>ranked</Pill> : null}
      </div>
      <Facts
        items={[
          ['Duel id', <span key="id" className="font-mono-code text-xs">{d.id}</span>],
          ['Made', when(d.created_at)],
          ['Starts', when(d.starts_at)],
          ['Ends', when(d.ends_at)],
          ...(d.ghost_run ? [['Recorded run', <Mono key="run">{d.ghost_run}</Mono>] as [string, ReactNode]] : []),
        ]}
      />

      <Card title="Players">
        <DataTable
          rows={sides}
          columns={[
            [
              'Player',
              (s) => (
                <Long>
                  <b>{s.name}</b> {s.player?.isBot ? <Pill>bot</Pill> : null}
                </Long>
              ),
            ],
            ['Code', (s) => <Mono>{s.player?.shortCode ?? '—'}</Mono>],
            ['Ready', (s) => (s.ready === undefined ? '—' : s.ready ? 'yes' : 'no')],
            ['Last state', (s) => s.state ?? '—'],
            ['Last seen', (s) => when(s.seenAt)],
            ['Left', (s) => (s.left === undefined ? '—' : s.left ? 'yes' : 'no')],
            ['Counted', (s) => asText(result?.counted?.[s.id])],
            ['Dropped', (s) => asText(result?.dropped?.[s.id])],
            ['Outcome', (s) => asText(result?.outcome?.[s.id])],
          ]}
          empty="No players."
        />
      </Card>

      <Card title="Stored result">
        {result?.cancelled && (
          <p className="text-sm">
            Cancelled: {asText(result.cancelled)}.
            {Array.isArray(result.notReady) && result.notReady.length ? ` Not ready: ${result.notReady.map(nameOf).join(', ')}` : ''}
          </p>
        )}
        {result ? <Json value={result} /> : <Muted>No result.</Muted>}
      </Card>

      {ghost && <Muted>The recorded side of a ghost duel: its reps are not stored with this duel, only its count.</Muted>}
      {unsure.map((player) => (
        <Problem key={player}>
          This page's marks for {nameOf(player)} do not match the stored judgement ({asText(result?.counted?.[player])} counted,{' '}
          {asText(result?.dropped?.[player] ?? 0)} dropped), so they may be wrong. A rep can also reach the server after the duel was judged.
        </Problem>
      ))}
      <Muted>
        {judged
          ? 'The server stores only how many reps were dropped; this page works out which by the same rule.'
          : 'Not judged: every received rep is shown.'}
      </Muted>
      <RepTimeline
        judged={judged}
        startsAt={d.starts_at ?? null}
        endsAt={d.ends_at ?? null}
        reps={reps}
        players={sides.map((s) => {
          if (!s.id) return null;
          const stored = result?.counted?.[s.id];
          const note = s.recording ? `${stored === undefined ? '' : `${asText(stored)} counted; `}reps not stored with this duel` : undefined;
          return { id: s.id, name: s.name, note };
        })}
      />

      <Card title="Reps">
        <DataTable
          rows={reps}
          columns={[
            ['Player', (r) => <Long>{nameOf(r.player)}</Long>],
            ['Seq', (r) => <Mono>{r.seq}</Mono>],
            ['Time in the duel', (r) => <Mono>{seconds(r.tMs)}</Mono>],
            ['Depth', (r) => <Mono>{r.depthDeg === null ? '—' : `${Math.round(r.depthDeg)}°`}</Mono>],
            ['Received after the start', (r) => <Mono>{seconds(Date.parse(r.receivedAt ?? '') - start)}</Mono>],
            ['Counted', (r) => (!judged ? '—' : r.kept ? 'yes' : 'dropped')],
          ]}
          empty="No reps were received."
        />
      </Card>
    </>
  );
}
