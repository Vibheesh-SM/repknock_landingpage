/** Friendships, requests and blocks. */
import { useState } from 'react';

import { Bars } from '../charts/Bars';
import { fmtTime } from '../lib/format';
import { cursor } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { daySeries, today } from './days';
import { BotsSwitch, Choice, PagedList } from './Paged';
import { Card, DataTable, GHOST, LoadState, Long, Mono, Muted } from './ui';

type Friendship = {
  at: string;
  id: string;
  low: string;
  low_name: string | null;
  high: string;
  high_name: string | null;
  requested_by: string;
  accepted_at: string | null;
};
type Block = { at: string; id: string; blocker: string; blocker_name: string | null; blocked: string; blocked_name: string | null };

export function Social() {
  const [bots, setBots] = useState(false);
  const [state, setState] = useState('');
  const [n, setN] = useState(0);
  const series = useLoad(() => rpc<{ day: string; friendRequests: number }[]>('admin_series', { p_days: 30 }), []);
  const when = (t: string | null) => <Mono>{fmtTime(t)}</Mono>;
  const refresh = () => {
    setN(n + 1);
    series.reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Choice
          label="State"
          value={state}
          options={[
            ['', 'all'],
            ['pending', 'pending'],
            ['accepted', 'accepted'],
          ]}
          onChange={setState}
        />
        <BotsSwitch on={bots} onChange={setBots} />
        <button type="button" className={GHOST} onClick={refresh}>
          Refresh
        </button>
      </div>
      <LoadState data={series.data} error={series.error} />
      {series.data && (
        <div>
          <Bars
            title="Friend requests per day, last 30 days (bots left out)"
            keys={['requests']}
            data={daySeries(
              series.data.map((d) => ({ day: d.day, values: { requests: d.friendRequests } })),
              ['requests'],
              30,
              series.data.at(-1)?.day ?? today(),
            )}
          />
          <Muted>Counts requests that still exist: a declined or removed one is gone from its day.</Muted>
        </div>
      )}
      <Card title="Friendships">
        <PagedList
          key={JSON.stringify([state, bots, n])}
          load={(last: Friendship | null) => rpc<Friendship[]>('admin_friendships', { p_state: state || null, p_with_bots: bots, ...cursor(last) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['Asked', (f) => when(f.at)],
                ['Who asked', (f) => <Long>{(f.requested_by === f.high ? f.high_name : f.low_name) || f.requested_by}</Long>],
                [
                  'Asked whom',
                  (f) => <Long>{f.requested_by === f.high ? f.low_name || f.low : f.high_name || f.high}</Long>,
                ],
                ['State', (f) => (f.accepted_at ? 'accepted' : 'pending')],
                ['Accepted', (f) => when(f.accepted_at)],
              ]}
              empty="No friendships or requests."
            />
          )}
        </PagedList>
      </Card>
      <Card title="Blocks">
        <PagedList
          key={JSON.stringify([bots, n])}
          load={(last: Block | null) => rpc<Block[]>('admin_blocks', { p_with_bots: bots, ...cursor(last) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['When', (b) => when(b.at)],
                ['Who blocked', (b) => <Long>{b.blocker_name || b.blocker}</Long>],
                ['Whom', (b) => <Long>{b.blocked_name || b.blocked}</Long>],
              ]}
              empty="No blocks."
            />
          )}
        </PagedList>
      </Card>
    </div>
  );
}
