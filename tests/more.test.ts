import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { KIN } from '../src/core/bestiary';
import { bondOf, calc } from '../src/core/calc';
import { ALT, MOD_TEXT, PITY, RARITIES, REGIONS, SP, SPECIES, WARDS, type Role, type Species } from '../src/core/data';
import { DICE_EVERY, DICE_MAX, FACES, LANTERNS, RUNGS, SKULL, TOP, luckOf, prizeAt, risk, rungOf, takePot, throwDice } from '../src/core/dice';
import { seeded } from '../src/core/fight';
import { DARK_FROM, HOME_OF, isDark, isOff, pageWorth } from '../src/core/nightfolk';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { MEMORY } from '../src/core/tale';

const NOW = 1_700_000_000_000;
const at = (best: number): State => { const s = fresh(NOW); s.best = best; s.stars = Array(best).fill(7); return s; };
/** Feeds exact dice faces. */
const faces = (...f: number[]) => { let i = 0; return (): number => (f[i++ % f.length] + 0.5) / FACES; };

describe('a hundred creatures', () => {
  it('are all different and all complete', () => {
    expect(SPECIES).toHaveLength(100);
    for (const of of [(x: Species) => x.id, (x: Species) => x.name, (x: Species) => x.lore, (x: Species) => x.passive.name]) expect(new Set(SPECIES.map(of)).size).toBe(100);
    // Three hundred memories, and nobody has the same one.
    expect(new Set(SPECIES.flatMap((x) => MEMORY[x.id])).size).toBe(300);
    for (const x of SPECIES) {
      expect(ALT[x.id], x.id).toHaveLength(4);
      for (const m of [...x.moves, ...ALT[x.id]]) expect(m.name, x.id).toBeTruthy();
      expect(MEMORY[x.id].every((t) => t.length > 20)).toBe(true);
      for (const k of Object.keys(x.passive.mods)) expect(MOD_TEXT).toHaveProperty(k);
    }
  });
  it('give every element every role, and fewer the rarer they are', () => {
    for (const el of WARDS) for (const role of ['Striker', 'Guardian', 'Caster', 'Mender'] as Role[]) expect(SPECIES.some((x) => x.el === el && x.role === role), `${el} ${role}`).toBe(true);
    const n = RARITIES.map((r) => SPECIES.filter((x) => x.rarity === r).length);
    expect(n).toEqual([22, 31, 22, 18, 7]);
    for (let i = 2; i < n.length; i++) expect(n[i]).toBeLessThan(n[i - 1]);
  });
  it('each have one home on an album page of ten, and every region has its own', () => {
    expect(Object.keys(KIN).sort()).toEqual(REGIONS.map((r) => r.id).sort());
    for (const k of Object.keys(KIN)) expect(KIN[k]).toHaveLength(10);
    for (const x of SPECIES) expect(!!HOME_OF[x.id], x.id).toBe(!isOff(x.id));
    for (const r of REGIONS) { expect(new Set(r.pool).size).toBe(r.pool.length); for (const id of r.pool) expect(SP[id], id).toBeDefined(); expect(new Set(r.pool.map((id) => SP[id].el)).size).toBeGreaterThan(2); }
  });
  it('make a big collection help without letting it decide fights', () => {
    expect(bondOf(18)).toBe(18);
    expect(bondOf(60)).toBeLessThan(33);
    expect(bondOf(100)).toBeLessThan(40);
    for (let n = 1; n <= 100; n++) expect(bondOf(n)).toBeGreaterThan(bondOf(n - 1));
  });
  it('pay a full page once', () => {
    const s = at(30);
    expect(A.claimSet(s, 'reach')).toBe(false);
    for (const id of KIN.reach) s.owned[id] = own();
    const keys = s.keys, atk = calc(s).mods.atk ?? 0;
    expect(A.claimSet(s, 'reach')).toBe(true);
    expect(A.claimSet(s, 'reach')).toBe(false);
    expect(s.keys).toBe(keys + pageWorth('reach').keys);
    expect((calc(s).mods.atk ?? 0) - atk).toBeCloseTo(pageWorth('reach').bonus);
    expect(decode(encode(s), NOW)!.sets).toEqual(['reach']);
    delete s.owned.selkira;
    expect(decode(encode(s), NOW)!.sets).toEqual([]);
  });
  it('bring the one you wish for about half the time', () => {
    const s = at(30), r = seeded(5), st = calc(s);
    s.stats.pulls = 9;
    A.setWish(s, 'fleecloud');
    let commons = 0, hits = 0;
    for (let i = 0; i < 4000; i++) { s.keys = 1; const p = A.openRift(s, st, r)!; if (p.rarity === 'common') { commons++; if (p.id === 'fleecloud') hits++; } }
    expect(hits / commons).toBeGreaterThan(0.48);
    expect(hits / commons).toBeLessThan(0.58);
    A.setWish(s, 'wrenecho');
    expect(s.wish).toBe(null);
  });
});

