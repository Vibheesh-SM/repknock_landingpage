import { useCallback, useEffect, useMemo, useState } from 'react';

type Request<T> = { load: () => Promise<T> };
type Result<T> = { request: Request<T>; n: number; data: T | null; error: string | null };

/**
 * Loads with `fn` when `deps` change and whenever `reload` is called. A late answer to an older
 * request is ignored. New `deps` start empty; `reload` keeps the old data until the new arrives.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: readonly unknown[]) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [n, setN] = useState(0);
  // A new object whenever `deps` change, even if the caller passes the same function each time.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const request = useMemo<Request<T>>(() => ({ load: fn }), deps);
  const reload = useCallback(() => setN((x) => x + 1), []);
  useEffect(() => {
    let live = true;
    request
      .load()
      .then((data) => {
        if (live) setResult({ request, n, data, error: null });
      })
      .catch((e: unknown) => {
        const error = e instanceof Error ? e.message : String(e);
        if (live) setResult((old) => ({ request, n, data: old?.request === request ? old.data : null, error }));
      });
    return () => {
      live = false;
    };
  }, [request, n]);
  const current = result?.request === request ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.n === n ? current.error : null,
    reload,
  };
}
