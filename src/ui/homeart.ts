import type { Who } from '../core/data';
import { hex, mix, type RGB } from './pixel';

/** Homes, and what appears between them. Drawn as small as the people in the yard, on a tile of 24 by 30. */
export const HOME_W = 24, HOME_H = 30;
const ROOF: Partial<Record<Who, string>> = { rook: '#b8543a', pim: '#e09a35', jory: '#7a55a8', ilse: '#5b9a55', hale: '#5f7fae', bram: '#4a62a0', quill: '#a03f7e', edda: '#c9a02e', mourne: '#5a4f86', maud: '#cc7a3c', fray: '#3f9488', lull: '#8b93a6', ott: '#7a5a3a' };
const INK = '#24132b', css = (c: RGB): string => `rgb(${c.map(Math.round).join(',')})`;
const kept = new Map<string, HTMLCanvasElement>();

export function homeArt(who: Who, lv: number): HTMLCanvasElement {
  const key = `${who}${lv}`, had = kept.get(key);
  if (had) return had;
  const c = document.createElement('canvas');
  c.width = HOME_W; c.height = HOME_H;
  const g = c.getContext('2d')!, base = hex(ROOF[who] ?? '#b8543a'), B = HOME_H - 2, mid = HOME_W / 2;
  const roof = css(base), lit = css(mix(base, hex('#ffffff'), 0.28)), low = css(mix(base, hex(INK), 0.35));
  const box = (x: number, y: number, w: number, h: number, f: string): void => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /** A pointed roof: `top` and `foot` are rows, `half` is how far it reaches at the foot. */
  const gable = (top: number, foot: number, half: number, start = 1): void => {
    for (let y = top; y <= foot; y++) { const w = Math.round(start + ((half - start) * (y - top)) / (foot - top)); box(mid - w - 1, y, w * 2 + 2, 1, INK); if (y > top) { box(mid - w, y, w * 2, 1, (y - top) % 3 === 2 ? low : roof); box(mid - w, y, Math.max(1, w - 1), 1, (y - top) % 3 === 2 ? roof : lit); } }
    box(mid - half - 1, foot + 1, half * 2 + 2, 1, INK);
  };
  const wall = (x: number, y: number, w: number, f: string, shade: string): void => { box(x - 1, y, w + 2, B - y + 1, INK); box(x, y, w, B - y, f); box(x + w - 3, y, 3, B - y, shade); };
  const door = (x: number, tall: number): void => { box(x - 1, B - tall - 1, 6, tall + 1, INK); box(x, B - tall, 4, tall, '#7a4a2c'); box(x, B - tall, 1, tall, '#a5683c'); box(x + 3, B - Math.ceil(tall / 2), 1, 1, '#ffd34f'); };
  const window_ = (x: number, y: number): void => { box(x - 1, y - 1, 5, 5, INK); box(x, y, 3, 3, '#ffd977'); box(x, y, 1, 1, '#fff6d0'); };
  const chimney = (x: number, y: number, h: number): void => { box(x - 1, y - 1, 5, h + 1, INK); box(x, y, 3, h, '#9a8f98'); box(x, y, 1, h, '#bdb3ba'); };
  if (lv <= 1) {
    for (let y = B - 15; y <= B; y++) { const w = 1 + Math.round((y - B + 15) * 0.6); box(mid - w - 1, y, w * 2 + 2, 1, INK); if (y < B) { box(mid - w, y, w * 2, 1, roof); box(mid - w, y, w, 1, lit); } }
    for (let y = B - 9; y < B; y++) { const w = Math.round((y - B + 10) * 0.3); box(mid - w - 0, y, w * 2 + 1, 1, INK); }
    box(mid - 1, B - 18, 2, 4, '#7a4a2c'); box(mid - 10, B - 1, 2, 1, '#7a4a2c'); box(mid + 9, B - 1, 2, 1, '#7a4a2c');
  } else if (lv === 2) {
    wall(mid - 6, B - 9, 12, '#b97f4c', '#96623a');
    for (let y = B - 7; y < B; y += 3) box(mid - 6, y, 12, 1, '#96623a');
    door(mid - 2, 6); gable(B - 18, B - 9, 9);
  } else if (lv === 3) {
    chimney(mid + 4, B - 20, 7); wall(mid - 8, B - 10, 16, '#f0dfbd', '#cdb68c');
    door(mid - 6, 7); window_(mid + 2, B - 7); gable(B - 20, B - 10, 10, 3);
  } else {
    chimney(mid + 4, B - 26, 8); wall(mid - 8, B - 16, 16, '#f0dfbd', '#cdb68c');
    box(mid - 8, B - 9, 16, 1, '#9a6b42'); box(mid - 8, B - 16, 1, 16, '#9a6b42'); box(mid + 7, B - 16, 1, 16, '#9a6b42');
    door(mid - 2, 7); window_(mid - 6, B - 14); window_(mid + 3, B - 14); gable(B - 26, B - 16, 10, 3);
    if (lv > 4) {
      box(0, B - 4, 7, 1, '#fff5e4'); box(HOME_W - 7, B - 4, 7, 1, '#fff5e4');
      for (const x of [0, 3, 6, HOME_W - 7, HOME_W - 4, HOME_W - 1]) box(x, B - 5, 1, 6, '#fff5e4');
      for (const [x, y, f] of [[1, 2, '#ff7f8e'], [4, 3, '#ffd34f'], [5, 1, '#fff5e4'], [HOME_W - 6, 2, '#ffd34f'], [HOME_W - 3, 3, '#ff7f8e'], [HOME_W - 2, 1, '#c79bff']] as const) { box(x, B - y, 1, 3, '#3f8a44'); box(x, B - y - 1, 2, 2, f); }
      box(mid - 1, B - 29, 1, 4, INK); box(mid, B - 29, 4, 2, '#ffd34f');
    }
  }
  kept.set(key, c);
  return c;
}

