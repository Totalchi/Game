import { describe, expect, it } from 'vitest';
import { FEARS, INTENT, REACTION, REGIONS, SP, SPECIES, WARDS, reactionOf } from '../src/core/data';
import { calc } from '../src/core/calc';
import { BLOCK, Fight, deepWaves, heroUnits, rehearse, seeded, siegeWaves, stageWaves } from '../src/core/fight';
import { fresh, type State } from '../src/core/state';

const team = (ids: string[], lv = 20): State => {
  const s = fresh(0);
  s.owned = Object.fromEntries(ids.map((id) => [id, { lv, star: 0, copies: 0, shiny: false, charms: [] }]));
  s.team = ids;
  return s;
};
const duel = (ids: string[], foe = 'sporeling', lv = 20, rank: 0 | 1 | 2 = 0, rnd = seeded(1)): Fight => new Fight({ heroes: heroUnits(team(ids), {}), waves: [[{ sp: foe, lv, rank }]], flasks: 1, rnd });
const enemyTurn = (f: Fight, g: 'perfect' | 'good' | 'miss'): void => {
  f.endTurn();
  while (f.phase === 'enemy') { const b = f.next(); if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, g); }
};

describe('attacking', () => {
  it('costs focus, uses up the turn of that creature and hurts more with better timing', () => {
    const hurt = (g: 'perfect' | 'good' | 'miss'): number => { const f = duel(['ashling', 'drippet'], 'sporeling', 40); const h = f.heroes[0], hp = f.foes[0].hp; f.begin(h, 0, f.foes[0]); f.strike(g); expect(h.acted).toBe(true); expect(f.canUse(h, 0)).toBe(false); expect(f.focus).toBe(1); return hp - f.foes[0].hp; };
    expect(hurt('perfect')).toBeGreaterThan(hurt('good'));
    expect(hurt('good')).toBeGreaterThan(hurt('miss'));
    expect(hurt('miss')).toBeGreaterThan(0);
  });
  it('removes guard only with a feared element, and an empty guard breaks the foe', () => {
    const f = duel(['ashling'], 'sporeling', 60), foe = f.foes[0];
    expect(foe.fears).toContain('ember');
    foe.guard = 1;
    f.begin(f.heroes[0], 0, foe);
    f.strike('good');
    expect(foe.broken).toBe(2);
    expect(foe.intent).toBeNull();
    const hp = f.heroes[0].hp;
    enemyTurn(f, 'miss');
    expect(f.heroes[0].hp).toBe(hp);
    enemyTurn(f, 'miss');
    expect(f.heroes[0].hp).toBeLessThan(hp);
    expect(foe.guard).toBe(foe.guardMax);
  });
  it('leaves a mark, and a second element sets off the right reaction', () => {
    for (const a of WARDS) for (const b of WARDS) if (a !== b) expect(reactionOf(a, b), `${a}+${b}`).toBe(reactionOf(b, a));
    expect(new Set(WARDS.flatMap((a) => WARDS.filter((b) => b !== a).map((b) => reactionOf(a, b)))).size).toBe(6);
    expect(Object.keys(REACTION)).toHaveLength(7);
    const f = duel(['ashling', 'drippet'], 'mossgrave', 90), foe = f.foes[0];
    f.begin(f.heroes[0], 0, foe); f.strike('good');
    expect(foe.mark).toBe('ember');
    expect(f.preview(f.heroes[1], 0, foe).react).toBe('steam');
    f.begin(f.heroes[1], 0, foe); f.strike('good');
    expect(foe.mark).toBeNull();
    expect(foe.st.weak).toBeGreaterThan(0);
    expect(f.counts.reactions).toBe(1);
  });
  it('lets ultimates wait for spirit and level 5', () => {
    const f = duel(['ashling']);
    expect(f.canUse(f.heroes[0], 2)).toBe(false);
    f.heroes[0].spirit = 100;
    expect(f.canUse(f.heroes[0], 2)).toBe(true);
    f.heroes[0].lv = 4;
    expect(f.canUse(f.heroes[0], 2)).toBe(false);
  });
});

