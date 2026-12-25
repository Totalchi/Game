import { describe, expect, it } from 'vitest';
import { hearthOf } from '../src/core/calc';
import { SKILLS, career } from './sim';

/** Simulated players, so a change to a number cannot quietly make the game trivial or endless. */
describe('pacing', () => {
  it('beats the first boss on the first day, or stands before her with new hands, but not the story in the first week', () => {
    const day = career(1, 2, 20, SKILLS.new, 3), sure = career(1, 2, 20, SKILLS.pro, 3);
    expect(day.best).toBeGreaterThanOrEqual(8);
    expect(sure.best).toBeGreaterThanOrEqual(10);
    expect(Math.max(day.best, sure.best)).toBeLessThan(40);
    const week = career(7, 3, 20, SKILLS.mid, 3);
    expect(week.best).toBeGreaterThan(day.best);
    expect(week.best).toBeLessThan(60);
    expect(hearthOf(week)).toBeGreaterThanOrEqual(5);
  }, 30000);
  it('finishes the story within about a month and rewards skill', () => {
    const a = career(28, 3, 20, SKILLS.new, 3), b = career(28, 3, 20, SKILLS.pro, 3);
    expect(a.best).toBeGreaterThanOrEqual(55);
    expect(b.best).toBeGreaterThanOrEqual(a.best);
  }, 40000);
});
