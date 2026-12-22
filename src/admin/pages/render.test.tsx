// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { rpc } from '../supabase';
import { BugReports } from './BugReports';
import { GymsEvents } from './GymsEvents';
import { Overview } from './Overview';
import { PlayerPage, PlayerTimeline } from './PlayerPage';
import { Players } from './Players';
import { Purchases } from './Purchases';
import { Reports } from './Reports';

vi.mock('../supabase', () => ({ rpc: vi.fn() }));

type Args = Record<string, unknown>;
let answers: Record<string, (args: Args) => unknown> = {};
const calls = (fn: string) => vi.mocked(rpc).mock.calls.filter(([name]) => name === fn).map(([, args]) => args);

beforeEach(() => {
  answers = {};
  vi.mocked(rpc)
    .mockReset()
    .mockImplementation(async (fn, args = {}) => (answers[fn] ? answers[fn](args) : []) as never);
  vi.stubGlobal('confirm', () => true);
  vi.stubGlobal('prompt', () => 'done');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

const zeroDay = (day: string) => ({
  day,
  newPlayers: 0,
  active: 0,
  duels: { quick: 0, ghost: 0, friend: 0, practice: 0, bracket: 0 },
  earned: 0,
  spent: 0,
  purchases: 0,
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
    const duels = screen.getByRole('figure', { name: 'Duels per day by kind' });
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

describe('Purchases', () => {
  const tx = { created_at: '2026-12-22T00:00:00+00:00', updated_at: null, player: ID, short_code: 'RA-TEST', email: null, product_id: 'pass', order_id: '=1', state: 'active', expires_at: null };

  beforeEach(() => {
    answers.admin_transactions = () => [tx];
    answers.admin_audit_log = () => [{ at: tx.created_at, id: '1', action: 'grant', target: ID, detail: { coins: 50, item: null, reason: EVIL } }];
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('lists hand grants from the audit log, and logs a CSV download', async () => {
    render(<Purchases />);
    expect(await screen.findByText(EVIL)).toBeTruthy();
    expect(calls('admin_audit_log')).toEqual([{ p_action: 'grant', p_limit: 100 }]);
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
    expect((await screen.findByRole('alert')).textContent).toBe('owners failed');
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

  it.each([
    [300, true],
    [299, false],
  ])('with %i reports, says whether the chart may undercount: %s', async (n, said) => {
    const report = (i: number) => ({ id: i, created_at: new Date().toISOString(), reason: 'name', resolved_at: null });
    answers.admin_reports = () => Array.from({ length: n }, (_, i) => report(i));
    render(<Reports />);
    await screen.findByRole('group', { name: /reports per day/i });
    expect(screen.queryByText(/may undercount earlier days/) !== null).toBe(said);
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

it('offers to try again when a player did not load', async () => {
  let fail = true;
  answers.admin_player = () => (fail ? Promise.reject(new Error('player failed')) : EMPTY_PLAYER);
  render(<PlayerPage id={ID} />);
  const retry = await screen.findByRole('button', { name: 'Try again' });
  fail = false;
  fireEvent.click(retry);
  expect(await screen.findByRole('region', { name: 'Profile' })).toBeTruthy();
});
