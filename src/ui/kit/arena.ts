import { hex, mix, type RGB } from '../pixel';
import { seeded, themeOf } from '../world';
import { css, HALF, lookOf, thing, type Prop } from './map';

/**
 * The place where you fight: the country of the map, seen from where your creatures stand.
 * A sky, a wood along the far edge, the road you came along, and the leaves right in front of you.
 */
export interface Arena { sky: HTMLCanvasElement; far: HTMLCanvasElement; woods: HTMLCanvasElement; ground: HTMLCanvasElement; near: HTMLCanvasElement; /** All but the sky repeat after this many dots. */ tw: number; /** How far the woods stick out below the horizon. */ dip: number }

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)];
const paper = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
/** Smooth noise that repeats after n cells from left to right. */
function band(seed: number, n: number): (x: number, y: number) => number {
  const r = seeded(seed), N = 64, q = Array.from({ length: n * N }, () => r()), at = (x: number, y: number): number => q[(((y % N) + N) % N) * n + (((x % n) + n) % n)];
  return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; };
}

/** Under a roof there is no sky, only depth. */
function sky(id: string, w: number, h: number): HTMLCanvasElement {
  const [c, g] = paper(w, h), t = themeOf(id), im = g.createImageData(w, h), cols = t.sky.map(hex), steps = 11, r = seeded(id.length * 7 + 3);
  const at = (q: number): RGB => { const v = Math.max(0, Math.min(2.999, q * 3)); return mix(cols[Math.floor(v)], cols[Math.floor(v) + 1], v % 1); };
  const stars = new Set<number>(), dark = /2$|hollow|below/.test(id); for (let i = 0; i < (dark ? 60 : 0); i++) stars.add(Math.floor(r() * h * 0.7) * w + Math.floor(r() * w));
  const sx = Math.round(w * (t.sun?.x ?? 0.6)), sy = Math.round(h * 0.46), sr = t.sun ? Math.round(t.sun.r * 0.82) : 0, sc = hex(t.sun?.c ?? '#ffffff'), glow = id.startsWith('hollow') ? hex('#ff7a8c') : sc;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = Math.pow(0.12 + 0.88 * (y / h), 0.9) * steps, q = (Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)) / steps, d = Math.hypot(x - sx, y - sy);
    let col = at(q);
    if (d < sr) col = sc; else if (d < sr * 2.3 && (d - sr) / (sr * 1.3) < bayer(x, y)) col = mix(col, glow, 0.34);
    else if (stars.has(y * w + x)) col = mix(col, [255, 255, 255], 0.75);
    const i = (y * w + x) * 4; im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

