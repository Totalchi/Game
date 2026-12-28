import { SP } from '../src/core/data';
import { seeded, type Grade } from '../src/core/fight';
import type { State } from '../src/core/state';
import { calc } from '../src/core/calc';
import * as N from '../src/night/core';
import * as G from '../src/night/siege';
import { NOKIT, type Kit } from '../src/night/keep';

/** Hands and head of a simulated player: share of Perfects and Goods, and how much thought goes into a choice. */
export interface Who { perfect: number; good: number; wise: boolean; road?: string }
export const NOVICE: Who = { perfect: 0.36, good: 0.4, wise: false }, MIDDLE: Who = { perfect: 0.62, good: 0.28, wise: false }, MIDWISE: Who = { ...MIDDLE, wise: true }, EXPERT: Who = { perfect: 0.85, good: 0.13, wise: true };
/** What a charm is worth on average, in points of win rate, measured by handing it to random players. */
const VALUE: Partial<Record<N.CharmId, number>> = { gift: 20, table: 16, grudge: 14, mixed: 13, blindfold: 13, steady: 12, second: 12, glass: 12, wall: 10, magic: 10, choir: 10, teeth: 9, arms: 9, nerves: 8, drum: 8, showoff: 7, oil: 7, teacup: 6, echo: 6, supper: 5, metronome: 5, signpost: 2, magnet: 2, fast: 2, cradle: 2, few: 1 };
function charm(r: N.Run, all: N.Charm[], w: Who, q: () => number): N.CharmId {
  if (!w.wise) return all[Math.floor(q() * all.length)].id;
  const low = r.light / r.max < 0.5, kinds = new Set(r.team.map((u) => SP[u.sp].el)).size;
  const score = (c: N.Charm): number => (c.id === 'oil' ? (low ? 22 : 7) : c.id === 'mixed' ? (kinds > 3 ? 18 : 6) : c.id === 'few' ? (r.team.length < 4 ? 8 : 0) : c.id === 'glass' || c.id === 'blindfold' ? (w.perfect > 0.8 ? 16 : low ? 0 : 9)
    : c.id[0] === 'b' ? [4, 8, 14, 12, 14, 12, 6][Math.min(6, N.kin(r, c.id.slice(1).toLowerCase() as never))] : VALUE[c.id] ?? 5);
  return all.slice().sort((a, b) => score(b) - score(a))[0].id;
}
/** Feed whoever is already strong, and prefer the colour you have most of. */
function road(r: N.Run, w: Who, q: () => number): N.Road {
  const by = (f: (x: N.Road) => number): N.Road => r.roads.slice().sort((a, b) => f(b) - f(a))[0], u = (id: string): N.Unit | undefined => r.team.find((y) => y.sp === id);
  if (w.road === 'new') return by((x) => x.sp.filter((id) => !u(id)).length);
  if (w.road === 'known') return by((x) => x.sp.filter((id) => u(id)).length);
  if (w.road === 'rare') return by((x) => x.sp.reduce((a, id) => a + N.POW[SP[id].rarity], 0));
  if (w.road === 'many') return by((x) => x.notes);
  if (w.road === 'kin') return by((x) => x.sp.reduce((a, id) => { const el = SP[id].el; return a + (el === 'hollow' ? 3 : N.kin(r, el)); }, 0));
  if (!w.wise || r.roads.length < 2) return r.roads[Math.floor(q() * r.roads.length)];
  const v = (x: N.Road): number => x.sp.reduce((a, id) => { const el = SP[id].el; return a + (u(id) ? 2 : 0) + (el === 'hollow' ? 3 : Math.min(5, N.kin(r, el))) * 0.7; }, 0) - (x.twist === 'plain' || w.perfect > 0.8 ? 0 : 1);
  return r.roads.slice().sort((a, b) => v(b) - v(a))[0];
}
const HARD: Record<N.Twist, number> = { plain: 1, pairs: 1.25, feints: 1.3, veils: 1.4, rush: 1.3 };
/** One wave from the first beat to the last, as this player would play it. Returns how many beats it took. */
export function wave(r: N.Run, x: N.Road, w: Who, q: () => number, parts = 14): number {
  let beats = 0;
  let notes = N.open(r, x), len = N.beatsNow(r);
  // Harder paths, faster nights and the later waves cost everybody some Perfects.
  const k = HARD[x.twist] * (N.ruleOf(r).bare ? 1.15 : 1) * (N.ruleOf(r).quick ? 1.15 : 1) * (N.ruleOf(r).crowd ? 1.08 : 1) * (1 + N.depth(r) * 0.012) * (N.got(r, 'fast') ? 1.12 : 1) * (r.siege?.vows?.includes('quick') ? 1.15 : 1) * (N.got(r, 'blindfold') && x.twist !== 'veils' ? 1.3 : 1) * (1 + (r.night - 1) * 0.02);
  for (let part = 0; part < parts; part++) {
    let i = 0;
    for (let b = 0; b < len && !r.over; b++) {
      beats++;
      N.beat(r, b);
      for (; i < notes.length && notes[i].beat < b + 1 && !r.over; i++) {
        const x = notes[i];
        if (x.done) continue;
        // A guest is sometimes warded off by somebody who only looks at the beat. Keeping a ward down sometimes ends too soon.
        if (x.kind === 'guest') { if (q() < (1 - w.perfect) * 0.35 * k) N.ward(r, x, 'good'); else N.pass(r, x); continue; }
        const e = N.ease(r), miss = Math.min(0.8, (1 - w.perfect - w.good) * k), p = Math.min(0.97, 1 - (1 - w.perfect) * k / Math.pow(e, 1.3)), z = q();
        let g: Grade = z < miss ? 'miss' : z < miss + Math.max(0, 1 - miss - Math.max(0, p)) ? 'good' : 'perfect';
        if (x.kind === 'sleep' && g === 'perfect' && q() < (1 - w.perfect) * 0.3) g = 'good';
        N.ward(r, x, g);
      }
    }
    if (r.over || r.hp <= 0 || !N.bossNow(r)) break;
    if (part + 1 < parts) { for (let b = 0; b < N.LULL; b++) { beats++; N.beat(r, b); } if (r.hp <= 0) break; notes = N.again(r, []); len = 16; }
  }
  return beats;
}
export interface Tale { run: N.Run; won: boolean; left: number[]; light: number[]; beats: number }
export function play(seed: number, w: Who, night = 1, last = N.DAWN, spy: (r: N.Run) => void = () => undefined, parts = 14, extra: N.CharmId[] = [], kit: Kit = NOKIT): Tale {
  const r = N.begin(seed, night, ['ashling', 'drippet', 'sporeling', 'zephyrkin'][seed % 4], night, kit), q = seeded(seed * 31 + 7), left: number[] = [], light: number[] = [];
  let beats = 0;
  r.extra = extra;
  if (kit.house.pocket) N.take(r, charm(r, N.charmsFor(r, true), w, q));
  for (;;) {
    const x = road(r, w, q);
    beats += wave(r, x, w, q, parts);
    left.push(r.hp / r.full);
    if (!r.over) N.close(r);
    light.push(r.light);
    spy(r);
    if (r.over) return { run: r, won: false, left, light, beats };
    if (r.wave >= last) return { run: r, won: true, left, light, beats };
    // Somebody who thinks sends a poor offer back, others do now and then.
    if (N.rollsLeft(r) > 0 && (w.wise ? N.charmsFor(r).every((c) => c.rare === 0) : q() < 0.3)) r.rolls++;
    N.take(r, charm(r, N.charmsFor(r), w, q));
    N.next(r);
  }
}
export function many(n: number, w: Who, night = 1, kit: Kit = NOKIT, extra: N.CharmId[] = []): { won: number; wave: number; beats: number; left: number[]; bound: number; top: number } {
  const all = Array.from({ length: n }, (_, i) => play(i + 1, w, night, N.DAWN, undefined, 14, extra, kit)), mid = (v: number[]): number => v.sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;
  return { won: all.filter((t) => t.won).length / n, wave: mid(all.map((t) => t.run.wave)), beats: mid(all.map((t) => t.beats)), bound: mid(all.map((t) => t.run.bound)), top: mid(all.map((t) => t.run.top)), left: Array.from({ length: 15 }, (_, i) => { const v = all.filter((t) => t.left.length > i).map((t) => t.left[i]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : -1; }) };
}

/** One siege of the sanctuary, held at the gate. */
export function siege(s: State, w: Who, seed: number): { run: N.Run; won: boolean; beats: number; left: number[] } {
  const r = G.openGate(s, calc(s)), q = seeded(seed * 131 + 5), left: number[] = [];
  let beats = 0;
  for (;;) {
    const boss = N.bossNow(r);
    beats += wave(r, r.roads[0], w, q, 14);
    left.push(r.hp / r.full);
    if (!r.over) N.close(r);
    if (r.over || boss) return { run: r, won: !r.over, beats, left };
    N.take(r, charm(r, N.charmsFor(r), w, q));
    N.next(r);
  }
}
