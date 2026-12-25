import { hex, mix, Pix, ramp, type RGB, type Pt } from './pixel';

/** Landscapes: a dithered sky and three wrapping silhouette layers per region, painted once at low resolution. */
type Motif = (m: Mask, r: () => number, depth: number) => void;
interface Theme {
  sky: [string, string, string, string];
  sun: { x: number; y: number; r: number; c: string } | null;
  layers: [string, string, string];
  ground: [string, string, string];
  mote: string;
  motif: Motif;
}
export const TILE = 384;
const LH = 130;

class Mask {
  readonly d = new Uint8Array(TILE * LH);
  set(x: number, y: number, v = 1): void {
    y = Math.floor(y);
    if (y < 0 || y >= LH) return;
    this.d[y * TILE + (((Math.floor(x) % TILE) + TILE) % TILE)] = v;
  }
  /** Rolling land whose period matches the tile, so it wraps without a seam. */
  hills(base: number, amp: number, r: () => number): (x: number) => number {
    const ph = [r() * 6, r() * 6, r() * 6];
    const f = (x: number): number => base + (Math.sin((x / TILE) * Math.PI * 4 + ph[0]) * 0.55 + Math.sin((x / TILE) * Math.PI * 10 + ph[1]) * 0.3 + Math.sin((x / TILE) * Math.PI * 22 + ph[2]) * 0.15) * amp;
    for (let x = 0; x < TILE; x++) for (let y = Math.floor(f(x)); y < LH; y++) this.set(x, y);
    return f;
  }
  box(x: number, y: number, w: number, h: number, v = 1): void {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.set(x + i, y + j, v);
  }
  disc(cx: number, cy: number, rx: number, ry: number, v = 1): void {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) this.set(cx + x, cy + y, v);
  }
  cone(cx: number, top: number, bottom: number, half: number, lean = 0): void {
    for (let y = top; y < bottom; y++) {
      const t = (y - top) / (bottom - top);
      const c = cx + lean * (1 - t);
      for (let x = -half * t; x <= half * t; x++) this.set(c + x, y);
    }
  }
}
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ruins: Motif = (m, r, k) => {
  const f = m.hills(78 + k * 14, 7, r);
  for (let i = 0; i < 9 - k * 2; i++) {
    const x = (i + r() * 0.7) * (TILE / (9 - k * 2)), w = 7 + r() * 9 + k * 3, h = 20 + r() * 34, y = f(x) - h + 8;
    m.box(x, y, w, h);
    for (let j = 0; j < w; j += 3) m.box(x + j, y - r() * 7, 3, 8);
    for (let wy = y + 7; wy < y + h - 8; wy += 9) if (r() < 0.75) m.box(x + w / 2 - 1, wy, 3, 4, 0);
  }
};
const arches: Motif = (m, r, k) => {
  const f = m.hills(92 + k * 11, 3, r);
  for (let i = 0; i < 6 - k; i++) {
    const x = (i + r() * 0.5) * (TILE / (6 - k)), w = 34 + r() * 16, h = 34 + r() * 22, y = f(x) - h + 6;
    m.box(x, y, w, h);
    m.disc(x + w / 2, y + h * 0.52, w * 0.32, h * 0.34, 0);
    m.box(x + w * 0.19, y + h * 0.52, w * 0.64, h, 0);
    m.box(x - 2, y - 3, w + 4, 4);
    if (r() < 0.5) m.box(x + w * 0.6, y - 5, w * 0.5, 14, 0);
  }
  for (let x = 0; x < TILE; x++) for (let y = Math.floor(f(x)); y < LH; y++) m.set(x, y);
};
const caps: Motif = (m, r, k) => {
  const f = m.hills(86 + k * 13, 5, r);
  for (let i = 0; i < 10 - k * 2; i++) {
    const x = (i + r() * 0.8) * (TILE / (10 - k * 2)), h = 24 + r() * 42, w = 11 + r() * 15, y = f(x) - h;
    m.box(x - 2, y, 4 + k, h + 8);
    for (let q = -w; q <= w; q++) for (let j = 0; j < (w * 0.55) * Math.sqrt(1 - (q / w) ** 2); j++) m.set(x + q, y - j + 3);
    if (r() < 0.6) { m.disc(x + w * 0.8, y + h * 0.45, 6, 3); m.box(x, y + h * 0.45, w * 0.7, 2); }
  }
};
const isles: Motif = (m, r, k) => {
  if (k === 2) { const f = m.hills(112, 4, r); for (let i = 0; i < 5; i++) m.cone(i * 80 + r() * 40, f(i * 80) - 26 - r() * 14, 126, 9, 6); return; }
  for (let i = 0; i < 6 - k; i++) {
    const x = (i + r() * 0.5) * (TILE / (6 - k)) + 20, y = 34 + r() * 40 + k * 14, w = 18 + r() * 20;
    m.disc(x, y, w, 4);
    for (let q = -w; q <= w; q++) for (let j = 0; j < (1 - Math.abs(q) / w) * (16 + 6 * Math.sin(q)); j++) m.set(x + q, y + j);
    m.cone(x - w * 0.4, y - 14 - r() * 10, y, 5);
    m.box(x + w * 0.3, y - 12, 3, 12);
    if (r() < 0.7) for (let q = 0; q < 30; q++) m.set(x + w + q, y + Math.sin((q / 30) * Math.PI) * 5 - 1);
  }
};
const spires: Motif = (m, r, k) => {
  const f = m.hills(94 + k * 12, 5, r);
  for (let i = 0; i < 12 - k * 2; i++) {
    const x = (i + r() * 0.8) * (TILE / (12 - k * 2)), h = 26 + r() * 48;
    m.cone(x, f(x) - h, f(x) + 6, 4 + r() * 5, (r() - 0.5) * 8);
    if (r() < 0.5) m.cone(x + 7, f(x) - h * 0.55, f(x) + 6, 4);
  }
};
const shards: Motif = (m, r, k) => {
  const f = m.hills(98 + k * 11, 6, r);
  for (let i = 0; i < 9 - k * 2; i++) {
    const x = (i + r() * 0.8) * (TILE / (9 - k * 2)), h = 30 + r() * 40;
    m.cone(x, f(x) - h, f(x) + 6, 7 + r() * 5, (r() - 0.5) * 34);
    const fy = 26 + r() * 34, s = 4 + r() * 7;
    for (let y = -s; y <= s; y += 0.5) for (let q = -(s - Math.abs(y)) * 0.6; q <= (s - Math.abs(y)) * 0.6; q++) m.set(x + 24 + q, fy + y * 1.4);
  }
};
const homes: Motif = (m, r, k) => {
  const f = m.hills(76 + k * 14, 8, r);
  for (let i = 0; i < 22 - k * 6; i++) { const x = r() * TILE, h = 12 + r() * 14 + k * 4; for (let q = 0; q < 3; q++) m.cone(x, f(x) - h + q * h * 0.24, f(x) - h + q * h * 0.24 + h * 0.5, 3 + q * 2 + k); }
};

