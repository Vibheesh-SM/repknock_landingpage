/** The rules the server runs on. Read only: they change with a migration in the app repository. */
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { Card, DataTable, GHOST, LoadState, Long, Mono, Muted } from './ui';

type Rules = {
  seasonRules?: { season: string; starts: string; ends: string; daily: number; maxDays: number }[];
  softResetRules?: { rank: string; sub: number; toRank: string; toSub: number }[];
  achievementRules?: { id: string; dumbbells: number }[];
  seasonPrizes?: { rank: string; dumbbells: number }[];
  regions?: { code: string; kind: string; stateCode: string | null; name: string }[];
  walletConvertAllowed?: { player: string; name: string | null }[];
  blockedWordCount?: number;
};

export function Config() {
  const { data, error, reload } = useLoad(() => rpc<Rules>('admin_config'), []);

  return (
    <div className="space-y-4">
      <button type="button" className={GHOST} onClick={reload}>
        Refresh
      </button>
      <LoadState data={data} error={error} />
      {data && (
        <>
          <Card title="Season pass rules">
            <DataTable
              rows={data.seasonRules ?? []}
              columns={[
                ['Season', (r) => <Mono>{r.season}</Mono>],
                ['Starts', (r) => <Mono>{r.starts}</Mono>],
                ['Ends', (r) => <Mono>{r.ends}</Mono>],
                ['Dumbbells a day', (r) => r.daily],
                ['Most days', (r) => r.maxDays],
              ]}
              empty="No season rules."
            />
          </Card>
          <Card title="Soft reset between seasons">
            <DataTable
              rows={data.softResetRules ?? []}
              columns={[
                ['From', (r) => `${r.rank} ${r.sub}`],
                ['To', (r) => `${r.toRank} ${r.toSub}`],
              ]}
              empty="No reset rules."
            />
          </Card>
          <Card title="Season prizes">
            <DataTable
              rows={data.seasonPrizes ?? []}
              columns={[
                ['Rank', (r) => r.rank],
                ['Dumbbells', (r) => r.dumbbells],
              ]}
              empty="No prizes."
            />
          </Card>
          <Card title="Achievements">
            <DataTable
              rows={data.achievementRules ?? []}
              columns={[
                ['Achievement', (r) => <Mono>{r.id}</Mono>],
                ['Dumbbells', (r) => r.dumbbells],
              ]}
              empty="No achievements."
            />
          </Card>
          <Card title="Regions">
            <div className="max-h-96 overflow-y-auto" role="group" tabIndex={0} aria-label="Regions, scrollable">
              <DataTable
                rows={data.regions ?? []}
                columns={[
                  ['Code', (r) => <Mono>{r.code}</Mono>],
                  ['Kind', (r) => r.kind],
                  ['State', (r) => r.stateCode ?? '—'],
                  ['Name', (r) => r.name],
                ]}
                empty="No regions."
              />
            </div>
          </Card>
          <Card title="May convert old coins">
            <DataTable
              rows={data.walletConvertAllowed ?? []}
              columns={[
                ['Player', (w) => <Long>{w.name || '—'}</Long>],
                ['Player id', (w) => <Mono>{w.player}</Mono>],
              ]}
              empty="No one."
            />
          </Card>
          <Card title="Word check">
            <Muted>Blocked words on the server: {data.blockedWordCount ?? '—'}. The words themselves are not shown.</Muted>
          </Card>
        </>
      )}
    </div>
  );
}
