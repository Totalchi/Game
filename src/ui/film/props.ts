import type { Pix, Pt } from '../pixel';
import type { Pt3, Stage } from './stage';

/**
 * What stands around in a film: houses you can see into, an oak that hears you out, a ditch, a bed, a fire.
 * Drawn in shapes in the measure of the people (a grown-up is 26 steps), so everything stays sharp from any distance.
 */
export interface Thing { w: number; h: number; pal: string[]; draw: (p: Pix) => void }
export interface At { z?: number; flip?: boolean; far?: number }
const WOOD = '#8a5a3a', DARK = '#2a1a28', GLASS = '#ffd77a', NIGHT = '#3d4468', STONE = '#9a8f98';

// ---------------------------------------------------------------- houses
interface Front { w: number; wall: number; roof: number; gable?: boolean; col: [wall: string, roof: string, shutter: string]; door: number; win: Pt[]; chim?: number }
/** Four fronts are a street, if you do not put them in order. */
export const FRONTS: readonly Front[] = [
  { w: 58, wall: 33, roof: 24, col: ['#e6d0a8', '#b4553c', '#4f8f6a'], door: -15, win: [[11, -18]], chim: 17 },
  { w: 44, wall: 46, roof: 25, gable: true, col: ['#dcbc90', '#7a5a86', '#c9803c'], door: 9, win: [[-10, -18], [-10, -37], [9, -39]] },
  { w: 54, wall: 32, roof: 22, col: ['#cfd6cc', '#4a7480', '#d0623c'], door: 15, win: [[-12, -18]], chim: -17 },
  { w: 48, wall: 35, roof: 29, gable: true, col: ['#e4c2a2', '#94603c', '#5a7fb0'], door: -10, win: [[11, -18], [0, -45]] },
];
const pane = (p: Pix, x: number, y: number, lit: boolean, w = 5.4, h = 6.4): void => {
  p.poly([[x - w - 1.4, y + h + 1.2], [x - w - 1.4, y - h - 1.4], [x + w + 1.4, y - h - 1.4], [x + w + 1.4, y + h + 1.2]], 1, { d: -1 });
  p.poly([[x - w, y + h], [x - w, y - h], [x + w, y - h], [x + w, y + h]], 3, { t: lit ? 4 : 1, soft: true }); if (!lit) p.poly([[x - w, y - 1], [x - w, y - h], [x + 1, y - h]], 3, { t: 3, soft: true });
  p.limb(x, y - h, x, y + h, 1.1, 1.1, 1, { soft: true, t: 1 }); p.limb(x - w, y, x + w, y, 1.1, 1.1, 1, { soft: true, t: 1 }); p.limb(x - w - 2, y + h + 1.4, x + w + 2, y + h + 1.4, 2, 2, 1);
};
/** 0 wall, 1 timber, 2 roof, 3 glass, 4 dark, 5 stone, 6 shutters. */
function front(p: Pix, f: Front, lit: number, open: boolean): void {
  const a = f.w / 2, H = f.wall, R = f.roof;
  if (f.gable) p.poly([[-a, 0], [-a, -H], [0, -H - R], [a, -H], [a, 0]], 0); else p.poly([[-a, 0], [-a, -H - 3], [a, -H - 3], [a, 0]], 0);
  p.poly([[-a - 1, 0], [-a - 1, -4.6], [a + 1, -4.6], [a + 1, 0]], 5, { d: -1 });
  for (let x = -a + 3; x < a; x += 7.6) p.limb(x, -4, x, -1, 0.7, 0.7, 5, { t: 1, soft: true });
  // Timber: what holds a house up is on the outside.
  for (const x of [-a + 1.2, a - 1.2]) p.limb(x, -4, x, -H, 2.4, 2.4, 1, { soft: true, t: 2 });
  p.limb(-a, -H + 0.6, a, -H + 0.6, 2.4, 2.4, 1, { soft: true, t: 2 }); if (H > 40) p.limb(-a, -27, a, -27, 2.2, 2.2, 1, { soft: true, t: 2 });
  const s = f.door < 0 ? 1 : -1; p.limb(s * (a - 2), -6, s * (a - 12), -H + 2, 1.7, 1.7, 1, { soft: true, t: 2 }); if (H > 40) for (const q of [-1, 1]) p.limb(q * (a - 2), -28, q * (a - 8), -H + 2, 1.5, 1.5, 1, { soft: true, t: 2 });
  f.win.forEach(([x, y], i) => { const on = !!(lit & (1 << i)); pane(p, x, y, on); if (y > -30 && f.w > 50) for (const q of [-1, 1]) p.poly([[x + q * 7, y - 7], [x + q * 11.4, y - 7], [x + q * 11.4, y + 6.6], [x + q * 7, y + 6.6]], 6, { d: q > 0 ? 0 : -1 }); });
  const d = f.door; p.poly([[d - 7.6, 0], [d - 7.6, -23], [d - 4, -27.6], [d + 4, -27.6], [d + 7.6, -23], [d + 7.6, 0]], 5); p.poly([[d - 6, 0], [d - 6, -22.4], [d - 3.2, -26], [d + 3.2, -26], [d + 6, -22.4], [d + 6, 0]], open ? 3 : 1, { t: open ? 4 : undefined, d: -1 });
  if (!open) { for (const x of [-2, 2]) p.limb(d + x, -24, d + x, -1, 0.7, 0.7, 1, { soft: true, t: 1 }); p.ell(d + 4, -11.6, 0.9, 0.9, 3, { soft: true, t: 3 }); } else p.poly([[d + 6, 0], [d + 6, -23], [d + 9.6, -21], [d + 9.6, 1.4]], 1, { d: -1 });
  if (f.chim !== undefined) { p.poly([[f.chim - 3.6, -H - 4], [f.chim - 3.6, -H - R - 7], [f.chim + 3.6, -H - R - 7], [f.chim + 3.6, -H - 4]], 5); p.limb(f.chim - 4.6, -H - R - 7, f.chim + 4.6, -H - R - 7, 2.2, 2.2, 5, { d: -1 }); }
  if (f.gable) { p.limb(-a - 5, -H + 4, 0.4, -H - R - 2, 5, 5, 2, { d: -1 }); p.limb(a + 5, -H + 4, -0.4, -H - R - 2, 5, 5, 2); p.limb(0, -H - R - 1, 0, -H - R - 6, 1.6, 1.2, 1); }
  else { const e = a + 5; p.poly([[-e, -H + 1], [-a + 6, -H - R], [a - 6, -H - R], [e, -H + 1]], 2); for (let k = 1; k < 5; k++) { const y = -H + 1 - (k * (R + 1)) / 5, w = e - (k * 11) / 5; p.limb(-w + 1, y, w - 1, y, 0.8, 0.8, 2, { soft: true, t: 1 }); for (let x = -w + 4 + (k % 2) * 3; x < w - 2; x += 6) p.limb(x, y - 0.6, x, y - 3.6, 0.6, 0.6, 2, { soft: true, t: 1 }); } p.limb(-a + 5, -H - R, a - 5, -H - R, 2.4, 2.4, 2, { d: 1 }); }
}
/** One house. `lit` has a bit for every window; the lamps behind them are given back, for the dark. */
export function house(s: Stage, v: number, x: number, o: At & { y?: number; lit?: number; open?: boolean } = {}): Pt3[] {
  const f = FRONTS[v], lit = o.lit ?? 0, y = o.y ?? 9, far = o.far ?? 1, z = o.z ?? 1;
  s.shade(x, y, f.w * 0.62 * z, far, 0.26);
  s.art(`house${v}|${lit}|${o.open ? 1 : 0}`, f.w + 18, f.wall + f.roof + 16, [f.col[0], WOOD, f.col[1], lit || o.open ? GLASS : NIGHT, DARK, STONE, f.col[2]], (p) => front(p, f, lit, !!o.open), x, y, o);
  const m = s.camx * (1 - far) / far, out: Pt3[] = f.win.filter((_, i) => lit & (1 << i)).map(([a, b]) => [x + a * z + m, y - b * z, 17 * z]); if (o.open) out.push([x + f.door * z + m, y + 11 * z, 26 * z]);
  return out;
}
/** Smoke from a chimney, one puff for every beat. */
export function smoke(s: Stage, x: number, y: number, n: number, col = '#e9dfe8'): void { for (let i = 0; i < 4; i++) { const q = ((n + i) % 4) / 4, r = (1.6 + q * 3.4) * s.k; s.g.globalAlpha = 0.5 * (1 - q); s.g.fillStyle = col; s.g.beginPath(); s.g.arc(s.X(x + Math.sin(q * 5 + i) * 2 + q * 5), s.Y(y + q * 24), r, 0, 6.3); s.g.fill(); } s.g.globalAlpha = 1; }

