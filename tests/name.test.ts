import { describe, expect, it } from 'vitest';
import { HOLE, LETTER, RING, spell, within } from '../src/ui/kit/letters';

/** How large the name can stand, from the smallest phone to a tablet held upright. */
const SIZES = Array.from({ length: 17 }, (_, i) => Math.round((1 + i * 0.05) * 100) / 100), NAMES = [['WARDB*UND'], ['WARD', 'B*UND']];

describe('the name on the title', () => {
  for (const words of NAMES) it(`has every letter of ${words.join(' ')} in its place, however large it is`, () => {
    for (const k of SIZES) {
      const { W, H, high, ring, lines } = spell(words, k);
      for (const { m, top, spots } of lines) {
        expect(Number.isInteger(top), `${k}: the first row is a whole one`).toBe(true);
        // Dot by dot: a letter where it belongs, and nothing anywhere else.
        let wrong = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const s = spots.find((q) => x >= q.x && x < q.x + q.w), d = Math.hypot(x + 0.5 - ring[0], y + 0.5 - ring[1]);
          const want = !s ? false : s.ch === '*' ? d <= RING * k && d > HOLE * k : y >= top && y < top + high && within(LETTER[s.ch], (x - s.x + 0.5) / k, (y - top + 0.5) / k);
          if (want !== !!m[y * W + x]) wrong++;
        }
        expect(wrong, `${k}: dots that are not where they belong`).toBe(0);
        expect(spots.map((q) => q.ch).join('')).toBe(words[lines.findIndex((q) => q.m === m)]);
        // Side by side, in the middle, and inside the picture with room for the line around them.
        spots.forEach((q, i) => { if (i) expect(q.x).toBeGreaterThan(spots[i - 1].x + spots[i - 1].w); });
        const last = spots[spots.length - 1];
        expect(Math.abs(spots[0].x - (W - last.x - last.w))).toBeLessThanOrEqual(1);
        expect(spots[0].x).toBeGreaterThanOrEqual(5);
        expect(top).toBeGreaterThanOrEqual(5);
        expect(top + high + 5).toBeLessThanOrEqual(H);
      }
      expect(ring.every(Number.isInteger)).toBe(true);
    }
  });
});
