import { describe, expect, it } from 'vitest';
import { FIRST, NIGHT2, REGIONS, ECHO } from '../src/core/data';
import { calc } from '../src/core/calc';
import { debrief, echoWaves, Fight, firstWaves, heroUnits, rehearse, seeded, stageWaves, type Grade, type Unit } from '../src/core/fight';
import { LAW, LAWS, LESSONS, lawLine, lawMark, lawTag, type Law } from '../src/core/laws';
import { fresh, own } from '../src/core/state';

const all = [...REGIONS.map((r) => r.boss), ...NIGHT2, ECHO, FIRST], stageOf = (q: Law): number => { const i = REGIONS.findIndex((r) => r.boss.law === q), j = NIGHT2.findIndex((b) => b.law === q); return i >= 0 ? i * 10 + 10 : j * 10 + 70; };
/** A boss that cannot fall, against three creatures that cannot faint, unless a test says so. */
function meet(q: Law, ids = ['ashling', 'drippet', 'zephyrkin'], seed = 3): { f: Fight; b: Unit; h: Unit[] } {
  const s = fresh(0);
  for (const id of ids) s.owned[id] = own(60);
  s.team = ids.slice();
  const f = new Fight({ heroes: heroUnits(s, calc(s).mods), waves: q === 'lessons' ? echoWaves(80) : q === 'hand' ? firstWaves() : stageWaves(stageOf(q)), flasks: 0, rnd: seeded(seed) }), b = f.judge!;
  b.max = b.hp = 1e9; b.trait = b.next = null; b.guard = b.guardMax = 99;
  for (const h of f.heroes) { h.max = h.hp = 1e6; h.atk = 1000; h.mods = {}; }
  return { f, b, h: f.heroes };
}
const act = (f: Fight, h: Unit, i: number, t: Unit | null, g: Grade = 'good'): void => { f.focus = 5; for (let n = f.begin(h, i, t); n > 0; n--) f.strike(g); };
const theirs = (f: Fight, g: Grade = 'good'): void => { if (f.phase === 'player') f.endTurn(); while (f.phase === 'enemy') { const b = f.next(); if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, g); } };
const dealt = (b: Unit, go: () => void): number => { const v = b.hp; go(); return v - b.hp; };

