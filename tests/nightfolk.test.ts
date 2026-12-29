import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { calc } from '../src/core/calc';
import { RUNGS, TOP, takePot, unmet } from '../src/core/dice';
import { DAYFOLK, RARITIES, REGIONS, SP, SPECIES, poolOf } from '../src/core/data';
import { seeded, stageWaves } from '../src/core/fight';
import * as G from '../src/core/gate';
import { BOWL_KIN, BOWL_PRINT, DARK_FROM, DEEP_AT, DEEP_KIN, HOME_OF, NIGHT_KIN, OFF, PAGE, about, isDark, isOff, pageWorth } from '../src/core/nightfolk';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { dots } from '../src/ui/creatures';
import { NIGHT_LOOK } from '../src/ui/nightlook';
import { ALBUM, from, hint, landFor, notYet, seek } from '../src/ui/whereabouts';

const NOW = 1_700_000_000_000;
const at = (best: number): State => { const s = fresh(NOW); s.best = best; s.stars = Array(best).fill(7); return s; };
const down = (best = 40): State => { const s = at(best); s.base[1] = { b: 'loom', lv: 3, left: 0, worker: null, bank: 0 }; s.team = ['ashling']; s.owned.ashling ??= own(40); return s; };
const NEW = SPECIES.filter((x) => !DAYFOLK.includes(x)).map((x) => x.id);

describe('the forty who came later', () => {
  it('stand behind the first sixty, so that nothing old has to know about them', () => {
    expect(NEW).toHaveLength(40);
    expect(SPECIES.slice(0, 60)).toEqual([...DAYFOLK]);
    expect([...Object.values(NIGHT_KIN).flat(), ...DEEP_KIN, ...BOWL_KIN].sort()).toEqual(NEW.slice().sort());
    expect(Object.keys(NIGHT_KIN)).toEqual(REGIONS.map((r) => r.id));
    for (const k of Object.keys(NIGHT_KIN)) expect(NIGHT_KIN[k]).toHaveLength(5);
  });
  it('are each on one page of the collection, and on one only', () => {
    expect(Object.values(PAGE).flat().sort()).toEqual(SPECIES.map((x) => x.id).sort());
    expect(ALBUM.flatMap((t) => t.parts.flatMap((p) => p.ids)).sort()).toEqual(SPECIES.map((x) => x.id).sort());
    expect(ALBUM.flatMap((t) => t.sets.map((x) => x.page)).sort()).toEqual(Object.keys(PAGE).sort());
    for (const t of ALBUM) for (const x of t.sets) expect(t.parts.filter((p) => p.ids.every((id) => PAGE[x.page].includes(id))).length, x.page).toBeGreaterThan(0);
  });
  it('say where to look for them, whoever you ask about', () => {
    for (const best of [3, 59, 60, 90, 120]) {
      const s = at(best);
      for (const x of SPECIES) for (const said of [from(x.id), seek(s, x.id), notYet(x.id)]) { expect(said.length, x.id).toBeGreaterThan(12); expect(said, x.id).not.toMatch(/undefined|NaN|null/); }
      for (const x of SPECIES) expect(['below', 'home2', ...REGIONS.flatMap((r) => [r.id, `${r.id}2`])]).toContain(landFor(x.id));
    }
    for (const id of DEEP_KIN) { expect(from(id)).toContain(`floor ${DEEP_AT[id]} `); expect(seek(at(5), id)).toContain(`floor ${DEEP_AT[id]} `); expect(hint(id)).toBe(`Floor ${DEEP_AT[id]}`); }
    for (const id of BOWL_KIN) expect(seek(at(5), id)).toContain('bowl at your gate');
    for (const id of Object.keys(DARK_FROM)) expect(seek(at(5), id)).toContain(`stage ${DARK_FROM[id]} on`);
  });
  it('are drawn as themselves, every one, in every form', () => {
    expect(Object.keys(NIGHT_LOOK).sort()).toEqual(NEW.slice().sort());
    const print = (id: string, form: number): string => { const p = dots(id, form, 1, 0, [], 2); return `${p.w}x${p.h}:${Array.from(p.m).join()}`; };
    // Whoever has no drawing gets the shape of the first creature, and that is easy to miss.
    for (const id of NEW) for (const form of [0, 1, 2]) expect(print(id, form), `${id} ${form}`).not.toBe(print('ashling', form));
    expect(new Set(NEW.map((id) => print(id, 0))).size).toBe(40);
  });
});

