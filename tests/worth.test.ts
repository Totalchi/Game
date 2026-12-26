import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { calc } from '../src/core/calc';
import { INTENT } from '../src/core/data';
import { EASE, Fight, HUM, heroUnits, humTier, seeded, spoils, stageLevel, stageWaves } from '../src/core/fight';
import { fresh, sanitize } from '../src/core/state';
import { MOON } from '../src/core/hard';
import { SKILLS, manage, playFight, type Skill } from './sim';

const NOW = 1_700_000_000_000;
/** A player who plays well, from the start up to `to`. Before every new stage each kind of hand gets a few tries. */
function road(to: number, look: Skill[], tries = 6): { stage: number; wins: number[]; faint: number }[] {
  const r = seeded(5), s = fresh(0), out: { stage: number; wins: number[]; faint: number }[] = [], seen = new Set<number>();
  let fails = 0;
  for (let n = 0; n < 400 && s.best < to; n++) {
    manage(s, r);
    const st = calc(s), next = s.best + 1;
    if (!seen.has(next)) {
      seen.add(next);
      let faint = 0;
      const wins = look.map((k, q) => { let w = 0; for (let i = 0; i < tries; i++) { const g = seeded(i * 77 + next), f = A.startStage(s, st, next, g); playFight(f, k, g); if (f.phase === 'won') w++; if (!q) faint += f.heroes.filter((h) => h.hp <= 0).length; } return w / tries; });
      out.push({ stage: next, wins, faint: faint / tries });
    }
    const stage = fails > 0 ? Math.max(1, s.best - 1) : next, f = A.startStage(s, st, stage, r), secs = playFight(f, SKILLS.mid, r) + 12;
    if (f.phase === 'won') { A.winStage(s, st, f, stage, r); if (fails) fails--; } else { fails = 3; A.learn(s, stage); }
    A.passTime(s, st, secs);
  }
  return out;
}
const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / x.length;

describe('danger', () => {
  it('starts gently, then takes something from everyone, and Auto cannot keep up', () => {
    const all = road(26, [SKILLS.mid, SKILLS.new, SKILLS.auto]), first = all.slice(0, 4), later = all.filter((x) => x.stage > 12);
    expect(Math.min(...first.map((x) => x.wins[1]))).toBeGreaterThanOrEqual(0.66);
    expect(mean(later.map((x) => x.faint))).toBeGreaterThan(0.4);
    // The very first try. Whoever loses brings more of their own strength the next time (see hard.test.ts).
    expect(mean(later.map((x) => x.wins[0]))).toBeGreaterThan(0.28);
    expect(mean(later.map((x) => x.wins[0]))).toBeLessThan(0.8);
    expect(mean(later.map((x) => x.wins[1]))).toBeLessThan(mean(later.map((x) => x.wins[0])));
    expect(mean(later.map((x) => x.wins[2]))).toBeLessThan(0.3);
  }, 40000);
  it('lowers a few stages that were a wall, and never by more than the neighbours differ', () => {
    for (const [k, v] of Object.entries(EASE)) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(8); expect(stageWaves(Number(k)).flat()[0].lv).toBeGreaterThan(stageLevel(Math.max(1, Number(k) - 12))); }
  });
  it('climbs without a gap', () => {
    for (let n = 1; n < 130; n++) { const d = stageLevel(n + 1) - stageLevel(n); expect(d).toBeGreaterThan(0); expect(d).toBeLessThan(5); }
  });
  it('lets a third of a heavy blow and a Nova through a Perfect, and nothing of the others', () => {
    for (const intent of ['heavy', 'nova', 'sweep', 'flurry'] as const) {
      const s = fresh(NOW), f = new Fight({ heroes: heroUnits(s, calc(s).mods), waves: stageWaves(12), flasks: 0, rnd: seeded(2) });
      for (const x of f.foes) { x.intent = intent; x.wards = Array(INTENT[intent].hits).fill('ember'); }
      f.endTurn();
      const b = f.next();
      if (!b || b === 'quiet') throw new Error('no blow');
      const before = f.heroes.map((h) => h.hp + h.shield);
      for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, 'perfect');
      const lost = f.heroes.reduce((a, h, i) => a + before[i] - h.hp - h.shield, 0);
      if (INTENT[intent].pierce) expect(lost, intent).toBeGreaterThan(0); else expect(lost, intent).toBe(0);
    }
  });
});

