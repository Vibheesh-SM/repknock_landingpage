/** Every duel, newest first, and above them who is waiting for one right now. */
import { useEffect, useRef, useState } from 'react';

import { fmtTime, localToIso } from '../lib/format';
import { cursor } from '../lib/paging';
import { rpc } from '../supabase';
import { DuelHost, DuelLink } from './DuelPage';
import { BotsSwitch, Choice, PagedList, PlayerFilter } from './Paged';
import { Card, DataTable, Field, GHOST, INPUT, LoadState, Long, Mono, Muted, Pill, Problem } from './ui';

type Row = {
  id: string;
  at: string;
  kind: string;
  status: string;
  a: string;
  a_name: string | null;
  b: string;
  b_name: string | null;
  a_count: number | null;
  b_count: number | null;
  outcome: Record<string, string> | null;
  ranked: boolean;
};

const KINDS = ['quick', 'ghost', 'friend', 'practice', 'bracket'];
const STATUSES = ['waiting', 'live', 'done', 'cancelled'];
const choices = (values: string[]): [string, string][] => [['', 'all'], ...values.map((v) => [v, v] as [string, string])];

/** The first instant of an India day, and of the day after it. */
const dayStart = (day: string) => (day ? localToIso(`${day}T00:00`) : null);
const dayEnd = (day: string) => {
  const start = dayStart(day);
  return start && new Date(Date.parse(start) + 86_400_000).toISOString();
};

function winner(d: Row): string {
  if (!d.outcome) return '—';
  if (d.outcome[d.a] === 'win') return `${d.a_name || 'first player'} won`;
  if (d.outcome[d.b] === 'win') return `${d.b_name || 'second player'} won`;
  return 'draw';
}

export function Duels() {
  return <DuelHost>{(open, hidden) => <DuelList open={open} hidden={hidden} />}</DuelHost>;
}

function DuelList({ open, hidden }: { open: (id: string) => void; hidden: boolean }) {
  const [bots, setBots] = useState(false);
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [player, setPlayer] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const filters = {
    p_kind: kind || null,
    p_status: status || null,
    p_player: player,
    p_from: dayStart(from),
    p_to: dayEnd(to),
    p_with_bots: bots,
  };

  return (
    <>
      <LiveLobby bots={bots} paused={hidden} open={open} />
      <div className="flex flex-wrap items-end gap-2">
        <Choice label="Kind" value={kind} options={choices(KINDS)} onChange={setKind} />
        <Choice label="Status" value={status} options={choices(STATUSES)} onChange={setStatus} />
        <Field label="From day">
          <input className={INPUT} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To day">
          <input className={INPUT} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <PlayerFilter onApply={setPlayer} />
        <BotsSwitch on={bots} onChange={setBots} />
        <button type="button" className={GHOST} onClick={() => setN(n + 1)}>
          Refresh
        </button>
      </div>
      <Card title="Duels">
        <PagedList
          key={JSON.stringify([filters, n])}
          load={(last: Row | null) => rpc<Row[]>('admin_duels', { ...filters, ...cursor(last) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['Duel', (d) => <DuelLink id={d.id} onOpen={open} />],
                ['When', (d) => <Mono>{fmtTime(d.at)}</Mono>],
                ['Kind', (d) => d.kind],
                ['Status', (d) => d.status],
                ['First player', (d) => <Long>{d.a_name || d.a}</Long>],
                ['Reps', (d) => d.a_count ?? '—'],
                ['Second player', (d) => <Long>{d.b_name || d.b}</Long>],
                ['Reps', (d) => d.b_count ?? '—'],
                ['Result', winner],
                ['', (d) => (d.ranked ? <Pill>ranked</Pill> : null)],
              ]}
              empty="No duels match."
            />
          )}
        </PagedList>
      </Card>
    </>
  );
}

type Lobby = {
  challenges?: {
    code: string | null;
    from: string;
    to: string | null;
    createdAt: string;
    expiresAt: string;
    duelId: string | null;
    near: boolean;
  }[];
  queue?: { player: string; name: string | null; rankIndex: number; joinedAt: string; seenAt: string; isBot: boolean; botOk: boolean }[];
};

const EVERY_MS = 10_000;
const GIVE_UP_MS = 20_000;

