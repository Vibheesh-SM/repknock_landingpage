/**
 * Which reps of a duel counted. The server's result has only a number of dropped reps per player, so
 * the page applies the judge's rule again (`plausibleReps` in packages/duel of the app repository) and
 * says for whom its marks do not add up to that number.
 */
const GRACE_MS = 1500;
const MIN_GAP_MS = 600;
const MAX_REPS = 100;

export type DuelRep = { player: string; seq: number; tMs: number; depthDeg: number | null; receivedAt: string | null };

export function markReps(reps: DuelRep[], startsAt: string | null | undefined, endsAt: string | null | undefined, result: unknown) {
  const dropped = (result as { dropped?: Record<string, number> } | null | undefined)?.dropped;
  const start = Date.parse(startsAt ?? '');
  const end = Date.parse(endsAt ?? '') + GRACE_MS;
  const lost = new Set<DuelRep>();
  const unsure: string[] = [];
  for (const player of new Set(reps.map((r) => r.player))) {
    const n = dropped?.[player] ?? 0;
    if (!(n > 0)) continue;
    // Without both times the rule cannot be applied.
    if (Number.isNaN(start) || Number.isNaN(end)) {
      unsure.push(player);
      continue;
    }
    let kept = 0;
    let previous = Number.NEGATIVE_INFINITY;
    let found = 0;
    for (const r of reps.filter((r) => r.player === player).sort((a, b) => a.seq - b.seq)) {
      const received = Date.parse(r.receivedAt ?? '');
      if (kept >= MAX_REPS || !(received >= start && received <= end) || r.tMs - previous < MIN_GAP_MS) {
        lost.add(r);
        found++;
      } else {
        kept++;
        previous = r.tMs;
      }
    }
    if (found !== n) unsure.push(player);
  }
  return { reps: reps.map((r) => ({ ...r, kept: !lost.has(r) })), unsure };
}
