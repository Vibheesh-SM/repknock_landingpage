/** Gift codes, which are given away and never sold, and everyone who has free VIP now. */
import { useState } from 'react';

import { replyLost } from '../lib/errors';
import { fmtTime } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { rpc } from '../supabase';
import { ActionMessage, Card, DANGER, DataTable, Field, INPUT, LoadState, Long, Mono, Muted, PRIMARY } from './ui';
import { useAction } from './useAction';

type Code = {
  code: string;
  dumbbells: number;
  coins: number;
  item: string | null;
  vip_days: number;
  max_uses: number;
  uses: number;
  expires_at: string;
  ended_at: string | null;
  note: string;
};
type Vip = { player: string; name: string | null; short_code: string; kind: 'team' | 'code'; created_at: string; expires_at: string | null };

const EMPTY = { code: '', dumbbells: '', coins: '', item: '', vip: '', uses: '1', until: '', note: '' };
const gives = (c: Pick<Code, 'dumbbells' | 'coins' | 'item' | 'vip_days'>) =>
  [c.dumbbells > 0 && `${c.dumbbells} dumbbells`, c.coins > 0 && `${c.coins} coins`, c.item, c.vip_days > 0 && `${c.vip_days} days of VIP`]
    .filter(Boolean)
    .join(', ');
const state = (c: Code) => {
  if (c.ended_at) return 'ended';
  if (Date.parse(c.expires_at) <= Date.now()) return 'past its date';
  return c.uses >= c.max_uses ? 'used up' : 'running';
};

export function Gifts() {
  const codes = useLoad(() => rpc<Code[]>('admin_gift_codes'), []);
  const vips = useLoad(() => rpc<Vip[]>('admin_vips'), []);
  const [f, setF] = useState(EMPTY);
  const { busy, msg, run } = useAction();
  const when = (t: string | null) => <Mono>{fmtTime(t)}</Mono>;
  const text = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });
  const digits = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value.replace(/\D/g, '') });

  const gift = { dumbbells: Number(f.dumbbells), coins: Number(f.coins), item: f.item.trim() || null, vip_days: Number(f.vip) };
  const ready = gives(gift) !== '' && Number(f.uses) > 0 && f.until !== '' && f.note.trim().length >= 3;

  const create = () => {
    if (!confirm(`Make a code that gives ${gives(gift)} to up to ${Number(f.uses)} players, until the end of ${f.until}?`)) return;
    void run(async () => {
      try {
        await rpc<string>('admin_create_gift_code', {
          p_code: f.code.trim(),
          p_dumbbells: gift.dumbbells,
          p_coins: gift.coins,
          p_item: gift.item,
          p_vip_days: gift.vip_days,
          p_max_uses: Number(f.uses),
          p_expires_at: `${f.until}T23:59:59+05:30`, // the whole last day, in India
          p_note: f.note,
        });
      } catch (e) {
        if (!replyLost(e)) throw e;
        codes.reload();
        throw new Error(`The reply was lost, so the code may exist. Check the list before trying again. (${(e as Error).message})`);
      }
      setF(EMPTY);
      codes.reload();
    }, 'Made. It is at the top of the list.');
  };
  const end = (code: string) => {
    if (!confirm(`End ${code}? Nobody can use it any more. What it already gave stays.`)) return;
    void run(async () => {
      await rpc('admin_end_gift_code', { p_code: code });
      codes.reload();
    }, `${code} is ended.`);
  };

  return (
    <div className="space-y-4">
      <Card title="New gift code">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Code (6 to 20 letters and numbers; empty makes one)">
            <input className={INPUT} value={f.code} onChange={text('code')} placeholder="LAUNCH50" />
          </Field>
          <Field label="Dumbbells">
            <input className={INPUT} inputMode="numeric" value={f.dumbbells} onChange={digits('dumbbells')} />
          </Field>
          <Field label="Coins">
            <input className={INPUT} inputMode="numeric" value={f.coins} onChange={digits('coins')} />
          </Field>
          <Field label="Shop item id (optional)">
            <input className={INPUT} value={f.item} onChange={text('item')} placeholder="paint_hair_ice" />
          </Field>
          <Field label="Days of VIP">
            <input className={INPUT} inputMode="numeric" value={f.vip} onChange={digits('vip')} />
          </Field>
          <Field label="How many players can use it">
            <input className={INPUT} inputMode="numeric" value={f.uses} onChange={digits('uses')} />
          </Field>
          <Field label="Last day">
            <input className={INPUT} type="date" value={f.until} onChange={text('until')} />
          </Field>
          <Field label="Note (players never see it)" className="grow basis-60">
            <input className={INPUT} value={f.note} onChange={text('note')} placeholder="e.g. launch giveaway" />
          </Field>
          <button type="button" className={PRIMARY} disabled={busy || !ready} onClick={create}>
            Make code
          </button>
        </div>
        <Muted>Give codes away; never sell one. Google Play allows sales only through its own billing. Each player can use a code once.</Muted>
        <ActionMessage msg={msg} />
      </Card>
      <Card title="Gift codes">
        <LoadState data={codes.data} error={codes.error} />
        {codes.data && (
          <DataTable
            rows={codes.data}
            columns={[
              ['Code', (c) => <Mono>{c.code}</Mono>],
              ['Gives', (c) => <Long>{gives(c)}</Long>],
              ['Used', (c) => `${c.uses} of ${c.max_uses}`],
              ['Until', (c) => when(c.expires_at)],
              ['State', state],
              ['Note', (c) => <Long>{c.note}</Long>],
              [
                '',
                (c) =>
                  state(c) === 'running' ? (
                    <button type="button" className={DANGER} disabled={busy} aria-label={`End ${c.code}`} onClick={() => end(c.code)}>
                      End
                    </button>
                  ) : null,
              ],
            ]}
            empty="No codes yet."
          />
        )}
      </Card>
      <Card title="Free VIP now">
        <Muted>Give or remove team VIP on the player's own page, under Players.</Muted>
        <LoadState data={vips.data} error={vips.error} />
        {vips.data && (
          <DataTable
            rows={vips.data}
            columns={[
              ['Player', (v) => <Long>{v.name || v.short_code}</Long>],
              ['Code', (v) => <Mono>{v.short_code}</Mono>],
              ['From', (v) => (v.kind === 'team' ? 'team' : 'gift code')],
              ['Since', (v) => when(v.created_at)],
              ['Until', (v) => (v.expires_at ? when(v.expires_at) : 'removed by you')],
            ]}
            empty="Nobody has free VIP."
          />
        )}
      </Card>
    </div>
  );
}
