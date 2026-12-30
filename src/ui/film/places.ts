import { flame } from '../flame';
import { bayer } from '../kit/arena';
import { field } from '../kit/map';
import { Pix, hex, mix, ramp, type Pt } from '../pixel';
import { seeded } from '../world';
import { face, turned, type Look } from './puppet';
import { house, put, type At } from './props';
import { clamp, ease, lerp, scatter, type Pt2, type Pt3, type Stage } from './stage';

/** Where the memories happened: a street, a pier, a shaft, a page. Every one of them is drawn once and then only moves. */

// ---------------------------------------------------------------- close by
/** Somebody from close by, against whatever is behind them. */
export function close(s: Stage, who: Parameters<typeof face>[0], l: Look, o: { x?: number; y?: number; z?: number; flip?: boolean } = {}): number {
  const k = Math.round((s.tall ? s.w / 62 : s.h / (s.flat ? 66 : 64)) * (o.z ?? 1) * 4) / 4, c = face(who, k, l), Y = (s.tall ? s.low + 26 : s.h + 4) + Math.round((o.y ?? 0) * k);
  s.img(c, s.cx + (o.x ?? 0) * k, Y, !!o.flip);
  return k;
}
/** The one face that is not there. From this close you can see that it is still warm. */
export function closed(s: Stage, back = 0): void {
  const k = Math.round((s.tall ? s.w / 62 : s.h / (s.flat ? 66 : 64)) * 4) / 4, q = s.known ? 1 : back, c = face('you', k, { mouth: q > 0.7 ? 'smile' : 'shut', eyes: q > 0.7 ? 'open' : 'shut' }), Y = s.tall ? s.low + 26 : s.h + 4, left = Math.round(s.cx - c.width / 2), top = Y - c.height, edge = Math.round(Y - q * (c.height + 6)), g = s.g;
  const hole = s.keep(`closed${k}`, c.width, c.height, (h, w, hi) => { h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#0d0610'; h.fillRect(0, 0, w, hi); });
  if (q < 1) g.drawImage(hole, left, top); if (q > 0) { g.save(); g.beginPath(); for (let i = 0; i < c.width; i += 2) g.rect(left + i, q >= 1 ? top : edge + Math.round(Math.sin(i * 0.5 + s.t * 5) * 2), 2, c.height); g.clip(); g.drawImage(c, left, top); g.restore(); }
  if (q < 1) { s.smoulder(hole, left, top, false, q > 0 ? edge : Infinity); s.smoulder(hole, left + 1, top + 1, false, q > 0 ? edge : Infinity); }
}

// ---------------------------------------------------------------- Candlewick
/** Houses shoulder to shoulder and roofs behind the roofs. Gives back its lamps, for the dark. */
export function street(s: Stage, o: { lit?: number; lamps?: boolean; land?: string; bakery?: boolean; far?: string; mist?: number } = {}): Pt3[] {
  const out: Pt3[] = [], lit = o.lit ?? 0;
  s.set(o.land ?? 'cinder', { road: 7, hills: false, open: true });
  for (const [v, x] of [[1, -122], [3, -74], [0, -22], [1, 32], [3, 84], [2, 136], [1, 188]] as const) house(s, v, x, { far: 0.72, y: 17, z: 0.92, lit: lit ? (v * 5 + 3) & 7 : 0 });
  s.tint(o.far ?? '#e39a5c', o.mist ?? 0.42);
  for (const [v, x] of [[3, -222], [0, -166], [2, -109], [1, -58], [3, 57], [0, 112], [1, 165], [2, 217]] as const) out.push(...house(s, v, x, { lit: lit & (v === 1 ? 7 : v === 3 ? 3 : 1) }));
  if (o.bakery === false) out.push(...house(s, 2, -1, { lit: lit & 1 })); else { put(s, 'bakery', 0, 5, { shade: 40 }); if (lit) out.push([0, 26, 26]); }
  if (o.lamps !== false) for (const x of [-140, -84, 84, 140]) { put(s, lit ? 'lamp' : 'lampout', x, 2, { shade: 5 }); if (lit) out.push([x, 47, 30]); }
  return out;
}
/** The whole town from far away, and how much of it is on fire, 0 to 1. */
export function skyline(s: Stage, burn: number, o: { y?: number; far?: number; col?: string; z?: number; lit?: boolean; salt?: number; /** What is left when it has burned out. */ ruin?: boolean } = {}): void {
  const g = s.g, z = (o.z ?? 1) * s.k, far = o.far ?? 0.5, base = s.Y((o.y ?? s.rim) - 0.6 / s.k, 1) + Math.round(s.camy * s.k * (far - 1)), off = s.camx * far * s.k, w = 15 * z, n = Math.ceil(s.w / w) + 3, i0 = Math.floor((off - s.w / 2) / w) - 1, salt = o.salt ?? 3;
  for (let j = 0; j < n; j++) {
    const i = i0 + j, r = scatter(i + 60, salt), X = Math.round(s.cx + i * w - off), top = Math.round(base - (18 + r * 24) * z * (o.ruin ? 0.34 + scatter(i + 60, salt + 3) * 0.5 : 1)), W = Math.ceil(w * 0.9), roof = Math.round((6 + scatter(i + 60, salt + 1) * 7) * z);
    g.fillStyle = o.col ?? '#1c0d18'; g.fillRect(X, top, W, base - top + 2); if (o.ruin) for (let q = 0; q < W; q += 2) { const b = Math.round(scatter(i * 9 + q, salt) * 7 * z); g.fillRect(X + q, top - b, 2, b); } else for (let q = 0; q < roof; q++) { const b = Math.round((W + 4) * (1 - q / roof)); g.fillRect(X - 2 + Math.round((W + 4 - b) / 2), top - q, b, 1); }
    const hot = burn * 1.5 > scatter(i + 60, salt + 2), on = Math.floor(s.t * 6 + i * 3) % 5;
    g.fillStyle = hot ? (on ? '#ffb03f' : '#ff7a2a') : '#ffd77a'; if (hot || o.lit !== false) for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) if (hot || scatter(i * 7 + a * 3 + b, salt) > 0.55) g.fillRect(Math.round(X + W * (0.24 + a * 0.36)), Math.round(top + (4 + b * 7.5) * z), Math.max(1, Math.round(2.2 * z)), Math.max(1, Math.round(3 * z)));
    if (hot && i & 1) flame(g, X + W / 2, top - roof * 0.4, (0.8 + scatter(i + 60, 9) * 0.8) * z * burn, s.t + i, false);
  }
}
/** Rising smoke over all of it, and what the fire does to the sky. */
export function redsky(s: Stage, a: number, col = '#d8401f'): void { const c = s.keep(`red${col}`, s.w, Math.max(8, s.base - s.rim * s.k), (g, w, h) => { const im = g.createImageData(w, h), v = hex(col); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = Math.pow(y / h, 1.7) * 8, k = (Math.floor(q) + (q % 1 > bayer(x, y) ? 1 : 0)) / 8, i = (y * w + x) * 4; im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = Math.round(k * 235); } g.putImageData(im, 0, 0); }); s.g.globalAlpha = clamp(a); s.g.drawImage(c, 0, 0); s.g.globalAlpha = 1; }

