import { describe, expect, it } from 'vitest';
import { BUILD, BUILDINGS, CHARM, CHARMS, FEARS, LAND, NODE, PITY, RARITIES, SP, SPECIES, TREE, WARDS, type BuildId, type Ward } from '../src/core/data';
import { TIER_KEYS, TRACK, TRACKS, claimBounty, claimTier, fillBounties, trophyLv } from '../src/core/book';
import { STORY } from '../src/core/saga';
import { BREW_FIGHTS, MEMORY, TALKS, comfort, endTalk, newTalks, peopleHere, talkOf } from '../src/core/tale';
import * as A from '../src/core/actions';
import * as R from '../src/core/roadside';
import { BLESS_FIGHTS, MEETINGS, type WayId } from '../src/core/ways';
import { calc, hearthOf, heroMods, landCount, levelCap, makeRate, nearBonus, workerBonus } from '../src/core/calc';
import { rehearse, seeded } from '../src/core/fight';
import { GOALS, GUIDED, claimGoal, goalAt, guided } from '../src/core/goals';
import { NIGHT2, REGIONS, bossOf } from '../src/core/data';
import { LESSON, pageOpen } from '../src/core/tale';
import { PRIZES, TWISTS, WATCH_WAVES, endWatch, lent, startWatch, sync, watchWaves, weekOf } from '../src/core/weekly';
import { stageWaves } from '../src/core/fight';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';

const NOW = 1.7e12;
const put = (s: State, i: number, b: BuildId, lv = 1): void => { s.base[i] = { b, lv, left: 0, worker: null, bank: 0 }; };
const rich = (): State => { const s = fresh(NOW); s.timber = s.stone = 1e9; return s; };

describe('saves', () => {
  it('survive a round trip', () => {
    const s = rich();
    s.best = 12; s.stars = Array(12).fill(7); s.keys = 9; A.gainCharm(s, CHARMS[0].id); A.wear(s, 'ashling', CHARMS[0].id);
    expect(decode(encode(s), NOW)).toEqual(s);
  });
  it('never crash on damaged or hostile input', () => {
    const bad: unknown[] = [null, 1, 'x', [], {}, { v: 4 }, { v: 6 }, { v: 6, owned: { __proto__: { lv: 9 }, constructor: {}, ashling: { lv: 1e99, star: -4, charms: ['toString', {}] } }, team: ['toString', 'ashling', 'ashling'], base: [{ b: 'constructor' }, { b: 'hearth', lv: 99 }, { b: 'hearth', lv: 5 }], tree: { hasOwnProperty: 5, f1: 1e9 }, run: { floor: 'x' }, trips: [{ id: 'ashling' }, null] }, { v: 6, essence: NaN, keys: -5, lvl: 0, stars: 'no', best: 3, seen: [1, {}], opts: 7, stats: null, base: 'x' }, { v: 6, run: { floor: 3, hp: { ashling: 0, drippet: 0 }, boons: ['nope'], offer: [{}] } }, { v: 5, creatures: 5, owned: null }];
    for (const b of bad) {
      const s = sanitize(b, NOW);
      if (!s) continue;
      expect(s.team.length).toBeGreaterThan(0);
      expect(hearthOf(s)).toBeGreaterThanOrEqual(1);
      expect(s.keys).toBeGreaterThanOrEqual(0);
      for (const id of Object.keys(s.owned)) { expect(SP[id]).toBeDefined(); expect(s.owned[id].lv).toBeLessThanOrEqual(100); }
      const st = calc(s);
      A.comeBack(s, st, NOW + 1e7);
      rehearse(A.startStage(s, st, s.best + 1, seeded(1)), seeded(1));
      goalAt(s.goal).have(s);
    }
    for (const c of ['', '%%%', 'bm9wZQ==', '<script>']) expect(decode(c, NOW)).toBeNull();
  });
  it('bring creatures, stars and keys along from the idle version', () => {
    const s = sanitize({ v: 5, owned: { ashling: { lv: 90, star: 3, copies: 4, shiny: true } }, keys: 7, insight: 60, opts: { music: false } }, NOW)!;
    expect(s.v).toBe(6);
    expect(s.owned.ashling).toMatchObject({ lv: 1, star: 3, copies: 4, shiny: true });
    expect(s.owned.drippet).toBeDefined();
    expect(s.keys).toBe(12);
    expect(s.set.music).toBe(0);
  });
});

