import { describe, expect, it } from 'vitest';
import { SP, SPECIES } from '../src/core/data';
import { calc } from '../src/core/calc';
import { seeded } from '../src/core/fight';
import * as A from '../src/core/actions';
import * as G from '../src/core/gate';
import * as J from '../src/core/journey';
import { ahead } from '../src/core/ahead';
import { hello } from '../src/core/tale';
import { decode, encode, fresh, sanitize, type State } from '../src/core/state';
import { overview } from '../tools/overview';

const at = (best: number, seed = 1): State => { const s = fresh(1e12); s.best = best; s.gate.seed = seed; return s; };
const round = (s: State, right: boolean): ReturnType<typeof G.look> => {
  const m = G.mood(s.gate);
  expect(G.putOut(s, right ? m.want : m.menu.find((f) => f !== m.want)!)).toBe(true);
  A.passTime(s, calc(s), G.waitOf(s.gate) + 1);
  return G.look(s);
};

describe('the guest at the gate', () => {
  it('waits until there is a road behind you', () => {
    const s = at(G.GATE_AT - 1);
    expect(G.gateOpen(s)).toBe(false);
    G.prints(s, seeded(1));
    expect(G.follow(s, 0)).toBe(false);
  });
  it('offers three different strangers you have never met, and never a Mythic', () => {
    for (let k = 1; k < 300; k++) {
      const s = at(k % 3 ? 30 : 5); s.gate.in = k % 4;
      const p = G.prints(s, seeded(k));
      expect(new Set(p).size).toBe(3);
      expect(new Set(p.map((id) => SP[id].el)).size).toBe(3);
      for (const id of p) { expect(s.owned[id]).toBeUndefined(); expect(SP[id].rarity).not.toBe('mythic'); expect(SP[id].rarity).not.toBe('common'); }
      if (!s.gate.in) for (const id of p) expect(SP[id].rarity).toBe('rare');
      expect(G.prints(s, seeded(k + 1))).toEqual(p);
    }
  });
  it('gives a fair hint, always with the right food among the three', () => {
    const hints = Object.values(G.FOODS).flatMap((f) => [...f.hints]);
    expect(new Set(hints).size).toBe(hints.length);
    const seen = new Set<string>();
    for (let seed = 1; seed < 400; seed++) for (let fed = 0; fed < 3; fed++) {
      const m = G.mood({ guest: { sp: 'mournmaw', near: 0, fed, out: null, left: 0 }, tracks: [], in: seed % 5, seed });
      expect(new Set(m.menu).size).toBe(3);
      expect(m.menu).toContain(m.want);
      expect(G.FOODS[m.want].hints as readonly string[]).toContain(m.hint);
      seen.add(m.want + m.menu.indexOf(m.want));
    }
    expect(seen.size).toBe(18);
  });
  it('comes closer with every bowl, right or wrong, and in the end it is yours', () => {
    const s = at(6);
    G.prints(s, seeded(4)); const id = s.gate.tracks[0];
    expect(G.follow(s, 0)).toBe(true);
    expect(round(s, false)).toMatchObject({ liked: false, steps: 1, here: false });
    expect(round(s, true)).toMatchObject({ liked: true, steps: 2, here: false });
    expect(A.letIn(s)).toBeNull();
    expect(round(s, true)?.here).toBe(true);
    const p = A.letIn(s)!;
    expect(p).toMatchObject({ id, isNew: true });
    expect(A.memoryReady(s, id)).toBe(true);
    expect(s.gate).toMatchObject({ guest: null, in: 1 });
    expect(A.letIn(s)).toBeNull();
  });
  it('cannot be hurried, and staying away costs nothing', () => {
    const s = at(6), st = calc(s);
    G.prints(s, seeded(2)); G.follow(s, 1);
    G.putOut(s, G.mood(s.gate).want);
    expect(G.putOut(s, G.mood(s.gate).want)).toBe(false);
    expect(G.look(s)).toBeNull();
    A.passTime(s, st, 60);
    expect(G.look(s)).toBeNull();
    // A month away: the bowl is empty, and nothing else has happened to the guest.
    s.t = 0; const back = A.comeBack(s, st, 30 * 86400e3);
    expect(back.bowl).toBe(true);
    expect(s.gate.guest).toMatchObject({ near: 0, fed: 0, left: 0 });
    expect(G.look(s)).toMatchObject({ steps: 2 });
    expect(G.look(s)).toBeNull();
  });
  it('has something to find on the very first evening', () => {
    const s = at(6); G.prints(s, seeded(3)); G.follow(s, 0);
    const waits: number[] = [];
    for (let k = 0; k < 3; k++) { waits.push(G.waitOf(s.gate)); if (round(s, true)?.here) break; }
    expect(waits[0]).toBeLessThanOrEqual(900);
    expect(waits[1]).toBeLessThanOrEqual(2 * 3600);
    s.gate.in = 1; s.gate.guest = { sp: 'mournmaw', near: 3, fed: 4, out: null, left: 0 };
    expect(G.waitOf(s.gate)).toBeLessThanOrEqual(8 * 3600);
  });
  it('still has somebody to meet when you know everyone', () => {
    const s = at(80); s.gate.in = 9;
    for (const x of SPECIES) s.owned[x.id] ??= { ...structuredClone(Object.values(s.owned)[0]), copies: 0, bond: 0 };
    G.prints(s, seeded(5)); G.follow(s, 2);
    const id = s.gate.guest!.sp;
    s.gate.guest!.near = G.needOf(id);
    expect(A.letIn(s)).toMatchObject({ id, isNew: false });
    expect(s.owned[id].copies).toBe(1);
  });
  it('does not turn up in the rift while it stands at your gate', () => {
    const s = at(30); s.keys = 600; s.gate.guest = { sp: 'mournmaw', near: 1, fed: 1, out: null, left: 0 };
    const r = seeded(9), got = new Set<string>();
    for (let k = 0; k < 400; k++) { const p = A.openRift(s, calc(s), r); if (p) got.add(p.id); }
    expect(got.size).toBeGreaterThan(10);
    expect(got.has('mournmaw')).toBe(false);
  });
  it('tells more the closer it comes', () => {
    for (const x of SPECIES.filter((q) => G.NEED[q.rarity])) {
      const n = G.needOf(x.id), said = [0, n * 0.5, n * 0.8].map((near) => G.clue({ sp: x.id, near, fed: 0, out: null, left: 0 }));
      expect(new Set(said).size, x.id).toBe(3);
      for (const t of said) expect(t, x.id).not.toContain(x.name);
    }
  });
  it('survives a save, and a save from a stranger', () => {
    const s = at(12); G.prints(s, seeded(6)); G.follow(s, 1); G.putOut(s, G.mood(s.gate).menu[0]);
    expect(decode(encode(s), s.t)!.gate).toEqual(s.gate);
    const odd: unknown[] = [null, 5, [], { guest: 'x' }, { guest: { sp: '__proto__' } }, { guest: { sp: 'constructor', near: 1e9 } }, { guest: { sp: 'mournmaw', near: Infinity, fed: -4, out: 'gold', left: 1e99 }, in: NaN, seed: 'a' }, { tracks: ['mournmaw', 'mournmaw', 'mournmaw'] }, { tracks: [{}, [], 1] }];
    for (const gate of odd) {
      const g = sanitize({ ...JSON.parse(JSON.stringify(s)), gate }, s.t)!.gate;
      if (g.guest) { expect(g.guest.near).toBeLessThan(G.needOf(g.guest.sp)); expect(g.guest.left).toBeLessThanOrEqual(6 * 3600); expect(g.guest.out === null || G.FOOD_IDS.includes(g.guest.out)).toBe(true); }
      expect(Number.isFinite(g.in) && Number.isFinite(g.seed)).toBe(true);
      expect([0, 3]).toContain(g.tracks.length);
    }
    const myth = SPECIES.find((x) => x.rarity === 'mythic')!.id;
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), gate: { guest: { sp: myth, near: 0 } } }, s.t)!.gate.guest).toBeNull();
  });
});

