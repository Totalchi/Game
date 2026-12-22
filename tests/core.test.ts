import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { calc, dawnFor, formOf, nextSpike, slotCount } from '../src/core/calc';
import { BUILDINGS, GOALS, PITY, RARITIES, RELICS, SPECIES, STORY, TREE, NODE, WARDS, strongAgainst } from '../src/core/data';
import { dur, fmt, pct } from '../src/core/num';
import { decode, encode, fresh, sanitize } from '../src/core/state';
import { rng } from './sim';

const rich = () => { const s = fresh(0); s.essence = 1e30; return s; };

describe('numbers', () => {
  it('formats every size without NaN or long tails', () => {
    for (const n of [0, 0.4, 9.99, 10, 999, 999.9, 1000, 999999, 1e6, 1.5e9, 1e15, 1e40, 1e200]) {
      expect(fmt(n)).not.toMatch(/NaN|undefined|Infinity/);
      expect(fmt(n).length).toBeLessThanOrEqual(8);
    }
    expect(fmt(1500)).toBe('1.50K');
    expect(pct(0.125)).toContain('%');
    expect(dur(3 * 3600)).toBe('3h');
  });
});

describe('content', () => {
  it('has unique ids and a tree without dead ends', () => {
    expect(new Set(SPECIES.map((x) => x.id)).size).toBe(SPECIES.length);
    expect(new Set(TREE.map((x) => x.id)).size).toBe(TREE.length);
    for (const n of TREE) if (n.req) { expect(NODE[n.req]).toBeDefined(); expect(NODE[n.req].ring).toBeLessThan(n.ring); }
  });
  it('makes every ward strong against exactly one other', () => {
    expect(new Set(WARDS.map((w) => strongAgainst(w))).size).toBe(WARDS.length);
  });
  it('has spoken lines for every story beat', () => {
    for (const k of Object.keys(STORY)) for (const l of STORY[k]) expect(l.text.length).toBeGreaterThan(5);
  });
});

describe('growth', () => {
  it('charges what it shows for levels and buildings', () => {
    for (const q of [1, 10] as const) {
      const s = rich(), st = calc(s), before = s.essence = 1e6;
      const p = A.levelPlan(s, 'ashling', q);
      expect(A.levelUp(s, 'ashling', q)).toBe(p.n);
      expect(before - s.essence).toBeCloseTo(p.cost, 3);
      const b = A.buildPlan(s, 0, q, st), e = s.essence;
      expect(A.buyBuilding(s, 0, q, st)).toBe(b.n);
      expect(e - s.essence).toBeCloseTo(b.cost, 3);
    }
  });
  it('never lets essence go negative', () => {
    const s = fresh(0), st = calc(s);
    s.essence = 1;
    for (const q of [1, 10, 'max'] as const) { A.levelUp(s, 'ashling', q); A.buyBuilding(s, 0, q, st); }
    expect(s.essence).toBeGreaterThanOrEqual(0);
    expect(s.owned.ashling.lv).toBe(1);
  });
  it('triples damage at each evolution', () => {
    const s = rich();
    s.owned.ashling.lv = 24;
    const a = calc(s).teamDps;
    s.owned.ashling.lv = 25;
    expect(calc(s).teamDps / a).toBeGreaterThan(2.9);
    expect([1, 25, 75].map(formOf)).toEqual([0, 1, 2]);
    expect(nextSpike(75)).toBe(125);
  });
  it('unlocks team places by progress', () => {
    const s = fresh(0);
    expect(slotCount(s)).toBe(1);
    s.best = 4; expect(slotCount(s)).toBe(2);
    s.best = 12; expect(slotCount(s)).toBe(3);
  });
  it('never empties the team', () => {
    const s = fresh(0);
    A.setTeam(s, 'ashling', 1);
    expect(s.team.length).toBe(1);
  });
});

describe('rifts', () => {
  it('odds add up to one at any luck', () => {
    for (const l of [0, 0.5, 1, 5, 50]) {
      const o = A.odds(l);
      expect(RARITIES.reduce((a, r) => a + o[r], 0)).toBeCloseTo(1, 9);
      for (const r of RARITIES) expect(o[r]).toBeGreaterThanOrEqual(0);
    }
  });
  it('needs a key and always keeps the pity promise', () => {
    const s = fresh(0), st = calc(s), r = rng(5);
    expect(A.openRift(s, st, r)).toBeNull();
    s.keys = 4000;
    let dry = 0;
    while (s.keys) {
      const p = A.openRift(s, st, r)!;
      dry = p.rarity === 'legendary' || p.rarity === 'mythic' ? 0 : dry + 1;
      expect(dry).toBeLessThan(PITY);
    }
  });
  it('matches the published odds', () => {
    const s = fresh(0), st = calc(s), r = rng(9), n = 40000, got: Record<string, number> = {};
    s.keys = n;
    for (let i = 0; i < n; i++) { s.pity = 0; const p = A.openRift(s, st, r)!; got[p.rarity] = (got[p.rarity] ?? 0) + 1; }
    const o = A.odds(st.luck);
    for (const k of RARITIES) expect(Math.abs((got[k] ?? 0) / n - o[k])).toBeLessThan(0.01);
  });
});

