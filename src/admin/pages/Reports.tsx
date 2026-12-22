import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { fmtTime, istDay } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { countByDay, daySeries, today } from './days';
import { ActionMessage, Card, DataTable, GHOST, LoadState, Long, Mono, Muted, Pill } from './ui';
import { useAction } from './useAction';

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
const LIMIT = 300;

/** Player reports. Resolve one once it is handled; ban from the Players tab (search the player's code). */
export function Reports() {
  const [all, setAll] = useState(false);
  const { data, error, reload } = useLoad(() => rpc<Report[]>('admin_reports', { p_open_only: !all, p_limit: LIMIT }), [all]);
  const { busy, msg, run } = useAction();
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
  const perDay = countByDay(
    data ?? [],
    (r) => r.created_at,
    () => 'reports',
  );

  const days = daySeries(perDay, ['reports'], 30, today());
  // Newest first and capped: if the oldest listed is inside the chart, earlier days may be missing some.
  const oldest = istDay(data?.at(-1)?.created_at ?? '');
  const cut = (data?.length ?? 0) >= LIMIT && oldest !== null && oldest >= days[0]!.day;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Show resolved too
        </label>
        <button type="button" className={GHOST} onClick={reload}>
          Refresh
        </button>
      </div>
      <ActionMessage msg={msg} />
      <LoadState data={data} error={error} />
      {data && (
        <>
          <div>
            <Bars
              title={`${all ? 'Reports' : 'Open reports'} per day, last 30 days`}
              keys={['reports']}
              data={days}
            />
          </div>
          {cut && <Muted>The chart counts only the reports listed below, so it may undercount earlier days.</Muted>}
          <Card title="Reports">
            <DataTable
              rows={data}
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
              cap={LIMIT}
            />
          </Card>
        </>
      )}
    </div>
  );
}