describe('the sanctuary', () => {
  it('starts with a Hearth and grows with it', () => {
    const s = rich();
    let last = 0;
    for (let lv = 1; lv <= 10; lv++) { s.base[LAND[0]]!.lv = lv; expect(landCount(s)).toBeGreaterThanOrEqual(last); last = landCount(s); expect(levelCap(s)).toBe(lv * 10); }
    expect(last).toBe(20);
    expect(new Set(LAND).size).toBe(20);
  });
  it('never has room for everything, until the end, and never takes a building away', () => {
    const s = rich(), possible = (lv: number): number => BUILDINGS.reduce((n, x) => n + x.at.filter((h) => h <= lv).length, 0);
    for (let lv = 2; lv <= 10; lv++) { s.base[LAND[0]]!.lv = lv; expect(landCount(s)).toBeLessThan(possible(lv)); if (lv < 10) expect(landCount(s)).toBeLessThan(20); }
    s.base[LAND[0]]!.lv = 3;
    expect(landCount(s)).toBe(8);
    // From a time when land opened faster.
    s.base[LAND[9]] = { b: 'loom', lv: 3, left: 0, worker: null, bank: 0 };
    const back = decode(encode(s), NOW)!;
    expect(back.base[LAND[9]]?.b).toBe('loom');
    expect(landCount(back)).toBe(10);
    expect(A.canUpgrade(back, calc(back), LAND[9])).not.toBe('land');
  });
  it('builds, takes time, and gives a builder back', () => {
    const s = rich(), st = calc(s), i = LAND[1];
    expect(A.build(s, st, i, 'well')).toBe(true);
    expect(A.build(s, st, LAND[2], 'grove')).toBe(false);
    expect(s.base[i]!.lv).toBe(0);
    expect(A.passTime(s, st, 0.5)).toEqual([]);
    expect(A.passTime(s, st, 1e4)).toEqual(['well']);
    expect(s.base[i]!.lv).toBe(1);
    expect(A.canUpgrade(s, st, i)).toBe('hearth');
  });
  it('refuses what is not allowed and never spends for it', () => {
    const s = fresh(NOW), st = calc(s);
    s.timber = 0;
    expect(A.build(s, st, LAND[1], 'well')).toBe(false);
    expect(A.build(s, st, LAND[19], 'well')).toBe(false);
    expect(A.build(s, st, LAND[0], 'well')).toBe(false);
    expect(s.stone).toBe(40);
  });
  it('makes placement and workers matter', () => {
    const s = rich();
    s.base[LAND[0]]!.lv = 6;
    let pairs = 0;
    for (const b of BUILDINGS) for (const n of Object.keys(b.near) as BuildId[]) { expect(BUILD[n]).toBeDefined(); pairs++; }
    expect(pairs).toBeGreaterThan(15);
    const b = BUILDINGS.find((x) => x.makes && Object.values(x.near).some((v) => v! > 0))!, friend = (Object.keys(b.near) as BuildId[]).find((k) => b.near[k]! > 0 && k !== 'hearth')!;
    put(s, 16, b.id);
    const alone = makeRate(s, 16, s.base[16]!, {});
    put(s, 17, friend);
    expect(nearBonus(s, 16, b.id)).toBeGreaterThan(0);
    const near = makeRate(s, 16, s.base[16]!, {});
    expect(near).toBeGreaterThan(alone);
    const same = SPECIES.find((x) => x.el === b.worker && !s.team.includes(x.id))!.id;
    s.owned[same] = own(5);
    expect(A.assign(s, 16, same)).toBe(true);
    expect(workerBonus(s, b.id, same, 0)).toBeGreaterThan(0);
    expect(makeRate(s, 16, s.base[16]!, {})).toBeGreaterThan(near);
    expect(A.assign(s, 16, s.team[0])).toBe(false);
    expect(A.move(s, 16, LAND[0])).toBe(true);
    expect(s.base[LAND[0]]!.b).toBe(b.id);
  });
  it('makes fighters stronger', () => {
    const s = rich(), before = A.startStage(s, calc(s), 1).heroes[0];
    s.base[LAND[0]]!.lv = 5;
    put(s, LAND[1], 'yard', 5); put(s, LAND[2], 'sEmber', 5); put(s, LAND[3], 'garden', 5);
    const f = A.startStage(s, calc(s), 1);
    expect(f.heroes[0].atk * (1 + (f.heroes[0].mods.ember ?? 0))).toBeGreaterThan(before.atk * 1.1);
    expect(f.flasks).toBeGreaterThan(0);
  });
  it('banks goods up to a limit and never loses them when the stores are full', () => {
    const s = fresh(NOW);
    put(s, LAND[1], 'grove', 1);
    const st = calc(s);
    A.passTime(s, st, 1e7);
    const bank = s.base[LAND[1]]!.bank;
    expect(bank).toBeGreaterThan(1);
    s.timber = st.cap;
    expect(A.collect(s, st, LAND[1])).toBeNull();
    expect(s.base[LAND[1]]!.bank).toBe(bank);
    s.timber = 0;
    expect(A.collect(s, st, LAND[1])!.v).toBeGreaterThan(1);
  });
  it('is hurried along by winning fights', () => {
    const s = rich(), st = calc(s);
    s.base[LAND[0]]!.left = 1000;
    expect(A.hurry(s)).toBe(A.hurrySecs(s));
    expect(s.base[LAND[0]]!.left).toBeLessThan(1000);
    expect(st.builders).toBe(1);
  });
});

