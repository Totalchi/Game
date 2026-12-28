import { beforeAll, describe, expect, it } from 'vitest';
import { SP, STAR_COST } from '../src/core/data';
import * as A from '../src/core/actions';
import { calc } from '../src/core/calc';
import { decode, encode, fresh, type State } from '../src/core/state';
import * as N from '../src/night/core';
import * as G from '../src/night/siege';
import * as S from './night.sim';
import { SKILLS, career, playFight } from './sim';
import { seeded } from '../src/core/fight';
import { OATHS, OATH_K, SEAL, oathPay, seals, type OathId } from '../src/core/vows';

/** The siege as a night at the gate: src/night/siege.ts for the rules, winGate and loseGate for what it pays. */
const snaps: State[] = [];
/** The first and the seventh day of somebody, and then of somebody else, who has other creatures. */
beforeAll(() => { for (const seed of [3, 4]) career(7, 3, 20, SKILLS.mid, seed, undefined, (d, s) => { if (d === 1 || d === 7) snaps.push(structuredClone(s)); }); });
const at = (i: number, sieges = 0): State => { const s = structuredClone(snaps[i]); s.stats.sieges += sieges; s.siege = A.SIEGE_EVERY; return s; };

describe('Hold the gate', () => {
  it('sends five different creatures from places you have reached, the same ones until the siege is over', () => {
    for (let n = 0; n < 40; n++) {
      const s = at(n % 2, n), g = G.guests(s), all = [...new Set(g.waves.flat())];
      expect(all.length).toBe(5);
      expect(G.guests(s)).toEqual(g);
      expect(g.waves[g.waves.length - 1]).toContain(g.leader);
      expect(all.filter((id) => SP[id].rarity === 'epic').length).toBe(s.stats.sieges % 4 === 3 ? 1 : 0);
      for (const id of all) { expect(['common', 'rare', 'epic']).toContain(SP[id].rarity); expect(A.canCome(s, id)).toBe(true); }
      for (const w of g.waves) expect(new Set(w.map((id) => SP[id].el)).size).toBeGreaterThanOrEqual(2);
    }
    const s = at(1), g = G.guests(s);
    A.loseGate(s, 3);
    expect(G.guests(s)).toEqual(g);
    A.winGate(s, calc(s), { perfects: 1, pay: 1, stay: [] });
    expect(G.guests(s)).not.toEqual(g);
  });
  it('your own three keep their place, do not leave and are stronger with higher levels', () => {
    const s = at(1), r = G.openGate(s, calc(s));
    expect(r.team.map((u) => u.sp)).toEqual(s.team);
    const t = S.siege(s, S.EXPERT, 5);
    for (const id of s.team) expect(t.run.team.filter((u) => u.sp === id && u.own).length).toBe(1);
    const id = s.team[0], was = G.worth(s, id);
    s.owned[id].lv += 20;
    expect(G.worth(s, id)).toBeGreaterThan(was);
  });
  it('needs hands, but an ordinary player who has built a little usually holds it', () => {
    for (const i of [0, 1]) {
      const won = (w: S.Who): number => Array.from({ length: 60 }, (_, k) => S.siege(at(i, k % 4), w, k + 1).won).filter(Boolean).length / 60;
      expect(won(S.MIDDLE)).toBeGreaterThan(0.75);
      expect(won(S.EXPERT)).toBe(1);
      expect(won(S.NOVICE)).toBeLessThan(0.7);
      expect(won({ perfect: 0, good: 0, wise: false })).toBe(0);
    }
  });
  it('is never lost by hands that do nearly everything right, whoever stands there', () => {
    const pool = Object.keys(SP).filter((id) => ['common', 'rare'].includes(SP[id].rarity)), q = seeded(9), good: S.Who = { perfect: 0.8, good: 0.17, wise: false };
    for (let k = 0; k < 60; k++) {
      const s = at(k % 2, k % 4), lv = s.owned[s.team[0]].lv;
      s.team = [];
      while (s.team.length < 3) { const id = pool[Math.floor(q() * pool.length)]; if (!s.team.includes(id)) { s.owned[id] = { ...structuredClone(Object.values(s.owned)[0]), lv: Math.max(1, Math.round(lv * (0.4 + q() * 0.6))), star: 0 }; s.team.push(id); } }
      expect(S.siege(s, good, k + 1).won, s.team.join()).toBe(true);
    }
  });
  it('is over in about two minutes', () => {
    const v = Array.from({ length: 40 }, (_, k) => S.siege(at(1, k % 4), S.MIDDLE, k + 1).beats).sort((a, b) => a - b);
    expect(v[20]).toBeGreaterThan(110); expect(v[36]).toBeLessThan(230);
  });
  it('pays what the fight pays, more for good hands, and never more than double', () => {
    const s = at(1), a = structuredClone(s), b = structuredClone(s), f = A.startSiege(a, calc(a));
    const x = A.winSiege(a, calc(a), f, () => 0.9), y = A.winGate(b, calc(b), { perfects: 40, pay: 1, stay: [] });
    expect(y.loot.keys).toBe(x.loot.keys); expect(y.loot.timber).toBe(x.loot.timber); expect(y.loot.essence).toBeCloseTo(x.loot.essence);
    expect(b.stats.sieges).toBe(a.stats.sieges); expect(b.siege).toBe(0);
    const r = N.empty(1);
    for (const [p, k] of [[10, 1], [50, 1.25], [70, 1.5], [85, 2], [100, 2]] as const) { r.perfects = p; r.hits = 100; r.misses = 0; expect(G.payOf(r)).toBe(k); }
  });
  it('one of those you won over stays, once, and only if you warded it often enough', () => {
    const s = at(1), r = G.openGate(s, calc(s)), all = [...new Set(G.guests(s).waves.flat())];
    r.caught = { [all[0]]: G.STAY, [all[1]]: G.STAY - 1, [all[4]]: 12, vesper: 99 };
    const may = G.mayStay(s, r);
    expect(may.sort()).toEqual([all[0], all[4]].sort());
    A.winGate(s, calc(s), { perfects: 1, pay: 1, stay: may });
    const id = may[0], had = s.owned[id]?.copies ?? -1;
    expect(A.letStay(s, 'nobody')).toBeNull();
    expect(A.letStay(s, id)?.id).toBe(id);
    expect(s.owned[id].copies).toBe(had + 1);
    expect(A.letStay(s, may[1])).toBeNull();
  });
  it('waits for you until you have held it once, and comes back sooner after that', () => {
    const s = at(1);
    s.seen = s.seen.filter((k) => k !== 'held');
    expect(A.loseGate(s, 2)).toBe(true); expect(A.siegeReady(s)).toBe(true);
    A.winGate(s, calc(s), { perfects: 1, pay: 1, stay: [] });
    s.siege = A.SIEGE_EVERY;
    expect(A.loseGate(s, 2)).toBe(false); expect(A.siegeReady(s)).toBe(false); expect(s.siege).toBeGreaterThan(0);
  });
  it('a changed save cannot put anybody at the gate who does not belong there', () => {
    const s = at(1);
    const back = (stay: unknown, best = s.best): string[] => decode(encode({ ...s, best, stay } as State), Date.now())!.stay;
    expect(back(['ashling', 'drippet'])).toEqual(['ashling', 'drippet']);
    expect(back(['ashling'], 1)).toEqual([]);
    for (const bad of [['__proto__'], ['constructor', 7, null], 'ashling', { 0: 'ashling' }, undefined, Object.keys(SP).filter((id) => !['common', 'rare', 'epic'].includes(SP[id].rarity)).slice(0, 9)]) expect(back(bad)).toEqual([]);
    expect(back(Object.keys(SP)).length).toBeLessThanOrEqual(5);
    expect(fresh(Date.now()).stay).toEqual([]);
    expect(STAR_COST.length).toBe(6);
  });
});

