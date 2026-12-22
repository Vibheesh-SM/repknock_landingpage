/** Pure helpers for the admin page (ported from the app repository; tested in format.test.ts). */

export type Prize = { place: number; coins: number; item: string | null };

/**
 * Rows as CSV (RFC 4180, CRLF). Text starting with = + - @, tab or CR is prefixed with ' so a spreadsheet
 * shows it as text instead of running it (player names are typed by players).
 */
export function toCsv(rows: readonly Record<string, unknown>[], columns: readonly string[]): string {
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? '' : String(v);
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
  const s = state as { rank?: string; sub?: number; stars?: number };
  if (!s.rank) return '—';
  return s.rank === 'GOD' ? `GOD ★${s.stars ?? 0}` : `${s.rank} ${ROMAN[(s.sub ?? 1) - 1] ?? s.sub} ★${s.stars ?? 0}`;
}

const CODE = /^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$/;

/** The friend challenge code in a shared https link's path (/d/<code>), else null. */
export function challengeCodeFromPath(path: string): string | null {
  const m = /^\/d\/([^/]+)\/?$/.exec(path);
  const code = m?.[1]?.toUpperCase() ?? '';
  return CODE.test(code) ? code : null;
}

export function fmtTime(v: unknown): string {
  if (typeof v !== 'string' && typeof v !== 'number') return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

/** A <input type="datetime-local"> value (local time) as ISO, and back. */
export function localToIso(local: string): string | null {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isoToLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
