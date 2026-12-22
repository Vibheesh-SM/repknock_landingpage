import { useState } from 'react';

import { fmtTime, rankLabel } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { PlayerPage } from './PlayerPage';
import { Card, DataTable, Field, INPUT, LINK, LoadState, Mono, Pill, PRIMARY } from './ui';

type Row = {
  id: string;
  short_code: string;
  name: string;
  email: string | null;
  state_code: string | null;
  gym: string | null;
  banned_at: string | null;
  last_seen_at: string | null;
  ranked: unknown;
  is_bot: boolean;
};

const LIMIT = 100;

export function Players() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const { data, error, reload } = useLoad(() => rpc<Row[]>('admin_players', { p_query: query, p_limit: LIMIT, p_offset: 0 }), [query]);

  // The list stays loaded behind the player page, so coming back loses nothing.
  if (open) return <PlayerPage id={open} onClose={() => setOpen(null)} onChanged={reload} />;

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(q);
        }}
      >
        <Field label="Search by name, player code (RA-…) or email" className="grow basis-60">
          <input className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        <button type="submit" className={PRIMARY}>
          Search
        </button>
      </form>
      <LoadState data={data} error={error} />
      {data && (
        <Card title="Players, last seen first">
          <DataTable
            rows={data}
            columns={[
              [
                'Player',
                (p) => (
                  <button type="button" className={LINK} onClick={() => setOpen(p.id)}>
                    {p.name || p.short_code}
                  </button>
                ),
              ],
              ['Code', (p) => <Mono>{p.short_code}</Mono>],
              ['Email', (p) => p.email ?? '—'],
              ['Rank', (p) => <span className="whitespace-nowrap">{rankLabel(p.ranked)}</span>],
              ['State · gym', (p) => [p.state_code ?? '—', p.gym].filter(Boolean).join(' · ')],
              ['Last seen', (p) => <Mono>{fmtTime(p.last_seen_at)}</Mono>],
              [
                '',
                (p) => (
                  <span className="flex gap-1">
                    {p.is_bot ? <Pill>bot</Pill> : null}
                    {p.banned_at ? <Pill tone="bad">banned</Pill> : null}
                  </span>
                ),
              ],
            ]}
            empty="No one matches."
          />
          {data.length >= LIMIT && <p className="text-sm text-(--ink-muted)">Only the first {LIMIT} are listed. Search to narrow them down.</p>}
        </Card>
      )}
    </div>
  );
}
