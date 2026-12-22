/** Partner gyms and tournament events, for the super admin. */
import { useState } from 'react';

import { fmtTime, isoToLocal, localToIso, parsePin, parsePrizes, pinText, prizesText, rankLabel, type Prize } from '../lib/format';
import { replyLost } from '../lib/errors';
import { STATES } from '../lib/states';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { DuelHost, DuelLink } from './DuelPage';
import { ActionMessage, Card, DataTable, Field, GHOST, INPUT, LoadState, Long, Mono, Muted, Pill, PRIMARY } from './ui';
import { useAction } from './useAction';

type Gym = { id: string; name: string; address: string; city: string; state_code: string; district_code: string | null; active: boolean; owners: string[]; members: number };
type GymDraft = { id: string | null; name: string; address: string; city: string; state: string; district: string; active: boolean; owners: string; pin: string };
/** A gym's own map pin (a place of business), for Near me. */
type Pin = { id: string; lat: number; lon: number };

/** One step of a save: its failure says what was saved and what was not. */
async function step<T>(call: Promise<T>, refused: (why: string) => string, lost: (why: string) => string): Promise<T> {
  try {
    return await call;
  } catch (e) {
    const why = (e as Error).message;
    throw new Error(replyLost(e) ? lost(why) : refused(why));
  }
}

const NEW_GYM: GymDraft = { id: null, name: '', address: '', city: '', state: 'MH', district: '', active: true, owners: '', pin: '' };

export function GymsEvents() {
  const gyms = useLoad(() => rpc<Gym[]>('admin_gyms'), []);
  return (
    <DuelHost>
      {(openDuel) => (
        <>
          <Gyms gyms={gyms} />
          <Events gyms={gyms.data ?? []} openDuel={openDuel} />
        </>
      )}
    </DuelHost>
  );
}