describe('resonance', () => {
  const start = (): Fight => { const s = fresh(NOW); return new Fight({ heroes: heroUnits(s, calc(s).mods), waves: stageWaves(9), flasks: 0, rnd: seeded(4) }); };
  it('grows with Perfects, shrinks with misses and fades every round', () => {
    const f = start(), h = f.heroes[0], hit = (g: 'perfect' | 'miss'): void => { h.acted = false; f.focus = 5; for (let i = f.begin(h, 0, f.up[0]); i > 0; i--) f.strike(g); };
    for (const x of f.foes) { x.hp = x.max = 1e9; }
    hit('perfect'); const a = f.hum;
    expect(a).toBeGreaterThan(0);
    hit('miss');
    expect(f.hum).toBeLessThan(a);
    f.hum = 90;
    const n = f.round;
    f.endTurn();
    for (let k = 0; k < 40 && f.round === n; k++) { const b = f.next(); if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, 'good'); }
    expect(f.round).toBeGreaterThan(n);
    expect(f.hum).toBeLessThan(90);
    expect(f.hum).toBeGreaterThanOrEqual(0);
  });
  it('raises the spoils and nothing else', () => {
    const won = (hum: number, auto: boolean): ReturnType<typeof A.winStage> => { const s = fresh(NOW); s.best = 8; s.stars = Array(8).fill(7); const f = start(); f.phase = 'won'; f.hum = hum; f.auto = auto; return A.winStage(s, calc(s), f, 8, seeded(1)); };
    const base = won(0, false).loot.essence;
    HUM.tiers.forEach((t, i) => expect(won(t, false).loot.essence / base).toBeCloseTo(HUM.pay[i + 1], 5));
    expect(won(100, true).loot.essence).toBeCloseTo(base, 5);
    expect(won(100, false).loot.xp).toBe(won(0, false).loot.xp);
    expect(HUM.pay.map((_, i) => humTier([0, ...HUM.tiers][i]))).toEqual([0, 1, 2, 3]);
  });
  it('pays good hands more than careless ones', () => {
    const run = (k: Skill): number => mean(Array.from({ length: 40 }, (_, i) => { const r = seeded(i), s = fresh(0); s.best = 8; for (const id of s.team) s.owned[id].lv = 20; const f = A.startStage(s, calc(s), 7, r); playFight(f, k, r); return spoils(f); }));
    expect(run(SKILLS.pro)).toBeGreaterThan(run(SKILLS.new) + 0.15);
  });
});

describe('auto', () => {
  it('only walks where you have won, never first and never past a stray', () => {
    const s = fresh(NOW);
    expect(A.mayAuto(s, 1)).toBe(false);
    s.best = 6; s.stars = [7, 7, 7, 7 | MOON, 7 | MOON, 7 | MOON];
    expect([0, 1, 6, 7, 20].map((n) => A.mayAuto(s, n))).toEqual([false, true, true, false, false]);
    s.strays = [{ st: 5, sp: 'ashling', shiny: false }];
    expect(A.mayAuto(s, 5)).toBe(false);
  });
  it('earns no stars beyond the first', () => {
    const s = fresh(NOW), r = seeded(3);
    s.best = 3; s.stars = [1, 1, 1];
    for (const id of s.team) s.owned[id].lv = 30;
    const f = A.startStage(s, calc(s), 2, r); playFight(f, SKILLS.pro, r);
    expect(f.phase).toBe('won');
    f.auto = true; A.winStage(s, calc(s), f, 2, r);
    expect(s.stars[1]).toBe(1);
    f.auto = false; A.winStage(s, calc(s), f, 2, r);
    expect(A.countStars(s.stars[1])).toBe(3);
  });
});

describe('what the game learns about your hands', () => {
  it('moves slowly, stays in bounds and survives a broken save', () => {
    const s = fresh(NOW);
    for (let i = 0; i < 500; i++) { A.feel(s, 'perfect'); A.late(s, 90); }
    expect(s.hand[0]).toBeGreaterThan(0.95); expect(s.hand[0]).toBeLessThanOrEqual(1); expect(s.hand[1]).toBeLessThan(0.05);
    expect(s.hand[2]).toBe(70);
    for (let i = 0; i < 500; i++) A.late(s, -90);
    expect(s.hand[2]).toBe(-35);
    for (const bad of [null, 'x', [], [9, 9, 9e9], [NaN, -1, 'a'], { 0: 1 }]) {
      const q = sanitize({ ...fresh(NOW), hand: bad }, NOW)!.hand;
      expect(q).toHaveLength(3);
      expect(q.every(Number.isFinite)).toBe(true);
      expect(q[0] + q[1]).toBeLessThanOrEqual(1);
      expect(Math.abs(q[2])).toBeLessThanOrEqual(70);
    }
  });
});
