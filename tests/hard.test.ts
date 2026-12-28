import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { calc, plain, PLAIN } from '../src/core/calc';
import { INTENT, kindOf, WARDS } from '../src/core/data';
import { bodies, Fight, heroUnits, plainBlow, seeded, spoils, stageLevel, stageWaves, type Unit } from '../src/core/fight';
import { beside, HARD, hardHands, hardUp, MOON, MOONS_PER_KEY, moons, TWISTS, twistLine, twistsOf, type TwistId } from '../src/core/hard';
import { canWear } from '../src/core/regalia';
import { startShort } from '../src/core/roadside';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { FEINT_MS, windows } from '../src/ui/timing';

const NOW = 1.7e12;
const at = (best: number, lv = 20): State => {
  const s = fresh(NOW);
  s.best = best; s.stars = Array(best).fill(1); s.team = ['ashling', 'drippet', 'sporeling'];
  for (const id of s.team) s.owned[id] = own(lv);
  return s;
};
const fight = (twists: TwistId[], stage = 14, lv = 20, seed = 3): Fight => { const s = at(20, lv); return new Fight({ heroes: heroUnits(s, calc(s).mods), waves: stageWaves(stage), flasks: 0, twists, rnd: seeded(seed) }); };
/** Everybody waits, and whatever comes is met with this grade. */
const pass = (f: Fight, g: 'perfect' | 'good' | 'miss' = 'perfect'): void => { f.endTurn(); while (f.phase === 'enemy') { const b = f.next(); if (!b) break; if (b === 'quiet') continue; for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, g); } f.take(); };
const kill = (f: Fight, u: Unit): void => { (f as unknown as { lose(u: Unit, n: number): void }).lose(u, 1e9); };

