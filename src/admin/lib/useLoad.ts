import { useCallback, useEffect, useState } from 'react';

type Result<T> = { run: () => Promise<T>; n: number; data: T | null; error: string | null };

/**
 * Loads with `fn` when `deps` change and whenever `reload` is called. A late answer to an older
 * request is ignored. New `deps` start empty; `reload` keeps the old data until the new arrives.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: readonly unknown[]) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [n, setN] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  useEffect(() => {
    let live = true;
    run()
      .then((data) => {
        if (live) setResult({ run, n, data, error: null });
      })
      .catch((e: unknown) => {
        const error = e instanceof Error ? e.message : String(e);
        if (live) setResult((old) => ({ run, n, data: old?.run === run ? old.data : null, error }));
      });
    return () => {
      live = false;
    };
  }, [run, n]);
  const current = result?.run === run ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.n === n ? current.error : null,
    reload: () => setN((x) => x + 1),
  };
}
