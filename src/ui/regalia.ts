import type { RegaliaId } from '../core/regalia';
import { hex, mix, Pix, type Pt, type Ramp, type RGB } from './pixel';

/** Regalia are painted in layers: something behind the creature, the creature in a new living material, something in front. */
export const LOOPS = 12;
const TAU = Math.PI * 2;
const R = (...c: string[]): Ramp => c.map(hex);
/** A steady random number for a pair of whole numbers. */
const rnd = (x: number, y: number, k = 0): number => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k + 7, 974711); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = (t: number): number => t * t * (3 - 2 * t);
function noise(x: number, y: number, k = 0): number {
  const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y);
  const a = rnd(X, Y, k), b = rnd(X + 1, Y, k), c = rnd(X, Y + 1, k), d = rnd(X + 1, Y + 1, k);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Cells: how far to the nearest seam, and which cell this is. */
function cells(x: number, y: number, s: number, k: number): { seam: number; id: number; id2: number } {
  const X = Math.floor(x / s), Y = Math.floor(y / s);
  let a = 99, b = 99, id = 0, id2 = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (X + i + 0.15 + 0.7 * rnd(X + i, Y + j, k)) * s, cy = (Y + j + 0.15 + 0.7 * rnd(X + i, Y + j, k + 1)) * s, d = Math.hypot(x - cx, y - cy);
    if (d < a) { b = a; id2 = id; a = d; id = rnd(X + i, Y + j, k + 2); } else if (d < b) { b = d; id2 = rnd(X + i, Y + j, k + 2); }
  }
  return { seam: b - a, id, id2 };
}
const pick = (r: Ramp, t: number): RGB => r[Math.max(0, Math.min(r.length - 1, Math.round(t)))];
const wave = (t: number): number => 0.5 + 0.5 * Math.sin(t * TAU);

/** Where things belong on a creature, in its own units: feet at y = 0, up is negative. */
export interface Spot { hx: number; hy: number; cx: number; cy: number; top: number; left: number; right: number }
/** One pixel of the creature: place, palette slot, tone 0-4, how far around the loop, and whether it catches the light at the edge. */
type Paint = (x: number, y: number, m: number, t: number, ph: number, rim: boolean) => RGB;
export interface Theme {
  line: RGB;
  paint: Paint;
  deco: Ramp[];
  back: (p: Pix, s: Spot, f: number, ph: number) => void;
  front: (p: Pix, s: Spot, f: number, ph: number) => void;
}
const turn = (x: number, y: number, a: number): Pt => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const place = (pts: Pt[], x: number, y: number, a: number, k = 1): Pt[] => pts.map(([u, v]) => { const [p, q] = turn(u * k, v * k, a); return [x + p, y + q]; });
const ringDots = (p: Pix, x: number, y: number, r: number, n: number, m: number, t: number, off = 0, s = 1): void => { for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; p.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, m, t, s); } };

const SKY = R('#0a0722', '#17104a', '#2f1d7a', '#5a2f9e', '#a848b8'), GEMS = [R('#3d0820', '#8a1238', '#d42a55', '#ff6a8a', '#ffd0d8'), R('#0a1a4a', '#143c98', '#2a74e0', '#6ab4ff', '#d8f0ff'), R('#06321f', '#0c6a42', '#20a868', '#6ae09a', '#dcffe4'), R('#4a2404', '#a05a08', '#eca31c', '#ffd764', '#fff6d0'), R('#260a48', '#54209a', '#8f48e0', '#c794ff', '#f0e0ff')];
const ICE = R('#12306e', '#2a6cb8', '#62b4e6', '#b4e6fa', '#ffffff'), ROCK = R('#0c080f', '#1c141f', '#30232f', '#4a3643', '#745763'), LAVA = R('#6e1208', '#c8300c', '#ff6a14', '#ffb62e', '#fff3b0');
const IVORY = R('#8d7ba8', '#c0b2d4', '#e8e0ee', '#fffaf2', '#ffffff'), GOLD = R('#5e2f0c', '#a8640f', '#e6a21c', '#ffd75a', '#fff7c8'), HEAVEN = R('#5a74b8', '#8fb0ea', '#bcdcff', '#e4f4ff', '#ffffff');
const VOID = R('#040208', '#0a0614', '#140b24', '#22123c', '#3c2060'), BRASS = R('#3a1d0e', '#7a4516', '#b9772a', '#e6b254', '#ffeab0'), STEEL = R('#1d2230', '#3a4660', '#667898', '#9fb2c8', '#e6f0f6'), COPPER = R('#3c120c', '#7e2e1a', '#bb5a34', '#e8935e', '#ffd6b4');
const CHINA = R('#6d83a8', '#b4c6da', '#e6eef2', '#fbfdfb', '#ffffff'), JADE = R('#13483f', '#2a8068', '#5cb893', '#a4e2c0', '#e6fff0'), CHERRY = R('#8a2850', '#d05a86', '#f795b5', '#ffc6d8', '#fff0f4'), BARK = R('#22100e', '#3e2019', '#653a2a', '#8f5c42', '#bd8a68');
const LAKE = R('#04141f', '#0b2f42', '#17566c', '#3a8c9e', '#a4dfdc'), PALE = R('#6b7688', '#a3adb4', '#d5d8cc', '#f4efd2', '#fffdf0'), REED = R('#07211f', '#12403a', '#25665a', '#4b9680', '#a8d8b8'), MOTH = R('#8a6f4a', '#cbb184', '#f0dfb0', '#fff6d8', '#ffffff');
const FEATHER: Pt[] = [[0, -1.6], [6, -2.4], [12, -1.6], [15.5, 0.4], [11, 1.7], [5, 1.7], [0, 1.2]];
const SHARD: Pt[] = [[-2.2, 0], [-2.8, -7], [0, -14], [2.4, -8], [2.2, 0]];

