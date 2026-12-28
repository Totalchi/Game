import { hex, mix, Pix, ramp, type Pt, type RGB } from '../pixel';
import { seeded } from '../world';

/**
 * The land from above: a road that winds past ten stops, with woods, water and ruins around it.
 * Painted once per region and size, in its own pixels. Everything on it finds its own place, so it fits any window.
 */
export interface Look {
  /** Ground: deep, plain, pale. */
  land: [string, string, string];
  /** Road: rim, bed, light. */
  road: [string, string, string];
  /** What lies in the low places: deep, plain, light, and the face of the bank. */
  low: [string, string, string, string];
  /** How high the banks are. A void has high ones. */
  drop: number;
  /** How much of the land lies low, 0 to 1. */
  wet: number;
  bloom: string[];
  props: [Prop, number][];
  mote: string;
}
export type Prop = 'tree' | 'pine' | 'bare' | 'palm' | 'cap' | 'bush' | 'rock' | 'ruin' | 'shard' | 'candle' | 'spire' | 'stump' | 'pillar' | 'reed';

const LOOKS: Record<string, Look> = {
  cinder: { land: ['#8f4844', '#b8674e', '#d68f62'], road: ['#7a3a3c', '#e0aa78', '#f4cf9a'], low: ['#c4391f', '#ff7a26', '#ffd45c', '#4a1f30'], drop: 4, wet: 0.2, bloom: ['#ffd45c', '#ff8a34'], props: [['tree', 5], ['bare', 3], ['ruin', 2], ['rock', 2], ['bush', 3], ['stump', 1]], mote: '#ffb45c' },
  reach: { land: ['#4f9f8a', '#77bd97', '#a9d8a2'], road: ['#5d8f7c', '#ecdba6', '#fbf0c8'], low: ['#1f6f9a', '#2f97bd', '#9ce8ec', '#c9b98a'], drop: 3, wet: 0.36, bloom: ['#ffffff', '#ffd98a'], props: [['palm', 5], ['pillar', 2], ['ruin', 1], ['rock', 2], ['reed', 4], ['bush', 2]], mote: '#d8fff0' },
  rot: { land: ['#557f3e', '#7da54b', '#a4c561'], road: ['#5a6a34', '#c4a569', '#e3cc90'], low: ['#2f6a5a', '#4c927a', '#a5d79a', '#4a3a2c'], drop: 3, wet: 0.24, bloom: ['#fff3b0', '#ff9fc0'], props: [['tree', 6], ['cap', 4], ['bush', 3], ['rock', 1], ['stump', 1], ['reed', 1]], mote: '#e8ff9a' },
  span: { land: ['#8d88c8', '#b3aedf', '#d9d3f3'], road: ['#756fae', '#f0ddc6', '#fff4e2'], low: ['#6f8fe0', '#a3bdf4', '#f2f5ff', '#5d5796'], drop: 13, wet: 0.34, bloom: ['#ffffff', '#ffd6ea'], props: [['pine', 5], ['rock', 2], ['pillar', 2], ['bush', 2], ['shard', 1]], mote: '#ffffff' },
  pyre: { land: ['#b0928a', '#d2b9a8', '#ecdccb'], road: ['#8a6a68', '#8f7274', '#b39892'], low: ['#6a5460', '#857080', '#c7b6b8', '#54404c'], drop: 7, wet: 0.2, bloom: ['#fff2c0', '#ffffff'], props: [['bare', 4], ['candle', 4], ['spire', 3], ['rock', 2], ['ruin', 1], ['bush', 1]], mote: '#ffffff' },
  home: { land: ['#567f48', '#7ba653', '#a6c767'], road: ['#6b6a3c', '#d6b078', '#eed59c'], low: ['#2f6a7a', '#4a93a0', '#a5dcd0', '#5a4632'], drop: 3, wet: 0.1, bloom: ['#fff3b0', '#ff9f8a'], props: [['tree', 5], ['pine', 3], ['bush', 3], ['rock', 1], ['stump', 2]], mote: '#ffe08a' },
  below: { land: ['#2d2752', '#40376b', '#5a4f8a'], road: ['#241f45', '#75689f', '#9c8fc0'], low: ['#0a0818', '#17132f', '#ffd98a', '#3d3364'], drop: 9, wet: 0.26, bloom: ['#ffd98a', '#fff0c0'], props: [['pillar', 5], ['ruin', 3], ['rock', 2], ['candle', 3], ['shard', 1]], mote: '#ffd98a' },
  hollow: { land: ['#33174a', '#4f2562', '#763a7c'], road: ['#28103a', '#a678a8', '#d3a8cc'], low: ['#0e0518', '#1f0a2e', '#ff5f8a', '#5c2a60'], drop: 11, wet: 0.3, bloom: ['#ff8fb4', '#ffd0e4'], props: [['shard', 5], ['bare', 4], ['spire', 1], ['rock', 2], ['ruin', 1], ['bush', 2]], mote: '#ff8fb4' },
};
const LEAF: Record<string, [string, string]> = { cinder: ['#d9572f', '#f6a544'], reach: ['#2f9c80', '#8fd98a'], rot: ['#3f8045', '#9ccb58'], span: ['#a77fd6', '#f0c8f4'], pyre: ['#d8b06a', '#fff0c4'], hollow: ['#b93a80', '#ff9cc0'], home: ['#4a7f4c', '#a7cb61'], below: ['#7d6ab0', '#c9b6ff'] };
const STONE: Record<string, string> = { cinder: '#a3808a', reach: '#c9d0c2', rot: '#8f9a86', span: '#9a94c6', pyre: '#8c727c', hollow: '#6a3f7c', home: '#9a9388', below: '#7f76a2' };