/** Before the first boss: a few that follow you home, once after every stage. */
describe('the first gates', () => {
  const early: State[] = [];
  beforeAll(() => { for (const [k, w] of [SKILLS.new, SKILLS.mid].entries()) career(1, 1, 60, w, k + 1, undefined, undefined, (stage, s) => { if (stage > 1 && stage < 10) { const c = structuredClone(s); c.early = 0; c.robe = 0; early.push(c); } }); });
  const of = (best: number): State => structuredClone(early.find((s) => s.best === best)!);
  it('come once after every stage from the second on, and make way for the sieges after the first boss', () => {
    const s = fresh(0);
    for (let n = 0; n < 10; n++) {
      s.best = n; s.stars = Array(n).fill(1);
      expect(A.siegeReady(s)).toBe(n >= 2);
      if (n < 2) continue;
      A.winGate(s, calc(s), { perfects: 1, pay: 1, stay: [] });
      expect(A.siegeReady(s)).toBe(false);
      expect(s.stats.sieges).toBe(0); expect(s.siege).toBe(0);
      A.passTime(s, calc(s), 1e5);
      expect(s.siege).toBe(0); expect(A.siegeReady(s)).toBe(false);
    }
    s.best = 10;
    expect(A.siegeReady(s)).toBe(false);
    A.passTime(s, calc(s), A.SIEGE_EVERY);
    expect(A.siegeReady(s)).toBe(true);
  });
  it('are short, for hands of every kind, but nobody wins by watching', () => {
    for (const s of early) {
      const run = (w: S.Who, n: number): S.Tale[] => Array.from({ length: n }, (_, k) => S.siege(structuredClone(s), w, k + 1)) as unknown as S.Tale[], share = (v: S.Tale[]): number => v.filter((t) => t.won).length / v.length;
      const mid = run(S.MIDDLE, 20);
      expect(share(mid)).toBeGreaterThan(0.9);
      expect(Math.max(...mid.map((t) => t.beats))).toBeLessThan(135);
      if (s.best < 6) expect(share(run(S.NOVICE, 30))).toBeGreaterThan(0.6);
      // Later ones may be too much for new hands, but every try sends some of them home.
      const again = structuredClone(s); for (let i = 0; i < 3; i++) A.loseGate(again, 0);
      expect(again.turned).toBe(3);
      expect(Array.from({ length: 30 }, (_, k) => S.siege(structuredClone(again), S.NOVICE, k + 1).won).filter(Boolean).length / 30).toBeGreaterThan(0.6);
      A.winGate(again, calc(again), { perfects: 1, pay: 1, stay: [] });
      expect(again.turned).toBe(0);
      expect(share(run({ perfect: 0, good: 0, wise: false }, 20))).toBeLessThan(0.1);
      const q = seeded(4), f = A.startSiege(s, calc(s), q);
      playFight(f, SKILLS.mid, q);
      expect(f.phase).toBe('won');
    }
  });
  it('the first one is for a set of regalia, whichever way you win it, and so is the next siege for those who are further', () => {
    for (const best of [2, 5, 9]) for (const way of [0, 1]) {
      const s = of(best);
      expect(A.prizeOf(s)).toBe('robe');
      if (way) A.winGate(s, calc(s), { perfects: 1, pay: 1, stay: ['ashling'] }); else { const q = seeded(2), f = A.startSiege(s, calc(s), q); playFight(f, SKILLS.pro, q); A.winSiege(s, calc(s), f, q, ['ashling']); }
      expect(s.robe).toBe(1); expect(s.stay).toEqual([]);
      s.early = 0;
      expect(A.prizeOf(s)).not.toBe('robe');
    }
    const s = at(1);
    s.robe = 0;
    A.winGate(s, calc(s), { perfects: 1, pay: 1, stay: [] });
    expect(s.robe).toBe(1); expect(A.prizeOf(s)).toBeNull();
  });
  it('after that there is a key, a charm or somebody who stays, the same both ways', () => {
    for (let best = 2; best < 10; best++) {
      const a = of(best), b = of(best), all = [...new Set(G.guests(a).waves.flat())];
      a.robe = b.robe = 2;
      expect(all.length).toBe(3);
      for (const id of all) expect(A.canCome(a, id)).toBe(true);
      const q = seeded(best), f = A.startSiege(a, calc(a), q), keys = a.keys, prize = A.prizeOf(a);
      playFight(f, SKILLS.pro, q);
      const x = A.winSiege(a, calc(a), f, q, all), run = G.openGate(b, calc(b)), y = A.winGate(b, calc(b), { perfects: 1, pay: 1, stay: G.mayStay(b, run) });
      expect(x.loot.keys).toBe(y.loot.keys); expect(x.loot.timber).toBe(y.loot.timber); expect(x.loot.charms.length).toBe(y.loot.charms.length); expect([...a.stay].sort()).toEqual([...b.stay].sort());
      expect(a.keys - keys).toBeGreaterThanOrEqual(prize === 'key' ? 1 : 0); expect(x.loot.charms.length).toBe(prize === 'charm' ? 1 : 0); expect(a.stay.length).toBe(prize === 'stay' ? 3 : 0);
      expect(x.hurried + y.hurried).toBe(0);
      if (prize === 'stay') { expect(A.letStay(a, all[0])?.id).toBe(all[0]); expect(a.stay).toEqual([]); }
    }
  });
  it('losing costs nothing and they wait', () => {
    const s = of(4);
    expect(A.loseGate(s, 1)).toBe(true); expect(A.siegeReady(s)).toBe(true);
    A.loseSiege(s, A.startSiege(s, calc(s), seeded(1)));
    expect(A.siegeReady(s)).toBe(true); expect(s.siege).toBe(0);
  });
  it('a changed save cannot ask for more of them', () => {
    const s = of(5);
    for (const early of [-3, 'x', null, 99, 4.7]) { const n = decode(encode({ ...s, early } as unknown as State), Date.now())!.early; expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(5); }
  });
});