describe('after dark', () => {
  it('they only come out in their own place, the second time round', () => {
    for (let n = 1; n <= 120; n++) for (const id of poolOf(n)) if (isDark(id)) { expect(n, id).toBeGreaterThanOrEqual(DARK_FROM[id]); expect(REGIONS[Math.floor((n - 1) / 10) % 6].id, id).toBe(HOME_OF[id]); }
    REGIONS.forEach((r, i) => { expect(NIGHT_KIN[r.id].every((id) => poolOf(61 + i * 10).includes(id)), r.id).toBe(true); expect(poolOf(1 + i * 10).some(isDark), r.id).toBe(false); });
    for (let n = 1; n <= 60; n++) expect(stageWaves(n).flat().some((f) => isDark(f.sp) || isOff(f.sp)), `stage ${n}`).toBe(false);
    for (const id of Object.values(NIGHT_KIN).flat()) expect(Array.from({ length: 10 }, (_, k) => stageWaves(DARK_FROM[id] + k).flat().some((f) => f.sp === id)).some(Boolean), id).toBe(true);
  });
  it('never before their time: not in a rift, not on the road, not at the gate', () => {
    for (const best of [12, 45, 59, 60, 74, 95]) {
      const s = at(best), st = calc(s), r = seeded(best), late = (id: string): boolean => isDark(id) && DARK_FROM[id] > best + 1;
      for (let i = 0; i < 900; i++) { s.keys = 1; const p = A.openRift(s, st, r)!; expect(late(p.id), `${p.id} at ${best}`).toBe(false); }
      const met = new Set<string>();
      for (let i = 0; i < 150; i++) { const q = at(best); q.gate.in = 3; q.gate.tracks = []; for (const id of G.prints(q, r)) met.add(id); }
      expect([...met].some(late), `gate at ${best}`).toBe(false);
      if (best >= 60) expect([...met].some(isDark), `gate at ${best}`).toBe(true);
    }
  });
  it('nor over the dice: the top prize only says somebody new when somebody new can come', () => {
    for (const best of [20, 60, 85]) {
      const s = at(best); for (const x of DAYFOLK) s.owned[x.id] = own();
      const left = [...unmet(s, 1), ...unmet(s, 2)]; expect(left.every((x) => about(s, x.id)), `best ${best}`).toBe(true); expect(left.length > 0, `best ${best}`).toBe(best >= 60);
      for (let i = 0; i < 40; i++) { const q: State = JSON.parse(JSON.stringify(s)); Object.assign(q.dice, { on: true, pts: TOP, out: 0 }); const p = takePot(q, seeded(i))!; expect(p.guest!.isNew, `best ${best}`).toBe(best >= 60); expect(isDark(p.guest!.id) && DARK_FROM[p.guest!.id] > best + 1).toBe(false); }
    }
    expect(RUNGS[RUNGS.length - 1]).toBe(TOP);
  });
  it('pay for a page of five, once, and a save cannot claim one it has not filled', () => {
    const s = at(75), keys = s.keys;
    expect(A.claimSet(s, 'reach2')).toBe(false);
    for (const id of PAGE.reach2) s.owned[id] = own();
    const atk = calc(s).mods.atk ?? 0;
    expect(A.claimSet(s, 'reach2')).toBe(true); expect(A.claimSet(s, 'reach2')).toBe(false);
    expect(s.keys).toBe(keys + pageWorth('reach2').keys); expect((calc(s).mods.atk ?? 0) - atk).toBeCloseTo(pageWorth('reach2').bonus);
    expect(decode(encode(s), NOW)!.sets).toEqual(['reach2']);
    delete s.owned[PAGE.reach2[0]];
    expect(decode(encode(s), NOW)!.sets).toEqual([]);
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), sets: ['reach2', 'off', '__proto__', 'constructor', 7, null] }, NOW)!.sets).toEqual([]);
    // All thirteen pages together are worth less than two rare charms: a prize, not a must.
    expect(Object.keys(PAGE).reduce((a, k) => a + pageWorth(k).bonus, 0)).toBeLessThan(0.5);
  });
});

