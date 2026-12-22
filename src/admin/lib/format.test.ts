import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { isAuthError } from './errors';
import { asText, challengeCodeFromPath, fmtTime, isoToLocal, istDay, localToIso, parsePin, parsePrizes, pinText, prizesText, rankLabel, toCsv } from './format';
import { STATES } from './states';

describe('admin helpers', () => {
  it('CSV quotes commas, quotes and new lines, and guards spreadsheet formulas', () => {
    const csv = toCsv(
      [
        { a: 'plain', b: 'with, comma' },
        { a: 'say "hi"', b: 'two\nlines' },
        { a: '=HYPERLINK("x")', b: null },
      ],
      ['a', 'b'],
    );
    expect(csv).toBe('a,b\r\nplain,"with, comma"\r\n"say ""hi""","two\nlines"\r\n"\'=HYPERLINK(""x"")",\r\n');
  });

  it('toCsv prefixes formula cells', () => {
    const cells = ['=SUM(A1)', '+1', '-2', '@cmd'];
    expect(toCsv(cells.map((a) => ({ a })), ['a'])).toBe(`a\r\n"'=SUM(A1)"\r\n"'+1"\r\n"'-2"\r\n"'@cmd"\r\n`);
  });

  it('toCsv guards a leading tab or CR, and leaves numbers as numbers', () => {
    expect(toCsv([{ a: '\t=1' }, { a: '\r=1' }, { a: -50 }, { a: ['=1'] }], ['a'])).toBe(`a\r\n"'\t=1"\r\n"'\r=1"\r\n-50\r\n"'=1"\r\n`);
  });

  it('prizes from "place:coins+item" text, and back', () => {
    expect(parsePrizes('1:500, 2:200+paint_hair_ice, 3:+aura_ember')).toEqual([
      { place: 1, coins: 500, item: null },
      { place: 2, coins: 200, item: 'paint_hair_ice' },
      { place: 3, coins: 0, item: 'aura_ember' },
    ]);
    expect(parsePrizes('')).toEqual([]);
    expect(() => parsePrizes('first:lots')).toThrow(/prize/);
    expect(prizesText([{ place: 1, coins: 500, item: null }, { place: 2, coins: 0, item: 'aura_ember' }])).toBe('1:500, 2:0+aura_ember');
  });

  it('a rank state as a short label', () => {
    expect(rankLabel({ rank: 'ACE', sub: 2, stars: 1 })).toBe('ACE II ★1');
    expect(rankLabel({ rank: 'GOD', sub: 1, stars: 9 })).toBe('GOD ★9');
    expect(rankLabel(null)).toBe('—');
  });

  it('reads a challenge code from a /d/<code> link', () => {
    expect(challengeCodeFromPath('/d/ab23cd')).toBe('AB23CD');
    expect(challengeCodeFromPath('/d/AB23CD/')).toBe('AB23CD');
    expect(challengeCodeFromPath('/d/<script>')).toBeNull();
    expect(challengeCodeFromPath('/')).toBeNull();
  });

  it('reads a gym map pin as "lat, lon"; blank clears it; anything else is refused', () => {
    expect(parsePin('12.9716, 77.5946')).toEqual({ lat: 12.9716, lon: 77.5946 });
    expect(parsePin(' 12.98 77.6 ')).toEqual({ lat: 12.98, lon: 77.6 });
    expect(parsePin('')).toEqual({ lat: null, lon: null });
    expect(() => parsePin('91, 77')).toThrow(/lat/);
    expect(() => parsePin('Pune')).toThrow(/lat/);
    expect(pinText(12.98, 77.6)).toBe('12.98, 77.6');
    expect(pinText(null, null)).toBe('');
  });
});

// The seed itself lives in the app's repository, so this repo can only check the shape of the list.
describe('states list', () => {
  it('has 36 states and union territories with unique two-letter codes', () => {
    expect(STATES).toHaveLength(36);
    expect(new Set(STATES.map((s) => s.code)).size).toBe(36);
    expect(STATES.every((s) => /^[A-Z]{2}$/.test(s.code) && s.name)).toBe(true);
  });
});

describe('isAuthError', () => {
  it('is true for a 401 and for the session messages', () => {
    expect(isAuthError({ status: 401, message: 'permission denied for function admin_whoami' })).toBe(true);
    expect(isAuthError(new Error('JWT expired'))).toBe(true);
    expect(isAuthError(new Error('invalid JWT: unable to parse or verify signature'))).toBe(true);
    expect(isAuthError({ message: 'not signed in' })).toBe(true);
  });

  it('is false for other refusals and for things that are not errors', () => {
    expect(isAuthError(Object.assign(new Error('not_admin'), { status: 403 }))).toBe(false);
    expect(isAuthError(new Error('Failed to fetch'))).toBe(false);
    expect(isAuthError('JWT expired')).toBe(false);
    expect(isAuthError(null)).toBe(false);
    expect(isAuthError(undefined)).toBe(false);
  });
});

describe('India time', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', 'America/New_York');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('shows and reads times in IST wherever the browser is', () => {
    expect(new Date('2026-12-22T00:00:00Z').getTimezoneOffset()).not.toBe(-330);
    expect(fmtTime('2026-12-22T00:00:00Z')).toContain('5:30');
    expect(fmtTime('2026-12-22T20:00:00Z')).toContain('23 Dec');
    // The same text toLocaleString gave, from one shared formatter.
    for (const t of ['2026-12-22T00:00:00Z', '2026-01-05T18:45:00.123456+00:00', 0])
      expect(fmtTime(t)).toBe(new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }));
    expect(localToIso('2026-12-22T05:30')).toBe('2026-12-22T00:00:00.000Z');
    expect(localToIso('')).toBeNull();
    expect(isoToLocal('2026-12-21T20:00:00+00:00')).toBe('2026-12-22T01:30');
    expect(isoToLocal('nonsense')).toBe('');
    expect(istDay('2026-12-21T20:00:00.123456+00:00')).toBe('2026-12-22');
    expect(istDay('nonsense')).toBeNull();
  });
});

// String() and templates throw on an object such as {"toString":1}, which a player can send.
const HOSTILE = { toString: 1, valueOf: 1 };

describe('asText', () => {
  it('keeps text, numbers and booleans, dashes nothing, and writes anything else as JSON', () => {
    expect([asText('a'), asText(''), asText(0), asText(false)]).toEqual(['a', '', '0', 'false']);
    expect([asText(null), asText(undefined)]).toEqual(['—', '—']);
    expect(asText(HOSTILE)).toBe('{"toString":1,"valueOf":1}');
    expect(asText([1, HOSTILE])).toBe('[1,{"toString":1,"valueOf":1}]');
  });

  it('is what rankLabel and toCsv read unknown values with', () => {
    expect(rankLabel({ rank: HOSTILE })).toBe('—');
    expect(rankLabel({ rank: 'ACE', sub: HOSTILE, stars: HOSTILE })).toBe('ACE {"toString":1,"valueOf":1} ★{"toString":1,"valueOf":1}');
    expect(toCsv([{ a: HOSTILE }], ['a'])).toBe('a\r\n"{""toString"":1,""valueOf"":1}"\r\n');
  });
});
