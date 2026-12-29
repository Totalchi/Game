import { RARITIES, SP, SPECIES, type Rarity } from '../core/data';
import { about } from '../core/nightfolk';
import { canCome, siegeLevel, strayTime } from '../core/actions';
import { formOf, hearthOf, type Stats } from '../core/calc';
import { HUM, seeded } from '../core/fight';
import { OATH_K } from '../core/vows';
import type { State } from '../core/state';
import * as N from './core';

/**
 * Hold the gate: a siege of the sanctuary, played as three waves of Beatstiary.
 * Your own team stands there, your Watchtower shoots along, and your Hearth keeps the lantern burning.
 */
/** Perfects on the same creature before it may stay for good. */
export const STAY = 5;
/** Copies that one of your own is worth here, what a level is measured against, and how much a star adds. */
const OWN = 3, STRENGTH = 9, USUAL = 0.6, STAR = 0.05;
const NOTES = [18, 23, 34], BEATS = [40, 40, 48];
/** Light at the start, and for every level of your Hearth. */
export const LAMP = [60, 2];
/** Measured with simulated players, see tests/hold.test.ts. */
export const SIEGE_HP = [720, 2300, 12200];
/** They learn as well: a little stronger with every siege you hold, up to the fortieth. */
export const SIEGE_UP = 0.012;
/** Stragglers before the first boss: two short waves. The first ones are gentle, and every stage they come back stronger. */
export const FEW = { notes: [14, 23], beats: [28, 36] };
/** What the second of those waves does: plain at first, then two at once, and from stage 5 on now and then a false one. */
const fewTwist = (best: number): N.Twist => (best < 3 ? 'plain' : best < 5 || best % 2 === 0 ? 'pairs' : 'feints');
export const FEW_HP = [450, 1450], FEW_UP = 0.085;
/** After every try you lose, this part of them is still there. So a gate always gives way in the end. */
export const FEW_LEFT = 0.82;

/** Who is at the gate this time: five creatures, the same ones until this siege is over. Every fourth time one of them is Epic. */
export function guests(s: State): { waves: string[][]; leader: string } {
  const few = strayTime(s), n = few ? 900 + s.best : s.stats.sieges, r = seeded(n * 7907 + 131), out: string[] = [];
  const take = (rar: Rarity, not: string[] = []): string => {
    // The colour gives way before the place does: nobody turns up from where you have not been.
    const near = SPECIES.filter((x) => x.rarity === rar && !out.includes(x.id) && canCome(s, x.id)), pool = near.filter((x) => !not.includes(x.el)), all = [pool, near, SPECIES.filter((x) => x.rarity === rar && !out.includes(x.id) && about(s, x.id))].find((v) => v.length)!;
    const id = all[Math.floor(r() * all.length)].id;
    out.push(id);
    return id;
  };
  if (few) {
    const a = take('common'), b = take('common', [SP[a].el]), c = take(s.best < 5 ? 'common' : 'rare', [SP[a].el, SP[b].el]);
    return { waves: [[a, b], [a, b, c]], leader: c };
  }
  // Different colours, or there would be nothing to read.
  const a = take('common'), b = take('common', [SP[a].el]), c = take('rare', [SP[a].el, SP[b].el]), d = take('common', [SP[b].el]), e = take(n % 4 === 3 ? 'epic' : 'rare', [SP[a].el, SP[d].el]);
  return { waves: [[a, b, c], [b, d, c], [a, d, e]], leader: e };
}
/** How strong one of your own is here: its level against theirs, and its stars. Its rarity does not matter, so nobody has to leave a friend at home. */
export function worth(s: State, id: string): number {
  const o = s.owned[id];
  return STRENGTH * Math.max(0.6, Math.min(1.6, o.lv / siegeLevel(s) / USUAL)) * (1 + STAR * o.star);
}
export function openGate(s: State, st: Stats): N.Run {
  const r = N.empty((strayTime(s) ? 900 + s.best : s.stats.sieges + 1) * 48611), g = guests(s);
  r.max = r.light = LAMP[0] + LAMP[1] * hearthOf(s);
  for (const id of s.team) {
    const o = s.owned[id], lv = formOf(o.lv), u: N.Unit = { sp: id, n: OWN, lv, grow: 1, rest: 0, dealt: 0, own: SP[id].name };
    u.grow = worth(s, id) / N.powOf(u);
    r.team.push(u);
  }
  if (strayTime(s)) {
    const k = (1 + FEW_UP * (s.best - 2)) * Math.pow(FEW_LEFT, Math.min(4, s.turned));
    r.siege = { hp: FEW_HP.map((x) => Math.round(x * k)), beats: FEW.beats, tower: st.tower * 0.4, room: r.team.length + 5, roads: g.waves.map((sp, i) => ({ sp, twist: i ? fewTwist(s.best) : s.best > 6 ? 'pairs' : 'plain', leader: i ? g.leader : sp[0], notes: FEW.notes[i] })) };
    r.roads = N.paths(r);
    return r;
  }
  const twist = (['plain', 'pairs', 'feints'] as const)[s.stats.sieges % 3];
  if (s.oath.includes('dry')) r.light = Math.ceil(r.max * OATH_K.dry);
  r.siege = { hp: SIEGE_HP.map((x) => Math.round(x * (1 + SIEGE_UP * Math.min(40, s.stats.sieges)))), beats: BEATS, tower: st.tower * 0.4, room: r.team.length + 5, vows: s.oath, roads: g.waves.map((sp, i) => ({ sp, twist: i ? (i === 1 ? twist : 'plain') : 'plain', leader: [sp[0], sp[1], g.leader][i], notes: NOTES[i] })) };
  r.roads = N.paths(r);
  return r;
}
/** Share of the wards that were Perfect, and from which share on it pays more: the same steps as Resonance. */
export const shareOf = (r: N.Run): number => r.perfects / Math.max(1, r.hits + r.misses);
export const STEPS: readonly (readonly [share: number, pay: number])[] = [[0.5, HUM.pay[1]], [0.7, HUM.pay[2]], [0.85, HUM.pay[3]]];
export const payOf = (r: N.Run): number => STEPS.reduce((a, [x, pay]) => (shareOf(r) >= x ? pay : a), HUM.pay[0]);
/** How many Perfects more would have paid more, and how much. */
export function nearly(r: N.Run): { more: number; pay: number } | null {
  const next = STEPS.find(([x]) => shareOf(r) < x);
  return next ? { more: Math.max(1, Math.ceil(next[0] * (r.hits + r.misses) - 1e-9) - r.perfects), pay: next[1] } : null;
}
/** Who was won over often enough to stay for good, rarest first. */
export function mayStay(s: State, r: N.Run): string[] {
  const all = new Set(guests(s).waves.flat()), few = strayTime(s) && ![...all].some((id) => r.caught[id]);
  return [...all].filter((id) => few || (r.caught[id] ?? 0) >= (strayTime(s) ? 1 : STAY)).sort((a, b) => RARITIES.indexOf(SP[b].rarity) - RARITIES.indexOf(SP[a].rarity) || (r.caught[b] ?? 0) - (r.caught[a] ?? 0));
}
