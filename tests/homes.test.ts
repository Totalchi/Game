import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { ARRIVE, lives, onTheRoad, type Settler } from '../src/core/arrive';
import { calc } from '../src/core/calc';
import { FOLK, doorOpen, errandOf, takeErrand, worth } from '../src/core/folk';
import { HOME_MAX, HOME_NAME, HOUSES, VILLAGE, canRaise, comfort, homeCost, homeLv, homeReady, moveIn, raise, residents, settle } from '../src/core/homes';
import { GUESTS, PAIRS, SUPPER_EVERY, SUPPER_MAX, TABLE, TIERS, cook, eat, newPairs, pairOf, supperOpen, suppers } from '../src/core/supper';
import { decode, encode, fresh, sanitize, type State } from '../src/core/state';
import { PEOPLE, peopleHere } from '../src/core/tale';
import type { Who } from '../src/core/data';

const NOW = 1_700_000_000_000;
const at = (best: number, hearth = 1): State => { const s = fresh(NOW); s.best = best; s.stars = Array(best).fill(1); s.base[s.base.findIndex((p) => p?.b === 'hearth')]!.lv = hearth; if (best >= 60) s.ending = 1; if (best >= 99) s.seen.push('s99'); return s; };
const names = (s: State): Who[] => peopleHere(s).map((p) => p.id).filter((w) => w !== 'journal' && w !== 'mourne');

describe('who comes to live with you', () => {
  it('is one or two people in every chapter, never more', () => {
    for (let c = 0; c < 10; c++) { const n = names(at(c * 10 + 10)).filter((w) => !names(at(c * 10)).includes(w)).length; expect(n, `chapter ${c + 1}`).toBeLessThanOrEqual(2); }
    expect(names(at(10))).toEqual(['wren', 'rook']);
    expect(names(at(20)).sort()).toEqual(['jory', 'pim', 'rook', 'wren']);
    expect(names(at(30)).length).toBe(4);
    // Everybody who tells their part of the story by the great fire is there by then.
    for (const w of ['rook', 'ilse', 'jory', 'quill', 'bram', 'pim', 'hale'] as Who[]) expect(names(at(60))).toContain(w);
    expect(names(at(23))).toContain('ilse');
  });
  it('is announced once, one at a time', () => {
    const s = fresh(NOW), came: Who[] = [];
    for (let n = 1; n <= 120; n++) { s.best = n; if (n === 60) s.ending = 1; if (n === 99) s.seen.push('s99'); const x = settle(s); expect(x.length).toBeLessThanOrEqual(1); came.push(...x); }
    expect(new Set(came).size).toBe(came.length);
    expect(came).toHaveLength(PEOPLE.filter((p) => !['wren', 'journal', 'lantern', 'averil', 'wick'].includes(p.id)).length);
    expect(settle(s)).toEqual([]);
  });
  it('tells you that somebody is on the way, and when', () => {
    const s = at(3); expect(onTheRoad(s)).toMatchObject({ at: ARRIVE.rook });
    s.best = 60; expect(onTheRoad(s)).toMatchObject({ at: ARRIVE.edda });
    s.best = 90; expect(onTheRoad(s)).toBeNull();
  });
  it('sends nobody away who lives in an older save', () => {
    const old = JSON.parse(JSON.stringify(at(22))); for (const k of ['homes', 'raise', 'village', 'supper']) delete old[k];
    old.folk = { rook: { n: 2, from: 0, on: true }, bram: { n: 1, from: 0, on: false } }; old.stats.bound = 1;
    const s = sanitize(old, NOW)!;
    for (const w of ['rook', 'jory', 'bram', 'pim', 'ilse', 'quill', 'hale'] as Settler[]) expect(lives(s, w), w).toBe(true);
    expect([homeLv(s, 'rook'), homeLv(s, 'bram'), homeLv(s, 'hale')]).toEqual([3, 1, 1]);
    expect(settle(s).filter((w) => w !== 'wren')).toEqual([]);
    expect(decode(encode(s), NOW)!.homes).toEqual(s.homes);
    // And a new save does not get them for nothing.
    expect(peopleHere(sanitize(JSON.parse(JSON.stringify(at(8))), NOW)!).map((p) => p.id)).toEqual(['wren']);
  });
});

