import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { fmtTime, toCsv } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { daySeries, today } from './days';
import { ActionMessage, Card, DataTable, Field, GHOST, INPUT, LoadState, Long, Mono, Muted, Pill, PRIMARY } from './ui';
import { useAction } from './useAction';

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
type Grant = { at: string; id: string; target: string | null; detail: { coins?: number; item?: string | null; reason?: string } | null };

const COLUMNS = ['created_at', 'updated_at', 'short_code', 'email', 'product_id', 'order_id', 'state', 'expires_at'] as const;
const LIMIT = 1000;
const GRANTS = 100;

/** Every Play purchase the server verified, newest first (CSV for the accounts), and the hand grants. */
export function Purchases() {
  const [product, setProduct] = useState('');
  const tx = useLoad(() => rpc<Tx[]>('admin_transactions', { p_limit: LIMIT, p_offset: 0 }), []);
  // The server has no list of grants; its audit log has every grant made by hand.
  const grants = useLoad(() => rpc<Grant[]>('admin_audit_log', { p_action: 'grant', p_limit: GRANTS }), []);
  const series = useLoad(() => rpc<{ day: string; purchases: number }[]>('admin_series', { p_days: 30 }), []);
  const { busy, msg, run } = useAction();

  const rows = (tx.data ?? []).filter((t) => !product || t.product_id === product);
  const products = [...new Set((tx.data ?? []).map((t) => t.product_id))].sort();
  const reload = () => {
    tx.reload();
    grants.reload();
    series.reload();
  };
  const download = () =>
    void run(async () => {
      const blob = new Blob([toCsv(rows, COLUMNS)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `repknock-transactions-${today()}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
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
            {tx.data.length >= LIMIT && <Muted>Only the newest {LIMIT} are listed, and are in the CSV.</Muted>}
          </>
        )}
      </Card>
      <Card title="Grants made by hand">
        <LoadState data={grants.data} error={grants.error} />
        {grants.data && (
          <DataTable
            rows={grants.data}
            columns={[
              ['When', (g) => <Mono>{fmtTime(g.at)}</Mono>],
              ['Player id', (g) => <Mono>{g.target ?? '—'}</Mono>],
              ['Dumbbells', (g) => g.detail?.coins ?? 0],
              ['Item', (g) => g.detail?.item ?? ''],
              ['Reason', (g) => <Long>{g.detail?.reason}</Long>],
            ]}
            empty="No grants yet."
            cap={GRANTS}
          />
        )}
        <Muted>Event and season prizes are not listed here; they show on each player's page.</Muted>
      </Card>
    </div>
  );
}
