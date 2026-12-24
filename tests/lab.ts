/**
 * The combat lab. Simulated players with one thing taken away from them (restricted play, after Jaffe et al. 2012)
 * show what each part of the fights is worth. Everything is expressed in one currency: how strong a team has to be
 * to win half of its fights. A player who needs 0.80 does with 80% of the strength what the reference does with 100%.
 *
 *   npx vite-node tests/lab.run.ts early|mid|late
 *
 * prints the main table. The results and what was done with them are in docs/RESEARCH.md.
 */
import { SPECIES } from '../src/core/data';
import { calc } from '../src/core/calc';
import { autoPick, Fight, heroUnits, seeded, stageLevel, stageWaves, type Grade, type Unit } from '../src/core/fight';
import { fresh, own } from '../src/core/state';

export interface Act { h: Unit; i: number; t: Unit | null }
export type Policy = (f: Fight, r: () => number, k: Timing) => Act | null;
/** `ward` is set when defending goes better or worse than attacking. */
export interface Timing { perfect: number; good: number; ward?: Timing }
export const TIMING: Record<string, Timing> = { none: { perfect: 0, good: 0 }, good: { perfect: 0, good: 1 }, new: { perfect: 0.15, good: 0.45 }, mid: { perfect: 0.4, good: 0.45 }, pro: { perfect: 0.75, good: 0.22 }, all: { perfect: 1, good: 0 } };
const grade = (k: Timing, r: () => number): Grade => { const x = r(); return x < k.perfect ? 'perfect' : x < k.perfect + k.good ? 'good' : 'miss'; };

/** A copy that can be played on without touching the original. */
export function clone(f: Fight, r: () => number): Fight {
  const c = Object.create(Fight.prototype) as Record<string, unknown>, o = f as unknown as Record<string, unknown>, seen = new Map<Unit, Unit>();
  const u = (x: Unit): Unit => { let y = seen.get(x); if (!y) seen.set(x, (y = { ...x, st: { ...x.st }, fears: x.fears.slice(), wards: x.wards.slice() })); return y; };
  Object.assign(c, o);
  c.heroes = f.heroes.map(u); c.foes = f.foes.map(u); c.queue = (o.queue as Unit[]).map(u); c.ev = []; c.counts = { ...f.counts }; c.log = { ...f.log }; c.r = r; c.blow = null; c.cur = null; c.got = null;
  return c as unknown as Fight;
}
const play = (f: Fight, a: Act | null, r: () => number, k: Timing): void => { if (!a) { f.endTurn(); return; } for (let n = f.begin(a.h, a.i, a.t); n > 0; n--) f.strike(grade(k, r)); f.ev.length = 0; };
const defend = (f: Fight, r: () => number, k: Timing): void => { const b = f.next(); if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, grade(k.ward ?? k, r)); f.ev.length = 0; };

/** Every sensible thing to do now. */
export function options(f: Fight): Act[] {
  const out: Act[] = [];
  for (const h of f.heroes) for (let i = 0; i < 4; i++) {
    if (!f.canUse(h, i)) continue;
    const mv = f.moveOf(h, i);
    if (mv.aim === 'foe') for (const t of f.up) out.push({ h, i, t });
    else if (mv.aim === 'ally') for (const t of f.live) out.push({ h, i, t });
    else out.push({ h, i, t: null });
  }
  return out;
}
const worth = (f: Fight): number => {
  if (f.phase === 'won') return 6 + f.live.reduce((a, h) => a + h.hp / h.max, 0);
  if (f.phase === 'lost') return -6;
  const later = f.waves.length - 1 - f.wave;
  return f.heroes.reduce((a, h) => a + (h.hp > 0 ? 0.55 + 0.9 * (h.hp / h.max) + 0.25 * Math.min(1, h.shield / h.max) + 0.15 * (h.spirit / 100) + 0.05 * h.flow : 0), 0)
    - f.up.reduce((a, x) => a + (x.rank === 2 ? 3 : x.rank ? 1.6 : 1) * (0.35 + (x.hp + x.shield) / x.max) - (x.broken === 2 ? 0.25 : 0.03 * (x.guardMax - x.guard)), 0) - later * 2.2 + 0.05 * f.focus;
};
/** The rest of the fight as the automatic player would finish it. */
const rollout = (f: Fight, a: Act | null, seed: number, k: Timing, allow: (f: Fight, a: Act) => boolean): number => {
  const q = seeded(seed), c = clone(f, q), start = c.round;
  play(c, a && { h: c.unit(a.h.uid)!, i: a.i, t: a.t ? c.unit(a.t.uid)! : null }, q, k);
  for (let g = 0; g < 500 && c.round < start + 25; g++) {
    if (c.phase === 'player') {
      const low = c.live.find((h) => h.hp < h.max * 0.3);
      if (low && c.flasks) c.flask(low);
      const p = autoPick(c);
      play(c, p && allow(c, p) ? p : null, q, k);
    } else if (c.phase === 'enemy') defend(c, q, k); else break;
  }
  return worth(c);
};
/**
 * Plays every option out to the end in its head, then looks harder at the best few. Because the imagined rest is played by
 * the automatic player, choosing the best option can only improve on it: a fair upper estimate of what thinking is worth.
 */
