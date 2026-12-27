/** What a key means, on any keyboard. On a French or Belgian one the figures want Shift, and A and Q have changed places, so where a key sits counts as much as what is printed on it. */
type Key = Pick<KeyboardEvent, 'key' | 'code'>;

/** The letter somebody means. On a keyboard without Latin letters the place of the key says which one that is. */
export const letter = ({ key, code }: Key): string => { const k = key.toLowerCase(); return k.length === 1 && !/[a-z]/.test(k) && /^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : k; };
/** 1 to 9, with or without Shift, and otherwise 0. */
export const figure = ({ key, code }: Key): number => Number(/^[1-9]$/.test(key) ? key : /^Digit([1-9])$/.exec(code)?.[1] ?? 0);
/** Which of the four keys under the left hand it is, from 0, or -1. The first one is an A, or a Q where those two have changed places. */
export const finger = (ev: Key): number => { const k = letter(ev); return k === 'q' ? 0 : ['a', 's', 'd', 'f'].indexOf(k); };

/** A guess, until the browser or the first key says it. Both keys always work: this is only what gets written on the button. */
let french = typeof navigator !== 'undefined' && /^(fr(-(fr|be))?|nl-be)$/i.test(navigator.language ?? '');
export const first = (): 'A' | 'Q' => (french ? 'Q' : 'A');
/** Whoever presses one of the two shows which keyboard it is. True when the button needs another letter. */
export function learn({ key, code }: Key): boolean {
  const k = key.toLowerCase(), was = french;
  if ((code === 'KeyA' || code === 'KeyQ') && (k === 'a' || k === 'q')) french = (code === 'KeyA') === (k === 'q');
  return was !== french;
}
/** Some browsers can tell before anybody has pressed anything. */
export async function look(): Promise<void> {
  try {
    const map = await (navigator as { keyboard?: { getLayoutMap?(): Promise<ReadonlyMap<string, string>> } }).keyboard?.getLayoutMap?.(), k = map?.get('KeyA');
    if (k) learn({ key: k, code: 'KeyA' });
  } catch { /* then the guess stands */ }
}
