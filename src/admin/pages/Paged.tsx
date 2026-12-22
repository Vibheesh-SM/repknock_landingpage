/** A list loaded 100 rows at a time, and the filters the data tabs share. */
import { useState, type ReactNode } from 'react';

import { PAGE } from '../lib/paging';
import { useLoad } from '../lib/useLoad';
import { ActionMessage, Field, GHOST, INPUT, LoadState, PRIMARY, Problem } from './ui';
import { useAction } from './useAction';

/**
 * The first page, and more on request. Give it a `key` made of the filters: a changed filter then starts
 * from the first page, and an answer for the old filters has nowhere to go. `keyOf` drops a row that an
 * offset list sends twice because the data moved between pages.
 */
export function PagedList<T>({
  load,
  keyOf,
  more = 'Older',
  children,
}: {
  load: (last: T | null, loaded: number) => Promise<T[]>;
  keyOf?: (row: T) => string;
  more?: string;
  children: (rows: T[], partial: boolean) => ReactNode;
}) {
  const first = useLoad(() => load(null, 0), []);
  const [older, setOlder] = useState<T[][]>([]);
  const { busy, msg, run } = useAction();

  const pages = first.data ? [first.data, ...older] : [];
  const all = pages.flat();
  const rows = keyOf ? [...new Map(all.map((r) => [keyOf(r), r])).values()] : all;
  const partial = (pages.at(-1)?.length ?? 0) >= PAGE;
  const next = () =>
    void run(async () => {
      const page = await load(all.at(-1)!, all.length);
      setOlder((old) => [...old, page]);
    });

  return (
    <>
      <LoadState data={first.data} error={first.error} />
      {first.data && children(rows, partial)}
      <ActionMessage msg={msg} />
      {partial && (
        <button type="button" className={GHOST} disabled={busy} onClick={next}>
          {more}
        </button>
      )}
    </>
  );
}

export function BotsSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 py-2 text-sm">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /> Include bots
    </label>
  );
}

export function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [value: string, text: string][];
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <select className={INPUT} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Narrows a list to one player. The server takes only a whole id, so anything else is not sent. */
export function PlayerFilter({ onApply }: { onApply: (id: string | null) => void }) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  return (
    <form
      className="flex min-w-0 grow basis-72 flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const id = text.trim();
        const ok = id === '' || UUID.test(id);
        setBad(!ok);
        if (ok) onApply(id || null);
      }}
    >
      <Field label="Player id" className="grow basis-60">
        <input className={INPUT} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <button type="submit" className={PRIMARY}>
        Apply
      </button>
      {bad && <Problem>That is not a player id. Copy it from the player page.</Problem>}
    </form>
  );
}