const T = (sky: Theme['sky'], sun: Theme['sun'], layers: Theme['layers'], ground: Theme['ground'], mote: string, motif: Motif): Theme => ({ sky, sun, layers, ground, mote, motif });
export const THEMES: Record<string, Theme> = {
  cinder: T(['#47203f', '#a83c45', '#f0854a', '#ffd48c'], { x: 0.7, y: 52, r: 19, c: '#fff0b8' }, ['#b4524a', '#7d3344', '#521f3a'], ['#c9654a', '#8f3d42', '#4d1d35'], '#ffb45c', ruins),
  reach: T(['#133a63', '#24819a', '#86d2c2', '#f6f2c4'], { x: 0.28, y: 42, r: 13, c: '#fffbe0' }, ['#4fa3a6', '#2b7488', '#174c66'], ['#63c2b0', '#2b7f86', '#12445c'], '#d8fff0', arches),
  rot: T(['#17402f', '#3f8448', '#aacb62', '#f4f0ae'], { x: 0.6, y: 34, r: 16, c: '#fbffd0' }, ['#6fa552', '#3d7845', '#205238'], ['#8fb04a', '#4c7a35', '#1f4430'], '#e8ff9a', caps),
  span: T(['#3b47a8', '#7793e6', '#cfcdf6', '#ffe6d0'], { x: 0.78, y: 30, r: 12, c: '#ffffff' }, ['#a6aee6', '#7a7dcb', '#4f4d9f'], ['#e6def4', '#a49bd6', '#554c9c'], '#ffffff', isles),
  pyre: T(['#4a3b42', '#97767a', '#e3c7b0', '#fff2e0'], { x: 0.4, y: 40, r: 17, c: '#ffffff' }, ['#cfb3a8', '#a08085', '#6e5058'], ['#f4e8da', '#c4a69c', '#745258'], '#ffffff', spires),
  hollow: T(['#0d0818', '#34114a', '#9a2361', '#ff7a8c'], { x: 0.55, y: 40, r: 22, c: '#12061c' }, ['#6a1d62', '#431349', '#240a30'], ['#8a2f74', '#4c1756', '#1c0828'], '#ff8fb4', shards),
  // Under the First Bell. The light comes from the hand.
  below: T(['#0b0a1c', '#1d1f42', '#4a4470', '#d9a441'], { x: 0.5, y: 46, r: 15, c: '#ffe6a0' }, ['#3a3560', '#262347', '#151330'], ['#5a4f86', '#322c58', '#120f28'], '#ffd98a', arches),
  home: T(['#23395c', '#5d7f9c', '#f0b483', '#ffe6ae'], { x: 0.2, y: 50, r: 15, c: '#fff6cf' }, ['#7d9a8a', '#4f7668', '#2f5550'], ['#8fae58', '#5b8447', '#2f5440'], '#ffe08a', homes),
};

