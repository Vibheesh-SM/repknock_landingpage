/** Dumbbells: earned and spent, the ledger, balances, owned items and what the shop sells. */
import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { fmtTime } from '../lib/format';
import { cursor, offset } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { daySeries, today } from './days';
import { BotsSwitch, Choice, PagedList, PlayerFilter } from './Paged';
import { Card, DataTable, GHOST, LoadState, Long, Mono, Muted } from './ui';

type Day = { day: string; earnedByKind: Record<string, number>; spentByKind: Record<string, number> };
type Entry = { at: string; id: string; player: string; name: string | null; source: string; kind: string; delta: number };
type Wallet = { player: string; name: string | null; balance: number; last_claim_at: string | null };
type Owned = { at: string; id: string; player: string; name: string | null; item_id: string; source: string };
type Item = { itemId: string; price: number | null; sku: string | null; active: boolean };

/**
 * Every ledger kind, in a fixed order per chart so a kind keeps its colour. The first five are the ones
 * that usually move in that direction; the rest are folded into "All others".
 */
const EARNED = ['earn', 'quest_week', 'achievement', 'pass', 'season', 'tournament', 'paid', 'admin', 'convert', 'refund', 'buy', 'gift', 'vip'];
const SPENT = ['buy', 'refund', 'admin', 'earn', 'quest_week', 'achievement', 'pass', 'season', 'tournament', 'paid', 'convert'];

export function Economy() {
  const [bots, setBots] = useState(false);
  const [kind, setKind] = useState('');
  const [player, setPlayer] = useState<string | null>(null);
  const [order, setOrder] = useState('balance');
  const [n, setN] = useState(0);
  const series = useLoad(() => rpc<Day[]>('admin_series', { p_days: 30 }), []);
  const shop = useLoad(() => rpc<Item[]>('admin_shop_items'), []);
  const when = (t: string | null) => <Mono>{fmtTime(t)}</Mono>;
  const refresh = () => {
    setN(n + 1);
    series.reload();
    shop.reload();
  };
  const chart = (title: string, keys: string[], pick: (d: Day) => Record<string, number> | undefined, rows: Day[]) => (
    <Bars
      title={title}
      keys={keys}
      data={daySeries(
        rows.map((d) => ({ day: d.day, values: pick(d) ?? {} })),
        keys,
        30,
        rows.at(-1)?.day ?? today(),
      )}
    />
  );

  return (
    <div className="space-y-4">
      <LoadState data={series.data} error={series.error} />
      {series.data && (
        <div className="grid gap-4 lg:grid-cols-2">
          {chart('Earned per day by kind, last 30 days (bots left out)', EARNED, (d) => d.earnedByKind, series.data)}
          {chart('Spent per day by kind, last 30 days (bots left out)', SPENT, (d) => d.spentByKind, series.data)}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <PlayerFilter onApply={setPlayer} />
        <BotsSwitch on={bots} onChange={setBots} />
        <button type="button" className={GHOST} onClick={refresh}>
          Refresh
        </button>
      </div>
      <Card title="Ledger">
        <Choice label="Kind" value={kind} options={[['', 'all'], ...EARNED.map((k) => [k, k] as [string, string])]} onChange={setKind} />
        <PagedList
          key={JSON.stringify([kind, player, bots, n])}
          load={(last: Entry | null) =>
            rpc<Entry[]>('admin_wallet_entries', { p_kind: kind || null, p_player: player, p_with_bots: bots, ...cursor(last) })
          }
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['When', (w) => when(w.at)],
                ['Player', (w) => <Long>{w.name || w.player}</Long>],
                ['Kind', (w) => w.kind],
                ['Change', (w) => <Mono>{w.delta > 0 ? `+${w.delta}` : w.delta}</Mono>],
                ['Source', (w) => <Long>{w.source}</Long>],
              ]}
              empty="No entries."
            />
          )}
        </PagedList>
      </Card>
      <Card title="Balances">
        <Choice
          label="Order"
          value={order}
          options={[
            ['balance', 'largest balance first'],
            ['recent', 'last claim first'],
          ]}
          onChange={setOrder}
        />
        <Muted>Every wallet: the player id above does not narrow this list.</Muted>
        <PagedList
          key={JSON.stringify([order, bots, n])}
          more="More"
          keyOf={(w: Wallet) => w.player}
          load={(_, loaded) => rpc<Wallet[]>('admin_wallets', { p_order: order, p_with_bots: bots, ...offset(loaded) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['Player', (w) => <Long>{w.name || w.player}</Long>],
                ['Balance', (w) => <Mono>{w.balance}</Mono>],
                ['Last claim', (w) => when(w.last_claim_at)],
              ]}
              empty="No wallets."
            />
          )}
        </PagedList>
      </Card>
      <Card title="Owned items">
        <PagedList
          key={JSON.stringify([player, bots, n])}
          load={(last: Owned | null) => rpc<Owned[]>('admin_owned_items', { p_player: player, p_with_bots: bots, ...cursor(last) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['When', (o) => when(o.at)],
                ['Player', (o) => <Long>{o.name || o.player}</Long>],
                ['Item', (o) => o.item_id],
                ['From', (o) => o.source],
              ]}
              empty="No items."
            />
          )}
        </PagedList>
      </Card>
      <Card title="Shop catalogue">
        <LoadState data={shop.data} error={shop.error} />
        {shop.data && (
          <DataTable
            rows={shop.data}
            columns={[
              ['Item', (s) => <Mono>{s.itemId}</Mono>],
              ['Dumbbells', (s) => s.price ?? '—'],
              ['Play product', (s) => <Mono>{s.sku ?? '—'}</Mono>],
              ['On sale', (s) => (s.active ? 'yes' : 'no')],
            ]}
            empty="The catalogue is empty."
          />
        )}
      </Card>
    </div>
  );
}