describe('rewards', () => {
  it('pays a first win once and keeps the best stars', () => {
    const s = fresh(NOW), win = (): ReturnType<typeof A.winStage> => { const f = A.startStage(s, calc(s), 2, seeded(1)); f.round = 3; return A.winStage(s, calc(s), f, 2, () => 0.9); };
    s.best = 1; s.stars = [7];
    const a = win(), b = win();
    expect(a.first && a.loot.keys).toBe(1);
    expect(b.first).toBe(false);
    expect(b.loot.keys).toBe(0);
    expect(b.loot.essence).toBeLessThan(a.loot.essence);
    expect(A.totalStars(s)).toBe(6);
  });
  it('keeps honest odds and the promised guarantee', () => {
    for (const luck of [0, 1, 50]) { const o = A.odds(luck); expect(RARITIES.reduce((x, r) => x + o[r], 0)).toBeCloseTo(1, 9); expect(o.common).toBeGreaterThan(0); }
    const s = fresh(NOW), r = seeded(5);
    s.keys = 3000;
    let since = 0, worst = 0, high = 0;
    for (let i = 0; i < 3000; i++) { const p = A.openRift(s, calc(s), r)!; since++; if (p.rarity === 'legendary' || p.rarity === 'mythic') { worst = Math.max(worst, since); since = 0; high++; } }
    expect(worst).toBeLessThanOrEqual(PITY);
    expect(high).toBeGreaterThan(3000 / PITY);
    expect(A.openRift(s, calc(s), r)).toBeNull();
  });
  it('lets a siege come back sooner after a defeat, and pays after a win', () => {
    const s = fresh(NOW);
    s.best = 20; s.stars = Array(20).fill(1); s.siege = A.SIEGE_EVERY;
    expect(A.siegeReady(s)).toBe(true);
    A.loseSiege(s, A.startSiege(s, calc(s), seeded(1)));
    expect(A.siegeReady(s)).toBe(false);
    const { loot } = A.winSiege(s, calc(s), A.startSiege(s, calc(s), seeded(1)));
    expect(loot.keys).toBe(2);
    expect(s.siege).toBe(0);
  });
  it('runs a whole Descent and pays new depths only once', () => {
    const go = (s: State): number => {
      const st = calc(s), r = seeded(8);
      expect(A.enterDeep(s, st)).toBe(true);
      expect(A.enterDeep(s, st)).toBe(false);
      for (let i = 0; i < 10; i++) { const f = A.startDeep(s, st, r); A.winDeep(s, f, r); expect(new Set(s.run!.offer).size).toBe(3); expect(A.takeBoon(s, 'nope')).toBe(false); expect(A.takeBoon(s, s.run!.offer[1])).toBe(true); }
      expect(A.setTeam(s, 'drippet', 0, 3)).toBe(false);
      return A.leaveDeep(s, st, r).loot.keys;
    };
    const s = fresh(NOW);
    put(s, LAND[1], 'loom', 1);
    expect(go(s)).toBe(2);
    expect(go(s)).toBe(0);
    expect(s.deep).toBe(10);
    expect(s.run).toBeNull();
  });
  it('settles time away once, and ignores a clock that runs backwards', () => {
    const s = fresh(NOW);
    s.best = 5;
    const st = calc(s), a = A.comeBack(s, st, NOW + 10 * 3600e3);
    expect(a.secs).toBe(10 * 3600);
    expect(a.keys).toBeGreaterThan(0);
    expect(s.patrol).toBeLessThanOrEqual(st.hours * 3600);
    const keys = s.keys;
    A.comeBack(s, st, NOW);
    expect(s.keys).toBe(keys);
  });
});