describe('six who live in the Descent', () => {
  it('are at home on their own floor, as somebody you can bind, until you know them', () => {
    const s = down();
    expect(A.enterDeep(s, calc(s))).toBe(true);
    for (let f = 1; f <= 40; f++) {
      s.run!.floor = f; delete s.run!.met;
      const who = DEEP_KIN.find((k) => DEEP_AT[k] === f), foes = A.deepFoes(s), strays = foes.flat().filter((x) => x.stray);
      expect(A.dweller(s), `floor ${f}`).toBe(who ?? null);
      expect(strays.map((x) => x.sp), `floor ${f}`).toEqual(who ? [who] : []);
      if (who) expect(foes[0][0].sp).toBe(who);
    }
    expect(new Set(Object.values(DEEP_AT)).size).toBe(6);
    // Never where a boss lives, because then there would be nobody to bind and two to fear.
    for (const f of Object.values(DEEP_AT)) expect(f % 5, `floor ${f}`).not.toBe(0);
  });
  it('tell you how far down the next one lives', () => {
    const s = down(); A.enterDeep(s, calc(s));
    expect(A.nextHome(s)).toBe(7);
    s.run!.floor = 7; expect(A.nextHome(s)).toBe(13);
    s.owned.canairy = own(); expect(A.nextHome(s)).toBe(19);
    for (const id of DEEP_KIN) s.owned[id] = own();
    expect(A.nextHome(s)).toBe(Infinity);
  });
  it('come up with you, and are not at home a second time on the same trip', () => {
    const s = down(), st = calc(s); A.enterDeep(s, st); s.run!.floor = 7;
    expect(A.startDeep(s, st, seeded(1)).waves[0][0]).toMatchObject({ sp: 'cellamander' });
    const p = A.tame(s, 0, 'cellamander', false)!;
    expect(p).toMatchObject({ id: 'cellamander', isNew: true });
    expect(s.run!.met).toBe(7); expect(A.dweller(s)).toBeNull();
    expect(decode(encode(s), NOW)!.run).toMatchObject({ met: 7, floor: 7 });
    for (const met of ['x', -4, Infinity, {}, null]) { const q = sanitize({ ...JSON.parse(JSON.stringify(s)), run: { ...s.run, met } }, NOW)!.run!; expect(q.met === undefined || (Number.isFinite(q.met) && q.met > 0)).toBe(true); }
  });
  it('are now and then at home for somebody who knows them, so that they can grow', () => {
    const s = down(), often: Record<string, number> = {}; for (const id of DEEP_KIN) s.owned[id] = own();
    for (let i = 0; i < 400; i++) { s.run = null; s.stats.wins = i; A.enterDeep(s, calc(s)); for (const id of DEEP_KIN) { s.run!.floor = DEEP_AT[id]; if (A.dweller(s)) often[id] = (often[id] ?? 0) + 1; } }
    for (const id of DEEP_KIN) expect((often[id] ?? 0) / 400, id).toBeLessThan(0.4);
    expect(often.cellamander).toBeGreaterThan(40); expect(often.cellamander).toBeGreaterThan(often.ammonight);
  });
});

describe('four who only come to the bowl', () => {
  it('leave prints of their own, but not on the very first evening', () => {
    const seen: Record<string, number> = {}; let some = 0;
    for (let i = 0; i < 600; i++) {
      const first = at(30), r = seeded(i); expect(G.prints(first, r).some((id) => BOWL_KIN.includes(id))).toBe(false);
      const s = at(30); s.gate.in = 2; const t = G.prints(s, r), odd = t.filter((id) => BOWL_KIN.includes(id));
      expect(new Set(t).size).toBe(3); expect(odd.length).toBeLessThanOrEqual(1); some += odd.length; for (const id of odd) seen[id] = (seen[id] ?? 0) + 1;
    }
    // Every now and then, and all four of them.
    expect(some / 600).toBeGreaterThan(0.35); expect(some / 600).toBeLessThan(0.85);
    expect(Object.keys(seen).sort()).toEqual(BOWL_KIN.slice().sort());
    for (const id of BOWL_KIN) { expect(G.printOf(id)).toBe(BOWL_PRINT[id]); expect(G.printOf(id)).not.toContain(SP[id].name); }
  });
  it('and nobody who lives off the road comes through a rift before you know them, and after that they can', () => {
    const s = at(119), st = calc(s), r = seeded(4), off = PAGE[OFF];
    for (let i = 0; i < 4000; i++) { s.keys = 1; expect(off, 'too early').not.toContain(A.openRift(s, st, r)!.id); }
    for (const id of off) { expect(about(s, id), id).toBe(false); s.owned[id] = own(); expect(about(s, id), id).toBe(true); expect(A.canCome(s, id), id).toBe(true); }
    const got = new Set<string>(); for (let i = 0; i < 9000; i++) { s.keys = 1; got.add(A.openRift(s, st, r)!.id); }
    for (const id of off) if (RARITIES.indexOf(SP[id].rarity) < 3) expect(got.has(id), id).toBe(true);
  });
});
