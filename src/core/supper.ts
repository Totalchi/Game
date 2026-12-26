import { TABLE } from './table';
import type { Mods, Who } from './data';
import { stageEssence } from './actions';
import { peopleHere } from './tale';
import type { State } from './state';

/** Supper: every ten wins you decide who sits next to whom. Two people who never shared a bench always find something to say. */
export const GUESTS: readonly Who[] = ['rook', 'pim', 'jory', 'ilse', 'hale', 'bram', 'quill', 'edda'];
export const SUPPER_EVERY = 10, SUPPER_MAX = 3;
export const pairOf = (a: Who, b: Who): string => (GUESTS.indexOf(a) < GUESTS.indexOf(b) ? `${a}+${b}` : `${b}+${a}`);
export { TABLE };
export const PAIRS: readonly string[] = GUESTS.flatMap((a, i) => GUESTS.slice(i + 1).map((b) => pairOf(a, b)));
/** So many different pairs at your table, and what that is worth for good. */
export const TIERS: readonly { need: number; keys: number; mods: Mods }[] = [{ need: 3, keys: 1, mods: { atk: 0.01, hp: 0.01 } }, { need: 8, keys: 2, mods: { atk: 0.015, hp: 0.015 } }, { need: 15, keys: 3, mods: { atk: 0.02, hp: 0.02 } }, { need: 28, keys: 6, mods: { atk: 0.03, hp: 0.03 } }];
export const atTable = (s: State): Who[] => { const here = new Set(peopleHere(s).map((p) => p.id)); return GUESTS.filter((w) => here.has(w)); };
export const suppers = (s: State): number => Math.floor(s.supper.n / SUPPER_EVERY);
export const supperOpen = (s: State): boolean => atTable(s).length >= 2;
export const newPairs = (s: State): string[] => { const w = atTable(s); return w.flatMap((a, i) => w.slice(i + 1).map((b) => pairOf(a, b))).filter((p) => !s.supper.got.includes(p)); };
/** One more win. The pot only fills when there is somebody to eat from it. */
export function cook(s: State): void {
  if (supperOpen(s)) s.supper.n = Math.min(SUPPER_EVERY * SUPPER_MAX, s.supper.n + 1);
}
export interface Meal { fresh: boolean; insight: number; essence: number; keys: number; tier: number }
export function eat(s: State, a: Who, b: Who): Meal | null {
  const w = atTable(s), p = pairOf(a, b);
  if (a === b || suppers(s) < 1 || !w.includes(a) || !w.includes(b)) return null;
  s.supper.n -= SUPPER_EVERY;
  const fresh = !s.supper.got.includes(p), out: Meal = { fresh, insight: 0, essence: 0, keys: 0, tier: 0 };
  if (fresh) {
    s.supper.got.push(p); out.insight = 1;
    const t = TIERS.findIndex((x) => x.need === s.supper.got.length);
    if (t >= 0) { out.keys = TIERS[t].keys; out.tier = t + 1; }
  } else out.essence = stageEssence(Math.max(1, s.best)) * 6;
  s.insight += out.insight; s.keys += out.keys; s.essence += out.essence;
  return out;
}
export const tierOfTable = (n: number): number => TIERS.filter((x) => n >= x.need).length;