describe('coming back', () => {
  it('says what goes on without you, soonest first', () => {
    const s = at(12), st = calc(s), list = ahead(s, st);
    expect(list.length).toBeGreaterThan(1);
    expect(list.map((x) => x.left)).toEqual(list.map((x) => x.left).sort((a, b) => a - b));
    expect(list.every((x) => x.left >= 0 && x.text.length > 5)).toBe(true);
  });
  it('is greeted, and never asked where you were', () => {
    const s = at(15), said = new Set<string>();
    s.stats.bound = 1;
    for (let k = 0; k < 60; k++) { s.log.visits.push([k * 100, 0, 0, 0]); said.add(hello(s)!.text); }
    expect(said.size).toBeGreaterThan(8);
    for (const t of said) expect(t).not.toMatch(/where (have|were) you|miss(ed|ing) you|too long|forgot (us|me)|abandon|left us/i);
    expect(hello(fresh(0))).toBeNull();
  });
});

describe('the diary', () => {
  const played = (best: number, mood = 4, why = 1): J.Report => {
    const s = fresh(1e12);
    J.visit(s, 1e12);
    for (let k = 1; k <= best; k++) { s.best = k; s.stats.play += 60; J.note(s, 60, `a fight: Stage ${k}`); }
    J.fell(s); J.fell(s);
    J.visit(s, 1e12 + 26 * 3600e3); J.note(s, 12, 'road');
    return J.report(s, { mood, why, text: 'Het was leuk 🐸' }, '390x844');
  };
  it('keeps when you played, how far you came and where you stopped', () => {
    const r = played(12);
    expect(r.visits).toEqual([[0, 720, 12, 2], [1560, 12, 12, 0]]);
    expect(J.days(r.visits)).toBe(2);
    expect(r.at.length).toBe(12);
    expect(r.at[4] - r.at[3]).toBe(60);
    expect(r.marks.win1).toBe(60);
    expect(r.marks.boss1).toBe(600);
    expect(r.marks.day2).toBe(720);
    expect(r.marks.win30).toBeUndefined();
    expect(r).toMatchObject({ stuck: 2, place: 'road', since: 0 });
  });
  it('does not take an old game for a very fast one', () => {
    const s = fresh(0); s.best = 40; s.stats.play = 9000;
    J.visit(s, 1e12);
    expect(s.log.since).toBe(40);
  });
  it('stays small, however long somebody plays', () => {
    const s = fresh(1e12);
    for (let k = 0; k < 2000; k++) { J.visit(s, 1e12 + k * 7200e3); s.best = Math.min(400, k); s.stats.play += 900; J.note(s, 900, 'road, a very long name for a very small place in the game'); }
    expect(s.log.visits.length).toBeLessThanOrEqual(80);
    expect(s.log.visits[0][0]).toBe(0);
    expect(JSON.stringify(s.log).length).toBeLessThan(5000);
    expect(decode(encode(s), s.t)!.log).toEqual(s.log);
  });
  it('can be given to somebody as a message, and holds nothing personal', () => {
    const r = played(12), text = J.letter(r);
    expect(J.unpack(`Hoi!\n${text}\nGroetjes`)).toEqual([r]);
    const s = fresh(1e12); s.name = 'Annabel'; J.visit(s, 1e12); J.note(s, 1, 'road');
    const own = J.unpack(J.pack(J.report(s, { mood: 0, why: -1, text: '' }, '1x1')))[0];
    expect(JSON.stringify(own)).not.toMatch(/Annabel|1000000000000/);
  });
  it('does not trust a code', () => {
    const code = (x: unknown): string => 'WBJ1.' + btoa(JSON.stringify(x)).replace(/=+$/, '');
    for (const x of [null, 3, [], { visits: 'x', at: [1e99, 'a', NaN], marks: { win1: 'x', evil: 5 }, best: -5, place: '\u001b[31mred', text: 'a'.repeat(9999), why: 99, mood: 77 }]) {
      const [r] = J.unpack(code(x));
      expect(r.best).toBeGreaterThanOrEqual(0); expect(r.why).toBeLessThan(J.WHYS.length); expect(r.mood).toBeLessThanOrEqual(5); expect(r.text.length).toBeLessThanOrEqual(600);
      expect(r.place + r.text).not.toContain('\u001b'); expect(r.marks).not.toHaveProperty('evil');
      expect(() => overview([r])).not.toThrow();
    }
    expect(J.unpack('WBJ1.%%% WBJ1.abc WBJ1.')).toEqual([]);
  });
  it('makes one overview out of many codes', () => {
    const text = [3, 3, 9, 14, 31].map((b, i) => J.letter(played(b, 1 + i, i % 3))).join('\n\n'), o = overview(J.unpack(text));
    expect(o).toContain('5 players');
    expect(o).toMatch(/Beat the first boss\s+█+·+\s+40%/);
    expect(o).toContain('stage   3: 2x');
    expect(o).toContain('Too hard');
    expect(overview([])).toContain('No codes');
  });
});