/** The same places under a cold moon. */
export const themeOf = (id: string): Theme => {
  if (THEMES[id]) return THEMES[id];
  const a = THEMES[id.replace(/2$/, '')] ?? THEMES.home, css = (c: RGB): string => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
  const cool = (c: string, k: number, dark: number): string => { const q = hex(c), l = (q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15) / 255; return css(mix(q, [30 + 120 * l, 60 + 150 * l, 120 + 135 * l], k).map((v) => v * dark) as RGB); };
  const n: Theme = { ...a, sky: ['#070b22', cool(a.sky[1], 0.75, 0.42), cool(a.sky[2], 0.7, 0.55), cool(a.sky[3], 0.6, 0.78)], sun: { x: 1 - (a.sun?.x ?? 0.3), y: 34, r: 12, c: '#f2f6ff' }, layers: a.layers.map((c, i) => cool(c, 0.62, [0.62, 0.55, 0.5][i])) as Theme['layers'], ground: a.ground.map((c, i) => cool(c, 0.5, [0.7, 0.62, 0.55][i])) as Theme['ground'], mote: '#bfe4ff' };
  THEMES[id] = n;
  return n;
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export interface Land {
  sky: HTMLCanvasElement;
  layers: HTMLCanvasElement[];
  ground: HTMLCanvasElement;
  theme: Theme;
}
const lands = new Map<string, Land>();

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function paintSky(t: Theme): HTMLCanvasElement {
  const W = 260, H = LH;
  const [c, g] = canvas(W, H);
  const im = g.createImageData(W, H);
  const cols = t.sky.map(hex);
  const steps = 12;
  const at = (q: number): RGB => {
    const v = Math.max(0, Math.min(2.999, q * 3));
    return mix(cols[Math.floor(v)], cols[Math.floor(v) + 1], v % 1);
  };
  const r = seeded(7);
  const stars = new Set<number>();
  for (let i = 0; i < 26; i++) stars.add(Math.floor(r() * 34) * W + Math.floor(r() * W));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = Math.pow(Math.min(1, y / 100), 0.85) * steps;
      const q = (Math.floor(v) + (v % 1 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)) / steps;
      let col = at(q);
      if (t.sun) {
        const d = Math.hypot(x - t.sun.x * W, y - t.sun.y);
        const sc = hex(t.sun.c);
        if (d < t.sun.r) col = sc;
        else if (d < t.sun.r * 2.1 && (d - t.sun.r) / (t.sun.r * 1.1) < (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 + 0.05) col = mix(col, t === THEMES.hollow ? hex('#ff7a8c') : sc, 0.4);
      }
      if (stars.has(y * W + x)) col = mix(col, [255, 255, 255], 0.7);
      const i = (y * W + x) * 4;
      im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}

function paintLayer(t: Theme, k: number, seed: number): HTMLCanvasElement {
  const m = new Mask();
  t.motif(m, seeded(seed + k * 31), k);
  const [c, g] = canvas(TILE, LH);
  const im = g.createImageData(TILE, LH);
  const base = hex(t.layers[k]);
  const lit = mix(base, hex(t.sky[3]), 0.4);
  const haze = mix(base, hex(t.sky[2]), 0.35);
  for (let y = 0; y < LH; y++) {
    for (let x = 0; x < TILE; x++) {
      if (!m.d[y * TILE + x]) continue;
      const top = y === 0 || !m.d[(y - 1) * TILE + x];
      const side = !m.d[y * TILE + ((x + 1) % TILE)];
      const fog = (y - 60) / 80 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      const col = top || side ? lit : fog && k < 2 ? haze : base;
      const i = (y * TILE + x) * 4;
      im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}

function paintGround(t: Theme, seed: number): HTMLCanvasElement {
  const H = 60;
  const [c, g] = canvas(TILE, H);
  const r = seeded(seed + 99);
  const [a, b, d] = t.ground.map(hex);
  const css = (q: RGB): string => `rgb(${q.map(Math.round).join(',')})`;
  for (let y = 0; y < H; y++) {
    g.fillStyle = css(y < 2 ? mix(a, [255, 244, 210], 0.35) : y < 9 ? a : y < 22 ? mix(a, b, 0.75) : mix(b, d, Math.min(1, (y - 22) / 26)));
    g.fillRect(0, y, TILE, 1);
  }
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(r() * TILE), y = 4 + Math.floor(r() * 40), w = 2 + Math.floor(r() * 7);
    g.fillStyle = css(r() < 0.5 ? mix(b, d, 0.3) : mix(a, [255, 244, 210], y < 14 ? 0.25 : 0.02));
    g.fillRect(x, y, w, 1);
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(r() * TILE), h = 2 + Math.floor(r() * 4);
    g.fillStyle = css(mix(b, d, 0.25));
    g.fillRect(x, 6, 1, 1); g.fillRect(x + 1, 6 - h, 1, h + 1); g.fillRect(x + 2, 7 - h * 0.6, 1, h * 0.6);
  }
  return c;
}

export function land(id: string): Land {
  let l = lands.get(id);
  if (!l) {
    const theme = themeOf(id), base = id.replace(/2$/, '');
    const seed = base.length * 97 + base.charCodeAt(0);
    l = { theme, sky: paintSky(theme), layers: [0, 1, 2].map((k) => paintLayer(theme, k, seed)), ground: paintGround(theme, seed) };
    lands.set(id, l);
  }
  return l;
}

// ---------------------------------------------------------------- sanctuary buildings
type Draw = (p: Pix, k: number, w: number) => void;
const BUILD: Record<string, { pal: string[]; draw: Draw }> = {
  hearth: { pal: ['#b0643f', '#e2c79a', '#ff9a3c', '#ffe9a0', '#3a2030'], draw: (p, k, w) => {
    p.poly([[-14, 0], [-14, -14], [14, -14], [14, 0]], 1); p.poly([[-18, -13], [-8, -27], [8, -27], [18, -13]], 0); p.poly([[8, -20], [8, -33], [13, -33], [13, -18]], 1, { d: -1 });
    p.poly([[-4, 0], [-4, -9], [4, -9], [4, 0]], 4, { t: 0 }); p.ell(0, -2, 3.4, 4 + w * 0.6, 2, { soft: true }); p.ell(0, -1, 1.8, 2.6 + w * 0.4, 3, { soft: true, t: 4 }); for (const x of [-10, 8]) p.poly([[x, -5], [x, -10], [x + 4, -10], [x + 4, -5]], 3, { t: 4 });
    if (k > 1) { p.poly([[-26, 0], [-26, -10], [-13, -10], [-13, 0]], 1, { d: -1 }); p.poly([[-29, -9], [-24, -18], [-15, -18], [-11, -9]], 0); p.poly([[-21, -3], [-21, -7], [-18, -7], [-18, -3]], 3, { t: 4 }); }
    if (k > 2) { p.limb(0, -27, 0, -38, 1.4, 1.2, 4, { t: 2 }); p.poly([[0, -38], [10, -35], [0, -32]], 2); }
  } },
  well: { pal: ['#8c97a8', '#5b86c9', '#aee8ff', '#ffffff', '#26304a'], draw: (p, k, w) => {
    if (k > 1) p.poly([[-12, -20], [0, -31], [12, -20]], 1); p.limb(-9, -5, -9, -20, 2.4, 2.4, 0); p.limb(9, -5, 9, -20, 2.4, 2.4, 0); p.poly([[-13, 0], [-11, -9], [11, -9], [13, 0]], 0); p.ell(0, -9, 11.5, 3.4, 0, { d: 1 }); p.ell(0, -9, 8.6, 2.2, 2, { t: 3, soft: true }); p.ell(-1 + w, -9.4, 3, 1, 3, { t: 4, soft: true });
    p.ell(0, -17 + w * 1.4, 4 + k * 0.5, 4 + k * 0.5, 3); p.ell(2, -18 + w * 1.4, 3, 3.4, 2, { soft: true, t: 3 }); if (k > 2) for (const s of [-1, 1]) p.ell(s * 16, -12 - w * s, 1.8, 1.8, 2, { t: 4 });
  } },
  garden: { pal: ['#7fc6a4', '#d8f3c8', '#b56fd1', '#ffe58a', '#1f3f3a'], draw: (p, k, w) => {
    p.ell(0, -10, 16, 15, 0, { d: 0 }); p.poly([[-18, 0], [-18, -9], [18, -9], [18, 0]], 4, { t: 2 }); p.poly([[-15, -1], [-15, -8], [15, -8], [15, -1]], 1, { t: 3, soft: true }); for (const x of [-9, 0, 9]) p.limb(x, -1, x * 0.75, -23 + Math.abs(x) * 0.4, 1, 1, 4, { t: 2, soft: true });
    for (const [x, h] of [[-11, 7], [-4, 11], [5, 8], [12, 6]] as Pt[]) { p.limb(x, -2, x + w * 0.4, -h, 1.8, 1.4, 1, { t: 4 }); p.ell(x + w * 0.4, -h - 1, 4, 2.6, 2); p.dot(x, -h - 2, 3, 4); }
    if (k > 1) { p.limb(22, 0, 22 + w, -11, 2, 1.6, 1); p.ell(22 + w, -13, 5, 3.4, 2); } if (k > 2) { p.limb(-23, 0, -23 - w, -15, 2, 1.6, 1); p.ell(-23 - w, -17, 6, 4, 2); p.dot(-24, -18, 3, 4, 2); }
  } },
  loom: { pal: ['#a9804f', '#6f7ed6', '#ffe14f', '#ffffff', '#2a2348'], draw: (p, k, w) => {
    p.poly([[-13, 0], [-10, -34 - k * 2], [-7, -34 - k * 2], [-8, 0]], 0); p.poly([[8, 0], [7, -34 - k * 2], [10, -34 - k * 2], [13, 0]], 0); p.poly([[-14, -33 - k * 2], [-14, -37 - k * 2], [14, -37 - k * 2], [14, -33 - k * 2]], 0, { d: 1 });
    for (let x = -6; x <= 6; x += 2) p.limb(x, -33 - k * 2, x + w * 0.7, -5, 1, 1, x % 4 ? 1 : 3, { t: x % 4 ? 3 : 4, soft: true }); p.poly([[-8, -8 - k * 4], [-8, -14 - k * 5], [8, -14 - k * 5], [8, -8 - k * 4]], 1); p.poly([[1, -13 - k * 5], [-3, -9 - k * 4], [0, -9 - k * 4], [-2, -4 - k * 4], [4, -10 - k * 4], [1, -10 - k * 4]], 2, { t: 4 }); p.poly([[-15, 0], [-15, -3], [15, -3], [15, 0]], 0, { d: -1 }); if (k > 2) { p.ell(-12, -41 - k * 2, 3, 3, 2, { t: 4 }); p.ell(12, -41 - k * 2, 3, 3, 2, { t: 4 }); }
  } },
  forge: { pal: ['#77707e', '#b5533c', '#ff8b2e', '#ffeaa0', '#251a28'], draw: (p, k, w) => {
    p.poly([[-16, 0], [-16, -18], [12, -18], [12, 0]], 0); p.poly([[-19, -17], [-15, -24], [11, -24], [15, -17]], 1); p.poly([[-13, -22], [-13, -36 - k * 2], [-5, -36 - k * 2], [-5, -22]], 0, { d: -1 }); p.poly([[-14, -35 - k * 2], [-14, -38 - k * 2], [-4, -38 - k * 2], [-4, -35 - k * 2]], 1); p.poly([[-9, 0], [-9, -10], [-5, -13], [3, -13], [6, -10], [6, 0]], 4, { t: 0 }); p.ell(-1, -2, 6, 5 + w * 0.6, 2, { soft: true }); p.ell(-1, -1, 3.4, 3 + w * 0.4, 3, { t: 4, soft: true });
    p.poly([[14, 0], [15, -4], [13, -8], [24, -8], [21, -4], [22, 0]], 0); if (k > 1) p.poly([[14, -9], [23, -9], [22, -11], [15, -11]], 2, { t: 4 }); if (k > 2) { p.poly([[2, -23], [2, -33], [8, -33], [8, -23]], 0, { d: -1 }); }
  } },
  library: { pal: ['#7d5aa6', '#d9c8ef', '#ffd86b', '#fff8d8', '#2a1b40'], draw: (p, k) => {
    const h = 24 + k * 5; p.poly([[-10, 0], [-9, -h], [9, -h], [10, 0]], 1); p.poly([[-13, -h + 1], [0, -h - 17], [13, -h + 1]], 0); p.ell(0, -h - 18, 2, 2, 2, { t: 4 }); for (let y = -8; y > -h + 4; y -= 9) for (const x of [-6, 2]) p.poly([[x, y], [x, y - 5], [x + 4, y - 5], [x + 4, y]], 2, { t: 4 }); p.poly([[-3, 0], [-3, -6], [3, -6], [3, 0]], 4, { t: 1 });
    if (k > 0) { p.poly([[9, 0], [9, -14], [20, -14], [20, 0]], 1, { d: -1 }); p.poly([[7, -13], [14.5, -21], [22, -13]], 0); p.poly([[13, -5], [13, -9], [16, -9], [16, -5]], 2, { t: 4 }); } if (k > 2) { p.poly([[-20, 0], [-20, -18], [-9, -18], [-9, 0]], 1, { d: -1 }); p.poly([[-22, -17], [-14.5, -27], [-7, -17]], 0); }
  } },
  tower: { pal: ['#b9a489', '#8e4a4a', '#ffbf45', '#fff3c0', '#33212e'], draw: (p, k, w) => {
    const h = 30 + k * 4; p.poly([[-11, 0], [-8, -h + 12], [8, -h + 12], [11, 0]], 0); p.poly([[-10, -h + 13], [-10, -h + 9], [10, -h + 9], [10, -h + 13]], 0, { d: 1 }); p.limb(-7, -h + 9, -7, -h - 3, 2.6, 2.6, 0); p.limb(7, -h + 9, 7, -h - 3, 2.6, 2.6, 0); p.poly([[-4 + w, -h + 7], [-3 + w * 0.5, -h], [3 + w * 0.5, -h], [4 + w, -h + 7]], 2); p.dot(w, -h + 7, 3, 4, 2); p.poly([[-13, -h - 2], [0, -h - 16], [13, -h - 2]], 1); p.poly([[-3, 0], [-3, -8], [3, -8], [3, 0]], 4, { t: 0 }); p.ell(0, -h + 18 > -12 ? -14 : -h + 20, 3, 3, 3, { t: 4 }); if (k > 1) { p.limb(0, -h - 16, 0, -h - 22, 1.2, 1.2, 2, { t: 4 }); }
  } },
  grove: { pal: ['#6fae52', '#8a5b3a', '#b9d46a', '#e8c98a', '#24382a'], draw: (p, k, w) => {
    const tree = (x: number, y: number, s: number): void => { p.limb(x, y, x, y - 10 * s, 3 * s, 2.4 * s, 1); p.ell(x + w * 0.3, y - 15 * s, 8 * s, 7 * s, 0); p.ell(x - 3 * s + w * 0.3, y - 20 * s, 6 * s, 5 * s, 0); p.ell(x + 3 * s + w * 0.3, y - 21 * s, 4 * s, 3.4 * s, 2, { soft: true, t: 4 }); };
    tree(-11, -3, 0.9 + k * 0.08); tree(10, -5, 1 + k * 0.1); if (k > 1) tree(0, -8, 1.2); if (k > 2) tree(-19, -1, 0.7);
    for (const [x, y] of [[-4, 0], [3, 0], [-0.5, -4]] as Pt[]) { p.limb(x - 5, y - 2, x + 5, y - 2, 4.4, 4.4, 1); p.ell(x + 5, y - 2, 1.8, 2.2, 3, { t: 4 }); }
  } },
  quarry: { pal: ['#9a94a6', '#8a5b3a', '#cfc9d8', '#ffd86b', '#2a2236'], draw: (p, k, w) => {
    p.poly([[-20, 0], [-17, -13], [-8, -20 - k * 2], [2, -15], [6, 0]], 0); p.poly([[-6, 0], [-2, -10], [8, -14 - k * 2], [17, -8], [20, 0]], 0, { d: 1 }); p.poly([[-14, -10], [-8, -16], [-5, -12], [-10, -7]], 2, { t: 4, soft: true });
    if (k > 0) { p.limb(12, 0, 12, -30, 2.6, 2.2, 1); p.limb(12, -29, -5, -33, 2.2, 1.8, 1); p.limb(-4, -33, -4 + w, -22, 0.8, 0.8, 4, { t: 1 }); p.poly([[-8 + w, -22], [w, -22], [w, -16], [-8 + w, -16]], 2); }
    p.limb(8, -1, 15, -9, 1.6, 1.6, 1); p.poly([[11, -11], [18, -11], [20, -7], [15, -9]], 2, { t: 3 }); if (k > 1) { p.dot(-10, -5, 3, 4, 2); p.dot(2, -4, 3, 4, 2); p.dot(-15, -4, 3, 4); }
  } },
  store: { pal: ['#a8503f', '#d8b98a', '#8a5b3a', '#ffe9a0', '#2f1c24'], draw: (p, k) => {
    const h = 15 + k * 2; p.poly([[-17, 0], [-17, -h], [17, -h], [17, 0]], 1); p.poly([[-21, -h + 1], [-15, -h - 10], [0, -h - 15], [15, -h - 10], [21, -h + 1]], 0); p.poly([[-7, 0], [-7, -11], [7, -11], [7, 0]], 2); p.limb(-6, -1, 6, -10, 1, 1, 1, { t: 4, soft: true }); p.limb(6, -1, -6, -10, 1, 1, 1, { t: 4, soft: true }); p.ell(0, -h - 6, 2.6, 2.6, 3, { t: 4 });
    p.poly([[18, 0], [18, -8], [26, -8], [26, 0]], 2); if (k > 1) { p.poly([[-27, 0], [-27, -7], [-19, -7], [-19, 0]], 2); p.poly([[19, -8], [19, -14], [25, -14], [25, -8]], 2, { d: 1 }); }
  } },
  yard: { pal: ['#c69a5c', '#b8443f', '#e9dcc0', '#ffd86b', '#33212e'], draw: (p, k, w) => {
    p.ell(0, -2, 21, 6, 0, { d: -1 }); p.ell(0, -3, 17, 4, 2, { t: 2, soft: true }); p.limb(0, -3, 0, -21, 2.6, 2.6, 0); p.limb(-9 + w * 0.6, -15, 9 + w * 0.6, -15, 2.4, 2.4, 0); p.ell(w * 0.6, -13, 5, 6, 2); p.ell(w * 0.6, -23, 4, 4.4, 2); p.ell(w * 0.6, -13, 2.4, 3, 1, { t: 3 });
    for (const x of k > 0 ? [-19, 19] : [-19]) { p.limb(x, 0, x, -28 - k * 2, 1.8, 1.6, 0); p.poly([[x, -28 - k * 2], [x + 9, -26 - k * 2 + w], [x, -19 - k * 2]], 1); }
  } },
};
/** The four shrines share one shape around a floating sign. */
const shrine = (light: string, dark: string): { pal: string[]; draw: Draw } => ({ pal: ['#b7b0c4', light, dark, '#fff8e0', '#2a2038'], draw: (p, k, w) => {
  p.poly([[-16, 0], [-14, -4], [14, -4], [16, 0]], 0); p.poly([[-12, -4], [-10, -8], [10, -8], [12, -4]], 0, { d: 1 }); const h = 27 + k * 3;
  for (const s of [-1, 1]) { p.limb(s * 10, -7, s * 11, -h, 3.6, 3, 0); p.ell(s * 11, -h - 1, 2.6, 2.6, 1, { t: 4 }); }
  if (k > 0) p.poly([[-14, -h], [0, -h - 9], [14, -h], [11, -h + 2], [0, -h - 4], [-11, -h + 2]], 0); const y = -17 - w * 1.6, r = 5 + k * 0.7; p.ell(0, y, r, r + 1.6, 1); p.ell(0.6, y - 1, r * 0.55, r * 0.6, 3, { t: 4, soft: true });
  if (k > 1) for (const s of [-1, 1]) p.poly([[s * 17, 0], [s * 15.4, -10], [s * 18.6, -10]], 2); if (k > 2) p.ell(0, -h - 13 - w, 2.6, 2.6, 1, { t: 4 });
} });
Object.assign(BUILD, { sEmber: shrine('#ff7a45', '#b4371f'), sTide: shrine('#4fc0f0', '#126a9c'), sBloom: shrine('#7ed36a', '#2d7f33'), sStorm: shrine('#ffd23c', '#c07a08') });
export const tierOf = (lv: number): number => (lv >= 9 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0);
const bcache = new Map<string, HTMLCanvasElement[]>();
export function building(id: string, tier: number, size = 1): HTMLCanvasElement[] {
  const key = `${id}${tier}|${size}`;
  let f = bcache.get(key);
  if (!f) {
    const b = BUILD[id];
    const ramps = b.pal.map(ramp);
    f = [0, 1, 2, 3].map((i) => {
      const p = new Pix(72, 72, ramps);
      p.view(36, 66, (0.86 + tier * 0.09) * size);
      b.draw(p, tier, Math.sin((i / 4) * Math.PI * 2));
      return p.bake();
    });
    bcache.set(key, f);
  }
  return f;
}