// ---------------------------------------------------------------- water
export const SEA = { day: ['#1d8791', '#2fa49f', '#6fd3bd', '#e9fff4'], dusk: ['#5a3a6a', '#8a4f74', '#d9826a', '#ffe3a8'], night: ['#0b1730', '#12284c', '#295a80', '#b6e4f4'], still: ['#33566e', '#3d6a80', '#5b8fa0', '#c7e6ea'] } as const;
/** Water from this height down to the bottom of the picture. `still` is how little it moves, 1 is a mirror. */
export function water(s: Stage, y: number, col: readonly string[], o: { calm?: number; from?: number } = {}): void {
  const g = s.g, Y0 = s.Y(y), H = Math.max(1, s.h - Y0), move = 1 - (o.calm ?? 0), slip = s.camx * s.k;
  if (Y0 >= s.h) return;
  g.fillStyle = col[0]; g.fillRect(0, Y0, s.w, H); const band = Math.round(H * 0.34); g.fillStyle = col[1]; for (let r = 0; r < band; r++) { if (r / band < 0.45) g.fillRect(0, Y0 + r, s.w, 1); else if (r & 1) g.fillRect(0, Y0 + r, s.w, 1); }
  for (let i = 0; i < 54; i++) { const d = Math.pow(scatter(i, 21), 1.5), len = 2 + d * 13 + scatter(i, 5) * 3, x = (((scatter(i, 22) * s.w * 1.3 + Math.sin(s.t * (0.5 + scatter(i, 23) * 0.6) + i) * (2 + d * 5) * move - slip * (0.5 + d * 0.7)) % (s.w + 30)) + s.w + 30) % (s.w + 30) - 15, on = Math.sin(s.t * 1.3 * move + i * 1.9); g.fillStyle = on > 0.55 ? col[3] : col[2]; g.fillRect(Math.round(x), Math.round(Y0 + 1 + d * (H - 3)), Math.round(on > 0.55 ? len * 0.6 : len), 1); }
  g.fillStyle = col[2]; g.fillRect(0, Y0, s.w, 1);
}
/** A light that lies on the water in pieces. */
export function gleam(s: Stage, x: number, y: number, len: number, col: string): void { const g = s.g; g.fillStyle = col; for (let i = 0; i < len; i += 1.6) { const w = (1.4 + (i / len) * 3.4 + Math.sin(s.t * 3 + i) * 1.2) * s.k; if (Math.floor(i * 1.7 + s.t * 2) % 3) g.fillRect(Math.round(s.X(x + Math.sin(i * 1.3 + s.t * 1.7) * 1.4) - w / 2), s.Y(y - i), Math.max(1, Math.round(w)), 1); } }