describe('homes', () => {
  const rich = (s: State): void => { s.timber = s.stone = 1e9; };
  it('go up one at a time, take time, and wait until you come and look', () => {
    const s = at(20, 10); settle(s); rich(s);
    const c = homeCost(s, calc(s), 'rook'), had = s.timber;
    expect(raise(s, calc(s), 'rook')).toBe(true);
    expect(had - s.timber).toBe(c.timber);
    expect(canRaise(s, calc(s), 'pim')).toBe('busy');
    expect(moveIn(s)).toBeNull();
    A.passTime(s, calc(s), c.secs / 2); expect(homeReady(s)).toBe(false);
    A.passTime(s, calc(s), c.secs); expect(homeReady(s)).toBe(true);
    expect(homeLv(s, 'rook')).toBe(1);
    expect(moveIn(s)).toMatchObject({ who: 'rook', lv: 2 });
    expect(homeLv(s, 'rook')).toBe(2);
    expect(moveIn(s)).toBeNull();
    raise(s, calc(s), 'pim'); const left = s.raise!.left; A.hurry(s); expect(s.raise!.left).toBeLessThan(left);
  });
  it('ask for a Hearth, get dearer, and end at a garden', () => {
    const s = at(20, 1); settle(s); rich(s);
    expect(canRaise(s, calc(s), 'rook')).toBe('hearth');
    expect(canRaise(s, calc(s), 'hale')).toBe('none');
    expect(canRaise(s, calc(s), 'wren')).toBe('none');
    s.base.find((p) => p?.b === 'hearth')!.lv = 10;
    let was = 0;
    for (let lv = 2; lv <= HOME_MAX; lv++) { const c = homeCost(s, calc(s), 'rook'); expect(c.timber).toBeGreaterThan(was * 2); was = c.timber; expect(raise(s, calc(s), 'rook')).toBe(true); s.raise!.left = 0; expect(moveIn(s)!.lv).toBe(lv); expect(HOME_NAME[lv].length).toBeGreaterThan(3); }
    expect(canRaise(s, calc(s), 'rook')).toBe('max');
    expect(worth(s, 'rook')).toBe(2);
    expect(calc(s).mods.build).toBeCloseTo(0.04);
    s.timber = 0; expect(canRaise(s, calc(s), 'pim')).toBe('goods');
  });
  it('open the door for the next favour, and never close one', () => {
    const s = at(70, 10); settle(s);
    expect(errandOf(s, 'rook')).toBeTruthy();
    s.folk.rook = { n: 1, from: 0, on: false };
    expect(doorOpen(s, 'rook')).toBe(false); expect(errandOf(s, 'rook')).toBeNull(); expect(takeErrand(s, 'rook')).toBe(false);
    s.homes.rook = 2; expect(errandOf(s, 'rook')).toBe(FOLK.rook!.errands[1]); expect(takeErrand(s, 'rook')).toBe(true);
    s.homes.rook = 1; expect(errandOf(s, 'rook')).toBe(FOLK.rook!.errands[1]);
    s.folk.mourne = { n: 3, from: 0, on: false }; s.best = 110; expect(doorOpen(s, 'mourne')).toBe(true);
  });
  it('make a village, step by step, each paid once', () => {
    const s = at(110, 10); settle(s);
    expect(residents(s)).toHaveLength(HOUSES.length);
    expect(comfort(s)).toBe(HOUSES.length);
    for (const [i, x] of VILLAGE.entries()) { if (i) expect(x.need).toBeGreaterThan(VILLAGE[i - 1].need); expect(x.need).toBeLessThanOrEqual((HOUSES.length - 1) * HOME_MAX); }
    let keys = s.keys, steps = 0;
    for (let n = 0; n < 200; n++) { rich(s); const w = residents(s).find((q) => homeLv(s, q) < HOME_MAX); if (!w) break; expect(raise(s, calc(s), w)).toBe(true); s.raise!.left = 0; const m = moveIn(s)!; steps += m.steps.length; expect(s.keys - keys).toBe(m.steps.reduce((a, x) => a + x.keys, 0)); keys = s.keys; }
    expect(comfort(s)).toBe(HOUSES.length * HOME_MAX);
    expect(steps).toBe(VILLAGE.length); expect(s.village).toBe(VILLAGE.length);
  });
  it('survive a broken save', () => {
    const raw = { ...JSON.parse(JSON.stringify(at(20, 5))), homes: { rook: 99, wren: 7, nobody: 3, pim: 'x', jory: -4 }, raise: { who: 'ghost', left: 5 }, village: 1e9, supper: { n: -5, got: ['rook+pim', 'rook+pim', 'pim+rook', 7] } };
    const s = sanitize(raw, NOW)!;
    expect(s.homes).toEqual({ rook: HOME_MAX, wren: 1 });
    expect(s.raise).toBeNull(); expect(s.village).toBe(VILLAGE.length); expect(s.supper).toEqual({ n: 0, got: ['rook+pim'] });
    expect(sanitize({ ...raw, raise: { who: 'pim', left: 1e12 } }, NOW)!.raise).toEqual({ who: 'pim', left: 86400 });
  });
});

