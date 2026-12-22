/** Ranked seasons and their results, how the players spread over the ranks, and today's trophy board. */
import { useState } from 'react';

import { fmtTime, rankLabel } from '../lib/format';
import { offset } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { BotsSwitch, PagedList } from './Paged';
import { Card, DataTable, GHOST, Json, LoadState, Long, Mono, Muted } from './ui';

type Season = { id: string; startsAt: string; endsAt: string; closedAt: string | null; players: number; prizesPaid: number };
type Result = { player: string; name: string | null; high: unknown; position: number | null; prize: number };
type Ranked = { player: string; name: string | null; ranked_games: number; state: unknown; updated_at: string | null };
type Share = { rank: string; players: number };

/** The ladder, bottom first (packages/ranked). */
const RANKS = ['ROOKIE', 'ACE', 'PRO', 'BEAST', 'PRIME', 'GOD'];

export function Seasons() {
  const [bots, setBots] = useState(false);
  const [season, setSeason] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const seasons = useLoad(() => rpc<Season[]>('admin_seasons'), []);
  const spread = useLoad(() => rpc<Share[]>('admin_rank_distribution'), []);
  const when = (t: string | null) => <Mono>{fmtTime(t)}</Mono>;
  const refresh = () => {
    setN(n + 1);
    seasons.reload();
    spread.reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <BotsSwitch on={bots} onChange={setBots} />
        <button type="button" className={GHOST} onClick={refresh}>
          Refresh
        </button>
      </div>
      <Card title="Rank distribution (bots left out)">
        <LoadState data={spread.data} error={spread.error} />
        {spread.data && <RankSpread shares={spread.data} />}
      </Card>
      <Card title="Seasons">
        <LoadState data={seasons.data} error={seasons.error} />
        {seasons.data && (
          <DataTable
            rows={seasons.data}
            columns={[
              ['Season', (s) => <Mono>{s.id}</Mono>],
              ['Starts', (s) => when(s.startsAt)],
              ['Ends', (s) => when(s.endsAt)],
              ['Closed', (s) => (s.closedAt ? when(s.closedAt) : 'open')],
              ['Players', (s) => s.players],
              ['Prizes paid', (s) => s.prizesPaid],
              [
                '',
                (s) => (
                  <button
                    type="button"
                    className={GHOST}
                    aria-label={`Results of ${s.id}`}
                    aria-pressed={season === s.id}
                    onClick={() => setSeason(season === s.id ? null : s.id)}
                  >
                    Results
                  </button>
                ),
              ],
            ]}
            empty="No seasons yet."
          />
        )}
        <Muted>Players and prizes leave bots out.</Muted>
      </Card>
      {season && (
        <Card title={`Results of ${season}`}>
          <PagedList
            key={JSON.stringify([season, bots, n])}
            more="More"
            keyOf={(r: Result) => r.player}
            load={(_, loaded) => rpc<Result[]>('admin_season_results', { p_season: season, p_with_bots: bots, ...offset(loaded) })}
          >
            {(rows) => (
              <DataTable
                rows={rows}
                columns={[
                  ['Position', (r) => r.position ?? '—'],
                  ['Player', (r) => <Long>{r.name || r.player}</Long>],
                  ['Highest rank', (r) => (rankLabel(r.high) === '—' ? <Json value={r.high} /> : rankLabel(r.high))],
                  ['Prize', (r) => r.prize],
                ]}
                empty="No results: a season has them once it is closed."
              />
            )}
          </PagedList>
        </Card>
      )}
      <Card title="Trophy board">
        <PagedList
          key={JSON.stringify([bots, n])}
          more="More"
          keyOf={(r: Ranked) => r.player}
          load={(_, loaded) => rpc<Ranked[]>('admin_ranked_board', { p_with_bots: bots, ...offset(loaded) })}
        >
          {(rows) => (
            <DataTable
              rows={rows}
              columns={[
                ['Player', (r) => <Long>{r.name || r.player}</Long>],
                ['Rank', (r) => <span className="whitespace-nowrap">{rankLabel(r.state)}</span>],
                ['Ranked games', (r) => r.ranked_games],
                ['Updated', (r) => when(r.updated_at)],
              ]}
              empty="No one is ranked yet."
            />
          )}
        </PagedList>
      </Card>
    </div>
  );
}

/** Every rank, played or not, with a bar beside its count. */
function RankSpread({ shares }: { shares: Share[] }) {
  const of = new Map(shares.map((s) => [s.rank, s.players]));
  const rows = [...RANKS, ...shares.map((s) => s.rank).filter((r) => !RANKS.includes(r))].map((rank) => ({ rank, players: of.get(rank) ?? 0 }));
  const most = Math.max(1, ...rows.map((r) => r.players));
  return (
    <DataTable
      rows={rows}
      columns={[
        ['Rank', (r) => r.rank],
        ['Players', (r) => <Mono>{r.players}</Mono>],
        [
          'Share',
          (r) => (
            <div aria-hidden="true" className="w-40 max-w-full sm:w-80">
              <div className="h-3 rounded-r bg-(--series-1)" style={{ width: `${(r.players / most) * 100}%` }} />
            </div>
          ),
        ],
      ]}
      empty="No one is ranked yet."
    />
  );
}
