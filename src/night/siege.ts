import { RARITIES, SP, SPECIES, type Rarity } from '../core/data';
import { canCome, siegeLevel } from '../core/actions';
import { formOf, hearthOf, type Stats } from '../core/calc';
import { HUM, seeded } from '../core/fight';
import type { State } from '../core/state';
import * as N from './core';

/**
 * Hold the gate: a siege of the sanctuary, played as three waves of Night at the Gate.
 * Your own team stands there, your Watchtower shoots along, and your Hearth keeps the lantern burning.
 */
export const WAVES = 3;
/** Perfects on the same creature before it may stay for good. */
export const STAY = 5;
/** Copies that one of your own is worth here, what a level is measured against, and how much a star adds. */
const OWN = 3, STRENGTH = 9, USUAL = 0.6, STAR = 0.05;
const NOTES = [18, 23, 34], BEATS = [40, 40, 48];
/** Light at the start, and for every level of your Hearth. */
export const LAMP = [60, 2];
/** Measured with simulated players, see tests/hold.test.ts. */
export const SIEGE_HP = [680, 2100, 11000];
/** They learn as well: a little stronger with every siege you hold, up to the fortieth. */
export const SIEGE_UP = 0.012;

/** Who is at the gate this time: five creatures, the same ones until this siege is over. Every fourth time one of them is Epic. */
export function guests(s: State): { waves: string[][]; leader: string } {
  const n = s.stats.sieges, r = seeded(n * 7907 + 131), out: string[] = [];
  const take = (rar: Rarity, not: string[] = []): string => {
    const pool = SPECIES.filter((x) => x.rarity === rar && !out.includes(x.id) && !not.includes(x.el) && canCome(s, x.id)), all = pool.length ? pool : SPECIES.filter((x) => x.rarity === rar && !out.includes(x.id));
    const id = all[Math.floor(r() * all.length)].id;
    out.push(id);
    return id;
  };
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
  const r = N.empty((s.stats.sieges + 1) * 48611), g = guests(s);
  r.max = r.light = LAMP[0] + LAMP[1] * hearthOf(s);
  for (const id of s.team) {
    const o = s.owned[id], lv = formOf(o.lv), u: N.Unit = { sp: id, n: OWN, lv, grow: 1, rest: 0, dealt: 0, own: SP[id].name };
    u.grow = worth(s, id) / N.powOf(u);
    r.team.push(u);
  }
  const twist = (['plain', 'pairs', 'feints'] as const)[s.stats.sieges % 3];
  r.siege = { hp: SIEGE_HP.map((x) => Math.round(x * (1 + SIEGE_UP * Math.min(40, s.stats.sieges)))), beats: BEATS, tower: st.tower * 0.4, room: r.team.length + 5, roads: g.waves.map((sp, i) => ({ sp, twist: i ? (i === 1 ? twist : 'plain') : 'plain', leader: [sp[0], sp[1], g.leader][i], notes: NOTES[i] })) };
  r.roads = N.paths(r);
  return r;
}
/** Share of the wards that were Perfect, and what that does to the spoils: the same steps as Resonance. */
export const shareOf = (r: N.Run): number => r.perfects / Math.max(1, r.hits + r.misses);
export const payOf = (r: N.Run): number => HUM.pay[[0.5, 0.7, 0.85].filter((x) => shareOf(r) >= x).length];
/** Who was won over often enough to stay for good, rarest first. */
export function mayStay(s: State, r: N.Run): string[] {
  const all = new Set(guests(s).waves.flat());
  return [...all].filter((id) => (r.caught[id] ?? 0) >= STAY).sort((a, b) => RARITIES.indexOf(SP[b].rarity) - RARITIES.indexOf(SP[a].rarity) || (r.caught[b] ?? 0) - (r.caught[a] ?? 0));
}