describe('strays and choices', () => {
  it('show up near cleared stages, can be bound once and are kept in the save', () => {
    const s = fresh(NOW), r = seeded(9);
    s.best = 9; s.stars = Array(9).fill(7);
    for (let i = 0; i < 40; i++) { const f = A.startStage(s, calc(s), 2, r); A.winStage(s, calc(s), f, 2, r); if (i === 0) { expect(s.strays).toHaveLength(1); expect(s.owned[s.strays[0].sp]).toBeUndefined(); s.stats.bound = 1; } }
    expect(s.strays).toHaveLength(3);
    expect(new Set(s.strays.map((x) => x.st)).size).toBe(3);
    expect(decode(encode(s), NOW)!.strays).toEqual(s.strays);
    const x = s.strays[0], f = A.startStage(s, calc(s), x.st, r);
    expect(f.waves[f.waves.length - 1][0].stray).toBeDefined();
    expect(A.tame(s, x.st, x.sp, x.shiny).id).toBe(x.sp);
    expect(s.owned[x.sp]).toBeDefined();
    expect(A.strayAt(s, x.st)).toBeUndefined();
  });
  it('let you take only one keystone of a pair, and change your mind', () => {
    const s = fresh(NOW);
    s.insight = 500;
    for (let k = 0; k < 12; k++) for (const id of ['f1', 'f2', 'f3', 'f5', 'f6']) A.buyNode(s, id);
    expect(A.buyNode(s, 'fA')).toBe(true);
    expect(A.buyNode(s, 'fB')).toBe(false);
    s.tree.fB = 1;
    expect(Object.keys(sanitize(JSON.parse(JSON.stringify(s)), NOW)!.tree).filter((k) => k === 'fA' || k === 'fB')).toHaveLength(1);
    expect(A.choosePath(s, 'ashling', 1)).toBe(false);
    s.owned.ashling.lv = 15; s.essence = 0;
    expect(A.needsPath(s, 'ashling')).toBe(true);
    expect(A.choosePath(s, 'ashling', 1)).toBe(true);
    expect(A.choosePath(s, 'ashling', 2)).toBe(false);
    s.essence = 1e6;
    expect(A.choosePath(s, 'ashling', 2)).toBe(true);
    expect(A.swapMove(s, 'ashling', 0)).toBe(true);
    expect(A.swapMove(s, 'ashling', 1)).toBe(false);
  });
});