/** The same land by moonlight. */
export const moonlit = (c: string, k = 0.62, dark = 0.62): string => { const q = hex(c), l = (q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15) / 255; return css(mix(q, [30 + 110 * l, 56 + 140 * l, 120 + 130 * l], k).map((v) => v * dark) as RGB); };
export const css = (c: RGB): string => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export function lookOf(id: string): { look: Look; leaf: [string, string]; stone: string; night: boolean } {
  const base = id.replace(/2$/, ''), a = LOOKS[base] ?? LOOKS.rot, night = id !== base, n = (c: string): string => (night ? moonlit(c) : c), three = <T extends string[]>(q: T): T => q.map(n) as T;
  return { night, leaf: three(LEAF[base] ?? LEAF.rot), stone: n(STONE[base] ?? STONE.rot), look: { ...a, land: three(a.land), road: three(a.road), low: [n(a.low[0]), n(a.low[1]), night ? moonlit(a.low[2], 0.4, 0.95) : a.low[2], n(a.low[3])], bloom: a.bloom.map((c) => (night ? moonlit(c, 0.4, 0.9) : c)) } };
}

/** Smooth noise on a grid, the same for the same seed. */
export function field(seed: number): (x: number, y: number) => number {
  const r = seeded(seed), N = 64, g = Array.from({ length: N * N }, () => r()), at = (x: number, y: number): number => g[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; };
}