describe('supper', () => {
  it('has something to say for every two people, in their own words', () => {
    expect(Object.keys(TABLE).sort()).toEqual([...PAIRS].sort());
    expect(PAIRS).toHaveLength((GUESTS.length * (GUESTS.length - 1)) / 2);
    for (const p of PAIRS) { const w = p.split('+'), said = TABLE[p]; expect(new Set(said.map((x) => x.who))).toEqual(new Set(w)); expect(said.length).toBeGreaterThan(3); for (const x of said) expect(x.text.length).toBeLessThan(120); }
    expect(TIERS[TIERS.length - 1].need).toBe(PAIRS.length);
  });
  it('is ready every ten wins, and only with somebody to eat it', () => {
    const s = at(9); settle(s); for (let i = 0; i < 50; i++) cook(s);
    expect(supperOpen(s)).toBe(false); expect(s.supper.n).toBe(0);
    s.best = 12; settle(s);
    for (let i = 0; i < SUPPER_EVERY - 1; i++) cook(s);
    expect(suppers(s)).toBe(0); expect(eat(s, 'rook', 'pim')).toBeNull();
    for (let i = 0; i < 500; i++) cook(s);
    expect(suppers(s)).toBe(SUPPER_MAX);
    expect(eat(s, 'rook', 'rook')).toBeNull(); expect(eat(s, 'rook', 'hale')).toBeNull();
    const wise = s.insight;
    expect(eat(s, 'pim', 'rook')).toMatchObject({ fresh: true, insight: 1 }); expect(s.insight).toBe(wise + 1);
    expect(eat(s, 'rook', 'pim')).toMatchObject({ fresh: false, insight: 0 });
    expect(suppers(s)).toBe(SUPPER_MAX - 2);
  });
  it('pays for a longer table, and lasts for weeks', () => {
    const s = at(70); settle(s); const before = calc(s).mods.atk ?? 0; let keys = 0;
    for (const p of PAIRS) { s.supper.n = SUPPER_EVERY; const [a, b] = p.split('+') as Who[]; expect(pairOf(b, a)).toBe(p); keys += eat(s, a, b)!.keys; }
    expect(newPairs(s)).toEqual([]);
    expect(keys).toBe(TIERS.reduce((a, x) => a + x.keys, 0));
    expect((calc(s).mods.atk ?? 0) - before).toBeCloseTo(TIERS.reduce((a, x) => a + (x.mods.atk ?? 0), 0));
    expect(PAIRS.length * SUPPER_EVERY).toBeGreaterThan(250);
  });
});