const made = new Map<string, Arena>();
/** w and h are the window in dots, gy is where the ground begins, road is where the road lies below that, and how wide. */
export function arena(id: string, w: number, h: number, gy: number, road: [number, number]): Arena {
  const next = growing(id, w, h, gy, road);
  for (;;) { const a = next(); if (a) return a; }
}
/** The same, a small piece at a time, for whoever still has something moving on the screen: call it until there is one. */
export function growing(id: string, w: number, h: number, gy: number, road: [number, number]): () => Arena | null {
  const key = `${id}|${w}|${h}|${gy}|${road}`, had = made.get(key);
  if (had) return () => had;
  const work = grow(id, w, h, gy, road);
  return () => {
    const x = work.next();
    if (!x.done) return null;
    if (made.size > 7) made.delete(made.keys().next().value as string);
    made.set(key, x.value);
    return x.value;
  };
}
function* grow(id: string, w: number, h: number, gy: number, road: [number, number]): Generator<undefined, Arena, unknown> {
  const { look, night } = lookOf(id), t = themeOf(id), tw = Math.ceil((w * 1.25) / 12) * 12, seed = id.charCodeAt(0) * 17 + id.length * 5, r = seeded(seed), dip = 26, haze = hex(t.sky[2]);
  const dark: RGB = night ? [10, 10, 34] : [40, 20, 44], white: RGB = [255, 246, 220];
  const all = look.props.reduce((q, [, k]) => q + k, 0), pick = (skip: Prop[] = []): Prop => { for (;;) { let q = r() * all; for (const [p, k] of look.props) if ((q -= k) <= 0) { if (skip.includes(p)) break; return p; } } };
  /** Draws one thing, twice where it lies across the seam. */
  const stand = (g: CanvasRenderingContext2D, kind: Prop, x: number, y: number, z: number, v: number, shade = 0.3): void => {
    const img = thing(id, kind, v, z);
    for (const X of [x, x - tw, x + tw]) {
      if (X < -30 * z || X > tw + 30 * z) continue;
      if (shade) { g.fillStyle = `rgba(${dark.join(',')},${shade})`; g.beginPath(); g.ellipse(Math.round(X + 2), y, HALF[kind] * 0.95 * z, 3 * z, 0, 0, 6.3); g.fill(); }
      g.drawImage(img, Math.round(X - 24 * z), Math.round(y - 57 * z));
    }
  };
  const veil = (g: CanvasRenderingContext2D, c: RGB, k: number): void => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${c.map(Math.round).join(',')},${k})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'source-over'; };

  // Two rows of trees in the haze, then the edge of the wood itself.
  const [far, fg] = paper(tw, gy + dip);
  for (const [n, y, z, k] of [[tw / 11, 0, 0.9, 0.34], [tw / 17, 3, 1.25, 0.2]] as const) { for (let i = 0; i < n; i++) stand(fg, pick(['ruin', 'stump', 'reed']), ((i + r() * 0.8) / n) * tw, gy + y + r() * 2, z, Math.floor(r() * 4), 0); veil(fg, haze, k); yield; }
  const [woods, wg] = paper(tw, gy + dip), row: [number, number, Prop, number, number][] = [];
  for (let i = 0, n = Math.round(tw / 25); i < n; i++) { if (r() < 0.2) continue; row.push([((i + r() * 0.7) / n) * tw, gy + 5 + r() * 7, pick(), 1.55 + r() * 0.35, Math.floor(r() * 4)]); }
  for (let i = 0, n = Math.round(tw / 42); i < n; i++) row.push([((i + r()) / n) * tw, gy + 14 + r() * 8, pick(['tree', 'pine', 'palm', 'bare', 'spire', 'pillar', 'ruin']), 1.5, Math.floor(r() * 4)]);
  row.sort((p, q) => p[1] - q[1]); for (const [x, y, k, z, v] of row) stand(wg, k, x, y, z, v);
  // A little haze, so that whoever fights in front of it stands out.
  veil(wg, haze, night ? 0.06 : 0.12);
  yield;

  // The ground, with the road across it. Close by everything is larger.
  const H = h - gy, [ground, g] = paper(tw, H), im = g.createImageData(tw, H), n1 = band(seed + 1, Math.round(tw / 34)), n2 = band(seed + 2, Math.round(tw / 11)), n3 = band(seed + 3, Math.round(tw / 5)), deep: number[] = [];
  let far0 = 0; for (let y = 0; y < H; y++) { deep.push(far0); far0 += 1 / (0.5 + 0.95 * (y / H)); }
  const [L0, L1, L2] = look.land.map(hex), [R0, R1, R2] = look.road.map(hex), [Q0, Q1, Q2, Q3] = look.low.map(hex), drop = Math.min(6, look.drop), N1 = tw / Math.round(tw / 34), N2 = tw / Math.round(tw / 11), N3 = tw / Math.round(tw / 5);
  const mid = (x: number): number => road[0] + Math.sin((x / tw) * 12.566 + 1) * 1.6 + Math.sin((x / tw) * 31.416) * 0.9, off = (x: number, y: number): number => Math.abs(y - mid(x)) - road[1] + (n3(x / N3, deep[y] / 4) - 0.5) * 5;
  const low = new Uint8Array(tw * H);
  for (let y = 5; y < H; y++) for (let x = 0; x < tw; x++) if (off(x, y) > 6 && n1(x / N1 + 5, deep[y] / 15) * 0.75 + n2(x / N2, deep[y] / 8) * 0.25 < look.wet * 0.55 + 0.15) low[y * tw + x] = 1;
  yield;
  for (let y = 0; y < H; y++) { if (y && y % 30 === 0) yield; for (let x = 0; x < tw; x++) {
    const k = y * tw + x, v = n1(x / N1, deep[y] / 13) + n2(x / N2, deep[y] / 5) * 0.5 + (r() - 0.5) * 0.18, d = off(x, y);
    let c: RGB = v > 1.02 ? L2 : v > 0.94 ? ((x + y) % 2 ? L2 : L1) : v < 0.46 ? L0 : v < 0.54 ? ((x + y) % 2 ? L0 : L1) : L1;
    if (low[k]) {
      let up = 0; while (up < drop && y - up >= 0 && low[k - up * tw]) up++;
      const q = n2(x / N2 + 9, deep[y] / 3);
      c = up < drop && y >= up ? (up === 0 ? mix(Q3, dark, 0.5) : mix(Q3, up < 3 ? white : dark, up < 3 ? 0.16 : 0.1 + 0.4 * (up / drop))) : q > 0.72 ? Q2 : q > 0.52 ? Q1 : q > 0.47 && (x + y) % 2 ? Q1 : Q0;
    } else if (y + 1 < H && low[k + tw]) c = mix(L2, white, 0.45);
    else if (d < -2) c = n2(x / N2 + 3, deep[y] / 4) > 0.62 ? R2 : d > -3.4 ? mix(R1, R0, 0.3) : r() < 0.03 ? mix(R1, R0, 0.35) : R1;
    else if (d < 0) c = mix(R0, R1, 0.35);
    else if (d < 1.4) c = mix(R0, L0, 0.35);
    else if (d < 5 && r() < 0.3) c = mix(R1, L1, 0.5);
    // It darkens toward you, so what floats in front of it is easy to read.
    const s = Math.max(0, y / H - 0.62) * 1.05, q = (Math.floor(s * 8) + (((s * 8) % 1) > bayer(x, y) ? 1 : 0)) / 8; if (q > 0) c = mix(c, dark, Math.min(0.4, q));
    const i = k * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
  } }
  g.putImageData(im, 0, 0);
  yield;
  for (let i = 0; i < (tw * H) / 95; i++) {
    const y = 4 + Math.floor(Math.pow(r(), 0.8) * (H - 6)), x = Math.floor(r() * (tw - 6)), z = 1 + Math.round((y / H) * 1.3), q = r(); if (low[y * tw + x] || off(x, y) < 3) continue;
    if (q < 0.74) { g.fillStyle = css(mix(L0, dark, 0.22)); for (const [a, b, e] of [[0, 0, 2], [2, -1, 3], [4, 0, 2]]) g.fillRect(x + a * z * 0.7, y + b * z, 1, e * z); }
    else if (q < 0.9) { g.fillStyle = look.bloom[Math.floor(r() * look.bloom.length)]; g.fillRect(x, y, 2, 2); g.fillStyle = css(mix(L0, dark, 0.25)); g.fillRect(x, y + 2, 1, z); }
    else { g.fillStyle = css(mix(L0, dark, 0.35)); g.fillRect(x, y + 1, 2 + z, 1); g.fillStyle = css(mix(L2, white, 0.3)); g.fillRect(x, y, 1 + z, 1); }
  }
  // Pebbles on the road show that it is one.
  for (let i = 0; i < tw / 7; i++) { const x = Math.floor(r() * tw), y = Math.round(mid(x) + (r() - 0.5) * road[1] * 1.7); if (y < 1 || y > H - 3) continue; g.fillStyle = css(mix(R0, dark, 0.1)); g.fillRect(x, y + 1, 3, 1); g.fillStyle = css(mix(R2, white, 0.4)); g.fillRect(x, y, 2, 1); }

  // Leaves in front of your nose, in the shade.
  const [near, ng] = paper(tw, 64);
  for (let i = 0, n = Math.round(tw / 30); i < n; i++) stand(ng, pick(['tree', 'pine', 'bare', 'palm', 'spire', 'pillar', 'ruin', 'candle']), ((i + r() * 0.8) / n) * tw, 66 + r() * 8, 2.1 + r() * 0.5, Math.floor(r() * 4), 0);
  veil(ng, dark, 0.6);
  yield;
  return { sky: sky(id, w, gy + 4), far, woods, ground, near, tw, dip };
}