// ---------------------------------------------------------------- things that stand on the land
const props = new Map<string, HTMLCanvasElement>();
/** One of a few drawings of the same kind of thing, drawn larger for what stands close by. Its feet are at 24, 57 times the size. */
export function thing(id: string, kind: Prop, v: number, z = 1): HTMLCanvasElement {
  const key = `${id}${kind}${v}@${z}`;
  let c = props.get(key);
  if (c) return c;
  const { leaf, stone, look, night } = lookOf(id), trunk = night ? '#3a3350' : id.startsWith('span') ? '#8a7fb0' : id.startsWith('hollow') ? '#33203f' : id.startsWith('pyre') ? '#c9b8ac' : id.startsWith('cinder') ? '#5a3238' : '#7a4c30';
  const p = new Pix(Math.ceil(48 * z), Math.ceil(60 * z), [trunk, leaf[0], leaf[1], stone, look.land[0], night ? '#ffe9a8' : '#ffd45c', '#f4ead8', '#d8503f', look.low[2]].map(ramp)), r = seeded(v * 77 + kind.length * 13 + 5);
  p.view(24 * z, 57 * z, z);
  const s = 0.86 + r() * 0.3, lean = (r() - 0.5) * 3;
  switch (kind) {
    case 'tree': {
      p.limb(0, 0, lean * 0.4, -12 * s, 4.4 * s, 3.4 * s, 0);
      const c0 = r() < 0.75 ? 1 : 2; p.ell(lean - 7 * s, -17 * s, 7.4 * s, 6.6 * s, c0); p.ell(lean + 7 * s, -17 * s, 7.4 * s, 6.6 * s, c0); p.ell(lean, -23 * s, 10 * s, 9.6 * s, c0, { soft: true }); p.ell(lean - 3 * s, -29 * s, 6 * s, 4.6 * s, c0, { soft: true, d: 1 });
      for (let i = 0; i < 9; i++) { const a = r() * 6.3, q = r() * 9; p.dot(lean + Math.cos(a) * q, -20 * s + Math.sin(a) * q * 0.8, r() < 0.5 ? 2 : c0, r() < 0.6 ? 4 : 1, r() < 0.4 ? 2 : 1); } break;
    }
    case 'pine': p.limb(0, 0, 0, -9, 3.4, 3, 0); for (let k = 0; k < 4; k++) { const y = -6 - k * 7 * s, w = (12 - k * 2.6) * s; p.poly([[-w, y], [w, y], [0, y - 13 * s]], k > 2 ? 2 : 1, { d: k > 1 ? 0 : -0.4 }); } break;
    case 'bare': p.limb(0, 0, lean * 0.5, -15 * s, 4, 2.6, 0); p.limb(lean * 0.4, -10 * s, -8 * s, -21 * s, 2.4, 1.2, 0); p.limb(lean * 0.5, -14 * s, 7 * s, -25 * s, 2.4, 1.2, 0); p.limb(lean * 0.4, -13 * s, lean, -29 * s, 2.2, 1, 0); p.limb(-5 * s, -17 * s, -12 * s, -18 * s, 1.4, 1, 0); p.limb(5 * s, -21 * s, 12 * s, -20 * s, 1.4, 1, 0); if (v % 2) for (let i = 0; i < 7; i++) p.ell((r() - 0.5) * 22, -18 - r() * 12, 1.7, 1.5, 1 + (i % 2), { soft: true }); break;
    case 'palm': p.limb(0, 0, 3 + lean, -18 * s, 3.6, 2.6, 0); for (const [x, y] of [[-12, -3], [-9, 4], [12, -3], [9, 4], [-5, -8], [6, -8]]) p.limb(3 + lean, -19 * s, 3 + lean + x * s, -20 * s + y, 4, 1.4, y > 0 ? 1 : 2); break;
    case 'cap': { const red = r() < 0.55; p.limb(0, 0, lean * 0.3, -13 * s, 5.4 * s, 4 * s, 6); p.ell(lean * 0.3, -14 * s, 5.6 * s, 2, 6, { d: -1 }); const y = -15 * s; p.poly([[-12 * s, y], [-10 * s, y - 6 * s], [-5 * s, y - 10 * s], [5 * s, y - 10 * s], [10 * s, y - 6 * s], [12 * s, y]], red ? 7 : 2); for (const [x, q] of [[-6, 4], [1, 7], [6, 3], [-1, 3]]) p.ell(x * s, y - q * s, 1.5, 1.2, 6, { soft: true, t: 4 }); if (v % 2) { p.limb(11, 0, 11, -5, 2.6, 2.2, 6); p.ell(11, -7, 4.4, 2.8, red ? 7 : 2); } break; }
    case 'bush': p.ell(-4 * s, -4 * s, 5.4 * s, 4.6 * s, 1); p.ell(4 * s, -4 * s, 5.4 * s, 4.6 * s, 1); p.ell(0, -7 * s, 6 * s, 5 * s, 1, { soft: true }); for (const [x, y] of [[-5, -6], [1, -9], [5, -5], [-1, -4]]) p.dot(x, y, 2, 4, r() < 0.5 ? 2 : 1); break;
    case 'rock': p.poly([[-9 * s, 0], [-10 * s, -5 * s], [-5 * s, -11 * s], [3 * s, -12 * s], [9 * s, -6 * s], [10 * s, 0]], 3); p.poly([[-7 * s, -5 * s], [-4 * s, -10 * s], [2 * s, -11 * s], [0, -5 * s]], 3, { soft: true, t: 4 }); if (v % 2) p.poly([[8, 0], [8, -4], [12, -6], [15, -3], [15, 0]], 3, { d: -1 }); break;
    case 'ruin': { const h = 15 + r() * 9; p.poly([[-14, 0], [-14, -h], [-9, -h - 3], [-5, -h + 2], [-1, -h + 1], [3, -9], [9, -7], [13, -4], [13, 0]], 3); p.poly([[-9, -4], [-9, -10], [-5, -10], [-5, -4]], 4, { t: 0 }); for (let i = 0; i < 8; i++) p.dot(-12 + r() * 20, -2 - r() * 9, 3, r() < 0.5 ? 1 : 4, 2); p.ell(-13, -h + 2, 3, 2, 1, { soft: true }); p.ell(8, -5, 4, 2, 1, { soft: true }); break; }
    case 'pillar': { const h = 16 + r() * 14; p.poly([[-6, 0], [-6, -3], [6, -3], [6, 0]], 3, { d: -1 }); p.poly([[-4, -3], [-4, -h], [-1, -h - 2], [2, -h + 1], [4, -h - 1], [4, -3]], 3); p.poly([[-1, -4], [-1, -h + 2], [0.4, -h + 2], [0.4, -4]], 3, { soft: true, t: 1 }); if (v % 2) { p.poly([[-6, -h], [-6, -h - 4], [6, -h - 4], [6, -h]], 3); } p.ell(-4, -5, 2.4, 3, 1, { soft: true }); break; }
    case 'shard': p.poly([[-5, 0], [-9 + lean, -16 * s], [-5 + lean, -26 * s], [0, -14], [2, 0]], 1); p.poly([[-5, 0], [-6 + lean, -16 * s], [-5 + lean, -26 * s], [-1, -10]], 2, { soft: true }); p.poly([[1, 0], [6, -15 * s], [10, -17 * s], [9, 0]], 1, { d: -1 }); p.poly([[-11, 0], [-14, -8], [-9, -9], [-6, 0]], 1); break;
    case 'candle': for (const [x, q] of v % 2 ? [[-6, 9], [0, 15], [6, 7]] : [[-3, 12], [4, 8]]) { p.poly([[x - 2.6, 0], [x - 2.6, -q], [x + 2.6, -q], [x + 2.6, 0]], 6); p.ell(x, -q - 4, 1.8, 3, 5, { soft: true, t: 4 }); } p.ell(0, 0, 9, 2, 6, { d: -1 }); break;
    case 'spire': p.poly([[-8, 0], [-3 + lean, -34 * s], [0 + lean, -40 * s], [3, -20], [8, 0]], 3); p.poly([[-6, 0], [-2 + lean, -30 * s], [0, -10], [-1, 0]], 3, { soft: true, t: 4 }); p.poly([[5, 0], [9, -16 * s], [13, 0]], 3, { d: -1 }); break;
    case 'stump': p.poly([[-6, 0], [-5, -7], [5, -7], [6, 0]], 0); p.ell(0, -7, 5.4, 2.4, 6, { d: -1 }); p.ell(0, -7, 2.4, 1, 0, { soft: true, t: 3 }); p.limb(5, 0, 10, 0.6, 2.4, 1.4, 0); break;
    case 'reed': for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4, q = 7 + r() * 8; p.limb(x, 0, x + (r() - 0.5) * 4, -q, 1.2, 1, i % 2 ? 1 : 2, { soft: true }); if (i % 3 === 0) p.limb(x, -q, x, -q - 3, 2, 2, 0, { soft: true }); } break;
  }
  c = p.bake(night ? [16, 14, 40] : [42, 26, 46]);
  props.set(key, c);
  return c;
}
export const HALF: Record<Prop, number> = { tree: 13, pine: 11, bare: 9, palm: 11, cap: 11, bush: 9, rock: 10, ruin: 14, shard: 11, candle: 8, spire: 9, stump: 8, pillar: 6, reed: 7 };

