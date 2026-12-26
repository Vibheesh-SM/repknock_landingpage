import { useRef, useState } from 'react';

import { Bars } from '../charts/Bars';
import { Timeline } from '../charts/Timeline';
import { fmtTime, istDay, rankLabel } from '../lib/format';
import { replyLost } from '../lib/errors';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { countByDay, daySeries, today } from './days';
import { DuelHost, DuelLink } from './DuelPage';
import { ActionMessage, Boundary, Card, DANGER, DataTable, Facts, Field, GHOST, INPUT, Json, LoadState, Long, Mono, Muted, Pill, PRIMARY, Problem } from './ui';
import { useAction } from './useAction';

/**
 * admin_player. An account that never made a profile has `profile: null`, null names and no profile
 * keys at all, so every one of them is optional here.
 */
type Player = {
  id: string;
  profile?: null;
  shortCode: string | null;
  name: string | null;
  nameOk?: boolean;
  isBot: boolean | null;
  email: string | null;
  state?: string | null;
  district?: string | null;
  birthYear?: number | null;
  gender?: string | null;
  heightCm?: number | null;
  gym?: { id: string; name: string } | null;
  lastSeenAt?: string | null;
  banned: string | null;
  banReason?: string | null;
  ranked?: unknown;
  rankedGames?: number;
  look?: unknown;
  physique?: unknown;
  firstSignInAt: string | null;
  lastSignInAt: string | null;
  nearMe: boolean;
  nearAt: string | null;
  wallet?: { balance: number; lastClaimAt: string | null };
  duels?: { id: string; kind: string; status: string; created_at: string; outcome: string | null; cancelled: string | null }[];
  purchases?: { product: string; orderId: string | null; state: string; createdAt: string; expiresAt: string | null }[];
  grants?: { source: string; coins: number; item: string | null; note: string | null; createdAt: string }[];
  ownedItems?: { itemId: string; source: string; createdAt: string }[];
  friends?: { other: string; name: string; state: string; requestedByMe: boolean; createdAt: string; acceptedAt: string | null }[];
  blocks?: { made?: Block[]; received?: Block[] };
  seasons?: { season: string; high: unknown; position: number | null; prize: number | null }[];
  ghostRuns?: { id: string; rankIndex: number; reps: number; createdAt: string }[];
  events?: { tournamentId: string; joinedAt: string; wins: number | null; place: number | null }[];
  reportsBy?: (Report & { reported: string })[];
  reportsAgainst?: (Report & { reporter: string })[];
  bugReports?: { id: number; kind: string; message: string; createdAt: string; resolvedAt: string | null }[];
};
type Block = { player: string; name: string; createdAt: string };
type Report = { id: number; name: string; reason: string; note: string | null; createdAt: string };
type Entry = { at: string; id: string; source: string; kind: string; delta: number; day: string | null };

/** The most rows the server sends for each list of the player page. */
const CAP = 200;
const DUEL_CAP = 20;
const GHOST_CAP = 20;
const PAGE = 100;

const when = (t: string | null | undefined) => <Mono>{fmtTime(t)}</Mono>;

export function PlayerPage(props: { id: string; onClose?: () => void; onChanged?: () => void }) {
  // Keyed, so that what was typed for one player is never sent for another.
  return (
    <Boundary key={props.id} onBack={props.onClose}>
      <PlayerView {...props} />
    </Boundary>
  );
}