// ---------------------------------------------------------------- under the ground
/** The Hollow. Everything there is pink, and so is Mourne, so it is a little darker behind people. */
export function hollow(s: Stage, o: Parameters<Stage['set']>[1] = {}, a = 0.44): void { s.set('hollow', o); s.tint('#16061f', a); }
/** A hole in the floor, with a light far down in it. */
export function hole(s: Stage, x: number, y: number, q = 1, glow = '#ff5a86'): void {
  if (q <= 0) return;
  s.art(`hole${Math.round(q * 6)}`, 92, 34, ['#8a3a78', '#1a0620', '#ff8fb4'], (p) => { const z = Math.round(q * 6) / 6, w = 40 * z; p.poly([[-w, -11], [-w * 0.62, -17], [-w * 0.2, -14.6], [w * 0.3, -18.4], [w * 0.72, -14.4], [w, -11.6], [w * 0.74, -4], [w * 0.25, -6], [-w * 0.16, -2], [-w * 0.64, -5.4]], 0, { d: 1 }); p.poly([[-w * 0.93, -10.4], [-w * 0.6, -15.4], [-w * 0.2, -13], [w * 0.3, -16.8], [w * 0.7, -13], [w * 0.93, -10.8], [w * 0.7, -5.4], [w * 0.25, -7.4], [-w * 0.16, -3.6], [-w * 0.62, -6.6]], 1, { t: 0, soft: true }); }, x, y - 11);
  const g = s.g; for (let i = 0; i < 7; i++) { const a = (s.t * 0.4 + i / 7) % 1; g.fillStyle = i % 3 ? glow : '#ffd6e4'; g.fillRect(s.X(x + ((i * 11) % 50 - 25) * q), s.Y(y + 1 + a * 20), 1, 1); }
}
/** Falling: walls that go by, crystals in them, and nothing underneath. `y` is how far down. */
export function shaft(s: Stage, y: number): void {
  const H = 260, c = s.keep('shaft', s.w, H, (g, w, h) => {
    const im = g.createImageData(w, h), a = field(11), b = field(5), wall = ['#0a0414', '#1f0c30', '#43184e', '#74265f', '#b0406f'].map(hex);
    for (let y0 = 0; y0 < h; y0++) for (let x = 0; x < w; x++) {
      const f = (n: (x: number, y: number) => number, X: number, Y: number): number => { const q = y0 / h; return n(X, Y) * (1 - q) + n(X, Y - h / 22) * q; }, side = Math.abs(x / w - 0.5) * 2, edge = 0.5 + (f(a, x < w / 2 ? 3 : 40, y0 / 22) - 0.5) * 0.7, d = (side - edge) * 5 + (f(b, x / 9, y0 / 22 * 1.6) - 0.5) * 1.6, v = clamp(d, 0, 4), i = (y0 * w + x) * 4, k = Math.min(4, Math.floor(v) + (v % 1 > bayer(x, y0) ? 1 : 0)), col = k > 0 ? wall[5 - Math.min(4, k)] ?? wall[1] : wall[0];
      im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const p = new Pix(w, h, ['#ff8fb4', '#7a4bd0'].map(ramp)), r = seeded(9);
    for (let i = 0; i < 26; i++) { const left = i & 1, X = left ? w * (0.04 + r() * 0.2) : w * (0.96 - r() * 0.2), Y = 12 + ((h - 24) * i) / 26, z = 4 + r() * 8, q = left ? 1 : -1; p.poly([[X, Y + 3], [X + q * z * 1.7, Y - z * 0.5], [X + q * z * 0.4, Y - 3.4]], i % 3 ? 0 : 1); }
    g.drawImage(p.bake([26, 8, 40]), 0, 0);
  });
  const Y = -(((y * s.k) % H) + H) % H; for (let v = Y; v < s.h; v += H) s.g.drawImage(c, 0, Math.round(v));
}
/** How large the hands are and how far down: they fill a wide picture, and on a phone held upright they stay above the words. */
const grip = (s: Stage): [number, number, number] => { const k = s.tall ? (s.w / 176) * 1.2 : s.h / 112; return [k, (s.w - 176 * k) / 2, s.tall ? Math.round(s.h * 0.3 - 54 * k) : 0]; };
/** Two hands in the dark. `near`: how far the one from above has come, 1 is holding. `up`: both of them, in dots of the drawing. `burn`: how hot the thumb is. */
export function hands(s: Stage, o: { near: number; up?: number; warm?: number; burn?: number; zoom?: boolean; sway?: number } ): void {
  const g = s.g, [k0, ox0, oy0] = grip(s), z = o.zoom ? 1.75 : 1, k = k0 * z, px = 84, py = 53, ox = o.zoom ? s.w / 2 - px * k : ox0, oy = o.zoom ? (s.tall ? s.h * 0.32 : s.h * 0.46) - py * k : oy0;
  const mx = ox + 92 * k, my = oy + 54 * k, dark = s.keep(`pitch${z}`, s.w, s.h, (c, w, h) => { const v = c.createRadialGradient(mx, my, 6, mx, my, 104 * k0); v.addColorStop(0, '#5a2348'); v.addColorStop(0.55, '#24103a'); v.addColorStop(1, '#0d0716'); c.fillStyle = v; c.fillRect(0, 0, w, h); });
  g.drawImage(dark, 0, 0);
  const warm = o.warm ?? 0; if (warm > 0) { const r = (46 + s.flicker() * 3) * k0 * warm, sx = (mx - s.cx) / s.k + s.camx, sy = (s.base - my) / s.k + s.camy; s.shine(sx, sy, (r * 1.7) / s.k, 0.34 * warm, [196, 74, 60]); s.shine(sx, sy, r / s.k, 0.3 * warm, [255, 150, 80]); }
  const pal = ['#c8c3dc', '#2c1b45', '#d49a72', '#a34545', '#8d2f3a'].map(ramp), view = (p: Pix): Pix => { p.view(ox, oy, k); return p; };
  const low = s.keep(`low${z}`, s.w, s.h, (c, w, h) => { const p = view(new Pix(w, h, pal)); p.limb(-70, 191, 20, 118, 52, 34, 1); p.limb(20, 118, 62, 84, 34, 27, 1); p.limb(56, 88, 92, 60, 17, 14, 0); p.ell(99, 53, 11, 10, 0); p.limb(103, 49, 119, 47, 7, 5, 0); p.limb(103, 54, 118, 55, 7, 5, 0); p.limb(98, 46, 109, 37, 7, 5, 0); c.drawImage(p.bake(), 0, 0); });
  const high = s.keep(`high${z}`, s.w, s.h, (c, w, h) => { const p = view(new Pix(w, h, pal)); p.limb(258, -85, 168, -6, 54, 36, 3); p.limb(168, -6, 124, 32, 36, 28, 3); p.limb(130, 28, 105, 46, 19, 17, 2); p.ell(93, 57, 13, 12, 2); for (const [x, y] of [[74, 60], [77, 67], [83, 73]]) p.limb(88, 58, x, y, 8, 6, 2); p.limb(96, 48, 80, 50, 9, 7, 2); p.ell(81, 50, 3.4, 3, 4, { soft: true, t: 3 }); p.dot(80, 49, 4, 4, 2); c.drawImage(p.bake(), 0, 0); });
  const up = Math.round((o.up ?? 0) * k), sway = Math.round((o.sway ?? 0) * k0), away = 1 - clamp(o.near);
  if (away >= 1) { g.drawImage(low, 0, sway - up); return; }
  g.drawImage(low, Math.round(-away * 6 * k), Math.round(sway - up + away * 16 * k)); g.drawImage(high, Math.round(away * 78 * k), Math.round(sway - up - away * 86 * k));
  const burn = o.burn ?? 0; if (burn > 0 && away <= 0) { const X = ox + 81 * k, Y = oy + 50 * k + sway - up; g.save(); g.globalCompositeOperation = 'lighter'; for (const [r, c] of [[9, 'rgba(255,90,40,.22)'], [5.6, 'rgba(255,140,60,.32)'], [3, 'rgba(255,220,150,.5)']] as const) { g.globalAlpha = burn; g.fillStyle = c; g.beginPath(); g.arc(X, Y, r * k * (0.92 + s.flicker() * 0.12), 0, 6.3); g.fill(); } g.restore(); }
}
/** A hand made of nothing but embers. `q` is how much of it has already blown away. */
export function emberhand(s: Stage, x: number, y: number, q: number, o: { flip?: boolean; arm?: number; a?: number } = {}): void {
  const g = s.g, m = o.flip ? -1 : 1, n = 58; if (q >= 1) return;
  for (let i = 0; i < n; i++) {
    const part = i % 5, u = scatter(i, 41), v = scatter(i, 42), [bx, by] = part < 2 ? [(u - 0.5) * 4.6, (v - 0.5) * 3.8] : part === 2 ? [-2.6 - u * 1.6, -2.2 + v * 4.8] : [2 + u * (o.arm ?? 9), 1.4 + u * (o.arm ?? 9) * 1.25 + (v - 0.5) * 2.6], gone = clamp(q * 1.7 - scatter(i, 43) * 0.7), X = s.X(x + m * bx + Math.sin(s.t * 2 + i) * gone * 5), Y = s.Y(y + by + gone * (10 + v * 14)), hot = 0.5 + 0.5 * Math.sin(s.t * 3.4 + i * 1.7);
    if (gone >= 1) continue; g.globalAlpha = (o.a ?? 1) * (1 - gone) * (0.5 + hot * 0.5); g.fillStyle = hot > 0.72 ? '#fff0b8' : hot > 0.36 ? '#ffb347' : '#e0602a'; const c = Math.max(1, Math.round(s.k * 0.55)); g.fillRect(X, Y, c, c);
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- inside
/** Planks, a floor, and the light of one lamp. */
export function room(s: Stage, o: { floor?: number } = {}): void {
  const deep = o.floor ?? 7, c = s.keep(`room${s.k}|${deep}`, s.w, s.h + 40, (g, w, h) => {
    const k = s.k, y = s.base - Math.round(deep * k); g.fillStyle = '#6d4632'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += Math.round(9 * k)) { g.fillStyle = (x / Math.round(9 * k)) % 2 ? '#75503a' : '#65402e'; g.fillRect(x, 0, Math.round(9 * k), y); g.fillStyle = '#4a2c24'; g.fillRect(x, 0, 1, y); for (let i = 0; i < 4; i++) g.fillRect(x + 2 + ((i * 7) % Math.max(2, Math.round(7 * k))), ((i * 61 + x * 3) % Math.max(1, y)), 1, 5); }
    g.fillStyle = '#4a2c24'; g.fillRect(0, y - 3, w, 3); g.fillStyle = '#8a5a3a'; g.fillRect(0, y, w, h - y); for (let i = 0; i < 12; i++) { g.fillStyle = '#6d4632'; g.fillRect(0, y + Math.round((i * i + i * 3) * 0.9 * k), w, 1); }
  });
  s.g.drawImage(c, 0, Math.round(s.camy * s.k));
}
/** A window from the inside. What there is to see through it is up to you, within these dots. */
export function pane(s: Stage, x: number, y: number, view: (g: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number) => void, o: { w?: number; h?: number } = {}): void {
  const g = s.g, w = Math.round((o.w ?? 22) * s.k), hgt = Math.round((o.h ?? 24) * s.k), X = s.X(x) - Math.round(w / 2), Y = s.Y(y) - hgt, b = Math.max(2, Math.round(2.2 * s.k));
  g.fillStyle = '#1b0b16'; g.fillRect(X - b - 1, Y - b - 1, w + 2 * b + 2, hgt + 2 * b + 2); g.fillStyle = '#a9764e'; g.fillRect(X - b, Y - b, w + 2 * b, hgt + 2 * b); g.fillStyle = '#c99a6a'; g.fillRect(X - b, Y - b, w + 2 * b, 1);
  g.save(); g.beginPath(); g.rect(X, Y, w, hgt); g.clip(); view(g, X, Y, w, hgt); g.restore();
  g.fillStyle = '#8a5a3a'; const m = Math.max(1, Math.round(1.3 * s.k)); g.fillRect(X + Math.round((w - m) / 2), Y, m, hgt); g.fillRect(X, Y + Math.round(hgt * 0.46), w, m); g.fillStyle = '#c99a6a'; g.fillRect(X - b - 2, Y + hgt + b - 1, w + 2 * b + 4, Math.max(2, Math.round(1.6 * s.k)));
}
/** Night, with a moon that has got as far as this, 0 to 1; or a day with a sun. */
export const sky = (day: number, at: number) => (g: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number): void => { const [a, b] = [mix([22, 26, 62], [140, 190, 226], day), mix([52, 46, 96], [246, 214, 168], day)]; for (let i = 0; i < 6; i++) { const c = mix(a, b, i / 5); g.fillStyle = `rgb(${c.map(Math.round)})`; g.fillRect(X, Y + Math.round((h * i) / 6), w, Math.ceil(h / 6)); } g.fillStyle = day > 0.5 ? '#fff3b8' : '#f4f1ff'; const r = Math.max(2, Math.round(w * 0.12)), x = X + w * at, y = Y + h * (0.62 - Math.sin(at * Math.PI) * 0.4); g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); if (day < 0.5) for (let i = 0; i < 6; i++) g.fillRect(Math.round(X + scatter(i, 3) * w), Math.round(Y + scatter(i, 4) * h * 0.7), 1, 1); };

// ---------------------------------------------------------------- what somebody means
/** An oval with a hard edge. */
export function blob(g: CanvasRenderingContext2D, X: number, Y: number, rx: number, ry: number, col: string): void { g.fillStyle = col; for (let y = -Math.ceil(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))); if (w > 0) g.fillRect(Math.round(X) - w, Math.round(Y) + y, w * 2, 1); } }
/** What somebody says, or thinks, as a picture. The tail goes to `to`. */
export function bubble(s: Stage, x: number, y: number, view: (g: CanvasRenderingContext2D, X: number, Y: number, z: number) => void, o: { r?: number; to?: [number, number]; think?: boolean; q?: number } = {}): void {
  const q = clamp(o.q ?? 1); if (q <= 0) return;
  const g = s.g, r = (o.r ?? 10) * s.k * (0.4 + 0.6 * ease(q, 0, 1)), X = s.X(x), Y = Math.max(s.Y(y), Math.round(r * 0.84) + 4), [tx, ty] = o.to ?? [x, y - 20], X2 = s.X(tx), Y2 = s.Y(ty), dot = (i: number, more: number, col: string): void => { const f = [0.98, 1.3][i] * r, d = Math.hypot(X2 - X, Y2 - Y) || 1; blob(g, X + ((X2 - X) / d) * f, Y + ((Y2 - Y) / d) * f, r * [0.2, 0.12][i] + more, r * [0.18, 0.11][i] + more, col); };
  const tail = (more: number, col: string): void => { g.fillStyle = col; const n = Math.max(1, Math.round(Math.abs(Y2 - Y) - r * 0.5)); for (let i = 0; i < n; i++) { const v = i / n, w = Math.round((1 - v) * r * 0.24 + more); g.fillRect(Math.round(X + (X2 - X) * (0.32 + v * 0.62)) - w, Math.round(Y + Math.sign(Y2 - Y) * (r * 0.5 + i)), w * 2, 1); } };
  const all = (more: number, col: string): void => { if (o.think) { dot(0, more, col); dot(1, more, col); } else tail(more, col); blob(g, X, Y, r + more, r * 0.84 + more, col); };
  all(1.4, '#2a1620'); all(0, '#f6ead2'); if (q > 0.6) view(g, X, Y, s.k);
}
/** What time it is, on a clock at x, y. */
export function hours(s: Stage, x: number, y: number, h: number, z = 1): void {
  put(s, 'clock', x, y, { z }); const Y = y + 11 * z; for (const [a, l, w] of [[(h % 12) / 12, 3.6, 1.3], [h % 1, 5.6, 0.9]] as const) s.rod([[x, Y], [x + Math.sin(a * Math.PI * 2) * l * z, Y + Math.cos(a * Math.PI * 2) * l * z]], '#4a2430', Math.max(1, Math.round(s.k * w * z)), '#4a2430');
}
/** A sky of your own, for when the sun has something to do. */
export function heaven(s: Stage, key: string, cols: readonly string[], a = 1): void {
  if (a <= 0) return;
  const c = s.keep(`heaven${key}`, s.w, s.h, (g, w, h) => { const im = g.createImageData(w, h), C = cols.map(hex), H = s.base - s.rim * s.k; for (let y = 0; y < h; y++) { const v = Math.min(1, y / H) * (C.length - 1), n = Math.min(C.length - 2, Math.floor(v)); for (let x = 0; x < w; x++) { const q = C[v - n > bayer(x, y) ? n + 1 : n], i = (y * w + x) * 4; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; } } g.putImageData(im, 0, 0); });
  s.g.globalAlpha = Math.min(1, a); s.g.drawImage(c, 0, 0); s.g.globalAlpha = 1;
}
/** A wall of stone from one side of the picture to the other. `y` is its foot. */
export function rampart(s: Stage, y: number, high: number): void {
  const h = Math.round(high * s.k), r = Math.max(4, Math.round(5 * s.k)), c = s.keep(`rampart${s.k}|${high}`, s.w + r * 4, h, (g, w, H) => { g.fillStyle = '#2a2233'; g.fillRect(0, 0, w, H); for (let j = 0, v = 7; v < H; j++, v += r) for (let x = -((j % 2) * r); x < w; x += r * 2) { const n = scatter(x + j * 31, 7); g.fillStyle = n > 0.6 ? '#94899a' : n > 0.3 ? '#857a8c' : '#776c80'; g.fillRect(x + 1, v + 1, r * 2 - 1, r - 1); g.fillStyle = '#a99fae'; g.fillRect(x + 1, v + 1, r * 2 - 1, 1); } g.fillStyle = '#a99fae'; g.fillRect(0, 1, w, 5); g.fillStyle = '#d2c9d2'; g.fillRect(0, 1, w, 1); for (let x = r; x < w; x += r * 3) { g.fillStyle = '#2a2233'; g.fillRect(x, 1, 1, 5); } });
  s.g.drawImage(c, -r * 2 - (Math.round(s.camx * s.k) % (r * 2)), s.Y(y + high));
}

