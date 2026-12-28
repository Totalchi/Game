import { bodyOf, frameAt, still, type Skin } from '../creatures';
import { bounds, h } from '../dom';
import type { Opening } from '../gear';
import { hex, mix, silhouette, type RGB } from '../pixel';
import { bayer } from './arena';
import { dotOf, PX, TONE } from './skin';

/** The Rift: a ring of old stones with something turning in it. Small in the book, and over the whole window when you open it. */
const RIFT = ['#1a0f2c', '#43205f', '#8a2f8c', '#e2569c', '#ffaec6', '#fff6e6'].map(hex);
const rampOf = (c: string): RGB[] => { const m = hex(c), k = hex('#180c24'), w = hex('#fffaf0'); return [k, mix(k, m, 0.3), mix(k, m, 0.66), m, mix(m, w, 0.55), w]; };
const STONE = [TONE.ink, TONE.stone3, TONE.stone2, TONE.stone, TONE.stone1, '#e2dce0'].map(hex);
/** What is cut into the stones. */
const RUNES = ['.#.###.#.', '#.#.#.#.#', '##..#..##', '###.#.###', '.##.#.##.', '#..###..#', '#.####.#.'];

/** Where every dot of a picture lies, seen from the middle of the ring: worked out once for each size. */
interface Around { a: Float32Array; d: Float32Array }
function around(w: number, hgt: number, cx: number, cy: number): Around {
  const a = new Float32Array(w * hgt), d = new Float32Array(w * hgt);
  for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) { const X = x + 0.5 - cx, Y = y + 0.5 - cy; a[y * w + x] = Math.atan2(Y, X); d[y * w + x] = Math.hypot(X, Y); }
  return { a, d };
}
/** The ring itself, without what turns in it: which shade every dot of it has, or RUNE where a sign is cut through, and which stone that is. */
const NONE = 255, RUNE = 6;
interface Stones { tone: Uint8Array; stone: Uint8Array; n: number }
function stones(w: number, hgt: number, R: number, q: Around): Stones {
  const tone = new Uint8Array(w * hgt).fill(NONE), stone = new Uint8Array(w * hgt), n = Math.max(12, Math.round(R / 3.4)), r0 = R * 0.79, wide = R - r0;
  for (let i = 0; i < w * hgt; i++) {
    const d = q.d[i]; if (d < r0 - 1 || d > R + 1.6) continue;
    const u = ((q.a[i] / 6.28318 + 1) % 1) * n, seg = Math.floor(u), f = u - seg, half = (seg * 7) % 3, edge = R - (half === 1 ? 1 : 0), along = f * ((6.28318 * d) / n), len = (6.28318 * d) / n, v = (d - r0) / wide;
    if (d > edge + 1.4) continue;
    stone[i] = seg;
    if (d > edge || d < r0 || along < 1) { tone[i] = 0; continue; }
    const mid = ((seg + 0.5) / n) * 6.28318, lightUp = Math.cos(q.a[i] + 2.2), side = along < 2.2 ? Math.cos(mid - 0.9) : along > len - 1.6 ? -Math.cos(mid - 0.9) : 0;
    let k = 3 + (v > 0.82 ? lightUp * 1.6 : v < 0.16 ? -lightUp * 1.6 : 0) + side * 0.9 - (half === 2 ? 0.4 : 0);
    k += bayer(i % w, Math.floor(i / w)) - 0.5;
    tone[i] = Math.max(1, Math.min(5, Math.round(k)));
    // Every other stone carries a sign, which glows with the rest.
    if (seg % 2 === 0) { const z = Math.max(1, Math.round(R / 34)), gx = Math.floor((along - len / 2) / z + 1.5), gy = Math.floor(((v - 0.5) * wide) / z + 1.5); if (gx >= 0 && gx < 3 && gy >= 0 && gy < 3 && RUNES[(seg / 2) % RUNES.length][gy * 3 + gx] === '#') tone[i] = RUNE; }
  }
  return { tone, stone, n };
}
/** The same as colours, with holes where the light comes through. */
const shades = (q: Stones): (RGB | null)[] => Array.from(q.tone, (v) => STONE[v] ?? null);
/** One moment of it. `power` is how wildly it turns: 1 at rest. */
function swirl(im: ImageData, q: Around, ring: (RGB | null)[], R: number, t: number, ramp: RGB[], power: number, outside?: (x: number, y: number, d: number, a: number) => RGB | null): void {
  const { width: w, height: hgt, data } = im, r0 = R * 0.79, last = ramp.length - 1;
  for (let y = 0, i = 0; y < hgt; y++) for (let x = 0; x < w; x++, i++) {
    const d = q.d[i], s = ring[i], k = i * 4;
    let c: RGB | null = s;
    if (!c) {
      if (d < r0 + 0.5) {
        // Arms that wind inward, brighter towards the middle.
        const v = Math.max(d, 1.2) / r0, arm = Math.sin(q.a[i] * 3 + Math.log(v) * 5.2 + t * (1.6 + power)) * 0.5 + Math.sin(q.a[i] * 5 - Math.log(v) * 3.1 - t * 1.1 * power) * 0.22;
        const lum = (1 - v) * 3.1 * (0.75 + power * 0.28) + arm * (0.5 + v) + 1.1, e = Math.floor(lum) + (lum - Math.floor(lum) > bayer(x, y) ? 1 : 0);
        c = ramp[Math.max(0, Math.min(last, e))];
      } else if (d <= R + 0.5) c = ramp[Math.sin(t * 2.2 + q.a[i] * 2) > 0 ? 4 : 3];
      else c = outside?.(x, y, d, q.a[i]) ?? null;
    }
    if (c) { data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255; } else data[k + 3] = 0;
  }
}

