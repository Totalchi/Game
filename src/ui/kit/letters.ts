import { hex, mix, type Pt, type RGB } from '../pixel';

/** Letters cut out of metal, for the name of a game. Every shape is 24 high; the names in between are drawn dot by dot from these. */
export type Shape = { w: number; out: Pt[]; holes?: Pt[][] };
export const LETTER: Record<string, Shape> = {
  W: { w: 27, out: [[0, 0], [7, 0], [9, 14], [11, 6], [16, 6], [18, 14], [20, 0], [27, 0], [22, 24], [16, 24], [13.5, 15], [11, 24], [5, 24]] },
  A: { w: 20, out: [[7, 0], [13, 0], [20, 24], [13.6, 24], [12.4, 19], [7.6, 19], [6.4, 24], [0, 24]], holes: [[[10, 6], [11.8, 14], [8.2, 14]]] },
  R: { w: 19, out: [[0, 0], [13, 0], [18, 4], [18, 11], [14, 14.5], [19, 24], [12, 24], [8, 16], [6.5, 16], [6.5, 24], [0, 24]], holes: [[[6.5, 5], [11, 5], [11, 11], [6.5, 11]]] },
  D: { w: 19, out: [[0, 0], [12, 0], [19, 6], [19, 18], [12, 24], [0, 24]], holes: [[[6.5, 5.5], [10, 5.5], [12.5, 8], [12.5, 16], [10, 18.5], [6.5, 18.5]]] },
  B: { w: 18, out: [[0, 0], [12, 0], [17, 4], [17, 9], [14.5, 11.5], [18, 14.5], [18, 20], [13, 24], [0, 24]], holes: [[[6.5, 5], [11, 5], [11, 9.6], [6.5, 9.6]], [[6.5, 14], [11.6, 14], [11.6, 19.2], [6.5, 19.2]]] },
  U: { w: 20, out: [[0, 0], [6.5, 0], [6.5, 16], [8.5, 18.6], [11.5, 18.6], [13.5, 16], [13.5, 0], [20, 0], [20, 18], [14, 24], [6, 24], [0, 18]] },
  N: { w: 20, out: [[0, 0], [6.5, 0], [13.6, 13], [13.6, 0], [20, 0], [20, 24], [13.6, 24], [6.4, 11], [6.4, 24], [0, 24]] },
  E: { w: 16, out: [[0, 0], [16, 0], [16, 5.4], [6.5, 5.4], [6.5, 9.4], [14, 9.4], [14, 14.4], [6.5, 14.4], [6.5, 18.6], [16, 18.6], [16, 24], [0, 24]] },
  T: { w: 18, out: [[0, 0], [18, 0], [18, 5.6], [12.3, 5.6], [12.3, 24], [5.7, 24], [5.7, 5.6], [0, 5.6]] },
  S: { w: 18, out: [[4, 0], [17, 0], [17, 5.4], [7.6, 5.4], [6.5, 6.5], [6.5, 8.2], [7.6, 9.3], [13.6, 9.3], [18, 13.6], [18, 20], [14, 24], [0.6, 24], [0.6, 18.6], [10.3, 18.6], [11.5, 17.4], [11.5, 15.8], [10.3, 14.7], [4.4, 14.7], [0, 10.4], [0, 4]] },
  I: { w: 7, out: [[0, 0], [6.6, 0], [6.6, 24], [0, 24]] },
  Y: { w: 21, out: [[0, 0], [7.4, 0], [10.5, 7.6], [13.6, 0], [21, 0], [13.8, 14.4], [13.8, 24], [7.2, 24], [7.2, 14.4]] },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const inside = (P: Pt[], x: number, y: number): boolean => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
export const within = (s: Shape, x: number, y: number): boolean => inside(s.out, x, y) && !s.holes?.some((q) => inside(q, x, y));
/** From light to dark, then the edges: on top, on the left, below, on the right, and the line around it. */
export interface Metal { tones: string[]; top: string; left: string; low: string; right: string; rim: string }
export const BRASS: Metal = { tones: ['#fff4c4', '#ffe07a', '#ffc53e', '#f2a026', '#c96f1d', '#96481c'], top: '#fffbe6', left: '#fff6cd', low: '#7c3517', right: '#8a3f16', rim: '#7a2f22' };
/** Gives a flat shape its metal, its edge and the shade below it. `top` is its first row, `high` how many rows it has. */
export function cast(m: Uint8Array, W: number, H: number, top: number, high: number, metal: Metal = BRASS): HTMLCanvasElement {
  const at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && !!m[y * W + x], c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, im = g.createImageData(W, H), put = (x: number, y: number, q: RGB): void => { const i = (y * W + x) * 4; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; };
  const tones = metal.tones.map(hex), ink = hex('#2a1026'), deep = hex('#160a22'), [up, left, low, right, rim] = [metal.top, metal.left, metal.low, metal.right, metal.rim].map(hex);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y)) {
      const v = ((y - top + 1.5) / high) * (tones.length - 1), q = Math.floor(v) + (v % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0);
      let col = tones[Math.max(0, Math.min(tones.length - 1, q))];
      if (!at(x, y - 1)) col = up; else if (!at(x - 1, y)) col = mix(col, left, 0.55); else if (!at(x, y + 1)) col = low; else if (!at(x + 1, y)) col = mix(col, right, 0.55);
      put(x, y, col); continue;
    }
    let near = false, close = false;
    for (let b = -2; b <= 2 && !close; b++) for (let a = -2; a <= 2; a++) if (at(x + a, y + b)) { if (Math.abs(a) + Math.abs(b) <= 1) { close = true; break; } if (Math.abs(a) + Math.abs(b) <= 3) near = true; }
    if (close) put(x, y, rim); else if (near) put(x, y, ink); else if (at(x, y - 3) || at(x - 1, y - 4) || at(x + 1, y - 4) || at(x, y - 5)) put(x, y, deep);
  }
  g.putImageData(im, 0, 0);
  return c;
}
/** A name on one or more lines, `k` times as large as the shapes: for every line a sheet with a 1 for each dot of it, and where its letters stand. A * is the ring you strike in. */
export const RING = 14, HOLE = 8.4, PAD = 5;
export interface Spelled { W: number; H: number; high: number; /** The middle of the ring. */ ring: Pt; lines: { m: Uint8Array; top: number; spots: { ch: string; x: number; w: number }[] }[] }
export function spell(words: string[], k: number): Spelled {
  const gap = Math.round(2 * k), O = Math.round(RING * k), high = Math.round(24 * k), room = (c: string): number => (c === '*' ? O * 2 : Math.round(LETTER[c].w * k)), wide = words.map((t) => [...t].reduce((a, c) => a + room(c) + gap, -gap));
  const W = Math.max(...wide) + PAD * 2, step = high + Math.round(8 * k), H = O * 2 + PAD * 2 + 3 + step * (words.length - 1);
  let ring: Pt = [0, 0];
  const lines = words.map((word, n) => {
    // Whole dots only. Half a row down is half a sheet to the right, and then the letters stand anywhere but in their place.
    const m = new Uint8Array(W * H), mid = PAD + O + n * step, top = mid - (high >> 1), spots: { ch: string; x: number; w: number }[] = [];
    let x0 = Math.round((W - wide[n]) / 2);
    for (const ch of word) {
      const w = room(ch);
      if (ch === '*') { ring = [x0 + O, mid]; for (let y = 0; y < H; y++) for (let x = x0; x < x0 + w; x++) { const d = Math.hypot(x + 0.5 - ring[0], y + 0.5 - mid); if (d <= RING * k && d > HOLE * k) m[y * W + x] = 1; } }
      else for (let y = 0; y < high; y++) for (let x = 0; x < w; x++) if (within(LETTER[ch], (x + 0.5) / k, (y + 0.5) / k)) m[(y + top) * W + x + x0] = 1;
      spots.push({ ch, x: x0, w });
      x0 += w + gap;
    }
    return { m, top, spots };
  });
  return { W, H, high, ring, lines };
}
/** One letter by itself, `k` times as large, with EDGE empty dots around it. */
export const EDGE = 5;
export function letter(ch: string, k: number, metal: Metal): HTMLCanvasElement {
  const s = LETTER[ch], W = Math.ceil(s.w * k) + EDGE * 2, high = Math.round(24 * k), H = high + EDGE * 2 + 2, m = new Uint8Array(W * H);
  for (let y = 0; y < high; y++) for (let x = 0; x < W - EDGE * 2; x++) if (within(s, (x + 0.5) / k, (y + 0.5) / k)) m[(y + EDGE) * W + x + EDGE] = 1;
  return cast(m, W, H, EDGE, high + 3, metal);
}