function PlayerView({ id, onClose, onChanged }: { id: string; onClose?: () => void; onChanged?: () => void }) {
  // Opening a player is audited, so one opening asks once, also when React runs the effect twice.
  const request = useRef<Promise<Player> | null>(null);
  const { data: p, error, reload } = useLoad(() => (request.current ??= rpc<Player>('admin_player', { p_player: id })), [id]);
  const again = () => {
    request.current = null;
    reload();
  };
  const [version, setVersion] = useState(0);
  const changed = () => {
    again();
    setVersion((v) => v + 1);
    onChanged?.();
  };
  const hasProfile = p !== null && p.profile === undefined;

  return (
    <DuelHost>
      {(openDuel) => (
        <>
          {onClose && (
            <button type="button" className={GHOST} onClick={onClose}>
              Back to the list
            </button>
          )}
          <LoadState data={p} error={error} />
          {error && (
            <button type="button" className={GHOST} onClick={again}>
              Try again
            </button>
          )}
          {p && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl wrap-anywhere">{p.name || p.shortCode || 'No profile'}</h3>
                {p.shortCode ? <Mono>{p.shortCode}</Mono> : null}
                {p.isBot ? <Pill>bot</Pill> : null}
                {p.banned ? <Pill tone="bad">banned</Pill> : null}
              </div>
              {p.banned ? (
                <Problem>
                  Banned {fmtTime(p.banned)}: {p.banReason ?? 'no reason recorded'}
                </Problem>
              ) : null}

              <Card title="Profile">
                {!hasProfile && <Muted>This account never made a profile.</Muted>}
                <Facts
                  items={[
                    ['Player id', <span key="id" className="font-mono-code text-xs">{p.id}</span>],
                    ['Email', p.email ?? '—'],
                    ['Name passed the word check', p.nameOk === undefined ? '—' : p.nameOk ? 'yes' : 'no'],
                    ['State / district', [p.state, p.district].filter(Boolean).join(' / ') || '—'],
                    ['Born', p.birthYear ?? '—'],
                    ['Gender', p.gender ?? '—'],
                    ['Height', p.heightCm ? `${p.heightCm} cm` : '—'],
                    ['Home gym', p.gym?.name ?? 'none'],
                  ]}
                />
              </Card>

              <Card title="Activity">
                <Facts
                  items={[
                    ['First sign-in', when(p.firstSignInAt)],
                    ['Last sign-in', when(p.lastSignInAt)],
                    ['Last seen', when(p.lastSeenAt)],
                    ['Near me', p.nearMe ? `On, last update ${fmtTime(p.nearAt)}` : 'Off'],
                  ]}
                />
              </Card>

              {hasProfile ? <Moderation player={p} onDone={changed} /> : <Muted>No ban or grant: both need a profile.</Muted>}
              {hasProfile && !p.isBot && <TeamVip key={p.id} player={p} />}

              <Card title="Look and physique">
                <div className="grid gap-3 md:grid-cols-2">
                  <Stored title="Look" value={p.look} />
                  <Stored title="Physique" value={p.physique} />
                </div>
              </Card>

              <Card title="Rank">
                <p className="text-sm">
                  Ranked games: <b className="font-mono-code">{p.rankedGames ?? 0}</b>
                </p>
                {p.ranked ? (
                  <>
                    <p className="text-sm">{rankLabel(p.ranked)}</p>
                    <Json value={p.ranked} />
                  </>
                ) : (
                  <Muted>Not ranked.</Muted>
                )}
              </Card>

              <Card title="Dumbbell ledger">
                <p className="text-sm">
                  Balance <b className="font-mono-code">{p.wallet?.balance ?? 0}</b>, last claim {when(p.wallet?.lastClaimAt)}
                </p>
                <Ledger key={version} player={p.id} />
              </Card>

              <Card title="Owned items">
                <DataTable
                  rows={p.ownedItems ?? []}
                  columns={[
                    ['Item', (x) => x.itemId],
                    ['From', (x) => x.source],
                    ['When', (x) => when(x.createdAt)],
                  ]}
                  empty="No items."
                  cap={CAP}
                />
              </Card>

              <Card title="Purchases">
                <DataTable
                  rows={p.purchases ?? []}
                  columns={[
                    ['Product', (x) => x.product],
                    ['Order', (x) => <Mono>{x.orderId ?? '—'}</Mono>],
                    ['State', (x) => x.state],
                    ['When', (x) => when(x.createdAt)],
                    ['Renews / ends', (x) => (x.expiresAt ? when(x.expiresAt) : '')],
                  ]}
                  empty="No purchases."
                  cap={CAP}
                />
              </Card>

              <Card title="Grants">
                <DataTable
                  rows={p.grants ?? []}
                  columns={[
                    ['Source', (g) => g.source],
                    ['Dumbbells', (g) => g.coins],
                    ['Item', (g) => g.item ?? ''],
                    ['Note', (g) => <Long>{g.note}</Long>],
                    ['When', (g) => when(g.createdAt)],
                  ]}
                  empty="No grants."
                  cap={CAP}
                />
              </Card>

              <Card title="Friends">
                <DataTable
                  rows={p.friends ?? []}
                  columns={[
                    ['Player', (f) => f.name || f.other],
                    ['State', (f) => f.state],
                    ['Asked by', (f) => (f.requestedByMe ? 'them' : 'the other')],
                    ['Asked', (f) => when(f.createdAt)],
                    ['Accepted', (f) => when(f.acceptedAt)],
                  ]}
                  empty="No friends or requests."
                  cap={CAP}
                />
              </Card>

              <Blocks title="Blocks they made" rows={p.blocks?.made ?? []} empty="They block no one." />
              <Blocks title="Blocks against them" rows={p.blocks?.received ?? []} empty="No one blocks them." />

              <Card title="Duels">
                <DataTable
                  rows={p.duels ?? []}
                  columns={[
                    ['When', (d) => when(d.created_at)],
                    ['Kind', (d) => d.kind],
                    ['Status', (d) => d.status],
                    ['Result', (d) => d.outcome ?? (d.cancelled ? `cancelled (${d.cancelled})` : '')],
                    ['Duel', (d) => <DuelLink id={d.id} onOpen={openDuel} />],
                  ]}
                  empty="No duels."
                  cap={DUEL_CAP}
                />
              </Card>

              <Reports title="Reports they made" who="About" rows={p.reportsBy ?? []} empty="No reports made." />
              <Reports title="Reports about them" who="From" rows={p.reportsAgainst ?? []} empty="No reports about them." />

              <Card title="Bug reports">
                <DataTable
                  rows={p.bugReports ?? []}
                  columns={[
                    ['When', (b) => when(b.createdAt)],
                    ['Kind', (b) => b.kind],
                    ['Message', (b) => <Long>{b.message}</Long>],
                    ['Resolved', (b) => (b.resolvedAt ? when(b.resolvedAt) : 'open')],
                  ]}
                  empty="No bug reports."
                  cap={CAP}
                />
              </Card>

              <Card title="Season results">
                <DataTable
                  rows={p.seasons ?? []}
                  columns={[
                    ['Season', (s) => s.season],
                    ['Position', (s) => s.position ?? '—'],
                    ['Prize', (s) => s.prize ?? 0],
                    ['Highest rank', (s) => <Json value={s.high} />],
                  ]}
                  empty="No season results."
                  cap={CAP}
                />
              </Card>

              <Card title="Ghost runs">
                <DataTable
                  rows={p.ghostRuns ?? []}
                  columns={[
                    ['When', (g) => when(g.createdAt)],
                    ['Rank index', (g) => g.rankIndex],
                    ['Reps', (g) => g.reps],
                  ]}
                  empty="No ghost runs."
                  cap={GHOST_CAP}
                />
              </Card>

              <Card title="Events">
                <DataTable
                  rows={p.events ?? []}
                  columns={[
                    ['Joined', (e) => when(e.joinedAt)],
                    ['Event id', (e) => <Mono>{e.tournamentId}</Mono>],
                    ['Wins', (e) => e.wins ?? '—'],
                    ['Place', (e) => e.place ?? '—'],
                  ]}
                  empty="No events."
                  cap={CAP}
                />
              </Card>

              <PlayerTimeline key={`timeline-${version}`} player={p.id} />
            </>
          )}
        </>
      )}
    </DuelHost>
  );
}