describe('hard', () => {
  it('gives every stage from the fourth on one or two rules of its own, always the same ones, that fit who is there', () => {
    const used = new Set<TwistId>();
    for (let n = 1; n <= 240; n++) {
      const t = twistsOf(n);
      expect(t).toEqual(twistsOf(n));
      expect(t.length).toBe(n < HARD.from ? 0 : n > 20 ? 2 : 1);
      expect(new Set(t).size).toBe(t.length);
      t.forEach((x) => used.add(x));
      // These two are about more than one Wraith at a time.
      if (t.includes('kin') || t.includes('mend')) expect(Math.max(...stageWaves(n).map((w) => w.length)), `stage ${n}, ${kindOf(n)}`).toBeGreaterThan(1);
    }
    expect(used.size).toBe(TWISTS.length);
    // The first ones are met one after the other.
    expect(new Set([4, 5, 6, 7, 8, 9].flatMap(twistsOf)).size).toBe(6);
  });
  it('is a plain fight for whoever chose Calm, whatever has been sworn before', () => {
    const s = at(9), st = calc(s); s.calm = true;
    const a = A.startStage(s, st, 9, seeded(5));
    s.vow = ['open', 'long'];
    const b = A.startStage(s, st, 9, seeded(5));
    expect(b.vows).toEqual([]); expect(b.hard).toBe(false);
    expect(b.foes.map((u) => [u.max, u.atk, u.guard])).toEqual(a.foes.map((u) => [u.max, u.atk, u.guard]));
    expect(A.mayAuto(s, 9)).toBe(true);
    s.calm = false;
    expect(A.startStage(s, st, 3, seeded(5)).hard).toBe(false);
    expect(A.startStage(s, st, 9, seeded(5)).twists).toEqual(twistsOf(9));
    // Won, but not yet with its rule: that one you do yourself.
    expect(A.mayAuto(s, 3)).toBe(true); expect(A.mayAuto(s, 9)).toBe(false);
    s.stars[8] |= MOON; expect(A.mayAuto(s, 9)).toBe(true);
  });
  it('asks for sharper timing, and leaves time to see through a false ring', () => {
    for (const [stage, region] of [[4, 0], [15, 1], [60, 5]] as const) { const [p, g] = windows(stage, region), [q, h] = windows(stage, region, true); expect(q / p).toBeCloseTo(HARD.ring); expect(h / g).toBeCloseTo(HARD.ring); expect(q).toBeGreaterThan(38); }
    expect(FEINT_MS).toBeGreaterThanOrEqual(300);
    const [p, g] = hardHands(0.8, 0.15, ['feint']); expect(p).toBeLessThan(0.8); expect(p + g).toBeLessThanOrEqual(1);
  });
  it('echo: one more hit, half as heavy, in another element', () => {
    const f = fight(['echo']);
    for (const u of f.up) if (u.intent && u.wards.length) { const n = u.wards.length; expect(n).toBeGreaterThan(1); expect(u.wards[n - 1]).not.toBe(u.wards[n - 2]); expect(WARDS).toContain(u.wards[n - 1]); }
    // What is announced for one hit, and for one hit with its echo.
    const u = f.up.find((x) => x.wards.length === 2)!, h = f.aimOf(u)!, both = [0, 1].map((i) => f.brace(h, u.wards[i]) * (i ? HARD.echo : 1)).reduce((a, x) => a + x, 0);
    for (const x of f.up) if (x !== u) x.intent = null;
    expect(f.forecast(h) / (f.might(u) * INTENT[u.intent!].pow * both)).toBeCloseTo(1, 1);
  });
  it('third: every third round the bell tolls', () => {
    const f = fight(['third'], 14, 80), u = f.up[0], usual = f.might(u);
    expect([f.tolls, twistLine(f, 'third').bad]).toEqual([false, false]);
    pass(f, 'good'); expect(f.tolls).toBe(false);
    pass(f, 'good'); expect(f.round).toBe(3); expect(f.tolls).toBe(true); expect(twistLine(f, 'third').bad).toBe(true);
    expect(f.might(f.unit(u.uid)!) / usual).toBeCloseTo(HARD.toll);
    pass(f, 'good'); expect(f.tolls).toBe(false);
  });
  it('air: whoever acts twice in a row does less, and a round of rest is enough', () => {
    const f = fight(['air']), h = f.heroes[0], t = f.up[0], usual = f.preview(h, 0, t).dmg;
    expect(f.weary(h)).toBe(false);
    f.begin(h, 0, t); f.strike('miss'); f.take(); pass(f);
    expect(f.weary(h)).toBe(true); expect(f.weary(f.heroes[1])).toBe(false);
    const x = f.up[0], tired = f.preview(h, 0, x).dmg; h.used = -1; expect(tired / f.preview(h, 0, x).dmg).toBeCloseTo(HARD.tired);
    expect(usual).toBeGreaterThan(0);
    h.used = 0; pass(f); expect(f.weary(h)).toBe(false);
  });
  it('kin: whoever falls stands up again, once, unless they all fall together', () => {
    const f = fight(['kin'], 14, 80); for (const x of f.up) { x.hp = x.max = 1e7; x.trait = null; }
    const n = f.up.length, u = f.up[0];
    expect(n).toBeGreaterThan(1);
    kill(f, u); expect(f.up.length).toBe(n - 1); expect(f.down.length).toBe(1);
    pass(f, 'good');
    expect(f.up.length).toBe(n); expect(f.down.length).toBe(0);
    const back = f.up.find((x) => x.rose)!; expect(back.hp / back.max).toBeCloseTo(HARD.rise); expect(back.uid).not.toBe(u.uid);
    kill(f, back); pass(f, 'good'); expect(f.up.length).toBe(n - 1);
    const g = fight(['kin'], 14, 80), wave = g.wave; for (const x of [...g.up]) kill(g, x);
    pass(g, 'good'); expect(g.wave).toBe(wave + 1); expect(g.up.some((x) => x.rose)).toBe(false);
  });
  it('mend: whoever is left alone for a round recovers', () => {
    const f = fight(['mend'], 14, 80), [a, b] = f.up;
    a.hp = a.max * 0.5; b.hp = b.max * 0.5; a.struck = true; a.guard = b.guard = 1;
    f.endTurn(); while (f.phase === 'enemy') { const x = f.next(); if (!x) break; if (x !== 'quiet') for (let i = 0; i < x.hits.length && f.blow === x; i++) f.land(i, 'good'); }
    expect(a.hp / a.max).toBeCloseTo(0.5); expect(b.hp / b.max).toBeCloseTo(0.5 + HARD.back);
    expect(b.guard).toBe(b.guardMax); expect(a.struck).toBe(false);
  });
  it('stays hard for whoever comes back stronger, and holds nobody back who has just arrived', () => {
    const young = at(6, 4), old = at(110, 95);
    for (const id of old.team) { old.owned[id].star = 5; old.owned[id].mem = 3; }
    expect(A.heldBack(young, calc(young), 7)).toBe(false); expect(A.heldBack(old, calc(old), 7)).toBe(true);
    const cap = A.limitOf(7);
    const f = A.startStage(old, calc(old), 7, seeded(1)), bare = heroUnits(at(6, cap.lv), {});
    f.heroes.forEach((u, i) => { expect(u.lv).toBe(95); expect(u.atk / bare[i].atk).toBeLessThan(cap.extra * 1.06); expect(u.max / bare[i].max).toBeLessThan(cap.extra * 1.06); });
    // Every lost try counts for something, up to a point, and a win on another stage does not wipe it out by accident.
    for (let i = 0; i < 20; i++) A.learn(old, 7);
    expect(A.triesAt(old, 7)).toBe(HARD.tries); expect(A.triesAt(old, 8)).toBe(0);
    const g = A.startStage(old, calc(old), 7, seeded(1)); expect(g.heroes[0].atk).toBeGreaterThan(f.heroes[0].atk * 1.5);
    // Once the moon is won all of you counts.
    old.stars[6] |= MOON; expect(A.startStage(old, calc(old), 7, seeded(1)).heroes[0].atk).toBeGreaterThan(g.heroes[0].atk);
    for (let n = 5; n < 200; n++) { expect(A.limitOf(n).lv).toBeGreaterThanOrEqual(A.limitOf(n - 1).lv - 1); expect(A.limitOf(n).extra).toBeGreaterThan(A.limitOf(n - 1).extra); }
  });
  /** What one ordinary blow takes, as a share of all it has, from somebody who has already acted. */
  const taken = (g: 'perfect' | 'good' | 'miss', twists: TwistId[] = ['air'], tweak: (h: Unit, f: Fight) => void = () => undefined): { lost: number; h: Unit; f: Fight } => {
    const f = fight(twists), h = f.heroes[2];
    f.foes.forEach((x, i) => { x.intent = i ? null : 'hit'; x.wards = i ? [] : ['ember']; x.trait = null; x.aim = h.uid; });
    for (const x of f.heroes) { x.hp = x.max = 1e6; x.mods = {}; x.shield = 0; x.acted = x === h; x.st.taunt = x === h ? 1 : 0; x.el = 'hollow'; }
    tweak(h, f);
    const had = h.hp + h.shield, by = f.might(f.foes[0]);
    f.endTurn(); const b = f.next(); if (!b || b === 'quiet') throw new Error('no blow');
    f.land(0, g);
    return { lost: (had - h.hp - h.shield) / by, h, f };
  };
  it('lets a scratch past a Perfect, and only where the road has rules', () => {
    expect(taken('perfect', []).lost).toBe(0);
    for (const [g, share] of [['perfect', HARD.graze], ['good', 0.5], ['miss', 1]] as const) { const x = taken(g).lost / share; expect(x, g).toBeGreaterThan(0.93); expect(x, g).toBeLessThan(1.07); }
    expect(taken('good', []).lost).toBeGreaterThan(0.46);
    const s = at(20), st = calc(s); for (const n of [1, 2, 3]) expect(A.startStage(s, st, n, seeded(1)).graze).toBe(0);
    for (const n of [4, 10, 20]) expect(A.startStage(s, st, n, seeded(1)).graze).toBe(HARD.graze);
    s.calm = true; for (const n of [4, 10, 20]) expect(A.startStage(s, st, n, seeded(1)).graze).toBe(0);
  });
  it('so whoever waits, knows the element, wears armour or has a shield loses less of it', () => {
    const plain = taken('perfect').lost, near = (x: number, share: number): void => { expect(x / plain / share).toBeGreaterThan(0.87); expect(x / plain / share).toBeLessThan(1.14); };
    near(taken('perfect', ['air'], (h) => { h.acted = false; }).lost, 0.45);
    near(taken('perfect', ['air'], (h) => { h.el = 'ember'; }).lost, 0.5);
    near(taken('perfect', ['air'], (h) => { h.mods = { armor: 0.4 }; }).lost, 0.6);
    const x = taken('perfect', ['air'], (h) => { h.shield = h.max; }); expect(x.h.hp).toBe(x.h.max); expect(x.h.shield).toBeLessThan(x.h.max);
  });
  it('a scratch never ends anybody, and the game can tell it from a real blow', () => {
    for (const hp of [1, 0.4, 3]) {
      const { h, f } = taken('perfect', ['air'], (u, g) => { u.hp = hp; g.foes[0].atk *= 1000; });
      expect(h.hp).toBeGreaterThan(0); expect(h.hp).toBeLessThanOrEqual(Math.max(1, hp)); expect(f.fallen).toEqual([]);
      expect(f.take().filter((e) => e.k === 'hit').map((e) => e.k === 'hit' && e.grade)).toEqual(['perfect']);
    }
    expect(taken('miss', ['air'], (u, g) => { u.hp = 1; g.foes[0].atk *= 1000; }).h.hp).toBe(0);
  });
  it('sizes every blow to the place: one thing done right keeps whoever is whole on their feet, all the way up the road', () => {
    // A Good, or waiting. In both cases somebody who was hurt before may still fall.
    expect(HARD.bite * HARD.hit * 0.5).toBeLessThan(1); expect(HARD.bite * HARD.hit * 0.45).toBeLessThan(1); expect(HARD.bite).toBeGreaterThan(1.2);
    for (let n = 1; n <= 240; n++) {
      const { hit, body } = A.sizeOf(n), at = A.limitOf(n), up = hardUp(n), hp = PLAIN.hp * plain(at.lv) * at.extra, blow = plainBlow(stageLevel(n) + up) * hit;
      expect(hit, `stage ${n}`).toBeGreaterThan(0); expect(hit).toBeLessThanOrEqual(1);
      expect(blow / hp, `stage ${n}`).toBeLessThanOrEqual(HARD.bite + 1e-9);
      if (n < HARD.from) expect(hit).toBe(1);
      // No stage takes for ever, and a boss takes no longer than before.
      const all = bodies(stageWaves(n).map((w) => w.map((f) => ({ ...f, lv: f.lv + up })))) * body;
      expect(all / (PLAIN.atk * plain(at.lv) * at.extra), `stage ${n}`).toBeLessThanOrEqual(HARD.long + 1e-6);
      expect(body).toBeLessThanOrEqual(kindOf(n) === 'boss' ? 1 : HARD.body); if (n <= HARD.from) expect(body).toBeLessThanOrEqual(1);
    }
  });
  it('and away from the road as well, from the first siege to under the First Bell', () => {
    for (const best of [4, 9, 20, 45, 60, 61, 80, 99, 119, 160, 239]) {
      const s = at(best, 20); s.fork = { at: best, seed: 5, pick: 0, k: 0 } as unknown as State['fork'];
      const st = calc(s), hp = PLAIN.hp * plain(A.limitOf(best + 1).lv) * beside(best + 1, HARD.fit), r = seeded(best);
      const list: [string, Fight, number][] = [['siege', A.startSiege(s, st, r), 1], ['shortcut', startShort(s, st, r), 1], ['Echo', A.startEcho(s, st, r), 1], ['First Bell', A.startFirst(s, st, r), HARD.boss]];
      for (const [name, f, more] of list) {
        const lv = Math.min(...f.waves.flat().map((x) => x.lv));
        expect(plainBlow(lv) * f.hit, `${name} at ${best}`).toBeLessThanOrEqual(HARD.bite * hp * more * (name === 'First Bell' ? 1.5 : 1.0001)); expect(f.hit).toBeLessThanOrEqual(1);
        expect(f.graze, name).toBe(HARD.graze);
      }
      s.calm = true; for (const f of [A.startSiege(s, st, r), startShort(s, st, r), A.startEcho(s, st, r), A.startFirst(s, st, r)]) expect(f.graze).toBe(0);
    }
    const s = at(2), st = calc(s); expect(A.startSiege(s, st, seeded(1)).graze).toBe(0);
  });
  it('the Descent hits a little harder with every floor, not many times as hard, and its bosses are no wall', () => {
    const s = at(40, 30), st = calc(s); s.base.push({ b: 'loom', lv: 1, x: 0, y: 0, left: 0, bank: 0 } as unknown as State['base'][number]);
    s.run = { floor: 1, lv: A.deepStart(40), hp: Object.fromEntries(s.team.map((id) => [id, 1])), boons: [], offer: [], flasks: 1 };
    const hp = PLAIN.hp * plain(A.limitOf(41).lv) * beside(41, HARD.fit); let was = 0;
    for (let n = 1; n <= 60; n++) {
      s.run.floor = n; const f = A.startDeep(s, st, seeded(n)), blow = (plainBlow(A.deepLevel(s)) * f.hit) / hp;
      expect(blow, `floor ${n}`).toBeGreaterThanOrEqual(was * 0.999); expect(blow, `floor ${n}`).toBeLessThanOrEqual(HARD.bite * (1 + A.DEEP.more * (n - 1)) * 1.0001); was = blow;
      expect(f.body).toBe(n % 10 ? 1 : A.DEEP.boss); expect(f.graze).toBe(HARD.graze);
    }
    expect(was).toBeGreaterThan(HARD.bite * 3);
  });
  it('the Descent begins a little higher with every stage, and never runs ahead of the road', () => {
    for (let n = 1; n <= 240; n++) {
      expect(A.deepStart(n + 1), `${n}`).toBeGreaterThanOrEqual(A.deepStart(n));
      expect(A.deepStart(n)).toBeLessThanOrEqual(Math.max(1, stageLevel(n) * 0.78 - 3) + 1e-9);
      // Where the road climbs fastest, the Descent takes at most a level a stage.
      if (n >= 46 && n < 70) expect(A.deepStart(n + 1) - A.deepStart(n)).toBeLessThan(1);
    }
  });
  it('is never longer than it was for whoever chose Calm', () => {
    const s = at(60, 50), st = calc(s); s.calm = true;
    for (const n of [5, 14, 33, 47, 61]) { const f = A.startStage(s, st, n, seeded(2)), bare = new Fight({ heroes: heroUnits(s, st.mods), waves: stageWaves(n), flasks: 0, rnd: seeded(2) }); f.foes.forEach((u, i) => { expect(u.max).toBeLessThanOrEqual(bare.foes[i].max * 1.0001); expect(u.atk).toBeLessThanOrEqual(bare.foes[i].atk * 1.0001); }); }
  });
  it('leaves a moon once, a key for every third, regalia for twelve, and pays more', () => {
    const s = at(20), st = calc(s);
    const win = (stage: number): ReturnType<typeof A.winStage> => { const f = A.startStage(s, st, stage, seeded(2)); f.phase = 'won'; return A.winStage(s, st, f, stage, seeded(2)); };
    let keys = 0;
    for (let n = 4; n < 16; n++) { expect(canWear(s, 'moonlit')).toBe(false); const w = win(n); expect(w.moon).toBe(true); keys += w.loot.keys; }
    expect(moons(s.stars)).toBe(12); expect(keys).toBeGreaterThanOrEqual(12 / MOONS_PER_KEY); expect(canWear(s, 'moonlit')).toBe(true);
    const again = win(5); expect(again.moon).toBe(false);
    s.calm = true; const usual = win(5); s.calm = false;
    const e = (x: typeof again): number => x.loot.essence; expect(e(again) / e(usual)).toBeCloseTo(HARD.pay, 1);
    // A new stage won with its rule at once: the road goes on, and it pays for both.
    const first = win(21); expect(first.first && first.moon).toBe(true); expect(s.best).toBe(21);
    expect(spoils(A.startStage(s, st, 5, seeded(1)))).toBeCloseTo(HARD.pay);
  });
  it('is counted in the diary like every other stage', () => {
    const s = at(12), st = calc(s), was = JSON.stringify(s.log);
    const g = A.startStage(s, st, 13, seeded(2)); g.phase = 'lost'; A.tally(s, g, false);
    expect(JSON.stringify(s.log)).not.toBe(was);
  });
  it('survives saving, and takes nothing for granted from a save', () => {
    const s = at(20); s.calm = true; s.tries = [21, 2]; s.stars[6] = 1 | MOON;
    const back = decode(encode(s), NOW)!; expect(back.calm).toBe(true); expect(back.tries).toEqual([21, 2]); expect(moons(back.stars)).toBe(1);
    for (const bad of ['yes', 1, {}, null]) expect(sanitize({ ...JSON.parse(JSON.stringify(s)), calm: bad }, NOW)!.calm).toBe(false);
    for (const bad of ['x', 7, [1], [1, -4], [21, 1e9], [1.5, 2], null]) { const q = sanitize({ ...JSON.parse(JSON.stringify(s)), tries: bad }, NOW)!.tries; expect(q.length).toBe(2); expect(q[1]).toBeGreaterThanOrEqual(0); expect(q[1]).toBeLessThanOrEqual(HARD.tries); expect(q.every(Number.isInteger)).toBe(true); }
    expect(sanitize({ ...JSON.parse(JSON.stringify(at(2))), calm: true }, NOW)!.calm).toBe(false);
    expect(Math.max(...sanitize({ ...JSON.parse(JSON.stringify(s)), stars: Array(20).fill(4095) }, NOW)!.stars)).toBeLessThanOrEqual(31);
  });
});
