import { describe, expect, it } from 'vitest';
import { SP } from '../src/core/data';
import { dots } from '../src/ui/creatures';

describe('a creature is drawn whole', () => {
  // It is painted on a sheet as large as its picture. What falls off is simply gone, and nobody notices until it stands somewhere large.
  it('in every form, every pose and at every size', () => {
    const room = 16, lost = new Set<string>();
    for (const id of Object.keys(SP)) for (const form of [0, 1, 2]) for (const size of [0.5, 1, 1.3, 2.4]) for (let i = 0; i < 4; i++) {
      // A dot more on every side is for the outline.
      const p = dots(id, form, size, i, [], room), edge = room + 1;
      p.m.forEach((m, k) => {
        if (m < 0) return;
        const x = k % p.w, y = Math.floor(k / p.w);
        if (x < edge || y < edge || x >= p.w - edge || y >= p.h - edge) lost.add(`${id}, form ${form}, size ${size}`);
      });
    }
    expect([...lost]).toEqual([]);
  });
});
