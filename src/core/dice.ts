import { RARITIES, SPECIES } from './data';
import { gainCharm, rollCharm, stageEssence, stageGoods, welcome, type Pull } from './actions';
import { diceEvery } from './folk';
import type { State } from './state';

/**
 * Jory's dice. Nothing is ever staked: throws are earned by winning fights and cannot be bought with anything,
 * so the only thing that can be lost is the pot itself. Every chance is shown before the choice.
 */
export const DICE_AT = 7, DICE_EVERY = 8, DICE_MAX = 20, LANTERNS = 3;
/** 0-3 are the four signs, then the Star and the Hollow face. */
export const STAR = 4, HOLLOW = 5, FACES = 6;
export interface Dice {
  /** Games waiting, and wins since the last one was earned. */
  left: number;
  n: number;
  on: boolean;
  pts: number;
  /** Lanterns that went out. */
  out: number;
  last: number[];
}
export const freshDice = (): Dice => ({ left: 2, n: 0, on: false, pts: 0, out: 0, last: [] });
export const RUNGS = [5, 11, 18, 26, 36, 50] as const;
export const TOP = RUNGS[RUNGS.length - 1];
export const rungOf = (pts: number): number => RUNGS.filter((x) => pts >= x).length;

export function earnThrow(s: State): void {
  if (s.best < DICE_AT || s.dice.left >= DICE_MAX || ++s.dice.n < diceEvery(s)) return;
  s.dice.n = 0;
  s.dice.left++;
}
/** The exact chance that the next throw puts out the last lantern. */
export function risk(out: number): number {
  const need = LANTERNS - out, p = 1 / FACES, q = 1 - p;
  return need <= 1 ? 1 - q ** 3 : need === 2 ? 3 * p * p * q + p ** 3 : p ** 3;
}
export type Luck = 'triple' | 'stars' | null;
export interface Throw { faces: number[]; pts: number; luck: Luck; bust: boolean; consolation: number }
/** Three the same, with Stars counting as anything. */
export function luckOf(f: number[]): Luck {
  if (f.includes(HOLLOW)) return null;
  const signs = new Set(f.filter((x) => x !== STAR));
  return signs.size === 0 ? 'stars' : signs.size === 1 ? 'triple' : null;
}
export function throwDice(s: State, rnd: () => number = Math.random): Throw | null {
  const d = s.dice;
  if (!d.on) {
    if (d.left < 1 || s.best < DICE_AT) return null;
    d.left--;
    Object.assign(d, { on: true, pts: 0, out: 0 });
  } else if (d.pts >= TOP) return null;
  const faces = [0, 1, 2].map(() => Math.min(FACES - 1, Math.floor(rnd() * FACES))), luck = luckOf(faces), had = d.pts;
  d.last = faces;
  d.out += faces.filter((x) => x === HOLLOW).length;
  if (d.out >= LANTERNS) {
    Object.assign(d, { on: false, pts: 0, out: 0 });
    const consolation = Math.round(stageEssence(Math.max(1, s.best)));
    s.essence += consolation;
    s.stats.games++;
    return { faces, pts: 0, luck: null, bust: true, consolation };
  }
  for (const x of faces) d.pts += x === HOLLOW ? 0 : x === STAR ? 2 : 1;
  if (luck === 'triple') { d.pts += 5; d.out = Math.max(0, d.out - 1); }
  if (luck === 'stars') d.pts = TOP;
  d.pts = Math.min(TOP, d.pts);
  return { faces, pts: d.pts - had, luck, bust: false, consolation: 0 };
}
export interface Prize { essence: number; goods: number; insight: number; keys: number; charms: string[]; guest: Pull | null }
const nothing = (): Prize => ({ essence: 0, goods: 0, insight: 0, keys: 0, charms: [], guest: null });
/** What a rung is worth. The creature on top is only chosen when it is won. */
export function prizeAt(s: State, rung: number): Prize {
  const p = nothing(), e = stageEssence(Math.max(1, s.best)), g = stageGoods(Math.max(1, s.best));
  if (rung === 1) p.essence = Math.round(e * 3);
  if (rung === 2) p.goods = Math.round(g * 5);
  if (rung === 3) { p.insight = 1; p.essence = Math.round(e * 4); }
  if (rung === 4) p.keys = 1;
  if (rung === 5) { p.keys = 1; p.goods = Math.round(g * 5); }
  return p;
}
/** Stop and take what the pot is worth. */
export function takePot(s: State, rnd: () => number = Math.random): Prize | null {
  const d = s.dice, rung = rungOf(d.pts);
  if (!d.on || !rung) return null;
  s.stats.games++;
  Object.assign(d, { on: false, pts: 0, out: 0 });
  const p = prizeAt(s, rung);
  s.essence += p.essence; s.timber += p.goods; s.stone += p.goods; s.insight += p.insight; s.keys += p.keys;
  if (rung === 5) { const c = rollCharm(s, rnd); gainCharm(s, c); p.charms.push(c); }
  if (rung === RUNGS.length) {
    // Someone you have not met, as long as there is anyone left.
    const x = rnd(), want = x < 0.75 ? 1 : 2;
    const pools = [want, 3 - want].map((r) => SPECIES.filter((q) => RARITIES.indexOf(q.rarity) === r && !s.owned[q.id])), pool = pools.find((q) => q.length) ?? SPECIES.filter((q) => q.rarity === 'epic');
    p.guest = welcome(s, pool[Math.floor(rnd() * pool.length)].id, false);
  }
  return p;
}
