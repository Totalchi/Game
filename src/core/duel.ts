import { hardHands, type TwistId } from './hard';
import { autoPick, Fight, heroUnits, seeded, sharp } from './fight';
import type { State } from './state';
import { calc, skinOf } from './calc';
import type { Card, Mark } from './letters';

/**
 * You bring your own three, exactly as they are: their levels, stars, moves and charms. The three on the other side are made
 * about as strong as yours, for you and for your friend alike. So nobody has to be the same size to have a fair fight, and
 * nothing anybody owns can win it. (Once everybody simply counted as level 50. Nobody understood why, so it went.)
 */
export const DUEL = {
  flasks: 1,
  /** Whose hands the fight is weighed with, the same ones for everybody, and how it should end for them: health left on your side minus theirs. */
  hands: [0.6, 0.3] as const, end: 0.45, tries: 14, top: 160,
};
export const cardOf = (s: State, id: string): Card => ({ sp: id, skin: skinOf(s.owned[id]) });
const begin = (s: State, team: readonly string[], foes: readonly Card[], rule: TwistId, lv: number, rnd: () => number): Fight => {
  const me: State = { ...s, team: team.slice(), bless: null }, heroes = heroUnits(me, calc(me).mods);
  for (const u of heroes) u.skin = cardOf(s, u.sp).skin;
  // As grown up as yours, so that nobody stands there twice as big.
  const form = heroes.map((u) => u.form).sort((a, b) => a - b)[1] ?? 0;
  return new Fight({ heroes, waves: [foes.map((c) => ({ sp: c.sp, lv, rank: 1, guise: c.skin, form }))], flasks: DUEL.flasks, twists: [rule], rnd });
};
/** Above zero when your side came out better, on average over a few tries behind the scenes. */
function weigh(s: State, team: readonly string[], foes: readonly Card[], rule: TwistId, lv: number): number {
  const [p, g] = hardHands(DUEL.hands[0], DUEL.hands[1], [rule]);
  let sum = 0;
  for (let k = 0; k < DUEL.tries; k++) {
    const r = seeded(k * 977 + 13), f = begin(s, team, foes, rule, lv, r);
    run(f, r, p, g);
    const left = (u: { hp: number; max: number }[]): number => u.reduce((a, x) => a + Math.max(0, x.hp), 0) / Math.max(1, u.reduce((a, x) => a + x.max, 0));
    sum += left(f.heroes) - left(f.foes);
  }
  return sum / DUEL.tries;
}
function run(f: Fight, r: () => number, p: number, g: number): void {
  const grade = (q = p): 'perfect' | 'good' | 'miss' => { const x = r(); return x < q ? 'perfect' : x < p + g ? 'good' : 'miss'; };
  for (let n = 0; n < 400 && f.round < 30; n++) {
    if (f.phase === 'player') { const a = autoPick(f); if (!a) f.endTurn(); else for (let i = f.begin(a.h, a.i, a.t); i > 0; i--) f.strike(grade()); }
    else if (f.phase === 'enemy') { const b = f.next(); if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, grade(sharp(p, b.intent, i))); }
    else break;
    f.ev.length = 0;
  }
}
/** The level at which these three are a fair fight for those three of yours. */
export function evenLevel(s: State, team: readonly string[], foes: readonly Card[], rule: TwistId): number {
  let lo = 1, hi = DUEL.top;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (weigh(s, team, foes, rule, mid) >= DUEL.end) lo = mid; else hi = mid - 1; }
  return lo;
}
/** The same letter begins the same way for everybody. */
export const startDuel = (s: State, team: readonly string[], foes: readonly Card[], rule: TwistId, seed: number, rnd: () => number = seeded(seed)): Fight => begin(s, team, foes, rule, evenLevel(s, team, foes, rule), rnd);
export function markOf(f: Fight): Mark {
  const hp = f.heroes.reduce((a, h) => a + Math.max(0, h.hp), 0) / f.heroes.reduce((a, h) => a + h.max, 0);
  return { rounds: Math.max(1, Math.min(99, f.round)), up: Math.max(1, f.live.length), hp: Math.max(0, Math.min(100, Math.round(hp * 100))) };
}