function Gyms({ gyms }: { gyms: { data: Gym[] | null; error: string | null; reload: () => void } }) {
  const pins = useLoad(() => rpc<Pin[]>('admin_gym_locations'), []);
  const pinOf = (id: string) => (pins.data ?? []).find((p) => p.id === id);
  const [draft, setDraft] = useState<GymDraft | null>(null);
  const [members, setMembers] = useState<string | null>(null);
  const { busy, msg, run } = useAction();
  // The pins as they were when a save went through. Until a reload brings new ones they may be old, and
  // a save from them would write an old pin back.
  const [outdated, setOutdated] = useState<Pin[] | null>(null);
  const pinsReady = pins.data !== null && pins.data !== outdated && !pins.error;

  const save = () => {
    if (!draft) return;
    void run(async () => {
      // Checked before anything is saved, so a typo in the pin saves nothing.
      const pin = parsePin(draft.pin);
      // Whatever happens from here, the list is read again: it shows what was saved.
      try {
        const id = await step(
          rpc<string>('admin_save_gym', {
            p_id: draft.id,
            p_name: draft.name,
            p_address: draft.address,
            p_city: draft.city,
            p_state: draft.state,
            p_district: draft.district || null,
            p_active: draft.active,
          }),
          (why) => why,
          (why) => `The reply was lost, so the gym may have been ${draft.id ? 'changed' : 'created'}. Check the list before trying again. (${why})`,
        );
        // The gym exists now: if what follows fails, saving again must edit it, not add another.
        setDraft((d) => d && { ...d, id });
        const owners = draft.owners
          .split(/[\s,;]+/)
          .map((e) => e.trim())
          .filter(Boolean);
        await step(
          rpc('admin_set_gym_owners', { p_gym: id, p_emails: owners }),
          (why) => `Gym saved, owners and map pin not: ${why}`,
          (why) => `Gym saved. The reply for the owners was lost, so check them before trying again; the map pin was not saved: ${why}`,
        );
        // Outdated before the call: a pin can be stored even when the reply is lost.
        setOutdated(pins.data);
        await step(
          rpc('admin_set_gym_location', { p_gym: id, p_lat: pin.lat, p_lon: pin.lon }),
          (why) => `Gym and owners saved, map pin not: ${why}`,
          (why) => `Gym and owners saved. The reply for the map pin was lost, so check it before trying again: ${why}`,
        );
        setDraft(null);
      } finally {
        gyms.reload();
        pins.reload();
      }
    }, 'Saved.');
  };

  const edit = (g: Gym) => {
    const pin = pinOf(g.id);
    setDraft({
      id: g.id,
      name: g.name,
      address: g.address,
      city: g.city,
      state: g.state_code,
      district: g.district_code ?? '',
      active: g.active,
      owners: g.owners.join(', '),
      pin: pinText(pin?.lat ?? null, pin?.lon ?? null),
    });
  };

  return (
    <>
      <Card title="Partner gyms">
        <button type="button" className={PRIMARY} disabled={busy} onClick={() => setDraft({ ...NEW_GYM })}>
          New gym
        </button>
        <ActionMessage msg={msg} />
        {draft && (
          <div className="space-y-2 border-y border-(--border-medium) py-3">
            <h4 className="text-sm">{draft.id ? 'Edit gym' : 'New gym'}</h4>
            {/* Locked while saving: what is typed then would be dropped when the draft closes. */}
            <fieldset disabled={busy} className="min-w-0 space-y-2">
              <div className="grid gap-2 md:grid-cols-4">
                <Field label="Name">
                  <input className={INPUT} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </Field>
                <Field label="City">
                  <input className={INPUT} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
                </Field>
                <Field label="State">
                  <select className={INPUT} value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value, district: '' })}>
                    {STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="District code (optional)">
                  <input className={INPUT} value={draft.district} onChange={(e) => setDraft({ ...draft, district: e.target.value.toUpperCase() })} placeholder="MH-PUNE" />
                </Field>
              </div>
              <Field label="Address">
                <input className={INPUT} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
              </Field>
              <Field label="Owner Gmail addresses (comma separated). The owner signs in with that Google account to manage the gym.">
                <input className={INPUT} value={draft.owners} onChange={(e) => setDraft({ ...draft, owners: e.target.value })} />
              </Field>
              <Field label="Map pin for Near me: latitude, longitude (copy from Google Maps). Leave blank to hide the gym from Near me.">
                <input className={INPUT} value={draft.pin} onChange={(e) => setDraft({ ...draft, pin: e.target.value })} placeholder="18.5204, 73.8567" />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Open (players can pick it and
                join its events)
              </label>
            </fieldset>
            <div className="flex gap-2">
              {/* Waits for the pins: saving with a blank pin would clear the stored one. */}
              <button type="button" className={PRIMARY} onClick={save} disabled={busy || draft.name.trim().length < 2 || !pinsReady}>
                Save
              </button>
              <button type="button" className={GHOST} disabled={busy} onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <LoadState data={gyms.data} error={gyms.error} />
        <LoadState data={pins.data} error={pins.error} />
        {(gyms.error || pins.error) && (
          <button
            type="button"
            className={GHOST}
            onClick={() => {
              gyms.reload();
              pins.reload();
            }}
          >
            Try again
          </button>
        )}
        {gyms.data && (
          <DataTable
            rows={gyms.data}
            columns={[
              [
                'Gym',
                (g) => (
                  <span className="block min-w-28 wrap-anywhere">
                    <b>{g.name}</b> {g.active ? null : <Pill tone="bad">closed</Pill>}
                  </span>
                ),
              ],
              [
                'Where',
                (g) => (
                  <span className="block min-w-28">
                    {g.city} · {g.state_code}
                    {g.district_code ? ` / ${g.district_code}` : ''}
                    {pins.data && !pinOf(g.id) ? ' · no pin' : ''}
                  </span>
                ),
              ],
              ['Owners', (g) => <Long>{g.owners.join(', ') || 'none'}</Long>],
              ['Members', (g) => g.members],
              [
                '',
                (g) => (
                  <span className="flex gap-2">
                    <button type="button" className={GHOST} disabled={busy || !pinsReady} onClick={() => edit(g)}>
                      Edit
                    </button>
                    <button type="button" className={GHOST} onClick={() => setMembers(members === g.id ? null : g.id)}>
                      {members === g.id ? 'Hide members' : 'Members'}
                    </button>
                  </span>
                ),
              ],
            ]}
            empty="No gyms yet."
          />
        )}
      </Card>
      {members && <Members gym={members} />}
    </>
  );
}