// ---------------------------------------------------------------- the road
export interface Field { w: number; h: number; left: number; right: number; top: number; bottom: number; /** Where the things beside the road stand: left, top, right, bottom. */ camp: [number, number, number, number]; /** A phone held upright. */ tall?: boolean }
/** Ten stops in shares of the free part of the window: from the lower left up to the lair at the top. */
const STOPS: Pt[] = [[0.1, 0.9], [0.26, 0.98], [0.43, 0.86], [0.64, 0.97], [0.86, 0.88], [0.95, 0.6], [0.73, 0.56], [0.5, 0.62], [0.28, 0.52], [0.36, 0.17]];
/** The same on a phone: three bends, one above the other. */
const TALL: Pt[] = [[0.16, 0.93], [0.42, 1], [0.68, 0.91], [0.93, 0.98], [0.97, 0.6], [0.7, 0.53], [0.4, 0.62], [0.09, 0.56], [0.17, 0.2], [0.82, 0.08]];
/** The road goes on a little before the first stop and past the last one. */
export function route(f: Field): { stops: Pt[]; line: Pt[]; /** The first point of the line where somebody stands whole on the screen. */ from: number } {
  const at = ([x, y]: Pt): Pt => [Math.round(f.left + (f.right - f.left) * x), Math.round(f.top + (f.bottom - f.top) * y)], stops = (f.tall ? TALL : STOPS).map(at);
  const [a, b] = [stops[0], stops[9]], P: Pt[] = [[-30, a[1] - 26], [a[0] - 26, a[1] - 14], ...stops.slice(0, 9), ...(f.tall ? [at([0.5, 0.25])] : [at([0.07, 0.4]), at([0.13, 0.2])]), [b[0] - 24, b[1] + 6], b], line: Pt[] = [];
  for (let i = 1; i < P.length - 1; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], n = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2));
    for (let k = 0; k < n; k++) { const t = k / n, q = (u: 0 | 1): number => 0.5 * (2 * p1[u] + (p2[u] - p0[u]) * t + (2 * p0[u] - 5 * p1[u] + 4 * p2[u] - p3[u]) * t * t + (3 * p1[u] - p0[u] - 3 * p2[u] + p3[u]) * t ** 3); line.push([q(0), q(1)]); }
  }
  line.push(b);
  return { stops, line, from: Math.max(0, line.findIndex((p) => p[0] >= f.left - 3)) };
}

