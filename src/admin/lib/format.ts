/** Pure helpers for the admin page (ported from the app repository; tested in format.test.ts). */

export type Prize = { place: number; coins: number; item: string | null };

/**
 * Player- or server-supplied JSON as text. Never `String()` or a template on such a value: both throw on
 * an object like {"toString":1}, and React cannot draw an object at all.
 */
export function asText(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  try {
    return JSON.stringify(v) ?? '—';
  } catch {
    return '—'; // nested too deep to write out
  }
}

/**
 * Rows as CSV (RFC 4180, CRLF). Text starting with = + - @, tab or CR is prefixed with ' so a spreadsheet
 * shows it as text instead of running it (player names are typed by players).
 */
export function toCsv(rows: readonly Record<string, unknown>[], columns: readonly string[]): string {
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? '' : Array.isArray(v) ? v.map(asText).join(',') : asText(v);
    // A real number cannot carry a formula, and must stay a number (-50 dumbbells).
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) || s.startsWith("'") ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n';
}

/** "1:500, 2:200+paint_hair_ice, 3:+aura_ember" → prizes. Throws on anything else. */
export function parsePrizes(text: string): Prize[] {
  const parts = text
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.map((p) => {
    const m = /^(\d{1,2})\s*:\s*(\d{0,6})\s*(?:\+\s*([a-z0-9_]{1,40}))?$/.exec(p);
    if (!m) throw new Error(`bad prize "${p}": write place:dumbbells or place:dumbbells+item_id`);
    return { place: Number(m[1]), coins: m[2] ? Number(m[2]) : 0, item: m[3] ?? null };
  });
}

export function prizesText(prizes: readonly Prize[]): string {
  return prizes.map((p) => `${p.place}:${p.coins}${p.item ? `+${p.item}` : ''}`).join(', ');
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/** A ranked state (packages/ranked) as "ACE II ★1"; GOD has no subdivision. */
export function rankLabel(state: unknown): string {
  if (!state || typeof state !== 'object') return '—';
  const s = state as { rank?: unknown; sub?: unknown; stars?: unknown };
  if (typeof s.rank !== 'string' || !s.rank) return '—';
  const stars = asText(s.stars ?? 0);
  if (s.rank === 'GOD') return `GOD ★${stars}`;
  const sub = s.sub ?? 1;
  const roman = typeof sub === 'number' ? ROMAN[sub - 1] : undefined;
  return `${s.rank} ${roman ?? asText(sub)} ★${stars}`;
}

const CODE = /^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$/;

/** The friend challenge code in a shared https link's path (/d/<code>), else null. */
export function challengeCodeFromPath(path: string): string | null {
  const m = /^\/d\/([^/]+)\/?$/.exec(path);
  const code = m?.[1]?.toUpperCase() ?? '';
  return CODE.test(code) ? code : null;
}

/** One formatter for every row: making one for each call is slow in long tables. */
const IST_FORMAT = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

/** Every time on the page is India time, wherever the browser is. */
export function fmtTime(v: unknown): string {
  if (typeof v !== 'string' && typeof v !== 'number') return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : IST_FORMAT.format(d);
}

/** IST is UTC+05:30 all year. */
const IST_MS = 330 * 60_000;

/** A time as its India wall clock, "YYYY-MM-DDTHH:MM:SS.sssZ" (the Z is not meant), or null. */
function istClock(v: string | number): string | null {
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? null : new Date(t + IST_MS).toISOString();
}

/** The India calendar day (YYYY-MM-DD) of a time. */
export function istDay(v: string | number): string | null {
  return istClock(v)?.slice(0, 10) ?? null;
}

/** A <input type="datetime-local"> value, read as India time, as ISO; and back. */
export function localToIso(local: string): string | null {
  const d = new Date(`${local}+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isoToLocal(iso: string): string {
  return istClock(iso)?.slice(0, 16) ?? '';
}

/** A gym's map pin for Near me, typed as "lat, lon" (comma or space); blank clears it. Throws otherwise. */
export function parsePin(text: string): { lat: number | null; lon: number | null } {
  const t = text.trim();
  if (t === '') return { lat: null, lon: null };
  const m = /^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(t);
  const lat = m ? Number(m[1]) : NaN;
  const lon = m ? Number(m[2]) : NaN;
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new Error('write the pin as lat, lon, for example 18.5204, 73.8567');
  return { lat, lon };
}

export function pinText(lat: number | null, lon: number | null): string {
  return lat === null || lon === null ? '' : `${lat}, ${lon}`;
}
