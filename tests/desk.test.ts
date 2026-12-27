import { describe, expect, it } from 'vitest';
import { clicks } from '../src/core/click';
import { COURSE } from '../src/core/course';
import { atDesk, DESK, desk } from '../src/core/desk';
import { LESSONS, LOOK, TOURS, WHERE } from '../src/core/lessons';

const lines = (): string[] => [...LESSONS, LOOK].flatMap((x) => [x.text, x.learned, ...x.steps.map((s) => s.say)]).concat([...Object.values(TOURS), [WHERE]].flatMap((t) => t.map((s) => s.text)), COURSE.flatMap((x) => [x.learned, ...x.steps.map((s) => s.text)])).filter(Boolean);
const phone = lines(), longest = Math.max(...phone.map((x) => x.length));

describe('the lessons on a pc', () => {
  it('turns a tap into a click, and leaves other words alone', () => {
    expect(clicks('Tap here. Tapping, or a tap? He taps the tape on a tapestry.')).toBe('Click here. Clicking, or a click? He clicks the tape on a tapestry.');
  });
  it('only has lines of its own for lines that exist', () => {
    expect(Object.keys(DESK).filter((x) => !phone.includes(x))).toEqual([]);
  });
  it('never asks a mouse to tap, and never asks a thumb to click', () => {
    for (const t of phone) {
      const mouse = desk(t), touch = desk(t, false);
      expect(mouse, mouse).not.toMatch(/\b(tap|taps|tapping|finger|thumb)\b/i);
      expect(touch, touch).not.toMatch(/\b(click|clicks|space bar)\b/i);
      // The card was made for the longest line a phone shows, so nothing may be longer than that.
      expect(mouse.length, mouse).toBeLessThanOrEqual(longest);
      expect(desk(mouse)).toBe(mouse);
    }
  });
  it('changes all of them at once', () => {
    atDesk(true);
    expect(lines()).toEqual(phone.map((x) => desk(x)));
  });
});