type Member = { short_code: string; name: string; ranked: unknown; last_seen_at: string | null };

function Members({ gym }: { gym: string }) {
  const { data, error } = useLoad(() => rpc<Member[]>('admin_gym_members', { p_gym: gym }), [gym]);
  return (
    <Card title="Members (players who chose this gym)">
      <LoadState data={data} error={error} />
      {data && (
        <DataTable
          rows={data}
          columns={[
            ['Name', (m) => m.name],
            ['Code', (m) => <Mono>{m.short_code}</Mono>],
            ['Rank', (m) => rankLabel(m.ranked)],
            ['Last seen', (m) => <Mono>{fmtTime(m.last_seen_at)}</Mono>],
          ]}
          empty="No members yet."
        />
      )}
    </Card>
  );
}

type Tournament = {
  id: string;
  gym_id: string | null;
  gym_name: string | null;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  max_players: number | null;
  prizes: Prize[];
  status: string;
  entries: number;
  kind: string;
  round_hours: number | null;
};
type EventDraft = { id: string | null; gym: string; title: string; description: string; starts: string; ends: string; max: string; prizes: string; kind: 'event' | 'bracket'; roundHours: string };

const DAY = 86_400_000;

/** Tomorrow at this hour in India, for a week. */
function newEvent(): EventDraft {
  const starts = `${isoToLocal(new Date(Date.now() + DAY).toISOString()).slice(0, 13)}:00`;
  return {
    id: null,
    gym: '',
    title: '',
    description: 'Most ranked duel wins',
    starts,
    ends: isoToLocal(new Date(Date.parse(localToIso(starts)!) + 7 * DAY).toISOString()),
    max: '',
    prizes: '1:1000, 2:500, 3:250',
    kind: 'event',
    roundHours: '24',
  };
}

function statusOf(t: Tournament): string {
  const now = Date.now();
  if (t.status !== 'open') return t.status;
  if (now < Date.parse(t.starts_at)) return 'upcoming';
  return now < Date.parse(t.ends_at) ? 'live' : 'scoring';
}