// ---------------------------------------------------------------- a page
/** Letters as somebody writes them who does not often have to write large. */
const PEN: Record<string, string> = { T: '#####..#....#....#....#....#....#..', H: '#...##...##...#######...##...##...#', E: '######....#....####.#....#....#####', R: '####.#...##...#####.#.#..#..#.#...#', I: '###.#..#..#..#..#.###', S: '.#####....#.....###.....#....#####.', O: '.###.#...##...##...##...##...#.###.', M: '#...###.###.#.##.#.##...##...##...#', B: '####.#...##...#####.#...##...#####.', D: '####.#...##...##...##...##...#####.', Y: '#...##...#.#.#...#....#....#....#..', A: '.###.#...##...#######...##...##...#', V: '#...##...##...##...#.#.#..#.#...#..', F: '######....#....####.#....#....#....', G: '.#####....#....#..###...##...#.###.', N: '#...###..##.#.##.#.##..###...##...#', W: '#...##...##...##.#.##.#.###.###...#', U: '#...##...##...##...##...##...#.###.', L: '#....#....#....#....#....#....#####', C: '.#####....#....#....#....#.....####', "'": '##.....', '.': '......#', K: '#...##..#.#.#..##...#.#..#..#.#...#' };
const wide = (c: string): number => (c === 'I' ? 3 : c === '.' || c === "'" ? 1 : c === ' ' ? 3 : 5);
export const measure = (text: string, z: number): number => [...text].reduce((a, c) => a + (wide(c) + 1) * z, -z);
/** Writes as many of the letters as there has been time for. X and Y are dots. Gives back where the pen is. */
export function pen(s: Stage, text: string, X: number, Y: number, z: number, col: string, many = 99): [number, number] {
  const g = s.g; let x = X, i = 0, last: [number, number] = [X, Y + 6 * z]; g.fillStyle = col;
  for (const c of text) { if (i >= many) break; const m = PEN[c], w = wide(c), jig = Math.round((scatter(i, 77) - 0.5) * z * 0.9); if (m) { for (let q = 0; q < m.length; q++) if (m[q] === '#') g.fillRect(Math.round(x + (q % w) * z), Math.round(Y + Math.floor(q / w) * z + jig), z, z); last = [x + w * z, Y + 5 * z + jig]; } x += (w + 1) * z; i++; }
  return last;
}
/** The journal, close by. Gives back the paper: x, y, width, and the distance between the lines, in dots. */
export function leaf(s: Stage, lines: number, o: { col?: string } = {}): [x: number, y: number, w: number, row: number] {
  const w = s.tall ? s.w - 18 : Math.min(236, Math.round(s.w * 0.86)), X = Math.round((s.w - w) / 2), Y = s.tall ? s.top + 6 : Math.round(s.top * 0.75), row = Math.max(9, Math.round(s.h / (s.tall ? 26 : 13)));
  const c = s.keep(`leaf${lines}${o.col ?? ''}`, s.w, s.h, (g) => {
    g.fillStyle = '#3a2028'; g.fillRect(0, 0, s.w, s.h); for (let i = 0; i < s.h; i += 7) { g.fillStyle = '#482830'; g.fillRect(0, i, s.w, 3); }
    g.fillStyle = '#8a4b32'; g.fillRect(X - 5, Y - 4, w + 10, s.h); g.fillStyle = o.col ?? '#ecdcb6'; g.fillRect(X, Y, w, s.h); g.fillStyle = '#d6bf92'; for (let y = Y; y < s.h; y++) for (let x = 0; x < 9; x++) if (bayer(X + x, y) > x / 9) { g.fillRect(X + x, y, 1, 1); g.fillRect(X + w - 1 - x, y, 1, 1); }
    g.fillStyle = '#c9ae86'; for (let y = Y + row + 6; y < s.h; y += row) g.fillRect(X + 4, y, w - 8, 1);
    // What he wrote on the days before.
    for (let l = 0; l < lines; l++) scrawl(g, X + 14, Y + 3 + row * (l + 1), w - 30, row, l);
  });
  s.g.drawImage(c, 0, 0);
  return [X, Y, w, row];
}
/** Handwriting nobody can read, which is how it should be. */
export function scrawl(g: CanvasRenderingContext2D, x: number, y: number, w: number, row: number, seed: number, q = 1, col = '#6b4a4a'): void {
  const r = seeded(seed * 13 + 7), end = x + w * (0.72 + r() * 0.28), h = Math.max(2, Math.round(row * 0.32)); g.fillStyle = col;
  for (let X = x; X < Math.min(end, x + w * q); ) { const word = 5 + Math.floor(r() * 16); for (let i = 0; i < word && X < end; i++, X++) { if (X > x + w * q) return; const up = r() < 0.16 ? h + 2 : Math.round(r() * h); g.fillRect(Math.round(X), y + (up > h ? -h - 1 : -Math.round(up * 0.6)), 1, up > h ? h : 1); if (i % 2) g.fillRect(Math.round(X), y - Math.round(h * 0.4), 1, 1); } X += 4; }
}
/** Somebody who counts on their fingers: this many are up. Its wrist is at x, y. */
export function fingers(s: Stage, up: number, x: number, y: number, z: number, o: { skin?: string; sleeve?: string } = {}): Pt2[] {
  const tip: Pt2[] = [[-15, 63], [-5, 68], [5.4, 66], [15.4, 58]];
  s.art(`fingers${up}${o.skin ?? ''}`, 78, 96, [o.skin ?? '#b98a6a', o.sleeve ?? '#3f7a6c', '#f0c8a0'], (p) => {
    p.limb(0, 10, 0, -12, 33, 30, 1); p.limb(-17, -13, 17, -13, 5, 5, 1, { d: 1 }); p.poly([[-14, -13], [-20, -30], [-19, -42], [19, -42], [19.6, -30], [13, -13]], 0);
    tip.forEach(([X, Y], i) => { const on = i < up, len = on ? Y : 45; p.limb(X, -38, X * (on ? 1.04 : 0.98), -len, 9.6, on ? 7.4 : 9, 0); if (on) { p.ell(X + 1, -len + 1, 2.2, 1.8, 2, { soft: true, t: 4 }); for (const q of [0.3, 0.62]) p.limb(X - 2.8, -(40 + (len - 40) * q), X + 2.6, -(40 + (len - 40) * q) + 0.4, 0.8, 0.8, 0, { soft: true, t: 1 }); } else p.limb(X - 2.4, -41, X + 2.4, -41, 0.9, 0.9, 0, { soft: true, t: 1 }); });
    p.limb(-18, -26, up > 2 ? 12 : 2, -34, 10, 8, 0); for (const [a, b, c, d] of [[-12, -20, 4, -18], [-9, -24.6, -2, -21]]) p.limb(a, b, c, d, 0.9, 0.9, 0, { soft: true, t: 1 });
  }, x, y, { z });
  return tip.map(([X, Y]) => [x + X * 1.04 * z, y + (Y + 2) * z]);
}

