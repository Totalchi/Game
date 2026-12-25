import { describe, expect, it } from 'vitest';
import { SP, SPECIES } from '../src/core/data';
import * as N from '../src/night/core';
import * as Q from '../src/night/keep';
import * as K from '../src/night/save';
import { SCORE } from '../src/ui/audio';
import * as S from './night.sim';

const FILES = Object.keys(import.meta.glob('../public/music/*.mp3', { query: '?url' }));
const full = Object.fromEntries(Q.UPS.map((u) => [u.id, u.cost.length])) as Q.House;
const kit = (more: Partial<Q.Kit> = {}): Q.Kit => ({ ...Q.NOKIT, ...more });
const all = (id: Q.SongId): Q.Kit['set'] => [id, id, id];

describe('What stays between two nights', () => {
  it('gives sparks for every wave, more for playing well, and also when the light goes out', () => {
    const lost = S.play(3, S.NOVICE), won = S.play(3, S.EXPERT);
    expect(lost.won).toBe(false); expect(won.won).toBe(true);
    expect(lost.run.sparks).toBeGreaterThan(5);
    expect(won.run.sparks).toBeGreaterThan(lost.run.sparks * 1.5);
    const p = won.run.perfects * 0.1 + 14 * 2 + 3 * 8;
    expect(won.run.sparks).toBeGreaterThan(p * 0.95); expect(won.run.sparks).toBeLessThan(p * 1.25);
    // A lost wave counts once, however often somebody looks at it.
    const was = lost.run.sparks; expect(lost.run.over).toBe(true); expect(lost.run.sparks).toBe(was);
  });
  it('every upgrade does what it says, and none ever costs more than it gives', () => {
    const plain = N.begin(5);
    expect(N.begin(5, 1, 'ashling', 1, kit({ house: { ...Q.bare(), lantern: 5 } })).max).toBe(plain.max + 40);
    expect(N.force(N.begin(5, 1, 'ashling', 1, kit({ house: { ...Q.bare(), bell: 5 } })))).toBeGreaterThan(N.force(plain) * 1.35);
    expect(N.begin(5, 1, 'ashling', 1, kit({ house: { ...Q.bare(), bowl: 3 } })).team[0].n).toBe(plain.team[0].n + 3);
    expect(N.rollsLeft(plain)).toBe(0); expect(N.rollsLeft(N.begin(5, 1, 'ashling', 1, kit({ house: full })))).toBe(3);
    const two = N.begin(5, 1, 'ashling', 1, kit({ house: { ...Q.bare(), bench: 1 }, second: { sp: 'otterby', bring: 1 } }));
    expect(two.team.map((u) => u.sp)).toEqual(['ashling', 'otterby']);
    for (const u of Q.UPS) { expect(u.text(u.step)).toMatch(/\.$/); for (let i = 1; i < u.cost.length; i++) expect(u.cost[i]).toBeGreaterThan(u.cost[i - 1]); }
    const h = Q.bare(); for (const c of Q.UP.bell.cost) { expect(Q.priceOf(h, 'bell')).toBe(c); h.bell++; } expect(Q.priceOf(h, 'bell')).toBeNull();
  });
  it('hands matter more than anything you can build', () => {
    const rate = (w: S.Who, k: Q.Kit): number => { let n = 0; for (let i = 1; i <= 60; i++) n += +S.play(i, w, 1, N.DAWN, undefined, 14, [], k).won; return n / 60; };
    const most = kit({ house: full, second: { sp: 'galehound', bring: 0 } });
    expect(rate(S.EXPERT, Q.NOKIT)).toBeGreaterThan(rate(S.MIDDLE, most));
    expect(rate(S.MIDDLE, most)).toBeGreaterThan(rate(S.MIDDLE, Q.NOKIT) + 0.15);
    // Whoever keeps trying gets there, also with two left hands.
    expect(rate(S.NOVICE, { ...most, grit: Q.GRIT_MAX })).toBeGreaterThan(0.2);
  });
  it('omens make it harder, one on top of the other, and pay for it', () => {
    const at = (omen: number): N.Run => N.begin(9, 2, 'ashling', 2, kit({ omen }));
    const run = (omen: number): { hp: number; light: number; fast: number; ease: number; miss: number; pick: number } => { const r = at(omen); N.open(r, r.roads[0]); return { hp: r.full, light: r.max, fast: N.travel(r), ease: N.ease(r), miss: N.missCost(r), pick: N.charmsFor(r).length }; };
    const v = Array.from({ length: 9 }, (_, i) => run(i));
    expect(v[1].fast).toBeLessThan(v[0].fast); expect(v[2].hp).toBeGreaterThan(v[1].hp); expect(v[3].light).toBe(v[2].light - 15); expect(v[5].miss).toBeGreaterThan(v[4].miss); expect(v[6].ease).toBeLessThan(v[5].ease); expect([v[6].pick, v[7].pick]).toEqual([3, 2]); expect(v[8].hp).toBeGreaterThan(v[7].hp * 1.4);
    for (let i = 1; i < v.length; i++) { expect(v[i].hp).toBeGreaterThanOrEqual(v[i - 1].hp); expect(v[i].fast).toBeLessThanOrEqual(v[i - 1].fast); expect(v[i].light).toBeLessThanOrEqual(v[i - 1].light); expect(v[i].ease).toBeLessThanOrEqual(v[i - 1].ease); }
    expect(S.play(4, S.EXPERT, 1, N.DAWN, undefined, 14, [], kit({ omen: 4 })).run.sparks).toBeGreaterThan(S.play(4, S.EXPERT).run.sparks * 1.3);
  });
  it('every song exists, has the speed of its score and does what it says', () => {
    for (const x of Q.SONGS) {
      expect(FILES).toContain(`../public/music/${x.file}.mp3`);
      expect(SCORE[x.file.replace('_f', '')]?.[1] ?? SCORE.home[1], x.id).toBe(x.bpm);
      const r = N.begin(3, 1, 'ashling', 1, kit({ set: all(x.id) })), o = N.begin(3), who = { ember: 'ashling', tide: 'drippet', bloom: 'sporeling', storm: 'zephyrkin' } as Record<string, string>;
      if (x.el) { N.bind(r, who[x.el], 3, []); N.bind(o, who[x.el], 3, []); expect(N.alone(r, r.team.find((u) => u.sp === who[x.el!])!)).toBeCloseTo(N.alone(o, o.team.find((u) => u.sp === who[x.el!])!) * 1.3, 5); }
      if (x.all) expect(N.alone(r, r.team[0])).toBeCloseTo(N.alone(o, o.team[0]) * (1 + x.all), 5);
    }
    // A boss does not care what you like to hear.
    const r = N.begin(3); r.wave = 5; expect(N.songAt(r)).toBeNull(); r.wave = 6; expect(N.songAt(r)?.id).toBe('span'); r.wave = 14; expect(N.songAt(r)?.id).toBe('night');
  });
  it('the waltz goes in threes and can be played with two thumbs', () => {
    for (let s = 1; s <= 80; s++) for (const wave of [1, 4, 8, 13]) {
      const r = N.begin(s, 1 + (s % 10), 'ashling', 1 + (s % 10), kit({ set: all('reach') })); r.wave = wave; r.roads = N.paths(r);
      expect(N.barOf(r)).toBe(3);
      const v = N.open(r, r.roads[0]), len = N.beatsNow(r), at = new Map<number, number>();
      expect(v.length).toBeGreaterThanOrEqual(r.roads[0].notes * 0.7);
      for (const n of v) { expect(n.beat).toBeLessThan(len); at.set(n.beat, (at.get(n.beat) ?? 0) + 1); }
      expect(Math.max(...at.values())).toBeLessThanOrEqual(2);
      expect(new Set(v.map((n) => `${n.beat}${n.el}`)).size).toBe(v.length);
    }
  });
  it('every level up to the last brings something', () => {
    for (let i = 2; i <= Q.TOP_LEVEL; i++) { expect(Q.GIFTS.some((g) => g.level === i), `level ${i}`).toBe(true); expect(Q.needFor(i + 1) - Q.needFor(i)).toBeGreaterThan(Q.needFor(i) - Q.needFor(i - 1)); expect(Q.levelOf(Q.needFor(i))).toBe(i); expect(Q.levelOf(Q.needFor(i) - 1)).toBe(i - 1); }
    expect(Q.levelOf(0)).toBe(1); expect(Q.needFor(1)).toBe(0);
  });
  it('sends charms back only as often as the bag allows, and gets others', () => {
    let other = 0;
    for (let s = 1; s <= 40; s++) { const r = N.begin(s, 1, 'ashling', 1, kit({ house: full })), a = N.charmsFor(r).map((c) => c.id).join(); expect(N.charmsFor(r).map((c) => c.id).join()).toBe(a); r.rolls++; if (N.charmsFor(r).map((c) => c.id).join() !== a) other++; r.rolls = 3; expect(N.rollsLeft(r)).toBe(0); }
    expect(other).toBeGreaterThan(35);
  });
  it('the night of today and a siege take nothing along', () => {
    const r = N.beginTonight(20000);
    expect(r.kit).toEqual(Q.NOKIT); expect(r.max).toBe(N.begin(1).max);
    const x = S.play(2, S.MIDDLE); expect(x.run.kit).toEqual(Q.NOKIT);
  });
  it('knows a creature better the more often it was won over', () => {
    for (const x of SPECIES) { const v = Q.RANKS[SP[x.id].rarity]; expect(v.length).toBe(Q.RANK.length - 1); expect(Q.rankOf(x.id, 0)).toBe(0); v.forEach((n, i) => { expect(Q.rankOf(x.id, n)).toBe(i + 1); expect(Q.rankOf(x.id, n - 1)).toBe(i); }); }
    expect([0, 1, 2, 3, 4].map(Q.brings)).toEqual([0, 0, 1, 1, 2]);
  });
});