describe('the people by the fire', () => {
  const late = (best: number, ending = 0): ReturnType<typeof fresh> => { const s = fresh(NOW); s.best = best; s.ending = ending; s.stats.losses = 9; s.stats.bound = 1; s.stats.sieges = 5; return s; };
  it('tell each thing once, always have a reason to visit, and never talk before they arrive', () => {
    expect(new Set(TALKS.map((x) => x.id)).size).toBe(TALKS.length);
    expect(peopleHere(fresh(NOW))).toHaveLength(0);
    for (const best of [1, 6, 14, 20, 29, 30, 60, 80]) for (const e of best >= 60 ? [1, 2] : [0]) {
      const s = late(best, e);
      for (const p of peopleHere(s)) { let x, n = 0; while ((x = talkOf(s, p.id)) && n++ < 30) { expect(x.lines.length).toBeGreaterThan(0); expect(endTalk(s, x)).toBe(true); expect(endTalk(s, x)).toBe(false); } expect(n).toBeLessThan(30); }
      expect(newTalks(s)).toBe(0);
      expect(comfort(s)!.text.length).toBeGreaterThan(5);
      expect(decode(encode(s), NOW)!.seen).toEqual(s.seen);
    }
    expect(peopleHere(late(30)).some((p) => p.id === 'wren')).toBe(false);
  });
  it('have three memories for every creature, earned by winning together', () => {
    for (const sp of SPECIES) expect(MEMORY[sp.id]).toHaveLength(3);
    const s = fresh(NOW);
    s.friend = 'ashling';
    expect(A.remember(s, 'ashling')).toBe(-1);
    s.owned.ashling.bond = 9;
    const f = A.startStage(s, calc(s), 1), before = calc(s);
    f.phase = 'won';
    A.winStage(s, before, f, 1);
    expect(s.owned.ashling.bond).toBe(10);
    const had = s.insight;
    expect(A.remember(s, 'ashling')).toBe(0);
    expect(A.remember(s, 'ashling')).toBe(-1);
    expect(s.insight).toBe(had + 1);
    expect(heroMods(s, 'ashling', ['ashling'], {}).atk!).toBeGreaterThan(0);
  });
  it('recast, brew and end the night without cheating', () => {
    const s = late(60), c = CHARMS.find((x) => x.rarity === 'common')!;
    s.charms[c.id] = { lv: 1, n: 3 };
    const got = A.recast(s, c.id, () => 0)!;
    expect(CHARM[got].rarity).toBe('rare');
    expect(s.charms[c.id].n).toBe(0);
    expect(A.recast(s, c.id)).toBeNull();
    s.timber = 0;
    expect(A.brew(s, 'root')).toBe(false);
    s.timber = 1e9;
    expect(A.brew(s, 'nope')).toBe(false);
    const hp = calc(s).mods.hp ?? 0;
    expect(A.brew(s, 'root')).toBe(true);
    expect(calc(s).mods.hp!).toBeGreaterThan(hp);
    for (let i = 0; i < BREW_FIGHTS; i++) A.tally(s, A.startStage(s, calc(s), 1), false);
    expect(s.brew).toBeNull();
    s.ending = 1;
    expect(calc(s).mods.hp ?? 0).toBeCloseTo(hp + 0.08);
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), ending: 7, best: 60 }, NOW)!.ending).toBeLessThanOrEqual(2);
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), ending: 1, best: 12, stars: Array(12).fill(1) }, NOW)!.ending).toBe(0);
  });
});