// ---------------------------------------------------------------- what hangs, and what floats
/** The First Bell on its beam. `a` is how far it has swung, in radians; the clapper comes a little later. */
export function bell(s: Stage, x: number, y: number, a: number, o: { z?: number; dim?: boolean } = {}): void {
  const n = Math.round(a / 0.045), c = Math.round(a / 0.09), pal = [o.dim ? '#8a7352' : '#d9a441', '#6b4a5e', '#3a2030'];
  s.art('beam', 104, 92, pal, (p) => { p.limb(-38, 0, -30, -80, 6, 5, 1); p.limb(38, 0, 30, -80, 6, 5, 1); p.limb(-37, -80, 37, -80, 8, 8, 1); for (const q of [-1, 1]) p.limb(q * 34, -66, q * 20, -78, 4, 4, 1, { d: -1 }); }, x, y, { z: o.z });
  s.art(`bell${n}|${c}${o.dim ? 'd' : ''}`, 104, 92, pal, (p) => { const q = turned(p, n * 0.045, 0, -78), k = turned(p, n * 0.045 - c * 0.12, 0, -68); q.limb(0, -78, 0, -68, 4, 4, 2); k.limb(0, -60, 0, -18, 2.4, 2.4, 2, { t: 1 }); k.ell(0, -16, 4.6, 4.6, 2); q.poly([[-24, -20], [-18, -29], [-15, -56], [-8, -68], [8, -68], [15, -56], [18, -29], [24, -20]] as Pt[], 0); q.limb(-24, -20, 24, -20, 6, 6, 0, { d: 1 }); for (const Y of [-49, -34]) q.limb(-15.6 - (Y + 49) * 0.1, Y, 15.6 + (Y + 49) * 0.1, Y, 1.8, 1.8, 0, { d: -1, soft: true }); q.limb(-7, -62, -10.4, -32, 2.6, 2, 0, { soft: true, t: 4 }); }, x, y, { z: o.z });
}
/** What sits on the seat goes with it. `a` is the angle of the chains; it squeaks where they turn back. */
export function swing(s: Stage, x: number, a: number, rider: ((x: number, y: number, a: number) => void) | null, o: { y?: number; still?: boolean } = {}): Pt2 {
  const y = o.y ?? 0, L = 38, X = x + 1 + Math.sin(a) * L, Y = y + 48 - Math.cos(a) * L;
  put(s, 'swingback', x, y); s.rod([[x + 5, y + 49], [X + 3.4, Y + 1]], '#a9a4bc', 1); s.rod([[X - 5.4, Y - 0.4 - Math.sin(a) * 5], [X + 5.4, Y - 0.4 + Math.sin(a) * 5]], '#b4553c', Math.max(2, Math.round(s.k * 1.6)));
  rider?.(X, Y, a); s.rod([[x - 3, y + 47.4], [X - 3.4, Y]], '#e6e2f2', 1); put(s, 'swingfront', x, y);
  return [X, Y];
}
/** The same swing from so close that there is only the beam, two chains, and the one that needs oil. `on` is how loud. */
export function chains(s: Stage, a: number, on: number): void {
  const g = s.g, z = s.tall ? s.w / 184 : s.h / 176, top = Math.round((s.tall ? s.base * 0.36 : s.h * 0.3)), hi = Math.round(34 * z);
  g.drawImage(s.keep('beam', s.w, hi + 8, (c, w, h) => { const p = new Pix(w, h, ['#9a7050'].map(ramp)); p.limb(-30, h * 0.47, w + 30, h * 0.47, h - 10, h - 10, 0); for (let i = 0; i < 26; i++) { const x = scatter(i, 51) * w, y = h * (0.24 + scatter(i, 52) * 0.5); p.limb(x, y, x + 12 + scatter(i, 53) * 40, y + 1, 1, 1, 0, { soft: true, t: 1 }); } c.drawImage(p.bake(), 0, 0); }), 0, top - hi);
  const link = (side: number, face: boolean): HTMLCanvasElement => s.keep(`link${side}${face ? 1 : 0}`, 20 * z, 24 * z, (c, w, h) => { const p = new Pix(w, h, [side < 0 ? '#b0623a' : '#a9a4bc', '#6a3424'].map(ramp)); p.view(w / 2, h / 2, z); if (face) for (let i = 0; i < 12; i++) { const b = (i / 12) * Math.PI * 2, d = ((i + 1) / 12) * Math.PI * 2; p.limb(Math.sin(b) * 5, Math.cos(b) * 8, Math.sin(d) * 5, Math.cos(d) * 8, 3, 3, 0); } else p.limb(0, -8, 0, 8, 3.4, 3.4, 0); if (side < 0) p.ell(face ? 5 : 0.4, face ? 2 : -3, 1.2, 1.8, 1, { soft: true }); c.drawImage(p.bake(), 0, 0); });
  for (const side of [-1, 1]) {
    const x = s.cx + side * 34 * z, y = top - 2 * z;
    for (let i = 13; i >= 0; i--) { const L = (4 + i * 12.4) * z, b = a * (0.55 + i * 0.05), c = link(side, i % 2 === 0); g.save(); g.translate(Math.round(x + Math.sin(b) * L), Math.round(y + Math.cos(b) * L)); g.rotate(-b); g.drawImage(c, -Math.round(c.width / 2), -Math.round(c.height / 2)); g.restore(); }
    g.drawImage(s.keep(`hook${side}`, 26 * z, 22 * z, (c, w, h) => { const p = new Pix(w, h, [side < 0 ? '#8f4a30' : '#7d7894'].map(ramp)); p.view(w / 2, h - 9 * z, z); p.limb(-7, -8, 7, -8, 5, 5, 0); for (let i = 0; i < 8; i++) { const b = -Math.PI / 2 + (i / 8) * Math.PI, d = -Math.PI / 2 + ((i + 1) / 8) * Math.PI; p.limb(Math.sin(b) * 5, -5 + Math.cos(b) * 7, Math.sin(d) * 5, -5 + Math.cos(d) * 7, 2.6, 2.6, 0); } c.drawImage(p.bake(), 0, 0); }), Math.round(x - 13 * z), Math.round(y - 13 * z));
  }
  if (on <= 0.04) return;
  // Just the left one.
  const X = s.cx - 34 * z, Y = top + 2 * z; g.fillStyle = '#ffe99c'; g.globalAlpha = clamp(on * 1.4);
  for (let i = 0; i < 6; i++) { const b = -1.05 + i * 0.34 + (i > 2 ? 2.2 : 0), d = (15 + on * 7) * z; for (let j = 0; j < 9 * z; j += 2) g.fillRect(Math.round(X + Math.cos(b + Math.PI) * (d + j)), Math.round(Y + Math.sin(b + Math.PI) * -(d + j) * 0.86), 2, 2); }
  for (let i = 0; i < 7; i++) { const q = (s.t * 1.3 + scatter(i, 61)) % 1; g.globalAlpha = on * (1 - q); g.fillStyle = i % 2 ? '#d98a4a' : '#8f4a30'; g.fillRect(Math.round(X + (scatter(i, 62) - 0.5) * 16 * z), Math.round(Y + q * 60 * z), 2, 2); } g.globalAlpha = 1;
}
/** Brambles that come up out of the ground and take their time. Seed says where they go, `q` how far they have got. */
export function brambles(s: Stage, x: number, y: number, q: number, seed: number, high = 34, o: At & { /** How thick they are. */ fat?: number } = {}): void {
  if (q <= 0) return;
  const f = o.fat ?? 1, r = seeded(seed), n = 14, m = o.flip ? -1 : 1, lean = (r() - 0.35) * 26, pts: Pt2[] = [], curl = 2 + r() * 4;
  for (let i = 0; i <= Math.floor(n * clamp(q)); i++) { const v = i / n; pts.push([x + m * (lean * v * v + Math.sin(v * curl + seed) * 5 * v), y + high * Math.sin(v * 1.45)]); }
  s.rod(pts, f > 1 ? '#6f8f4a' : '#4f6b3a', Math.max(1, Math.round(s.k * 1.1 * f)), '#1c2a1c');
  const g = s.g, c = Math.max(2, Math.round(s.k * 1.7 * Math.sqrt(f))); pts.forEach(([a, b], i) => { if (i % 2 || i < 2) return; const X = s.X(a), Y = s.Y(b), d = i % 4 ? -c : 1; g.fillStyle = '#1c2a1c'; g.fillRect(X + d - 1, Y - 1, c + 2, c + 1); g.fillStyle = i % 3 ? '#6f9c46' : '#9cc35c'; g.fillRect(X + d, Y, c, c - 1); if (i % 6 === 2 && q > 0.8) { g.fillStyle = '#c9486a'; const e = f > 1 ? c : 2; g.fillRect(X + d + 1, Y + c - 1, e, e); if (f > 1) { g.fillStyle = '#ff9db4'; g.fillRect(X + d + 1, Y + c - 1, Math.ceil(e / 2), Math.ceil(e / 2)); } } });
}
/** A little flame on two legs. It is nobody, as far as anybody knows, and it is in a great hurry. */
export function runaway(s: Stage, x: number, y: number, z = 1, flip = false): void {
  const n = Math.floor(s.t * 11 + x * 0.1) % 4, m = flip ? -1 : 1, hop = n % 2 ? 1.6 : 0;
  s.shine(x, y + 6 * z, 15 * z, 0.5, [255, 130, 44]);
  s.art(`runaway${n}`, 26, 32, ['#ff9a3c', '#ffd34f', '#fff0b8'], (p) => { const a = [4, 0, -4, 0][n]; p.limb(-1, -7, -a - 1, -0.6, 2.2, 1.6, 0, { soft: true }); p.limb(1, -7, a + 1, -0.6 - (n % 2 ? 2 : 0), 2.2, 1.6, 0, { soft: true }); p.poly([[-5, -6], [-6.4, -12], [-9, -19 - (n % 2)], [-3, -16], [-2, -24 + n % 2], [2.4, -16.4], [6, -12], [5, -6]], 0, { soft: true, t: 3 }); p.ell(0, -9.6, 4, 4.4, 1, { soft: true, t: 4 }); p.ell(0.8, -8.8, 2, 2.4, 2, { soft: true, t: 4 }); }, x, y + hop, { z, flip: m < 0, line: [150, 40, 24] });
}
/** One of the four pieces of a heartbeat: Bloom, Tide, Storm, and the one that nobody wanted. */
export const BEATCOL = ['#7ed36a', '#4fc3f0', '#b98cff', '#ff9a3c'] as const;
export function slice(s: Stage, i: number, x: number, y: number, z = 1, whole = 0): void {
  s.art(`slice${i}|${whole ? 1 : 0}`, 30, 32, [whole ? '#ffd34f' : BEATCOL[i], '#fff6d8'], (p) => { const a0 = (i * Math.PI) / 2 + Math.PI, pts: Pt[] = [[0, -15]]; for (let j = 0; j <= 7; j++) { const a = a0 + (j / 7) * (Math.PI / 2); pts.push([Math.cos(a) * 11, -15 + Math.sin(a) * 11]); } p.poly(pts, 0, { soft: true, t: 3 }); const m = a0 + Math.PI / 4; p.ell(Math.cos(m) * 6.4, -15 + Math.sin(m) * 6.4, 2.4, 2.4, 1, { soft: true, t: 4 }); }, x, y - 15 * z, { z, line: [70, 30, 40] });
}
/** Coins that jump from a hand to a counter, and stay there. */
export function coins(s: Stage, t: number, from: Pt2, to: Pt2, n = 14, wide2 = 9): void {
  const g = s.g, c = Math.max(2, Math.round(s.k * 1.1));
  for (let i = 0; i < n; i++) { const q = (t - i * 0.07) / 0.42; if (q <= 0) continue; const e = Math.min(1, q), X = lerp(from[0], to[0] + (scatter(i, 51) - 0.5) * wide2 * 2, e), Y = lerp(from[1], to[1] + Math.floor(i / 6) * 1.4 + (i % 3) * 0.3, e) + Math.sin(e * Math.PI) * 9 + (q > 1 && q < 1.5 ? Math.sin((q - 1) * 2 * Math.PI) * 1.6 : 0); g.fillStyle = '#5a3414'; g.fillRect(s.X(X) - 1, s.Y(Y) - 1, c + 2, c + 1); g.fillStyle = (Math.floor(s.t * 12 + i) % 4) && q < 1 ? '#fff0b8' : i % 3 ? '#ffd34f' : '#e8a83c'; g.fillRect(s.X(X), s.Y(Y), c, c - 1); }
}
/** Memory is browner than the world, and darker at the edges. */
export function memory(s: Stage, a = 0.17): void { s.tint('#6a3a22', a); s.frame(0.78); }
/** A flash of white where something begins or ends, unless somebody asked for quiet. */
export const cutTo = (s: Stage, t: number, at: number, len = 0.12, col = '#0b0714'): void => { const q = Math.abs(t - at); if (q < len) s.fade(1 - q / len, col); };
export { ease };