export const planner = (allow: (f: Fight, a: Act) => boolean = () => true, first = 3, more = 9, keep = 4): Policy => (f, r, k) => {
  const list: (Act | null)[] = [...options(f).filter((a) => allow(f, a)), null];
  if (list.length === 1) return null;
  const seed = Math.floor(r() * 1e9);
  const sums = list.map((a) => { let v = 0; for (let n = 0; n < first; n++) v += rollout(f, a, seed + n, k, allow); return v; });
  const top = list.map((_, i) => i).sort((a, b) => sums[b] - sums[a]).slice(0, keep);
  for (const i of top) for (let n = first; n < first + more; n++) sums[i] += rollout(f, list[i], seed + n, k, allow);
  return list[top.reduce((a, b) => (sums[b] > sums[a] ? b : a))];
};
export const auto: Policy = (f) => autoPick(f);
export const random: Policy = (f, r) => { const o = options(f); return o.length ? o[Math.floor(r() * o.length)] : null; };
/** One button: the light move, always on the first Wraith. */
export const spam: Policy = (f) => { const h = f.heroes.find((x) => f.canUse(x, 0)); return h ? { h, i: 0, t: f.up[0] } : null; };
/** Only looks at the number on the button. */
export const greedy: Policy = (f) => { let b: Act | null = null, top = 0; for (const a of options(f)) { if (a.t?.hero || !f.moveOf(a.h, a.i).pow) continue; const v = (f.moveOf(a.h, a.i).aim === 'foes' ? f.up : [a.t!]).reduce((q, x) => q + f.preview(a.h, a.i, x).dmg, 0) / a.h.atk; if (v > top) { top = v; b = a; } } return b; };

export interface Result { won: boolean; rounds: number; used: number[]; acts: number; reactions: number; breaks: number; hp: number }
export function fight(team: string[], stage: number, power: number, p: Policy, k: Timing, seed: number, tweak?: (f: Fight) => void): Result {
  const r = seeded(seed), s = fresh(0), lv = Math.max(3, Math.min(100, Math.round(stageLevel(stage)) + 2));
  for (const id of team) s.owned[id] = own(lv);
  s.team = team.slice();
  const heroes = heroUnits(s, calc(s).mods);
  for (const h of heroes) { h.max *= power; h.hp = h.max; h.atk *= power; }
  const f = new Fight({ heroes, waves: stageWaves(stage), flasks: 1, rnd: r }), used = [0, 0, 0, 0];
  tweak?.(f);
  let acts = 0;
  for (let g = 0; g < 900 && f.round < 40; g++) {
    if (f.phase === 'player') {
      const low = f.live.find((h) => h.hp < h.max * 0.3);
      if (low && f.flasks) f.flask(low);
      const a = p(f, r, k);
      if (a) { used[a.i]++; acts++; }
      play(f, a, r, k);
    } else if (f.phase === 'enemy') defend(f, r, k); else break;
  }
  return { won: f.phase === 'won', rounds: f.round, used, acts, reactions: f.counts.reactions, breaks: f.counts.breaks, hp: f.live.reduce((a, h) => a + h.hp / h.max, 0) / 3 };
}
export const ERAS: Record<string, number[]> = { early: [12, 14, 16, 18, 20], mid: [34, 36, 38, 40, 45], late: [72, 75, 78, 80, 88] };
export function randomTeams(n: number, seed: number): string[][] {
  const r = seeded(seed), ids = SPECIES.map((x) => x.id);
  return Array.from({ length: n }, () => { const t: string[] = []; while (t.length < 3) { const id = ids[Math.floor(r() * ids.length)]; if (!t.includes(id)) t.push(id); } return t; });
}
/** A staircase: win and the team gets weaker, lose and it gets stronger. It settles where half the fights are won. */
export function needed(era: string, p: Policy, k: Timing, n: number, seed: number, team?: string[], tweak?: (f: Fight) => void, from = 0): { need: number; rounds: number; used: number[]; reactions: number; breaks: number } {
  const teams = team ? [team] : randomTeams(12, 77), stages = ERAS[era];
  let x = from, sum = 0, m = 0, rounds = 0, reactions = 0, breaks = 0;
  const used = [0, 0, 0, 0];
  for (let j = 0; j < n; j++) {
    const q = fight(teams[j % teams.length], stages[(j * 7 + Math.floor(j / 5)) % stages.length], Math.exp(x), p, k, seed * 1000 + j, tweak);
    x += (q.won ? -1 : 1) * Math.max(0.045, (from ? 0.14 : 0.35) / (1 + j * 0.12));
    x = Math.max(-7, Math.min(5, x));
    if (j >= n * 0.3) { sum += x; m++; rounds += q.rounds; reactions += q.reactions; breaks += q.breaks; q.used.forEach((v, i) => { used[i] += v; }); }
  }
  const all = used.reduce((a, b) => a + b, 0) || 1;
  return { need: Math.exp(sum / m), rounds: rounds / m, used: used.map((v) => Math.round((v / all) * 100)), reactions: reactions / m, breaks: breaks / m };
}
export const playOnce = play, defendOnce = defend;
/** 1 when the fight is won after this choice and an ordinary finish. */
export const winAfter = (f: Fight, a: Act | null, seed: number, k: Timing): number => (rollout(f, a, seed, k, () => true) > 5.5 ? 1 : 0);