describe('defending', () => {
  it('blocks everything with a perfect ward, half with a good one', () => {
    const lose = (g: 'perfect' | 'good' | 'miss'): number => { const f = duel(['ashling', 'drippet'], 'sporeling', 20, 0, seeded(4)); f.heroes.forEach((h) => { h.acted = true; }); const a = f.heroes.reduce((x, h) => x + h.hp, 0); enemyTurn(f, g); return a - f.heroes.reduce((x, h) => x + h.hp, 0); };
    expect(BLOCK.perfect).toBe(0);
    expect(lose('perfect')).toBe(0);
    expect(lose('good')).toBeGreaterThan(0);
    expect(lose('miss')).toBeGreaterThan(lose('good') * 1.8);
  });
  it('answers a perfect ward with a counter, focus and a crack in the guard', () => {
    const f = duel(['ashling'], 'sporeling', 60, 0, seeded(2)), foe = f.foes[0], hp = foe.hp, g = foe.guard;
    enemyTurn(f, 'perfect');
    if (f.counts.parries) { expect(foe.hp).toBeLessThan(hp); expect(foe.guard).toBeLessThan(g); }
    expect(f.focus).toBeGreaterThanOrEqual(1);
  });
  it('shows the coming blow before you choose', () => {
    for (let stage = 1; stage <= 60; stage++) {
      const f = new Fight({ heroes: heroUnits(team(['ashling', 'drippet', 'sporeling']), {}), waves: stageWaves(stage), flasks: 0, rnd: seeded(stage) });
      for (const x of f.up) { expect(x.intent).not.toBeNull(); expect(x.wards).toHaveLength(INTENT[x.intent!].hits); }
    }
  });
  it('protects creatures that did not act', () => {
    const run = (acted: boolean): number => { const f = duel(['ashling'], 'sporeling', 20, 0, seeded(9)); f.heroes[0].acted = acted; const hp = f.heroes[0].hp; enemyTurn(f, 'miss'); return hp - f.heroes[0].hp; };
    expect(run(false)).toBeCloseTo(run(true) * 0.6, 3);
  });
  it('sends taunted Wraiths to the right creature', () => {
    const f = duel(['ashling', 'drippet'], 'sporeling');
    f.heroes[1].st.taunt = 2;
    f.foes[0].intent = 'hit';
    expect(f.aimOf(f.foes[0])).toBe(f.heroes[1]);
  });
});

describe('whole fights', () => {
  it('always end, never leave impossible numbers, for every species and stage', () => {
    const ids = SPECIES.map((s) => s.id);
    for (let n = 0; n < 240; n++) {
      const r = seeded(n + 1), stage = 1 + (n % 70), lv = Math.max(1, Math.round(stage * (0.4 + r() * 1.6)));
      const t = [ids[n % ids.length], ids[(n * 7 + 3) % ids.length], ids[(n * 5 + 8) % ids.length]].filter((x, i, a) => a.indexOf(x) === i);
      const f = new Fight({ heroes: heroUnits(team(t, Math.min(100, lv)), {}), waves: n % 9 === 0 ? siegeWaves(lv * 2, n) : n % 7 === 0 ? deepWaves(stage, lv * 1.5, n) : stageWaves(stage), flasks: 2, tower: n % 9 === 0 ? 5 : 0, rnd: r });
      rehearse(f, r, 0.4, 0.4);
      for (const u of [...f.heroes, ...f.foes]) { expect(Number.isFinite(u.hp)).toBe(true); expect(u.hp).toBeGreaterThanOrEqual(0); expect(u.hp).toBeLessThanOrEqual(u.max + 1e-6); expect(u.guard).toBeGreaterThanOrEqual(0); }
      expect(f.focus).toBeLessThanOrEqual(f.focusMax);
      expect(f.phase === 'won' || f.phase === 'lost' || f.round >= 45).toBe(true);
    }
  });
  it('carry on with the next wave and end when the last one falls', () => {
    const f = new Fight({ heroes: heroUnits(team(['ashling', 'drippet'], 90), {}), waves: [[{ sp: 'sporeling', lv: 1, rank: 0 }], [{ sp: 'sporeling', lv: 1, rank: 0 }]], flasks: 0, rnd: seeded(1) });
    f.begin(f.heroes[0], 0, f.foes[0]); f.strike('perfect');
    expect(f.wave).toBe(1);
    expect(f.phase).toBe('player');
    f.begin(f.heroes[0], 0, f.foes[0]); f.strike('perfect');
    expect(f.phase).toBe('won');
  });
  it('reward good timing and the right elements', () => {
    const wins = (ids: string[], p: number, g: number): number => Array.from({ length: 30 }, (_, i) => { const r = seeded(i); return rehearse(new Fight({ heroes: heroUnits(team(ids, 16), {}), waves: stageWaves(10), flasks: 1, rnd: r }), r, p, g); }).filter(Boolean).length;
    const mix = ['ashling', 'drippet', 'sporeling'];
    expect(wins(mix, 0.8, 0.18)).toBeGreaterThan(wins(mix, 0.1, 0.4) + 5);
  });
  it('gives every region a boss with its own moves, and every element something that beats it', () => {
    expect(new Set(REGIONS.map((r) => r.boss.name)).size).toBe(REGIONS.length);
    for (const r of REGIONS) { expect(SP[r.boss.species]).toBeDefined(); for (const i of r.boss.pattern) expect(INTENT[i]).toBeDefined(); }
    expect(new Set(WARDS.map((w) => FEARS[w])).size).toBe(4);
  });
  it('uses the watchtower and flasks', () => {
    const s = team(['ashling', 'drippet']);
    const f = new Fight({ heroes: heroUnits(s, calc(s).mods), waves: siegeWaves(20, 0), flasks: 1, tower: 3, rnd: seeded(3) });
    f.endTurn();
    expect(f.take().some((e) => e.k === 'tick' && e.why === 'tower')).toBe(true);
    const g = duel(['ashling']);
    expect(g.flask(g.heroes[0])).toBe(false);
    g.heroes[0].hp = 1;
    expect(g.flask(g.heroes[0])).toBe(true);
    expect(g.heroes[0].hp).toBeGreaterThan(g.heroes[0].max * 0.39);
    expect(g.flask(g.heroes[0])).toBe(false);
  });
});
