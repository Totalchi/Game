import { describe, expect, it } from 'vitest';
import { FEARS, FLOW_MAX, INTENT, TRAIT, type Trait, REACTION, REGIONS, SP, SPECIES, WARDS, reactionOf } from '../src/core/data';
import { ALT, BIND_NEED, LEARN, PATHS, RARITIES } from '../src/core/data';
import { calc, heroMods } from '../src/core/calc';
import { BLOCK, Fight, PATIENCE, RULES, debrief, deeds, TRICK_REST, deepWaves, heroUnits, rehearse, seeded, siegeWaves, stageWaves } from '../src/core/fight';
import { fresh, own, type State } from '../src/core/state';

const team = (ids: string[], lv = 20): State => {
  const s = fresh(0);
  s.owned = Object.fromEntries(ids.map((id) => [id, own(lv)]));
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
    expect(run(false)).toBeCloseTo(run(true) * RULES.hold, 3);
  });
  it('lets a creature that waits step in front of the others, and picks the one that takes it best', () => {
    const f = duel(['ashling', 'drippet', 'sporeling'], 'sporeling', 20, 0, seeded(3)), foe = f.foes[0], [a, d, s] = f.heroes;
    foe.intent = 'hit'; foe.wards = ['bloom']; foe.aim = a.uid;
    expect(f.aimOf(foe)).toBe(a);
    a.acted = true;
    expect(f.aimOf(foe)).toBe(s);
    s.acted = true;
    expect(f.aimOf(foe)).toBe(d);
    d.acted = true;
    expect(f.aimOf(foe)).toBe(a);
    d.st.taunt = 1;
    expect(f.aimOf(foe)).toBe(d);
  });
  it('shares the blows between creatures that wait, and keeps its word when they fall', () => {
    const f = new Fight({ heroes: heroUnits(team(['ashling', 'drippet', 'sporeling'], 60), {}), waves: [[{ sp: 'mossgrave', lv: 60, rank: 0 }, { sp: 'mossgrave', lv: 60, rank: 0 }]], flasks: 0, rnd: seeded(3) }), [a, d, s] = f.heroes;
    for (const x of f.foes) { x.intent = 'hit'; x.wards = ['storm']; x.el = 'storm'; }
    a.acted = true;
    const said = f.foes.map((x) => f.aimOf(x));
    expect(new Set(said)).toEqual(new Set([d, s]));
    f.endTurn();
    for (const x of said) { const b = f.next(); if (!b || b === 'quiet') throw new Error('no blow'); expect(b.hits[0].targets).toEqual([x]); f.land(0, 'miss'); }
  });
  it('makes blows of its own element half as bad, and of the element it fears worse', () => {
    const f = duel(['ashling', 'voidmoth'], 'sporeling'), [a, v] = f.heroes;
    a.acted = v.acted = true;
    expect(f.brace(a, 'ember')).toBe(RULES.resist);
    expect(f.brace(a, 'tide')).toBe(RULES.fear);
    expect(f.brace(a, 'bloom')).toBe(1);
    for (const w of WARDS) expect(f.brace(v, w)).toBe(1);
  });
  it('forecasts what the coming blows would really cost', () => {
    let n = 0;
    for (let k = 0; k < 40; k++) {
      const f = duel(['ashling', 'sporeling'], ['drippet', 'stillheron', 'zephyrkin'][k % 3], 40, 0, seeded(k)), hp = f.heroes.map((h) => h.hp);
      f.heroes[k % 2].acted = true;
      const said = f.heroes.map((h) => f.forecast(h));
      enemyTurn(f, 'miss');
      f.heroes.forEach((h, i) => { if (h.hp <= 0 || h.st.burn) return; n++; expect(Math.abs(hp[i] - h.hp - said[i])).toBeLessThan(said[i] * 0.09 + 0.01); });
    }
    expect(n).toBeGreaterThan(20);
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
    const wins = (ids: string[], p: number, g: number): number => Array.from({ length: 30 }, (_, i) => { const r = seeded(i); return rehearse(new Fight({ heroes: heroUnits(team(ids, 14), {}), waves: stageWaves(10), flasks: 1, rnd: r }), r, p, g); }).filter(Boolean).length;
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

describe('variety', () => {
  const act = (f: Fight, h: number, i: number, t: number | null, g: 'perfect' | 'good' | 'miss' = 'good'): void => { for (let n = f.begin(f.heroes[h], i, t === null ? null : f.foes[t]); n > 0; n--) f.strike(g); };
  const pair = (ids: string[], trait: Trait | null, lv = 60): Fight => { const f = new Fight({ heroes: heroUnits(team(ids), {}), waves: [[{ sp: 'mossgrave', lv, rank: 0, trait }, { sp: 'mossgrave', lv, rank: 0 }]], flasks: 1, rnd: seeded(3) }); f.focus = 5; return f; };
  const deals = (trait: Trait | null, i: number): number => { const f = pair(['ashling'], trait), hp = f.foes[0].hp; act(f, 0, i, 0); return hp - f.foes[0].hp; };

  it('gives every creature a trick and every trait a readable answer', () => {
    for (const sp of SPECIES) { expect(sp.moves, sp.id).toHaveLength(4); expect(sp.moves[3].cost, sp.id).toBeLessThan(2); expect(sp.moves[3].fx.length, sp.id).toBeGreaterThan(0); }
    for (const q of Object.values(TRAIT)) expect(q.text.length).toBeGreaterThan(10);
  });
  it('makes armour shrug off light moves and nimble ones dodge heavy moves', () => {
    expect(deals('plated', 0) / deals(null, 0)).toBeCloseTo(RULES.trait, 1);
    expect(deals('plated', 1) / deals(null, 1)).toBeCloseTo(1, 1);
    expect(deals('nimble', 1) / deals(null, 1)).toBeCloseTo(RULES.trait, 1);
    expect(deals('nimble', 0) / deals(null, 0)).toBeCloseTo(1, 1);
  });
  it('tears a veil with a reaction, and only with a reaction', () => {
    const f = pair(['ashling', 'drippet'], 'veiled'), foe = f.foes[0];
    act(f, 0, 0, 0); expect(foe.trait).toBe('veiled'); expect(f.preview(f.heroes[1], 0, foe).half).toBe(false);
    act(f, 1, 0, 0); expect(foe.trait).toBeNull();
  });
  it('blows up beside others, enrages the vengeful and lets a leader drive the rest', () => {
    const f = pair(['ashling'], 'volatile'); f.foes[0].hp = 1; const hp = f.foes[1].hp; act(f, 0, 0, 0); expect(f.foes[1].hp).toBeLessThan(hp);
    const v = pair(['ashling'], 'vengeful'); v.foes[1].hp = 1; const atk = v.foes[0].atk; act(v, 0, 0, 1); expect(v.foes[0].atk).toBeCloseTo(atk * 1.6);
    const l = pair(['ashling'], 'leader'); expect(l.might(l.foes[1])).toBeCloseTo(l.foes[1].atk * 1.5); expect(l.might(l.foes[0])).toBe(l.foes[0].atk);
  });
  it('makes spikes hurt unless the strike is Perfect', () => {
    for (const [g, safe] of [['good', false], ['perfect', true]] as const) { const f = pair(['ashling'], 'spiked'), hp = f.heroes[0].hp; act(f, 0, 0, 0, g); expect(f.heroes[0].hp === hp, g).toBe(safe); }
  });
  it('builds Edge with light moves and spends it on a heavy one', () => {
    const f = pair(['ashling'], null), h = f.heroes[0];
    for (let k = 0; k < 5; k++) { h.acted = false; f.focus = 5; act(f, 0, 0, 1); }
    expect(h.flow).toBe(FLOW_MAX);
    const full = f.preview(h, 1, f.foes[0]).dmg; h.acted = false; f.focus = 5;
    act(f, 0, 1, 0); expect(h.flow).toBe(0); expect(f.surge(h, 1)).toBe(1); expect(full).toBeGreaterThan(0);
  });
  it('lets a trick rest, cancel an intention and hand out an extra turn', () => {
    const f = pair(['thornhide', 'galewisp'], null);
    expect(f.canUse(f.heroes[1], 3)).toBe(false);
    act(f, 0, 3, 0); expect(f.foes[0].intent).toBeNull(); expect(f.heroes[0].cool).toBe(TRICK_REST);
    act(f, 1, 3, null); expect(f.heroes[0].acted).toBe(false); expect(f.canUse(f.heroes[0], 3)).toBe(false); expect(f.canUse(f.heroes[0], 0)).toBe(true);
    f.heroes.forEach((h) => { h.hp = h.max = 1e9; });
    for (let k = 0; k < TRICK_REST; k++) enemyTurn(f, 'miss');
    expect(f.canUse(f.heroes[0], 3)).toBe(true);
  });
  it('changes a boss at half health and punishes waiting', () => {
    const w = stageWaves(10), f = new Fight({ heroes: heroUnits(team(['ashling'], 60), {}), waves: w, flasks: 1, rnd: seeded(5) }), boss = f.foes.find((x) => x.rank === 2)!;
    const [a, b] = REGIONS[0].boss.traits; expect(boss.trait).toBe(a); boss.max = 1e6; boss.hp = 500_001; boss.guard = 99; f.focus = 5;
    act(f, 0, 1, f.foes.indexOf(boss)); expect(boss.trait).toBe(b);
    f.heroes[0].hp = f.heroes[0].max = 1e9; f.foes.forEach((x) => { x.hp = x.max = 1e9; });
    while (f.round <= PATIENCE) enemyTurn(f, 'miss');
    const atk = boss.atk; enemyTurn(f, 'miss'); expect(boss.atk).toBeGreaterThan(atk);
  });
});

describe('strays', () => {
  const meet = (sp = 'sporeling', lv = 60): Fight => new Fight({ heroes: heroUnits(team(['ashling', 'drippet'], lv), {}), waves: [[{ sp, lv: 10, rank: 0, stray: { shiny: false } }]], flasks: 0, rnd: seeded(2) });
  it('never fall, but tire and can then be bound', () => {
    const f = meet(), x = f.foes[0];
    expect(f.bindable(x)).toBe(false);
    f.begin(f.heroes[0], 0, x); f.strike('perfect');
    expect(x.hp).toBe(1);
    expect(x.spent).toBe(true);
    expect(f.phase).toBe('player');
    expect(f.bind(x, ['perfect', 'good', 'miss'])).toBe(true);
    expect(f.got).toBe(x);
    expect(f.phase).toBe('won');
  });
  it('slip away after two failed tries, or when nobody binds them', () => {
    const f = meet('voidmoth'), x = f.foes[0];
    f.begin(f.heroes[0], 0, x); f.strike('perfect');
    expect(f.bind(x, ['good', 'good', 'good'])).toBe(false);
    expect(f.bind(x, ['miss', 'miss', 'miss'])).toBe(false);
    expect(f.got).toBeNull();
    expect(f.phase).toBe('won');
    const g = meet(), y = g.foes[0];
    g.begin(g.heroes[0], 0, y); g.strike('good');
    enemyTurn(g, 'miss');
    expect(g.bindable(y)).toBe(true);
    enemyTurn(g, 'miss');
    expect(g.phase).toBe('won');
    expect(g.got).toBeNull();
  });
  it('ask more of you the rarer they are, but never the impossible', () => {
    for (let i = 1; i < RARITIES.length; i++) expect(BIND_NEED[RARITIES[i]]).toBeGreaterThan(BIND_NEED[RARITIES[i - 1]]);
    expect(BIND_NEED.mythic).toBeLessThanOrEqual(6);
  });
});
describe('growing', () => {
  it('gives every creature a second move of the same kind in every slot', () => {
    const names = new Set<string>();
    for (const sp of SPECIES) sp.moves.forEach((m, i) => {
      const a = ALT[sp.id][i];
      expect(a.name).not.toBe(m.name);
      if (i === 2) expect(a.cost, a.name).toBe(0);
      expect(a.pow > 0 || a.fx.length > 0).toBe(true);
      for (const x of [m, a]) { expect(names.has(sp.id + x.name)).toBe(false); names.add(sp.id + x.name); }
    });
  });
  it('uses the chosen move once it is learned, and never crashes with any of them', () => {
    for (const sp of SPECIES) {
      const s = team([sp.id, sp.id === 'ashling' ? 'drippet' : 'ashling'], 60);
      s.owned[sp.id].kit = [1, 1, 1, 1];
      const u = heroUnits(s, {})[0];
      expect(u.moves[0]).toBe(ALT[sp.id][0]);
      s.owned[sp.id].lv = LEARN[0] - 1;
      expect(heroUnits(s, {})[0].moves[0]).toBe(sp.moves[0]);
      s.owned[sp.id].lv = 60;
      const f = new Fight({ heroes: heroUnits(s, {}), waves: stageWaves(24), flasks: 1, rnd: seeded(3) });
      rehearse(f, seeded(4));
      for (const h of f.heroes) expect(Number.isFinite(h.hp)).toBe(true);
    }
  });
  it('makes a path count only after evolving, and double at the second form', () => {
    const s = team(['ashling'], 14), k = Object.keys(PATHS.Striker[0].mods)[0] as 'perfect';
    s.owned.ashling.path = 1;
    const at = (lv: number): number => { s.owned.ashling.lv = lv; return heroMods(s, 'ashling', ['ashling'], {})[k] ?? 0; };
    expect(at(14)).toBe(0);
    expect(at(40)).toBeCloseTo(at(15) * 2);
  });
  it('has keystones that change the rules', () => {
    const go = (mods: object): Fight => new Fight({ heroes: heroUnits(team(['ashling', 'drippet'], 20), mods), waves: [[{ sp: 'sporeling', lv: 60, rank: 0 }, { sp: 'sporeling', lv: 60, rank: 0 }]], flasks: 0, rnd: seeded(1) });
    const f = go({ domino: 1, everburn: 1, quick: 1 });
    f.foes[0].guard = 1;
    f.begin(f.heroes[0], 0, f.foes[0]); f.strike('good');
    expect(f.foes[0].broken).toBe(2);
    expect(f.foes[1].guard).toBe(f.foes[1].guardMax - 1);
    f.foes[1].st.burn = 1;
    enemyTurn(f, 'perfect');
    expect(f.foes[1].st.burn).toBe(1);
    const g = go({ aegis: 1 });
    enemyTurn(g, 'perfect');
    expect(g.heroes.every((h) => h.shield > 0)).toBe(true);
  });
});

describe('what each of them did', () => {
  const sum = (f: Fight, k: 'dealt' | 'healed' | 'held'): number => Object.values(f.did).reduce((a, d) => a + d[k], 0);
  it('adds up to what the Wraiths lost, whatever took it: strikes, counters, fire or shocks', () => {
    for (let n = 0; n < 24; n++) {
      const r = seeded(n + 1), ids = ['ashling', 'drippet', 'sporeling', 'zephyrkin', 'mossback'].filter((id) => SP[id]).slice(n % 3, (n % 3) + 3), f = new Fight({ heroes: heroUnits(team(ids, 30), n % 2 ? { thorns: 0.3, leech: 0.05 } : {}), waves: stageWaves(12 + n), flasks: 1, rnd: r });
      let lost = 0; const lose = (f as unknown as { lose(u: { hero: boolean; hp: number; shield: number }, n: number, ...x: unknown[]): void });
      const real = lose.lose.bind(f); lose.lose = (u, dmg, ...x) => { const had = u.hp + u.shield; real(u, dmg, ...x); if (!u.hero) lost += Math.max(0, had - Math.max(0, u.hp) - u.shield); };
      rehearse(f, r, 0.7, 0.2); expect(lost).toBeGreaterThan(0); expect(sum(f, 'dealt') / lost, `fight ${n}`).toBeGreaterThan(0.97); expect(sum(f, 'dealt') / lost, `fight ${n}`).toBeLessThan(1.03);
    }
  });
  it('thanks whoever gave the shield, whoever healed, and whoever stood in for somebody else', () => {
    const f = duel(['ashling', 'drippet', 'sporeling'], 'sporeling'), [a, b, c] = f.heroes, foe = f.foes[0];
    a.shield = a.max; a.shieldBy = c.uid; foe.aim = a.uid; a.acted = b.acted = c.acted = true;
    const blow = (g: 'good' | 'miss'): void => { foe.broken = 0; f.phase = 'enemy'; (f as unknown as { queue: unknown[] }).queue = [foe]; foe.intent = 'hit'; foe.wards = ['bloom']; const q = f.next(); if (!q || q === 'quiet') throw new Error('no blow'); f.land(0, g); };
    blow('miss'); expect(f.did[c.uid].held).toBeGreaterThan(0); expect(f.did[a.uid]?.held ?? 0).toBe(0); expect(a.hp).toBe(a.max);
    // Drippet waits, steps in front and takes less than Ashling would have.
    a.shield = 0; b.acted = false; const had = b.hp; blow('miss'); expect(f.did[b.uid].held).toBeGreaterThan(had - b.hp);
    b.regenBy = c.uid; b.st.regen = 2; b.hp = b.max / 2; const was = f.did[c.uid].healed; (f as unknown as { endEnemy(): void }).endEnemy(); expect(f.did[c.uid].healed).toBeGreaterThan(was);
    expect(f.did[foe.uid]).toBeUndefined();
  });
  it('shows at most two things for everybody, the most important first', () => {
    const f = duel(['ashling', 'drippet', 'sporeling'], 'sporeling'), [a, b, c] = f.heroes, all = f.heroes.reduce((x, h) => x + h.max, 0);
    expect(deeds(f).map((x) => x.did)).toEqual([[], [], []]);
    f.did = { [a.uid]: { dealt: 900, healed: 0, held: all * 0.01 }, [b.uid]: { dealt: 80, healed: all * 0.4, held: all * 0.2 }, [c.uid]: { dealt: 20, healed: 0, held: all * 0.3 } };
    expect(deeds(f).map((x) => x.did.map((d) => d.what))).toEqual([['dealt'], ['healed', 'held'], ['held']]);
  });
});

describe('after a defeat', () => {
  const lose = (log: Partial<Fight['log']>): ReturnType<typeof debrief> => { const f = duel(['ashling', 'drippet'], 'sporeling'); f.flasks = 0; Object.assign(f.log, { hits: 20, weak: 9, dull: 2, wards: 20, missed: 4, blows: 10, open: 5 }, log); return debrief(f); };
  it('names the one thing that would have helped most', () => {
    expect(lose({ missed: 14 }).tip).toMatch(/14 of 20 wards/);
    expect(lose({ dull: 12, weak: 6 }).tip).toMatch(/resisted/);
    expect(lose({ weak: 1 }).tip).toMatch(/weakness.*fears/);
    expect(lose({ open: 10 }).tip).toMatch(/in front/);
    expect(lose({}).tip).toMatch(/played this well/);
    // Wards that were good, and nobody who gave anything back.
    expect(lose({ worn: 90, lost: 100 }).tip).toMatch(/Healing, shields/);
  });
  it('remembers a flask that was never used, and who healed', () => {
    const f = duel(['ashling', 'drippet'], 'sporeling'), team = f.heroes.reduce((a, h) => a + h.max, 0); Object.assign(f.log, { hits: 20, weak: 9, dull: 2, wards: 20, missed: 4, blows: 10, open: 6, worn: 90, lost: 100 });
    f.did[f.heroes[0].uid] = { dealt: 0, healed: team, held: 0 }; expect(debrief(f).tip).toMatch(/still had a flask/);
    f.flasks = 0; expect(debrief(f).tip).toMatch(/played this well/);
  });
  it('mentions relaxed timing only to someone who does not use it yet', () => {
    const f = duel(['ashling'], 'sporeling'); Object.assign(f.log, { wards: 20, missed: 15 });
    expect(debrief(f).tip).toMatch(/Relaxed/);
    expect(debrief(f, true).tip).not.toMatch(/Relaxed/);
  });
  it('counts along with real fights', () => {
    let seen = 0;
    for (let n = 0; n < 30; n++) {
      const r = seeded(n), f = new Fight({ heroes: heroUnits(team(['ashling', 'drippet', 'sporeling'], 8), {}), waves: stageWaves(12), flasks: 0, rnd: r });
      if (rehearse(f, r, 0.1, 0.4)) continue;
      const { hits, weak, dull, wards, missed, blows, open } = f.log, d = debrief(f);
      expect(weak + dull).toBeLessThanOrEqual(hits); expect(missed).toBeLessThanOrEqual(wards); expect(open).toBeLessThanOrEqual(blows); expect(wards).toBeGreaterThan(0);
      expect(d.near + d.tip).not.toMatch(/NaN|undefined|Infinity/); seen++;
    }
    expect(seen).toBeGreaterThan(20);
  });
});
