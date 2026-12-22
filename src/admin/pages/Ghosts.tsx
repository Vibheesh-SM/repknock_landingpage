/** Recorded runs that other players can race. */
import { useState } from 'react';

import { fmtTime } from '../lib/format';
import { cursor } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { BotsSwitch, PagedList } from './Paged';
import { Card, DataTable, GHOST, LoadState, Long, Mono, Muted } from './ui';

type Run = { at: string; id: string; owner: string; name: string | null; rank_index: number; reps: number };

export function Ghosts() {
  const [bots, setBots] = useState(false);
  const [n, setN] = useState(0);
  const optins = useLoad(() => rpc<number>('admin_ghost_optins'), []);
  const refresh = () => {
    setN(n + 1);
    optins.reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <BotsSwitch on={bots} onChange={setBots} />
        <button type="button" className={GHOST} onClick={refresh}>
          Refresh
        </button>
      </div>
      <LoadState data={optins.data} error={optins.error} />
      {optins.data !== null && <Muted>Players who share their runs as ghosts (bots left out): {optins.data}</Muted>}
      <Card title="Ghost runs">
        <PagedList key={JSON.stringify([bots, n])} load={(last: Run | null) => rpc<Run[]>('admin_ghost_runs', { p_with_bots: bots, ...cursor(last) })}>
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['Recorded', (g) => <Mono>{fmtTime(g.at)}</Mono>],
                ['Owner', (g) => <Long>{g.name || g.owner}</Long>],
                ['Rank index', (g) => g.rank_index],
                ['Reps', (g) => g.reps],
              ]}
              empty="No recorded runs."
            />
          )}
        </PagedList>
      </Card>
    </div>
  );
}
