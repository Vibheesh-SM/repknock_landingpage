/** What the admin tabs share: buttons and fields, cards, tables and loading lines. */
import { Component, useId, type ReactNode } from 'react';

import { asText } from '../lib/format';
import type { Message } from './useAction';

const BUTTON = 'cursor-pointer rounded-[10px] px-4 py-2 font-bold disabled:cursor-default disabled:opacity-50';
export const PRIMARY = `${BUTTON} bg-(--accent-orange) text-(--bg-obsidian) hover:brightness-110`;
export const GHOST = `${BUTTON} border border-(--border-medium) hover:border-(--accent-orange)`;
export const DANGER = `${BUTTON} bg-(--accent-crimson) text-(--bg-obsidian) hover:brightness-110`;
export const INPUT =
  'w-full min-w-0 rounded-lg border border-(--border-medium) bg-(--bg-obsidian) px-3 py-2 text-sm text-(--ink-primary)';
export const LINK = 'cursor-pointer text-left font-bold text-(--accent-orange) underline underline-offset-2';

/** A titled card; the title names the region. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="neo-blue-card min-w-0 space-y-3 p-4">
      <h3 id={id} className="text-sm wrap-anywhere text-(--ink-secondary)">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`grid min-w-0 gap-1 text-xs text-(--ink-muted) ${className}`}>
      {label}
      {children}
    </label>
  );
}

/** The most characters of one value on the page. */
const JSON_CHARS = 50_000;

/** Players store some of these values, so none may break the page around it, however deep or long. */
function jsonText(value: unknown) {
  try {
    const text = JSON.stringify(value, null, 2);
    return text?.length > JSON_CHARS ? `${text.slice(0, JSON_CHARS)}\n… cut here: ${text.length} characters in all` : text;
  } catch {
    return 'This value is nested too deeply to show.';
  }
}

export function Json({ value }: { value: unknown }) {
  return <pre className="font-mono-code max-h-64 overflow-auto rounded-lg bg-(--bg-obsidian) p-3 text-xs">{jsonText(value)}</pre>;
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-(--ink-muted)">{label}</dt>
          <dd className="wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <p className="text-sm text-(--ink-muted)">{children}</p>;
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm wrap-anywhere text-(--accent-crimson)">
      {children}
    </p>
  );
}

/**
 * Catches what cannot be drawn under it (data of an unexpected shape, say), so that the rest of the admin
 * page keeps working. `onBack` leaves a page that covers another.
 */
export class Boundary extends Component<{ children: ReactNode; onBack?: () => void }, { why: string | null }> {
  state = { why: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { why: e instanceof Error ? e.message : asText(e) };
  }
  render() {
    if (this.state.why === null) return this.props.children;
    return (
      <div className="space-y-3">
        {this.props.onBack && (
          <button type="button" className={GHOST} onClick={this.props.onBack}>
            Back
          </button>
        )}
        <Problem>This page could not be shown: {this.state.why}</Problem>
        <button type="button" className={GHOST} onClick={() => this.setState({ why: null })}>
          Try again
        </button>
      </div>
    );
  }
}

/** A load's error, else "Loading…" while there is nothing to show yet. Data already shown stays. */
export function LoadState({ data, error }: { data: unknown; error: string | null }) {
  if (error) return <Problem>{error}</Problem>;
  return data === null ? <Muted>Loading…</Muted> : null;
}

export function Pill({ tone, children }: { tone?: 'bad'; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 text-xs ${
        tone === 'bad' ? 'border-(--accent-crimson) text-(--accent-crimson)' : 'border-(--border-medium) text-(--ink-secondary)'
      }`}
    >
      {children}
    </span>
  );
}

/**
 * One line per row under the column titles, or the `empty` line when there are none. `cap` is the most
 * rows the server sends: a list that long says it may have been cut.
 */
export function DataTable<T>({ rows, columns, empty, cap }: { rows: T[]; columns: Column<T>[]; empty: string; cap?: number }) {
  if (rows.length === 0) return <Muted>{empty}</Muted>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {columns.map(([title], i) => (
                <th key={i} scope="col" className="border-b border-(--border-medium) px-2 py-1.5 text-xs whitespace-nowrap text-(--ink-muted)">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map(([, cell], j) => (
                  <td key={j} className="border-b border-(--border-subtle) px-2 py-1.5 align-top">
                    {cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cap !== undefined && rows.length >= cap && <Muted>Only the newest {cap} are listed.</Muted>}
    </>
  );
}

/** A column: its title, and what it shows for a row. */
export type Column<T> = [title: string, cell: (row: T) => ReactNode];

/** Text a player typed, or an id: it wraps, and keeps its line breaks. */
export function Long({ children }: { children: ReactNode }) {
  return <div className="max-w-md min-w-40 wrap-anywhere whitespace-pre-wrap">{children}</div>;
}

export function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono-code text-xs whitespace-nowrap">{children}</span>;
}

export function ActionMessage({ msg }: { msg: Message }) {
  if (!msg) return null;
  return msg.ok ? (
    <p role="status" className="text-sm text-(--accent-amber)">
      {msg.text}
    </p>
  ) : (
    <Problem>{msg.text}</Problem>
  );
}
