import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { Battle, GOOD, PERFECT, type Attack, type Ev } from '../src/core/battle';
import { calc } from '../src/core/calc';
import { fresh } from '../src/core/state';
import { play, rng } from './sim';

function setup(lv = 1, edit: (s: ReturnType<typeof fresh>) => void = () => {}) {
  const s = fresh(0);
  s.owned.ashling.lv = lv;
  edit(s);
  const b = new Battle(s, rng(3)), st = calc(s), aw = (v: number) => A.award(s, v), all: Ev[] = [];
  const step = (sec: number) => { for (let t = 0; t < sec; t += 1 / 240) { b.update(1 / 240, st, aw); all.push(...b.events); b.events = []; } };
  /** Run until the next attack is `off` seconds from landing. */
  const until = (off: number): Attack => {
    for (let i = 0; i < 240 * 60; i++) { const a = b.attacks.find((x) => x.mark === 'fly'); if (a && a.land - b.t <= off) return a; b.update(1 / 240, st, aw); all.push(...b.events); b.events = []; }
    throw new Error('no attack came');
  };
  return { s, b, st, aw, all, step, until };
}

describe('flicking', () => {
  it('rewards a tap on the beat with a counter', () => {
    const { b, st, aw, until, s } = setup(1, (x) => { x.stage = x.maxStage = x.best = 6; });
    const a = until(0);
    expect(b.flick(a.el, st, aw)).toBe('perfect');
    expect(b.combo).toBe(2);
    expect(b.events.some((e) => e.k === 'counter')).toBe(true);
    expect(s.stats.perfects).toBe(1);
  });
  it('uses the same timing window for early and late', () => {
    for (const sign of [1, -1]) {
      const p = setup(); const a = p.until(sign * (PERFECT - 0.02));
      expect(p.b.flick(a.el, p.st, p.aw)).toBe('perfect');
      const g = setup(); const c = g.until(sign * (GOOD - 0.03));
      expect(g.b.flick(c.el, g.st, g.aw)).toBe('good');
    }
  });
  it('punishes the wrong ward and mashing', () => {
    const { b, st, aw, until } = setup();
    b.combo = 20;
    const a = until(0);
    b.flick(a.el === 'ember' ? 'tide' : 'ember', st, aw);
    expect(b.combo).toBeLessThan(20);
    const m = setup();
    m.b.combo = 20;
    m.until(1);
    for (let i = 0; i < 8; i++) m.b.flick('ember', m.st, m.aw);
    expect(m.b.combo).toBeLessThan(8);
  });
  it('stands still while the first lesson waits', () => {
    const { b, st, aw } = setup();
    b.frozen = true;
    b.update(5, st, aw);
    expect(b.t).toBe(0);
  });
  it('raises damage with combo and surge', () => {
    const { b, st } = setup();
    const base = b.power(st);
    b.combo = 10;
    expect(b.power(st)).toBeGreaterThan(base);
    b.charge = 100;
    const mid = b.power(st);
    expect(b.surge(st)).toBe(true);
    expect(b.power(st)).toBeCloseTo(mid * st.surgePow, 6);
    expect(b.surge(st)).toBe(false);
  });
});

describe('stages', () => {
  it('guardians take damage and open the next stage', () => {
    const { s, b, all, step } = setup(40);
    b.challenge();
    step(12);
    expect(all.some((e) => e.k === 'clear')).toBe(true);
    expect(s.best).toBeGreaterThan(1);
  });
  it('a guardian that is too strong sends you back to farming, not backwards', () => {
    const { s, b, all, step } = setup(1, (x) => { x.stage = x.maxStage = x.best = 9; });
    b.challenge();
    step(45);
    expect(all.some((e) => e.k === 'bossFail')).toBe(true);
    expect(s.stage).toBe(9);
    expect(s.bossTry).toBe(1);
  });
  it('only uses wards the player has', () => {
    const { b, step } = setup(1);
    for (let i = 0; i < 40; i++) { step(1); for (const a of b.attacks) expect(['ember', 'tide']).toContain(a.el); }
  });
});

describe('pacing', () => {
  it('keeps the first minutes quick and rewards playing over waiting', () => {
    const at: Record<string, number> = {};
    play(240, 0.85, 2, (n, t) => { at[`a${n}`] = t; });
    const idle = play(240, 0, 2);
    expect(at.a4).toBeLessThan(150);
    expect(idle.best).toBeGreaterThanOrEqual(3);
    expect(at[`a${idle.best + 1}`]).toBeDefined();
  });
});
