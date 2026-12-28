import { describe, expect, it } from 'vitest';
import { hearthOf } from '../src/core/calc';
import { SKILLS, career, type Skill } from './sim';

/** Simulated players, so a change to a number cannot quietly make the game trivial or endless. */
describe('pacing', () => {
  it('beats the first boss on the first day, or stands before her with new hands, but not the story in the first week', () => {
    // One evening is luck, so it is the middle one of a few that counts.
    const middle = (w: Skill): number => [3, 4, 5, 6, 7].map((q) => career(1, 2, 20, w, q).best).sort((a, b) => a - b)[2], day = middle(SKILLS.new), sure = middle(SKILLS.pro);
    expect(day).toBeGreaterThanOrEqual(8);
    expect(sure).toBeGreaterThanOrEqual(10);
    expect(Math.max(day, sure)).toBeLessThan(40);
    const week = career(7, 3, 20, SKILLS.mid, 3);
    expect(week.best).toBeGreaterThan(day);
    expect(week.best).toBeLessThan(60);
    expect(hearthOf(week)).toBeGreaterThanOrEqual(5);
  }, 30000);
  it('finishes the story within about a month and rewards skill', () => {
    const a = career(28, 3, 20, SKILLS.new, 3), b = career(28, 3, 20, SKILLS.pro, 3);
    expect(a.best).toBeGreaterThanOrEqual(55);
    expect(b.best).toBeGreaterThanOrEqual(a.best);
  }, 40000);
});
