/**
 * How series look. The colours are variables in admin.css; this file says which series gets which, and
 * the second cue (hatching, or a dashed line) for the ones that colour alone cannot tell apart.
 */

/** How many series get a colour of their own; the rest are grey. */
export const SLOTS = 5;
/** The same for the crimson tone, which has only its textures to tell series apart. */
export const ERROR_SLOTS = 4;

export type Texture = 'solid' | 'forward' | 'back' | 'dots';
export type Look = { color: string; texture: Texture; dash: string | undefined };

/**
 * `default`: orange, indigo, amber, light indigo, burnt orange, always in that order. Amber and burnt
 * orange are close to orange for colour-blind readers, and the two indigos are close to each other, so the
 * third to fifth are also hatched.
 *
 * The amber is stepped down from --accent-amber, and series 4 and 5 are extra hues: the site's accents fail
 * the dataviz palette check on the dark surface (amber is too light, and there are only three). Accepted in
 * the Task 8 review; see the --series variables in admin.css. `error`: all crimson, told apart by hatching alone.
 */
export function look(slot: number, tone: 'default' | 'error' = 'default'): Look {
  const texture = (['solid', 'solid', 'forward', 'back', 'dots'] as const)[slot] ?? 'solid';
  const dash = [undefined, undefined, '6 4', '2 3', '10 3 2 3'][slot];
  if (tone === 'error') {
    const errorTexture = (['solid', 'forward', 'back', 'dots'] as const)[slot] ?? 'solid';
    return { color: slot < 4 ? 'var(--accent-crimson)' : 'var(--ink-muted)', texture: errorTexture, dash };
  }
  return { color: slot < SLOTS ? `var(--series-${slot + 1})` : 'var(--ink-muted)', texture, dash };
}

/** The `fill` of a mark: the colour itself, or the hatching of that colour defined by `<Hatching>`. */
export const fillOf = (look: Look, id: string, slot: number) => (look.texture === 'solid' ? look.color : `url(#${id}-${slot})`);

/** A series or kind name as text; a missing one is "unknown". */
export const seriesName = (key: unknown): string => (typeof key === 'string' && key !== '' && key !== 'null' ? key : 'unknown');