describe('splits in the road', () => {
  const split = (a: WayId, b: WayId, best = 25, seed = 7): State => { const s = rich(); s.best = best; s.essence = 1e9; s.fork = { a, b, seed, pick: -1 }; return s; };
  it('come after certain stages, wait forever, and survive a save', () => {
    const s = fresh(NOW), r = seeded(3);
    let n = 0;
    for (let q = 1; q <= 30; q++) { const f = A.startStage(s, calc(s), q, r); A.winStage(s, calc(s), f, q, r); if (s.fork) { n++; if (q === 6) expect([s.fork.a, s.fork.b]).toEqual(['wraith', 'trader']); expect(s.fork.a).not.toBe(s.fork.b); expect(decode(encode(s), NOW)!.fork).toEqual(s.fork); R.walkOn(s); } }
    expect(n).toBe(10);
    for (let q = 0; q < 12; q++) { expect(s.fork).toBeNull(); A.winStage(s, calc(s), A.startStage(s, calc(s), 3, r), 3, r); }
    expect(s.fork).not.toBeNull();
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), fork: { a: 'x', b: 'camp' }, bless: { id: 'root', left: 5 } }, NOW)).toMatchObject({ fork: null, bless: null });
  });
  it('reward each way once, and only the way you took', () => {
    let s = split('wraith', 'ruin');
    expect(R.help(s)).toBeNull();
    expect(R.takeWay(s, 0)).toBe('wraith');
    expect(R.takeWay(s, 1)).toBeNull();
    expect(R.openDoor(s, 'ember')).toBeNull();
    const id = R.help(s)!;
    expect(s.strays.map((x) => x.sp)).toEqual([id]);
    expect(R.help(s)).toBeNull();
    expect(R.takeLight(s)).toBe(0);
    for (const w of WARDS) { s = split('ruin', 'camp', 25, 40 + WARDS.indexOf(w)); R.takeWay(s, 0); const a = R.openDoor(s, FEARS[R.riddle(s)] as Ward, () => 0.5)!; expect(a.right).toBe(true); expect(s.charms[a.charm!]).toBeDefined(); }
    s = split('shrine', 'camp'); R.takeWay(s, 0);
    expect(R.pray(s, 'nope')).toBe(false);
    expect(R.pray(s, R.shrineOffer(s)[0].id)).toBe(true);
    for (let i = 0; i < BLESS_FIGHTS; i++) { expect(s.bless).not.toBeNull(); A.tally(s, A.startStage(s, calc(s), 1), true); }
    expect(s.bless).toBeNull();
    s = split('short', 'camp'); R.takeWay(s, 0);
    const f = R.startShort(s, calc(s), seeded(1));
    expect(R.winShort(s, f)).toBeNull();
    f.phase = 'won';
    const keys = s.keys;
    expect(R.winShort(s, f)).not.toBeNull();
    expect(R.winShort(s, f)).toBeNull();
    expect(s.keys).toBe(keys + 1);
    const met = new Set<string>();
    s = split('camp', 'short');
    for (let i = 0; i < MEETINGS.length; i++) { s.fork = { a: 'camp', b: 'short', seed: i * 13, pick: 0 }; met.add(R.meeting(s).id); expect(R.answer(s, (i % 2) as 0 | 1)).not.toBeNull(); }
    expect(met.size).toBe(MEETINGS.length);
  });
  it('sell fair: everything once per stock, never without paying', () => {
    const s = split('trader', 'camp');
    R.takeWay(s, 0);
    for (let i = 0; i < 4; i++) { const w = R.stock(s)[i], had = s[w.pay]; expect(R.buy(s, calc(s), i), w.id).toBe(true); expect(s[w.pay]).toBeLessThanOrEqual(had - (w.id === 'cart' ? 0 : w.cost)); expect(R.buy(s, calc(s), i)).toBe(false); }
    expect(R.buy(s, calc(s), 9)).toBe(false);
    s.stats.wins += 12;
    s.essence = s.timber = s.stone = 0;
    for (let i = 0; i < 4; i++) expect(R.buy(s, calc(s), i)).toBe(false);
  });
});

describe('the long and the short goals', () => {
  it('pay every page once, and make you a little stronger', () => {
    for (const x of TRACKS) { expect(x.tiers).toHaveLength(TIER_KEYS.length); for (let i = 1; i < x.tiers.length; i++) expect(x.tiers[i]).toBeGreaterThan(x.tiers[i - 1]); expect(x.tiers[0]).toBeGreaterThan(0); }
    expect(TRACK.kinds.tiers[6]).toBeLessThanOrEqual(SPECIES.length);
    expect(TRACK.mem.tiers[6]).toBeLessThanOrEqual(SPECIES.length * 3);
    for (const k of ['grown', 'gold']) expect(TRACK[k].tiers[6]).toBeLessThanOrEqual(SPECIES.length);
    const s = fresh(NOW);
    expect(claimTier(s, 'perf')).toBe(0);
    expect(claimTier(s, 'nope')).toBe(0);
    s.stats.perfects = 600;
    const keys = s.keys, p = calc(s).mods.perfect ?? 0;
    expect(claimTier(s, 'perf') + claimTier(s, 'perf')).toBe(2);
    expect(claimTier(s, 'perf')).toBe(0);
    expect(s.keys).toBe(keys + 2);
    expect(calc(s).mods.perfect!).toBeCloseTo(p + 0.06);
    expect(decode(encode(s), NOW)!.book).toEqual({ perf: 2 });
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), book: { perf: 99, x: 3 } }, NOW)!.book).toEqual({ perf: TIER_KEYS.length });
  });
  it('always offer three different tasks that can be done', () => {
    const s = fresh(NOW), r = seeded(6), kinds = new Set<string>(), pays = new Set<string>();
    fillBounties(s, r);
    expect(s.bounties).toHaveLength(0);
    s.best = 37; s.stars = Array(37).fill(1);
    fillBounties(s, r);
    for (let i = 0; i < 60; i++) {
      expect(new Set(s.bounties.map((b) => b.k)).size).toBe(3);
      expect(claimBounty(s, i % 3, r)).toBeNull();
      const b = s.bounties[i % 3];
      kinds.add(b.k); pays.add(b.pay);
      expect(sanitize(JSON.parse(JSON.stringify(s)), NOW)!.bounties).toEqual(s.bounties);
      s.stats[b.k] += b.need;
      expect(claimBounty(s, i % 3, r)).not.toBeNull();
    }
    expect(kinds.has('trips')).toBe(false);
    expect(kinds.size).toBe(7);
    expect(pays.size).toBe(4);
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), bounties: [{ k: '__proto__', need: 1 }, { k: 'wins', need: -5, from: 'x', pay: 'key' }] }, NOW)!.bounties).toEqual([{ k: 'wins', need: 4, from: 0, pay: 'key' }]);
  });
  it('put a trophy up for every boss, and gild it in the second night', () => {
    const s = fresh(NOW);
    expect(trophyLv(s, 0)).toBe(0);
    s.best = 10; expect(trophyLv(s, 0)).toBe(1); expect(trophyLv(s, 1)).toBe(0);
    s.best = 70; expect(trophyLv(s, 0)).toBe(2); expect(trophyLv(s, 5)).toBe(1);
  });
});

