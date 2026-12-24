import type { Pix } from './pixel';

/** Every creature faces right, stands on y = 0 and is about 34 units tall. Forms 0-2 are its evolutions; b bobs, w sways. */
export type Draw = (p: Pix, f: number, b: number, w: number) => void;
export interface Look {
  pal: string[];
  draw: Draw;
}
// Palette slots: 0 body, 1 second, 2 accent/glow, 3 bright (eyes, sparks), 4 dark
export const A = 0, B = 1, C = 2, E = 3, D = 4;
export const flame = (p: Pix, x: number, y: number, s: number, w: number): void => {
  p.poly([[x - 3 * s, y], [x - 3.4 * s, y - 4 * s], [x - 1 * s + w, y - 6 * s], [x + w * 1.6, y - 11 * s], [x + 2 * s + w, y - 6 * s], [x + 3.4 * s, y - 3 * s], [x + 2.6 * s, y]], C, { soft: true });
  p.poly([[x - 1.6 * s, y], [x - 1.4 * s, y - 3 * s], [x + w, y - 6.5 * s], [x + 1.6 * s, y - 2.6 * s], [x + 1.4 * s, y]], E, { soft: true, t: 4 });
};
