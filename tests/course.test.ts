import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { BUILD, CHARM, EVOLVE, EVOLVE_MULT, LEARN, PITY, REGIONS, SHINY_ODDS, SP, SPECIES, STAR_BONUS, STAR_COST, TRIPS } from '../src/core/data';
import { COURSE, COURSE_PRIZE, CHAPTER_OF, chapters, newCourse, nextChapter, studied, study } from '../src/core/course';
import { HEARTS } from '../src/core/folk';
import { TOURS } from '../src/core/lessons';
import { PAGE, pageWorth } from '../src/core/nightfolk';
import { BOND, BOND_BONUS } from '../src/core/tale';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';

const NOW = 1_750_000_000_000;
const player = (best: number): State => { const s = fresh(NOW); s.best = best; s.stars = Array(best).fill(7); s.owned.ashling = own(20); s.owned.drippet = own(20); s.team = ['ashling', 'drippet']; s.essence = 777; s.keys = 3; return s; };
const text = (id: string): string => CHAPTER_OF[id].steps.map((x) => x.text).join(' ');

describe('the full tutorial', () => {
  it('covers every screen, in chapters of a minute or two', () => {
    expect(COURSE.length).toBe(12);
    expect(new Set(COURSE.map((x) => x.id)).size).toBe(12);
    const on = new Set(COURSE.flatMap((x) => x.steps.map((p) => p.on)));
    for (const k of ['road', 'creatures', 'home', 'skills', 'deep']) expect(on.has(k as 'road'), k).toBe(true);
    for (const x of COURSE) {
      expect(x.steps.length, x.id).toBeGreaterThan(5);
      expect(x.steps.length, x.id).toBeLessThan(12);
      for (const p of x.steps) { expect(p.text.length, p.title).toBeLessThan(150); expect(p.title.length, p.title).toBeLessThan(28); expect(p.at, p.title).toBeTruthy(); }
    }
    // Most of it is doing, not reading.
    expect(COURSE.flatMap((x) => x.steps).filter((x) => x.do).length).toBeGreaterThan(35);
  });
  it('is played with borrowed things: your own game is only read', () => {
    for (const best of [0, 1, 24, 121]) for (const x of COURSE) {
      const mine = player(best), before = encode(mine), lent = x.build(mine, NOW);
      for (const p of x.steps) p.set?.(lent);
      lent.team.length = 0; lent.opts.relax = !lent.opts.relax; lent.stats.pulls = 9999; lent.seen.push('x'); lent.essence = 1e9; Object.values(lent.owned).forEach((o) => { o.lv = 99; o.charms.push('fang'); });
      expect(encode(mine), `${x.id} at ${best}`).toBe(before);
    }
  });
  it('hands out games that could really exist', () => {
    for (const x of COURSE) {
      const s = x.build(player(3), NOW), again = sanitize(JSON.parse(JSON.stringify(s)), NOW)!;
      for (const k of (Object.keys(s) as (keyof State)[])) expect(again[k], `${x.id} ${k}`).toEqual(s[k]);
      for (const id of Object.keys(s.owned)) expect(SP[id], id).toBeTruthy();
      for (const id of Object.keys(s.charms)) expect(CHARM[id], id).toBeTruthy();
      for (const p of s.base) if (p?.b) expect(BUILD[p.b], p.b).toBeTruthy();
    }
  });
  it('pays once, for everything, and can be done again', () => {
    const s = player(5), keys = s.keys, insight = s.insight;
    expect(study(s, 'nonsense')).toBe(false);
    COURSE.forEach((x, i) => { expect(nextChapter(s)?.id).toBe(x.id); expect(study(s, x.id)).toBe(i === COURSE.length - 1); expect(study(s, x.id)).toBe(false); expect(chapters(s)).toBe(i + 1); });
    expect([s.keys - keys, s.insight - insight]).toEqual([COURSE_PRIZE.keys, COURSE_PRIZE.insight]);
    expect(nextChapter(s)).toBeNull();
    const kept = decode(encode(s), NOW)!;
    expect(COURSE.every((x) => studied(kept, x.id))).toBe(true);
  });
  it('points itself out after the first win, until somebody has looked', () => {
    expect(newCourse(player(0))).toBe(false);
    const s = player(1);
    expect(newCourse(s)).toBe(true);
    s.seen.push('full');
    expect(newCourse(s)).toBe(false);
  });
  it('says what is true', () => {
    const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    expect([...STAR_COST]).toEqual([1, 2, 4, 7, 12, 20]); expect(text('stars')).toContain('one, two, four, seven, twelve, and then twenty');
    expect(STAR_BONUS).toBe(0.12); expect(text('stars')).toContain('Twelve percent'); expect(TOURS.beast.find((x) => x.title === 'Stars')!.text).toContain('twelve percent');
    expect(PITY).toBe(80); expect(text('rift')).toContain('every eighty rifts');
    expect(SHINY_ODDS).toBeGreaterThan(0);
    expect(SPECIES.length).toBe(100); expect(text('rift')).toContain('There are a hundred kinds');
    expect(REGIONS.length).toBe(6); for (const r of REGIONS) { expect(PAGE[r.id].length).toBe(10); expect(pageWorth(r.id).keys).toBe(5); }
    expect(text('rift')).toContain('Find all ten from one place'); expect(text('rift')).toContain(`${NUM[5]} keys`);
    expect([...EVOLVE]).toEqual([15, 40]); expect(EVOLVE_MULT).toBe(1.2); expect(text('team')).toContain('At level fifteen'); expect(text('team')).toContain('a fifth stronger');
    expect(LEARN.length).toBe(4); expect(text('team')).toContain('eight moves in the end');
    expect([...BOND]).toEqual([10, 40, 120]); expect(BOND_BONUS).toBe(0.04); expect(text('bond')).toContain('four percent');
    expect(HEARTS).toBe(4); expect(text('folk')).toContain('Four is the most');
    expect(TRIPS.map((x) => x.hours)).toEqual([0.5, 2, 8]); expect(A.SIEGE_EVERY).toBe(6 * 3600); expect(text('work')).toContain('every six hours');
  });
});
