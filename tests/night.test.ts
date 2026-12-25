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
  it('mixes in the stubborn, guests and sleepwalkers so that two thumbs are enough', () => {
    const seen = { twice: 0, guest: 0, sleep: 0 };
    for (let s = 1; s <= 240; s++) {
      const r = N.begin(s, 2 + (s % 9)); r.wave = 1 + (s % 17);
      const calm = r.wave < 2, beats = N.beatsNow(r);
      for (const x of N.paths(r)) {
        const v = N.phrase(r, x, beats, x.notes), at = (b: number): N.Note[] => v.filter((n) => n.beat === b);
        if (calm) expect(v.some((n) => n.kind)).toBe(false); else expect(v.filter((n) => n.kind).length).toBeGreaterThan(0);
        for (const n of v) {
          expect(at(n.beat).length).toBeLessThanOrEqual(2);
          expect(at(n.beat).filter((q) => q.el === n.el).length).toBe(1);
          if (n.kind) { seen[n.kind]++; expect(N.kindsNow(r)).toContain(n.kind); }
          if (n.kind === 'twice') { expect(n.then!.beat).toBe(n.beat + 1); expect(n.then!.el).toBe(n.el); expect(v).toContain(n.then); expect(n.then!.beat).toBeLessThan(beats); }
          // A tap meant for somebody else must not hit a guest.
          if (n.kind === 'guest') expect(v.filter((q) => q !== n && q.el === n.el && Math.abs(q.beat - n.beat) <= 1)).toEqual([]);
          if (n.kind === 'sleep') {
            const until = n.beat + n.long!, during = v.filter((q) => q !== n && q.beat >= n.beat && q.beat <= until);
            expect(until).toBeLessThan(beats);
            expect(during.some((q) => q.el === n.el)).toBe(false);
            for (const q of during) expect(at(q.beat).length).toBe(1);
          }
        }
      }
    }
    for (const k of N.KINDS) expect(seen[k]).toBeGreaterThan(100);
  });
  it('the stubborn stay the second time, guests want to be left alone and sleepwalkers count twice', () => {
    const r = plain(), of = (sp: string): number => r.team.find((u) => u.sp === sp)?.n ?? 0, pair = (): N.Note => { const a = { ...note('drippet'), kind: 'twice' as const } as N.Note; a.then = { ...note('drippet'), beat: 1, first: a }; return a; };
    const a = pair();
    expect(N.ward(r, a, 'perfect').some((e) => e.t === 'bounce')).toBe(true); expect(of('drippet')).toBe(0); expect(a.then!.done).toBeUndefined();
    N.ward(r, a.then!, 'perfect'); expect(of('drippet')).toBe(2);
    const b = pair(); N.ward(r, b, 'miss'); expect(b.then!.done).toBe('miss');
    N.ward(r, { ...note('sporeling'), kind: 'sleep', long: 2 }, 'perfect'); expect(of('sporeling')).toBe(2);
    N.ward(r, { ...note('sporeling'), kind: 'sleep', long: 2 }, 'good'); expect(of('sporeling')).toBe(3);
    r.light = 50; r.streak = 9;
    N.pass(r, { ...note('ashling'), kind: 'guest' }); expect(r.light).toBe(50 + N.RULE.guest); expect(r.streak).toBe(9); expect(r.guests).toBe(1);
    N.ward(r, { ...note('ashling'), kind: 'guest' }, 'perfect'); expect(r.light).toBe(50 + N.RULE.guest - N.RULE.rude); expect(r.streak).toBe(0); expect(of('ashling')).toBe(3);
  });
  it('has a charm behind every goal, and only offers it once the goal is reached', () => {
    expect(N.EXTRA.length).toBe(N.GOALS.length);
    for (const g of N.GOALS) expect(N.CHARMS.filter((c) => c.goal === g.id).length).toBe(1);
    const all = new Set<string>(), some = new Set<string>();
    for (let i = 1; i < 500; i++) { const r = N.begin(i, 10); r.wave = 1 + (i % 14); N.bind(r, 'umbrat', 30, []); for (const c of N.charmsFor(r)) some.add(c.id); r.extra = [...N.EXTRA]; for (const c of N.charmsFor(r)) all.add(c.id); }
    for (const id of N.EXTRA) { expect(some.has(id)).toBe(false); if (id !== 'escort') expect(all.has(id)).toBe(true); }
  });
  it('Encore saves you once, and only once', () => {
    const r = plain(); r.charms.push('encore'); r.light = 1;
    expect(N.ward(r, note('drippet'), 'miss').some((e) => e.t === 'encore')).toBe(true);
    expect([r.light, r.over]).toEqual([N.RULE.encore, false]);
    r.light = 1; N.ward(r, note('drippet'), 'miss');
    expect(r.over).toBe(true); expect(r.tale.pop()).toBe(0);
  });
  it('gives everybody the same night on the same day, and another one tomorrow', () => {
    const seeds = new Set<number>();
    for (let d = 20800; d < 21000; d++) {
      const a = N.beginTonight(d), b = N.beginTonight(d);
      expect(a.seed).toBe(b.seed); expect(a.team[0].sp).toBe(b.team[0].sp); expect(a.rule).toBeGreaterThan(1); expect(a.rule).toBeLessThan(N.NIGHTS.length);
      a.wave = b.wave = 6; expect(N.paths(a)).toEqual(N.paths(b)); expect(N.charmsFor(a)).toEqual(N.charmsFor(b));
      seeds.add(a.seed);
    }
    expect(seeds.size).toBe(200);
    expect(K.dayOf(Date.UTC(2026, 11, 25, 23, 30), -60)).toBe(K.dayOf(Date.UTC(2026, 11, 26, 12), -60));
    expect(K.dayOf(Date.UTC(2026, 11, 25, 22, 30), -60)).toBe(K.dayOf(Date.UTC(2026, 11, 25, 12), -60));
  });
  it('becomes harder with the nights, and stays possible for good hands to the very last', () => {
    const won = (w: S.Who, night: number): number => S.many(80, w, night).won, a = won(S.MIDWISE, 1), b = won(S.MIDWISE, 3), c = won(S.MIDWISE, 6), d = won(S.MIDWISE, 10);
    expect(a).toBeGreaterThan(0.7); expect(b).toBeLessThan(a); expect(c).toBeLessThan(b); expect(d).toBeLessThan(0.15);
    expect(won(S.EXPERT, 10)).toBeGreaterThan(0.45);
  });
  it('keeps an old save, and throws out what does not belong in a new one', () => {
    const old = K.clean({ v: 1, best: 15, night: 2, dawns: 1, runs: 3, met: ['ashling'], friends: ['otterby'], friend: 'otterby', lag: 12, seen: ['basics'] });
    expect([old.night, old.friend, old.goals, old.today.tries]).toEqual([2, 'otterby', ['dawn'], 0]);
    const bad = K.clean({ goals: ['row', 'row', 'constructor', 7], guests: 'many', sleepers: -4, days: 1e99, today: { day: 'x', best: 1e9, tries: null } });
    expect(bad.goals).toEqual(['row']); expect([bad.guests, bad.sleepers, bad.days]).toEqual([0, 0, 99999]); expect(bad.today).toEqual({ day: 0, best: 999, tries: 0 });
    expect(K.clean({ goals: 'row', today: [] }).goals).toEqual([]);
  });
});
