import { useState } from 'react';

import { asText, fmtTime } from '../lib/format';
import { cursor } from '../lib/paging';
import { rpc } from '../supabase';
import { BotsSwitch, Older } from './Paged';
import { ActionMessage, Card, DataTable, GHOST, LoadState, Long, Mono, Pill } from './ui';
import { useAction } from './useAction';
import { usePaged } from './usePaged';

type BugReport = {
  id: number;
  created_at: string;
  reporter: string;
  reporter_code: string | null;
  reporter_name: string | null;
  reporter_email: string | null;
  kind: string;
  message: string;
  context: Record<string, unknown> | null;
  resolved_at: string | null;
  resolution: string | null;
};
type PhoneError = { at?: unknown; where?: unknown; message?: unknown; fatal?: unknown };

const KIND: Record<string, string> = { bug: 'Bug', idea: 'Idea', other: 'Other' };
const PHONE_KEYS = ['app', 'device', 'android', 'ram', 'screen', 'graphics', 'from'] as const;

/**
 * Bug reports players send from the app. Newest first; open only unless "Show resolved too". The phone
 * details are what the player chose to include. Resolve once handled; the note is audited.
 */
export function BugReports() {
  const [all, setAll] = useState(false);
  const [bots, setBots] = useState(false);
  const list = usePaged(
    (last: BugReport | null) =>
      rpc<BugReport[]>('admin_bug_reports', { p_open_only: !all, p_with_bots: bots, ...cursor(last && { at: last.created_at, id: String(last.id) }) }),
    [all, bots],
    { keyOf: (r) => String(r.id) },
  );
  const { data, error, reload, rows } = list;
  const [open, setOpen] = useState<number | null>(null);
  const { busy, msg, run } = useAction();
  // Ids resolved here: they stay off even if a reload still lists them as open.
  const [sent, setSent] = useState<ReadonlySet<number>>(new Set());

  const resolve = (r: BugReport) => {
    const note = window.prompt(`Resolve bug report #${r.id}. What was done? (optional, e.g. "fixed in 0.2.1")`, '');
    if (note === null) return;
    void run(async () => {
      await rpc('admin_resolve_bug_report', { p_id: r.id, p_note: note });
      setSent((s) => new Set(s).add(r.id));
      reload();
    });
  };

  const phone = (r: BugReport) => {
    const ctx = r.context ?? {};
    // The app sends this; anything in it that is not an error entry is skipped.
    const errors = (Array.isArray(ctx.errors) ? ctx.errors : []).filter((e): e is PhoneError => !!e && typeof e === 'object');
    return (
      <div className="min-w-40 max-w-sm text-xs wrap-anywhere text-(--ink-secondary)">
        <div>{ctx.device ? asText(ctx.device) : 'no details sent'}</div>
        {ctx.app ? <div>app {asText(ctx.app)}</div> : null}
        {ctx.from ? <div>on {asText(ctx.from)}</div> : null}
        {Object.keys(ctx).length > 0 && (
          <button type="button" className={`${GHOST} mt-1`} aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
            {open === r.id ? 'Hide' : `Details${errors.length ? ` · ${errors.length} error${errors.length > 1 ? 's' : ''}` : ''}`}
          </button>
        )}
        {open === r.id && (
          <div className="mt-2">
            {PHONE_KEYS.filter((k) => ctx[k] !== undefined).map((k) => (
              <div key={k}>
                <b>{k}</b>: {asText(ctx[k])}
              </div>
            ))}
            {errors.map((e, i) => (
              <pre key={i} className="font-mono-code mt-2 max-h-48 overflow-auto whitespace-pre-wrap">
                {`${e.fatal ? 'FATAL ' : ''}${asText(e.at ?? '')} ${asText(e.where ?? '')}\n${asText(e.message ?? '')}`}
              </pre>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Show resolved too
        </label>
        <BotsSwitch on={bots} onChange={setBots} />
        <button type="button" className={GHOST} onClick={reload}>
          Refresh
        </button>
      </div>
      <ActionMessage msg={msg} />
      <LoadState data={data} error={error} />
      {data && (
        <Card title={`Bug reports (${rows.length}${list.partial ? '+' : ''})`}>
          <DataTable
            rows={rows}
            columns={[
              ['When', (r) => <Mono>{fmtTime(r.created_at)}</Mono>],
              ['Kind', (r) => <Pill tone={r.kind === 'bug' ? 'bad' : undefined}>{KIND[r.kind] ?? r.kind}</Pill>],
              ['Message', (r) => <Long>{r.message}</Long>],
              ['Phone', phone],
              [
                'From',
                (r) => (
                  <div className="min-w-32 wrap-anywhere">
                    <b>{r.reporter_name || '—'}</b> <Mono>{r.reporter_code ?? 'no profile'}</Mono>
                    {r.reporter_email && (
                      <div>
                        <a
                          className="underline"
                          href={`mailto:${encodeURIComponent(r.reporter_email).replace('%40', '@')}?subject=${encodeURIComponent(`Your RepKnock report #${r.id}`)}`}
                        >
                          {r.reporter_email}
                        </a>
                      </div>
                    )}
                  </div>
                ),
              ],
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
            empty={all ? 'No bug reports yet.' : 'No open bug reports.'}
          />
        </Card>
      )}
      <Older list={list} />
    </div>
  );
}
