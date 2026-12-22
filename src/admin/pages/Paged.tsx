/** A list loaded 100 rows at a time, and the filters the data tabs share. */
import { useState, type ReactNode } from 'react';

import { ActionMessage, Field, GHOST, INPUT, LoadState, PRIMARY, Problem } from './ui';
import type { Message } from './useAction';
import { usePaged } from './usePaged';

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
  const list = usePaged(load, [], { keyOf });
  return (
    <>
      <LoadState data={list.data} error={list.error} />
      {list.data && children(list.rows, list.partial)}
      <Older list={list}>{more}</Older>
    </>
  );
}

/** Why an older page did not load, and the button that asks for the next one while there may be more. */
export function Older({
  list,
  children = 'Older',
}: {
  list: { partial: boolean; busy: boolean; msg: Message; next: () => void };
  children?: ReactNode;
}) {
  return (
    <>
      <ActionMessage msg={list.msg} />
      {list.partial && (
        <button type="button" className={GHOST} disabled={list.busy} onClick={list.next}>
          {children}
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