function Stored({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="min-w-0 space-y-1">
      <h4 className="text-xs text-(--ink-muted)">{title}</h4>
      {value ? <Json value={value} /> : <Muted>Not set.</Muted>}
    </div>
  );
}

function Blocks({ title, rows, empty }: { title: string; rows: Block[]; empty: string }) {
  return (
    <Card title={title}>
      <DataTable
        rows={rows}
        columns={[
          ['Player', (b) => b.name || b.player],
          ['When', (b) => when(b.createdAt)],
        ]}
        empty={empty}
        cap={CAP}
      />
    </Card>
  );
}

function Reports({ title, who, rows, empty }: { title: string; who: string; rows: Report[]; empty: string }) {
  return (
    <Card title={title}>
      <DataTable
        rows={rows}
        columns={[
          ['When', (r) => when(r.createdAt)],
          [who, (r) => r.name || '—'],
          ['Reason', (r) => r.reason],
          ['Note', (r) => <Long>{r.note}</Long>],
        ]}
        empty={empty}
        cap={CAP}
      />
    </Card>
  );
}

function Ledger({ player }: { player: string }) {
  const { data, error } = useLoad(() => rpc<Entry[]>('admin_wallet_entries', { p_player: player, p_with_bots: true, p_limit: PAGE }), [player]);
  if (!data) return <LoadState data={data} error={error} />;
  return (
    <DataTable
      rows={data}
      columns={[
        ['When', (w) => when(w.at)],
        ['Kind', (w) => w.kind],
        ['Change', (w) => <Mono>{w.delta > 0 ? `+${w.delta}` : w.delta}</Mono>],
        ['Source', (w) => <Long>{w.source}</Long>],
      ]}
      empty="No entries."
      cap={PAGE}
    />
  );
}