describe('growth', () => {
  it('has a skill tree without dead ends', () => {
    expect(TREE.length).toBeGreaterThanOrEqual(36);
    for (const n of TREE) { if (n.req) expect(NODE[n.req]).toBeDefined(); expect(Object.keys(n.mods).length).toBeGreaterThan(0); }
    const s = fresh(NOW);
    s.insight = 1e5;
    for (let k = 0; k < 400; k++) for (const n of TREE) if (n.max < 100) A.buyNode(s, n.id);
    for (const n of TREE) if (n.max < 100) expect(s.tree[n.id] ?? s.tree[n.ex!], n.id).toBe(n.max);
    A.respec(s);
    expect(A.freeInsight(s)).toBe(1e5);
  });
  it('stops levels at the Hearth and spends exactly what it says', () => {
    const s = fresh(NOW);
    s.essence = 1e9;
    const p = A.levelPlan(s, 'ashling', 'max');
    expect(A.levelUp(s, 'ashling', 'max')).toBe(9);
    expect(s.essence).toBeCloseTo(1e9 - p.cost, 3);
    expect(A.levelUp(s, 'ashling', 1)).toBe(0);
  });
  it('lets a charm be worn by one creature at a time', () => {
    const s = fresh(NOW), c = CHARMS[0].id;
    A.gainCharm(s, c);
    A.wear(s, 'ashling', c);
    A.wear(s, 'drippet', c);
    expect(s.owned.ashling.charms).toEqual([]);
    expect(s.owned.drippet.charms).toEqual([c]);
    expect(A.upCharm(s, c)).toBe(false);
  });
  it('offers goals that can be claimed only when done, for ever', () => {
    const s = fresh(NOW);
    expect(claimGoal(s)).toBeNull();
    s.best = 1;
    expect(claimGoal(s)).not.toBeNull();
    for (let i = 0; i < GOALS.length + 30; i++) expect(goalAt(i).need).toBeGreaterThan(0);
  });
  it('tells a story for every region and boss', () => {
    for (let i = 0; i < 6; i++) { expect(STORY[`r${i}`]?.length).toBeGreaterThan(0); expect(STORY[`b${i}`]?.length).toBeGreaterThan(0); }
  });
});

