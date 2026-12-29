import { lives } from './arrive';
import { RARITIES, SPECIES, type Species } from './data';
import { gainCharm, rollCharm, stageEssence, stageGoods, welcome, type Pull } from './actions';
import { diceEvery } from './folk';
import { about } from './nightfolk';
import type { State } from './state';

/**
 * Jory's dice. Nothing is ever staked: throws are earned by winning fights and cannot be bought with anything,
 * so the only thing that can be lost is the pot itself. Every chance is shown before the choice.
 */
export const DICE_EVERY = 8, DICE_MAX = 20, LANTERNS = 3;
/** An ordinary die, with a skull where the one would be: face 0 is the skull, the others show 2 to 6 pips. */
export const SKULL = 0, FACES = 6;
export const pipsOf = (face: number): number => (face === SKULL ? 0 : face + 1);
export interface Dice {
  /** Games waiting, and wins since the last one was earned. */
  left: number;
  n: number;
  on: boolean;
  pts: number;
  /** Lanterns that went out. */
  out: number;
  last: number[];
  /** Which rules a game that is still open was counted with. */
  v: 2;
}
export const freshDice = (): Dice => ({ left: 2, n: 0, on: false, pts: 0, out: 0, last: [], v: 2 });
/** The chance of ever getting there is about 9 in 10, 3 in 4, 1 in 2, 2 in 5, 1 in 4 and 1 in 7. */
export const RUNGS = [15, 30, 50, 65, 90, 120] as const;
/** The same places on the ladder when a throw still counted signs and Stars. */
const BEFORE = [5, 11, 18, 26, 36, 50];
export function carryOver(pts: number): number {
  const i = BEFORE.filter((x) => pts >= x).length, a = i ? BEFORE[i - 1] : 0, b = BEFORE[i], x = i ? RUNGS[i - 1] : 0;
  return b === undefined ? TOP : Math.floor(x + ((pts - a) / (b - a)) * (RUNGS[i] - x));
}
export const TOP = RUNGS[RUNGS.length - 1];
export const rungOf = (pts: number): number => RUNGS.filter((x) => pts >= x).length;

export function earnThrow(s: State): void {
  if (!lives(s, 'jory') || s.dice.left >= DICE_MAX || ++s.dice.n < diceEvery(s)) return;
  s.dice.n = 0;
  s.dice.left++;
}
/** The exact chance that the next throw puts out the last lantern. */
export function risk(out: number): number {
  const need = LANTERNS - out, p = 1 / FACES, q = 1 - p;
  return need <= 1 ? 1 - q ** 3 : need === 2 ? 3 * p * p * q + p ** 3 : p ** 3;
}
export interface Throw { faces: number[]; pts: number; luck: boolean; bust: boolean; consolation: number }
/** Three the same, and not three skulls: straight to the top. */
export const luckOf = (f: readonly number[]): boolean => f[0] !== SKULL && f.every((x) => x === f[0]);
export function throwDice(s: State, rnd: () => number = Math.random): Throw | null {
  const d = s.dice;
  if (!d.on) {
    if (d.left < 1 || !lives(s, 'jory')) return null;
    d.left--;
    Object.assign(d, { on: true, pts: 0, out: 0 });
  } else if (d.pts >= TOP) return null;
  const faces = [0, 1, 2].map(() => Math.min(FACES - 1, Math.floor(rnd() * FACES))), luck = luckOf(faces), had = d.pts;
  d.last = faces;
  d.out += faces.filter((x) => x === SKULL).length;
  if (d.out >= LANTERNS) {
    Object.assign(d, { on: false, pts: 0, out: 0 });
    const consolation = Math.round(stageEssence(Math.max(1, s.best)));
    s.essence += consolation;
    s.stats.games++;
    return { faces, pts: 0, luck: false, bust: true, consolation };
  }
  d.pts = luck ? TOP : Math.min(TOP, d.pts + faces.reduce((a, x) => a + pipsOf(x), 0));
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
/** Whom you have not met and could: 1 for the Rares, 2 for the Epics. Nobody who does not come out yet. */
export const unmet = (s: State, r: number): Species[] => SPECIES.filter((q) => RARITIES.indexOf(q.rarity) === r && !s.owned[q.id] && about(s, q.id));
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
    const pools = [want, 3 - want].map((r) => unmet(s, r)), pool = pools.find((q) => q.length) ?? SPECIES.filter((q) => q.rarity === 'epic' && about(s, q.id));
    p.guest = welcome(s, pool[Math.floor(rnd() * pool.length)].id, false);
  }
  return p;
}
