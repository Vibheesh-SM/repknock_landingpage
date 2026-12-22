/** A list loaded one page at a time. `<PagedList>` and `<Older>` (Paged.tsx) draw it. */
import { useMemo, useRef, useState } from 'react';

import { PAGE } from '../lib/paging';
import { useLoad } from '../lib/useLoad';

const NONE: never[] = [];

/**
 * The first page, and more on request. A changed `deps` starts from the first page. `reload` keeps every
 * row until the new first page arrives, and then drops the older ones; an answer to an "older" request made
 * before that is not shown. `keyOf` drops a row that comes twice because the data moved between pages.
 * `size` is how many rows a full page has.
 */
export function usePaged<T>(
  load: (last: T | null, loaded: number) => Promise<T[]>,
  deps: readonly unknown[],
  { keyOf, size = PAGE }: { keyOf?: (row: T) => string; size?: number } = {},
) {
  const first = useLoad(() => load(null, 0), deps);
  // The older pages and their request, all belonging to the first page `of`: under another one they are gone.
  const [older, setOlder] = useState<{ of: T[] | null; pages: T[][]; busy: boolean; error: string | null }>({
    of: null,
    pages: [],
    busy: false,
    error: null,
  });
  // One request at a time under one first page; a disabled button only shows after a render.
  const asking = useRef<T[] | null>(null);
  const current = older.of === first.data;
  const more: T[][] = current && older.pages.length > 0 ? older.pages : NONE;

  // The same arrays until a page arrives, so that a memoised table of them is not drawn again for nothing.
  // `keyOf` is left out of the dependencies: callers write it in place, and it only reads the row.
  const { pages, all, rows } = useMemo(() => {
    const pages = first.data ? [first.data, ...more] : [];
    const all = pages.flat();
    return { pages, all, rows: keyOf ? [...new Map(all.map((r) => [keyOf(r), r])).values()] : all };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first.data, more]);
  const partial = (pages.at(-1)?.length ?? 0) >= size;
  const next = () => {
    const of = first.data;
    if (!of || asking.current === of) return;
    asking.current = of;
    setOlder((old) => ({ of, pages: old.of === of ? old.pages : [], busy: true, error: null }));
    load(all.at(-1)!, all.length)
      .then((page) => setOlder((old) => (old.of === of ? { ...old, pages: [...old.pages, page], busy: false } : old)))
      .catch((e: unknown) => {
        const error = e instanceof Error ? e.message : String(e);
        setOlder((old) => (old.of === of ? { ...old, busy: false, error } : old));
      })
      .finally(() => {
        if (asking.current === of) asking.current = null;
      });
  };
  const msg = current && older.error !== null ? { ok: false, text: older.error } : null;

  return { data: first.data, error: first.error, reload: first.reload, rows, partial, busy: current && older.busy, msg, next };
}