describe('the long grind', () => {
  it('only brings commons and rares from places you have reached', () => {
    const s = at(4), st = calc(s), r = seeded(2);
    for (let i = 0; i < 1500; i++) { s.keys = 1; const p = A.openRift(s, st, r)!; if (p.rarity === 'common' || p.rarity === 'rare') expect(HOME_OF[p.id], p.id).toBe('cinder'); }
    // Every place is open after the first night, but whoever sleeps by day still has to wait for the dark.
    expect(SPECIES.filter((x) => !isDark(x.id) && !isOff(x.id)).every((x) => A.canCome(at(60), x.id) && A.canCome(at(75), x.id))).toBe(true);
    expect(SPECIES.filter((x) => !isOff(x.id)).every((x) => A.canCome(at(110), x.id))).toBe(true);
    for (const id of Object.keys(DARK_FROM)) { expect(A.canCome(at(DARK_FROM[id] - 2), id), id).toBe(false); expect(A.canCome(at(DARK_FROM[id] - 1), id), id).toBe(true); }
    expect(A.canCome(s, 'fleecloud')).toBe(false);
  });
  it('makes Legendaries very rare and Mythics extremely rare, with a promise you can count on', () => {
    const s = at(60), st = calc(s), r = seeded(8), n: Record<string, number> = {};
    let gap = 0, worst = 0;
    for (let i = 0; i < 40000; i++) { s.keys = 1; const p = A.openRift(s, st, r)!; n[p.rarity] = (n[p.rarity] ?? 0) + 1; gap = p.rarity === 'legendary' || p.rarity === 'mythic' ? 0 : gap + 1; worst = Math.max(worst, gap); }
    expect(n.legendary / 40000).toBeLessThan(0.025);
    expect(n.mythic / 40000).toBeLessThan(0.002);
    expect(n.mythic).toBeGreaterThan(5);
    expect(worst).toBeLessThan(PITY);
  });
});