/** The picture in the book: the ring among the dark trees, on its own steps. */
export function riftPicture(w: number, hgt: number): { cv: HTMLCanvasElement; frame(t: number): void } {
  const cv = h('canvas', { class: 'art riftpic', width: w, height: hgt, style: `width:${w * PX}px;height:${hgt * PX}px`, 'aria-hidden': 'true' }), g = cv.getContext('2d')!, im = g.createImageData(w, hgt);
  const R = Math.floor(Math.min(w * 0.42, hgt * 0.41)), cx = w / 2, cy = Math.round(hgt * 0.47), q = around(w, hgt, cx, cy), ring = shades(stones(w, hgt, R, q)), foot = Math.round(cy + R * 0.86);
  const night = ['#160f2a', '#221642', '#33205a', '#4a2c6c', '#6d3f7c'].map(hex), wood = hex('#120b20'), wood2 = hex('#1d1230'), ground = ['#241836', '#35234a', '#4a3258'].map(hex), rnd = (n: number): number => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const trunk = Array.from({ length: Math.round(w / 9) }, (_, i) => [Math.round((i + rnd(i) * 0.8) * 9), 1 + Math.floor(rnd(i + 40) * 3), rnd(i + 80) > 0.5] as const);
  const outside = (x: number, y: number, d: number): RGB | null => {
    // Three steps up to it.
    for (let s = 0; s < 3; s++) { const top = foot + s * 5, wide = R * (0.72 + s * 0.2); if (y >= top && y < top + 5 && Math.abs(x + 0.5 - cx) < wide) return y === top + 4 ? STONE[0] : y === top ? STONE[4] : Math.abs(x + 0.5 - cx) > wide - 1.2 ? STONE[0] : STONE[(x * 3 + s * 5) % 17 === 0 ? 1 : 2]; }
    if (y > foot + 4) { const v = (y - foot) / 9 + (1.5 - d / R) * 0.9, e = Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0); return ground[Math.max(0, Math.min(2, e))]; }
    const glow = Math.max(0, 1.75 - d / R) * 3.6;
    for (const [tx, tw, near] of trunk) if (x >= tx && x < tx + tw + (near ? 2 : 0)) return glow > 1.6 && x === (tx < cx ? tx + tw + (near ? 1 : -1) : tx) ? night[4] : near ? wood : wood2;
    const e = Math.floor(glow) + (glow % 1 > bayer(x, y) ? 1 : 0);
    if (!e && rnd(x * 3.1 + y * 97.7) > 0.992) return hex('#cfc0ee');
    return night[Math.max(0, Math.min(4, e))];
  };
  const back: (RGB | null)[] = Array.from({ length: w * hgt }, (_, i) => (q.d[i] > R + 0.5 && !ring[i] ? outside(i % w, Math.floor(i / w), q.d[i]) : null));
  // The steps stand in front of the lowest stones.
  for (let y = foot; y < Math.min(hgt, foot + 15); y++) for (let x = 0; x < w; x++) { const s = Math.floor((y - foot) / 5); if (Math.abs(x + 0.5 - cx) < R * (0.72 + s * 0.2)) ring[y * w + x] = outside(x, y, 99) as RGB; }
  const sparks = Array.from({ length: 9 }, (_, i) => rnd(i + 7));
  return {
    cv,
    frame: (t) => {
      swirl(im, q, ring, R, t, RIFT, 1, (x, y) => back[y * w + x]);
      g.putImageData(im, 0, 0);
      sparks.forEach((s, i) => { const k = (t * (0.16 + s * 0.12) + s) % 1, a = s * 6.28 + i; g.fillStyle = k < 0.6 ? '#ffaec6' : '#e2569c'; g.fillRect(Math.round(cx + Math.cos(a) * R * 0.7), Math.round(cy + R * 0.5 - k * R * 1.7 + Math.sin(a) * 6), k < 0.35 ? 2 : 1, k < 0.35 ? 2 : 1); });
    },
  };
}