describe('the second night', () => {
  it('has its own bosses and its own story, and leaves the first night alone', () => {
    for (let i = 0; i < 6; i++) {
      expect(bossOf(i * 10 + 10)).toBe(REGIONS[i].boss);
      expect(bossOf(i * 10 + 70)).toBe(NIGHT2[i]);
      expect(bossOf(i * 10 + 130)).toBe(REGIONS[i].boss);
      expect(stageWaves(i * 10 + 70).slice(-1)[0][0].boss!.name).toBe(NIGHT2[i].name);
      expect(STORY[`r${i + 6}`]?.length).toBeGreaterThan(0); expect(STORY[`b${i + 6}`]?.length).toBeGreaterThan(0);
    }
    expect(stageWaves(33).flat().some((f) => f.night || f.next)).toBe(false);
    expect(stageWaves(68).flat().every((f) => f.night)).toBe(true);
    expect(stageWaves(68)).toEqual(stageWaves(68));
  });
  it('sends a Knellkeeper home with you, once', () => {
    const s = rich(); s.best = 119; s.stars = Array(119).fill(1);
    const f = A.startStage(s, calc(s), 120, seeded(1)); f.phase = 'won';
    expect(A.winStage(s, calc(s), f, 120, seeded(1)).guest?.id).toBe('knellkeeper');
    expect(s.owned.knellkeeper).toBeTruthy();
    const again = A.startStage(s, calc(s), 120, seeded(1)); again.phase = 'won';
    expect(A.winStage(s, calc(s), again, 120, seeded(1)).guest).toBeNull();
  });
  it('hides one last lesson that pays once', () => {
    const s = rich(); s.best = 60; s.stars = Array(60).fill(1);
    expect(pageOpen(s)).toBe(false);
    for (const x of SPECIES.slice(0, 4)) s.owned[x.id] = { ...own(20), mem: 3 };
    s.seen.push('cj1', 'cj2', 'cj3', 'cj4', 'cj5');
    expect(pageOpen(s)).toBe(true);
    const f = A.startEcho(s, calc(s), seeded(2)), keys = s.keys, before = calc(s).mods.perfect ?? 0;
    expect(f.foes[0].name).toBe('Wren'); f.phase = 'won';
    expect(A.winEcho(s, f)).toBe(true); expect(A.winEcho(s, f)).toBe(false);
    expect(s.keys).toBe(keys + 5); expect(calc(s).mods.perfect ?? 0).toBeGreaterThan(before);
    expect(decode(encode(s), NOW)!.echo).toBe(true); expect(LESSON.after.length).toBeGreaterThan(0);
    expect(SPECIES.some((x) => x.id === 'wrenecho')).toBe(false);
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), owned: { ...s.owned, wrenecho: own(5) }, team: ['wrenecho'] }, NOW)!.owned.wrenecho).toBeUndefined();
  });
});

describe('the Long Watch', () => {
  it('is the same for everyone in a week and always playable', () => {
    for (let w = 2900; w < 2960; w++) {
      const six = lent(w), roles = six.map((id) => SP[id].role);
      expect(new Set(six).size).toBe(6); expect(roles).toContain('Mender'); expect(roles).toContain('Guardian');
      expect(lent(w)).toEqual(six); expect(watchWaves(w)).toEqual(watchWaves(w)); expect(watchWaves(w).length).toBe(WATCH_WAVES);
    }
    expect(TWISTS.length).toBe(8);
    expect(weekOf(Date.UTC(2026, 0, 5))).toBe(weekOf(Date.UTC(2026, 0, 11, 23)));
    expect(weekOf(Date.UTC(2026, 0, 12))).toBe(weekOf(Date.UTC(2026, 0, 11)) + 1);
  });
  it('pays each prize once a week and keeps the best', () => {
    const s = rich(); sync(s, NOW);
    const w = s.week.n, go = (waves: number): string[] => { const f = startWatch(w, lent(w).slice(0, 3), seeded(3)); f.wave = waves; f.phase = 'lost'; return endWatch(s, f, seeded(4)).prizes; };
    const keys = s.keys;
    expect(go(2)).toEqual([]); expect(go(9).length).toBe(2); expect(go(9)).toEqual([]); expect(go(20).length).toBe(1);
    expect(s.keys).toBe(keys + 4); expect(s.week.top).toBe(20); expect(PRIZES[PRIZES.length - 1].at).toBeLessThan(WATCH_WAVES);
    expect(decode(encode(s), NOW)).toEqual(s);
    sync(s, NOW + 7 * 864e5); expect(s.week).toEqual({ n: w + 1, best: 0, got: 0, top: 20 });
    expect(Object.keys(s.owned)).toEqual(Object.keys(rich().owned));
  });
});

describe('the first goals', () => {
  it('say what to do and why, and stop leading once they are done', () => {
    GOALS.slice(0, GUIDED).forEach((g) => { expect(g.do).toBeTruthy(); expect(g.why).toBeTruthy(); if (g.do === 'build' || g.do === 'raise' || g.do === 'worker') expect(BUILD[g.b!]).toBeTruthy(); });
    const s = fresh(NOW);
    expect(guided(s)).toBe(true);
    s.goal = GUIDED; expect(guided(s)).toBe(false);
    s.goal = 0; s.best = 10; expect(guided(s)).toBe(false);
  });
});
