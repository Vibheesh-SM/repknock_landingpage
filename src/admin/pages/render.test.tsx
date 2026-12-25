// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { istDay } from '../lib/format';
import { rpc } from '../supabase';
import { BugReports } from './BugReports';
import { Config } from './Config';
import { DuelPage } from './DuelPage';
import { Duels } from './Duels';
import { Economy } from './Economy';
import { Ghosts } from './Ghosts';
import { Gifts } from './Gifts';
import { GymsEvents } from './GymsEvents';
import { Logs } from './Logs';
import { Overview } from './Overview';
import { PlayerPage, PlayerTimeline } from './PlayerPage';
import { Players } from './Players';
import { Purchases } from './Purchases';
import { Reports } from './Reports';
import { Seasons } from './Seasons';
import { Social } from './Social';

vi.mock('../supabase', () => ({ rpc: vi.fn() }));
// Lists of a hundred and a thousand rows take seconds in jsdom when every test file runs at once.
vi.setConfig({ testTimeout: 20_000 });

type Args = Record<string, unknown>;
let answers: Record<string, (args: Args, signal?: AbortSignal) => unknown> = {};
const calls = (fn: string) => vi.mocked(rpc).mock.calls.filter(([name]) => name === fn).map(([, args]) => args);

beforeEach(() => {
  answers = {};
  vi.mocked(rpc)
    .mockReset()
    .mockImplementation(async (fn, args = {}, signal) => (answers[fn] ? answers[fn](args, signal) : []) as never);
  vi.stubGlobal('confirm', () => true);
  vi.stubGlobal('prompt', () => 'done');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Does `what` and lets React finish everything it starts: the answers, the renders and the effects. For the
 * tests over big tables: a `findBy` or `waitFor` there races its own 1 s limit on a busy machine, and reads
 * the whole document again at every try.
 */
const settle = (what: () => unknown) => act(async () => void what());
const press = (text: string) => settle(() => fireEvent.click(screen.getAllByText(text, { selector: 'button' })[0]!));

const EVIL = '<img src=x onerror=alert(1)>';
const ID = '00000000-0000-4000-8000-00000000000a';

/** admin_player for a player with a profile and nothing else. */
const EMPTY_PLAYER = {
  id: ID,
  shortCode: 'RA-TEST',
  name: EVIL,
  nameOk: false,
  isBot: false,
  email: null,
  state: null,
  district: null,
  birthYear: null,
  gender: null,
  heightCm: null,
  gym: null,
  lastSeenAt: null,
  banned: null,
  banReason: null,
  look: null,
  physique: null,
  rankedGames: 0,
  ranked: null,
  duels: [],
  purchases: [],
  grants: [],
  wallet: { balance: 0, lastClaimAt: null },
  ownedItems: [],
  friends: [],
  blocks: { made: [], received: [] },
  seasons: [],
  ghostRuns: [],
  events: [],
  reportsBy: [],
  reportsAgainst: [],
  bugReports: [],
  firstSignInAt: '2026-12-01T10:00:00+00:00',
  lastSignInAt: null,
  nearMe: false,
  nearAt: null,
};

/** Exactly the keys the server sends for an account that never made a profile. */
const NO_PROFILE = {
  id: ID,
  profile: null,
  email: null,
  firstSignInAt: '2026-12-01T10:00:00+00:00',
  lastSignInAt: null,
  shortCode: null,
  name: null,
  look: null,
  physique: null,
  rankedGames: 0,
  isBot: null,
  banned: null,
  nearMe: false,
  nearAt: null,
  wallet: { balance: 0, lastClaimAt: null },
  blocks: { made: [], received: [] },
  duels: [],
  purchases: [],
  grants: [],
  ownedItems: [],
  friends: [],
  seasons: [],
  ghostRuns: [],
  events: [],
  reportsBy: [],
  reportsAgainst: [],
  bugReports: [],
};

const section = (name: string) => screen.getByRole('region', { name });
const EMPTY_LINES: [string, string][] = [
  ['Dumbbell ledger', 'No entries.'],
  ['Owned items', 'No items.'],
  ['Purchases', 'No purchases.'],
  ['Grants', 'No grants.'],
  ['Duels', 'No duels.'],
  ['Friends', 'No friends or requests.'],
  ['Blocks they made', 'They block no one.'],
  ['Blocks against them', 'No one blocks them.'],
  ['Reports they made', 'No reports made.'],
  ['Reports about them', 'No reports about them.'],
  ['Bug reports', 'No bug reports.'],
  ['Season results', 'No season results.'],
  ['Ghost runs', 'No ghost runs.'],
  ['Events', 'No events.'],
];

describe('PlayerPage', () => {
  it('shows a hostile name as text, and an empty line in every section', async () => {
    answers.admin_player = () => EMPTY_PLAYER;
    render(<PlayerPage id={ID} />);
    expect(await screen.findByRole('heading', { name: new RegExp('<img src=x') })).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    await screen.findByText('No entries.');
    for (const [name, line] of EMPTY_LINES) expect(within(section(name)).getByText(line), name).toBeTruthy();
    expect(within(section('Timeline')).getByText('No data yet')).toBeTruthy();
    expect(calls('admin_player_timeline')).toEqual([{ p_player: ID, p_before_at: null, p_before_id: null, p_limit: 100 }]);
  });

  it('copes with an account that has no profile, and offers no ban or grant', async () => {
    answers.admin_player = () => NO_PROFILE;
    render(<PlayerPage id={ID} />);
    expect(await screen.findByText(/never made a profile/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ban' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Grant' })).toBeNull();
    await screen.findByText('No entries.'); // the ledger loads on its own
    for (const [name, line] of EMPTY_LINES) expect(within(section(name)).getByText(line), name).toBeTruthy();
  });

  it('shows Near me as on or off and a time, pretty-prints the rank, and says when a list is at its cap', async () => {
    const friend = (i: number) => ({ other: `f${i}`, name: 'F', state: 'accepted', requestedByMe: true, createdAt: null, acceptedAt: null });
    const duel = (i: number) => ({ id: `d${i}`, kind: 'quick', status: 'done', created_at: null, outcome: null, cancelled: null });
    answers.admin_player = () => ({
      ...EMPTY_PLAYER,
      nearMe: true,
      nearAt: '2026-12-22T00:00:00+00:00',
      ranked: { rank: 'ACE', sub: 2, stars: 1 },
      friends: Array.from({ length: 200 }, (_, i) => friend(i)),
      duels: Array.from({ length: 20 }, (_, i) => duel(i)),
    });
    render(<PlayerPage id={ID} />);
    expect((await screen.findByText(/^On, last update/)).textContent).toContain('5:30');
    expect(section('Rank').querySelector('pre')!.textContent).toContain('\n  "rank": "ACE"');
    expect(within(section('Friends')).getByText('Only the newest 200 are listed.')).toBeTruthy();
    expect(within(section('Duels')).getByText('Only the newest 20 are listed.')).toBeTruthy();
    expect(within(section('Purchases')).queryByText(/Only the newest/)).toBeNull();
  });

  it('pretty-prints the look and physique, shows the ranked games, and says when the owned items are cut', async () => {
    const item = (i: number) => ({ itemId: `item_${i}`, source: 'buy', createdAt: null });
    answers.admin_player = () => ({
      ...EMPTY_PLAYER,
      look: { hair: EVIL },
      physique: { chest: 2 },
      rankedGames: 17,
      ownedItems: Array.from({ length: 200 }, (_, i) => item(i)),
    });
    render(<PlayerPage id={ID} />);
    const card = await screen.findByRole('region', { name: 'Look and physique' });
    const [look, physique] = [...card.querySelectorAll('pre')];
    expect(look!.textContent).toContain('\n  "hair": "<img');
    expect(physique!.textContent).toContain('\n  "chest": 2');
    expect(document.querySelector('img')).toBeNull();
    expect(within(section('Rank')).getByText('17')).toBeTruthy();
    expect(within(section('Owned items')).getByText('Only the newest 200 are listed.')).toBeTruthy();
  });

  it('says a look and physique are not set, rather than printing null', async () => {
    answers.admin_player = () => NO_PROFILE;
    render(<PlayerPage id={ID} />);
    const card = await screen.findByRole('region', { name: 'Look and physique' });
    expect(within(card).getAllByText('Not set.')).toHaveLength(2);
    expect(card.querySelector('pre')).toBeNull();
  });

  it('pages the timeline with the exact strings of the last row, once per click', async () => {
    answers.admin_player = () => EMPTY_PLAYER;
    const row = (i: number) => ({
      at: `2026-12-20T10:00:00.${String(123999 - i).padStart(6, '0')}+00:00`,
      kind: 'duel',
      summary: `duel ${i}`,
      ref: null,
      id: `duel:${i}`,
    });
    const first = Array.from({ length: 100 }, (_, i) => row(i));
    answers.admin_player_timeline = (args) => (args.p_before_at === null ? first : [row(100)]);
    render(<PlayerPage id={ID} />);
    const older = await screen.findByRole('button', { name: 'Older' });
    fireEvent.click(older);
    fireEvent.click(older);
    expect(await screen.findByText('duel 100')).toBeTruthy();
    expect(screen.getByText('duel 0')).toBeTruthy();
    expect(calls('admin_player_timeline').slice(1)).toEqual([
      { p_player: ID, p_before_at: first[99]!.at, p_before_id: 'duel:99', p_limit: 100 },
    ]);
    expect(screen.queryByRole('button', { name: 'Older' })).toBeNull();
  });

  it('sends a ban once for a double click, and keeps the reason when it fails', async () => {
    answers.admin_player = () => EMPTY_PLAYER;
    let fail: (e: Error) => void = () => {};
    answers.admin_ban = () => new Promise((_, reject) => (fail = reject));
    render(<PlayerPage id={ID} />);
    const reason = await screen.findByLabelText(/Ban reason/);
    fireEvent.change(reason, { target: { value: 'counting with a video' } });
    const ban = screen.getByRole('button', { name: 'Ban' });
    act(() => {
      ban.click();
      ban.click();
    });
    expect(calls('admin_ban')).toEqual([{ p_player: ID, p_reason: 'counting with a video' }]);
    await act(async () => fail(new Error('reason: 5 to 200 characters')));
    expect(screen.getByRole('alert').textContent).toBe('reason: 5 to 200 characters');
    expect((screen.getByLabelText(/Ban reason/) as HTMLInputElement).value).toBe('counting with a video');
  });

  it('sends a grant once, then empties the form so it cannot be sent again', async () => {
    answers.admin_player = () => EMPTY_PLAYER;
    answers.admin_grant = () => 'gid';
    render(<PlayerPage id={ID} />);
    fireEvent.change(await screen.findByLabelText(/^Dumbbells/), { target: { value: '50' } });
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'prize' } });
    const grant = screen.getByRole('button', { name: 'Grant' });
    act(() => {
      grant.click();
      grant.click();
    });
    expect(await screen.findByText(/^Granted/)).toBeTruthy();
    expect(calls('admin_grant')).toEqual([{ p_player: ID, p_coins: 50, p_item: null, p_reason: 'prize' }]);
    expect((screen.getByLabelText(/^Dumbbells/) as HTMLInputElement).value).toBe('');
  });
});