/** A wing of three rows of feathers. `spread` opens it, `up` lifts the tip. */
function wing(p: Pix, x: number, y: number, side: number, k: number, up: number, spread: number, small = false): void {
  const row = (n: number, len: number, a0: number, a1: number, out: number, d: number): void => {
    for (let i = n - 1; i >= 0; i--) {
      const q = i / (n - 1), a = a0 + (a1 - a0) * q - up * (1 - q * 0.6), root = turn(out * (1 - q) * 9 * k, 0, -0.75 - up);
      p.poly(place(FEATHER, root[0], root[1] + q * 3 * k, a, len * k * (1 - q * 0.38)).map(([u, v]): Pt => [x + side * u, y + v]), 0, { d: d + (i % 2) });
    }
  };
  row(small ? 5 : 8, 1.5, -1.15, -1.15 + spread, 1, -1);
  if (!small) row(6, 0.95, -1.05, -1.05 + spread * 0.85, 0.9, 0);
  const [ex, ey] = turn(10 * k, 0, -0.8 - up);
  p.limb(x, y, x + side * ex, y + ey, 4.2 * k, 2.4 * k, 1);
}
function gear(p: Pix, x: number, y: number, r: number, a: number, m: number, teeth: number): void {
  for (let i = 0; i < teeth; i++) { const q = a + (i / teeth) * TAU, w = (r * 1.5) / teeth; p.poly(place([[r * 0.8, -w], [r * 1.24, -w * 0.7], [r * 1.24, w * 0.7], [r * 0.8, w]], x, y, q), m, { soft: true }); }
  p.ell(x, y, r, r, m);
  p.ell(x, y, r * 0.68, r * 0.68, 3, { t: 0 });
  for (let i = 0; i < 4; i++) { const q = a + (i / 4) * TAU; p.limb(x, y, x + Math.cos(q) * r * 0.76, y + Math.sin(q) * r * 0.76, r * 0.24, r * 0.2, m, { soft: true }); }
  p.ell(x, y, r * 0.28, r * 0.28, 2);
}
const orbit = (p: Pix, s: Spot, ph: number, front: boolean, f: number): void => {
  const rx = 21 + f * 3, ry = 6, y = s.cy - 1, at = (a: number): Pt => [s.cx + Math.cos(a) * rx, y + Math.sin(a) * ry - Math.cos(a) * 5];
  for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; if (Math.sin(a) > 0 !== front) continue; const [u, v] = at(a); p.dot(u, v, 1, 2 + ((i + Math.round(ph * 12) * 3) % 9 < 3 ? 2 : 0)); }
  for (let k = 0; k <= f; k++) { const a = (ph + k / (f + 1)) * TAU; if (Math.sin(a) > 0 !== front) continue; const [u, v] = at(a), r = [3.1, 2.3, 1.8][k]; p.ell(u, v, r, r, [2, 3, 1][k]); if (!k) { p.dot(u - 4.6, v + 1, 2, 4); p.dot(u + 4.6, v - 1, 2, 4); } }
};