describe('the laws of the bosses', () => {
  it('are one for each boss, all different, and all explained', () => {
    expect(all.length).toBe(14);
    expect(new Set(all.map((b) => b.law)).size).toBe(14);
    expect(new Set(all.map((b) => b.law))).toEqual(new Set(Object.keys(LAW)));
    for (const x of Object.values(LAW)) { expect(x.text.length).toBeGreaterThan(20); expect(x.answer.length).toBeGreaterThan(15); expect(x.text + x.answer).not.toMatch(/NaN|undefined/); expect(new Set([x.name, x.icon]).size).toBe(2); }
  });
  it('stokes the fire of the Kilnmother until a feared element puts it out', () => {
    const { f, b, h } = meet('stoke');
    const cold = f.might(b);
    theirs(f); expect(b.count).toBe(LAWS.heat); expect(f.might(b)).toBeGreaterThan(cold);
    b.fears = ['tide', 'storm'];
    act(f, h[0], 0, b); expect(b.count).toBe(LAWS.heat);
    act(f, h[1], 0, b); expect(b.count).toBe(LAWS.heat - 1);
    for (let k = 0; k < 8; k++) theirs(f);
    expect(b.count).toBe(LAWS.flames);
    b.guard = 1; act(f, h[1], 0, b); expect(b.broken).toBe(2); expect(b.count).toBe(0);
  });
  it('lets the water in every third round, and pays whoever waits', () => {
    const { f, b, h } = meet('tides');
    b.fears = ['tide', 'storm'];
    expect(f.flood).toBe(false);
    const low = f.preview(h[1], 0, b).dmg;
    theirs(f); theirs(f); expect(f.round).toBe(3); expect(f.flood).toBe(true);
    expect(f.preview(h[1], 0, b).dmg / low).toBeCloseTo(LAWS.flood / LAWS.ebb, 5);
    const g = b.guard; act(f, h[1], 0, b); expect(b.guard).toBe(g);
    h[0].lv = 60; const sp = h[0].spirit; f.endTurn(); expect(h[0].spirit).toBeGreaterThanOrEqual(Math.min(100, sp + LAWS.float));
  });
  it('closes the wounds of Antlered Quiet from before the first reaction, and no others', () => {
    const { f, b, h } = meet('regrow');
    b.pattern = ['charge']; b.intent = 'charge'; b.wards = [];
    act(f, h[0], 0, b); expect(b.hp).toBeLessThan(b.max); expect(f.sealed).toBe(false);
    theirs(f); expect(b.hp).toBeCloseTo(b.max, 0);
    b.mark = 'ember';
    const lost = dealt(b, () => { act(f, h[1], 0, b); act(f, h[0], 0, b); }); expect(f.sealed).toBe(true);
    theirs(f); expect(b.max - b.hp).toBeGreaterThan(lost * 0.99);
  });
  it('carries another creature on the wind every round', () => {
    const { f, b } = meet('wind'), seen = new Set<number>();
    for (let k = 0; k < 6; k++) {
      const was = f.wind; expect(f.live.some((h) => h.uid === was)).toBe(true); seen.add(was);
      const on = f.live.find((h) => h.uid === was)!, off = f.live.find((h) => h.uid !== was)!;
      expect(f.bent(on, b, 0)).toBe(LAWS.tail); expect(f.bent(off, b, 0)).toBe(LAWS.head); expect(lawMark(f, on)).toBe('wind');
      theirs(f); expect(f.wind).not.toBe(was);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
  it('burns the name of a move until another is used or a round is waited out', () => {
    const { f, b, h } = meet('names');
    expect(f.bent(h[0], b, 0)).toBe(1);
    act(f, h[0], 0, b); theirs(f);
    expect(f.bent(h[0], b, 0)).toBe(LAWS.again); expect(f.bent(h[0], b, 1)).toBe(1); expect(lawTag(f, h[0], 0, b)?.text).toBe('Burned');
    const again = dealt(b, () => act(f, h[0], 0, b)); theirs(f);
    act(f, h[0], 1, b); theirs(f);
    const other = dealt(b, () => act(f, h[0], 0, b)); expect(again).toBeLessThan(other * 0.6);
    theirs(f); theirs(f); expect(f.bent(h[0], b, 0)).toBe(1);
  });
  it('silences whoever had the last word, but never the only one left', () => {
    const { f, b, h } = meet('quiet');
    act(f, h[0], 0, b); expect(f.bent(h[1], b, 0)).toBe(1);
    act(f, h[1], 0, b); expect(f.bent(h[2], b, 0)).toBe(LAWS.word);
    act(f, h[2], 0, b); theirs(f);
    expect(f.mute(h[2])).toBe(true); f.focus = 5; expect(f.canUse(h[2], 0)).toBe(false); expect(f.canUse(h[0], 0)).toBe(true); expect(lawMark(f, h[2])).toBe('moon');
    act(f, h[0], 0, b); expect(f.bent(h[1], b, 0)).toBe(LAWS.word); act(f, h[1], 0, b); theirs(f);
    expect(f.mute(h[2])).toBe(false); expect(f.mute(h[1])).toBe(true);
    h[1].hp = h[2].hp = 0; act(f, h[0], 0, b); expect(f.last).toBe(h[0].uid); theirs(f);
    expect(f.mute(h[0])).toBe(false);
  });
  it('sends the single blows of the Duellist to the first who struck', () => {
    const { f, b, h } = meet('duel');
    b.intent = 'heavy'; b.wards = ['ember']; b.aim = h[2].uid;
    act(f, h[0], 0, b); expect(f.rival).toBe(h[0].uid); act(f, h[1], 0, b); expect(f.rival).toBe(h[0].uid);
    expect(f.aimOf(b)).toBe(h[0]); expect(lawMark(f, h[0])).toBe('swords');
    f.endTurn(); const x = f.next(); expect(x && x !== 'quiet' && x.hits[0].targets).toEqual([h[0]]);
    const back = dealt(b, () => f.land(0, 'perfect')); expect(back).toBeCloseTo(h[0].atk * 0.55 * LAWS.riposte, 0);
    theirs(f); expect(f.rival).toBe(0);
  });
  it('shields the Choir while a singer stands, and tears its guard when one falls', () => {
    const { f, b, h } = meet('choir');
    expect(f.bent(h[0], b, 0)).toBe(1);
    b.intent = 'summon'; b.wards = []; theirs(f); expect(f.up.length).toBe(2);
    expect(f.bent(h[0], b, 0)).toBe(LAWS.choir); expect(lawTag(f, h[0], 0, b)?.good).toBe(false);
    const singer = f.up.find((x) => x !== b)!, g = b.guard;
    // Half of what one of its kind has: without that nobody could hurt the Choir half of the time.
    expect(singer.hp).toBe(singer.max); expect(singer.max / b.max).toBeLessThan(0.16);
    singer.hp = 1; act(f, h[0], 0, singer);
    expect(f.up).toEqual([b]); expect(b.guard).toBe(g - LAWS.tune); expect(f.bent(h[1], b, 0)).toBe(1);
  });
  it('pricks light moves and tricks on Grandmother Bramble, not heavy ones', () => {
    const { f, b, h } = meet('thorns');
    const cost = (i: number, k: number): number => { const v = h[k].hp; act(f, h[k], i, b); return (v - h[k].hp) / h[k].max; };
    expect(cost(0, 0)).toBeCloseTo(LAWS.thorn, 5); theirs(f); h[0].hp = h[0].max; expect(cost(1, 0)).toBe(0);
  });
  it('closes the guard of the Thunder at the end of a turn, but keeps the cracks of a Perfect ward', () => {
    const { f, b, h } = meet('store');
    b.guard = b.guardMax = 5; b.fears = ['tide', 'storm']; b.intent = 'heavy'; b.wards = ['storm'];
    act(f, h[1], 0, b); expect(b.guard).toBeLessThan(5);
    f.endTurn(); expect(b.guard).toBe(5);
    theirs(f, 'perfect'); expect(b.guard).toBe(4);
    const whole = f.preview(h[1], 0, b).dmg; b.guard = 1; act(f, h[1], 0, b); expect(b.broken).toBe(2);
    theirs(f); expect(f.preview(h[1], 0, b).dmg / whole).toBeGreaterThan(2.9);
  });
  it('takes the toll from the focus that is left', () => {
    const { f, b } = meet('toll');
    f.focus = 0; const owed = f.might(b); f.focus = 1; const paid = f.might(b); expect(owed / paid).toBeCloseTo(LAWS.owed / LAWS.paid, 5);
    f.focus = 2; f.endTurn(); expect(f.paid).toBe(true); expect(f.might(b)).toBeCloseTo(paid, 5);
    theirs(f); expect(f.focus).toBe(3 + 1);
    f.focus = 0; f.endTurn(); expect(f.paid).toBe(false); expect(f.might(b)).toBeCloseTo(owed, 5);
  });
  it('answers in the element of the last strike', () => {
    const { f, b, h } = meet('bell');
    b.intent = 'heavy'; b.wards = ['bloom'];
    act(f, h[0], 0, b); expect(b.wards).toEqual(['ember']); act(f, h[1], 0, b); expect(b.wards).toEqual(['tide']); expect(lawLine(f)!.text).toMatch(/Tide/);
  });
  it('goes through the lessons of Wren one round at a time', () => {
    const { f } = meet('lessons'), seen: (Law | null)[] = [];
    for (let k = 0; k < 5; k++) { seen.push(f.law); theirs(f); }
    expect(seen).toEqual([...LESSONS, LESSONS[0]]);
  });
  it('never leave a fight stuck, and always have something to say', () => {
    const teams = [['ashling', 'drippet', 'zephyrkin'], ['ashling', 'wickmouse', 'kilnback'], ['voidmoth', 'nevercat', 'umbrat'], ['ashling']];
    for (const q of Object.keys(LAW) as Law[]) for (const [n, ids] of teams.entries()) {
      const { f, b } = meet(q, ids, n + 1); b.hp = b.max = 9e4; b.guard = b.guardMax = 6;
      for (const h of f.heroes) h.hp = h.max = f.might(b) * 15;
      const line = lawLine(f)!; expect(line.text).not.toMatch(/NaN|undefined|null/); expect(line.text.length).toBeGreaterThan(8);
      rehearse(f, seeded(n + 9)); expect(f.phase !== 'player' || f.round >= 45, `${q} ${ids} round ${f.round}`).toBe(true);
      expect(f.log.law).toBeLessThanOrEqual(f.log.lawOf);
    }
  });
  it('are named after a defeat when they were the reason', () => {
    const { f } = meet('names');
    Object.assign(f.log, { hits: 20, weak: 12, dull: 0, wards: 20, missed: 1, blows: 8, open: 0, law: 15, lawOf: 20 });
    expect(debrief(f).tip).toMatch(/15 of 20 strikes repeated a burned move/);
  });
});