export interface Map1 { cv: HTMLCanvasElement; stops: Pt[]; line: Pt[]; from: number; /** How far to the right somebody can stand. */ right: number; mote: string; low: Pt[]; glint: string; night: boolean; camp: Field['camp'] }
const maps = new Map<string, Map1>();
export function overworld(id: string, f: Field): Map1 {
  const key = `${id}|${Object.values(f)}`;
  let m = maps.get(key);
  if (m) return m;
  const { look, night } = lookOf(id), { w: W, h: H } = f, seed = id.charCodeAt(0) * 31 + id.length * 7, r = seeded(seed), n1 = field(seed + 1), n2 = field(seed + 2), n3 = field(seed + 3), { stops, line, from } = route(f);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, im = g.createImageData(W, H), dist = new Float32Array(W * H).fill(99);
  // How far every pixel is from the road.
  for (const [x, y] of line) for (let j = Math.max(0, Math.floor(y - 26)); j < Math.min(H, y + 26); j++) for (let i = Math.max(0, Math.floor(x - 26)); i < Math.min(W, x + 26); i++) { const d = Math.hypot(i - x, (j - y) * 1.15), k = j * W + i; if (d < dist[k]) dist[k] = d; }
  // The clearing beside the road is trodden earth, and nothing grows there.
  const [cx0, cy0, cx1, cy1] = f.camp, hollowed = (x: number, y: number): number => { const dx = Math.max(cx0 + 14 - x, 0, x - cx1 + 14), dy = Math.max(cy0 + 14 - y, 0, y - cy1 + 14); return Math.hypot(dx, dy * 1.1) - 14; };
  const lowAt = (x: number, y: number): boolean => { if (hollowed(x, y) < 5) return false; if (x < 0 || y < 0 || x >= W || y >= H) return false; const d = dist[y * W + x]; if (d < 15) return false; const v = n1(x / 46, y / 34) * 0.72 + n2(x / 17, y / 14) * 0.28; return v < look.wet * 0.55 + 0.17 + Math.min(0.08, (d - 15) * 0.006); };
  const low = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lowAt(x, y)) low[y * W + x] = 1;
  const [L0, L1, L2] = look.land.map(hex), [R0, R1, R2] = look.road.map(hex), [Q0, Q1, Q2, Q3] = look.low.map(hex), white: RGB = [255, 246, 220], dark: RGB = night ? [10, 10, 34] : [40, 20, 44], calm: Pt[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, v = n1(x / 30, y / 22) + n2(x / 9, y / 7) * 0.5 + (r() - 0.5) * 0.2, d = dist[k] + (n3(x / 5, y / 5) - 0.5) * 3.4;
    let c: RGB = v > 1.02 ? L2 : v > 0.94 ? ((x + y) % 2 ? L2 : L1) : v < 0.46 ? L0 : v < 0.54 ? ((x + y) % 2 ? L0 : L1) : L1;
    if (low[k]) {
      // The bank on the far side shows its face, the rest is what lies below.
      let up = 0; while (up < look.drop && y - up >= 0 && low[(y - up) * W + x]) up++;
      const w = n2(x / 13 + 9, y / 6) + (r() - 0.5) * 0.06;
      if (up < look.drop && y >= up) c = up === 0 ? mix(Q3, dark, 0.5) : mix(Q3, up < 3 ? white : dark, up < 3 ? 0.16 : 0.1 + 0.4 * (up / look.drop) + ((x * 3 + y) % 7 === 0 ? 0.12 : 0));
      else { c = w > 0.72 ? Q2 : w > 0.52 ? Q1 : w > 0.47 && (x + y) % 2 ? Q1 : Q0; if (x % 7 === 0 && y % 5 === 0) calm.push([x, y]); }
    } else if (y + 1 < H && low[k + W]) c = mix(L2, white, 0.45);
    else if (y > 0 && low[k - W] || x > 0 && low[k - 1] || x < W - 1 && low[k + 1]) c = mix(L1, Q3, 0.55);
    else if (d < 6.4) c = d < 4.2 && n2(x / 6, y / 4) > 0.6 ? R2 : d > 5.2 ? mix(R1, R0, 0.35) : r() < 0.05 ? mix(R1, R0, 0.3) : R1;
    else if (d < 7.8) c = mix(R0, L0, 0.35);
    else if (d < 10 && r() < 0.34) c = mix(R1, L1, 0.5);
    if (!low[k] && d > 6.4) { const e = hollowed(x, y) + (n3(x / 6, y / 5) - 0.5) * 9; if (e < 0) c = mix(c, e < -5 && n2(x / 8, y / 5) > 0.55 ? R2 : R1, e < -3 ? 0.62 : 0.4); }
    const i = k * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const free = (x: number, y: number, hw: number): boolean => { const X = Math.round(x), Y = Math.round(y); if (X < 0 || X >= W || Y >= H + 8) return true; for (const [dx, dy] of [[0, 0], [-hw, 0], [hw, 0], [0, -4], [0, 3]]) { const a = Math.max(0, Math.min(W - 1, X + dx)), b = Math.max(0, Math.min(H - 1, Y + dy)); if (low[b * W + a] || dist[b * W + a] < 11) return false; } return true; };
  // Grass, flowers and pebbles lie flat.
  for (let i = 0; i < (W * H) / 130; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * H); if (low[y * W + x] || dist[y * W + x] < 9) continue; const q = r(); if (q < 0.7) { g.fillStyle = css(mix(L0, dark, 0.2)); g.fillRect(x, y, 1, 2); g.fillRect(x + 2, y - 1, 1, 3); g.fillRect(x + 4, y, 1, 2); } else if (q < 0.9) { g.fillStyle = look.bloom[Math.floor(r() * look.bloom.length)]; g.fillRect(x, y, 2, 2); g.fillStyle = css(mix(L0, dark, 0.2)); g.fillRect(x, y + 2, 1, 1); } else { g.fillStyle = css(mix(L0, dark, 0.35)); g.fillRect(x, y + 1, 3, 1); g.fillStyle = css(mix(L2, white, 0.3)); g.fillRect(x, y, 2, 1); } }
  // Woods stand together, thickest along the edges, with clearings in between. Nothing hides a stop.
  const all = look.props.reduce((a, [, k]) => a + k, 0), spots: { x: number; y: number; hw: number; kind: Prop; v: number }[] = [], pick = (): Prop => { let q = r() * all; for (const [p, k] of look.props) if ((q -= k) <= 0) return p; return look.props[0][0]; };
  for (let i = 0; i < 2600 && spots.length < (W * H) / 560; i++) {
    const x = r() * (W + 20) - 10, y = r() * (H + 26), rim = Math.min(x, W - x, y - 6, H + 14 - y) < 16, wood = n3(x / 40, y / 30);
    if (!rim && wood < 0.52 && r() < 0.93) continue;
    const kind = pick(), hw = HALF[kind];
    if (!free(x, y, hw * 0.7) || spots.some((q) => Math.abs(q.x - x) < (q.hw + hw) * 0.72 && Math.abs(q.y - y) < 10)) continue;
    // What stands in front of the road may not cover it, or a stop.
    if (hollowed(x, y) < 2 || x > cx0 - 6 && x < cx1 + 6 && y > cy1 && y < cy1 + 24) continue;
    if (stops.some(([a, b]) => Math.abs(a - x) < hw + 15 && y > b - 14 && y < b + 46) || line.some(([a, b], j) => j % 3 === 0 && Math.abs(a - x) < hw * 0.8 && y > b && y < b + 26)) continue;
    spots.push({ x, y, hw, kind, v: Math.floor(r() * 4) });
  }
  spots.sort((a, b) => a.y - b.y);
  for (const q of spots) { const img = thing(id, q.kind, q.v), x = Math.round(q.x), y = Math.round(q.y); g.fillStyle = night ? 'rgba(6,8,30,.4)' : 'rgba(42,20,50,.3)'; g.beginPath(); g.ellipse(x + 2, y, q.hw * 0.95, 3.4, 0, 0, 6.3); g.fill(); g.drawImage(img, x - 24, y - 57); }
  m = { cv, stops, line, from, right: f.right + 3, mote: look.mote, low: calm, glint: look.low[2], night, camp: f.camp };
  if (maps.size > 5) maps.delete(maps.keys().next().value as string);
  maps.set(key, m);
  return m;
}