describe('free VIP and gift codes', () => {
  it('gives team VIP once, then offers only to remove it', async () => {
    let on = false;
    answers.admin_player = () => EMPTY_PLAYER;
    answers.admin_vips = () => (on ? [{ player: ID, name: null, short_code: 'RA-TEST', kind: 'team', created_at: '2026-12-25T10:00:00Z', expires_at: null }] : []);
    answers.admin_set_vip = () => void (on = true);
    render(<PlayerPage id={ID} />);
    fireEvent.change(await screen.findByLabelText('Reason for VIP'), { target: { value: 'our team' } });
    const give = screen.getByRole('button', { name: 'Give VIP' });
    act(() => {
      give.click();
      give.click();
    });
    expect(await screen.findByText('Team VIP, until removed')).toBeTruthy();
    expect(calls('admin_set_vip')).toEqual([{ p_player: ID, p_on: true, p_reason: 'our team' }]);
    expect(screen.queryByRole('button', { name: 'Give VIP' })).toBeNull();
    expect((screen.getByRole('button', { name: 'Remove VIP' }) as HTMLButtonElement).disabled).toBe(true); // needs a reason
  });

  it('makes a code that lasts the whole last day in India, and ends one', async () => {
    const code = { code: 'LAUNCH50', dumbbells: 50, coins: 0, item: null, vip_days: 0, max_uses: 100, uses: 3, expires_at: '2999-01-01T00:00:00Z', ended_at: null, note: 'launch' };
    answers.admin_gift_codes = () => [code, { ...code, code: 'OLDCODE', ended_at: '2026-12-01T00:00:00Z' }];
    render(<Gifts />);
    await screen.findByText('LAUNCH50');
    const make = screen.getByRole('button', { name: 'Make code' }) as HTMLButtonElement;
    const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fill('Days of VIP', '7');
    fill('Last day', '2999-01-31');
    expect(make.disabled).toBe(true); // no note yet
    fill(/^Note/, 'prize');
    await settle(() => make.click());
    expect(calls('admin_create_gift_code')).toEqual([
      { p_code: '', p_dumbbells: 0, p_coins: 0, p_item: null, p_vip_days: 7, p_max_uses: 1, p_expires_at: '2999-01-31T23:59:59+05:30', p_note: 'prize' },
    ]);
    expect(screen.queryByRole('button', { name: 'End OLDCODE' })).toBeNull();
    await settle(() => screen.getByRole('button', { name: 'End LAUNCH50' }).click());
    expect(calls('admin_end_gift_code')).toEqual([{ p_code: 'LAUNCH50' }]);
  });
});

const zeroDay = (day: string) => ({
  day,
  newPlayers: 0,
  active: 0,
  duels: { quick: 0, ghost: 0, friend: 0, practice: 0, bracket: 0 },
  earned: 0,
  spent: 0,
  purchases: 0,
  earnedByKind: {},
  spentByKind: {},
  friendRequests: 0,
  reports: 0,
});
const DASHBOARD = { onlineNow: 0, activeToday: 0, active7d: 0, players: 0, banned: 0, paidUsers: 0, payersEver: 0, duelsToday: 0, gyms: 0, products: [] };