describe('skills, relics and rekindling', () => {
  it('locks nodes behind their parent and refunds everything', () => {
    const s = fresh(0);
    s.insight = 1e6;
    const child = TREE.find((n) => n.req)!;
    expect(A.buyNode(s, child.id)).toBe(false);
    for (let k = 0; k < 60; k++) for (const n of TREE) A.buyNode(s, n.id);
    for (const n of TREE) if (n.max < 60) expect(s.tree[n.id]).toBe(n.max);
    A.respec(s);
    expect(A.freeInsight(s)).toBe(1e6);
  });
  it('keeps what it promises to keep', () => {
    const s = rich();
    s.stage = s.maxStage = s.best = 30;
    s.insight = 12; s.tree = { f1: 3 }; s.keys = 4; s.owned.ashling = { lv: 90, star: 2, copies: 1, shiny: true }; s.build[0] = 50;
    const st = calc(s), d = dawnFor(s, st);
    expect(d).toBeGreaterThan(0);
    expect(A.rekindle(s, st)).toBe(d);
    expect(s.dawn).toBe(d);
    expect(s.tree.f1).toBe(3);
    expect(s.keys).toBe(4);
    expect(s.owned.ashling).toMatchObject({ lv: 1, star: 2, shiny: true });
    expect(s.build[0]).toBe(0);
    expect(s.best).toBe(30);
    expect(A.rekindle(s, calc(s))).toBe(0);
  });
  it('relics cost Dawn and get dearer', () => {
    const s = fresh(0);
    s.dawn = 1e6;
    const c = A.relicCost(s, RELICS[0].id);
    expect(A.buyRelic(s, RELICS[0].id)).toBe(true);
    expect(s.dawn).toBe(1e6 - c);
    expect(A.relicCost(s, RELICS[0].id)).toBeGreaterThan(c);
  });
});

describe('goals', () => {
  it('pays out only when finished and never runs out', () => {
    const s = fresh(0), st = calc(s);
    expect(A.claimGoal(s, st)).toBe(false);
    s.stats.perfects = 3;
    expect(A.claimGoal(s, st)).toBe(true);
    expect(s.goal).toBe(1);
    for (const i of [GOALS.length, GOALS.length + 1, GOALS.length + 500]) {
      expect(A.goalAt(i).text.length).toBeGreaterThan(3);
      expect(A.goalAt(i).need).toBeGreaterThan(0);
    }
  });
});

describe('time away', () => {
  it('pays offline income up to the cap, once', () => {
    const s = fresh(1000);
    s.build[0] = 10;
    const st = calc(s);
    const a = A.comeBack(s, st, 1000 + 3600e3);
    expect(a.counted).toBe(3600);
    expect(a.essence).toBeGreaterThan(st.prodTotal * 3600 * st.offEff * 0.99);
    expect(A.comeBack(s, st, 1000 + 3600e3).essence).toBe(0);
    expect(A.comeBack(s, st, 1000 + 1e12).counted).toBe(st.offCap);
  });
  it('gives nothing when the clock is turned back', () => {
    const s = fresh(1e9);
    expect(A.comeBack(s, calc(s), 5).essence).toBe(0);
  });
});

describe('saves', () => {
  it('survives a round trip', () => {
    const s = fresh(50);
    s.essence = 123.5; s.tree = { f1: 2 }; s.build[2] = 7; s.owned[SPECIES[4].id] = { lv: 9, star: 1, copies: 3, shiny: true }; s.team.push(SPECIES[4].id);
    expect(decode(encode(s), 100)).toEqual(s);
  });
  it('rejects or repairs hostile data', () => {
    for (const x of ['', 'zzz', '!!!', btoa('null'), btoa('[]'), btoa('{"v":4}')]) expect(decode(x, 0)).toBeNull();
    const bad = JSON.parse('{"v":5,"t":9e99,"essence":"x","keys":-5,"lvl":null,"stage":999,"maxStage":3,"team":["nope","__proto__","ashling","ashling"],"owned":{"__proto__":{"lv":9},"constructor":{"lv":1},"ashling":{"lv":-3,"star":99}},"build":"no","tree":{"f1":9999,"toString":3},"relics":[],"seen":[1,{}],"stats":7,"opts":null}');
    const s = sanitize(bad, 10)!;
    expect(s.t).toBeLessThanOrEqual(10);
    expect(s.essence).toBe(0);
    expect(s.keys).toBe(0);
    expect(s.stage).toBeLessThanOrEqual(3);
    expect(s.team).toEqual(['ashling']);
    expect(s.owned.ashling.lv).toBe(1);
    expect(s.tree.f1).toBe(NODE.f1.max);
    expect(s.build).toHaveLength(BUILDINGS.length);
    const st = calc(s);
    expect(Number.isFinite(st.teamDps) && st.teamDps > 0).toBe(true);
  });
});
