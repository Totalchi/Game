import { describe, expect, it } from 'vitest';
import { SP, SPECIES, WARDS } from '../src/core/data';
import * as N from '../src/night/core';
import * as K from '../src/night/save';
import * as S from './night.sim';

const note = (sp: string, el = SP[sp].el as N.Note['el']): N.Note => ({ beat: 0, sp, el, from: el });
const plain = (): N.Run => { const r = N.begin(1); N.open(r, { sp: ['ashling', 'drippet', 'sporeling'], twist: 'plain', leader: 'drippet', notes: 12 }); r.hp = r.full = 1e9; return r; };

describe('Night at the Gate', () => {
  it('keeps whoever you ward perfectly, and two Goods make one', () => {
    const r = plain();
    N.ward(r, note('drippet'), 'perfect');
    expect(r.team.find((u) => u.sp === 'drippet')?.n).toBe(1);
    N.ward(r, note('sporeling'), 'good');
    expect(r.team.some((u) => u.sp === 'sporeling')).toBe(false);
    N.ward(r, note('sporeling'), 'good');
    expect(r.team.find((u) => u.sp === 'sporeling')?.n).toBe(1);
  });
  it('a miss costs light, unless a Guardian stands ready or the leader is gone', () => {
    const r = plain();
    N.ward(r, note('drippet'), 'miss');
    const l = r.light;
    expect(l).toBeLessThan(100);
    N.bind(r, 'kilnback', 1, []);
    expect(N.ward(r, note('drippet'), 'miss').some((e) => e.t === 'block')).toBe(true);
    expect(r.light).toBe(l);
    N.ward(r, note('drippet'), 'miss');
    expect(r.light).toBeLessThan(l);
    const k = r.light; r.hp = 0;
    N.ward(r, note('drippet'), 'miss');
    expect(r.light).toBe(k);
  });
  it('grows at 3, 9 and 27 copies and becomes stronger every time', () => {
    const r = plain(), u = r.team[0];
    expect([u.n, u.lv]).toEqual([3, 1]);
    let was = N.powOf(u);
    for (const [k, lv] of [[6, 2], [18, 3], [40, 3]] as const) { N.bind(r, u.sp, k, []); expect(u.lv).toBe(lv); expect(N.powOf(u)).toBeGreaterThan(was); was = N.powOf(u); }
  });
  it('never seats more than there is room for, and only gives a seat away to somebody stronger', () => {
    const r = plain();
    for (const x of SPECIES) { const low = Math.min(...r.team.map(N.powOf)), full = r.team.length >= N.seats(r); N.bind(r, x.id, 1, []); expect(r.team.length).toBeLessThanOrEqual(N.seats(r)); if (full) expect(Math.min(...r.team.map(N.powOf))).toBeGreaterThanOrEqual(low); }
  });
  it('pressing everything at once is a bad plan', () => {
    const r = plain();
    // Four fingers down for every creature: one is right, three are strays.
    for (let i = 0; i < 40 && r.light > 1; i++) { N.ward(r, note('ashling'), 'perfect'); for (let k = 0; k < 3; k++) N.stray(r); }
    expect(r.light).toBeLessThanOrEqual(1);
    expect(r.streak).toBe(0);
  });
  it('writes every phrase so that it can be played', () => {
    for (let s = 1; s <= 120; s++) {
      const r = N.begin(s, 1 + (s % 10)); r.wave = 1 + (s % 20);
      for (const x of N.paths(r)) {
        const beats = N.beatsOf(r.wave), v = N.phrase(r, x, beats, x.notes), seen = new Map<number, number>();
        expect(v.length).toBeGreaterThanOrEqual(x.notes * 0.7);
        for (const n of v) { expect(n.beat).toBeGreaterThanOrEqual(0); expect(n.beat).toBeLessThan(beats); expect(n.beat * 2 % 1).toBe(0); seen.set(n.beat, (seen.get(n.beat) ?? 0) + 1); if (SP[n.sp].el !== 'hollow') expect(n.el).toBe(SP[n.sp].el); }
        // Two thumbs: never more than two at once, and never two on the same ward.
        expect(Math.max(...seen.values())).toBeLessThanOrEqual(2);
        expect(new Set(v.map((n) => `${n.beat}${n.el}`)).size).toBe(v.length);
        expect(new Set(x.sp).size).toBe(3);
        if (r.wave > 1) expect(new Set(x.sp.map((id) => SP[id].el)).size).toBeGreaterThan(1);
      }
    }
  });
  it('is the same night for whoever gets the same number', () => {
    const go = (): string => JSON.stringify(S.play(42, S.MIDWISE).run);
    expect(go()).toBe(go());
  });
  it('every charm does something, and every text names its numbers', () => {
    expect(new Set(N.CHARMS.map((c) => c.id)).size).toBe(N.CHARMS.length);
    for (const w of WARDS) expect(N.KINSHIP[w].text).toContain('{v}');
    for (const id of ['showoff', 'nerves', 'grudge', 'mixed', 'few', 'blindfold', 'glass'] as const) {
      const make = (): N.Run => { const r = N.begin(1); for (const x of ['drippet', 'sporeling', 'zephyrkin']) N.bind(r, x, 1, []); r.streak = 10; r.grudge = 2; r.light = 30; return r; };
      const a = make(), b = make(); b.charms.push(id);
      expect(N.force(b), id).toBeGreaterThan(N.force(a));
    }
  });
  // Win rates of simulated players. The hands of real people are not known yet: these numbers only guard the shape of it.
  const runs = 260, rate = { random: S.many(runs, S.MIDDLE), wise: S.many(runs, S.MIDWISE), expert: S.many(runs, S.EXPERT), novice: S.many(runs, S.NOVICE), hard: S.many(runs, S.MIDWISE, 5) };
  it('choosing well matters more than anything a middling player can do with their hands', () => {
    expect(rate.random.won).toBeGreaterThan(0.2); expect(rate.random.won).toBeLessThan(0.5);
    expect(rate.wise.won - rate.random.won).toBeGreaterThan(0.3);
  });
  it('a beginner gets somewhere, an expert gets through, and later nights are harder', () => {
    expect(rate.novice.wave).toBeGreaterThanOrEqual(6); expect(rate.novice.won).toBeLessThan(0.1);
    expect(rate.expert.won).toBeGreaterThan(0.95);
    expect(rate.wise.won - rate.hard.won).toBeGreaterThan(0.25);
  });
});

describe('its save', () => {
  it('takes nothing over that does not belong there', () => {
    const s = K.clean({ v: 1, best: 1e99, night: -4, dawns: 'x', met: ['ashling', '__proto__', 7, 'constructor'], friends: ['kilnback', '<img>'], friend: 'voidmoth', lag: NaN, seen: ['ok', '<b>', 3], relax: 'yes' });
    expect(s).toMatchObject({ best: 999, night: 1, dawns: 0, met: ['ashling'], friend: 'ashling', lag: 0, seen: ['ok'], relax: false });
    expect(s.friends).toEqual([...N.COMMON, 'kilnback']);
    for (const x of [null, 3, 'x', [], { friends: {} }]) expect(K.clean(x)).toEqual(K.fresh());
  });
  it('reads a night from a link, and nothing else', () => {
    expect(K.invited(K.invite(3, 4294967295))).toEqual({ night: 3, seed: 4294967295 });
    for (const x of ['', '#n=11-a', '#n=0-a', '#n=1-zzzzzzz', '#n=1-<b>', '#x', '#n=1-aa&y=2']) expect(K.invited(x), x).toBeNull();
  });
});