/** The bakery is open at the front. The counter comes later, because somebody stands behind it. */
export const THINGS = {
  bakery: { w: 86, h: 84, pal: ['#ecd2a4', WOOD, '#c0573a', GLASS, '#4a2a2c', STONE, '#c98a4a', '#efe2c2'], draw: (p) => {
    p.poly([[-34, 0], [-34, -47], [34, -47], [34, 0]], 0); p.poly([[-35, 0], [-35, -4.6], [35, -4.6], [35, 0]], 5, { d: -1 }); for (const x of [-33, 33]) p.limb(x, -4, x, -46, 2.4, 2.4, 1, { soft: true, t: 2 });
    p.poly([[-23, -4], [-23, -35], [-18, -39], [18, -39], [23, -35], [23, -4]], 4, { t: 2 }); p.poly([[-23, -4], [-23, -20], [23, -20], [23, -4]], 4, { t: 1, soft: true });
    for (const y of [-31]) { p.limb(-21, y, 21, y, 1.8, 1.8, 1); for (const [x, w] of [[-17, 4], [-8, 3], [13, 3.4], [19, 2.4]]) p.ell(x, y - 2.8, w, 2.4, 6); }
    p.ell(-15, -13, 6, 7, 3, { t: 3, soft: true }); p.ell(-15, -12, 3.4, 4.6, 3, { t: 4, soft: true });
    const e = 39; p.poly([[-e, -45], [-26, -68], [26, -68], [e, -45]], 2); for (let k = 1; k < 5; k++) { const y = -45 - k * 4.6, w = e - k * 2.6; p.limb(-w + 1, y, w - 1, y, 0.8, 0.8, 2, { soft: true, t: 1 }); for (let x = -w + 4 + (k % 2) * 3; x < w - 2; x += 6) p.limb(x, y - 0.6, x, y - 3.4, 0.6, 0.6, 2, { soft: true, t: 1 }); } p.limb(-27, -68, 27, -68, 2.4, 2.4, 2, { d: 1 });
    p.poly([[13, -62], [13, -80], [22, -80], [22, -60]], 5); p.limb(12, -80, 23, -80, 2.4, 2.4, 5, { d: -1 });
    // A sign that you can read from the other end of the street, also when you cannot read.
    p.limb(-34, -36, -44, -36, 1.4, 1.4, 1); p.ell(-40, -31, 4.6, 3.4, 6); for (const q of [-2, 0.6, 3]) p.limb(-41 + q, -32.6, -40 + q, -30, 0.8, 0.8, 7, { soft: true, t: 3 });
  } },
  counter: { w: 62, h: 46, pal: ['#c0573a', WOOD, '#f6ead2', '#c98a4a', '#efe2c2'], draw: (p) => {
    p.poly([[-25, 0], [-25, -10], [25, -10], [25, 0]], 1); for (const x of [-15, -5, 5, 15]) p.limb(x, -9, x, -1, 0.8, 0.8, 1, { soft: true, t: 1 }); p.limb(-26.6, -11, 26.6, -11, 3, 3, 1, { d: 1 });
    for (const [x, w] of [[-20, 3.6], [-13, 3], [19, 3.4]]) { p.ell(x, -14.4, w, 2.4, 3); p.limb(x - 1.6, -15.6, x - 0.8, -14, 0.8, 0.8, 4, { soft: true, t: 3 }); }
    for (let i = 0; i < 8; i++) p.poly([[-26 + i * 6.5, -36], [-24 + i * 6, -43], [-18 + i * 6, -43], [-19.5 + i * 6.5, -36]], i % 2 ? 2 : 0); for (let i = 0; i < 8; i++) p.ell(-22.8 + i * 6.5, -36, 3.2, 2.2, i % 2 ? 2 : 0, { d: -1 });
  } },
  /** It has stood here for three hundred years, and it listens very well. */
  oak: { w: 116, h: 126, pal: ['#7a5236', '#4f8a44', '#8fbf56', '#3a2436', '#c98a4a'], draw: (p) => {
    for (const [x, w] of [[-19, 5], [-9, 6], [9, 6], [20, 5]]) p.limb(x * 0.35, -9, x, -0.6, 9, w * 0.5, 0, { d: -1 });
    p.poly([[-13, 0], [-9, -14], [-8.4, -34], [-15, -54], [-8, -58], [0, -46], [9, -60], [16, -55], [9.4, -34], [10, -14], [14, 0]], 0);
    p.limb(-9, -48, -30, -64, 7, 4, 0); p.limb(10, -50, 32, -62, 7, 4, 0); p.limb(0, -46, 2, -78, 8, 4, 0);
    for (const [x, y, a, b] of [[-32, -70, 20, 15], [32, -69, 21, 15], [-17, -86, 21, 16], [18, -88, 22, 17], [0, -101, 22, 16], [1, -76, 24, 15]]) p.ell(x, y, a, b, 1);
    for (const [x, y, a, b] of [[-36, -76, 11, 7], [28, -77, 12, 7], [-20, -94, 12, 7], [20, -97, 13, 8], [-1, -109, 13, 6], [4, -83, 12, 6]]) p.ell(x, y, a, b, 1, { soft: true, d: 1 });
    for (let i = 0; i < 90; i++) { const a = i * 2.39996, q = Math.sqrt(i / 90), x = Math.cos(a) * q * 46, y = -84 + Math.sin(a) * q * 28; if ((x / 48) ** 2 + ((y + 84) / 30) ** 2 < 0.92) { p.ell(x, y, 2.1, 1.4, i % 3 ? 1 : 2, { soft: true, t: i % 4 === 1 ? 4 : i % 4 === 3 ? 1 : 3 }); } }
    // Two knots and a crack. Whoever wants to can see a face in it.
    p.ell(-3.6, -33, 1.7, 2.2, 3, { t: 1 }); p.ell(4.2, -33.6, 1.7, 2.2, 3, { t: 1 }); p.limb(-6, -37.4, -2.2, -36.6, 1.1, 1.1, 0, { t: 1, soft: true }); p.limb(2.6, -37.4, 6.4, -38.4, 1.1, 1.1, 0, { t: 1, soft: true }); p.limb(-1.8, -26.6, 2.6, -26, 1.2, 1.2, 3, { t: 1, soft: true });
    for (const [x, y, q] of [[-7, -20, 8], [6.4, -18, 9], [0, -14, 7], [-6, -44, 6], [7, -45, 6]]) p.limb(x, y, x + 0.6, y + q, 0.8, 0.7, 0, { t: 1, soft: true });
  } },
  /** The bank in front of somebody who sits in the ditch: clods with grass on them, no two the same. */
  ditch: { w: 96, h: 24, pal: ['#6c4a34', '#6f9c46', '#9cc35c', '#c98fae'], draw: (p) => {
    for (const [x, w] of [[-38, 5], [-30, 7], [-20, 7.6], [-9, 7], [2, 8], [13, 7], [24, 7.6], [34, 6]]) { p.ell(x, -1.6, w, 3.6, 0, { d: -1 }); p.ell(x, -3.6, w * 0.98, 2.6, 1, { soft: true, t: 2 }); }
    for (let i = 0; i < 26; i++) { const x = -41 + i * 3.3, q = 6 + ((i * 5) % 7) * 0.8 + (i % 3 ? 0 : 2.6), a = ((i * 7) % 5) - 2; p.poly([[x - 1.8, -2.6], [x + a, -q], [x + 1.8, -2.6]], i % 3 === 1 ? 2 : 1, { soft: i % 2 === 0 }); }
    for (const [x, y] of [[-26, -8], [9, -9], [29, -7.6]]) { p.ell(x, y, 1.3, 1.2, 3, { t: 4 }); }
  } },
  loaf: { w: 18, h: 12, pal: ['#c98a4a', '#f6ead2'], draw: (p) => { p.ell(0, -2.6, 5, 2.7, 0); for (const q of [-2.6, 0, 2.6]) p.limb(q - 0.6, -4.2, q + 0.4, -2.4, 0.9, 0.9, 1, { soft: true, t: 3 }); } },
  bed: { w: 78, h: 46, pal: [WOOD, '#f6ead2', '#b4553c', '#5a7fb0', '#e8c86a', '#4f8f6a'], draw: (p) => {
    p.poly([[-36, 0], [-36, -30], [-31, -34], [-29, -30], [-29, 0]], 0); p.poly([[30, 0], [30, -17], [34, -19], [36, -17], [36, 0]], 0); p.poly([[-30, -3], [-30, -10], [32, -10], [32, -3]], 0, { d: -1 }); p.poly([[-29, -9], [-29, -14], [31, -14], [31, -9]], 1); p.ell(-20, -15.6, 8.6, 4.4, 1);
  } },
  /** The patches are from everybody's old coats. */
  blanket: { w: 60, h: 34, pal: ['#b4553c', '#5a7fb0', '#e8c86a', '#4f8f6a', '#f6ead2'], draw: (p) => {
    p.poly([[-23, -1], [-23, -13], [-19, -18.6], [-6, -19.6], [8, -17], [15, -20.4], [22, -18], [25, -12], [25, -1]], 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) p.poly([[-22 + i * 7.8, -2 - j * 7.4], [-22 + i * 7.8, -9.4 - j * 7.4], [-14.2 + i * 7.8, -9.4 - j * 7.4], [-14.2 + i * 7.8, -2 - j * 7.4]], 1 + ((i * 2 + j) % 3), { soft: true });
    p.limb(-23, -13, -18.6, -18.8, 3.4, 3.4, 4); p.limb(-18.6, -18.8, -8, -20, 3.4, 3.4, 4);
  } },
  log: { w: 40, h: 14, pal: ['#7d4c30', '#c98f5c'], draw: (p) => { p.limb(-13, -4, 13, -4, 8, 8, 0); p.ell(13.4, -4, 3, 4, 1); p.ell(13.4, -4, 1.4, 2, 0, { soft: true, t: 2 }); } },
  pit: { w: 36, h: 16, pal: ['#8f8794', '#7d4c30', '#3a2030'], draw: (p) => { p.ell(0, -3, 13, 4.4, 2, { t: 0 }); for (const [x, y] of [[-12, -3], [-8, -5.6], [-2, -7], [5, -6.8], [10, -5], [12.6, -2.2]]) p.ell(x, y, 3, 2.3, 0, { d: -1 }); p.limb(-8, -2, 7, -6, 3.6, 3, 1); p.limb(8, -2, -7, -6, 3.6, 3, 1); for (const [x, y] of [[-8, -0.6], [-1, 0.4], [7, -0.4]]) p.ell(x, y, 3.6, 2.5, 0); } },
  tent: { w: 74, h: 58, pal: ['#b4473c', '#e8d3a6', '#5a2b2c', '#7d4c30', '#ffbe3a'], draw: (p) => {
    p.limb(24, 0, 2, -50, 2.4, 2.2, 3); p.poly([[-32, 0], [-1, -46], [30, 0]], 0); p.poly([[30, 0], [-1, -46], [4, -46], [35, -2]], 0, { d: -2 }); for (const [a, b] of [[-24, -12], [13, 20]]) p.poly([[a - 3, 0], [-1, -46], [b + 2, 0]], 1, { d: -1 }); p.poly([[-9, 0], [-1, -34], [8, 0]], 2, { t: 0 }); p.poly([[-9, 0], [-1, -34], [-14, 0]], 1); p.limb(-1, -46, -1, -54, 1.6, 1.4, 3); p.poly([[0, -54], [9, -52], [0, -49]], 4);
  } },
  lamp: { w: 30, h: 60, pal: ['#4a4058', GLASS], draw: (p) => { p.limb(0, 0, 0, -38, 2.6, 2, 0); p.limb(-4, 0, 4, 0, 3, 3, 0); p.limb(-3, -34, 3, -34, 1.4, 1.4, 0); p.poly([[-4, -40], [4, -40], [5.6, -51], [-5.6, -51]], 1, { t: 4 }); p.poly([[-7, -51], [7, -51], [0, -57]], 0); p.limb(0, -40, 0, -51, 0.8, 0.8, 0, { soft: true }); p.limb(-4.6, -39.6, 4.6, -39.6, 1.8, 1.8, 0); } },
  lampout: { w: 30, h: 60, pal: ['#4a4058', NIGHT], draw: (p) => { p.limb(0, 0, 0, -38, 2.6, 2, 0); p.limb(-4, 0, 4, 0, 3, 3, 0); p.limb(-3, -34, 3, -34, 1.4, 1.4, 0); p.poly([[-4, -40], [4, -40], [5.6, -51], [-5.6, -51]], 1, { t: 2 }); p.poly([[-7, -51], [7, -51], [0, -57]], 0); p.limb(0, -40, 0, -51, 0.8, 0.8, 0, { soft: true }); p.limb(-4.6, -39.6, 4.6, -39.6, 1.8, 1.8, 0); } },
  fence: { w: 52, h: 20, pal: ['#b98a5a'], draw: (p) => { for (const y of [-6, -12]) p.limb(-23, y, 23, y, 1.8, 1.8, 0, { d: -1 }); for (let x = -21; x < 24; x += 7) { p.limb(x, 0, x, -15, 2.6, 2.4, 0); p.poly([[x - 1.6, -15], [x, -17.6], [x + 1.6, -15]], 0); } } },
  /** Four turnips in a row, minus one. */
  turnips: { w: 56, h: 16, pal: ['#6a4632', '#6fa84a', '#c86a9a', '#f3e4ea'], draw: (p) => { p.ell(0, -1, 25, 2.8, 0); for (const x of [-18, -9, 9, 18]) { p.ell(x, -3.4, 2.8, 2.6, 2); p.ell(x, -2.4, 2.2, 1.2, 3, { soft: true }); for (const q of [-2.6, 0, 2.6]) p.limb(x, -5, x + q, -10 + Math.abs(q) * 0.7, 1.2, 1.8, 1); } p.ell(0, -2.4, 3.6, 1.5, 0, { t: 0, soft: true }); } },
  /** Four hooks. On one of them hangs a coat. */
  hooks: { w: 56, h: 40, pal: [WOOD, '#c9b48a', '#3f7a6c', '#2a1a28'], draw: (p) => { p.poly([[-25, -31], [-25, -36], [25, -36], [25, -31]], 0); for (const x of [-18, -6, 6, 18]) { p.limb(x, -33, x, -30, 1.4, 1.4, 1, { t: 4 }); p.limb(x, -30, x + 1.8, -31, 1.4, 1.2, 1, { t: 3 }); } p.poly([[-18.6, -31], [-23, -27], [-24, -10], [-12, -9], [-13.4, -27], [-17.4, -31]], 2); p.limb(-18, -27, -18, -11, 0.8, 0.8, 2, { soft: true, t: 1 }); p.poly([[-21, -30], [-18, -26], [-15, -30]], 3, { t: 1, soft: true }); } },
  door: { w: 34, h: 44, pal: [WOOD, STONE, '#e8c86a', '#6d4632'], draw: (p) => { p.poly([[-13, 0], [-13, -34], [-8, -40], [8, -40], [13, -34], [13, 0]], 3); p.poly([[-10, 0], [-10, -33], [-6.4, -37], [6.4, -37], [10, -33], [10, 0]], 0); for (const x of [-4, 3]) p.limb(x, -36, x, -1, 0.9, 0.9, 0, { soft: true, t: 1 }); for (const y of [-29, -9]) p.limb(-9, y, 5, y, 1.8, 1.4, 1, { d: -1 }); p.ell(6.6, -17, 1.5, 1.5, 2); } },
  bucket: { w: 20, h: 18, pal: ['#a9805a', '#8d93a8'], draw: (p) => { p.poly([[-5, 0], [-6.4, -9], [6.4, -9], [5, 0]], 0); p.limb(-6, -7, 6, -7, 1.2, 1.2, 1, { soft: true, t: 2 }); p.limb(-5.2, -2.4, 5.2, -2.4, 1.2, 1.2, 1, { soft: true, t: 2 }); p.limb(-6, -9, 0, -14, 0.9, 0.9, 1); p.limb(6, -9, 0, -14, 0.9, 0.9, 1); } },
  /** A pier: you sit six steps above the water. */
  pier: { w: 140, h: 30, pal: ['#b07c52', '#6d4632', '#d9b98a'], draw: (p) => {
    for (const x of [-58, -30, 0, 30, 58]) p.limb(x, 0, x, -4, 5, 5, 1, { d: -1 }); p.poly([[-68, -2.4], [-68, -6.6], [68, -6.6], [68, -2.4]], 0); for (let x = -61; x < 66; x += 7.6) p.limb(x, -6, x, -3, 0.8, 0.8, 0, { soft: true, t: 1 });
    for (const x of [-64, 64]) { p.limb(x, -5, x, -20, 4.4, 4, 1); p.ell(x, -20.4, 2.6, 1.4, 0); } p.limb(-64, -13, -58, -8, 1.3, 1.3, 2); p.limb(-58, -8, -54, -7, 1.3, 1.3, 2);
  } },
  /** Ten steps high. Whoever sits behind it has their elbows on it. */
  table: { w: 112, h: 18, pal: ['#a9764e', '#6d4632'], draw: (p) => { for (const x of [-46, 46]) p.limb(x, 0, x, -8, 4, 4, 1, { d: -1 }); p.poly([[-51, -7], [-51, -10.6], [51, -10.6], [51, -7]], 0); for (const x of [-30, 2, 33]) p.limb(x - 9, -9, x + 8, -9, 0.7, 0.7, 0, { soft: true, t: 1 }); } },
  desk: { w: 52, h: 18, pal: ['#a9764e', '#6d4632', '#c9b48a'], draw: (p) => { for (const x of [-18, 18]) p.limb(x, 0, x, -8, 3.4, 3.4, 1, { d: -1 }); p.poly([[-22, -7], [-22, -10.6], [22, -10.6], [22, -7]], 0); p.poly([[6, -4], [6, -7.4], [17, -7.4], [17, -4]], 1, { d: 1 }); p.ell(11.5, -5.6, 0.9, 0.9, 2, { soft: true }); } },
  stool: { w: 18, h: 10, pal: ['#8a5a3a'], draw: (p) => { p.limb(-4, 0, -3, -3, 2, 2, 0, { d: -1 }); p.limb(4, 0, 3, -3, 2, 2, 0, { d: -1 }); p.limb(-4.6, -3.6, 4.6, -3.6, 2.6, 2.6, 0); } },
  chair: { w: 20, h: 28, pal: ['#8a5a3a'], draw: (p) => { p.limb(-4.6, 0, -5, -22, 2.4, 2, 0, { d: -1 }); p.limb(5, 0, 5, -5, 2.2, 2.2, 0, { d: -1 }); p.limb(-5, -5.6, 5.4, -5.6, 2.8, 2.8, 0); for (const y of [-12, -16.6, -21]) p.limb(-5, y, -1.6, y + 0.4, 1.4, 1.4, 0, { soft: true, t: 2 }); } },
  candle: { w: 10, h: 16, pal: ['#f6ead2', '#c9b48a'], draw: (p) => { p.ell(0, -0.8, 3.4, 1.1, 1); p.limb(0, -1.4, 0, -6.4, 2.6, 2.4, 0); p.limb(0, -7, 0, -8, 0.5, 0.5, 1, { t: 0, soft: true }); } },
  cup: { w: 10, h: 10, pal: ['#efe2c2', '#b4553c'], draw: (p) => { p.poly([[-2.4, 0], [-2.8, -4.6], [2.4, -4.6], [2, 0]], 0); p.ell(3.2, -2.4, 1.3, 1.4, 0, { t: 2 }); p.limb(-2.6, -2.6, 2.2, -2.6, 0.9, 0.9, 1, { soft: true, t: 3 }); } },
  plate: { w: 14, h: 6, pal: ['#efe2c2', '#c98a4a'], draw: (p) => { p.ell(0, -0.9, 5, 1.3, 0); p.ell(0, -1.6, 2.6, 0.9, 1, { soft: true, t: 3 }); } },
  pot: { w: 26, h: 22, pal: ['#4a4a5c', '#e0a25a', '#8d93a8'], draw: (p) => { p.poly([[-8, -1], [-9.4, -6], [-8.4, -11], [8.4, -11], [9.4, -6], [8, -1]], 0); p.ell(0, -11, 8.6, 2.2, 1, { t: 3 }); p.limb(-9, -9.4, -11.4, -8, 1.6, 1.6, 0); p.limb(9, -9.4, 11.4, -8, 1.6, 1.6, 0); p.limb(3, -12, 9, -17, 1, 1, 2); } },
  book: { w: 20, h: 8, pal: ['#efe2c2', '#8a4b32'], draw: (p) => { p.poly([[-8, -0.6], [-8, -1.8], [8, -1.8], [8, -0.6]], 1); p.poly([[-7.4, -1.6], [-6.4, -3.6], [0, -2.6], [6.4, -3.8], [7.4, -1.6]], 0, { t: 4 }); p.limb(0, -2.8, 0, -1.4, 0.6, 0.6, 1, { soft: true, t: 1 }); } },
  sacks: { w: 38, h: 26, pal: ['#d9c49a', '#a98a5c'], draw: (p) => { p.ell(-8, -6, 8, 6.6, 0); p.ell(7, -6, 8.4, 6.8, 0, { d: -1 }); p.ell(-1, -13.6, 7.6, 6, 0); p.limb(-3, -19, 1, -19, 2.4, 2.4, 1); p.limb(-11, -12, -7, -12.4, 1.8, 1.8, 1); } },
  /** The first Warden's boat has the lamp in front. Its passengers sit behind this side of it. */
  boat: { w: 104, h: 24, pal: ['#7a5238', '#a9805a'], draw: (p) => { p.poly([[-46, -13], [-40, -9], [40, -9], [47, -14], [36, 2], [-34, 2]], 0); for (const y of [-5.4, -1.6]) p.limb(-38, y, 38, y, 0.8, 0.8, 0, { soft: true, t: 1 }); p.limb(-46, -12, -40, -9.4, 3.4, 3.4, 1); p.limb(-40, -9.4, 40, -9.4, 3.4, 3.4, 1); p.limb(40, -9.4, 47, -13.4, 3.4, 3.4, 1); } },
  hatbox: { w: 22, h: 24, pal: ['#c98fae', '#f6ead2', '#4a4058', '#ffd34f'], draw: (p) => { p.ell(0, -10.6, 5, 4.4, 2); p.poly([[-4.6, -12], [-4, -17], [-1, -14]], 2); p.poly([[4.6, -12], [4, -17], [1, -14]], 2); for (const x of [-1.8, 2]) p.ell(x, -11, 0.8, 1, 3, { t: 4, soft: true }); p.poly([[-6.6, 0], [-6.6, -8.4], [6.6, -8.4], [6.6, 0]], 0); p.limb(-7, -8.6, 7, -8.6, 2.2, 2.2, 0, { d: 1 }); p.limb(0, -8, 0, -0.6, 1.6, 1.6, 1, { soft: true, t: 4 }); } },
  /** The two frames of a swing, seen a little from the side. What hangs between them is drawn on its own, because it moves. */
  swingback: { w: 60, h: 60, pal: ['#7a5a46'], draw: (p) => { p.limb(-10, -3, 5, -50, 3.6, 3.2, 0, { d: -1 }); p.limb(20, -3, 5, -50, 3.6, 3.2, 0, { d: -1 }); } },
  swingfront: { w: 60, h: 60, pal: ['#9a7050', '#6fa84a'], draw: (p) => { p.limb(-3, -48, 5, -50, 4, 4, 0); p.limb(-22, 0, -3, -48, 3.6, 3.2, 0); p.limb(16, 0, -3, -48, 3.6, 3.2, 0); p.limb(-9.6, -31, 3.6, -31, 2.2, 2.2, 0, { d: -1 }); for (const x of [-23, 16]) for (const q of [-2, 0.4, 2.6]) p.limb(x + q, 0, x + q * 1.7, -5 + Math.abs(q), 1.2, 0.8, 1); } },
  /** Two posts with a light on each. The doors are apart, because sometimes they are open. */
  gate: { w: 92, h: 60, pal: [STONE, '#c9a05e', DARK, GLASS], draw: (p) => { for (const q of [-1, 1]) { p.poly([[q * 32 - 6, 0], [q * 32 - 6, -36], [q * 32 + 6, -36], [q * 32 + 6, 0]], 0); for (const y of [-7, -16, -25]) p.limb(q * 32 - 5, y, q * 32 + 5, y, 0.7, 0.7, 0, { soft: true, t: 1 }); p.poly([[q * 32 - 8, -35], [q * 32 - 6, -40], [q * 32 + 6, -40], [q * 32 + 8, -35]], 0, { d: -1 }); p.poly([[q * 32 - 3, -40], [q * 32 + 3, -40], [q * 32 + 3.6, -47], [q * 32 - 3.6, -47]], 3, { t: 4 }); p.poly([[q * 32 - 5, -47], [q * 32 + 5, -47], [q * 32, -51]], 2); } } },
  doors: { w: 60, h: 40, pal: [WOOD, STONE], draw: (p) => { for (const q of [-1, 1]) { p.poly([[q * 0.6, 0], [q * 0.6, -31], [q * 14, -34], [q * 26, -31], [q * 26, 0]], 0, { d: q > 0 ? 0 : -1 }); for (let i = 1; i < 4; i++) p.limb(q * i * 6.6, -31, q * i * 6.6, -1, 0.8, 0.8, 0, { soft: true, t: 1 }); for (const y of [-7, -25]) p.limb(q * 25, y, q * 7, y, 2, 1.6, 1, { d: -1 }); } } },
  /** The post of a door, with a mark for every year. */
  post: { w: 40, h: 64, pal: ['#c9986a', '#4a2430', '#5a3830'], draw: (p) => { p.poly([[-3.6, 0], [-3.6, -54], [3.6, -54], [3.6, 0]], 0); p.limb(-3.6, -55, 17, -55, 5, 5, 0, { d: -1 }); p.poly([[4, 0], [4, -52], [17, -52], [17, 0]], 2, { d: -1 }); for (const [y, w] of [[-9.6, 2.4], [-12, 2.8], [-14.6, 2.4], [-17.4, 3]]) p.limb(-2.6, y, -2.6 + w, y, 1, 1, 1, { soft: true, t: 4 }); } },
  /** The Long Room: whoever wanted to be heard put what they had to say in a jar. */
  shelf: { w: 74, h: 66, pal: [WOOD, '#7f93b8', '#ffd77a', '#c9b48a'], draw: (p) => { p.poly([[-33, 0], [-33, -60], [33, -60], [33, 0]], 0, { t: 0 }); for (const x of [-33, 33]) p.limb(x, 0, x, -60, 3, 3, 0, { d: -1 }); for (const y of [-3, -22, -41, -60]) p.limb(-34, y, 34, y, 3, 3, 0); } },
  jar: { w: 12, h: 16, pal: ['#8fb0c8', '#c9a05e', '#ffe08a'], draw: (p) => { p.poly([[-3.6, 0], [-4, -6], [-2.6, -9], [2.6, -9], [4, -6], [3.6, 0]], 0, { d: -1 }); p.limb(-2.6, -9.6, 2.6, -9.6, 1.8, 1.8, 1); } },
  jarlit: { w: 12, h: 16, pal: ['#8fb0c8', '#c9a05e', '#ffe08a'], draw: (p) => { p.poly([[-3.6, 0], [-4, -6], [-2.6, -9], [2.6, -9], [4, -6], [3.6, 0]], 0); p.ell(0, -4, 2.6, 3, 2, { soft: true, t: 4 }); p.limb(-2.6, -9.6, 2.6, -9.6, 1.8, 1.8, 1); } },
  clock: { w: 26, h: 26, pal: ['#c9a05e', '#f6ead2', '#6d4632'], draw: (p) => { p.ell(0, -11, 10, 10, 0); p.ell(0, -11, 7.6, 7.6, 1, { soft: true, t: 4 }); for (let i = 0; i < 12; i++) p.ell(Math.sin((i * Math.PI) / 6) * 6.2, -11 - Math.cos((i * Math.PI) / 6) * 6.2, 0.6, 0.6, 2, { soft: true, t: 1 }); } },
  /** Where the pale fire burns: a bowl of stone, wide enough for a whole life, and what is laid in it. */
  pyre: { w: 60, h: 26, pal: ['#a59a9c', '#d8c9b8', '#6a565e'], draw: (p) => { p.poly([[-16, 0], [-12, -4], [12, -4], [16, 0]], 0, { d: -1 }); p.poly([[-24, -9.6], [-15, -3.4], [15, -3.4], [24, -9.6]], 0); p.ell(0, -9.8, 24, 2.8, 2, { t: 1 }); for (const [x, y, X, Y] of [[-15, -9, 8, -13.6], [14, -9, -8, -14], [-5, -8.6, 3, -15]]) p.limb(x, y, X, Y, 4, 3, 1); for (const x of [-17, -9, 10, 18]) p.limb(x, -8, x * 0.86, -5, 0.8, 0.8, 0, { soft: true, t: 1 }); } },
  /** The good tablecloth. It comes down far enough that nobody has to see whose feet are where. */
  cloth: { w: 116, h: 18, pal: ['#e6dcc8', '#b4553c'], draw: (p) => { p.poly([[-50, -11.4], [50, -11.4], [51.6, -2.4], [44, -1.4], [36, -2.6], [27, -1.2], [18, -2.6], [8, -1.2], [-2, -2.6], [-12, -1.2], [-22, -2.6], [-31, -1.2], [-40, -2.6], [-51.6, -1.6]], 0); p.poly([[-50, -11.8], [50, -11.8], [50, -9.4], [-50, -9.4]], 0, { t: 4, soft: true }); p.limb(-50.8, -4.4, 51, -4.6, 1.3, 1.3, 1, { soft: true }); for (let x = -46; x < 50; x += 9) p.limb(x, -8.6, x + 0.8, -3, 0.7, 0.7, 0, { soft: true, t: 1 }); } },
  /** Edda's, put down for a moment. */
  lantern: { w: 16, h: 24, pal: ['#6a6478', NIGHT], draw: (p) => { p.poly([[-4.6, 0], [-4, -2.4], [4, -2.4], [4.6, 0]], 0); p.poly([[-3.6, -2.4], [-3.6, -10.6], [3.6, -10.6], [3.6, -2.4]], 1, { soft: true, t: 1 }); for (const x of [-3.4, 3.4]) p.limb(x, -2.4, x, -10.6, 1.1, 1.1, 0); p.poly([[-4.8, -10.6], [-1.6, -14], [1.6, -14], [4.8, -10.6]], 0); p.limb(-2, -14.6, 0, -17.4, 0.9, 0.9, 0); p.limb(2, -14.6, 0, -17.4, 0.9, 0.9, 0); } },
  spoon: { w: 6, h: 12, pal: ['#d5dcea'], draw: (p) => { p.limb(0, 0, 0, -5, 1, 1, 0); p.ell(0, -6.6, 1.5, 2, 0); } },
  /** Somebody who stands at the window next to the lamp. */
  watcher: { w: 24, h: 24, pal: ['#33203a', '#ffcf5e', '#fff2c0'], draw: (p) => { p.poly([[-5.4, 0], [-4.6, -4.6], [-2.6, -6], [1, -6], [2.8, -4.6], [3.4, 0]], 0, { t: 1, soft: true }); p.ell(-0.8, -8, 2.5, 2.7, 0, { t: 1, soft: true }); p.limb(-4.6, -9.6, 3, -9.6, 1.1, 1.1, 0, { t: 0, soft: true }); p.ell(-0.8, -10.4, 2.4, 1.6, 0, { t: 0, soft: true }); } },
  ground: { w: 22, h: 20, pal: ['#3a2030', '#ffcf5e', '#fff2c0'], draw: (p) => { p.poly([[-3.4, -9], [0, -11.6], [3.4, -9]], 0, { d: 1 }); p.poly([[-2.8, -8.8], [2.8, -8.8], [3.4, -1.6], [-3.4, -1.6]], 1, { t: 4 }); p.ell(0, -4.8, 1.4, 2.2, 2, { soft: true, t: 4 }); p.limb(-3.6, -0.8, 3.6, -0.8, 1.6, 1.6, 0); p.limb(-2.4, -11, 0, -14, 0.8, 0.8, 0); p.limb(2.4, -11, 0, -14, 0.8, 0.8, 0); } },
  // -------------------------------------------------------------- where people talk to each other
  /** A log for two. */
  bench: { w: 74, h: 14, pal: ['#7d4c30', '#c98f5c'], draw: (p) => { p.limb(-28, -4, 28, -4, 8, 8, 0); for (const [x, q] of [[-18, 7], [-3, 9], [12, 6]]) p.limb(x, -5.6, x + q, -5.4, 0.8, 0.8, 0, { soft: true, t: 1 }); p.ell(28.4, -4, 3, 4, 1); p.ell(28.4, -4, 1.4, 2, 0, { soft: true, t: 2 }); } },
  /** Nine winters of firewood. */
  stack: { w: 44, h: 28, pal: ['#7d4c30', '#d09a66'], draw: (p) => { for (const [y, n] of [[-4, 4], [-11, 3], [-18, 2]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 8.4; p.ell(x, y, 4.4, 4.1, 0, { d: -1 }); p.ell(x, y, 3.2, 3, 1, { soft: true }); p.ell(x + 0.3, y, 1.4, 1.2, 0, { soft: true, t: 2 }); } } },
  kite: { w: 24, h: 40, pal: ['#d8503f', '#ffd34f', WOOD, '#f6ead2'], draw: (p) => { p.poly([[0, -34], [8.4, -23], [0, -8], [-8.4, -23]], 0); p.poly([[0, -33], [7.4, -23], [0, -9.4]], 1, { soft: true }); p.limb(0, -33, 0, -9, 0.9, 0.9, 2, { soft: true, t: 1 }); p.limb(-7.4, -23, 7.4, -23, 0.9, 0.9, 2, { soft: true, t: 1 }); for (const [x, y, X, Y] of [[0, -8, 2.4, -5], [2.4, -5, -0.6, -2.4], [-0.6, -2.4, 1, 0]]) p.limb(x, y, X, Y, 0.9, 0.9, 3, { soft: true }); for (const [x, y] of [[2, -5], [-0.4, -2.2]]) p.poly([[x - 2.2, y - 1.2], [x + 2.2, y + 1.2], [x + 2.2, y - 1.2], [x - 2.2, y + 1.2]], 0, { soft: true }); } },
  pear: { w: 92, h: 82, pal: ['#7a5236', '#4f8a44', '#e8cc4e', '#8fbf56'], draw: (p) => {
    p.limb(-6, 0, -1, -12, 5, 5, 0); p.limb(5, 0, 0, -12, 4, 5, 0); p.limb(0, -8, -2, -34, 7.4, 5, 0); p.limb(-2, -30, -18, -44, 4.4, 3, 0); p.limb(-1, -31, 16, -45, 4.4, 3, 0);
    for (const [x, y, a, b] of [[-21, -46, 15, 11], [20, -47, 15, 11], [-9, -58, 16, 12], [11, -60, 15, 12], [0, -46, 17, 11]]) p.ell(x, y, a, b, 1); for (const [x, y, a, b] of [[-24, -50, 8, 5], [17, -52, 8, 5], [-10, -64, 9, 5.4], [11, -66, 8, 5]]) p.ell(x, y, a, b, 3, { soft: true });
    for (const [x, y] of [[-27, -40], [-14, -44], [-3, -39], [8, -45], [24, -41], [-18, -57], [4, -56], [18, -60], [30, -50]]) { p.ell(x, y, 1.9, 2.3, 2); p.ell(x, y - 2.4, 1.1, 1.3, 2, { soft: true, t: 4 }); }
  } },
  /** Everything on it has a price, except for one little boat. */
  cart: { w: 96, h: 64, pal: ['#3f7a8a', WOOD, '#c0573a', '#f6ead2', STONE, GLASS, '#c98a4a', '#6f9c46'], draw: (p) => {
    p.limb(30, -13, 44, -4, 2.4, 2, 1); p.limb(44, -4, 45, 0, 2, 2, 1); for (const x of [-29, 27]) p.limb(x, -30, x, -48, 2.2, 2.2, 1);
    for (const [x, w, m] of [[-22, 4, 6], [-13, 3.4, 4], [2, 4.4, 7], [12, 3.6, 2], [20, 3, 6]] as const) p.ell(x, -32, w, 4.6, m); p.limb(-4, -30, -4, -41, 2.6, 2, 1); p.ell(-4, -41, 4.4, 1.8, 2);
    p.poly([[-33, -13], [-33, -30], [31, -30], [31, -13]], 0); p.limb(-34, -30, 32, -30, 2.6, 2.6, 1); p.limb(-34, -13, 32, -13, 2.6, 2.6, 1, { d: -1 }); for (const x of [-18, -2, 14]) p.limb(x, -29, x, -14, 0.8, 0.8, 0, { soft: true, t: 1 }); p.poly([[-29, -26], [-20, -26], [-20, -18], [-29, -18]], 3, { soft: true, t: 3 });
    for (let i = 0; i < 9; i++) p.poly([[-37 + i * 8, -46], [-34 + i * 7.4, -58], [-27 + i * 7.4, -58], [-29 + i * 8, -46]], i % 2 ? 3 : 2); for (let i = 0; i < 9; i++) p.ell(-33 + i * 8, -46, 4, 2.6, i % 2 ? 3 : 2, { d: -1 });
    p.limb(27, -44, 34, -44, 1.2, 1.2, 1); p.poly([[32, -42], [36, -42], [36.6, -36], [31.4, -36]], 5, { t: 4 });
    for (const x of [-19, 17]) { p.ell(x, -8, 9, 8.6, 1); p.ell(x, -8, 6.4, 6.2, 1, { soft: true, t: 0 }); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4 + 0.3; p.limb(x - Math.cos(a) * 6.6, -8 - Math.sin(a) * 6.4, x + Math.cos(a) * 6.6, -8 + Math.sin(a) * 6.4, 1.3, 1.3, 1); } p.ell(x, -8, 2, 2, 4); }
  } },
  /** He would have made a joke about it. */
  stone: { w: 32, h: 26, pal: ['#9a93a6', '#6f9c46', '#4a4458'], draw: (p) => { p.poly([[-7.4, 0], [-7.8, -13], [-5, -18], [0, -19.6], [5, -18], [7.8, -13], [7.4, 0]], 0); p.limb(-4, -13, 3.6, -13.2, 1, 1, 2, { soft: true, t: 2 }); p.limb(-4, -9.8, 1.6, -9.8, 1, 1, 2, { soft: true, t: 2 }); for (const x of [-10, -7, 6, 9.4]) for (const q of [-1.6, 0, 1.8]) p.limb(x, 0, x + q, -4.6 + Math.abs(q), 1.2, 0.8, 1); } },
  /** It has been painted over so many times that it has come away in slices. */
  sign: { w: 76, h: 58, pal: ['#e6d2a4', WOOD, '#4f8a72', '#b4553c', '#5a7fb0', '#6d4632'], draw: (p) => { for (const x of [-24, 24]) { p.limb(x, 0, x, -47, 4.4, 4, 1); p.ell(x, -47.6, 2.6, 1.4, 1); } p.poly([[-33, -16], [-33, -43], [33, -43], [33, -16]], 5); p.poly([[-31, -18], [-31, -41], [31, -41], [31, -18]], 0); p.poly([[-31, -41], [-14, -41], [-20, -38.6], [-26, -39.4], [-31, -33]], 2, { soft: true }); p.poly([[31, -41], [31, -34], [27, -38], [19, -38.6], [15, -41]], 3, { soft: true }); p.poly([[31, -18], [18, -18], [23, -20.4], [28, -19.8], [31, -25]], 4, { soft: true }); p.poly([[-31, -18], [-31, -23], [-27, -20], [-20, -18]], 3, { soft: true }); } },
  column: { w: 26, h: 78, pal: ['#b7cfc4', '#6fa08a'], draw: (p) => { p.poly([[-8.6, 0], [-8.6, -4], [8.6, -4], [8.6, 0]], 0, { d: -1 }); p.limb(0, -4, 0, -64, 12, 10.6, 0); for (const x of [-3.4, 0, 3.4]) p.limb(x, -8, x * 0.9, -61, 0.8, 0.8, 0, { soft: true, t: 1 }); p.poly([[-6, -63], [-9.4, -69], [9.4, -69], [6, -63]], 0); p.poly([[-10.6, -69], [-10.6, -73], [10.6, -73], [10.6, -69]], 0, { d: 1 }); for (const [x, y, w] of [[-4, -14, 3], [3, -30, 2.4], [-2, -47, 2.8]]) p.ell(x, y, w, 1.6, 1, { soft: true }); } },
  loom: { w: 88, h: 84, pal: ['#6b4a7a', '#d9a441', '#3a2840'], draw: (p) => { for (const x of [-32, 32]) { p.limb(x, 0, x * 0.94, -74, 7, 5.6, 0); p.limb(x - 6, 0, x + 6, 0, 4, 4, 0, { d: -1 }); p.ell(x * 0.94, -76, 3.6, 3.2, 1); } p.limb(-34, -68, 34, -68, 7, 7, 0); p.limb(-34, -14, 34, -14, 5.4, 5.4, 0, { d: -1 }); for (const x of [-22, 0, 22]) p.ell(x, -68, 1.8, 1.8, 1, { soft: true, t: 4 }); } },
  /** Under the bell, where everybody took it for a cellar. */
  stair: { w: 80, h: 30, pal: ['#6a6488', '#141026', '#ffd98a'], draw: (p) => { p.poly([[-34, 0], [-28, -17], [28, -17], [34, 0]], 0); p.poly([[-29, -1.4], [-24, -14.8], [24, -14.8], [29, -1.4]], 1, { t: 0, soft: true }); for (let i = 0; i < 4; i++) p.poly([[-23 + i * 1.2, -11.6 + i * 2.7], [-22.4 + i * 1.2, -13.8 + i * 2.7], [22.4 - i * 1.2, -13.8 + i * 2.7], [23 - i * 1.2, -11.6 + i * 2.7]], 0, { soft: true, t: 3 - i }); } },
  /** Where they stood the first time. The stone has kept count. */
  slab: { w: 70, h: 18, pal: ['#8a5a8a', '#2c1434'], draw: (p) => { p.ell(0, -5, 31, 5.4, 0); p.ell(0, -6, 28.6, 4.2, 0, { soft: true, d: 1 }); for (const x of [-18, -6, 6, 18]) for (const q of [-1.8, 1.8]) p.ell(x + q, -6 + q * 0.3, 1.3, 1.9, 1, { soft: true, t: 1 }); } },
  /** The offices of the House, and a place where the wood is lighter. */
  board: { w: 64, h: 50, pal: [WOOD, '#d9b98a', '#4a2c24'], draw: (p) => { p.poly([[-28, 0], [-28, -44], [28, -44], [28, 0]], 0, { d: -1 }); p.poly([[-26, -2], [-26, -42], [26, -42], [26, -2]], 0); for (const [y, a, b] of [[-37, -20, 14], [-30, -20, 9], [-23, -20, 16]]) { p.limb(y === -30 ? -20 : a, y, b, y, 1.3, 1.3, 2, { soft: true, t: 1 }); for (let x = a + 3; x < b; x += 5) p.limb(x, y - 1.6, x + 1.4, y + 1.6, 0.9, 0.9, 2, { soft: true, t: 1 }); } p.poly([[-22, -5], [-23, -17], [22, -18], [23, -6]], 1, { soft: true, t: 3 }); for (const x of [-14, -3, 9]) p.limb(x, -8, x + 9, -8.6, 0.7, 0.7, 1, { soft: true, t: 2 }); } },
  /** Four people, holding up a bell. That was done to it. */
  mural: { w: 84, h: 62, pal: ['#d9d2b8', '#8a3f34', '#d9a441', '#1c1014', '#9ab8a8'], draw: (p) => {
    p.poly([[-38, 0], [-38, -52], [-34, -55], [34, -55], [38, -52], [38, 0]], 4); p.poly([[-34, -3], [-34, -51], [34, -51], [34, -3]], 0, { soft: true });
    p.poly([[-12, -36], [-8, -46], [8, -46], [12, -36]], 2, { soft: true }); p.limb(-13, -35.6, 13, -35.6, 2, 2, 2, { soft: true }); p.ell(0, -33.4, 1.8, 1.6, 2, { soft: true, t: 1 });
    for (const [x, a, b] of [[-23, 3.6, 10], [-8, -3.6, 5], [8, -5, 3.6]]) { p.ell(x, -22.6, 2.5, 2.5, 1, { soft: true, t: 1 }); p.poly([[x - 4.4, -5], [x - 2.6, -19], [x + 2.6, -19], [x + 4.4, -5]], 1, { soft: true }); for (const [q, h] of [[a, -1], [b, 1]]) { p.limb(x + h * 2.4, -18, x + (q < 0 ? Math.min(q, -4.4) : Math.max(q, 4.4)), -26, 1.7, 1.5, 1, { soft: true }); p.limb(x + (q < 0 ? Math.min(q, -4.4) : Math.max(q, 4.4)), -26, x + q, -34, 1.5, 1.4, 1, { soft: true }); } }
    p.ell(24, -14, 6.6, 13, 3, { t: 1, soft: true }); p.ell(23, -26, 4.4, 5, 3, { t: 1, soft: true }); p.ell(24, -14, 4.6, 10.4, 3, { t: 0, soft: true }); p.limb(22, -28, 14, -34, 3, 2, 3, { t: 1, soft: true });
  } },
  ladder1: { w: 14, h: 28, pal: ['#c9986a'], draw: (p) => { for (const x of [-3, 3]) p.limb(x, 0, x, -21, 1.5, 1.4, 0); for (let i = 0; i < 5; i++) p.limb(-3, -3 - i * 4, 3, -3 - i * 4, 1.1, 1.1, 0, { d: 1 }); } },
  /** A door that somebody could open from this side. */
  shut: { w: 40, h: 50, pal: ['#6a5a8a', '#4a3a34', '#d9a441'], draw: (p) => { p.poly([[-15, 0], [-15, -37], [-9, -44], [9, -44], [15, -37], [15, 0]], 0); p.poly([[-11.6, 0], [-11.6, -35], [-7, -40], [7, -40], [11.6, -35], [11.6, 0]], 1); for (const x of [-4, 3.6]) p.limb(x, -39, x, -1, 0.9, 0.9, 1, { soft: true, t: 1 }); p.ell(7.4, -17, 1.5, 1.5, 2); } },
  ajar: { w: 48, h: 50, pal: ['#6a5a8a', '#4a3a34', '#d9a441', '#fff0c0'], draw: (p) => { p.poly([[-15, 0], [-15, -37], [-9, -44], [9, -44], [15, -37], [15, 0]], 0); p.poly([[-11.6, 0], [-11.6, -35], [-7, -40], [7, -40], [11.6, -35], [11.6, 0]], 3, { t: 4 }); p.poly([[11.6, 0], [11.6, -36], [20, -40], [20, 3]], 1); p.ell(18, -17, 1.3, 1.5, 2); } },
} satisfies Record<string, Thing>;
export type ThingId = keyof typeof THINGS;
/** Puts one of them down, with its feet at x, y. */
export function put(s: Stage, id: ThingId, x: number, y = 0, o: At & { shade?: number } = {}): void {
  const t = THINGS[id];
  if (o.shade) s.shade(x, y, o.shade, o.far);
  s.art(id, t.w, t.h, t.pal, t.draw, x, y, o);
}
