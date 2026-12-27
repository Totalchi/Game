import { hex, mix, type RGB } from '../pixel';
import { h } from '../dom';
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
/** The ring itself, without what turns in it. */
function stones(w: number, hgt: number, R: number, q: Around): (RGB | null)[] {
  const out: (RGB | null)[] = new Array(w * hgt).fill(null), n = Math.max(12, Math.round(R / 3.4)), r0 = R * 0.79, wide = R - r0;
  for (let i = 0; i < w * hgt; i++) {
    const d = q.d[i]; if (d < r0 - 1 || d > R + 1.6) continue;
    const u = ((q.a[i] / 6.28318 + 1) % 1) * n, seg = Math.floor(u), f = u - seg, half = (seg * 7) % 3, edge = R - (half === 1 ? 1 : 0), along = f * ((6.28318 * d) / n), len = (6.28318 * d) / n, v = (d - r0) / wide;
    if (d > edge + 1.4) continue;
    if (d > edge || d < r0 || along < 1) { out[i] = STONE[0]; continue; }
    const mid = ((seg + 0.5) / n) * 6.28318, lightUp = Math.cos(q.a[i] + 2.2), side = along < 2.2 ? Math.cos(mid - 0.9) : along > len - 1.6 ? -Math.cos(mid - 0.9) : 0;
    let k = 3 + (v > 0.82 ? lightUp * 1.6 : v < 0.16 ? -lightUp * 1.6 : 0) + side * 0.9 - (half === 2 ? 0.4 : 0);
    k += bayer(i % w, Math.floor(i / w)) - 0.5;
    out[i] = STONE[Math.max(1, Math.min(5, Math.round(k)))];
    // Every other stone carries a sign, which glows with the rest.
    if (seg % 2 === 0) { const z = Math.max(1, Math.round(R / 34)), gx = Math.floor((along - len / 2) / z + 1.5), gy = Math.floor(((v - 0.5) * wide) / z + 1.5); if (gx >= 0 && gx < 3 && gy >= 0 && gy < 3 && RUNES[(seg / 2) % RUNES.length][gy * 3 + gx] === '#') out[i] = null; }
  }
  return out;
}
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
  const R = Math.floor(Math.min(w * 0.42, hgt * 0.41)), cx = w / 2, cy = Math.round(hgt * 0.47), q = around(w, hgt, cx, cy), ring = stones(w, hgt, R, q), foot = Math.round(cy + R * 0.86);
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

/** Opening it: the ring stands over the whole window, turns faster and faster, and lights up in the colour of whoever comes. */
export function riftStage(el: HTMLElement): void {
  const rift = !!el.querySelector('.portal'), c = el.style.getPropertyValue('--c') || '#e2569c', q = Math.min(3, window.devicePixelRatio || 1), z = dotOf(Math.round(innerWidth * q), Math.round(innerHeight * q)) / q, W = Math.ceil(innerWidth / z), H = Math.ceil(innerHeight / z);
  const cv = h('canvas', { class: 'riftcv', width: W, height: H, style: `width:${W * z}px;height:${H * z}px`, 'aria-hidden': 'true' }), g = cv.getContext('2d')!, im = g.createImageData(W, H);
  const cx = W / 2, cy = Math.round(H * 0.47), R = Math.round(Math.min(W * 0.3, H * 0.4)), at = around(W, H, cx, cy), ring = rift ? stones(W, H, R, at) : new Array<RGB | null>(W * H).fill(null), ramp = rampOf(c), dark = ['#0f0820', '#170d2e', '#22143f'].map(hex);
  const t0 = performance.now(); let shown = 0, drawn = 0, raf = 0;
  const far = Math.hypot(W, H) / 2, bits = Array.from({ length: 46 }, (_, i) => ({ a: i * 2.4, v: 0.35 + ((i * 37) % 50) / 60, s: i % 5 === 0 ? 2 : 1 }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = (now: number): void => {
    raf = requestAnimationFrame(step);
    if (!el.isConnected) return cancelAnimationFrame(raf);
    if (!cv.isConnected) el.prepend(cv);
    if (now - drawn < 33) return;
    drawn = now;
    const t = calm ? 1 : (now - t0) / 1000, open = !!el.querySelector('.pulls'); if (open && !shown) shown = now;
    const since = shown ? (now - shown) / 1000 : 0, wild = open ? 1 : 1 + Math.min(1, t) * 5, turn = calm ? 0 : t * 0.16;
    // Behind it the dark, and once somebody has come, beams of their colour.
    const beams = open ? Math.min(1, since * 3) : Math.max(0, t - 0.5) * 0.8;
    swirl(im, at, ring, rift ? R : 0, t * (open ? 0.6 : 1), rift ? RIFT.map((x, i) => mix(x, ramp[i], open ? 1 : Math.max(0, t - 0.35))) : ramp, wild, (x, y, d, a) => {
      const ray = Math.sin((a + turn) * 11) > 0.1 ? 1 : 0, k = Math.max(0, 1 - d / far), v = k * (1.1 + ray * beams * 2.1) + (d < R * 1.35 ? 0.5 : 0) * beams, e = Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0);
      return ray && beams > 0.05 && e > 1 ? ramp[Math.min(2, e - 1)] : dark[Math.min(2, e)];
    });
    if (open) {
      // The ring steps back: whoever came out stands in front of it.
      const { data } = im; for (let i = 0; i < W * H; i++) if (at.d[i] < R + 2) { const k = i * 4, f = 0.42; data[k] = data[k] * f + 15 * (1 - f); data[k + 1] = data[k + 1] * f + 8 * (1 - f); data[k + 2] = data[k + 2] * f + 32 * (1 - f); }
    }
    g.putImageData(im, 0, 0);
    for (const b of bits) {
      const d = open ? R * 0.5 + (since * b.v * far * 0.9) % (far * 0.95) : R * (1.7 - ((t * b.v + b.a) % 1) * 1.5); if (d < 4) continue;
      g.fillStyle = b.s === 2 ? '#fffaf0' : `rgb(${ramp[4].map(Math.round).join(',')})`; g.fillRect(Math.round(cx + Math.cos(b.a) * d), Math.round(cy + Math.sin(b.a) * d * 0.82), b.s, b.s);
    }
    if (open && since < 0.16 && !calm) { g.fillStyle = '#fffaf0'; g.globalAlpha = 1 - since / 0.16; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  };
  el.prepend(cv);
  raf = requestAnimationFrame(step);
}