export const THEME: Record<RegaliaId, Theme> = {
  starborn: {
    line: [104, 84, 226],
    deco: [SKY, R('#3a2a90', '#6f58d8', '#a99aff', '#dcd6ff', '#ffffff'), R('#8a3a10', '#d8701e', '#ffb13c', '#ffe08a', '#fffbe0'), R('#0c5a78', '#1c9cc0', '#4fe0f0', '#b0fbff', '#ffffff')],
    // The sky does not move with the creature: the creature is a window.
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 255, 255] : [70, 230, 255];
      if (t === 0 && m !== 4) return [9, 6, 32];
      const a = ph * TAU, n = noise(x * 0.085 + Math.cos(a) * 0.35, y * 0.085 + Math.sin(a) * 0.35, 3) * 0.65 + noise(x * 0.21 - Math.cos(a) * 0.3, y * 0.21, 5) * 0.35;
      const s = rnd(x, y, 11);
      if (s < 0.055) { const q = wave(ph * (s < 0.02 ? 2 : 1) + s * 90); if (q > 0.3) return mix([120, 130, 255], [255, 255, 255], q); }
      if (m === 2) return mix([40, 190, 240], [220, 255, 255], t / 4);
      const k = n * 5.6 - 1.5 + (t - 2) * 0.55 + (m === 1 ? 0.7 : m === 4 ? -1 : 0), i = Math.max(0, Math.min(3.99, k)), c = mix(SKY[Math.floor(i)], SKY[Math.floor(i) + 1] ?? SKY[4], i % 1);
      return rim && t > 2 ? mix(c, [140, 226, 255], 0.75) : c;
    },
    back: (p, s, f, ph) => {
      if (f > 1) { p.ell(s.cx - 3, s.top + 3, 15, 15, 1, { t: 3 }); p.ell(s.cx + 2.5, s.top + 0.5, 13.4, 13.4, 0, { t: 0, soft: true }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 3 + i; p.dot(s.cx + 2 + Math.cos(a) * r, s.top + 1 + Math.sin(a) * r, 1, wave(ph + i * 0.3) > 0.4 ? 4 : 1); } }
      for (let i = 0; i < 4 + f * 3; i++) { const a = i * 2.399, r = 19 + (i % 4) * 3.5, x = s.cx + Math.cos(a) * r, y = s.cy + Math.sin(a) * r * 0.75 - 4, q = wave(ph + i * 0.37); if (q > 0.35) { p.dot(x, y, 1, 4); if (q > 0.75) { p.dot(x - 1.2, y, 1, 3); p.dot(x + 1.2, y, 1, 3); p.dot(x, y - 1.2, 1, 3); p.dot(x, y + 1.2, 1, 3); } } }
      orbit(p, s, ph, false, f);
    },
    front: (p, s, f, ph) => {
      orbit(p, s, ph, true, f);
      const n = [3, 5, 7][f];
      p.limb(s.hx - 5, s.hy - 0.4, s.hx + 5, s.hy - 0.4, 2.2, 2.2, 1, { t: 2 });
      for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) / n, x = s.hx + q * 13, y = s.hy - 2.6 - Math.cos(q * 3) * 0.6; p.poly([[x - 1.1, y + 1.5], [x, y - (i % 2 === f % 2 ? 5 : 2.6)], [x + 1.1, y + 1.5]], 1, { t: 3 + (Math.round(ph * 12 + i) % 4 === 0 ? 1 : 0), soft: true }); }
    },
  },
  molten: {
    line: [84, 12, 6],
    deco: [ROCK, LAVA, R('#a02008', '#f05010', '#ff8a1c', '#ffc83c', '#fff6c0'), R('#c8500c', '#ff9a1c', '#ffd23c', '#fff09a', '#ffffff')],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 1 ? [255, 250, 200] : [255, 160, 30];
      if (m === 2) return pick(LAVA, t * 0.7 + 1 + wave(ph + y * 0.05) * 0.9);
      const c = cells(x + noise(x * 0.3, y * 0.3, 2) * 2.4, y, 7.5, 21), heat = wave(ph - y * 0.045 + noise(x * 0.1, y * 0.1, 4)) * 0.8 + 0.2;
      if (c.seam < 1.15) return pick(LAVA, 1.6 + heat * 2.6);
      if (c.seam < 2.3) return mix(ROCK[Math.min(4, t)], [190, 44, 10], 0.35 + heat * 0.35);
      const b = pick(ROCK, t + (m === 1 ? 0.6 : 0) + (c.id > 0.6 ? 0.5 : 0));
      return rim && t > 2 ? mix(b, [255, 150, 60], 0.65) : b;
    },
    back: (p, s, f, ph) => {
      const n = 5 + f * 2;
      for (let i = 0; i < n; i++) {
        const q = i / (n - 1) - 0.5, x = s.cx + q * (26 + f * 5), h = (15 + f * 6) * (1 - Math.abs(q) * 0.9) + wave(ph * 2 + i * 0.37) * 6, y = s.cy + 8, w = Math.sin((ph + i * 0.21) * TAU) * 2;
        p.poly([[x - 4, y], [x - 4.6, y - h * 0.5], [x - 1 + w, y - h * 0.8], [x + w * 1.4, y - h - 12], [x + 2.2 + w, y - h * 0.75], [x + 4.6, y - h * 0.45], [x + 4, y]], 1, { soft: true, t: 1 + (i % 2) });
        p.poly([[x - 2, y], [x - 2.2, y - h * 0.4], [x + w, y - h * 0.85 - 4], [x + 2.4, y - h * 0.35], [x + 2, y]], 1, { soft: true, t: 3 });
      }
      if (f) for (const d of [-1, 1]) { p.poly([[s.cx + d * 5, s.cy], [s.cx + d * (15 + f * 2), s.cy - 7], [s.cx + d * (21 + f * 3), s.cy - 20 - f * 3], [s.cx + d * 12, s.cy - 13], [s.cx + d * 4, s.cy - 9]], 0, { d: 1 }); p.limb(s.cx + d * 7, s.cy - 5, s.cx + d * (17 + f * 2), s.cy - 15 - f * 2, 1.6, 0.6, 1, { t: 3, soft: true }); }
    },
    front: (p, s, f, ph) => {
      for (const d of [-1, 1]) { const k = 1 + f * 0.28; p.limb(s.hx + d * 2.4, s.hy + 1, s.hx + d * 6.6 * k, s.hy - 3 * k, 3 * k, 2.2 * k, 0, { d: 1 }); p.limb(s.hx + d * 6.6 * k, s.hy - 3 * k, s.hx + d * 6 * k, s.hy - 10 * k, 2.2 * k, 0.8, 1, { t: 3 }); }
      const h = 5 + f * 2 + wave(ph * 2) * 2.4, w = Math.sin(ph * TAU) * 1.4;
      p.poly([[s.hx - 2.4, s.hy], [s.hx - 2.8, s.hy - h * 0.5], [s.hx + w, s.hy - h * 1.5], [s.hx + 2.8, s.hy - h * 0.5], [s.hx + 2.4, s.hy]], 2, { soft: true, t: 2 }).poly([[s.hx - 1.1, s.hy], [s.hx + w * 0.6, s.hy - h * 0.8], [s.hx + 1.1, s.hy]], 2, { soft: true, t: 4 });
    },
  },
  winter: {
    line: [18, 40, 104],
    deco: [ICE, R('#3a6ab8', '#76b2ee', '#b4defc', '#e6f8ff', '#ffffff'), R('#5a4ab0', '#8a86e6', '#b8c0ff', '#e2e8ff', '#ffffff'), ICE],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 255, 255] : [30, 90, 220];
      const c = cells(x, y * 0.8, 6.5, 41), sweep = Math.abs(((x + y * 0.6) * 0.022 - ph + 9) % 1) < 0.09;
      if (t === 0) return ICE[0];
      if (m === 2) return pick(R('#5a4ab0', '#8a86e6', '#b8c0ff', '#e2e8ff', '#ffffff'), t + (sweep ? 1 : 0));
      const b = pick(ICE, t - 0.4 + (c.id - 0.5) * 2.3 + (m === 1 ? 0.8 : m === 4 ? -1.2 : 0) + (sweep ? 1.3 : 0));
      return c.seam < 0.9 ? mix(b, [240, 252, 255], 0.6) : rim ? mix(b, [255, 255, 255], 0.45) : b;
    },
    back: (p, s, f, ph) => {
      const n = 7 + f * 2;
      for (let i = 0; i < n; i++) { const q = i / (n - 1) - 0.5, a = q * 2.7, k = (1.15 + f * 0.25) * (1 - Math.abs(q) * 0.45) * (i % 2 ? 0.72 : 1); p.poly(place(SHARD, s.cx + q * 13, s.cy - 1 + Math.abs(q) * 5, a, k * 1.35), i % 3 === 1 ? 2 : 0, { d: Math.round(ph * LOOPS) % n === i ? 2 : i % 2 }); }
    },
    front: (p, s, f, ph) => {
      const n = [3, 5, 5][f], k = 0.38 + f * 0.09;
      for (const i of [0, 4, 1, 3, 2].filter((q) => q < n)) { const q = (i - (n - 1) / 2) / n; p.poly(place(SHARD, s.hx + q * 11, s.hy + 1.6 - Math.cos(q * 3) * 1.4, q * 1.1, k * (i === (n - 1) / 2 ? 1.5 : 1)), 1, { d: Math.round(ph * LOOPS) % 6 === i ? 1 : 0 }); }
      p.dot(s.hx, s.hy - 1.4, 2, 1, 2);
    },
  },
  seraph: {
    line: [120, 72, 40],
    deco: [IVORY, GOLD, HEAVEN, GOLD],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 255, 255] : [40, 150, 255];
      const sweep = Math.abs(((x - y * 0.7) * 0.02 - ph + 9) % 1) < 0.07;
      if (m === 2) return pick(GOLD, t + (sweep ? 1 : 0));
      if (m === 4) return pick(GOLD, t - 0.6);
      if (t === 0) return [150, 96, 62];
      const c = m === 1 ? pick(HEAVEN, t) : pick(IVORY, t), f = Math.abs(noise(x * 0.13, y * 0.13, 8) - 0.5) < 0.022;
      return f && t < 4 ? GOLD[2] : sweep ? mix(c, [255, 255, 255], 0.7) : rim && t > 2 ? mix(c, [255, 232, 150], 0.6) : c;
    },
    back: (p, s, f, ph) => {
      const beat = Math.sin(ph * TAU), y = s.cy - 2, r = 12 + f * 3;
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, l = r * (i % 2 ? 1.12 : 1.4 + 0.12 * beat); p.poly([[s.cx + Math.cos(a - 0.05) * r, s.cy - 8 + Math.sin(a - 0.05) * r], [s.cx + Math.cos(a) * l, s.cy - 8 + Math.sin(a) * l], [s.cx + Math.cos(a + 0.05) * r, s.cy - 8 + Math.sin(a + 0.05) * r]], 1, { t: 3, soft: true }); }
      for (const d of [-1, 1]) {
        if (f > 1) wing(p, s.cx + d * 3, y + 5, d, 1.0, -0.75 - beat * 0.1, 1.0, true);
        wing(p, s.cx + d * 2, y, d, [0.95, 1.25, 1.42][f], 0.05 + beat * 0.16, 1.45);
        if (f > 1) wing(p, s.cx + d * 1.5, y - 6, d, 0.95, 0.42 + beat * 0.1, 0.8, true);
      }
    },
    front: (p, s, f, ph) => {
      const y = s.hy - 6 - f - wave(ph) * 1.2, r = 6 + f * 1.3;
      for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; p.dot(s.hx + Math.cos(a) * r, y + Math.sin(a) * r * 0.32, 1, Math.sin(a) > 0 ? 3 + ((i + Math.round(ph * 12) * 2) % 11 < 4 ? 1 : 0) : 2, 1); p.dot(s.hx + Math.cos(a) * r, y + 1 + Math.sin(a) * r * 0.32, 1, Math.sin(a) > 0 ? 2 : 1, 1); }
    },
  },
  eclipse: {
    line: [146, 44, 150],
    deco: [VOID, R('#8a1a3a', '#e0402a', '#ff8a32', '#ffd27a', '#fffbe8'), R('#2a0a4a', '#5a1a8a', '#9a3ae0', '#d08aff', '#f8e6ff'), R('#a0082a', '#ff1a3c', '#ff5a5a', '#ffb0a0', '#ffffff')],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 236, 200] : [255, 30, 50];
      if (rim && t > 0) return mix([214, 92, 255], [255, 236, 196], Math.min(1, t / 4 + wave(ph + y * 0.03) * 0.3));
      if (m === 2) return pick(R('#3a0a5a', '#7a1ab0', '#c03ad0', '#ff6ab0', '#ffd0c0'), t * 0.8 + wave(ph + x * 0.04));
      const n = noise(x * 0.12, y * 0.09 + Math.sin(ph * TAU) * 0.4, 6);
      return n > 0.72 ? mix(VOID[4], [150, 60, 200], 0.55) : pick(VOID, t * 0.95 + 0.6 + (n - 0.5) * 1.6);
    },
    back: (p, s, f, ph) => {
      const r = 14 + f * 3.4, x = s.cx, y = s.cy - 5 - f * 2, n = 24;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU, l = r * (1.22 + 0.42 * wave(ph + rnd(i, 3, 9) * 3) * (i % 3 ? 0.55 : 1)), w = 0.14; p.poly([[x + Math.cos(a - w) * r * 0.95, y + Math.sin(a - w) * r * 0.95], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + w) * r * 0.95, y + Math.sin(a + w) * r * 0.95]], i % 2 ? 2 : 1, { t: i % 2 ? 2 : 1, soft: true }); }
      p.ell(x, y, r * 1.1, r * 1.1, 1, { t: 2, soft: true }).ell(x, y, r * 1.05, r * 1.05, 1, { t: 4, soft: true }).ell(x + 0.6, y + 0.6, r * 0.96, r * 0.96, 0, { t: 0, soft: true });
      ringDots(p, x + 0.6, y + 0.6, r * 0.82, 26, 0, 3, ph * (TAU / 26) * 2);
      p.ell(x + r * 0.72, y - r * 0.72, 2.2, 2.2, 1, { t: 4, soft: true });
      for (const d of [-1, 1]) for (let i = 0; i < 1 + f; i++) { const w = Math.sin((ph + i * 0.3) * TAU) * 2, u = s.cx + d * (r * 0.75 + i * 4.2); p.limb(s.cx + d * r * 0.4, 0, u, -3 - i * 2, 3.4, 2.4, 0, { t: 2, soft: true }).limb(u, -3 - i * 2, u + d * (4 + w), -11 - i * 4 + w, 2.4, 0.8, 0, { t: 3, soft: true }); }
    },
    front: (p, s, f, ph) => {
      for (let i = 0; i < 6 + f * 3; i++) { const q = (ph + rnd(i, 1, 4)) % 1, x = s.cx + (rnd(i, 2, 4) - 0.5) * (s.right - s.left) * 1.2 + Math.sin((q + i * 0.3) * TAU) * 2; p.dot(x, 1 - q * (18 + f * 5), q > 0.55 ? 2 : 0, q > 0.55 ? 3 : 4, q < 0.4 ? 2 : 1); }
      for (const d of [-1, 0, 1]) p.poly([[s.hx + d * 3.4 - 1.3, s.hy + 1], [s.hx + d * 4.6, s.hy - (d ? 5 : 8) - f * 1.6], [s.hx + d * 3.4 + 1.3, s.hy + 1]], 2, { t: 3, soft: true });
    },
  },
  clockwork: {
    line: [38, 18, 14],
    deco: [BRASS, COPPER, R('#0c5a5a', '#1aa09a', '#50e6d0', '#b0fff0', '#ffffff'), STEEL],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [240, 255, 250] : [30, 200, 190];
      if (m === 2) return pick(R('#0c5a5a', '#1aa09a', '#50e6d0', '#b0fff0', '#ffffff'), t * 0.7 + wave(ph * 2 + y * 0.02) * 1.2);
      const r = m === 1 ? STEEL : m === 4 ? COPPER : BRASS;
      if (t === 0) return r[0];
      const row = Math.floor(y / 8), u = (((x + (row % 2) * 5) % 10) + 10) % 10, v = ((y % 8) + 8) % 8, sweep = Math.abs(((x + y) * 0.018 - ph + 9) % 1) < 0.06;
      if (v < 1 || u < 1) return pick(r, t - 1.9);
      if ((u < 3 && v < 3 && u >= 2 && v >= 2)) return pick(r, t + 1.4);
      return pick(r, t + (sweep ? 1.2 : 0) + (rim && t > 2 ? 0.8 : 0) - (v > 6 ? 0.5 : 0));
    },
    back: (p, s, f, ph) => {
      const a = ph * (TAU / 6), y = s.cy - 6;
      if (f > 1) gear(p, s.cx + 1, y - 13, 9, -a * 1.0 + 0.2, 3, 12);
      if (f) gear(p, s.cx + 15 + f, y + 3, 8.4 + f, -a * 1.0, 1, 12);
      gear(p, s.cx - 11 - f * 2, y, 11 + f * 2.2, a, 0, 12);
      // The winding key.
      const k = s.left - 1, w = Math.cos(ph * TAU), h = s.cy + 2;
      p.limb(k + 7, h, k - 4, h, 2, 2, 3).ell(k - 5, h - 4 * Math.abs(w) - 0.6, 2.6, 3.4 * Math.abs(w) + 0.9, 0).ell(k - 5, h + 4 * Math.abs(w) + 0.6, 2.6, 3.4 * Math.abs(w) + 0.9, 0);
    },
    front: (p, s, f, ph) => {
      const w = 4.2 + f * 0.9, y = s.hy + 0.6;
      p.poly([[s.hx - w - 1.6, y + 1], [s.hx - w - 1.6, y - 0.8], [s.hx + w + 1.6, y - 0.8], [s.hx + w + 1.6, y + 1]], 0);
      p.poly([[s.hx - w, y - 0.6], [s.hx - w + 0.6, y - 7 - f * 2], [s.hx + w - 0.6, y - 7 - f * 2], [s.hx + w, y - 0.6]], 3, { d: -1 });
      p.poly([[s.hx - w, y - 1.2], [s.hx - w, y - 3], [s.hx + w, y - 3], [s.hx + w, y - 1.2]], 1, { soft: true, t: 3 });
      p.ell(s.hx + w * 0.4, y - 3.6, 2, 2, 0, { d: 1 }).dot(s.hx + w * 0.4, y - 3.6, 2, 3 + Math.round(wave(ph)));
      for (let i = 0; i < 2 + f; i++) { const q = (ph + i / (2 + f)) % 1; p.ell(s.hx + Math.sin(q * 5 + i) * 2.4 - q * 4, y - 9 - f * 2 - q * 11, 1.2 + q * 1.8, 1 + q * 1.5, 3, { t: 4, soft: true }); }
    },
  },
  springs: {
    line: [58, 44, 84],
    deco: [CHINA, CHERRY, BARK, GOLD],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 255, 255] : [220, 70, 120];
      const c = cells(x, y, 11, 63), sweep = Math.abs(((x + y * 0.4) * 0.02 - ph + 9) % 1) < 0.1;
      if (m === 0 || m === 1) { if (c.seam < 1.25 && (c.id + c.id2) % 1 > 0.22) return pick(GOLD, 2 + (sweep ? 2 : 0) + (t > 2 ? 0.6 : 0)); }
      if (t === 0) return [96, 84, 130];
      if (m === 2) return pick(CHERRY, t);
      if (m === 4) return pick(JADE, t - 0.7);
      const r = m === 1 ? JADE : CHINA, u = ((x + Math.floor(y / 9) * 5) % 11 + 11) % 11, v = ((y % 9) + 9) % 9;
      if (m === 0 && t > 1 && ((Math.abs(u - 5) + Math.abs(v - 4) === 1) || (u === 5 && v === 4))) return u === 5 && v === 4 ? GOLD[3] : [92, 132, 206];
      return rim && t > 2 ? [255, 255, 255] : pick(r, t);
    },
    back: (p, s, f, ph) => {
      const sway = Math.sin(ph * TAU) * 0.7, b = (x0: number, y0: number, x1: number, y1: number, w: number): void => { p.limb(x0, y0, x1 + sway, y1, w, w * 0.45, 2); };
      // A cloud of blossom: many small ones, darker below, with a few open flowers.
      const puff = (x: number, y: number, r: number, k: number): void => {
        for (let i = 0; i < 9; i++) { const a = i * 2.399 + k, q = r * 0.92 * Math.sqrt(i / 9), v = Math.sin(a) * q * 0.8; p.ell(x + sway + Math.cos(a) * q * 1.15, y + v, r * 0.4, r * 0.36, 1, { soft: true, t: Math.max(1, Math.min(4, Math.round(2.6 - v * 0.42 + (rnd(i, k, 5) - 0.5) * 1.6))) }); }
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + k * 1.7, u = x + sway + Math.cos(a) * r * 0.6, v = y + Math.sin(a) * r * 0.45; for (const [m, n] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) p.dot(u + m, v + n, 1, 4); p.dot(u, v, 3, 2); }
      };
      const X = s.cx, Y = s.cy;
      b(X - 2, Y + 4, X - 8, Y - 14, 4); b(X + 2, Y + 4, X + 9, Y - 13, 3.6); b(X - 8, Y - 14, X - 18 - f, Y - 19 - f, 2.6); b(X + 9, Y - 13, X + 18 + f, Y - 18 - f, 2.4);
      puff(X - 18 - f, Y - 20 - f, 5.6 + f, 0); puff(X + 19 + f, Y - 19 - f, 5.2 + f, 1); puff(X - 10, Y - 19 - f, 5 + f, 2); puff(X + 10, Y - 20 - f, 5 + f, 3);
      if (f) { b(X - 8, Y - 13, X - 3, Y - 26 - f * 2, 2.4); puff(X - 2, Y - 27 - f * 2, 6.4 + f, 4); puff(X - 21 - f, Y - 11, 3.8 + f, 5); puff(X + 21 + f, Y - 10, 3.8 + f, 6); }
      if (f > 1) { puff(X - 13, Y - 28, 5.6, 7); puff(X + 11, Y - 29, 5.8, 8); }
    },
    front: (p, s, f, ph) => {
      for (let i = 0; i < 3 + f; i++) { const q = (i - (2 + f) / 2) * 3.3, y = s.hy + 0.6 + Math.abs(q) * 0.14; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; p.dot(s.hx + q + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, 1, i % 2 ? 3 : 2); } p.dot(s.hx + q, y, 3, 3); }
      for (let i = 0; i < 3 + f * 2; i++) { const q = (ph + i / (3 + f * 2)) % 1, x = s.cx - 22 + ((i * 17) % 44) + Math.sin(q * 6 + i) * 3; p.dot(x, s.top - 6 + q * (4 - s.top), 1, 3); p.dot(x + 1, s.top - 6 + q * (4 - s.top) + (i % 2), 1, 2); }
    },
  },
  rose: {
    line: [14, 10, 22],
    deco: [R('#0a0812', '#15101f', '#241c34', '#3a3050', '#6a5e88'), GEMS[0], GEMS[1], GEMS[3]],
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 255, 255] : [255, 220, 90];
      const c = cells(x, y, 9, 88);
      if (c.seam < 1.05 || t === 0) return [16, 11, 26];
      const set = m === 0 ? [1, 4, 1] : m === 1 ? [0, 4, 0] : m === 2 ? [3, 3, 0] : [2, 1, 2], g = GEMS[set[Math.floor(c.id * 3)]], glow = wave(ph + c.id * 2.7);
      return pick(g, t * 0.7 + 0.1 + glow * 1.1 + (rim ? 0.8 : 0));
    },
    back: (p, s, f, ph) => {
      const r = 16 + f * 3.4, x = s.cx, y = s.cy - 6 - f * 2, n = 12, a0 = ph * (TAU / 12) * 1, lit = Math.round(ph * LOOPS);
      p.ell(x, y, r + 1.6, r + 1.6, 3, { t: 1 }).ell(x, y, r + 0.4, r + 0.4, 0, { t: 0, soft: true });
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU, w = 0.2, g = [1, 2, 3][i % 3], hot = (i + lit) % 4 === 0 ? 1 : 0;
        p.poly([[x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42], [x + Math.cos(a - w) * r * 0.78, y + Math.sin(a - w) * r * 0.78], [x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97], [x + Math.cos(a + w) * r * 0.78, y + Math.sin(a + w) * r * 0.78]], g, { t: 1 + hot * 2, soft: true });
        p.ell(x + Math.cos(a + 0.26) * r * 0.9, y + Math.sin(a + 0.26) * r * 0.9, r * 0.075, r * 0.075, [2, 3, 1][i % 3], { t: 2, soft: true });
        if (i % 2 === 0) p.ell(x + Math.cos(a) * r * 0.27, y + Math.sin(a) * r * 0.27, r * 0.1, r * 0.1, 3, { t: 3, soft: true });
      }
    },
    front: (p, s, f) => {
      const k = 1 + f * 0.22;
      for (const [d, h] of [[-1, 6], [1, 6], [0, 10]]) { const x = s.hx + d * 4 * k; p.poly([[x - 1.9 * k, s.hy + 1.4], [x - 1.9 * k, s.hy - h * 0.45 * k], [x, s.hy - h * k], [x + 1.9 * k, s.hy - h * 0.45 * k], [x + 1.9 * k, s.hy + 1.4]], 3); p.poly([[x - 0.8 * k, s.hy], [x - 0.8 * k, s.hy - h * 0.4 * k], [x, s.hy - h * 0.7 * k], [x + 0.8 * k, s.hy - h * 0.4 * k], [x + 0.8 * k, s.hy]], d ? 2 : 1, { t: 3, soft: true }); }
    },
  },
  moonlit: {
    line: [10, 46, 66],
    deco: [PALE, LAKE, REED, MOTH],
    // Still water: the light lies on it in short strokes, and in a path below the moon.
    paint: (x, y, m, t, ph, rim) => {
      if (m === 3) return t > 2 ? [255, 255, 255] : [255, 232, 140];
      if (t === 0) return m === 2 ? PALE[0] : LAKE[0];
      if (m === 2) return pick(PALE, t);
      const a = ph * TAU, drift = Math.sin(a + y * 0.5) * 1.3, row = Math.floor((y + Math.sin(x * 0.28 + a) * 0.9) / 3), at = (((y + Math.sin(x * 0.28 + a) * 0.9) % 3) + 3) % 3;
      const path = Math.max(0, 1 - Math.abs(x + drift) / (6 + (row & 1) * 3)), lit = at < 1.1 && noise((x + drift * 2) * 0.24, row * 3.7, 71) > 0.66 - path * 0.36 - (t - 2) * 0.05;
      if (lit) return path > 0.3 ? pick(PALE, 2 + t * 0.5) : mix(LAKE[4], [255, 255, 255], 0.15 * t);
      const c = pick(m === 1 ? REED : LAKE, t * 0.86 + (noise(x * 0.09, y * 0.12 + Math.sin(a) * 0.3, 72) - 0.5) * 1.5 + (m === 4 ? -0.8 : 0));
      return rim && t > 1 ? mix(c, [226, 240, 224], 0.7) : c;
    },
    back: (p, s, f, ph) => {
      const r = 15.5 + f * 3.2, x = s.cx + 1, y = s.cy - 9 - f * 2;
      for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, q = wave(ph + i * 0.15); p.dot(x + Math.cos(a) * (r + 3.2 + (i % 2) * 1.4), y + Math.sin(a) * (r + 3.2 + (i % 2) * 1.4), 0, q > 0.5 ? 2 : 1); }
      p.ell(x, y, r, r, 0, { t: 3, soft: true }).ell(x + 1.4, y - 1.4, r * 0.86, r * 0.86, 0, { t: 4, soft: true });
      for (const [u, v, k] of [[-0.42, -0.34, 0.2], [0.3, -0.52, 0.13], [0.5, 0.05, 0.17], [-0.62, 0.2, 0.12], [-0.12, -0.72, 0.09], [0.66, -0.3, 0.08]] as const) p.ell(x + u * r, y + v * r, k * r, k * r * 0.86, 0, { t: 2, soft: true }).ell(x + u * r + 0.5, y + v * r + 0.5, k * r * 0.72, k * r * 0.6, 0, { t: 3, soft: true });
      // A strip of cloud that never quite covers it.
      if (f) { const w = Math.sin(ph * TAU) * 1.6; p.limb(x - r * 1.05 + w, y + r * 0.34, x - r * 0.1 + w, y + r * 0.3, 1.8, 0.9, 1, { t: 2, soft: true }).limb(x + r * 1.1 - w, y - r * 0.1, x + r * 0.42 - w, y - r * 0.06, 1.5, 0.8, 1, { t: 2, soft: true }); }
      for (const d of [-1, 1]) for (let i = 0; i < 2 + f; i++) {
        const u = s.cx + d * (15 + f * 2 + i * 3.1), h = 19 - i * 3.2 + f * 3.4, b = Math.sin((ph + i * 0.2 + (d > 0 ? 0.35 : 0)) * TAU) * 1.1 + d * i * 0.9;
        p.limb(u, 1, u + b, -h, 1.5, 0.9, 2, { t: 2 });
        if (i % 2 === 0) p.limb(u + b * 0.9, -h + 1, u + b, -h - 4.6, 2.6, 2.4, 3, { t: 0 }); else p.poly([[u, 1], [u + d * 5 + b, -h * 0.62], [u + d * 1.6, 1]], 2, { t: 1 });
      }
    },
    front: (p, s, f, ph) => {
      const k = 1 + f * 0.24, y = s.hy - 4.6 * k, n = 14, arc: Pt[] = [];
      // The new moon, worn as a crown: open at the top.
      for (let i = 0; i <= n; i++) { const a = -0.32 + (i / n) * (Math.PI + 0.64); arc.push([s.hx + Math.cos(a) * 5.4 * k, y + Math.sin(a) * 5.4 * k]); }
      for (let i = n; i >= 0; i--) { const a = -0.32 + (i / n) * (Math.PI + 0.64); arc.push([s.hx + Math.cos(a) * 4.5 * k, y - 2.1 * k + Math.sin(a) * 4.7 * k]); }
      p.poly(arc, 0, { t: 4 });
      p.dot(s.hx, y - 1.4 * k, 0, 4, 1.6);
      const w = (s.right - s.left) * 0.5;
      for (let i = 0; i < 2; i++) { const q = (ph + i * 0.5) % 1; for (let j = 0; j < 26; j++) { const a = (j / 26) * TAU; if (Math.sin(a) > -0.2 && (j + i) % 3) p.dot(s.cx + Math.cos(a) * w * (0.7 + q * 0.75), 0.5 + Math.sin(a) * 3.4 * (0.5 + q * 0.8), 1, q < 0.6 ? 4 : 3); } }
      for (let i = 0; i < 2 + f; i++) { const a = (ph + i / (2 + f)) * TAU; moth(p, s.cx + Math.cos(a) * (17 + f * 2 + i), s.cy - 11 - f * 3 + Math.sin(a * 2 + i) * 5 - i * 2.5, 0.82 + (i % 2) * 0.2, ph * 3 + i * 0.3); }
    },
  },
};