/** Ban or unban, and grant: each asks what the old page asked, and cannot be sent twice. */
function Moderation({ player: p, onDone }: { player: Player; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [coins, setCoins] = useState('');
  const [item, setItem] = useState('');
  const [note, setNote] = useState('');
  const { busy, msg, run } = useAction();
  // The ban that was lifted here: the button stays off for it, even if a reload still shows it.
  const [unbanned, setUnbanned] = useState<string | null>(null);

  const ban = () => {
    if (!confirm(`Ban ${p.name || p.shortCode}? They will not be able to duel or join events.`)) return;
    void run(async () => {
      await rpc('admin_ban', { p_player: p.id, p_reason: reason });
      setReason('');
      onDone();
    }, 'Banned.');
  };
  const unban = () =>
    void run(async () => {
      await rpc('admin_unban', { p_player: p.id });
      setUnbanned(p.banned);
      onDone();
    }, 'Unbanned.');
  const grant = () => {
    // "5-5" would be sent as null, which the server takes as 0.
    const whole = !coins || /^-?\d+$/.test(coins);
    const amount = whole ? Number(coins) : 0;
    const who = p.name || p.shortCode;
    const question =
      amount < 0
        ? `Take ${-amount} dumbbells from ${who}${item ? ` and grant item ${item}` : ''}?`
        : `Grant ${[(amount > 0 || !item) && `${amount} dumbbells`, item && `item ${item}`].filter(Boolean).join(' and ')} to ${who}?`;
    if (whole && !confirm(question)) return;
    void run(async () => {
      if (!whole) throw new Error('Dumbbells must be a whole number, such as 50 or -50.');
      try {
        await rpc('admin_grant', { p_player: p.id, p_coins: amount, p_item: item || null, p_reason: note });
      } catch (e) {
        if (!replyLost(e)) throw e;
        onDone(); // reads the grants again
        throw new Error(`The reply was lost, so the grant may have gone through. Check the Grants list before trying again. (${(e as Error).message})`);
      }
      // Emptied only on success, so a late second click has nothing to send.
      setCoins('');
      setItem('');
      setNote('');
      onDone();
    }, 'Granted. The player gets it the next time the app syncs.');
  };

  return (
    <Card title="Ban and grant">
      <div className="flex flex-wrap items-end gap-2">
        {p.banned ? (
          <button type="button" className={PRIMARY} disabled={busy || unbanned === p.banned} onClick={unban}>
            Unban
          </button>
        ) : (
          <>
            <Field label="Ban reason (players never see it; kept in the audit log)" className="grow basis-60">
              <input className={INPUT} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. counting with a video" />
            </Field>
            <button type="button" className={DANGER} disabled={busy || reason.trim().length < 5} onClick={ban}>
              Ban
            </button>
          </>
        )}
      </div>
      {!p.isBot && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Dumbbells (negative takes back)">
              <input className={INPUT} inputMode="numeric" value={coins} onChange={(e) => setCoins(e.target.value.replace(/[^0-9-]/g, ''))} />
            </Field>
            <Field label="Shop item id (optional)">
              <input className={INPUT} value={item} onChange={(e) => setItem(e.target.value.trim())} placeholder="paint_hair_ice" />
            </Field>
            <Field label="Reason" className="grow basis-60">
              <input className={INPUT} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. prize, Iron Temple weekend" />
            </Field>
            <button type="button" className={PRIMARY} disabled={busy || note.trim().length < 3 || (!coins && !item)} onClick={grant}>
              Grant
            </button>
          </div>
          <Muted>
            Only Shop items (paints, emotes, auras, banners sold for dumbbells) can be granted. VIP items come only with VIP. A grant lands in the player's server wallet at once.
          </Muted>
        </>
      )}
      <ActionMessage msg={msg} />
    </Card>
  );
}

type Vip = { kind: 'team' | 'code'; created_at: string; expires_at: string | null };

