import { useState } from 'react';

import { fmtTime, rankLabel } from '../lib/format';
import { offset } from '../lib/paging';
import { rpc } from '../supabase';
import { BotsSwitch, Older } from './Paged';
import { PlayerPage } from './PlayerPage';
import { Card, DataTable, Field, INPUT, LINK, LoadState, Mono, Pill, PRIMARY } from './ui';
import { usePaged } from './usePaged';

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

export function Players() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [bots, setBots] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const list = usePaged(
    (_: Row | null, loaded) => rpc<Row[]>('admin_players', { p_query: query, p_with_bots: bots, ...offset(loaded) }),
    [query, bots],
    { keyOf: (p) => p.id },
  );

  // The list stays mounted, hidden, behind the player page: coming back loses no loaded page.
  return (
    <>
      {open && <PlayerPage id={open} onClose={() => setOpen(null)} onChanged={list.reload} />}
      <div className="space-y-4" hidden={open !== null}>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            // The same text again asks again.
            if (q === query) list.reload();
            else setQuery(q);
          }}
        >
          <Field label="Search by name, player code (RA-…) or email" className="grow basis-60">
            <input className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <button type="submit" className={PRIMARY}>
            Search
          </button>
          <BotsSwitch on={bots} onChange={setBots} />
        </form>
        <LoadState data={list.data} error={list.error} />
        {list.data && (
          <Card title="Players, last seen first">
            <DataTable
              rows={list.rows}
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
          </Card>
        )}
        <Older list={list} />
      </div>
    </>
  );
}
