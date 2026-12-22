import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { fmtTime } from '../lib/format';
import { cursor } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { daySeries, today } from './days';
import { BotsSwitch, Older } from './Paged';
import { ActionMessage, Card, DataTable, GHOST, LoadState, Long, Mono, Pill } from './ui';
import { useAction } from './useAction';
import { usePaged } from './usePaged';

type Report = {
  id: number;
  created_at: string;
  reporter_code: string;
  reported: string;
  reported_code: string;
  reported_name: string;
  reported_banned: boolean;
  reason: string;
  note: string | null;
  open_against: number;
  resolved_at: string | null;
  resolution: string | null;
};

const REASON: Record<string, string> = { cheating: 'Cheating', name: 'Bad name', harassment: 'Harassment', other: 'Other' };

/** Player reports. Resolve one once it is handled; ban from the Players tab (search the player's code). */
export function Reports() {
  const [all, setAll] = useState(false);
  const [bots, setBots] = useState(false);
  const list = usePaged(
    (last: Report | null) =>
      rpc<Report[]>('admin_reports', { p_open_only: !all, p_with_bots: bots, ...cursor(last && { at: last.created_at, id: String(last.id) }) }),
    [all, bots],
    { keyOf: (r) => String(r.id) },
  );
  const { data, error, reload, rows } = list;
  const { busy, msg, run } = useAction();
  const series = useLoad(() => rpc<{ day: string; reports: number }[]>('admin_series', { p_days: 30 }), []);
  // Ids resolved here: they stay off even if a reload still lists them as open.
  const [sent, setSent] = useState<ReadonlySet<number>>(new Set());

  const resolve = (r: Report) => {
    const note = window.prompt(`Resolve report #${r.id} about ${r.reported_name || r.reported_code}. What was done? (optional)`, '');
    if (note === null) return;
    void run(async () => {
      await rpc('admin_resolve_report', { p_id: r.id, p_note: note });
      setSent((s) => new Set(s).add(r.id));
      reload();
    });
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Show resolved too
        </label>
        <BotsSwitch on={bots} onChange={setBots} />
        <button
          type="button"
          className={GHOST}
          onClick={() => {
            reload();
            series.reload();
          }}
        >
          Refresh
        </button>
      </div>
      <ActionMessage msg={msg} />
      <LoadState data={data} error={error} />
      <LoadState data={series.data} error={series.error} />
      {series.data && (
        <div>
          <Bars
            title="Reports per day, last 30 days (bots left out)"
            keys={['reports']}
            data={daySeries(
              series.data.map((d) => ({ day: d.day, values: { reports: d.reports } })),
              ['reports'],
              30,
              series.data.at(-1)?.day ?? today(),
            )}
          />
        </div>
      )}
      {data && (
        <>
          <Card title="Reports">
            <DataTable
              rows={rows}
              columns={[
                ['When', (r) => <Mono>{fmtTime(r.created_at)}</Mono>],
                [
                  'About',
                  (r) => (
                    <span className="block min-w-36">
                      <b className="wrap-anywhere">{r.reported_name || '—'}</b> <Mono>{r.reported_code}</Mono> {r.reported_banned ? <Pill tone="bad">banned</Pill> : null}
                    </span>
                  ),
                ],
                ['Reason', (r) => REASON[r.reason] ?? r.reason],
                ['Note', (r) => <Long>{r.note}</Long>],
                ['Open about them', (r) => r.open_against],
                ['From', (r) => <Mono>{r.reporter_code}</Mono>],
                [
                  '',
                  (r) =>
                    r.resolved_at ? (
                      <Long>
                        resolved {fmtTime(r.resolved_at)}
                        {r.resolution ? `: ${r.resolution}` : ''}
                      </Long>
                    ) : (
                      <button type="button" className={GHOST} disabled={busy || sent.has(r.id)} onClick={() => resolve(r)}>
                        Resolve
                      </button>
                    ),
                ],
              ]}
              empty={all ? 'No reports yet.' : 'No open reports.'}
            />
          </Card>
        </>
      )}
      <Older list={list} />
    </div>
  );
}