/** Ranked duel wins during the window. Prizes are dumbbells and Shop items, paid after the end. */
function Events({ gyms, openDuel }: { gyms: Gym[]; openDuel: (id: string) => void }) {
  const { data, error, reload } = useLoad(() => rpc<Tournament[]>('admin_tournaments'), []);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [board, setBoard] = useState<string | null>(null);
  const [matches, setMatches] = useState<string | null>(null);
  const { busy, msg, run } = useAction();

  const save = () => {
    if (!draft) return;
    void run(async () => {
      const bracket = draft.kind === 'bracket';
      const starts = localToIso(draft.starts);
      // A knockout's end follows from its start, rounds and round length (the server sets it).
      const ends = bracket ? starts : localToIso(draft.ends);
      if (!starts || !ends) throw new Error(bracket ? 'Pick a start' : 'Pick a start and an end');
      if (bracket && !draft.max) throw new Error('A knockout needs max players (2 to 256)');
      await rpc('admin_save_tournament', {
        p_id: draft.id,
        p_gym: draft.gym || null,
        p_title: draft.title,
        p_description: draft.description,
        p_starts: starts,
        p_ends: ends,
        p_max: draft.max ? Number(draft.max) : null,
        p_prizes: parsePrizes(draft.prizes),
        p_kind: draft.kind,
        p_round_hours: bracket ? Number(draft.roundHours) : null,
      });
      setDraft(null);
      reload();
    }, 'Saved.');
  };

  const cancel = (t: Tournament) => {
    if (!confirm(`Cancel "${t.title}"? No prizes will be paid.`)) return;
    void run(async () => {
      await rpc('admin_cancel_tournament', { p_id: t.id });
      reload();
    }, 'Cancelled.');
  };

  const edit = (t: Tournament) =>
    setDraft({
      id: t.id,
      gym: t.gym_id ?? '',
      title: t.title,
      description: t.description,
      starts: isoToLocal(t.starts_at),
      ends: isoToLocal(t.ends_at),
      max: t.max_players ? String(t.max_players) : '',
      prizes: prizesText(t.prizes),
      kind: t.kind === 'bracket' ? 'bracket' : 'event',
      roundHours: String(t.round_hours ?? 24),
    });

  return (
    <>
      <Card title="Events">
        <Muted>
          Players join in the app (Home → Events). Each ranked duel won while the event runs is a point, at most 3 against the same rival. Places are frozen
          and prizes paid automatically 15 minutes after the end. Prizes are dumbbells or Shop items only, never money.
        </Muted>
        <button type="button" className={PRIMARY} disabled={busy} onClick={() => setDraft(newEvent())}>
          New event
        </button>
        <ActionMessage msg={msg} />
        {draft && (
          <div className="space-y-2 border-y border-(--border-medium) py-3">
            <h4 className="text-sm">{draft.id ? 'Edit event (only before it starts)' : 'New event'}</h4>
            <fieldset disabled={busy} className="min-w-0 space-y-2">
              <div className="grid gap-2 md:grid-cols-3">
                <Field label="Title">
                  <input className={INPUT} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Iron Temple Push-up Week" />
                </Field>
                <Field label="Where">
                  <select className={INPUT} value={draft.gym} disabled={draft.id !== null} onChange={(e) => setDraft({ ...draft, gym: e.target.value })}>
                    <option value="">All India</option>
                    {gyms.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} (members only)
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Format">
                  <select className={INPUT} value={draft.kind} disabled={draft.id !== null} onChange={(e) => setDraft({ ...draft, kind: e.target.value as EventDraft['kind'] })}>
                    <option value="event">Event: most ranked wins in the window</option>
                    <option value="bracket">Knockout: seeded by rank, one match per round</option>
                  </select>
                </Field>
              </div>
              {draft.kind === 'bracket' && (
                <Muted>
                  Sign-up closes at the start. Max players (2 to 256) sets the number of rounds; the end is the start plus one window per round. In each round both
                  players tap Play my match; a no-show loses by walkover, and a draw or an unplayed match goes to the higher seed. Places: 1, 2, 3 (both semi-final
                  losers), 5 ...
                </Muted>
              )}
              <Field label="Description">
                <input className={INPUT} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </Field>
              <div className="grid gap-2 md:grid-cols-3">
                <Field label="Starts">
                  <input className={INPUT} type="datetime-local" value={draft.starts} onChange={(e) => setDraft({ ...draft, starts: e.target.value })} />
                </Field>
                {draft.kind === 'event' ? (
                  <Field label="Ends (at most 31 days later)">
                    <input className={INPUT} type="datetime-local" value={draft.ends} onChange={(e) => setDraft({ ...draft, ends: e.target.value })} />
                  </Field>
                ) : (
                  <Field label="Hours per round (1 to 72)">
                    <input className={INPUT} inputMode="numeric" value={draft.roundHours} onChange={(e) => setDraft({ ...draft, roundHours: e.target.value.replace(/\D/g, '') })} />
                  </Field>
                )}
                <Field label="Max players (optional)">
                  <input className={INPUT} inputMode="numeric" value={draft.max} onChange={(e) => setDraft({ ...draft, max: e.target.value.replace(/\D/g, '') })} />
                </Field>
              </div>
              <Field label="Prizes: place:dumbbells or place:dumbbells+item_id, comma separated (e.g. 1:1000+aura_gold, 2:500)">
                <input className={INPUT} value={draft.prizes} onChange={(e) => setDraft({ ...draft, prizes: e.target.value })} />
              </Field>
            </fieldset>
            <div className="flex gap-2">
              <button type="button" className={PRIMARY} onClick={save} disabled={busy || draft.title.trim().length < 3}>
                Save
              </button>
              <button type="button" className={GHOST} disabled={busy} onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <LoadState data={data} error={error} />
        {data && (
          <DataTable
            rows={data}
            columns={[
              [
                'Event',
                (t) => (
                  <Long>
                    <b>{t.title}</b> {t.kind === 'bracket' ? <Pill>knockout</Pill> : null}
                    <div className="text-(--ink-muted)">{t.description}</div>
                  </Long>
                ),
              ],
              ['Where', (t) => t.gym_name ?? 'All India'],
              [
                'When',
                (t) => (
                  <Mono>
                    {fmtTime(t.starts_at)} → {fmtTime(t.ends_at)}
                  </Mono>
                ),
              ],
              ['Prizes', (t) => prizesText(t.prizes) || '—'],
              ['Joined', (t) => `${t.entries}${t.max_players ? ` / ${t.max_players}` : ''}`],
              ['Status', (t) => <Pill tone={statusOf(t) === 'cancelled' ? 'bad' : undefined}>{statusOf(t)}</Pill>],
              [
                '',
                (t) => {
                  const status = statusOf(t);
                  return (
                    <span className="flex gap-2">
                      {status === 'upcoming' && (
                        <button type="button" className={GHOST} disabled={busy} onClick={() => edit(t)}>
                          Edit
                        </button>
                      )}
                      <button type="button" className={GHOST} onClick={() => setBoard(board === t.id ? null : t.id)}>
                        {board === t.id ? 'Hide' : 'Standings'}
                      </button>
                      {t.kind === 'bracket' && (
                        <button type="button" className={GHOST} onClick={() => setMatches(matches === t.id ? null : t.id)}>
                          {matches === t.id ? 'Hide matches' : 'Matches'}
                        </button>
                      )}
                      {status !== 'final' && status !== 'cancelled' && (
                        <button type="button" className={GHOST} disabled={busy} onClick={() => cancel(t)}>
                          Cancel event
                        </button>
                      )}
                    </span>
                  );
                },
              ],
            ]}
            empty="No events yet."
          />
        )}
      </Card>
      {board && <Standings id={board} />}
      {matches && <Matches id={matches} openDuel={openDuel} />}
    </>
  );
}

type Standing = { position: number | null; name: string; short_code: string; wins: number };

/** The most rows tournament_board sends. */
const STANDINGS = 200;

function Standings({ id }: { id: string }) {
  const { data, error } = useLoad(() => rpc<Standing[]>('tournament_board', { p_id: id, p_limit: STANDINGS }), [id]);
  return (
    <Card title="Standings">
      <LoadState data={data} error={error} />
      {data && (
        <DataTable
          rows={data}
          columns={[
            ['Place', (r) => (r.position === null ? '—' : `#${r.position}`)],
            ['Name', (r) => r.name],
            ['Code', (r) => <Mono>{r.short_code}</Mono>],
            ['Points', (r) => r.wins],
          ]}
          empty="No one has joined yet."
        />
      )}
      {(data?.length ?? 0) >= STANDINGS && <Muted>Only the first {STANDINGS} are listed.</Muted>}
    </Card>
  );
}

type Match = {
  round: number;
  slot: number;
  a_name: string | null;
  b_name: string | null;
  window_ends: string | null;
  winner_name: string | null;
  how: string | null;
  duel_id: string | null;
};

function Matches({ id, openDuel }: { id: string; openDuel: (id: string) => void }) {
  const { data, error } = useLoad(() => rpc<Match[]>('admin_bracket_matches', { p_tournament: id }), [id]);
  return (
    <Card title="Knockout matches">
      <LoadState data={data} error={error} />
      {data && (
        <DataTable
          rows={data}
          columns={[
            ['Round', (m) => m.round],
            ['Match', (m) => m.slot],
            [
              'Players',
              (m) => (
                <Long>
                  {m.a_name ?? '—'} v {m.b_name ?? '—'}
                </Long>
              ),
            ],
            ['Window ends', (m) => <Mono>{fmtTime(m.window_ends)}</Mono>],
            ['Winner', (m) => m.winner_name ?? '—'],
            ['How', (m) => m.how ?? ''],
            ['Duel', (m) => (m.duel_id ? <DuelLink id={m.duel_id} onOpen={openDuel} /> : '—')],
          ]}
          empty="No matches yet."
        />
      )}
    </Card>
  );
}