describe('Jory’s dice', () => {
  it('cost nothing but the game you earned, and never take anything away', () => {
    const r = seeded(9);
    for (let n = 0; n < 300; n++) {
      const s = at(18 + (n % 60));
      s.dice.left = 1;
      const had = [s.essence, s.timber, s.stone, s.keys, s.insight, Object.keys(s.owned).length];
      let guard = 0;
      while (guard++ < 60) { const t = throwDice(s, r); if (!t || t.bust) break; if (r() < 0.2 && takePot(s, r)) break; }
      if (s.dice.on) takePot(s, r);
      [s.essence, s.timber, s.stone, s.keys, s.insight, Object.keys(s.owned).length].forEach((x, i) => expect(x).toBeGreaterThanOrEqual(had[i]));
      expect(s.dice.left).toBe(0);
    }
  });
  it('are earned by winning, up to a limit', () => {
    const s = at(18), f = A.startStage(s, calc(s), 1);
    s.dice.left = 0;
    for (let i = 0; i < DICE_EVERY; i++) A.tally(s, f, true);
    A.tally(s, f, false);
    expect(s.dice.left).toBe(1);
    for (let i = 0; i < DICE_EVERY * 30; i++) A.tally(s, f, true);
    expect(s.dice.left).toBe(DICE_MAX);
  });
  it('count pips, and skulls put out lanterns', () => {
    expect([luckOf([1, 1, 1]), luckOf([5, 5, 5]), luckOf([SKULL, SKULL, SKULL]), luckOf([1, 1, 2]), luckOf([5, 5, SKULL])]).toEqual([true, true, false, false, false]);
    const s = at(18);
    // What you see is what you get: the pips are the points.
    expect(throwDice(s, faces(1, 5, SKULL))).toMatchObject({ pts: 8, bust: false });
    expect(s.dice.out).toBe(1);
    expect(throwDice(s, faces(2, 2, 5))).toMatchObject({ pts: 12, luck: false });
    expect(s.dice).toMatchObject({ pts: 20, out: 1 });
    throwDice(s, faces(SKULL, 1, 2));
    expect(throwDice(s, faces(SKULL, 1, 1))).toMatchObject({ bust: true });
    expect(s.dice).toMatchObject({ on: false, pts: 0, out: 0 });
    expect(takePot(s)).toBe(null);
  });
  it('tell the truth about the risk', () => {
    const r = seeded(3);
    for (let out = 0; out < LANTERNS; out++) {
      let bust = 0;
      for (let i = 0; i < 20000; i++) { const s = at(10); s.dice = { left: 0, n: 0, on: true, pts: 1, out, last: [], v: 2 }; if (throwDice(s, r)!.bust) bust++; }
      expect(Math.abs(bust / 20000 - risk(out))).toBeLessThan(0.012);
    }
  });
  it('get better with every rung, and bring someone new at the top', () => {
    const s = at(20);
    for (let i = 1; i < RUNGS.length; i++) expect(RUNGS[i]).toBeGreaterThan(RUNGS[i - 1]);
    expect([rungOf(0), rungOf(RUNGS[0]), rungOf(TOP)]).toEqual([0, 1, RUNGS.length]);
    expect(prizeAt(s, 4).keys).toBe(1);
    throwDice(s, faces(5));
    expect(s.dice.pts).toBe(TOP);
    expect(throwDice(s, faces(1))).toBe(null);
    const p = takePot(s, seeded(1))!;
    expect(p.guest!.isNew).toBe(true);
    for (const x of SPECIES) s.owned[x.id] ??= own();
    s.dice.left = 1;
    throwDice(s, faces(5));
    expect(takePot(s, seeded(1))!.guest!.isNew).toBe(false);
  });
  it('survive a damaged or tampered save', () => {
    const s = at(20);
    for (const dice of [null, 5, { left: 1e9, n: -4, on: true, pts: 900, out: 77, last: [99, 'x', null, 4, 4] }, { on: 'yes', pts: 30 }]) {
      const q = sanitize({ ...JSON.parse(JSON.stringify(s)), dice, wish: 'wrenecho', sets: ['reach', 'x', 3] }, NOW)!;
      expect(q.dice.left).toBeLessThanOrEqual(DICE_MAX);
      expect(q.dice.pts).toBeLessThanOrEqual(TOP);
      expect(q.dice.out).toBeLessThan(LANTERNS);
      expect(q.dice.last.every((x) => x >= 0 && x < FACES)).toBe(true);
      expect(q.wish).toBe(null);
      expect(q.sets).toEqual([]);
    }
    s.dice = { left: 2, n: 3, on: true, pts: 42, out: 2, last: [1, 2, 5], v: 2 };
    expect(decode(encode(s), NOW)!.dice).toEqual(s.dice);
    // A game from before the dice had pips goes on where it was: at the same prize.
    for (const [was, rung] of [[0, 0], [5, 1], [900, RUNGS.length]] as const) { const q = sanitize({ ...JSON.parse(JSON.stringify(s)), dice: { left: 1, n: 1, on: true, pts: was, out: 1, last: [1, 2, 3] } }, NOW)!.dice; expect(rungOf(q.pts)).toBe(rung); expect(q.v).toBe(2); expect(q.last).toEqual([]); }
  });
});