describe('The save of what stays', () => {
  it('gives whoever played before sparks for the nights they held, once', () => {
    const s = K.clean({ v: 1, runs: 20, dawns: 11, night: 10, goals: ['dawn', 'last'], met: ['otterby'], friends: ['otterby'], best: 15 });
    expect(s.sparks).toBeGreaterThan(300); expect(s.sparks).toBeLessThanOrEqual(900); expect(s.earned).toBe(s.sparks);
    expect(s.omens.slice(0, 9).every((x) => x === 1)).toBe(true);
    expect(K.mayOmen(s, 1)).toBe(1); expect(s.won.otterby).toBeGreaterThan(0);
    const again = K.clean(JSON.parse(JSON.stringify(s))); expect(again).toEqual(s);
    again.sparks = 0; expect(K.clean(JSON.parse(JSON.stringify(again))).sparks).toBe(0);
    expect(K.clean({ v: 1 }).sparks).toBe(0);
  });
  it('believes nothing it reads', () => {
    const s = K.clean(JSON.parse('{"v":1,"runs":3,"night":2,"sparks":40,"earned":-5,"house":{"bell":99,"lantern":-3,"__proto__":{"wick":5},"nope":4},"won":{"ashling":"many","otterby":12.7,"constructor":5,"__proto__":{"x":1}},"set":["boss","nope",7],"stars":{"cinder":9,"nope":3},"drum":"choir","lamp":"<img>","omens":[99,99,99,"x"],"omen":40,"grit":1e9,"second":"voidmaw"}'));
    expect(s.house).toEqual({ ...Q.bare(), bell: 5 });
    expect(Object.keys(s.won).every((id) => id in SP)).toBe(true); expect(s.won.ashling ?? 0).toBeLessThanOrEqual(9);
    expect(s.set).toEqual([...Q.SET]); expect(s.stars.cinder ?? 0).toBeLessThanOrEqual(3); expect(Object.keys(s.stars)).not.toContain('nope');
    expect([s.drum, s.lamp, s.second]).toEqual(['chime', 'candle', 'drippet']);
    expect(s.omens.length).toBe(N.NIGHTS.length); expect(s.omens.slice(2).every((x) => x === 0)).toBe(true); expect(s.omen).toBeLessThanOrEqual(8); expect(s.grit).toBeLessThanOrEqual(Q.GRIT_MAX);
    expect(Number.isFinite(s.sparks) && Number.isFinite(s.earned) && s.earned >= s.sparks).toBe(true);
    const rich = K.clean({ v: 1, runs: 1, sparks: 1e99, earned: 'x' }); expect(rich.sparks).toBeLessThanOrEqual(1e7); expect(Number.isFinite(Q.levelOf(rich.earned))).toBe(true);
    for (const v of [null, 7, 'x', [], { house: [], won: [], stars: 3, omens: {}, set: 'abc' }]) expect(() => K.clean(v)).not.toThrow();
    expect(({} as Record<string, unknown>).wick).toBeUndefined();
  });
  it('omens and grit never go together', () => {
    const s = K.clean({ v: 1, runs: 5, night: 2, dawns: 1, omens: [2], omen: 5, grit: 6 });
    const a = K.kitOf(s, 1), b = K.kitOf(s, 2);
    expect([a.omen, a.grit]).toEqual([2, 0]); expect([b.omen, b.grit]).toEqual([0, 6]);
  });
});
