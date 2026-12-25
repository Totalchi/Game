import type { Line } from './data';

/** Every spoken line has its own recording, found by who says it and what is said. Change a word and it needs a new one: `npm run voices` tells you which. */
export function voiceId(who: string, text: string): string {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (const c of `${who}|${text}`) { const n = c.codePointAt(0)!; a = Math.imul(a ^ n, 0x01000193) >>> 0; b = (Math.imul(b ^ n, 0x5bd1e995) + (a >>> 13)) >>> 0; }
  return ((a ^ (b << 7)) >>> 0).toString(36).padStart(7, '0') + (b % 1296).toString(36).padStart(2, '0');
}
/** A Wraith speaks with the voice of whoever it is. What nobody signed is read out by the storyteller. */
export const speakerOf = (l: Pick<Line, 'who' | 'as'>): string => (l.who === 'wraith' ? l.as! : l.who === 'paper' ? 'teller' : l.who);
/** Nothing to say aloud: a silence, or a line with your own name in it. */
export const mute = (text: string): boolean => !/[\p{L}\p{N}]/u.test(text) || text.includes('{name}');
