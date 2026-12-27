import type { El } from '../../core/data';
import { hex, mix, type RGB } from '../pixel';
import { SIGN, TONE } from './skin';

/** The five signs in dots. Each has a shape of its own, so nobody has to tell colours apart. */
const SMALL: Record<El, string[]> = {
  ember: ['...#...', '...##..', '.#.##..', '.#####.', '.##.##.', '.#...#.', '..###..'],
  tide: ['...#...', '..###..', '..###..', '.#####.', '.#####.', '.#####.', '..###..'],
  bloom: ['....###', '..#####', '.######', '.#####.', '.####..', '.#.....', '#......'],
  storm: ['....##.', '...##..', '..##...', '.#####.', '...##..', '..##...', '.##....'],
  hollow: ['..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
};
const LARGE: Record<El, string[]> = {
  ember: ['......#......', '......##.....', '.....###.....', '.....####....', '..#..####....', '..##.#####...', '.###.#####.#.', '.####.#######', '#####.#######', '####...######', '###.....#####', '.##.....####.', '..###..###...', '....####.....'],
  tide: ['......#......', '......#......', '.....###.....', '.....###.....', '....#####....', '....#####....', '...#######...', '..#########..', '..#########..', '.##.########.', '.##.########.', '..##.######..', '..#########..', '....#####....'],
  bloom: ['.........####', '......#######', '....#####.###', '...#####.####', '..#####.#####', '..####.#####.', '.####.######.', '.###.######..', '.##.######...', '.#.#####.....', '..####.......', '.##..........', '##...........', '#............'],
  storm: ['.......####..', '......####...', '.....####....', '....####.....', '...####......', '..#########..', '.########....', '.....####....', '....####.....', '....###......', '...###.......', '...##........', '..##.........', '..#..........'],
  hollow: ['....#####....', '..#########..', '.###.....###.', '.##.......##.', '##...###...##', '##..#####..##', '##..#####..##', '##..#####..##', '##...###...##', '.##.......##.', '.###.....###.', '..#########..', '....#####....', '.............'],
};
const kept = new Map<string, HTMLCanvasElement>();
function draw(key: string, w: number, h: number, at: (x: number, y: number) => string | RGB | null): HTMLCanvasElement {
  let c = kept.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = at(x, y); if (!q) continue; g.fillStyle = typeof q === 'string' ? q : `rgb(${q.map(Math.round).join(',')})`; g.fillRect(x, y, 1, 1); }
  kept.set(key, c);
  return c;
}
/** A round chip of eleven dots with a sign on it. */
export const chip = (el: El): HTMLCanvasElement => draw(`s${el}`, 11, 11, (x, y) => {
  const d = Math.hypot(x - 5, y - 5), [a, b, c] = SIGN[el], on = SMALL[el][y - 2]?.[x - 2] === '#';
  return d > 5.4 ? null : d > 4.45 ? TONE.ink : on ? '#fffaf0' : y < 3 ? a : y > 7 ? c : b;
});
export const MEDAL = 35;
/** A large one to press, on a rim of oak. Pressed, it lies two dots lower. */
export const medal = (el: El, down: boolean): HTMLCanvasElement => draw(`m${el}${down}`, MEDAL, MEDAL + 4, (x, y) => {
  const [a, b, c, e] = SIGN[el], M = 17, dip = down ? 3 : 0, top = (Y: number): number => Math.hypot(x - M, y - Y), d = top(M + dip), low = top(M + 4);
  if (d <= 17.2) {
    if (d > 16.1) return TONE.ink;
    if (d > 13.6) return d > 15 ? (y < M + dip ? TONE.oak4 : TONE.oak1) : y < M + dip ? TONE.oak2 : TONE.oak3;
    if (d > 12.6) return TONE.ink;
    const X = x - 11, Y = y - dip - 10, on = LARGE[el][Y]?.[X] === '#', under = LARGE[el][Y - 1]?.[X] === '#';
    if (on) return Y < 3 ? '#ffffff' : '#fff6e2';
    if (under) return e;
    return y < M + dip - 6 && d > 10.6 ? a : y > M + dip + 7 ? c : mix(hex(b), hex(c), Math.max(0, (y - M - dip) / 18)) as RGB;
  }
  return low <= 17.2 ? (low > 16.1 ? TONE.ink : TONE.oak0) : null;
});
/** Small marks for what somebody suffers or enjoys. */
const MARKS: Record<string, [string, string[]]> = {
  burn: ['#ef5a38', ['..#..', '.##..', '.###.', '##.##', '.###.']], weak: ['#7f6bd0', ['.###.', '.###.', '#####', '.###.', '..#..']], expose: ['#d3478a', ['.###.', '#...#', '#.#.#', '#...#', '.###.']], regen: ['#4fa84a', ['..#..', '..#..', '#####', '..#..', '..#..']], taunt: ['#e09a1c', ['..#..', '..#..', '..#..', '.....', '..#..']],
};
export const mark = (k: string): HTMLCanvasElement => draw(`k${k}`, 9, 9, (x, y) => { const [c, q] = MARKS[k], e = Math.min(x, y, 8 - x, 8 - y); return (x === 0 || x === 8) && (y === 0 || y === 8) ? null : e === 0 ? TONE.ink : q[y - 2]?.[x - 2] === '#' ? '#ffffff' : c; });
/** One guard: still whole, gone, or worthless because it is broken. */
export const guardGem = (k: 'on' | 'off' | 'dead'): HTMLCanvasElement => draw(`g${k}`, 7, 7, (x, y) => { const d = Math.abs(x - 3) + Math.abs(y - 3); return d > 3 ? null : d === 3 ? TONE.ink : k === 'on' ? (y < 3 ? '#ffffff' : '#b9c9ee') : k === 'off' ? '#4a3550' : '#7d6a88'; });
