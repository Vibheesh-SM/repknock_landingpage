/**
 * Which reps of a duel counted. The server's result has only a number of dropped reps per player, so
 * the page applies the judge's rule again (`plausibleReps` in packages/duel of the app repository) and
 * says for whom its marks do not add up to the stored numbers. `recording` is a ghost duel's recorded
 * side, whose reps are not stored with the duel.
 */
const GRACE_MS = 1500;
const MIN_GAP_MS = 600;
const MAX_REPS = 100;

export type DuelRep = { player: string; seq: number; tMs: number; depthDeg: number | null; receivedAt: string | null };

export function markReps(
  reps: DuelRep[],
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  result: unknown,
  recording?: string,
) {
  const { dropped, counted } = (result ?? {}) as { dropped?: Record<string, number>; counted?: Record<string, number> };
  const start = Date.parse(startsAt ?? '');
  const end = Date.parse(endsAt ?? '') + GRACE_MS;
  const lost = new Set<DuelRep>();
  const unsure: string[] = [];
  // A result without `dropped` (none yet, or a cancelled duel) is no judgement to check against.
  for (const player of dropped ? new Set(reps.map((r) => r.player)) : []) {
    if (player === recording) continue;
    const mine = reps.filter((r) => r.player === player).sort((a, b) => a.seq - b.seq);
    // Stored JSON: compared as it is only when it is a number.
    const said: unknown = dropped![player] ?? 0;
    const n = typeof said === 'number' ? said : 0;
    let found = 0;
    if (n > 0) {
      // Without both times the rule cannot be applied.
      if (Number.isNaN(start) || Number.isNaN(end)) {
        unsure.push(player);
        continue;
      }
      let kept = 0;
      let previous = Number.NEGATIVE_INFINITY;
      for (const r of mine) {
        const received = Date.parse(r.receivedAt ?? '');
        if (kept >= MAX_REPS || !(received >= start && received <= end) || r.tMs - previous < MIN_GAP_MS) {
          lost.add(r);
          found++;
        } else {
          kept++;
          previous = r.tMs;
        }
      }
    }
    // A rep that arrived after an early finish was judged shows only in the count.
    const stored = counted?.[player];
    if (n !== said || found !== n || (stored !== undefined && mine.length - found !== stored)) unsure.push(player);
  }
  return { reps: reps.map((r) => ({ ...r, kept: !lost.has(r) })), unsure };
}