/** The back of a card that still has to be turned: the seal of the ring, in the colour of whoever is behind it, or of the Rift itself while nobody knows. */
const seals = new Map<string, HTMLCanvasElement>();
export function seal(color = ''): HTMLCanvasElement {
  let c = seals.get(color);
  if (!c) {
    const w = 32, R = 14.5, q = around(w, w, w / 2, w / 2), im = new ImageData(w, w), ramp = color ? rampOf(color) : RIFT.map((x) => mix(x, RIFT[0], 0.28));
    swirl(im, q, shades(stones(w, w, R, q)), R, 2.1, ramp, color ? 1.6 : 0.7);
    c = h('canvas', { width: w, height: w });
    c.getContext('2d')!.putImageData(im, 0, 0);
    seals.set(color, c);
  }
  const mine = h('canvas', { class: 'seal', width: c.width, height: c.height, 'aria-hidden': 'true' });
  mine.getContext('2d')!.drawImage(c, 0, 0);
  return mine;
}

/** Shapes of one colour are asked for in every frame, so each is made once. */
const shapes = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
function shape(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  let m = shapes.get(src), c = m?.get(color);
  if (!m) shapes.set(src, (m = new Map()));
  if (!c) m.set(color, (c = silhouette(src, color)));
  return c;
}
const pack = ([r, g, b]: RGB): number => ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
const NIGHT = hex('#0f0820'), GLOOM = ['#0f0820', '#170d2e', '#22143f'].map(hex);
const TURN = 1024;

type Mood = 'ring' | 'hush' | 'cards' | 'omen' | 'shape' | 'show';
/** How each part of it looks: how dim the ring is, how strong the beams, and how wildly it turns. */
const MOOD: Record<Mood, { dim: number; beams: number; spin: number }> = {
  ring: { dim: 0, beams: 0.22, spin: 2.2 }, hush: { dim: 0.94, beams: 0, spin: 0.2 }, cards: { dim: 0.6, beams: 0.16, spin: 0.7 },
  omen: { dim: 0.86, beams: 0, spin: -3 }, shape: { dim: 0.74, beams: 0.5, spin: 1.4 }, show: { dim: 0.58, beams: 1, spin: 0.9 },
};
interface Guest { id: string; skin: Skin; rank: number; color: string; box: () => DOMRect; from: DOMRect | null; last: DOMRect | null; since: number; shown: number; away: number; to: DOMRect | null; after: () => void }

/**
 * Opening the Rift, over the whole window. Its stones light up one by one, once around for every rarity it reaches.
 * Then it opens, and whoever comes out is a shape in front of the light before you see who it is.
 */