/** Two wings that open and close, seen from behind. */
function moth(p: Pix, x: number, y: number, k: number, beat: number): void {
  const w = 0.35 + 0.65 * Math.abs(Math.cos(beat * TAU));
  for (const d of [-1, 1]) { p.poly([[x, y - 0.4 * k], [x + d * 3.6 * k * w, y - 3.1 * k], [x + d * 4 * k * w, y - 0.6 * k], [x, y + 0.8 * k]], 3, { t: 3, soft: true }); p.poly([[x, y], [x + d * 2.7 * k * w, y + 0.5 * k], [x + d * 1.9 * k * w, y + 2.5 * k], [x, y + 1.3 * k]], 3, { t: 2, soft: true }); }
  p.dot(x, y, 3, 0).dot(x, y + 1, 3, 1);
}
/** Find the head, the back and the size of whatever has been drawn. */
function measure(p: Pix, cx: number, base: number, k: number): Spot {
  let n = 0, sx = 0, sy = 0, top = p.h, left = p.w, right = 0, tx = cx;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.m[y * p.w + x] >= 0) { n++; sx += x; sy += y; if (y < top) { top = y; tx = x; } if (x < left) left = x; if (x > right) right = x; }
  if (!n) return { hx: 0, hy: -30, cx: 0, cy: -15, top: -30, left: -10, right: 10 };
  let hx = p.eyeAt ? p.eyeAt[0] - 1 : tx, hy = top;
  if (p.eyeAt) {
    hx = Math.max(left + 2, Math.min(right - 2, hx));
    hy = p.eyeAt[1];
    // Up to the crown of the head, but not up along an ear or a horn.
    for (let y = hy; y > hy - 11 * k && y > 0; y--) { let w = 0; for (let q = -3; q <= 3; q++) if (p.m[y * p.w + Math.round(hx + q * k)] >= 0) w++; if (w < 5) break; hy = y; }
  }
  return { hx: (hx - cx) / k, hy: (hy - base) / k, cx: (sx / n - cx) / k, cy: (sy / n - base) / k, top: (top - base) / k, left: (left - cx) / k, right: (right - cx) / k };
}
/** One frame of a creature in regalia. `draw` puts the creature on the sheet it is given. */
export function robe(id: RegaliaId, form: number, w: number, h: number, base: number, k: number, ph: number, draw: (p: Pix) => void): HTMLCanvasElement {
  const th = THEME[id], blank: Ramp = R('#000000', '#000000', '#000000', '#000000', '#000000'), body = new Pix(w, h, [blank, blank, blank, blank, blank]);
  body.view(w / 2, base, k);
  draw(body);
  const spot = measure(body, w / 2, base, k), layer = (paint: Theme['back']): Pix => { const p = new Pix(w, h, th.deco); p.view(w / 2, base, k); paint(p, spot, form, ph); return p; };
  const back = layer(th.back), front = layer(th.front);
  const c = back.bake(mix(th.line, [0, 0, 0], 0.35)), g = c.getContext('2d')!;
  g.drawImage(body.bake(th.line, (x, y, m, t, rim) => th.paint(x, y, m, t, ph, rim)), 0, 0);
  g.drawImage(front.bake(mix(th.line, [0, 0, 0], 0.35)), 0, 0);
  return c;
}