/** The lobby, or an error when no answer comes: the request is then aborted. */
function askLobby(controller: AbortController) {
  return new Promise<Lobby>((resolve, reject) => {
    const timer = setTimeout(() => {
      // Rejected first, so that this message and not the abort's is the one shown.
      reject(new Error(`The server did not answer in ${GIVE_UP_MS / 1000} seconds.`));
      controller.abort();
    }, GIVE_UP_MS);
    rpc<Lobby>('admin_live_lobby', {}, controller.signal)
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  });
}

/**
 * Asks for the lobby now and then 10 s after each answer, while the browser page is visible and not
 * `paused`. One request at a time, given up after 20 s. An error leaves the last answer on screen. Leaving
 * the tab aborts the request; pausing does not.
 */
function useLobby(paused: boolean) {
  const [state, setState] = useState<{ data: Lobby | null; at: number | null; error: string | null }>({ data: null, at: null, error: null });
  const request = useRef<{ answer: Promise<Lobby>; controller: AbortController } | null>(null);
  useEffect(
    () => () => {
      request.current?.controller.abort();
      // At once, so that a remount does not wait on the aborted request and show its error.
      request.current = null;
    },
    [],
  );
  const current = () => {
    if (request.current) return request.current.answer;
    const controller = new AbortController();
    const entry = {
      controller,
      answer: askLobby(controller).finally(() => {
        if (request.current === entry) request.current = null;
      }),
    };
    request.current = entry;
    return entry.answer;
  };
  useEffect(() => {
    if (paused) return;
    let live = true;
    let waiting = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ask = async () => {
      clearTimeout(timer);
      if (!live || waiting || document.visibilityState !== 'visible') return;
      waiting = true;
      try {
        const data = await current();
        if (live) setState({ data, at: Date.now(), error: null });
      } catch (e) {
        if (live) setState((old) => ({ ...old, error: e instanceof Error ? e.message : String(e) }));
      }
      waiting = false;
      if (live && document.visibilityState === 'visible') timer = setTimeout(ask, EVERY_MS);
    };
    const changed = () => void ask();
    document.addEventListener('visibilitychange', changed);
    void ask();
    return () => {
      live = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', changed);
    };
  }, [paused]);
  return state;
}

function LiveLobby({ bots, paused, open }: { bots: boolean; paused: boolean; open: (id: string) => void }) {
  const { data, at, error } = useLobby(paused);
  const queue = (data?.queue ?? []).filter((q) => bots || !q.isBot);
  const hiddenBots = (data?.queue?.length ?? 0) - queue.length;
  const when = (t: string) => <Mono>{fmtTime(t)}</Mono>;

  return (
    <Card title="Right now">
      <Muted>Read again every 10 seconds while this is on screen.</Muted>
      {at !== null && <Muted>Last read at {fmtTime(at)}.</Muted>}
      {error && <Problem>{error}</Problem>}
      {!error && <LoadState data={data} error={null} />}
      {data && (
        <>
          <h4 className="text-sm">Friend challenges</h4>
          <DataTable
            rows={data.challenges ?? []}
            columns={[
              ['Code', (c) => <Mono>{c.code ?? 'taken'}</Mono>],
              ['From', (c) => <Mono>{c.from}</Mono>],
              ['To', (c) => <Mono>{c.to ?? 'anyone with the code'}</Mono>],
              ['Made', (c) => when(c.createdAt)],
              ['Expires', (c) => when(c.expiresAt)],
              ['Duel', (c) => (c.duelId ? <DuelLink id={c.duelId} onOpen={open} /> : '—')],
              ['', (c) => (c.near ? <Pill>near me</Pill> : null)],
            ]}
            empty="No open challenges."
          />
          <h4 className="text-sm">Quick match queue</h4>
          <DataTable
            rows={queue}
            columns={[
              ['Player', (q) => <Long>{q.name || q.player}</Long>],
              ['Rank index', (q) => q.rankIndex],
              ['Joined', (q) => when(q.joinedAt)],
              ['Last poll', (q) => when(q.seenAt)],
              ['', (q) => (q.isBot ? <Pill>bot</Pill> : q.botOk ? <Pill>takes a bot</Pill> : null)],
            ]}
            empty="No one is waiting."
          />
          {hiddenBots > 0 && <Muted>Bots in the queue, left out: {hiddenBots}.</Muted>}
        </>
      )}
    </Card>
  );
}