export class RiftOpening implements Opening {
  private cv: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private im!: ImageData;
  private px!: Uint32Array;
  private z = 0;
  private W = 0;
  private H = 0;
  private cx = 0;
  private cy = 0;
  private R = 0;
  private far = 0;
  private q!: Around;
  private ring!: Stones;
  /** Per dot: the direction from the middle, how near it is, the raster, and for what turns in the ring its two waves. */
  private dir!: Uint16Array;
  private near!: Float32Array;
  private grain!: Float32Array;
  private inner!: { at: Uint32Array; a: Float32Array; b: Float32Array; base: Float32Array; wide: Float32Array };
  private mood: Mood;
  private moodAt = 0;
  private dim: number;
  private beams = 0;
  private spin = 0;
  private wave: [number, number] = [0, 0];
  private turn = 0;
  /** The colour it has, the one that is running around it, and how far that is. */
  private was = RIFT;
  private now = RIFT;
  private lapAt = 0;
  private lapMs = 0;
  private laps = 0;
  private flash = 0;
  private shake = 0;
  private hoops: { at: number; v: number; c: number }[] = [];
  private bits: { a: number; v: number; s: number; k: number }[] = [];
  private rain: { x: number; v: number; k: number }[] = [];
  private chips: { c: HTMLCanvasElement; x: number; y: number; a: number; v: number }[] = [];
  private brokenAt = 0;
  private guest: Guest | null = null;
  private last = 0;
  private drawn = 0;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private el: HTMLElement, private stone: boolean, private shakes: boolean) {
    this.cv = h('canvas', { class: 'riftcv', 'aria-hidden': 'true' });
    this.g = this.cv.getContext('2d')!;
    this.fit();
    this.mood = stone ? 'ring' : 'shape';
    this.dim = stone ? 0 : 1;
    this.sparks(46);
    this.last = this.moodAt = performance.now();
    el.prepend(this.cv);
    addEventListener('resize', this.fit);
    requestAnimationFrame(this.step);
  }
  /** Everything that depends on how large the window is: somebody may turn their phone halfway. */
  private fit = (): void => {
    const q = Math.min(3, window.devicePixelRatio || 1), z = dotOf(Math.round(innerWidth * q), Math.round(innerHeight * q)) / q, W = Math.ceil(innerWidth / z), H = Math.ceil(innerHeight / z);
    if (W === this.W && H === this.H && z === this.z) return;
    [this.z, this.W, this.H] = [z, W, H];
    Object.assign(this.cv, { width: W, height: H });
    Object.assign(this.cv.style, { width: `${W * z}px`, height: `${H * z}px` });
    this.g.imageSmoothingEnabled = false;
    this.spare = null;
    this.chips = [];
    this.im = this.g.createImageData(W, H);
    this.px = new Uint32Array(this.im.data.buffer);
    this.cx = W / 2;
    this.cy = Math.round(H * 0.47);
    this.R = Math.round(Math.min(W * 0.3, H * 0.4));
    this.far = Math.hypot(W, H) / 2;
    this.q = around(W, H, this.cx, this.cy);
    this.ring = stones(W, H, this.R, this.q);
    const n = W * H, r0 = this.R * 0.79, at: number[] = [];
    this.dir = new Uint16Array(n);
    this.near = new Float32Array(n);
    this.grain = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.dir[i] = Math.floor(((this.q.a[i] / 6.28318 + 1) % 1) * TURN) % TURN;
      this.near[i] = Math.max(0, 1 - this.q.d[i] / this.far);
      this.grain[i] = bayer(i % W, Math.floor(i / W));
      if (this.q.d[i] < r0 + 0.5 && this.ring.tone[i] === NONE) at.push(i);
    }
    const m = at.length, inner = (this.inner = { at: Uint32Array.from(at), a: new Float32Array(m), b: new Float32Array(m), base: new Float32Array(m), wide: new Float32Array(m) });
    at.forEach((i, k) => { const v = Math.max(this.q.d[i], 1.2) / r0, l = Math.log(v), a = this.q.a[i]; inner.a[k] = a * 3 + l * 5.2; inner.b[k] = a * 5 - l * 3.1; inner.base[k] = (1 - v) * 3.1; inner.wide[k] = 0.5 + v; });
  };

  // ------------------------------------------------------------ what happens
  lap(color: string, ms: number): void {
    this.was = this.laps ? this.now : RIFT.map((x) => mix(x, NIGHT, 0.55));
    this.now = rampOf(color);
    this.laps++;
    this.lapAt = performance.now();
    this.lapMs = this.calm ? 0 : ms;
    this.set('ring');
    // A knock for every time around: the last one has just locked.
    if (this.laps > 1) { this.kick(1 + this.laps * 0.5); this.hoops.push({ at: this.lapAt, v: 210, c: pack(this.was[4]) }); }
  }
  hush(): void { this.lapMs = 0; this.set('hush'); }
  burst(rank: number): void {
    this.lapMs = 0;
    this.pop(rank);
    this.set('cards');
  }
  omen(color: string): void { this.now = rampOf(color); this.set('omen'); }
  meet(id: string, skin: Skin, rank: number, color: string, box: () => DOMRect, from: DOMRect | null): void {
    this.now = rampOf(color);
    this.guest = { id, skin, rank, color, box, from, last: null, since: performance.now(), shown: 0, away: 0, to: null, after: () => undefined };
    this.sparks([46, 46, 70, 96, 120][rank]);
    this.set('shape');
  }
  show(): void {
    const g = this.guest;
    if (!g) return;
    g.shown = performance.now();
    this.pop(g.rank);
    // The ring does not hold for the very rarest.
    if (this.stone && g.rank > 2 && !this.brokenAt && !this.calm) this.shatter();
    if (g.rank > 2) this.rain = Array.from({ length: g.rank > 3 ? 90 : 60 }, (_, i) => ({ x: (i * 61.8) % this.W, v: 26 + ((i * 37) % 40), k: (i * 0.618) % 1 }));
    this.set('show');
  }
  leave(to: DOMRect, after: () => void): void {
    const g = this.guest;
    if (!g) return after();
    g.away = performance.now();
    g.to = to;
    g.after = after;
    this.rain = [];
    this.now = RIFT;
    this.set('cards');
  }

  private set(m: Mood): void { this.mood = m; this.moodAt = performance.now(); }
  private kick(n: number): void { if (this.shakes && !this.calm) this.shake = Math.max(this.shake, n); }
  private sparks(n: number): void { while (this.bits.length < n) { const i = this.bits.length; this.bits.push({ a: i * 2.4, v: 0.35 + ((i * 37) % 50) / 60, s: i % 5 === 0 ? 2 : 1, k: (i * 0.377) % 1 }); } }
  /** Light, a wave that runs outward, and a knock: more of it for whoever is rarer. */
  private pop(rank: number): void {
    const now = performance.now(), white = pack(this.now[5]), own = pack(this.now[3]);
    if (!this.calm) this.flash = 1;
    this.hoops = [{ at: now, v: 260, c: white }];
    if (rank > 1) this.hoops.push({ at: now + 110, v: 230, c: own });
    if (rank > 2) this.hoops.push({ at: now + 300, v: 210, c: white }, { at: now + 760, v: 190, c: own });
    if (rank > 3) this.hoops.push({ at: now + 1150, v: 180, c: white });
    this.kick([1.5, 2, 4, 6, 8][rank]);
  }
  private shatter(): void {
    const { W, H, ring } = this, n = ring.n;
    this.brokenAt = performance.now();
    const box = Array.from({ length: n }, () => [W, H, 0, 0]);
    for (let i = 0; i < W * H; i++) if (ring.tone[i] !== NONE && ring.tone[i] !== RUNE) { const b = box[ring.stone[i]], x = i % W, y = Math.floor(i / W); if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
    box.forEach(([x0, y0, x1, y1], s) => {
      if (x1 < x0) return;
      const c = h('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 }), g = c.getContext('2d')!, im = g.createImageData(c.width, c.height), px = new Uint32Array(im.data.buffer);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (ring.stone[i] === s && ring.tone[i] < RUNE) px[(y - y0) * c.width + x - x0] = pack(STONE[ring.tone[i]]); }
      g.putImageData(im, 0, 0);
      const mid = ((x0 + x1) / 2) - this.cx, down = ((y0 + y1) / 2) - this.cy;
      this.chips.push({ c, x: x0, y: y0, a: Math.atan2(down, mid), v: 120 + ((s * 47) % 60) });
    });
  }

  // ------------------------------------------------------------ drawing
  private step = (now: number): void => {
    if (!this.el.isConnected && now - this.last > 400) return removeEventListener('resize', this.fit);
    requestAnimationFrame(this.step);
    if (!this.el.isConnected || now - this.drawn < 30) return;
    this.drawn = now;
    const dt = Math.min(0.08, Math.max(0, (now - this.last) / 1000)), m = MOOD[this.mood], ease = Math.min(1, dt * (this.mood === 'hush' ? 16 : 9));
    this.last = now;
    this.dim += (m.dim - this.dim) * ease;
    this.beams += (m.beams - this.beams) * ease;
    this.spin += ((this.mood === 'ring' ? m.spin + this.laps * 0.9 : m.spin) - this.spin) * ease;
    this.shake = Math.max(0, this.shake - dt * 14);
    this.flash = Math.max(0, this.flash - dt * 6);
    if (!this.calm) { this.wave[0] += dt * (1.6 + this.spin); this.wave[1] += dt * 1.1 * this.spin; this.turn += dt * (this.mood === 'show' ? 0.2 : 0.12); }
    this.paint(now);
  };
  private paint(now: number): void {
    const { px, g, W, H, ring, near, grain, dir, inner } = this, on = (now - this.moodAt) / 1000, broken = this.brokenAt > 0, solo = this.guest && !this.guest.away, rank = solo ? this.guest!.rank : 0;
    // How far the light has run around the ring, from the top and with the clock.
    const p = this.lapMs ? Math.min(1, (now - this.lapAt) / this.lapMs) : 1, ramp = this.now.map((c, i) => mix(this.was[i], c, p)), dark = (c: RGB, k = this.dim): number => pack(mix(c, NIGHT, k));
    const light = ramp.map((c) => dark(c)), plain = this.now.map((c) => pack(c)), gloom = GLOOM.map((c) => pack(c));
    const cold = STONE.map((c) => dark(mix(mix(c, this.was[3], 0.22), NIGHT, 0.34))), warm = STONE.map((c) => dark(mix(c, this.now[3], 0.3))), low = dark(this.was[this.laps > 1 ? 2 : 1]), high = dark(this.now[4]), top = dark(this.now[5]);
    const lit = Array.from({ length: ring.n }, (_, s) => (((s + 0.5) / ring.n + 0.25) % 1) <= p);
    // Beams: a broad fan, and between it, for the rare ones, a second and thinner one that turns the other way.
    const B = this.beams, fan = new Float32Array(TURN), gain = [1.9, 2.3, 3, 3.6, 4][rank], deep = rank > 1 ? 3 : 2;
    for (let i = 0; i < TURN; i++) { const a = (i / TURN) * 6.28318; fan[i] = (Math.sin((a + this.turn) * 11) > 0.1 ? gain : 0) + (rank > 1 && Math.sin((a - this.turn * 1.7) * 7 + 1) > 0.9 ? 1.4 : 0); }
    const halo = this.R * 1.35, D = this.q.d, bare = !this.stone || broken;
    for (let i = 0; i < W * H; i++) {
      const s = ring.tone[i];
      if (!bare && s !== NONE) {
        if (s === RUNE) { const hot = lit[ring.stone[i]]; px[i] = hot ? (p < 1 || Math.sin(now / 90 + ring.stone[i]) > 0 ? top : high) : low; } else px[i] = lit[ring.stone[i]] ? warm[s] : cold[s];
        continue;
      }
      const f = fan[dir[i]], k = near[i], v = k * (1.1 + f * B) + (D[i] < halo ? 0.5 * B : 0), w = Math.floor(v), e = w + (v - w > grain[i] ? 1 : 0);
      px[i] = f && B > 0.05 && e > 1 ? plain[Math.min(deep, e - 1)] : gloom[Math.min(2, e)];
    }
    // What turns inside it.
    if (!bare) {
      const pow = 0.75 + Math.abs(this.spin) * 0.28, [w0, w1] = this.wave;
      for (let k = 0; k < inner.at.length; k++) {
        const arm = Math.sin(inner.a[k] + w0) * 0.5 + Math.sin(inner.b[k] - w1) * 0.22, v = inner.base[k] * pow + arm * inner.wide[k] + 1.1, w = Math.floor(v), e = w + (v - w > grain[inner.at[k]] ? 1 : 0);
        px[inner.at[k]] = light[Math.max(0, Math.min(5, e))];
      }
    }
    for (const q of this.hoops) {
      const r = ((now - q.at) / 1000) * q.v; if (r < 0 || r > this.far * 1.2) continue;
      const wide = 1 + 4 * Math.max(0, 1 - r / this.far);
      for (let i = 0; i < W * H; i++) { const d = D[i] - r; if (d > -wide && d < 0 && (d > -1.4 || grain[i] < 0.5)) px[i] = q.c; }
    }
    this.hoops = this.hoops.filter((q) => ((now - q.at) / 1000) * q.v < this.far * 1.2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.shake > 0.2) { const k = Math.round(this.shake), t = Math.floor(now / 33); g.fillStyle = '#0f0820'; g.fillRect(0, 0, W, H); g.translate(t & 1 ? k : -k, t & 2 ? Math.ceil(k / 2) : -Math.ceil(k / 2)); }
    // putImageData does not follow the shift, so the picture goes through a second sheet only while it shakes.
    if (this.shake > 0.2) { const c = this.sheet(); c.getContext('2d')!.putImageData(this.im, 0, 0); g.drawImage(c, 0, 0); } else g.putImageData(this.im, 0, 0);
    for (const c of this.chips) {
      const t = (now - this.brokenAt) / 1000; if (t > 2.4) continue;
      g.drawImage(c.c, Math.round(c.x + Math.cos(c.a) * c.v * t), Math.round(c.y + Math.sin(c.a) * c.v * t + 150 * t * t - 34 * t));
    }
    this.dust(now, on, false);
    if (this.guest) this.figure(now, this.guest);
    this.dust(now, on, true);
    if (this.flash > 0) { g.fillStyle = '#fffaf0'; g.globalAlpha = Math.min(1, this.flash); g.fillRect(-9, -9, W + 18, H + 18); g.globalAlpha = 1; }
  }
  private spare: HTMLCanvasElement | null = null;
  private sheet(): HTMLCanvasElement { return (this.spare ??= h('canvas', { width: this.W, height: this.H })); }

  /** Sparks: into the ring while it gathers, out of it once somebody is there, and for the rarest a rain of them. */
  private dust(now: number, on: number, front: boolean): void {
    const { g, H, cx, cy, R, far } = this, out = this.mood === 'show' || this.mood === 'cards', t = now / 1000, soft = `rgb(${this.now[4].map(Math.round).join(',')})`;
    if (this.mood === 'hush' || (this.calm && !front)) return;
    this.bits.forEach((b, i) => {
      if ((i % 4 === 0) !== front || (this.mood === 'cards' && i > 20)) return;
      const d = out ? R * 0.5 + ((this.calm ? b.k * 3 : on) * b.v * far * 0.9) % (far * 0.95) : R * (1.75 - ((t * b.v * (1 + this.laps * 0.25) + b.k) % 1) * 1.55); if (d < 4) return;
      g.fillStyle = b.s === 2 ? '#fffaf0' : soft;
      g.fillRect(Math.round(cx + Math.cos(b.a) * d), Math.round(cy + Math.sin(b.a) * d * (out ? 0.86 : 1)), b.s, b.s);
    });
    this.rain.forEach((b, i) => {
      if ((i % 3 === 0) !== front) return;
      const y = ((t * b.v + b.k * H * 1.3) % (H + 8)) - 4, x = b.x + Math.sin(t * 1.3 + i) * 3;
      if (Math.sin(t * 7 + i * 1.7) < -0.35) return;
      g.fillStyle = i % 4 === 0 ? '#fffaf0' : i % 2 ? '#ffd76a' : soft;
      g.fillRect(Math.round(x), Math.round(y), i % 5 === 0 ? 2 : 1, 2);
    });
  }

  /** Whoever came: from the card or out of the ring, first only a shape with the light behind it. */
  private figure(now: number, q: Guest): void {
    // Once its place is gone, on the way back, it leaves from where it last stood.
    if (!q.away) q.last = q.box();
    const { g, z } = this, box = q.last ?? q.box(), dot = (r: DOMRect): [number, number, number, number] => [r.left / z, r.top / z, r.width / z, r.height / z];
    const [bw, bh] = bodyOf(q.id, 0, q.skin), [bx, by, bW, bH] = dot(box); if (!bW) return;
    const size = Math.max(0.5, Math.floor(Math.min((bW * 0.98) / bw, (bH * 0.94) / bh, 2.4) * 20) / 20), img = frameAt(q.id, 0, q.skin, size, Math.floor(now / 230)), foot = Math.round(by + bH), mid = Math.round(bx + bW / 2);
    const t = (now - q.since) / 1000, seen = q.shown ? (now - q.shown) / 1000 : -1;
    // Big feet reach further down than the ground they stand on, so it is the lowest dot of the picture that touches the edge.
    const [tx, ty, tw, th] = bounds(still(q.id, 0, q.skin, size)), left = Math.round(mid - tx - tw / 2), top = foot - 1 - ty - th;
    const at = (c: HTMLCanvasElement, dx = 0, dy = 0): void => g.drawImage(c, left + dx, top + dy);
    // On its way in or out it is drawn smaller, between the two places.
    const come = this.calm ? 1 : Math.min(1, t / 0.32), go = q.away ? Math.min(1, (now - q.away) / 220) : 0, k = q.away ? 1 - go * go : 1 - (1 - come) ** 3, rim = q.color, night = '#120a22';
    if (k < 1) {
      const o = q.away ? q.to! : q.from, [ox, oy, oW, oH] = o ? dot(o) : [this.cx - 4, this.cy - 4, 8, 8], s = 0.3 + 0.7 * k, w = Math.round(img.width * s), hh = Math.round(img.height * s), X = (ox + oW / 2) * (1 - k) + mid * k, Y = (oy + oH / 2) * (1 - k) + (foot - 1 - th / 2) * k;
      // It is the middle of the drawing that moves, not of its sheet, which is empty at the top: so it arrives exactly where it stays.
      const put = (c: HTMLCanvasElement, dx = 0, dy = 0): void => g.drawImage(c, Math.round(X - s * (tx + tw / 2)) + dx, Math.round(Y - s * (ty + th / 2)) + dy, w, hh);
      if (q.away) put(img); else { const c = shape(img, rim); put(c, 1); put(c, -1); put(c, 0, 1); put(c, 0, -1); put(shape(img, night)); }
      if (q.away && go >= 1) { this.guest = null; q.after(); }
      return;
    }
    if (seen < 0) {
      // The light behind it beats like a heart, and faster towards the end.
      const beat = Math.sin(t * (6 + t * 4)) > 0 && !this.calm ? 2 : 1, c = shape(img, rim), hot = shape(img, '#fffaf0');
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) at(c, dx * (beat + 1), dy * (beat + 1));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) at(hot, dx, dy);
      at(shape(img, night));
      return;
    }
    // Then its own colours come through the light, dot by dot, and it hops.
    const hop = seen > 0.18 && seen < 0.5 && !this.calm ? Math.round(Math.sin(((seen - 0.18) / 0.32) * Math.PI) * 7) : 0, clear = this.calm ? 1 : seen / 0.34;
    if (clear < 1) {
      const c = shape(img, '#fffaf0'), a = img.getContext('2d')!.getImageData(0, 0, img.width, img.height), b = new Uint32Array(a.data.buffer), w = img.width;
      for (let i = 0; i < b.length; i++) if (bayer(i % w, Math.floor(i / w)) > clear) b[i] = 0;
      const half = h('canvas', { width: w, height: img.height }); half.getContext('2d')!.putImageData(a, 0, 0);
      at(c, 0, -hop); at(half, 0, -hop);
    } else at(img, 0, -hop);
  }
}
