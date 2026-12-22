/** The paging arguments of the admin lists, 100 rows a page. */
export const PAGE = 100;

/** The page after `last`. Its own strings go back: a Date would drop the microseconds. */
export const cursor = (last: { at: string; id: string } | null) => ({
  p_before_at: last?.at ?? null,
  p_before_id: last?.id ?? null,
  p_limit: PAGE,
});

/** For the lists that have no cursor. */
export const offset = (loaded: number) => ({ p_offset: loaded, p_limit: PAGE });