describe('Overview', () => {
  it('draws an all-zero series, one chart a figure, and asks again for 90 days', async () => {
    answers.admin_dashboard = () => DASHBOARD;
    answers.admin_series = () => [zeroDay('2026-12-22')];
    const { container } = render(<Overview />);
    expect(await screen.findByRole('group', { name: /^Duels per day by kind/ })).toBeTruthy();
    for (const title of ['New players per day', 'Active players per day', 'Dumbbells earned per day', 'Dumbbells spent per day', 'Purchases per day'])
      expect(screen.getByRole('group', { name: new RegExp(`^${title}`) })).toBeTruthy();
    const duels = screen.getByRole('figure', { name: /^Duels per day by kind/ });
    expect([...duels.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['quick', 'ghost', 'friend', 'practice', 'bracket']);
    expect(duels.querySelectorAll('tbody tr')).toHaveLength(30);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    fireEvent.click(screen.getByRole('button', { name: '90 days' }));
    await vi.waitFor(() => expect(calls('admin_series')).toEqual([{ p_days: 30 }, { p_days: 90 }]));
  });
});

describe('Players', () => {
  it('opens a player from the list and comes back', async () => {
    answers.admin_players = () => [
      { id: ID, short_code: 'RA-TEST', name: EVIL, email: null, state_code: null, district_code: null, gym: null, banned_at: null, last_seen_at: null, ranked: null, is_bot: false },
    ];
    answers.admin_player = () => EMPTY_PLAYER;
    render(<Players />);
    fireEvent.click(await screen.findByRole('button', { name: EVIL }));
    expect(await screen.findByRole('region', { name: 'Timeline' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the list' }));
    expect(screen.getByRole('button', { name: EVIL })).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
  });
});

const playerRow = (i: number, more: object = {}) => ({
  id: `p${i}`, short_code: `RA-${i}`, name: `Member ${i}`, email: null, state_code: null, district_code: null, gym: null, banned_at: null, last_seen_at: null, ranked: null, is_bot: false, ...more,
});

describe('Players paging', () => {
  const first = () => Array.from({ length: 100 }, (_, i) => playerRow(i));
  const ASK = { p_query: '', p_with_bots: false, p_limit: 100 };

  it('leaves bots out until asked, pages by offset and drops a repeat', async () => {
    answers.admin_players = (args) => (args.p_offset === 0 ? first() : [playerRow(99), playerRow(100)]);
    render(<Players />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    expect(await screen.findByText('Member 100')).toBeTruthy();
    expect(screen.getAllByText('Member 99')).toHaveLength(1);
    expect(calls('admin_players')).toEqual([{ ...ASK, p_offset: 0 }, { ...ASK, p_offset: 100 }]);
    fireEvent.click(screen.getByLabelText('Include bots'));
    await vi.waitFor(() => expect(calls('admin_players').at(-1)).toEqual({ ...ASK, p_with_bots: true, p_offset: 0 }));
  });

  it('asks again when the same text is searched again', async () => {
    let n = 0;
    answers.admin_players = () => [playerRow(n++)];
    render(<Players />);
    await screen.findByText('Member 0');
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Member 1')).toBeTruthy();
    expect(calls('admin_players')).toHaveLength(2);
  });

  it('keeps the older pages while a player is open', async () => {
    answers.admin_players = (args) => (args.p_offset === 0 ? first() : [playerRow(100)]);
    answers.admin_player = () => EMPTY_PLAYER;
    render(<Players />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Member 100' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Back to the list' }));
    expect(screen.getByRole('button', { name: 'Member 100' })).toBeTruthy();
    expect(calls('admin_players')).toHaveLength(2);
  });
});

describe.each([
  ['Reports', Reports, 'admin_reports', 'admin_resolve_report'],
  ['Bug reports', BugReports, 'admin_bug_reports', 'admin_resolve_bug_report'],
])('%s paging', (_, Page, fn, resolveFn) => {
  const row = (id: number) => ({
    id, created_at: at(id), reporter_code: `RA-${id}`, reported_code: 'RA-B', reported_name: 'B', reason: 'name', kind: 'bug', message: `message ${id}`, note: `message ${id}`, context: null, resolved_at: null,
  });
  const first = () => Array.from({ length: 100 }, (_, i) => row(i));
  const ASK = { p_open_only: true, p_with_bots: false, p_before_at: null, p_before_id: null, p_limit: 100 };

  it('asks for "Older" with the time string and the id as a string, and starts over for bots', async () => {
    answers[fn] = (args) => (args.p_before_at === null ? first() : [row(100)]);
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    expect(await screen.findByText('message 100')).toBeTruthy();
    expect(calls(fn)).toEqual([ASK, { ...ASK, p_before_at: at(99), p_before_id: '99' }]);
    expect(screen.queryByRole('button', { name: 'Older' })).toBeNull();
    fireEvent.click(screen.getByLabelText('Include bots'));
    await vi.waitFor(() => expect(calls(fn).at(-1)).toEqual({ ...ASK, p_with_bots: true }));
    await screen.findByText('message 0');
    expect(screen.queryByText('message 100')).toBeNull();
  });

  it('forgets a pending "Older" request when a filter changes: no error from it, and the new list can page', async () => {
    let fail: (e: Error) => void = () => {};
    answers[fn] = (args) => {
      if (args.p_before_at === null) return first();
      return args.p_with_bots ? [row(100)] : new Promise((_, reject) => (fail = reject));
    };
    render(<Page />);
    fireEvent.click(await screen.findByText('Older', { selector: 'button' }));
    fireEvent.click(screen.getByLabelText('Include bots'));
    await vi.waitFor(() => expect(calls(fn)).toHaveLength(3));
    fireEvent.click(await screen.findByText('Older', { selector: 'button' }));
    expect(await screen.findByText('message 100')).toBeTruthy();
    await act(async () => fail(new Error('old request failed')));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('message 100')).toBeTruthy();
  });

  it('keeps every row until the reload after a resolve arrives, then starts from the first page', async () => {
    let arrive: (v: unknown) => void = () => {};
    let firsts = 0;
    answers[fn] = (args) => {
      if (args.p_before_at !== null) return [row(100)];
      return firsts++ === 0 ? first() : new Promise((resolve) => (arrive = resolve));
    };
    answers[resolveFn] = () => null;
    await settle(() => render(<Page />));
    await press('Older');
    expect(screen.getByText('message 100')).toBeTruthy();
    await press('Resolve');
    expect(calls(fn)).toHaveLength(3); // the reload is on its way
    expect(screen.getByText('message 100')).toBeTruthy();
    await settle(() => arrive(first()));
    expect(screen.queryByText('message 100')).toBeNull();
    expect(screen.getByText('Older', { selector: 'button' })).toBeTruthy();
  });
});

describe('Purchases', () => {
  const tx = { created_at: '2026-12-22T00:00:00+00:00', updated_at: null, player: ID, short_code: 'RA-TEST', email: null, product_id: 'pass', order_id: '=1', state: 'active', expires_at: null };

  beforeEach(() => {
    answers.admin_transactions = () => [tx];
    answers.admin_grants = () => [{ at: tx.created_at, id: '1', player: ID, name: 'Grantee', item: null, amount: 50, source: 'admin', note: EVIL }];
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  const grant = (i: number) => ({ at: at(i), id: `g${i}`, player: ID, name: `Grantee ${i}`, item: null, amount: -5, source: 'tournament', note: null });
  const GRANTS = { p_with_bots: false, p_before_at: null, p_before_id: null, p_limit: 100 };

  it('lists every grant from the grant list, pages it, and leaves bots out until asked', async () => {
    answers.admin_grants = (args) => (args.p_before_at === null ? Array.from({ length: 100 }, (_, i) => grant(i)) : [grant(100)]);
    render(<Purchases />);
    const grants = within(await screen.findByRole('region', { name: 'Grants' }));
    fireEvent.click(await grants.findByRole('button', { name: 'Older' }));
    expect(await grants.findByText('Grantee 100')).toBeTruthy();
    expect(grants.getAllByText('tournament')).toHaveLength(101);
    expect(calls('admin_grants')).toEqual([GRANTS, { ...GRANTS, p_before_at: at(99), p_before_id: 'g99' }]);
    expect(calls('admin_audit_log')).toEqual([]);
    fireEvent.click(grants.getByLabelText('Include bots'));
    await vi.waitFor(() => expect(calls('admin_grants').at(-1)).toEqual({ ...GRANTS, p_with_bots: true }));
  });

  it('pages the transactions by offset, drops a repeat, and puts every loaded row in the CSV', async () => {
    const many = (n: number) => ({ ...tx, created_at: at(n), order_id: `order-${n}` });
    answers.admin_transactions = (args) => (args.p_offset === 0 ? Array.from({ length: 1000 }, (_, i) => many(i)) : [many(999), many(1000)]);
    await settle(() => render(<Purchases />));
    expect(screen.getByText(/CSV holds the 1000 rows loaded/)).toBeTruthy();
    // By text, not by role: a role query over a thousand rows takes seconds.
    await press('Older');
    expect(screen.getByText('order-1000')).toBeTruthy();
    expect(screen.queryByText(/CSV holds/)).toBeNull();
    expect(calls('admin_transactions')).toEqual([{ p_limit: 1000, p_offset: 0 }, { p_limit: 1000, p_offset: 1000 }]);
    await press('Download CSV');
    expect(calls('admin_log_export')).toEqual([{ p_kind: 'transactions', p_rows: 1001 }]);
  });

  it('shows a purchase once when its order id changed between two pages', async () => {
    const rows = Array.from({ length: 1000 }, (_, i) => ({ ...tx, created_at: at(i), order_id: `order-${i}` }));
    answers.admin_transactions = (args) => (args.p_offset === 0 ? rows : [{ ...rows[999]!, order_id: 'order-999..0' }]);
    await settle(() => render(<Purchases />));
    await press('Older');
    expect(screen.getByText('order-999..0')).toBeTruthy();
    expect(screen.queryByText('order-999')).toBeNull();
  });

  it('says what the CSV really holds when a product filter is on', async () => {
    answers.admin_transactions = () =>
      Array.from({ length: 1000 }, (_, i) => ({ ...tx, created_at: at(i), product_id: i < 3 ? 'coins' : 'pass' }));
    await settle(() => render(<Purchases />));
    fireEvent.change(screen.getByLabelText('Product'), { target: { value: 'coins' } });
    expect(screen.getByText('The CSV holds only the 3 coins rows among the 1000 loaded; load older ones to include theirs.')).toBeTruthy();
    await press('Download CSV');
    expect(calls('admin_log_export')).toEqual([{ p_kind: 'transactions', p_rows: 3 }]);
  });

  // Up to thousands of rows: redrawing them for every chart or button change is slow for the admin and the tests.
  it('does not draw the transactions again when something else on the page changes', async () => {
    let reads = 0;
    answers.admin_transactions = () => [
      {
        ...tx,
        get short_code() {
          reads += 1;
          return 'RA-TEST';
        },
      },
    ];
    await settle(() => render(<Purchases />));
    expect(screen.getByText('RA-TEST')).toBeTruthy();
    const drawn = reads;
    await settle(() => fireEvent.click(screen.getByLabelText('Include bots')));
    expect(calls('admin_grants')).toHaveLength(2);
    expect(reads).toBe(drawn);
  });

  it('logs a CSV download', async () => {
    render(<Purchases />);
    expect(await screen.findByText(EVIL)).toBeTruthy();
    await screen.findByText('pass', { selector: 'td' });
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
    await vi.waitFor(() => expect(calls('admin_log_export')).toEqual([{ p_kind: 'transactions', p_rows: 1 }]));
  });

  it('says so when the download could not be logged', async () => {
    answers.admin_log_export = () => Promise.reject(new Error('offline'));
    render(<Purchases />);
    await screen.findByText(EVIL);
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
    expect((await screen.findByRole('alert')).textContent).toBe('The CSV was downloaded, but the download could not be logged: offline');
  });
});

describe('Reports and bug reports', () => {
  it('resolves a report once for a double click', async () => {
    answers.admin_reports = () => [
      { id: 7, created_at: '2026-12-22T00:00:00+00:00', reporter_code: 'RA-A', reported: ID, reported_code: 'RA-B', reported_name: EVIL, reported_banned: false, reason: 'name', note: EVIL, open_against: 1, resolved_at: null, resolution: null },
    ];
    answers.admin_resolve_report = () => new Promise(() => {});
    render(<Reports />);
    const resolve = await screen.findByRole('button', { name: 'Resolve' });
    act(() => {
      resolve.click();
      resolve.click();
    });
    expect(calls('admin_resolve_report')).toEqual([{ p_id: 7, p_note: 'done' }]);
    expect(document.querySelector('img')).toBeNull();
  });

  it('shows a bug message and its details as text', async () => {
    answers.admin_bug_reports = () => [
      { id: 3, created_at: '2026-12-22T00:00:00+00:00', reporter: ID, reporter_code: null, reporter_name: null, reporter_email: null, kind: 'bug', message: EVIL, context: { device: EVIL, errors: [{ at: 'now', where: 'x', message: EVIL, fatal: true }, null] }, resolved_at: null, resolution: null },
    ];
    render(<BugReports />);
    fireEvent.click(await screen.findByRole('button', { name: /^Details/ }));
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByText('no profile')).toBeTruthy();
  });
});

describe('GymsEvents', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', 'America/New_York');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('reads the event times typed as India time', async () => {
    expect(new Date('2027-01-05T00:00:00Z').getTimezoneOffset()).not.toBe(-330);
    render(<GymsEvents />);
    fireEvent.click(await screen.findByRole('button', { name: 'New event' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Push-up week' } });
    fireEvent.change(screen.getByLabelText('Starts'), { target: { value: '2027-01-05T18:00' } });
    fireEvent.change(screen.getByLabelText(/^Ends/), { target: { value: '2027-01-12T18:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(calls('admin_save_tournament')).toHaveLength(1));
    expect(calls('admin_save_tournament')[0]).toMatchObject({ p_starts: '2027-01-05T12:30:00.000Z', p_ends: '2027-01-12T12:30:00.000Z', p_gym: null });
  });

  it('does not create a second gym when saving its owners failed', async () => {
    answers.admin_save_gym = () => 'new-gym';
    answers.admin_set_gym_owners = () => Promise.reject(new Error('owners failed'));
    render(<GymsEvents />);
    fireEvent.click(await screen.findByRole('button', { name: 'New gym' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Iron Temple' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/owners failed/);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(calls('admin_save_gym')).toHaveLength(2));
    expect(calls('admin_save_gym')[1]).toMatchObject({ p_id: 'new-gym', p_name: 'Iron Temple' });
  });
});

describe('PlayerTimeline', () => {
  const rows = (who: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({ at: '2026-12-20T10:00:00+00:00', kind: 'duel', summary: `${who} ${i}`, ref: null, id: `duel:${who}${i}` }));

  it('drops the first player entirely when the player changes, a pending "Older" page included', async () => {
    let arrive: (v: unknown) => void = () => {};
    answers.admin_player_timeline = (args) => {
      if (args.p_player === 'b') return rows('second', 1);
      return args.p_before_at === null ? rows('first', 100) : new Promise((resolve) => (arrive = resolve));
    };
    const view = render(<PlayerTimeline player="a" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    view.rerender(<PlayerTimeline player="b" />);
    expect(await screen.findByText('second 0')).toBeTruthy();
    await act(async () => arrive(rows('late', 1)));
    expect(screen.queryByText(/^(first|late) /)).toBeNull();
  });

  it('does not keep loaded older pages for the next player', async () => {
    answers.admin_player_timeline = (args) => {
      if (args.p_player === 'b') return rows('second', 1);
      return args.p_before_at === null ? rows('first', 100) : rows('older', 1);
    };
    const view = render(<PlayerTimeline player="a" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    await screen.findByText('older 0');
    view.rerender(<PlayerTimeline player="b" />);
    await screen.findByText('second 0');
    expect(screen.queryByText(/^(first|older) /)).toBeNull();
  });
});

describe('Grant amounts', () => {
  it.each(['5-5', '-', '--3'])('sends nothing for "%s" and says why', async (typed) => {
    answers.admin_player = () => EMPTY_PLAYER;
    render(<PlayerPage id={ID} />);
    fireEvent.change(await screen.findByLabelText(/^Dumbbells/), { target: { value: typed } });
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'prize' } });
    fireEvent.click(screen.getByRole('button', { name: 'Grant' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Dumbbells must be a whole number, such as 50 or -50.');
    expect(calls('admin_grant')).toEqual([]);
    expect((screen.getByLabelText(/^Dumbbells/) as HTMLInputElement).value).toBe(typed);
  });

  it('sends a negative amount', async () => {
    answers.admin_player = () => EMPTY_PLAYER;
    render(<PlayerPage id={ID} />);
    fireEvent.change(await screen.findByLabelText(/^Dumbbells/), { target: { value: '-50' } });
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'mistake' } });
    fireEvent.click(screen.getByRole('button', { name: 'Grant' }));
    await screen.findByText(/^Granted/);
    expect(calls('admin_grant')).toEqual([{ p_player: ID, p_coins: -50, p_item: null, p_reason: 'mistake' }]);
  });
});

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const GYM = { id: 'g1', name: 'Old Gym', address: '', city: '', state_code: 'MH', district_code: null, active: true, owners: [], members: 0 };
const EVENT = { id: 't1', gym_id: null, gym_name: null, title: 'Later', description: '', starts_at: '2099-01-01T00:00:00Z', ends_at: '2099-01-02T00:00:00Z', max_players: null, prizes: [], status: 'open', entries: 0, kind: 'event', round_hours: null };

describe('A save in flight', () => {
  it('cannot be swapped for, or lose, another gym draft', async () => {
    answers.admin_gyms = () => [GYM];
    answers.admin_save_gym = () => new Promise(() => {});
    render(<GymsEvents />);
    fireEvent.click(await screen.findByRole('button', { name: 'New gym' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Iron Temple' } });
    await vi.waitFor(() => expect(button('Save').disabled).toBe(false));
    fireEvent.click(button('Save'));
    for (const name of ['New gym', 'Edit', 'Cancel']) expect(button(name).disabled, name).toBe(true);
  });

  it('cannot be swapped for, or lose, another event draft', async () => {
    answers.admin_tournaments = () => [EVENT];
    answers.admin_save_tournament = () => new Promise(() => {});
    render(<GymsEvents />);
    await screen.findByRole('button', { name: 'Edit' });
    fireEvent.click(button('New event'));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Push-up week' } });
    fireEvent.click(button('Save'));
    for (const name of ['New event', 'Edit', 'Cancel']) expect(button(name).disabled, name).toBe(true);
  });
});

/** The first answer is `rows`; the reload after it never arrives. */
function once(rows: unknown) {
  let n = 0;
  return () => (n++ === 0 ? rows : new Promise(() => {}));
}

describe('After a change succeeded, until the reload arrives', () => {
  it('cannot unban again', async () => {
    answers.admin_player = once({ ...EMPTY_PLAYER, banned: '2026-12-20T00:00:00Z', banReason: 'video' });
    render(<PlayerPage id={ID} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Unban' }));
    await screen.findByText('Unbanned.');
    expect(button('Unban').disabled).toBe(true);
  });

  it.each([
    ['report', Reports, 'admin_reports'],
    ['bug report', BugReports, 'admin_bug_reports'],
  ])('cannot resolve a %s again', async (_, Page, fn) => {
    answers[fn] = once([{ id: 7, created_at: '2026-12-22T00:00:00Z', kind: 'bug', message: 'm', reason: 'name', context: null, resolved_at: null }]);
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resolve' }));
    await vi.waitFor(() => expect(calls(fn)).toHaveLength(2));
    await act(async () => {});
    expect(button('Resolve').disabled).toBe(true);
  });
});

describe('Limits and failures', () => {
  it('says standings are cut at 200, and shows a dash for no place', async () => {
    answers.admin_tournaments = () => [EVENT];
    answers.tournament_board = () => Array.from({ length: 200 }, (_, i) => ({ position: i === 0 ? null : i, name: 'n', short_code: `c${i}`, wins: 0 }));
    render(<GymsEvents />);
    fireEvent.click(await screen.findByRole('button', { name: 'Standings' }));
    expect(await screen.findByText('Only the first 200 are listed.')).toBeTruthy();
    expect(document.body.textContent).not.toContain('#null');
  });

  it('offers to try again when the gym pins did not load', async () => {
    let fail = true;
    answers.admin_gym_locations = () => (fail ? Promise.reject(new Error('pins failed')) : []);
    answers.admin_gyms = () => [GYM];
    render(<GymsEvents />);
    const retry = await screen.findByRole('button', { name: 'Try again' });
    fail = false;
    fireEvent.click(retry);
    await vi.waitFor(() => expect(button('Edit').disabled).toBe(false));
    expect(calls('admin_gyms')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('charts the reports of each day from the server, not from the listed rows', async () => {
    answers.admin_reports = () => [];
    answers.admin_series = () => [{ ...zeroDay('2026-12-22'), reports: 41 }];
    render(<Reports />);
    const chart = await screen.findByRole('figure', { name: /reports per day/i });
    expect(chart.querySelector('tbody tr:last-child')!.textContent).toContain('41');
    expect(screen.queryByText(/undercount/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await vi.waitFor(() => expect(calls('admin_series')).toEqual([{ p_days: 30 }, { p_days: 30 }]));
  });
});

/** The reload answers with a new object for the same row, still unchanged. */
const same = (make: () => unknown) => () => make();

describe('Latches survive a stale reload that brings new objects', () => {
  it('keeps Unban off for the same ban', async () => {
    answers.admin_player = same(() => ({ ...EMPTY_PLAYER, banned: '2026-12-20T00:00:00Z', banReason: 'video' }));
    render(<PlayerPage id={ID} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Unban' }));
    await vi.waitFor(() => expect(calls('admin_player')).toHaveLength(2));
    await act(async () => {});
    expect(button('Unban').disabled).toBe(true);
  });

  it.each([
    ['report', Reports, 'admin_reports'],
    ['bug report', BugReports, 'admin_bug_reports'],
  ])('keeps Resolve off for the same %s', async (_, Page, fn) => {
    answers[fn] = same(() => [{ id: 7, created_at: '2026-12-22T00:00:00Z', kind: 'bug', message: 'm', reason: 'name', context: null, resolved_at: null }]);
    render(<Page />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resolve' }));
    await vi.waitFor(() => expect(calls(fn)).toHaveLength(2));
    await act(async () => {});
    expect(button('Resolve').disabled).toBe(true);
  });
});

describe('Gym drafts and reloads', () => {
  const editButton = () => button('Edit');

  it.each([
    ['failed', () => Promise.reject(new Error('pins failed'))],
    ['is still on its way', () => new Promise(() => {})],
  ])('does not edit from the old pins when their reload after a save %s', async (_, second) => {
    let n = 0;
    answers.admin_gym_locations = () => (n++ === 0 ? [{ id: 'g1', lat: 1, lon: 2 }] : second());
    answers.admin_gyms = () => [GYM];
    answers.admin_save_gym = () => 'g1';
    render(<GymsEvents />);
    await vi.waitFor(() => expect(editButton().disabled).toBe(false));
    fireEvent.click(editButton());
    fireEvent.click(button('Save'));
    await screen.findByText('Saved.');
    await act(async () => {});
    expect(editButton().disabled).toBe(true);
  });

  it('does not edit from the old pins when the reply to a pin save was lost', async () => {
    let n = 0;
    answers.admin_gym_locations = () => (n++ === 0 ? [{ id: 'g1', lat: 1, lon: 2 }] : new Promise(() => {}));
    answers.admin_gyms = () => [GYM];
    answers.admin_save_gym = () => 'g1';
    answers.admin_set_gym_location = () => Promise.reject(new Error('reply lost'));
    await settle(() => render(<GymsEvents />));
    expect(editButton().disabled).toBe(false);
    fireEvent.click(editButton());
    // Everything settled before the calls are counted: the reload asks from an effect, after the message is drawn.
    await settle(() => fireEvent.click(button('Save')));
    expect(screen.getByRole('alert').textContent).toBe(
      'Gym and owners saved. The reply for the map pin was lost, so check it before trying again: reply lost',
    );
    expect(editButton().disabled).toBe(true);
    expect(button('Save').disabled).toBe(true);
    expect(calls('admin_gym_locations')).toHaveLength(2);
    expect(calls('admin_gyms')).toHaveLength(2);
  });

  it('offers to try again when the gym list did not load', async () => {
    let fail = true;
    answers.admin_gyms = () => (fail ? Promise.reject(new Error('gyms failed')) : [GYM]);
    render(<GymsEvents />);
    const retry = await screen.findByRole('button', { name: 'Try again' });
    fail = false;
    fireEvent.click(retry);
    expect(await screen.findByText('Old Gym')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it.each([
    ['New gym', 'Name', 'admin_save_gym'],
    ['New event', 'Title', 'admin_save_tournament'],
  ])('locks the fields of "%s" while it saves', async (open, label, fn) => {
    answers[fn] = () => new Promise(() => {});
    render(<GymsEvents />);
    fireEvent.click(await screen.findByRole('button', { name: open }));
    const field = screen.getByLabelText(label);
    fireEvent.change(field, { target: { value: 'Iron Temple' } });
    await vi.waitFor(() => expect(button('Save').disabled).toBe(false));
    expect(field.matches(':disabled')).toBe(false);
    fireEvent.click(button('Save'));
    expect(field.matches(':disabled')).toBe(true);
  });
});

describe('Opening a player', () => {
  // Each admin_player call is written to the audit log.
  it('asks once, also when React runs the effect twice, and again after a change', async () => {
    answers.admin_player = () => EMPTY_PLAYER;
    await settle(() => render(<PlayerPage id={ID} />, { wrapper: StrictMode }));
    expect(calls('admin_player')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText(/^Dumbbells/), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'prize' } });
    await press('Grant');
    expect(calls('admin_player')).toHaveLength(2);
  });

  it('asks once more for each "Try again"', async () => {
    let fail = true;
    answers.admin_player = () => (fail ? Promise.reject(new Error('player failed')) : EMPTY_PLAYER);
    await settle(() => render(<PlayerPage id={ID} />, { wrapper: StrictMode }));
    expect(calls('admin_player')).toHaveLength(1);
    await press('Try again');
    expect(calls('admin_player')).toHaveLength(2);
    fail = false;
    await press('Try again');
    expect(calls('admin_player')).toHaveLength(3);
    expect(screen.getByRole('region', { name: 'Profile' })).toBeTruthy();
  });
});

it('offers to try again when a player did not load', async () => {
  let fail = true;
  answers.admin_player = () => (fail ? Promise.reject(new Error('player failed')) : EMPTY_PLAYER);
  render(<PlayerPage id={ID} />);
  const retry = await screen.findByRole('button', { name: 'Try again' });
  fail = false;
  fireEvent.click(retry);
  expect(await screen.findByRole('region', { name: 'Profile' })).toBeTruthy();
});

const B = '00000000-0000-4000-8000-00000000000b';
const DUEL = '00000000-0000-4000-8000-0000000000d1';
const at = (i: number) => `2026-12-20T10:00:00.${String(900000 - i).padStart(6, '0')}+00:00`;

/** One row of admin_duels. */
const duelRow = (i: number, more: object = {}) => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  at: at(i),
  kind: 'quick',
  status: 'done',
  a: ID,
  a_name: `Asha ${i}`,
  b: B,
  b_name: 'Bilal',
  a_count: 12,
  b_count: 9,
  outcome: { [ID]: 'win', [B]: 'loss' },
  ranked: true,
  ...more,
});
const LOBBY = { challenges: [], queue: [] };

/** admin_duel: the duel is the table's row, the players and reps are camelCase. */
const rep = (player: string, seq: number, tMs: number) => ({
  player,
  seq,
  tMs,
  depthDeg: 80,
  receivedAt: new Date(Date.parse('2026-12-20T10:00:04+00:00') + tMs + 200).toISOString(),
});
const DUEL_ANSWER = {
  duel: {
    id: DUEL,
    kind: 'quick',
    status: 'done',
    a: ID,
    b: B,
    a_ready: true,
    b_ready: true,
    a_state: 'ready',
    b_state: 'ready',
    a_seen_at: null,
    b_seen_at: null,
    a_left: false,
    b_left: false,
    created_at: '2026-12-20T09:59:50+00:00',
    starts_at: '2026-12-20T10:00:04+00:00',
    ends_at: '2026-12-20T10:01:04+00:00',
    ghost_run: null,
    result: { outcome: { [ID]: 'win', [B]: 'loss' }, counted: { [ID]: 2, [B]: 1 }, dropped: { [ID]: 1, [B]: 0 }, reason: 'reps', ranked: true },
  },
  a: { id: ID, shortCode: 'RA-AAAA', name: EVIL, isBot: false },
  b: { id: B, shortCode: 'RA-BBBB', name: 'Bilal', isBot: true },
  // The second rep of the first player comes 300 ms after the first: too soon to count.
  reps: [rep(ID, 1, 1000), rep(ID, 2, 1300), rep(ID, 3, 2500), rep(B, 1, 1500)],
};

describe('Duels', () => {
  beforeEach(() => {
    answers.admin_live_lobby = () => LOBBY;
  });

  const NO_FILTER = { p_kind: null, p_status: null, p_player: null, p_from: null, p_to: null, p_with_bots: false, p_limit: 100 };

  it('asks for "Older" with the strings of the last row, and leaves bots out until asked', async () => {
    const first = Array.from({ length: 100 }, (_, i) => duelRow(i));
    answers.admin_duels = (args) => (args.p_before_at === null ? first : [duelRow(100)]);
    render(<Duels />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    expect(await screen.findByText('Asha 100')).toBeTruthy();
    expect(screen.getByText('Asha 0')).toBeTruthy();
    expect(calls('admin_duels')).toEqual([
      { ...NO_FILTER, p_before_at: null, p_before_id: null },
      { ...NO_FILTER, p_before_at: first[99]!.at, p_before_id: first[99]!.id },
    ]);
    expect(screen.queryByRole('button', { name: 'Older' })).toBeNull();
  });

  it('shows the id of a player with no name', async () => {
    answers.admin_duels = () => [duelRow(1, { a_name: null, b_name: '' })];
    render(<Duels />);
    const table = within(await screen.findByRole('region', { name: 'Duels' }));
    expect(await table.findByText(ID)).toBeTruthy();
    expect(table.getByText(B)).toBeTruthy();
  });

  it('starts from the first page when a filter changes, and drops a late answer for the old one', async () => {
    let arrive: (v: unknown) => void = () => {};
    answers.admin_duels = (args) => {
      if (args.p_with_bots) return [duelRow(7, { b_name: 'Botty' })];
      return args.p_before_at === null ? Array.from({ length: 100 }, (_, i) => duelRow(i)) : new Promise((resolve) => (arrive = resolve));
    };
    render(<Duels />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    fireEvent.click(screen.getByLabelText('Include bots'));
    expect(await screen.findByText('Botty')).toBeTruthy();
    await act(async () => arrive([duelRow(101)]));
    expect(screen.queryByText(/^Asha (0|101)$/)).toBeNull();
    expect(calls('admin_duels').at(-1)).toMatchObject({ p_with_bots: true, p_before_at: null, p_before_id: null });
  });

  it('sends the filters, the dates as India day bounds, and checks the player id first', async () => {
    render(<Duels />);
    fireEvent.change(await screen.findByLabelText('Kind'), { target: { value: 'ghost' } });
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'done' } });
    fireEvent.change(screen.getByLabelText('From day'), { target: { value: '2026-12-19' } });
    fireEvent.change(screen.getByLabelText('To day'), { target: { value: '2026-12-20' } });
    fireEvent.change(screen.getByLabelText('Player id'), { target: { value: 'RA-TEST' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByRole('alert').textContent).toContain('player id');
    fireEvent.change(screen.getByLabelText('Player id'), { target: { value: ` ${ID} ` } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await vi.waitFor(() =>
      expect(calls('admin_duels').at(-1)).toEqual({
        ...NO_FILTER,
        p_kind: 'ghost',
        p_status: 'done',
        p_player: ID,
        p_from: '2026-12-18T18:30:00.000Z',
        p_to: '2026-12-20T18:30:00.000Z',
        p_before_at: null,
        p_before_id: null,
      }),
    );
    expect(calls('admin_duels').every((a) => a?.p_player !== 'RA-TEST')).toBe(true);
  });

  it('opens a duel from the list and comes back without loading the list again', async () => {
    answers.admin_duels = () => [duelRow(1, { id: DUEL })];
    answers.admin_duel = () => DUEL_ANSWER;
    render(<Duels />);
    fireEvent.click(await screen.findByRole('button', { name: `Open duel ${DUEL}` }));
    expect(await screen.findByRole('figure', { name: 'Reps over the duel' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: `Open duel ${DUEL}` })).toBeTruthy();
    expect(calls('admin_duels')).toHaveLength(1);
  });
});

describe('Right now', () => {
  const tick = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
  let visible = 'visible';
  const show = (state: string) =>
    act(async () => {
      visible = state;
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(0);
    });
  const open = { code: 'ABC234', from: ID, to: null, createdAt: at(0), expiresAt: at(0), duelId: null, near: false };
  const queued = (name: string | null, isBot: boolean) => ({ player: B, name, rankIndex: 3, joinedAt: at(0), seenAt: at(0), isBot, botOk: false });

  beforeEach(() => {
    visible = 'visible';
    vi.useFakeTimers();
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visible as DocumentVisibilityState);
  });
  afterEach(() => vi.useRealTimers());

  it('asks every 10 s while the page is visible, keeps the last data on an error, and stops on unmount', async () => {
    let n = 0;
    answers.admin_live_lobby = () => {
      n++;
      if (n === 2) return Promise.reject(new Error('lobby failed'));
      return { challenges: [open], queue: [queued(null, false), queued('Robo', true)] };
    };
    const view = render(<Duels />);
    await tick(0);
    expect(screen.getByText('ABC234')).toBeTruthy();
    expect(screen.queryByText('Robo')).toBeNull();
    await tick(10_000);
    expect(screen.getByRole('alert').textContent).toBe('lobby failed');
    expect(screen.getByText('ABC234')).toBeTruthy();
    await tick(10_000);
    expect(n).toBe(3);
    expect(screen.queryByRole('alert')).toBeNull();
    await show('hidden');
    await tick(60_000);
    expect(n).toBe(3);
    await show('visible');
    expect(n).toBe(4);
    view.unmount();
    await tick(60_000);
    expect(n).toBe(4);
  });

  it('never has two requests out', async () => {
    answers.admin_live_lobby = () => new Promise(() => {});
    render(<Duels />);
    await tick(15_000);
    await show('hidden');
    await show('visible');
    expect(calls('admin_live_lobby')).toHaveLength(1);
  });

  it('gives up on a request that never settles, goes on asking, and ignores the late answer', async () => {
    let late: (v: unknown) => void = () => {};
    let n = 0;
    answers.admin_live_lobby = () => {
      n++;
      if (n === 2) return new Promise((resolve) => (late = resolve));
      return { challenges: [{ ...open, code: `CODE${n}` }], queue: [] };
    };
    vi.setSystemTime(new Date('2026-12-22T06:00:00Z'));
    render(<Duels />);
    await tick(0);
    const read = () => screen.getByText(/^Last read at/).textContent;
    expect(read()).toContain('11:30');
    await tick(10_000); // the second request starts
    await tick(19_000);
    expect(screen.queryByRole('alert')).toBeNull();
    await tick(1_000);
    expect(screen.getByRole('alert').textContent).toBe('The server did not answer in 20 seconds.');
    expect(screen.getByText('CODE1')).toBeTruthy();
    expect(read()).toContain('11:30');
    await tick(60_000 - 10_000);
    expect(screen.getByText(`CODE${n}`)).toBeTruthy();
    expect(n).toBeGreaterThan(2);
    expect(read()).toContain('11:31');
    await act(async () => late({ challenges: [{ ...open, code: 'LATE' }], queue: [] }));
    expect(screen.queryByText('LATE')).toBeNull();
  });

  /** A request that answers only by being aborted, as postgrest-js does. */
  const untilAborted = (signals: AbortSignal[]) => (_: Args, signal?: AbortSignal) =>
    new Promise((_, reject) => {
      signals.push(signal!);
      signal!.addEventListener('abort', () => reject(new Error('AbortError: This operation was aborted')));
    });

  it('aborts the request it gives up on, and says it gave up', async () => {
    const signals: AbortSignal[] = [];
    answers.admin_live_lobby = untilAborted(signals);
    render(<Duels />);
    await tick(19_000);
    expect(signals[0]!.aborted).toBe(false);
    await tick(1_000);
    expect(signals[0]!.aborted).toBe(true);
    expect(screen.getByRole('alert').textContent).toBe('The server did not answer in 20 seconds.');
  });

  it('aborts on unmount, and shows no error for an abort of its own', async () => {
    const signals: AbortSignal[] = [];
    answers.admin_live_lobby = untilAborted(signals);
    // Strict mode unmounts once and mounts again: the first request is aborted, a second goes out.
    const view = render(<Duels />, { wrapper: StrictMode });
    await tick(0);
    expect(signals.map((s) => s.aborted)).toEqual([true, false]);
    expect(screen.queryByRole('alert')).toBeNull();
    view.unmount();
    expect(signals[1]!.aborted).toBe(true);
  });

  it('rests while a duel is open', async () => {
    answers.admin_live_lobby = () => LOBBY;
    answers.admin_duels = () => [duelRow(1, { id: DUEL })];
    answers.admin_duel = () => DUEL_ANSWER;
    render(<Duels />);
    await tick(0);
    fireEvent.click(screen.getByRole('button', { name: `Open duel ${DUEL}` }));
    await tick(60_000);
    expect(calls('admin_live_lobby')).toHaveLength(1);
    expect(calls('admin_duel')).toHaveLength(1);
  });
});

describe('DuelPage', () => {
  const rows = () => within(screen.getByRole('figure', { name: 'Reps over the duel' })).getByRole('group').children;

  it('draws one row per player, marks the dropped rep, and shows names and the result as text', async () => {
    answers.admin_duel = () => DUEL_ANSWER;
    render(<DuelPage id={DUEL} />);
    expect(await screen.findByRole('figure', { name: 'Reps over the duel' })).toBeTruthy();
    expect(rows()).toHaveLength(2);
    expect(rows()[0]!.textContent).toContain('2 counted, 1 dropped');
    expect(rows()[1]!.textContent).toContain('1 counted, 0 dropped');
    expect(screen.queryByText(/may be wrong/)).toBeNull();
    expect(screen.getByText('The server stores only how many reps were dropped; this page works out which by the same rule.')).toBeTruthy();
    expect(screen.queryByText(/^Not judged/)).toBeNull();
    expect(section('Stored result').querySelector('pre')!.textContent).toContain('"reason": "reps"');
    expect(within(section('Reps')).getAllByRole('row')).toHaveLength(5);
    expect(document.querySelector('img')).toBeNull();
  });

  it('asks once for one opening, even when React runs effects twice', async () => {
    answers.admin_duel = () => DUEL_ANSWER;
    const view = render(<DuelPage id={DUEL} />, { wrapper: StrictMode });
    await screen.findByRole('figure', { name: 'Reps over the duel' });
    view.rerender(<DuelPage id={DUEL} />);
    await act(async () => {});
    expect(calls('admin_duel')).toEqual([{ p_id: DUEL }]);
  });

  it.each([
    ['live', null],
    ['cancelled', { cancelled: 'not_ready', notReady: [B] }],
  ])('marks nothing as counted or dropped while a %s duel has no judgement', async (status, result) => {
    answers.admin_duel = () => ({ ...DUEL_ANSWER, duel: { ...DUEL_ANSWER.duel, status, result } });
    render(<DuelPage id={DUEL} />);
    expect(await screen.findByText('Not judged: every received rep is shown.')).toBeTruthy();
    expect(screen.queryByText(/this page works out/)).toBeNull();
    const figure = screen.getByRole('figure', { name: 'Reps over the duel' });
    expect(rows()[0]!.textContent).toContain('3 received');
    expect(figure.textContent).not.toMatch(/counted|dropped/);
    const counted = within(section('Reps')).getAllByRole('row').slice(1).map((r) => r.lastChild!.textContent);
    expect(counted).toEqual(['—', '—', '—', '—']);
  });

  it('warns when its marks do not add up to the stored count, even with nothing dropped', async () => {
    // The third rep reached the server after the duel had been judged.
    answers.admin_duel = () => ({
      ...DUEL_ANSWER,
      duel: { ...DUEL_ANSWER.duel, result: { ...DUEL_ANSWER.duel.result, counted: { [ID]: 2, [B]: 1 }, dropped: { [ID]: 0, [B]: 0 } } },
    });
    render(<DuelPage id={DUEL} />);
    expect((await screen.findByRole('alert')).textContent).toContain('do not match the stored judgement (2 counted, 0 dropped)');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('copes with a waiting duel: no result, no reps, a player who is null', async () => {
    answers.admin_duel = () => ({
      duel: { ...DUEL_ANSWER.duel, status: 'waiting', result: null, starts_at: null, ends_at: null },
      a: null,
      b: null,
      reps: [],
    });
    render(<DuelPage id={DUEL} />);
    expect(await screen.findByText('No result.')).toBeTruthy();
    expect(within(section('Players')).getAllByRole('row')).toHaveLength(3);
    expect(screen.getByRole('figure', { name: 'Reps over the duel' }).textContent).toContain('No data yet');
  });

  it('copes with a cancelled duel', async () => {
    answers.admin_duel = () => ({
      ...DUEL_ANSWER,
      duel: { ...DUEL_ANSWER.duel, status: 'cancelled', result: { cancelled: 'not_ready', notReady: [B] } },
      reps: [],
    });
    render(<DuelPage id={DUEL} />);
    expect((await screen.findByText(/^Cancelled: not_ready/)).textContent).toContain('Not ready: Bilal');
  });

  it('says a ghost duel has no reps for the recording, and keeps its count', async () => {
    answers.admin_duel = () => ({
      ...DUEL_ANSWER,
      duel: { ...DUEL_ANSWER.duel, kind: 'ghost', result: { outcome: { [ID]: 'loss', [B]: 'win' }, counted: { [ID]: 3, [B]: 17 }, dropped: { [ID]: 0, [B]: 0 }, reason: 'reps', ranked: true } },
      reps: [rep(ID, 1, 1000), rep(ID, 2, 2000), rep(ID, 3, 3000)],
    });
    render(<DuelPage id={DUEL} />);
    expect(await screen.findByText(/reps are not stored with this duel/)).toBeTruthy();
    expect(within(section('Players')).getByText('17')).toBeTruthy();
    expect(rows()).toHaveLength(2);
    expect(rows()[0]!.textContent).toContain('3 counted, 0 dropped');
    expect(rows()[1]!.textContent).toContain('17 counted; reps not stored with this duel');
    expect(rows()[1]!.textContent).not.toContain('0 counted');
  });

  it('says so when the answer has no duel in it', async () => {
    answers.admin_duel = () => ({});
    render(<DuelPage id={DUEL} />);
    expect((await screen.findByRole('alert')).textContent).toBe('The server sent no duel.');
  });

  it('copes with a payload that lacks the lists', async () => {
    answers.admin_duel = () => ({ duel: { id: DUEL, kind: 'friend', status: 'live' } });
    render(<DuelPage id={DUEL} />);
    expect(await screen.findByText('No result.')).toBeTruthy();
  });
});

describe('Duel links elsewhere', () => {
  it('opens a duel from the player page without loading the player again', async () => {
    answers.admin_player = () => ({ ...EMPTY_PLAYER, duels: [{ id: DUEL, kind: 'quick', status: 'done', created_at: at(0), outcome: 'win', cancelled: null }] });
    answers.admin_duel = () => DUEL_ANSWER;
    render(<PlayerPage id={ID} />);
    fireEvent.click(await screen.findByRole('button', { name: `Open duel ${DUEL}` }));
    expect(await screen.findByRole('figure', { name: 'Reps over the duel' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('region', { name: 'Profile' })).toBeTruthy();
    expect(calls('admin_player')).toHaveLength(1);
  });

  it('opens a duel from a knockout match', async () => {
    answers.admin_tournaments = () => [{ ...EVENT, kind: 'bracket', round_hours: 24 }];
    answers.admin_bracket_matches = () => [
      { round: 1, slot: 1, a: ID, a_name: 'Asha', b: B, b_name: 'Bilal', a_seed: 1, b_seed: 2, window_ends: at(0), a_here_at: null, b_here_at: null, duel_id: DUEL, winner: ID, winner_name: 'Asha', how: 'duel' },
    ];
    answers.admin_duel = () => DUEL_ANSWER;
    render(<GymsEvents />);
    fireEvent.click(await screen.findByRole('button', { name: 'Matches' }));
    fireEvent.click(await screen.findByRole('button', { name: `Open duel ${DUEL}` }));
    expect(await screen.findByRole('figure', { name: 'Reps over the duel' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Hide matches' })).toBeTruthy();
  });
});

const CONFIG = {
  seasonRules: [{ season: 's1', starts: '2026-12-25', ends: '2027-01-31', daily: 6, maxDays: 30 }],
  softResetRules: [{ rank: 'GOD', sub: 1, toRank: 'BEAST', toSub: 1 }],
  achievementRules: [{ id: 'first_set', dumbbells: 25 }],
  seasonPrizes: [{ rank: 'ACE', dumbbells: 100 }],
  regions: [{ code: 'MH-PUNE', kind: 'district', stateCode: 'MH', name: 'Pune' }],
  walletConvertAllowed: [{ player: ID, name: EVIL }],
  blockedWordCount: 403,
};

describe('Config', () => {
  it('shows the blocked-word count only, and the rules', async () => {
    answers.admin_config = () => ({ ...CONFIG, blockedWords: ['secretword'] });
    render(<Config />);
    expect((await screen.findByText(/blocked words/i, { selector: 'p' })).textContent).toContain('403');
    expect(document.body.textContent).not.toContain('secretword');
    for (const text of ['s1', 'first_set', 'MH-PUNE', 'Pune', EVIL]) expect(screen.getByText(text), text).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('Social', () => {
  it('shows who asked, pages with the joined ids, sends no state for "all", and charts the server count', async () => {
    const friend = (i: number) => ({ at: at(i), id: `${ID}:${i}`, low: ID, low_name: 'Asha', high: B, high_name: `Friend ${i}`, requested_by: B, accepted_at: null });
    answers.admin_series = () => [{ ...zeroDay('2026-12-22'), friendRequests: 37 }];
    answers.admin_friendships = (args) => (args.p_before_at === null ? Array.from({ length: 100 }, (_, i) => friend(i)) : [friend(100)]);
    answers.admin_blocks = () => [{ at: at(0), id: `${ID}:${B}`, blocker: ID, blocker_name: EVIL, blocked: B, blocked_name: null }];
    render(<Social />);
    fireEvent.click(await screen.findByRole('button', { name: 'Older' }));
    await vi.waitFor(() => expect(calls('admin_friendships')).toHaveLength(2));
    expect(calls('admin_friendships')).toEqual([
      { p_state: null, p_with_bots: false, p_before_at: null, p_before_id: null, p_limit: 100 },
      { p_state: null, p_with_bots: false, p_before_at: at(99), p_before_id: `${ID}:99`, p_limit: 100 },
    ]);
    expect(calls('admin_blocks')).toEqual([{ p_with_bots: false, p_before_at: null, p_before_id: null, p_limit: 100 }]);
    expect(await screen.findByText(EVIL)).toBeTruthy();
    expect(screen.getByRole('figure', { name: /^Friend requests per day/ }).textContent).toContain('37');
    expect(calls('admin_series')).toEqual([{ p_days: 30 }]);
  });
});

describe('Economy', () => {
  it('charts the server days by kind, lists the catalogue, and pages balances by offset without repeats', async () => {
    answers.admin_series = () => [{ ...zeroDay('2026-12-22'), earned: 40, spent: 15, earnedByKind: { quest_week: 40 }, spentByKind: { buy: 15 } }];
    answers.admin_shop_items = () => [
      { itemId: 'paint_hair_ice', price: 300, sku: null, active: true },
      { itemId: 'outfit_gold', price: null, sku: 'gold_pack', active: false },
    ];
    const wallet = (i: number) => ({ player: `p${i}`, name: `Holder ${i}`, balance: 1000 - i, last_claim_at: null });
    // A balance changed between the pages: the last holder of the first page comes again.
    answers.admin_wallets = (args) => (args.p_offset === 0 ? Array.from({ length: 100 }, (_, i) => wallet(i)) : [wallet(99), wallet(100)]);
    render(<Economy />);
    const spent = await screen.findByRole('figure', { name: /^Spent per day by kind/ });
    expect(spent.querySelector('tbody tr:last-child')!.textContent).toContain('15');
    expect(screen.getByRole('figure', { name: /^Earned per day by kind/ }).querySelector('tbody tr:last-child')!.textContent).toContain('40');
    expect(await within(section('Shop catalogue')).findByText('paint_hair_ice')).toBeTruthy();
    expect(within(section('Shop catalogue')).getByText('gold_pack')).toBeTruthy();
    const balances = within(section('Balances'));
    fireEvent.click(await balances.findByRole('button', { name: 'More' }));
    expect(await balances.findByText('Holder 100')).toBeTruthy();
    expect(balances.getAllByText('Holder 99')).toHaveLength(1);
    expect(calls('admin_wallets')).toEqual([
      { p_order: 'balance', p_with_bots: false, p_offset: 0, p_limit: 100 },
      { p_order: 'balance', p_with_bots: false, p_offset: 100, p_limit: 100 },
    ]);
    expect(calls('admin_owned_items')).toEqual([{ p_player: null, p_with_bots: false, p_before_at: null, p_before_id: null, p_limit: 100 }]);
    fireEvent.change(screen.getByLabelText('Kind'), { target: { value: 'buy' } });
    await vi.waitFor(() => expect(calls('admin_wallet_entries').at(-1)).toMatchObject({ p_kind: 'buy', p_player: null }));
  });
});

describe('Seasons', () => {
  it('lists every rank in a fixed order, the board, and the results of the season picked', async () => {
    answers.admin_seasons = () => [{ id: 's1', startsAt: at(0), endsAt: at(0), closedAt: null, players: 2, prizesPaid: 300 }];
    answers.admin_rank_distribution = () => [{ rank: 'GOD', players: 1 }, { rank: 'ROOKIE', players: 4 }];
    answers.admin_ranked_board = () => [{ player: ID, name: EVIL, rank_index: 4, ranked_games: 9, state: { rank: 'ACE', sub: 2, stars: 1 }, updated_at: at(0) }];
    answers.admin_season_results = () => [{ player: B, name: 'Bilal', high: { rank: 'PRO', sub: 1, stars: 0 }, position: null, prize: 100 }];
    render(<Seasons />);
    const dist = await screen.findByRole('region', { name: /^Rank distribution/ });
    const ranks = (await within(dist).findAllByRole('row')).slice(1).map((r) => r.firstChild!.textContent);
    expect(ranks).toEqual(['ROOKIE', 'ACE', 'PRO', 'BEAST', 'PRIME', 'GOD']);
    expect(await screen.findByText('ACE II ★1')).toBeTruthy();
    expect(calls('admin_season_results')).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Results of s1' }));
    expect(await screen.findByText('Bilal')).toBeTruthy();
    expect(calls('admin_season_results')).toEqual([{ p_season: 's1', p_with_bots: false, p_offset: 0, p_limit: 100 }]);
  });
});

describe('Ghosts', () => {
  it('shows the opt-in count and the runs', async () => {
    answers.admin_ghost_optins = () => 7;
    answers.admin_ghost_runs = () => [{ at: at(0), id: 'g', owner: ID, name: EVIL, rank_index: 4, reps: 22 }];
    render(<Ghosts />);
    expect((await screen.findByText(/share their runs/)).textContent).toContain('7');
    expect(await screen.findByText('22')).toBeTruthy();
    expect(calls('admin_ghost_runs')).toEqual([{ p_with_bots: false, p_before_at: null, p_before_id: null, p_limit: 100 }]);
  });
});

const sub = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const errorRow = (i: number, source: string, more: object = {}) => ({
  at: at(i), id: String(i), source, code: 500, message: `failure ${i}`, detail: { duelId: DUEL }, ...more,
});

describe('Logs: server errors', () => {
  const TWICE = "A failure can appear twice: once from the function and once from the minute job's copy.";

  it('shows both sources, the line about doubles, and error text as text', async () => {
    answers.admin_server_errors = () => [errorRow(1, 'finish-duel', { message: EVIL }), errorRow(2, 'minute job → function', { code: null })];
    render(<Logs />);
    sub('Server errors');
    const list = within(await screen.findByRole('region', { name: 'Errors' }));
    expect(await list.findByText(EVIL)).toBeTruthy();
    for (const source of ['finish-duel', 'minute job → function']) expect(list.getByRole('cell', { name: source }), source).toBeTruthy();
    expect(screen.getByText(TWICE)).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('pre')!.textContent).toContain('"duelId"');
    expect(calls('admin_server_errors')).toEqual([{ p_source: null, p_before_at: null, p_before_id: null, p_limit: 100 }]);
  });

  it('keeps the known sources in one order, adds an unknown one, and filters by source', async () => {
    answers.admin_error_series = () => [
      { day: '2026-12-21', source: 'new-thing', n: 9 },
      { day: '2026-12-21', source: 'verify-purchase', n: 2 },
    ];
    render(<Logs />);
    sub('Server errors');
    const chart = await screen.findByRole('figure', { name: /^Server errors per day by source/ });
    await vi.waitFor(() =>
      expect([...chart.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
        'finish-duel', 'verify-purchase', 'minute job → function', 'new-thing',
      ]),
    );
    expect(chart.querySelectorAll('tbody tr')).toHaveLength(30);
    fireEvent.change(screen.getByLabelText('Source'), { target: { value: 'new-thing' } });
    await vi.waitFor(() => expect(calls('admin_server_errors').at(-1)).toMatchObject({ p_source: 'new-thing', p_before_at: null }));
    expect(calls('admin_error_series')).toEqual([{ p_days: 90 }]);
  });

  it('offers a source last seen 31 to 90 days ago, and charts only the last 30 days', async () => {
    const ago = (days: number) => istDay(Date.now() - days * 86_400_000)!;
    answers.admin_error_series = () => [
      { day: ago(60), source: 'old-thing', n: 4 },
      { day: ago(29), source: 'edge-thing', n: 2 },
    ];
    render(<Logs />);
    sub('Server errors');
    const chart = await screen.findByRole('figure', { name: /^Server errors per day by source/ });
    await vi.waitFor(() => expect([...chart.querySelectorAll('li')].map((li) => li.textContent)).toContain('edge-thing'));
    expect(chart.textContent).not.toContain('old-thing');
    expect(within(screen.getByLabelText('Source')).getByRole('option', { name: 'old-thing' })).toBeTruthy();
  });

  it('lists failed cron runs, and says so when there are none', async () => {
    let runs: object[] = [];
    answers.admin_cron_failures = () => runs;
    render(<Logs />);
    sub('Server errors');
    expect(await screen.findByText('No failed cron runs.')).toBeTruthy();
    runs = [{ runId: 4, jobName: 'sweep', status: 'failed', message: EVIL, startedAt: at(0) }];
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByRole('cell', { name: 'sweep' })).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    expect(calls('admin_cron_failures')[0]).toEqual({ p_limit: 50 });
  });
});

describe('Logs: admin activity', () => {
  const entry = (i: number, more: object = {}) => ({
    at: at(i), id: String(1000 - i), actor: B, actor_email: null, action: 'ban', target: `target ${i}`, detail: { reason: `reason ${i}` }, ...more,
  });
  const ASK = { p_action: null, p_from: null, p_to: null, p_before_at: null, p_before_id: null, p_limit: 100 };

  it('always sends the action, and pages with the exact strings of the last row', async () => {
    answers.admin_audit_log = (args) => (args.p_before_at === null ? Array.from({ length: 100 }, (_, i) => entry(i)) : [entry(100)]);
    render(<Logs />);
    fireEvent.click(await screen.findByText('Older', { selector: 'button' }));
    expect(await screen.findByText('target 100')).toBeTruthy();
    expect(calls('admin_audit_log')).toEqual([ASK, { ...ASK, p_before_at: at(99), p_before_id: '901' }]);
  });

  it('filters by action and India days, from the first page, and drops a late answer', async () => {
    let arrive: (v: unknown) => void = () => {};
    answers.admin_audit_log = (args) => (args.p_action === null && args.p_from === null ? new Promise((resolve) => (arrive = resolve)) : [entry(1, { detail: {} })]);
    render(<Logs />);
    fireEvent.change(await screen.findByLabelText('Action'), { target: { value: 'export' } });
    fireEvent.change(screen.getByLabelText('From day'), { target: { value: '2026-12-19' } });
    fireEvent.change(screen.getByLabelText('To day'), { target: { value: '2026-12-20' } });
    await vi.waitFor(() =>
      expect(calls('admin_audit_log').at(-1)).toEqual({ ...ASK, p_action: 'export', p_from: '2026-12-18T18:30:00.000Z', p_to: '2026-12-20T18:30:00.000Z' }),
    );
    expect(await screen.findByText('target 1')).toBeTruthy();
    await act(async () => arrive([entry(2)]));
    expect(screen.queryByText('target 2')).toBeNull();
  });

  it('shows who, what, the target and the detail as text, and charts every action type', async () => {
    answers.admin_audit_log = () => [entry(1, { actor_email: 'the admin', target: EVIL, detail: { note: EVIL } })];
    answers.admin_audit_series = () => [{ day: '2026-12-21', action: 'something_new', n: 3 }];
    render(<Logs />);
    const list = within(await screen.findByRole('region', { name: 'Actions' }));
    expect(await list.findByRole('cell', { name: 'the admin' })).toBeTruthy();
    expect(list.getByRole('cell', { name: 'ban' })).toBeTruthy();
    expect(list.getByRole('cell', { name: EVIL })).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    const chart = screen.getByRole('figure', { name: /^Admin actions per day by type/ });
    await vi.waitFor(() => expect(chart.querySelector('thead')!.textContent).toContain('something_new'));
    expect(chart.querySelector('thead')!.textContent).toContain('view_player');
    expect(within(screen.getByLabelText('Action')).getByRole('option', { name: 'something_new' })).toBeTruthy();
    expect(calls('admin_audit_series')).toEqual([{ p_days: 30 }]);
  });
});

describe('Logs: player timeline', () => {
  it('asks for nothing until a search, then shows the picked player timeline and chart', async () => {
    answers.admin_players = () => [playerRow(1, { id: ID, name: EVIL })];
    answers.admin_player_timeline = () => [{ at: '2026-12-20T10:00:00+00:00', kind: 'duel', summary: 'quick duel vs B, done', ref: null, id: 'duel:1' }];
    render(<Logs />);
    sub('Player timeline');
    expect(calls('admin_players')).toEqual([]);
    fireEvent.change(screen.getByLabelText(/^Search/), { target: { value: 'Asha' } });
    sub('Search');
    fireEvent.click(await screen.findByRole('button', { name: EVIL }));
    expect(await screen.findByText('quick duel vs B, done')).toBeTruthy();
    expect(screen.getByRole('figure', { name: /^Events per day/ })).toBeTruthy();
    expect(calls('admin_players')).toEqual([{ p_query: 'Asha', p_with_bots: false, p_offset: 0, p_limit: 100 }]);
    // Opening a timeline is not opening the player page, which is audited.
    expect(calls('admin_player')).toEqual([]);
    sub('Back to the search');
    expect(screen.getByRole('button', { name: EVIL })).toBeTruthy();
  });
});

/** What the server refusing looks like; a lost reply has no HTTP status (or 0). */
const refused = (message: string) => () => Promise.reject(Object.assign(new Error(message), { status: 400 }));
const lost = () => Promise.reject(Object.assign(new Error('Failed to fetch'), { status: 0, code: '' }));
// PostgREST answers most of the database's own P0 errors with 500: the code says it was the database.
const raised = (message: string) => () => Promise.reject(Object.assign(new Error(message), { status: 500, code: 'P0002' }));
const gateway = () => Promise.reject(Object.assign(new Error('Bad gateway'), { status: 502 }));

describe('A grant', () => {
  const fill = async (coins: string, item: string) => {
    await settle(() => render(<PlayerPage id={ID} />));
    fireEvent.change(screen.getByLabelText(/^Dumbbells/), { target: { value: coins } });
    fireEvent.change(screen.getByLabelText(/^Shop item id/), { target: { value: item } });
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'prize' } });
  };
  const named = { ...EMPTY_PLAYER, name: 'Asha' };

  it.each([
    ['50', '', 'Grant 50 dumbbells to Asha?'],
    ['-50', '', 'Take 50 dumbbells from Asha?'],
    ['', 'paint_hair_ice', 'Grant item paint_hair_ice to Asha?'],
    ['50', 'paint_hair_ice', 'Grant 50 dumbbells and item paint_hair_ice to Asha?'],
    ['-50', 'paint_hair_ice', 'Take 50 dumbbells from Asha and grant item paint_hair_ice?'],
  ])('asks first (%s, %s), and sends nothing when refused', async (coins, item, question) => {
    const ask = vi.fn(() => false);
    vi.stubGlobal('confirm', ask);
    answers.admin_player = () => named;
    await fill(coins, item);
    await press('Grant');
    expect(ask.mock.calls).toEqual([[question]]);
    expect(calls('admin_grant')).toEqual([]);
    expect(screen.queryByText(/^Granted/)).toBeNull();
    expect((screen.getByLabelText('Reason') as HTMLInputElement).value).toBe('prize');
  });

  it('that lost its reply says it may have gone through, and reloads the grants', async () => {
    answers.admin_player = () => named;
    answers.admin_grant = lost;
    await fill('50', '');
    await press('Grant');
    expect(screen.getByRole('alert').textContent).toBe(
      'The reply was lost, so the grant may have gone through. Check the Grants list before trying again. (Failed to fetch)',
    );
    expect(calls('admin_player')).toHaveLength(2);
    expect((screen.getByLabelText(/^Dumbbells/) as HTMLInputElement).value).toBe('50');
  });

  it.each([
    ['a 400', refused('bad item id'), 'bad item id'],
    ['a 500 with a database code', raised('no_player'), 'no_player'],
  ])('that the server refused with %s says only why, and reloads nothing', async (_, answer, why) => {
    answers.admin_player = () => named;
    answers.admin_grant = answer;
    await fill('50', '');
    await press('Grant');
    expect(screen.getByRole('alert').textContent).toBe(why);
    expect(calls('admin_player')).toHaveLength(1);
  });

  it('answered by a gateway with no code may have gone through', async () => {
    answers.admin_player = () => named;
    answers.admin_grant = gateway;
    await fill('50', '');
    await press('Grant');
    expect(screen.getByRole('alert').textContent).toMatch(/^The reply was lost, so the grant may have gone through/);
  });
});

describe('A gym save that stops part way', () => {
  const create = async () => {
    await settle(() => render(<GymsEvents />));
    await press('New gym');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Iron Temple' } });
    await press('Save');
  };
  beforeEach(() => {
    answers.admin_save_gym = () => 'g1';
  });
  const alert_ = () => screen.getByRole('alert').textContent;
  const reloaded = () => {
    expect(calls('admin_gyms')).toHaveLength(2);
    expect(calls('admin_gym_locations')).toHaveLength(2);
  };

  it.each([
    ['admin_set_gym_owners', refused('no_gym'), 'Gym saved, owners and map pin not: no_gym'],
    ['admin_set_gym_owners', lost, 'Gym saved. The reply for the owners was lost, so check them before trying again; the map pin was not saved: Failed to fetch'],
    ['admin_set_gym_location', refused('bad_pin'), 'Gym and owners saved, map pin not: bad_pin'],
    ['admin_set_gym_location', lost, 'Gym and owners saved. The reply for the map pin was lost, so check it before trying again: Failed to fetch'],
    ['admin_save_gym', refused('bad_district'), 'bad_district'],
    ['admin_set_gym_owners', raised('no_gym'), 'Gym saved, owners and map pin not: no_gym'],
    ['admin_set_gym_location', gateway, 'Gym and owners saved. The reply for the map pin was lost, so check it before trying again: Bad gateway'],
    ['admin_save_gym', lost, 'The reply was lost, so the gym may have been created. Check the list before trying again. (Failed to fetch)'],
  ])('at %s says what was saved, and reloads the list', async (fn, answer, said) => {
    answers[fn] = answer;
    await create();
    expect(alert_()).toBe(said);
    reloaded();
    expect(screen.queryByText('Saved.')).toBeNull();
  });
});

describe('Player-supplied JSON', () => {
  const HOSTILE = { toString: 1, valueOf: 1 };
  const AS_TEXT = '{"toString":1,"valueOf":1}';

  it('in a bug report context is shown as text, and the page stays', async () => {
    answers.admin_bug_reports = () => [
      {
        id: 1, created_at: '2026-12-22T00:00:00Z', reporter: ID, reporter_code: 'RA-TEST', reporter_name: 'Asha', reporter_email: null,
        kind: 'bug', message: 'broken', resolved_at: null, resolution: null,
        context: { device: HOSTILE, app: HOSTILE, from: HOSTILE, ram: null, errors: [{ at: HOSTILE, where: HOSTILE, message: HOSTILE, fatal: HOSTILE }] },
      },
    ];
    await settle(() => render(<BugReports />));
    expect(screen.getByText('broken')).toBeTruthy();
    await press('Details · 1 error');
    expect(document.querySelector('pre')!.textContent).toBe(`FATAL ${AS_TEXT} ${AS_TEXT}\n${AS_TEXT}`);
    expect(screen.getByText('ram').parentElement!.textContent).toBe('ram: —');
    expect(screen.getByText('device').parentElement!.textContent).toBe(`device: ${AS_TEXT}`);
  });

  it('in a duel result is shown as text', async () => {
    answers.admin_duel = () => ({
      ...DUEL_ANSWER,
      duel: {
        ...DUEL_ANSWER.duel,
        result: { outcome: { [ID]: HOSTILE }, counted: { [ID]: HOSTILE }, dropped: { [ID]: HOSTILE }, cancelled: HOSTILE, notReady: [HOSTILE] },
      },
    });
    await settle(() => render(<DuelPage id={DUEL} />));
    expect(screen.getByRole('figure', { name: 'Reps over the duel' })).toBeTruthy();
    expect(screen.getByText(/^Cancelled:/).textContent).toContain(`Cancelled: ${AS_TEXT}.`);
  });

  it('in a duel result is shown when notReady is not a list', async () => {
    answers.admin_duel = () => ({ ...DUEL_ANSWER, duel: { ...DUEL_ANSWER.duel, result: { cancelled: 'x', notReady: 'ab' } } });
    await settle(() => render(<DuelPage id={DUEL} />));
    expect(screen.getByText(/^Cancelled:/).textContent).toBe('Cancelled: x.');
  });
});

describe('Hostile JSON on the player page', () => {
  it('is shown as text in look, physique, rank and a season', async () => {
    const hostile = { toString: 1, valueOf: 1 };
    answers.admin_player = () => ({
      ...EMPTY_PLAYER,
      look: hostile,
      physique: hostile,
      ranked: { rank: 'ACE', sub: hostile, stars: hostile },
      seasons: [{ season: 's1', high: { rank: hostile }, position: null, prize: null }],
    });
    await settle(() => render(<PlayerPage id={ID} />));
    expect(screen.getByRole('region', { name: 'Season results' })).toBeTruthy();
    expect(screen.queryByText(/could not be shown/)).toBeNull();
  });
});

describe('A detail page that cannot be drawn', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // React reports what the boundary caught
  });

  it('says so for a player, and can still be left', async () => {
    answers.admin_player = () => ({ ...EMPTY_PLAYER, duels: 5 });
    const onClose = vi.fn();
    await settle(() => render(<PlayerPage id={ID} onClose={onClose} />));
    expect(screen.getByRole('alert').textContent).toMatch(/^This page could not be shown: .*map/);
    await press('Back');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('says so for a duel, keeps the page under it, and can be left', async () => {
    answers.admin_player = () => ({ ...EMPTY_PLAYER, duels: [{ id: DUEL, kind: 'quick', status: 'done', created_at: at(0), outcome: 'win', cancelled: null }] });
    answers.admin_duel = () => ({ ...DUEL_ANSWER, reps: 5 });
    await settle(() => render(<PlayerPage id={ID} />));
    await settle(() => fireEvent.click(screen.getByRole('button', { name: `Open duel ${DUEL}` })));
    expect(screen.getByRole('alert').textContent).toMatch(/^This page could not be shown: /);
    await press('Back');
    expect(screen.getByRole('region', { name: 'Profile' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