/** One thing in the village. `x` is its middle, `y` the ground it stands on. */
export function stepArt(g: CanvasRenderingContext2D, id: string, x: number, y: number, t: number): void {
  const box = (dx: number, dy: number, w: number, h: number, f: string): void => { g.fillStyle = f; g.fillRect(Math.round(x + dx), Math.round(y + dy), w, h); };
  const shade = (w: number): void => { g.fillStyle = 'rgba(20,8,30,.28)'; g.beginPath(); g.ellipse(x, y, w, 1.8, 0, 0, 6.3); g.fill(); };
  if (id === 'line') {
    shade(9); box(-9, -12, 2, 13, INK); box(8, -12, 2, 13, INK); box(-8, -11, 17, 1, '#fff5e4');
    const s = Math.round(Math.sin(t * 2.2));
    box(-6 + s, -10, 4, 6, '#e0533d'); box(-1 + s, -10, 3, 5, '#fff5e4'); box(3 + s, -10, 4, 6, '#6fa8dc');
  } else if (id === 'bench') { shade(7); box(-7, -7, 14, 3, INK); box(-6, -6, 12, 1, '#c98a50'); box(-7, -4, 14, 3, INK); box(-6, -3, 12, 1, '#a5683c'); box(-6, -1, 2, 2, INK); box(4, -1, 2, 2, INK); }
  else if (id === 'pump') { shade(5); box(-3, -11, 6, 12, INK); box(-2, -10, 4, 10, '#5f7fae'); box(-2, -10, 1, 10, '#8fb0dc'); box(3, -8, 3, 2, INK); box(-7, -12, 5, 2, INK); if (Math.sin(t * 1.3) > 0.6) box(5, -5, 1, 4, '#8fe0ff'); box(3, -1, 5, 2, '#7a4a2c'); }
  else if (id === 'stall') {
    shade(8); box(-8, -14, 16, 5, INK); for (let k = 0; k < 7; k++) box(-7 + k * 2, -13, 2, 3, k % 2 ? '#fff5e4' : '#e0533d');
    box(-7, -9, 1, 9, INK); box(6, -9, 1, 9, INK); box(-7, -5, 14, 5, INK); box(-6, -4, 12, 3, '#b97f4c'); box(-5, -6, 2, 2, '#ffd34f'); box(-1, -6, 2, 2, '#e0533d'); box(3, -6, 2, 2, '#6fdc82');
  } else if (id === 'pole') {
    shade(6); box(-1, -26, 2, 27, INK); box(0, -25, 1, 25, '#fff5e4');
    ['#e0533d', '#ffd34f', '#6fdc82', '#8fb0ff'].forEach((c, k) => { const a = t * 0.8 + k * 1.57; for (let q = 0; q < 7; q++) box(Math.sin(a) * q * 1.1, -24 + q * 2.2, 1, 2, c); });
  } else if (id === 'clock') { shade(4); box(-1, -11, 3, 12, INK); box(0, -11, 1, 11, '#8e879c'); box(-4, -19, 9, 9, INK); box(-3, -18, 7, 7, '#fff5e4'); box(0, -17, 1, 4, INK); box(0, -14, Math.sin(t * 0.4) > 0 ? 3 : 2, 1, '#e0533d'); }
  else if (id === 'sign') { shade(5); box(-1, -10, 2, 11, '#7a4a2c'); box(-8, -15, 16, 8, INK); box(-7, -14, 14, 6, '#c98a50'); box(-5, -12, 10, 1, INK); box(-3, -10, 6, 1, '#7a4a2c'); }
}
