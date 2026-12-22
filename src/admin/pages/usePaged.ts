/** A list loaded one page at a time. `<PagedList>` and `<Older>` (Paged.tsx) draw it. */
import { useState } from 'react';

import { PAGE } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { useAction } from './useAction';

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
  // The older pages, and the first page they were loaded under.
  const [older, setOlder] = useState<{ of: T[] | null; pages: T[][] }>({ of: null, pages: [] });
  const { busy, msg, run } = useAction();

  const pages = first.data ? [first.data, ...(older.of === first.data ? older.pages : [])] : [];
  const all = pages.flat();
  const rows = keyOf ? [...new Map(all.map((r) => [keyOf(r), r])).values()] : all;
  const partial = (pages.at(-1)?.length ?? 0) >= size;
  const next = () =>
    void run(async () => {
      const of = first.data;
      const page = await load(all.at(-1)!, all.length);
      setOlder((old) => ({ of, pages: old.of === of ? [...old.pages, page] : [page] }));
    });

  return { data: first.data, error: first.error, reload: first.reload, rows, partial, busy, msg, next };
}
