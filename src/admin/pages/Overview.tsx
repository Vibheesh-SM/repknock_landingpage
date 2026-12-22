import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { daySeries, today } from './days';
import { Card, DataTable, GHOST, LoadState, Muted } from './ui';

type Dash = {
  onlineNow: number;
  activeToday: number;
  active7d: number;
  players: number;
  banned: number;
  paidUsers: number;
  payersEver: number;
  duelsToday: number;
  gyms: number;
  products: { product: string; active: number; revoked: number }[];
};

type Day = {
  day: string;
  newPlayers: number;
  active: number;
  duels: Record<string, number>;
  earned: number;
  spent: number;
  purchases: number;
};

const DUEL_KINDS = ['quick', 'ghost', 'friend', 'practice', 'bracket'];
const CHARTS: { title: string; keys: string[]; values: (d: Day) => Record<string, number> }[] = [
  { title: 'New players per day', keys: ['new players'], values: (d) => ({ 'new players': d.newPlayers }) },
  { title: 'Active players per day', keys: ['active players'], values: (d) => ({ 'active players': d.active }) },
  { title: 'Duels per day by kind', keys: DUEL_KINDS, values: (d) => d.duels },
  { title: 'Purchases per day', keys: ['purchases'], values: (d) => ({ purchases: d.purchases }) },
  // Two charts, not one stack: earned and spent do not add up to anything.
  { title: 'Dumbbells earned per day', keys: ['earned'], values: (d) => ({ earned: d.earned }) },
  { title: 'Dumbbells spent per day', keys: ['spent'], values: (d) => ({ spent: d.spent }) },
];

export function Overview() {
  const [days, setDays] = useState(30);
  const dash = useLoad(() => rpc<Dash>('admin_dashboard'), []);
  const series = useLoad(() => rpc<Day[]>('admin_series', { p_days: days }), [days]);
  const reload = () => {
    dash.reload();
    series.reload();
  };

  const data = dash.data;
  const stats: [string, number, string][] = data
    ? [
        ['Online now', data.onlineNow, 'app open in the last 2 minutes'],
        ['Active today', data.activeToday, 'since midnight'],
        ['Active 7 days', data.active7d, ''],
        ['Players', data.players, 'signed-in, not bots'],
        ['Paid users', data.paidUsers, 'an active purchase or subscription'],
        ['Ever paid', data.payersEver, ''],
        ['Duels today', data.duelsToday, 'all but practice'],
        ['Partner gyms', data.gyms, 'open'],
        ['Banned', data.banned, ''],
      ]
    : [];
  const rows = series.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[30, 90].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={days === n}
            className={`${GHOST} aria-pressed:border-(--accent-orange) aria-pressed:text-(--accent-orange)`}
            onClick={() => setDays(n)}
          >
            {n} days
          </button>
        ))}
        <button type="button" className={GHOST} onClick={reload}>
          Refresh
        </button>
      </div>
      <LoadState data={data} error={dash.error} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, n, hint]) => (
          <div key={label} className="neo-blue-card min-w-0 p-3">
            <b className="font-mono-code text-2xl">{n}</b>
            <div className="text-sm text-(--ink-secondary)">{label}</div>
            {hint ? <div className="text-xs text-(--ink-muted)">{hint}</div> : null}
          </div>
        ))}
      </div>
      <LoadState data={rows} error={series.error} />
      {rows && (
        <div className="grid gap-4 lg:grid-cols-2">
          {CHARTS.map((c) => (
            <Bars
              key={c.title}
              title={c.title}
              keys={c.keys}
              // The server's last day is its today.
              data={daySeries(
                rows.map((d) => ({ day: d.day, values: c.values(d) })),
                c.keys,
                days,
                rows.at(-1)?.day ?? today(),
              )}
            />
          ))}
        </div>
      )}
      {data && (
        <Card title="Purchases by product">
          <Muted>Purchases the server verified with Google Play. Amounts in rupees are in the Play Console; the server does not store prices.</Muted>
          <DataTable
            rows={data.products}
            columns={[
              ['Product', (p) => p.product],
              ['Active', (p) => p.active],
              ['Refunded / revoked', (p) => p.revoked],
            ]}
            empty="No purchases yet."
          />
        </Card>
      )}
    </div>
  );
}