/** Free VIP for the team: the VIP Pass without paying, until it is taken away. */
function TeamVip({ player: p }: { player: Player }) {
  const { data, error, reload } = useLoad(() => rpc<Vip[]>('admin_vips', { p_player: p.id }), [p.id]);
  const [reason, setReason] = useState('');
  const { busy, msg, run } = useAction();
  const who = p.name || p.shortCode;
  const set = (on: boolean) => {
    if (!confirm(on ? `Give ${who} free VIP until you remove it?` : `Remove free VIP from ${who}? Days from a gift code end too.`)) return;
    void run(
      async () => {
        await rpc('admin_set_vip', { p_player: p.id, p_on: on, p_reason: reason });
        setReason('');
        reload();
      },
      on ? 'VIP is on. The app shows it the next time it syncs.' : 'VIP is off.',
    );
  };
  const team = data?.some((v) => v.kind === 'team');
  return (
    <Card title="Free VIP">
      <LoadState data={data} error={error} />
      {data && (
        <>
          <Muted>
            {data.length === 0
              ? 'No free VIP. A bought VIP Pass is listed under Purchases.'
              : data.map((v) => (v.kind === 'team' ? 'Team VIP, until removed' : `From a gift code, until ${fmtTime(v.expires_at)}`)).join(' · ')}
          </Muted>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Reason for VIP" className="grow basis-60">
              <input className={INPUT} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. our team" />
            </Field>
            {!team && (
              <button type="button" className={PRIMARY} disabled={busy || reason.trim().length < 3} onClick={() => set(true)}>
                Give VIP
              </button>
            )}
            {data.length > 0 && (
              <button type="button" className={DANGER} disabled={busy || reason.trim().length < 3} onClick={() => set(false)}>
                Remove VIP
              </button>
            )}
          </div>
          <Muted>Everything in the VIP Pass: the gold look, the VIP banner and paint, free 1v1 rooms, 7 dumbbells for each workout day, and 119 dumbbells and 2 streak freezes a month.</Muted>
        </>
      )}
      <ActionMessage msg={msg} />
    </Card>
  );
}

type Event = { at: string; kind: string; summary: string; ref: string | null; id: string };

/** The chart's five groups. Fixed, so a group keeps its colour whatever a player has done. */
const GROUPS = ['duels', 'app use', 'dumbbells', 'social', 'reports and bans'];
const GROUP: Record<string, string> = {
  duel: 'duels',
  signup: 'app use',
  last_sign_in: 'app use',
  profile: 'app use',
  wallet: 'dumbbells',
  purchase: 'dumbbells',
  grant: 'dumbbells',
  friend_request: 'social',
  friend_accept: 'social',
  block: 'social',
};

/** Everything one player did, newest first, with the events per day above it. */
export function PlayerTimeline({ player }: { player: string }) {
  // Keyed, so older pages, loaded or still on their way, never show under another player.
  return <TimelineView key={player} player={player} />;
}

function TimelineView({ player }: { player: string }) {
  const page = (before: Event | null) =>
    rpc<Event[]>('admin_player_timeline', {
      p_player: player,
      // The server's own strings: a Date would drop the microseconds and skip rows.
      p_before_at: before?.at ?? null,
      p_before_id: before?.id ?? null,
      p_limit: PAGE,
    });
  const first = useLoad(() => page(null), [player]);
  const [older, setOlder] = useState<Event[][]>([]);
  const { busy, msg, run } = useAction();

  const pages = first.data ? [first.data, ...older] : [];
  const events = pages.flat();
  const more = (pages.at(-1)?.length ?? 0) >= PAGE;
  const loadOlder = () =>
    void run(async () => {
      const next = await page(events.at(-1)!);
      setOlder((old) => [...old, next]);
    });
  const days = countByDay(
    events,
    (e) => e.at,
    (e) => (Object.hasOwn(GROUP, e.kind) ? GROUP[e.kind]! : 'reports and bans'),
  );
  const data = daySeries(days, GROUPS, 30, today());
  const oldest = istDay(events.at(-1)?.at ?? '');
  const cut = more && oldest !== null && oldest >= data[0]!.day;

  return (
    <Card title="Timeline">
      <LoadState data={first.data} error={first.error} />
      {first.data && (
        <>
          {events.length > 0 && <Bars title="Events per day, last 30 days" keys={GROUPS} data={data} />}
          {cut && <Muted>The chart counts only the events listed below; load older ones to fill its earlier days.</Muted>}
          <Timeline items={events} />
          <ActionMessage msg={msg} />
          {more && (
            <button type="button" className={GHOST} disabled={busy} onClick={loadOlder}>
              Older
            </button>
          )}
        </>
      )}
    </Card>
  );
}
