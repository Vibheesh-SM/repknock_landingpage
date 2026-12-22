import { memo, useMemo, useState } from 'react';

import { Bars } from '../charts/Bars';
import { saveCsv } from '../lib/download';
import { fmtTime, toCsv } from '../lib/format';
import { cursor, offset } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { daySeries, today } from './days';
import { BotsSwitch, Older, PagedList } from './Paged';
import { ActionMessage, Card, DataTable, Field, GHOST, INPUT, LoadState, Long, Mono, Muted, Pill, PRIMARY } from './ui';
import { useAction } from './useAction';
import { usePaged } from './usePaged';

type Tx = {
  created_at: string;
  updated_at: string;
  player: string;
  short_code: string;
  email: string | null;
  product_id: string;
  order_id: string | null;
  state: string;
  expires_at: string | null;
};
type Grant = { at: string; id: string; player: string; name: string | null; item: string | null; amount: number; source: string; note: string | null };

const COLUMNS = ['created_at', 'updated_at', 'short_code', 'email', 'product_id', 'order_id', 'state', 'expires_at'] as const;
const LIMIT = 1000;

/** Memoised: the list can hold thousands of rows, and the rest of the page changes around it. */
const Transactions = memo(function Transactions({ rows }: { rows: Tx[] }) {
  return (
    <DataTable
      rows={rows}
      columns={[
        ['When', (t) => <Mono>{fmtTime(t.created_at)}</Mono>],
        ['Player', (t) => <Mono>{t.short_code}</Mono>],
        ['Email', (t) => t.email ?? '—'],
        ['Product', (t) => t.product_id],
        ['Order', (t) => <Mono>{t.order_id ?? '—'}</Mono>],
        ['State', (t) => <Pill tone={t.state === 'active' ? undefined : 'bad'}>{t.state}</Pill>],
        ['Renews / ends', (t) => (t.expires_at ? <Mono>{fmtTime(t.expires_at)}</Mono> : '')],
      ]}
      empty="No purchases."
    />
  );
});

/** Every Play purchase the server verified, newest first (CSV for the accounts), and every grant. */
export function Purchases() {
  const [product, setProduct] = useState('');
  const [bots, setBots] = useState(false);
  const [n, setN] = useState(0);
  // The function pages by offset, 1000 rows at most; a row has no id of its own. The order id is left out
  // of the key: a renewal changes it, and the row moving between two pages must still count once.
  const tx = usePaged((_: Tx | null, loaded) => rpc<Tx[]>('admin_transactions', { ...offset(loaded), p_limit: LIMIT }), [], {
    size: LIMIT,
    keyOf: (t) => [t.created_at, t.player, t.product_id].join('|'),
  });
  const series = useLoad(() => rpc<{ day: string; purchases: number }[]>('admin_series', { p_days: 30 }), []);
  const { busy, msg, run } = useAction();

  const rows = useMemo(() => tx.rows.filter((t) => !product || t.product_id === product), [tx.rows, product]);
  const products = [...new Set(tx.rows.map((t) => t.product_id))].sort();
  const reload = () => {
    tx.reload();
    setN((x) => x + 1);
    series.reload();
  };
  const download = () =>
    void run(async () => {
      saveCsv(`repknock-transactions-${today()}.csv`, toCsv(rows, COLUMNS));
      try {
        await rpc('admin_log_export', { p_kind: 'transactions', p_rows: rows.length });
      } catch (e) {
        throw new Error(`The CSV was downloaded, but the download could not be logged: ${(e as Error).message}`);
      }
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Product">
          <select className={INPUT} value={product} onChange={(e) => setProduct(e.target.value)}>
            <option value="">All</option>
            {products.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <button type="button" className={GHOST} onClick={reload}>
          Refresh
        </button>
        <button type="button" className={PRIMARY} onClick={download} disabled={busy || rows.length === 0}>
          Download CSV
        </button>
      </div>
      <ActionMessage msg={msg} />
      <LoadState data={series.data} error={series.error} />
      {series.data && (
        <div>
          <Bars
            title="Purchases per day, last 30 days (bots left out)"
            keys={['purchases']}
            data={daySeries(
              series.data.map((d) => ({ day: d.day, values: { purchases: d.purchases } })),
              ['purchases'],
              30,
              series.data.at(-1)?.day ?? today(),
            )}
          />
        </div>
      )}
      <Card title="Transactions">
        <Muted>Prices and payouts are in the Play Console; refunds show here as revoked once Google reports them.</Muted>
        <LoadState data={tx.data} error={tx.error} />
        {tx.data && (
          <>
            <Transactions rows={rows} />
            {tx.partial && (
              <Muted>
                {product
                  ? `The CSV holds only the ${rows.length} ${product} rows among the ${tx.rows.length} loaded; load older ones to include theirs.`
                  : `The CSV holds the ${tx.rows.length} rows loaded; load older ones to include them.`}
              </Muted>
            )}
          </>
        )}
        <Older list={tx} />
      </Card>
      <Card title="Grants">
        <Muted>Hand grants, event and season prizes, and Play purchases. A negative amount was taken back.</Muted>
        <BotsSwitch on={bots} onChange={setBots} />
        <PagedList
          key={JSON.stringify([bots, n])}
          load={(last: Grant | null) => rpc<Grant[]>('admin_grants', { p_with_bots: bots, ...cursor(last) })}
          keyOf={(g) => g.id}
        >
          {(grants) => (
            <DataTable
              rows={grants}
              columns={[
                ['When', (g) => <Mono>{fmtTime(g.at)}</Mono>],
                ['Player', (g) => <Long>{g.name || g.player}</Long>],
                ['Dumbbells', (g) => <Mono>{g.amount}</Mono>],
                ['Item', (g) => g.item ?? ''],
                ['Source', (g) => g.source],
                ['Note', (g) => <Long>{g.note}</Long>],
              ]}
              empty="No grants yet."
            />
          )}
        </PagedList>
      </Card>
    </div>
  );
}