/** Harder for whoever wants it. Nothing in the game asks for a vow, and without one nothing changes. */
describe('vows at the gate', () => {
  const ALL = OATHS.map((x) => x.id);
  const held = (oath: OathId[] = [], i = 1, sieges = 0): State => { const s = at(i, sieges); s.seen = [...s.seen.filter((k) => k !== 'held'), 'held']; s.oath = oath; return s; };
  const gate = (oath: OathId[] = []): N.Run => { const s = held(oath); return G.openGate(s, calc(s)); };
  it('are for whoever has held it before, and not for the first few that follow you home', () => {
    const s = held();
    expect(A.swearGate(s, 'dry')).toBe(true); expect(A.swearGate(s, 'quick')).toBe(true); expect(s.oath).toEqual(['dry', 'quick']);
    expect(A.swearGate(s, 'dry')).toBe(true); expect(s.oath).toEqual(['quick']);
    const early = { ...held(), best: 9 }, never = held();
    never.seen = never.seen.filter((k) => k !== 'held');
    for (const x of [early, never]) { expect(A.mayOath(x)).toBe(false); expect(A.swearGate(x, 'dry')).toBe(false); expect(x.oath).toEqual([]); }
    const e = { ...early, oath: ALL }, r = G.openGate(e, calc(e));
    expect(r.siege!.vows).toBeUndefined(); expect(r.light).toBe(r.max);
  });
  it('do what they say, each of them, and only that', () => {
    const look = (v: OathId[]): Record<OathId, number> & { good: number; back: number } => {
      const r = gate(v), light = r.light;
      N.open(r, r.roads[0]);
      const quick = N.travel(r), narrow = N.ease(r), good = N.strict(r), stout = r.full;
      r.hp = 0; r.light = 5; N.close(r);
      return { quick, narrow, good, stout, dry: light, back: r.light - 5 };
    };
    const plain = look([]);
    expect(plain.good).toBe(1);
    for (const v of ALL) {
      const x = look([v]);
      for (const k of ALL) expect(x[k] / plain[k], `${v} on ${k}`).toBeCloseTo(k === v ? OATH_K[k] : 1, 1);
      expect(x.good).toBe(v === 'narrow' ? OATH_K.narrow : 1);
      expect(x.back / plain.back).toBeCloseTo(v === 'dry' ? OATH_K.dry : 1, 5);
    }
    // What the player reads is what happens.
    const say = Object.fromEntries(OATHS.map((x) => [x.id, x.text]));
    expect(say.quick).toContain('a quarter faster'); expect(1 / OATH_K.quick).toBeCloseTo(1.25);
    expect(say.narrow).toContain('a quarter shorter'); expect(OATH_K.narrow).toBe(0.75);
    expect(say.dry).toContain('a third'); expect(OATH_K.dry).toBeCloseTo(1 / 3);
    expect(say.stout).toContain('a third more'); expect(OATH_K.stout).toBeCloseTo(4 / 3);
  });
  it('pay more essence and nothing else', () => {
    for (const v of [[], ['quick'], ['dry', 'stout'], ALL.slice(1)] as OathId[][]) {
      const s = held(), a = structuredClone(s), b = structuredClone(s), x = A.winGate(a, calc(a), { perfects: 9, pay: 1.5, stay: [] }), y = A.winGate(b, calc(b), { perfects: 9, pay: 1.5, stay: [], sworn: v });
      expect(y.loot.essence / x.loot.essence).toBeCloseTo(oathPay(v), 5);
      expect({ ...y.loot, essence: 0 }).toEqual({ ...x.loot, essence: 0 });
      expect(b.sealed).toBe(0);
    }
    expect(oathPay(ALL)).toBeLessThan(2);
  });
  it('all four leave a seal, and every fifth seal is a key, wherever you won it', () => {
    const s = held();
    s.stars = s.stars.map((x, i) => (i < 3 ? x | SEAL : x & ~SEAL)); s.sealed = 0;
    const keys = Array.from({ length: 7 }, () => { s.siege = A.SIEGE_EVERY; return A.winGate(s, calc(s), { perfects: 9, pay: 1, stay: [], sworn: ALL }).loot.keys; });
    expect(keys).toEqual([2, 3, 2, 2, 2, 2, 3]);
    expect(s.sealed).toBe(7); expect(seals(s.stars, s.sealed)).toBe(10);
  });
  it('good hands can hold it with every one of them, though not always, and ordinary ones seldom', () => {
    const won = (w: S.Who, v: OathId[]): number => Array.from({ length: 60 }, (_, k) => S.siege(held(v, k % 4, k % 6), w, k + 1).won).filter(Boolean).length / 60;
    expect(won(S.EXPERT, ALL)).toBeGreaterThan(0.3); expect(won(S.EXPERT, ALL)).toBeLessThan(1);
    expect(won(S.MIDDLE, ALL)).toBeLessThan(0.4);
    for (const v of ALL) expect(won(S.EXPERT, [v]), v).toBeGreaterThan(0.9);
  });
  it('the result says how many Perfects the next step was away, and that is right', () => {
    const r = N.empty(1), score = (p: number, hits: number, misses = 0): N.Run => Object.assign(r, { perfects: p, hits, misses });
    expect(G.nearly(score(63, 78))).toEqual({ more: 4, pay: 2 });
    expect(G.nearly(score(78, 78))).toBeNull();
    for (let hits = 20; hits < 100; hits += 7) for (const misses of [0, 3, 12]) for (let p = 0; p <= hits; p++) {
      const was = G.payOf(score(p, hits, misses)), x = G.nearly(r);
      if (!x) { expect(was).toBe(2); continue; }
      expect(x.pay).toBeGreaterThan(was);
      expect(G.payOf(score(p + x.more, hits, misses))).toBeGreaterThanOrEqual(x.pay); expect(G.payOf(score(p + x.more - 1, hits, misses))).toBeLessThan(x.pay);
    }
  });
  it('a changed save cannot swear what does not exist, or claim seals nobody won', () => {
    const s = held(['dry']);
    s.stats.sieges = 6; s.sealed = 4;
    const back = (x: object): State => decode(encode({ ...s, ...x } as unknown as State), Date.now())!;
    expect(back({}).oath).toEqual(['dry']); expect(back({}).sealed).toBe(4);
    expect(back({ oath: ['stout', 'stout', 'never', '__proto__', 'constructor', 5, null] }).oath).toEqual(['stout']);
    for (const oath of ['dry', { 0: 'dry' }, 7, null, undefined]) expect(back({ oath }).oath).toEqual([]);
    expect(back({ best: 9 }).oath).toEqual([]); expect(back({ seen: s.seen.filter((k) => k !== 'held') }).oath).toEqual([]);
    for (const [sealed, now] of [[1e9, 6], [-4, 0], ['x', 0], [null, 0], [2.9, 2]] as const) expect(back({ sealed }).sealed).toBe(now);
    expect(fresh(0).oath).toEqual([]); expect(fresh(0).sealed).toBe(0);
  });
});
