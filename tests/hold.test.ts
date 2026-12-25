import { beforeAll, describe, expect, it } from 'vitest';
import { SP, STAR_COST } from '../src/core/data';
import * as A from '../src/core/actions';
import { calc } from '../src/core/calc';
import { decode, encode, fresh, type State } from '../src/core/state';
import * as N from '../src/night/core';
import * as G from '../src/night/siege';
import * as S from './night.sim';
import { SKILLS, career } from './sim';

/** The siege as a night at the gate: src/night/siege.ts for the rules, winGate and loseGate for what it pays. */
const snaps: State[] = [];
beforeAll(() => { career(7, 3, 20, SKILLS.mid, 3, undefined, (d, s) => { if (d === 1 || d === 7) snaps.push(structuredClone(s)); }); });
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
      expect(won(S.EXPERT)).toBeGreaterThan(0.95);
      expect(won(S.NOVICE)).toBeLessThan(0.45);
      expect(won({ perfect: 0, good: 0, wise: false })).toBe(0);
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
    expect(back(['ashling'], 3)).toEqual([]);
    for (const bad of [['__proto__'], ['constructor', 7, null], 'ashling', { 0: 'ashling' }, undefined, Object.keys(SP).filter((id) => !['common', 'rare', 'epic'].includes(SP[id].rarity)).slice(0, 9)]) expect(back(bad)).toEqual([]);
    expect(back(Object.keys(SP)).length).toBeLessThanOrEqual(5);
    expect(fresh(Date.now()).stay).toEqual([]);
    expect(STAR_COST.length).toBe(6);
  });
});
