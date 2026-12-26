import type { Who } from './data';

/**
 * When somebody comes to live with you: after this stage. One or two in every chapter, so that everybody gets a moment of their own.
 * Who lives in a save already always stays, whatever this table says.
 */
export const ARRIVE = { wren: 1, rook: 9, pim: 12, jory: 18, ilse: 23, hale: 31, bram: 37, quill: 45, edda: 66, tam: 87, maud: 99, fray: 102, lull: 105, ott: 108 } as const satisfies Partial<Record<Who, number>>;
export type Settler = keyof typeof ARRIVE;
interface Place { best: number; homes: Partial<Record<Who, number>> }
export const lives = (s: Place, who: Settler): boolean => s.best >= ARRIVE[who] || (s.homes[who] ?? 0) > 0;
/** What you hear about the next one on the road, before you know who it is. Nothing is said about the last four. */
const RUMOUR: Partial<Record<Settler, string>> = {
  rook: 'Somebody with a hammer', pim: 'Somebody small, following a creature', jory: 'Somebody who rattles', ilse: 'Somebody who smells of mint', hale: 'Somebody who says that it is only for one night',
  bram: 'Somebody with a list', quill: 'Somebody with a cart and a very long nose', edda: 'Somebody with a ladder', tam: 'Somebody who has been walking for years',
};
export function onTheRoad(s: Place): { text: string; at: number } | null {
  for (const k of Object.keys(ARRIVE) as Settler[]) if (!lives(s, k)) return RUMOUR[k] ? { text: RUMOUR[k]!, at: ARRIVE[k] } : null;
  return null;
}
