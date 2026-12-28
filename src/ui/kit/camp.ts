import { Pix, ramp, type Pt } from '../pixel';

/** What stands beside the road. Every one of them is a button. */
const PAL = ['#8a5532', '#c98a4c', '#ffbe3a', '#a9a3b4', '#d84f3c', '#f2e0b5', '#3b2338', '#5d9a49', '#6fc8ff', '#b79cff'];
const [W, T, G, S, R, P, D, L, B, V] = PAL.map((_, i) => i);
const box = (p: Pix, x: number, y: number, w: number, h: number, m: number, o = {}): Pix => p.poly([[x, y], [x, y - h], [x + w, y - h], [x + w, y]] as Pt[], m, o);
const DRAW: Record<string, (p: Pix, hot: boolean) => void> = {
  patrol: (p, hot) => {
    box(p, -12, 0, 24, 10, W); for (const x of [-12, 9]) box(p, x, 0, 3, 10, G, { d: -1 }); box(p, -12, 0, 24, 2, W, { d: -1, soft: true });
    if (hot) { p.poly([[-11, -10], [-11, -13], [11, -13], [11, -10]], D, { t: 1 }); for (const [x, y] of [[-7, -11], [-3, -13], [1, -12], [5, -13], [8, -11]]) p.ell(x, y, 2.6, 2.2, G, { t: 4 }); p.poly([[-13, -14], [-11, -21], [11, -21], [13, -14]], W); box(p, -3, -14, 6, 7, G, { d: -1 }); }
    else { p.poly([[-13, -9], [-12, -15], [-8, -18], [8, -18], [12, -15], [13, -9]], W); for (const x of [-12, 9]) box(p, x, -9, 3, 7, G, { d: -1 }); box(p, -3, -6, 6, 6, G); p.dot(-1, -9, D, 0, 2); }
  },
  siege: (p, hot) => {
    for (const x of [-13, 7]) { box(p, x, 0, 6, 22, S); box(p, x - 1, -21, 8, 3, S, { d: 1 }); for (const k of [0, 5]) box(p, x - 1 + k, -24, 3, 3, S); p.dot(x + 2, -13, D, 0, 2); }
    box(p, -7, -15, 14, 4, W); box(p, -7, 0, 14, 15, W, { d: hot ? -1 : 0 }); for (const x of [-4, 0, 3]) p.limb(x, -1, x, -14, 1, 1, W, { t: 1, soft: true }); box(p, -7, -6, 14, 2, G, { d: -1, soft: true });
    p.limb(-10, -24, -10, -30, 1.4, 1.4, W); p.poly([[-9, -30], [-1, -28], [-9, -25]], hot ? R : B);
  },
  gatebtn: (p, hot) => {
    p.ell(0, -4, 11, 5, R); p.ell(0, -8, 11, 3.4, R, { d: 1 }); p.ell(0, -8.4, 8.6, 2.4, D, { t: 1 }); if (hot) { p.ell(-3, -10, 3.4, 2.6, T); p.ell(3, -10, 3.6, 3, T, { d: -1 }); p.ell(0, -12, 3, 2.4, T, { d: 1 }); }
    p.ell(0, -3.4, 2.6, 2, P, { soft: true, t: 4 }); for (const x of [-3, 0, 3]) p.dot(x - 0.5, -7 + (x ? 1 : 0), P, 4, 1);
    for (const [x, y] of [[-13, -1], [14, -2]]) { p.ell(x, y, 1.6, 1.2, D, { t: 1 }); p.dot(x - 2, y - 2, D, 1); p.dot(x + 1, y - 2, D, 1); }
  },
  dicebtn: (p) => {
    box(p, -11, 0, 22, 11, W, { d: -1 }); p.ell(0, -11, 13, 3.6, W, { d: 1 }); p.limb(-11, -5, 11, -5, 1.4, 1.4, S, { t: 1, soft: true });
    const die = (x: number, y: number, m: number, pips: Pt[]): void => { p.poly([[x - 5, y], [x - 5, y - 9], [x + 5, y - 9], [x + 5, y]], m, { t: 4 }); box(p, x - 5, y, 10, 2, m, { t: 2, soft: true }); for (const [a, b] of pips) p.dot(x + a, y - 5 + b, D, 0, 1.6); };
    die(-5, -12, P, [[-3, -2], [2, 2], [-0.5, 0]]); die(6, -11, R, [[-3, -2], [2, -2], [-3, 2], [2, 2]]);
  },
  mail: (p, hot) => {
    p.limb(0, 0, 0, -13, 3.4, 3.4, W); p.poly([[-10, -12], [-10, -20], [-6, -24], [6, -24], [10, -20], [10, -12]], B, { d: -1 }); p.ell(-5, -18, 5, 6, B); box(p, -9, -13, 8, 1.6, D, { t: 1, soft: true });
    if (hot) { p.limb(8, -20, 8, -30, 1.6, 1.6, W); p.poly([[8, -30], [15, -30], [15, -25], [8, -25]], R); box(p, -8, -14, 8, 5, P, { t: 4 }); p.dot(-5, -17, R, 3, 2); } else { p.limb(10, -17, 16, -17, 1.8, 1.8, R); }
  },
  watch: (p) => {
    box(p, -12, 0, 24, 4, S, { d: -1 }); for (const x of [-11, 6]) box(p, x, -4, 5, 17, S); p.poly([[-13, -20], [-9, -27], [9, -27], [13, -20]], S, { d: 1 }); box(p, -6, -4, 12, 16, D, { t: 1 });
    p.ell(0, -12, 4.6, 4.8, P, { t: 4 }); p.ell(2, -13.4, 3.8, 4, D, { t: 1, soft: true }); for (const [x, y] of [[4, -8], [-4, -18], [4, -17]]) p.dot(x, y, V, 4); p.ell(-9, -20, 3, 1.6, L, { soft: true }); p.dot(-10, -18, L, 2, 2);
  },
  stairbtn: (p) => {
    p.ell(0, -2, 14, 4, D, { t: 0 }); for (let k = 0; k < 4; k++) box(p, -10 + k * 2, -1 - k * 2.4, 20 - k * 4, 2.4, S, { t: 3 - k * 0.8, soft: true });
    p.limb(-11, 0, -9, -25, 3, 2.6, W); p.limb(11, 0, 9, -25, 3, 2.6, W); p.limb(-12, -25, 12, -25, 3.4, 3.4, W); p.poly([[-6, -11], [-4, -14], [-3, -20], [3, -20], [4, -14], [6, -11]], G); p.limb(-6, -11, 6, -11, 2, 2, G, { d: 1 }); p.ell(0, -9, 1.7, 1.7, D, { t: 1 });
  },
  talebtn: (p) => {
    p.limb(0, 0, 0, -9, 4, 4, W, { d: -1 }); box(p, -7, 0, 14, 3, W, { d: -1 }); p.poly([[-10, -8], [10, -8], [7, -13], [-7, -13]], W);
    p.poly([[-14, -11], [-12, -22], [-1, -19], [0, -9]], P, { t: 4 }); p.poly([[14, -11], [12, -22], [1, -19], [0, -9]], P, { t: 3 }); for (let k = 0; k < 3; k++) { p.limb(-11 + k * 0.4, -14 - k * 2.4, -4, -12.6 - k * 2.3, 0.8, 0.8, W, { t: 2, soft: true }); p.limb(4, -12.6 - k * 2.3, 11 - k * 0.4, -14 - k * 2.4, 0.8, 0.8, W, { t: 2, soft: true }); } p.poly([[1, -19], [4, -20], [4, -11], [2.5, -13], [1, -11]], R);
  },
  yardbtn: (p) => {
    p.limb(0, 0, 0, -20, 3, 3, W); p.limb(-12, -16, 12, -16, 3.4, 3.4, W, { d: 1 }); p.ell(0, -14, 7, 7.4, G, { d: -1 }); p.ell(0, -14, 4.6, 4.8, P, { t: 4 }); p.ell(0, -14, 2.4, 2.4, R, { t: 3 }); p.ell(0, -25, 4.6, 4.6, T); p.dot(-3, -26, D, 0, 2); p.dot(1, -26, D, 0, 2); p.limb(-3, -22.5, 3, -22.5, 0.9, 0.9, D, { t: 0, soft: true }); p.limb(-6, -2, 6, -1, 2, 2, G, { d: -1 });
  },
  tellbtn: (p) => {
    for (const x of [-9, 9]) p.limb(x, 0, x, -22, 3, 3, W); p.poly([[-14, -7], [-14, -23], [14, -23], [14, -7]], W, { d: 1 }); p.poly([[-10, -9], [-10, -21], [-1, -21], [-1, -9]], P, { t: 4 }); p.poly([[2, -12], [2, -20], [11, -20], [11, -12]], P, { t: 3 }); for (const y of [-18, -15, -12]) p.limb(-8, y, -3.4, y, 0.8, 0.8, D, { t: 2, soft: true }); p.dot(5, -17, R, 3, 3); p.dot(-6, -21, R, 3, 2);
  },
  morebtn: (p) => {
    p.limb(6, -8, 15, -13, 2, 1.8, W, { d: 1 }); p.limb(11, 0, 9, -7, 1.8, 1.8, W, { d: -1 }); p.ell(-7, -15, 5, 5.4, P); p.ell(1, -16, 5.6, 6, T); p.limb(1, -21, 1, -23.4, 2.4, 1.6, T, { d: 1 }); p.poly([[-14, -13], [-14, -20], [-9, -22], [-9, -13]], B); p.ell(-7, -13, 6, 2, P, { d: -1 });
    p.poly([[-15, -14], [9, -14], [7, -5], [-12, -5]], W); p.limb(-14, -11, 8, -11, 1, 1, W, { t: 1, soft: true }); p.limb(-13, -8, 7, -8, 1, 1, W, { t: 1, soft: true }); p.ell(-5, -4, 5.4, 5.4, W, { d: -1 }); p.ell(-5, -4, 3.4, 3.4, D, { t: 1 }); p.limb(-5, -8.6, -5, 0.6, 1.4, 1.4, W, { d: 1 }); p.limb(-9.6, -4, -0.4, -4, 1.4, 1.4, W, { d: 1 }); p.ell(-5, -4, 1.6, 1.6, G);
  },
  // Tall grass, behind and in front of whoever sits in it.
  grass1: (p) => { p.ell(0, -2, 13, 2.6, L, { d: -1 }); for (const [x, q, k, t] of [[-10, 19, -5, 1], [-7, 14, -4, 2], [-12, 12, -3, 2], [10, 20, 5, 1], [7, 15, 5, 2], [12, 12, 4, 2]]) p.limb(x, -2, x + k, -q, 2.8, 0.8, L, { t }); },
  grass2: (p) => { for (const [x, q, k, t] of [[-13, 7, -2, 2], [-10, 10, -2, 3], [-8, 6, 1, 1], [-4, 4, -1, 3], [0, 3, 1, 2], [4, 4, 1, 3], [8, 7, -1, 1], [10, 10, 3, 3], [13, 7, 2, 2]]) p.limb(x, -1, x + k, -q, 2.6, 0.8, L, { t }); },
  post: (p) => {
    p.limb(0, 0, 0, -26, 3.6, 3.4, W); p.poly([[1, -14], [1, -21], [12, -21], [16, -17.5], [12, -14]], T); p.poly([[-1, -20], [-1, -27], [-12, -27], [-16, -23.5], [-12, -20]], T, { d: 1 }); p.limb(3, -17.5, 11, -17.5, 1, 1, D, { t: 2, soft: true }); p.limb(-11, -23.5, -3, -23.5, 1, 1, D, { t: 2, soft: true }); p.ell(-4, -1, 5, 2.4, L); p.ell(5, -1, 4, 2, L);
  },
};
const made = new Map<string, HTMLCanvasElement>();
export const CAMP_W = 36, CAMP_H = 34;
/** One of the things beside the road, open or lit when something waits there. */
export function campArt(cls: string, hot: boolean): HTMLCanvasElement {
  const key = `${cls}${hot}`;
  let c = made.get(key);
  if (!c) { const p = new Pix(CAMP_W, CAMP_H, PAL.map(ramp)); p.view(CAMP_W / 2, CAMP_H - 2, 1); (DRAW[cls] ?? DRAW.tellbtn)(p, hot); made.set(key, (c = p.bake([42, 26, 46]))); }
  return c;
}
/** A stray looks out of the tall grass. */
export function grassArt(key: string, who: () => HTMLCanvasElement, foot: number): HTMLCanvasElement {
  let c = made.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = CAMP_W; c.height = CAMP_H;
  const g = c.getContext('2d')!, img = who();
  g.drawImage(campArt('grass1', false), 0, 0);
  g.drawImage(img, Math.round((CAMP_W - img.width) / 2), CAMP_H - 4 + foot - img.height);
  g.drawImage(campArt('grass2', false), 0, 0);
  made.set(key, c);
  return c;
}
