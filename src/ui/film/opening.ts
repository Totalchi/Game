import { bayer } from '../kit/arena';
import { field } from '../kit/map';
import { Pix, hex, mix, ramp, type RGB } from '../pixel';
import { seeded } from '../world';
import { face, type Look } from './puppet';
import { house, put, smoke } from './props';
import type { Shot } from './shots';
import { clamp, ease, lerp, line, type Pt2, type Pt3, type Stage } from './stage';

/**
 * How it begins. One old man, one dog, and a heart that skips a beat.
 * The times are those of the voice: every cut falls on the word it belongs to. See tools/voice for when each word is said.
 */
export const BEAT = 60 / 66;
/** 1 on the beat, and fading until the next one. */
const thud = (bt: number, slow = 4): number => (bt < 0 ? 0 : Math.exp(-(bt % 1) * slow));

// ---------------------------------------------------------------- 1. down there
const DEEP = 330;
const EARTH: [number, RGB][] = ([[0, '#6f8f43'], [5, '#6a4a30'], [40, '#7d5236'], [92, '#6d4038'], [150, '#573347'], [215, '#38224c'], [285, '#1c1034'], [420, '#0b0618']] as const).map(([d, c]) => [d, hex(c)]);
/** Where the beat finds its way up. */
const VEINS: Pt2[][] = [-74, -44, -17, 13, 41, 72].map((x, i) => { const r = seeded(31 + i * 7), out: Pt2[] = [[x * 0.06, -DEEP + 8]]; for (let q = 1; q <= 16; q++) out.push([x * Math.pow(q / 16, 0.72) + (q < 16 ? (r() - 0.5) * 15 : 0), -DEEP + 8 + ((DEEP - 14) * q) / 16]); return out; });
/** Who sleeps where. They have made it warm. */
const HOLES: [x: number, deep: number, who: string][] = [[-25, 50, 'sporeling'], [27, 84, 'toastoad'], [-22, 128, 'wickmouse']];
function soil(s: Stage): HTMLCanvasElement {
  const k = s.k, half = s.half;
  return s.keep('soil', s.w, (DEEP + 170) * k, (g, w, h) => {
    const im = g.createImageData(w, h), a = field(7), b = field(19);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x / k - half, d = y / k, bent = d < 4 ? d : Math.max(4, d + (a(X / 27 + 40, d / 33) - 0.5) * 34 + (b(X / 7 + 9, d / 8) - 0.5) * 8);
      let i = 0; while (i < EARTH.length - 2 && EARTH[i + 1][0] <= bent) i++;
      const [d0, c0] = EARTH[i], [d1, c1] = EARTH[i + 1], v = clamp((bent - d0) / (d1 - d0)) * 4, n = b(X / 3.1 + 3, d / 2.2);
      let c = mix(c0, c1, (Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)) / 4);
      if (n > 0.76) c = mix(c, [255, 226, 180], 0.12); else if (n < 0.2) c = mix(c, [10, 4, 20], 0.22);
      const q = (y * w + x) * 4; im.data[q] = c[0]; im.data[q + 1] = c[1]; im.data[q + 2] = c[2]; im.data[q + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // What has ended up down here in the course of time. Nobody has missed the shoe yet.
    const p = new Pix(w, h, ['#8d8496', '#6b4630', '#1a0f24', '#e6d8c0', '#cfd8e6', '#d9a441', '#a78be0', '#9a6b45', '#b4553c', '#9a6a4a'].map(ramp)), r = seeded(5); p.view(w / 2, 0, k);
    for (let i = 0; i < 90; i++) { const d = 14 + r() * 285, z = 1.2 + r() * r() * 5; p.ell((r() - 0.5) * half * 2, d, z * 1.25, z * 0.86, d > 190 ? 6 : 0, { d: d > 190 ? -2 : -1 }); }
    // Roots have an edge of earth, not of ink.
    const deepRoots = new Pix(w, h, [ramp('#8a5c3a')]); deepRoots.view(w / 2, 0, k);
    const root = (x: number, y: number, a: number, len: number, q: number): void => { if (q < 1 || len < 3) return; const X = x + Math.sin(a) * len, Y = y + Math.cos(a) * len; deepRoots.limb(x, y, X, Y, q, q * 0.84, 0, { soft: true, t: q > 2.6 ? 3 : 2 }); root(X, Y, a * 0.9 + (r() - 0.5) * 0.7, len * 0.92, q * 0.82); if (r() < 0.4) root(X, Y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4), len * 0.8, q * 0.6); };
    for (const [x, a, q] of [[45, -0.4, 6], [50, 0.34, 5.4], [48, 0, 4.4], [-61, 0.24, 5], [-65, -0.3, 4.4], [6, 0.1, 2.4], [-36, -0.2, 2]]) root(x, -4, a, 11, q);
    g.drawImage(deepRoots.bake([74, 44, 34]), 0, 0);
    // Everybody's bed is an extension of somebody else's tunnel.
    for (const [x, d] of HOLES) { const q = x < 0 ? 1 : -1; p.limb(x + q * 9, d - 3, x + q * 27, d - 25, 9.6, 7.6, 9, { d: -1, soft: true }); p.ell(x, d, 21, 12.5, 9, { d: -1 }); }
    for (const [x, d] of HOLES) { const q = x < 0 ? 1 : -1; p.limb(x + q * 7, d - 2, x + q * 27.4, d - 26, 6.6, 5, 2, { t: 1, soft: true }); p.ell(x, d - 0.4, 19, 11, 2, { t: 1, soft: true }); p.ell(x, d + 6.4, 15, 4, 9, { t: 2, soft: true }); }
    const cup = (x: number, y: number): void => { p.poly([[x - 4, y - 3], [x + 3, y - 5], [x + 4, y + 2], [x - 1, y + 4]], 4); p.ell(x + 6, y - 1, 2, 2, 4, { t: 2 }); };
    cup(4, 32); cup(50, 118);
    p.limb(-52, 78, -52, 94, 1.7, 1.7, 7); p.limb(-52, 86, -41, 88, 1.7, 1.7, 7); p.limb(-41, 88, -42, 96, 1.7, 1.7, 7); p.limb(-52, 78, -46, 77, 1.7, 1.7, 7);
    p.ell(8, 150, 7, 7, 3); p.ell(8.6, 150.4, 4.6, 4.6, 3, { d: -1 }); p.ell(9, 151, 2.2, 2.2, 3, { t: 1 });
    p.poly([[33, 168], [36, 162], [40, 162], [40, 167], [48, 169], [48, 172], [33, 172]], 8); p.limb(36, 164, 39.4, 164, 0.8, 0.8, 5, { soft: true, t: 4 });
    for (let i = 0; i < 6; i++) p.limb(-52 + i * 6, 196 - Math.sin(i * 0.6) * 2, -56 + i * 6.6, 216, 2, 1.2, 3, { d: -1 }); p.limb(-58, 195, -16, 197, 3.4, 2.6, 3, { d: -1 }); p.ell(-10, 199, 6.6, 5, 3, { d: -1 }); p.ell(-8, 198, 1.4, 1.4, 2, { t: 0, soft: true });
    for (const [x, d, q] of [[30, 236, 9], [37, 240, 7], [25, 241, 6], [-44, 262, 8], [-37, 266, 6], [60, 270, 8], [10, 256, 5]] as const) p.poly([[x - 2.4, d + 4], [x - 2, d - q], [x + 0.4, d - q - 3], [x + 2.4, d - q + 1], [x + 2.8, d + 4]], 6);
    g.drawImage(p.bake([20, 8, 30]), 0, 0);
    // The ways up, hardly to be seen as long as nothing goes along them.
    g.globalAlpha = 0.34; g.fillStyle = '#e0a04a';
    for (const v of VEINS) for (let i = 1; i < v.length; i++) { const [x0, y0] = v[i - 1], [x1, y1] = v[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * k); for (let j = 0; j < n; j++) g.fillRect(Math.round(w / 2 + lerp(x0, x1, j / n) * k), Math.round(-lerp(y0, y1, j / n) * k), 1, 1); }
    g.globalAlpha = 1;
    for (let x = 0; x < w; x += 1) { const q = a(x / 3 + 70, 3) * 4 * k; g.fillStyle = x % 3 ? '#557f3e' : '#86ad4e'; g.fillRect(x, 0, 1, Math.round(q)); }
  });
}
/** A place on a way up, from 0 at the heart to 1 in the grass. */
const along = (v: readonly Pt2[], q: number): Pt2 => { const a = clamp(q) * (v.length - 1), i = Math.min(v.length - 2, Math.floor(a)); return [lerp(v[i][0], v[i + 1][0], a - i), lerp(v[i][1], v[i + 1][1], a - i)]; };
/** The heart itself. It is not a bell, and it is not a stone either. */
function heart(s: Stage, bt: number): void {
  const p = thud(bt), y = -DEEP;
  s.shine(0, y, 78 + p * 20, 0.5 + p * 0.3, [150, 58, 40]); s.shine(0, y, 40 + p * 12, 0.75 + p * 0.25, [240, 132, 44]); s.shine(0, y, 21 + p * 9, 1, [255, 214, 112]); s.shine(0, y, 10 + p * 6, 1, [255, 250, 224]);
  s.art('heart', 40, 38, ['#e88a2c', '#ffd77a', '#fff6d8'], (q) => { q.ell(0, -13, 11, 10.6, 0); q.ell(-5.6, -19, 7.4, 7, 0, { soft: true }); q.ell(6, -18.6, 6.8, 6.6, 0, { soft: true, d: 1 }); q.ell(1, -14, 6.6, 6.4, 1, { soft: true, t: 4 }); q.ell(1.6, -14.6, 3.4, 3.4, 2, { soft: true, t: 4 }); for (const [x, Y, X, Z] of [[-9, -10, -3, -13], [8, -8, 4, -12], [-6, -23, -1, -18], [9, -22, 4, -17]]) q.limb(x, Y, X, Z, 1.3, 1, 1, { soft: true, t: 4 }); }, 0, y - 14, { z: 1 + Math.round(p * 2) * 0.08, line: [90, 26, 20] });
  // Every beat goes out as a ring.
  for (let n = 0; n < 3; n++) { const a = (bt % 1) + n; if (bt >= n) s.ring(0, y, 16 + a * 62, clamp(a / 2.6), n ? '#c9702c' : '#ffe99c', n ? 1 : 2); }
}
const below: Shot = {
  len: 6.1, song: '', still: 2.5,
  beat: (a, n, w) => a.heart(n % 4 === 0 ? 1 : 0.8, w),
  draw: (s) => {
    s.lens(1);
    const bt = s.t / BEAT, focus = s.tall ? s.h * 0.3 : s.h * 0.44, from = -DEEP - (s.base - focus) / s.k, q = ease(s.t, 1.7, 5.5);
    s.camy = lerp(from, 0, q);
    const g = s.g; g.fillStyle = '#0b0618'; g.fillRect(0, 0, s.w, s.h);
    if (s.Y(0) > -20) {
      s.set('home2', { road: 0 });
      const l = village(s, 0b111, 0.5 + thud(bt) * 0.5); s.dark(0.34, l); s.glow(l, 0.5);
    }
    const top = s.Y(-3); g.drawImage(soil(s), 0, top);
    for (const [x, d, who] of HOLES) { const Y = s.Y(-d); if (Y < -40 || Y > s.h + 40) continue; const p = thud(bt - 0.4 - (DEEP - d) / 150); s.shine(x, -d, 19, 0.24 + p * 0.3, who === 'sporeling' ? [150, 190, 110] : [255, 150, 60]); s.beast(who, x, { y: -d - 7.4 + p * 0.8, z: 0.8, bare: true, pace: 1.6, flip: x > 0 }); if ((bt * 0.5 + x) % 2 < 1.5) s.mark('zzz', x + 13 + ((bt * 0.5 + x) % 2) * 2, -d + 3 + ((bt * 0.5 + x) % 2) * 3); }
    if (s.Y(-DEEP) < s.h + 90) heart(s, bt);
    // What goes along the ways up.
    for (let n = Math.max(0, Math.floor(bt) - 4); n <= bt; n++) VEINS.forEach((v, i) => { const a = (bt - n) / (3.1 * [1, 0.84, 1.12, 0.92, 1.06, 0.8][i]); if (a <= 0.02 || a > 1.04) return; const list: Pt2[] = []; for (let j = 0; j < 5; j++) list.push(along(v, a - j * 0.014)); s.rod(list, '#ffe99c', 1, ''); const [x, y] = along(v, a); s.shine(x, y, 6, 0.8); });
    // It takes a moment before you see anything.
    if (s.t < 1.5) { g.fillStyle = '#05030c'; g.globalAlpha = clamp(1 - ease(s.t, 0.2, 1.5) - thud(bt) * 0.5 * ease(s.t, 0, 0.3)); g.fillRect(0, 0, s.w, s.h); g.globalAlpha = 1; }
    s.frame(0.55);
  },
};

// ---------------------------------------------------------------- the street
/** Where everything stands in the only street of the village. */
const BAKER = -74, ROPE = 0, LAMP = 34, GARDEN = 62;
/** The houses, and the lamps behind their windows. */
function village(s: Stage, lit: number, glow = 1, open = false): Pt3[] {
  const out: Pt3[] = [];
  for (const [v, x] of [[3, -212], [0, -146], [1, -9], [2, GARDEN - 2], [3, 126], [0, 194]] as const) out.push(...house(s, v, x, { lit: lit & (v === 1 ? 7 : v === 3 ? 3 : 1), open: open && v === 1 }));
  put(s, 'bakery', BAKER, 5, { shade: 40 }); if (lit) out.push([BAKER, 26, 26]);
  return out.map(([x, y, r]) => [x, y, r * (0.8 + glow * 0.3)]);
}
/** The rope goes round once in every beat, and touches the ground on it. */
function skipping(s: Stage, bt: number, o: { up?: boolean } = {}): void {
  const n = Math.floor(((bt % 1) + 1.125) * 4) % 4, a = bt * Math.PI * 2, hop = Math.max(0, Math.cos(a)), mood = o.up ? ({ eyes: 'up', mouth: undefined } as const) : undefined;
  const h0: Pt2 = [ROPE - 13, 10 + Math.cos(a + Math.PI) * 2.6], h1: Pt2 = [ROPE + 13, 10 + Math.cos(a + Math.PI) * 2.6], mid = 13 - Math.cos(a) * 15, front = Math.sin(a) < 0;
  const rope = (): void => { const list: Pt2[] = []; for (let i = 0; i <= 14; i++) { const q = i / 14; list.push([lerp(h0[0], h1[0], q), lerp(h0[1], h1[1], q) + (mid - 10) * Math.pow(Math.sin(q * Math.PI), 0.8)]); } s.rod(list, '#e8c86a', 1); };
  if (!front) rope();
  s.who('girl', ROPE - 19, 'spin', { n, mood }); s.who('tot', ROPE, hop > 0.2 ? 'jump' : 'stand', { y: hop * 5, mood, n: 0 }); s.who('boy', ROPE + 19, 'spin', { n, flip: true, mood });
  if (front) rope();
}
const kneading = (s: Stage, bt: number, up = false): void => { s.who('baker', BAKER, 'knead', { n: bt % 1 < 0.45 ? 1 : 0, y: 4, item: 'dough', bare: true, mood: up ? { eyes: 'up' } : undefined }); put(s, 'counter', BAKER, 2.4); };
/** A stick through the air: where it is, and how far it has turned. */
const twig = (s: Stage, x: number, y: number, a: number): void => s.rod([[x - Math.cos(a) * 3.8, y - Math.sin(a) * 3.8], [x + Math.cos(a) * 3.8, y + Math.sin(a) * 3.8]], '#a56a3c', Math.max(1, Math.round(s.k * 0.9)));
const DOG = 'turnipup';
/** He throws, it runs. Once in every four beats, and neither of them has ever had enough of it. */
function fetching(s: Stage, bt: number, up = false): void {
  const q = ((bt % 4) + 4) % 4, man = GARDEN + 13, fly = clamp((q - 1) / 1.5), away = man - 12 - fly * 44, dog = q < 1.2 ? man - 15 : q < 2.6 ? lerp(man - 15, man - 54, ease(q, 1.2, 2.6)) : lerp(man - 54, man - 15, ease(q, 2.7, 3.9)), runs = q > 1.2 && q < 3.9, back = q > 2.65;
  s.who('old', man, q < 1 ? 'wind' : q < 1.9 ? 'toss' : 'stand', { flip: true, n: Math.floor(bt * 2), item: q < 1 ? 'twig' : '', mood: up ? { eyes: 'up' } : undefined });
  s.beast(DOG, dog, { flip: !back, y: runs ? Math.abs(Math.sin(bt * Math.PI * 3)) * 3.4 : q < 1 ? Math.max(0, Math.cos(bt * Math.PI * 2)) * 2.4 : 0, tilt: runs ? Math.sin(bt * Math.PI * 3) * 0.09 : 0, z: 0.78, pace: 8 });
  if (q >= 1 && q < 2.65) twig(s, away, 19 + Math.sin(fly * Math.PI) * 17 - fly * 19, bt * 9); else if (back) twig(s, dog + 8, 8, 0.1);
}
const street: Shot = {
  len: 6.3, song: 'story', still: 2.3,
  cues: [[0.15, (a) => a.birds()], [3.1, (a) => a.birds()]],
  beat: (a, n, w) => { a.rope(w); a.dough(w); if (n % 4 === 1) a.whoosh(0.5, w); },
  draw: (s) => {
    s.lens(1.5);
    s.camx = s.t < 3 ? lerp(BAKER + 4, ROPE, ease(s.t, 0.9, 2.5)) : lerp(ROPE, GARDEN - 12, ease(s.t, 3.35, 5.5));
    s.set('home', { road: 6 }); village(s, 0); smoke(s, BAKER + 18, 84, s.bt); smoke(s, -129, 68, s.bt + 2);
    kneading(s, s.bt); put(s, 'lampout', LAMP, 5, { shade: 5 }); put(s, 'fence', GARDEN + 46, 8); put(s, 'turnips', GARDEN + 42, 2);
    fetching(s, s.bt); skipping(s, s.bt);
    // The beat itself: a line of light along the ground that nobody looks at.
    const q = s.bt % 1; if (s.bt > 0) for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s.camx + m * (8 + q * 60) - m * i * 1.6; s.g.fillStyle = i ? '#ffd77a' : '#fff6d8'; s.g.globalAlpha = (1 - q) * (1 - i / 7) * 0.8; s.g.fillRect(s.X(x), s.Y(-4), 2, 1); } s.g.globalAlpha = 1;
    s.tint('#ffcf8a', 0.06); s.frame(0.4);
  },
};
/** Evening. One, two, three, exactly when they are said, and then nothing. */
const ONE = 1.29, GAP = ONE + BEAT * 3;
const waits: Shot = {
  len: 6.2, on: ONE, still: 5.2,
  cues: [[ONE, (a) => a.heart(1)], [ONE + BEAT, (a) => a.heart(1)], [ONE + BEAT * 2, (a) => a.heart(1)], [GAP - 0.1, (a) => a.gust(2.4)], [GAP + 0.55, (a) => a.puff()], [GAP + BEAT * 1.0 + 1.1, (a) => a.heart(0.45)]],
  draw: (s) => {
    s.lens(1.22); s.camx = LAMP + 1;
    // Everything stops just before the beat that does not come, and starts again with the next one.
    const b = (s.t - ONE) / BEAT, still = b > 2.86 && b < 5.02, bt = still ? 2.86 : b >= 5.02 ? b - 2.16 : b, cold = ease(s.t, GAP - 0.1, GAP + 0.7) * (1 - ease(s.t, ONE + BEAT * 5, ONE + BEAT * 5.4)), lamp = s.t < GAP + 0.55;
    s.set('home', { road: 6 }); const l = village(s, 7);
    kneading(s, bt, still); put(s, lamp ? 'lamp' : 'lampout', LAMP, 5, { shade: 5 }); if (lamp) l.push([LAMP, 50, 34]); put(s, 'fence', GARDEN + 46, 8); put(s, 'turnips', GARDEN + 42, 2);
    fetching(s, bt + 0.2 + (b >= 5.02 ? 0.1 : 0), still); skipping(s, bt, { up: still });
    s.dark(0.5 + cold * 0.14, [...l, [ROPE, 10, 34 - cold * 8], [GARDEN + 4, 12, 30 - cold * 8]], '#1a1040'); s.glow(l, 0.5); s.tint('#5f78b8', cold * 0.26);
    // One, two, three: it goes through the ground under everybody's feet.
    for (let n = 0; n < 3; n++) { const a = b - n; if (a >= 0 && a < 1.25) { s.ring(LAMP + 1, -5, 10 + a * 84, clamp(a / 1.25), '#ffe99c', 2, 0.24); s.ring(LAMP + 1, -5, 4 + a * 74, clamp(a / 1.05), '#ffb03f', 1, 0.24); } }
    if (still && s.t > GAP + 0.25) for (const [x, y] of [[ROPE - 19, 25], [ROPE + 19, 25], [GARDEN + 13, 30]] as const) s.mark('?', x, y);
    s.frame(0.55);
  },
};

// ---------------------------------------------------------------- 4. whose was it
const lost: Shot = {
  len: 9.5, still: 6.1,
  cues: [[2.45, (a) => a.clack(0.7)], [4.5, (a) => a.fading(1.9)], [7.0, (a) => a.gust(2.2)], [7.75, (a) => a.scamper()]],
  draw: (s) => {
    const man = GARDEN + 12, t = s.t, gone = ease(t, 4.5, 6.35), off = ease(t, 7.75, 9), at = t < 1.4 ? lerp(man - 58, man - 23, line(t, 0, 1.4)) : t < 7 ? man - 23 : lerp(man - 23, man - 31, ease(t, 6.95, 7.4)) - off * 60, runs = t < 1.4 || t > 7.75, know = t > 6.9;
    s.lens(2); s.camx = man - 14;
    s.set('home', { road: 6 }); const l = village(s, 7); put(s, 'fence', GARDEN + 46, 8); put(s, 'turnips', GARDEN + 42, 2);
    s.who('old', man, t < 1.5 ? 'stand' : t < 3 ? 'reach' : t < 5.3 ? 'stand' : t < 8.3 ? 'reach' : 'sad', { flip: true, item: '', n: Math.floor(t * 1.4), mood: t > 5 && t < 8.3 ? { eyes: 'wide', mouth: t > 7 ? 'open' : undefined } : t < 3 ? { mouth: 'smile' } : undefined });
    s.beast(DOG, at, { flip: t > 7.35, drained: gone, z: 0.9, pace: gone > 0.9 ? 3 : 7, y: runs ? Math.abs(Math.sin(t * 11)) * 3.6 : t < 2.4 ? Math.max(0, Math.sin(t * 13)) * 1.6 : 0, tilt: runs ? Math.sin(t * 11) * 0.1 : know && t < 7.4 ? -0.07 : 0 });
    // The stick: carried, dropped, and left where it fell.
    if (t < 2.25) twig(s, at + 9, 9 + (runs ? Math.abs(Math.sin(t * 11)) * 3.6 : 0), 0.1); else { const q = clamp((t - 2.25) / 0.2); twig(s, man - 13, lerp(9, 0.6, q * q), 0.1 + q * 0.4); }
    // Its colour does not fall off. It goes up, like something that has been let go of.
    if (t > 4.5 && t < 7) for (let i = 0; i < 22; i++) { const q = (t - 4.5 - i * 0.07) / 1.1; if (q < 0 || q > 1) continue; s.g.fillStyle = ['#e88ac0', '#9ad05a', '#ffd6ea', '#c86a9a'][i % 4]; const c = Math.max(1, Math.round(s.k * 0.7)); s.g.globalAlpha = 1 - q * 0.8; s.g.fillRect(s.X(man - 23 + ((i * 7) % 15) - 7 + Math.sin(q * 5 + i) * 2), s.Y(4 + ((i * 5) % 11) + q * 30), c, c); } s.g.globalAlpha = 1;
    s.dark(0.42 + gone * 0.16, [...l, [man - 12, 12, 34 - gone * 8]], '#1a1040'); s.glow(l, 0.4); s.tint('#5f78b8', gone * 0.16);
    if (t > 0.9 && t < 2.2) s.mark('note', at + 2, 21); if (know && t < 7.75) s.mark('?', at, 21);
    s.frame(0.6);
  },
};

// ---------------------------------------------------------------- 5. out there
/** Everybody locks up. One window stays light. */
function locked(s: Stage, t: number): void {
  s.lens(1.22); s.camx = lerp(16, 26, ease(t, 0, 4));
  const shut = t > 2.12, l: Pt3[] = [], from = GARDEN - 84, dog = t < 2.9 ? lerp(from, GARDEN - 24, line(t, 0.7, 2.9)) : t < 3.75 ? GARDEN - 24 : lerp(GARDEN - 24, GARDEN + 40, line(t, 3.75, 5));
  s.set('home2', { road: 6 });
  l.push(...house(s, 3, -78, { lit: t < 2.55 ? 3 : 0 }), ...house(s, 1, -9, { lit: t < 2.4 ? 7 : t < 2.75 ? 5 : 0, open: !shut }), ...house(s, 2, GARDEN - 2, { lit: 1 }), ...house(s, 3, 126, { lit: t < 2.95 ? 3 : 0 }));
  put(s, 'lampout', LAMP, 5, { shade: 5 });
  // He has left the lamp on, and he is standing next to it.
  put(s, 'watcher', GARDEN - 14.6, 9 + 11.8);
  if (!shut) s.who('mother', t < 1.3 ? 9 : 1, t < 1.5 ? 'point' : 'back', { y: 7, z: 0.94, bare: true, flip: t < 1.5, mood: { eyes: 'wide' } });
  s.beast(DOG, dog, { drained: 1, z: 0.84, flip: false, pace: 5, y: t < 2.9 || t > 3.75 ? Math.abs(Math.sin(t * 8)) * 2.2 : 0 });
  if (!shut) l.push([0, 14, 30]);
  s.dark(0.62, [...l, [dog, 7, 13]], '#0c0828'); s.glow(l, 0.5);
  s.eyes([[-46, 14, '#ff8fb4'], [-34, 19, '#ffd77a'], [94, 15, '#8fdcff'], [101, 21, '#ff8fb4']]);
  if (t > 3 && t < 3.75) s.mark('...', dog, 21, '#cdd6f4');
}
/** The ring they learn to see: when it closes, it is time. */
const HIT = 7.5;
function meets(s: Stage, t: number): void {
  const walk = t < 6.35, me = walk ? lerp(-46, -12, line(t, 4.15, 6.35)) : -12, q = t - HIT, back = ease(q, 0, 0.55);
  s.lens(1.75); s.camx = walk ? me + 13 : lerp(1, 5, ease(t, 6.35, 7));
  const leap = clamp((t - 6.95) / (HIT - 6.95)), far = lerp(40, 13, Math.pow(leap, 1.4)), high = Math.sin(clamp(leap) * Math.PI * 0.62) * 17, land = ease(q, 0.12, 0.42), dog = q < 0 ? far : 13, y = q < 0 ? high : lerp(high, 0, land * land), down = t > 8.75;
  s.set('rot2', { road: 6 });
  const l: Pt3[] = [[walk ? me + 9 : me - 9, walk ? 11 : 4, 38 + s.flicker() * 2]];
  if (walk) s.who('wren', me, 'light', { item: 'lantern' }); else { put(s, 'ground', me - 9); s.who('wren', me, down ? 'kneel' : t < HIT - 0.06 ? 'raise' : 'hold', { item: down ? '' : 'stick', n: 1, mood: q < 0 ? undefined : { mouth: 'smile', eyes: q < 1.1 ? 'down' : undefined } }); }
  if (!walk) { s.beast(DOG, dog, { flip: true, drained: 1 - back, z: 0.9, y: y + (q > 1.1 ? Math.max(0, Math.sin(t * 14)) * 1.8 : 0), tilt: q < 0 && leap > 0 ? 0.24 * (1 - leap) : 0, pace: q > 1 ? 9 : 5 }); }
  if (q > 0) l.push([dog, 8, 24 + back * 16]); else if (leap > 0) l.push([dog, 9 + y, 13 + leap * 8]);
  s.dark(0.7, l, '#0a0622'); s.glow(l, 0.5);
  if (walk) s.eyes([[me + 38, 17, '#cdd6f4'], [me + 48, 12, '#ff8fb4'], [me - 30, 20, '#ffd77a']]);
  // The ring closes on him, on the word.
  if (t > 6.5 && q < 0) { const r = lerp(46, 13, line(t, 6.5, HIT)); s.ring(me + 6, 11, 13, 0.35, '#fff1d2', 1); s.ring(me + 6, 11, r, 0, '#ffd34f', 2); }
  if (q >= 0 && q < 0.9) { s.ring(me + 6, 11, 13 + q * 90, q / 0.9, '#fff6d8', 2); s.ring(me + 6, 11, 8 + q * 70, q / 0.7, '#ffb03f', 2); if (!s.calm && q < 0.09) s.tint('#fff6d8', 0.5 - q * 5); s.sparks(dog, 10, 18, 14, 26, ['#ffe9a0', '#e88ac0', '#9ad05a']); }
  if (q > 1.25) s.mark('!', dog, 21, '#ffe99c');
}
const wraiths: Shot = {
  len: 10.7, song: '', still: 8.1, air: 'wind',
  cues: [[2.12, (a) => a.slam()], [2.42, (a) => a.slam(0.7)], [2.8, (a) => a.slam(0.5)], [4.3, (a) => a.steps(5)], [6.55, (a) => a.lap(1, HIT - 6.55)], [6.95, (a) => a.whoosh(1)], [HIT, (a) => { a.heart(1.2); a.perfect(12); }], [HIT + 0.12, (a) => a.bloom()]],
  draw: (s) => { if (s.t < 4.15) locked(s, s.t); else meets(s, s.t); s.frame(0.6); if (Math.abs(s.t - 4.15) < 0.14) s.fade(1 - Math.abs(s.t - 4.15) / 0.14); },
};

// ---------------------------------------------------------------- 6. only Wren
const alone: Shot = {
  len: 5.8, song: 'story', still: 1.2, air: 'wind',
  cues: [[1.25, (a) => a.puff()], [1.8, (a) => a.puff()], [2.3, (a) => a.puff()], [2.72, (a) => a.puff()], [3.1, (a) => a.puff()]],
  draw: (s) => {
    s.lens(0.8); const me = lerp(-30, 2, line(s.t, 0, 5.8)); s.camx = lerp(-10, 2, ease(s.t, 0, 5.8));
    s.set('home2', { road: 3, open: true, deep: s.tall ? 20 : 14 });
    // Every light is somebody on a road of their own, all the way up to the pass.
    const up = Math.min(1, s.room / 118), far = ([[-46, 34, 1.25], [36, 41, 1.8], [-16, 52, 2.3], [58, 58, 2.72], [12, 70, 3.1]] as const).map(([x, y, off], i) => [x + s.t * 1.9 * (1 - i * 0.12), 8 + y * up, off, i] as const), h: Pt3 = [me + 7, 12, 28 + s.flicker()];
    const l: Pt3[] = far.map(([x, y, off, i]) => [x, y, (s.t < off ? 8.4 + s.flicker(i * 3) * 1.4 : Math.max(0, 8.4 - (s.t - off) * 40)) * (1 - i * 0.09)]);
    s.who('wren', me, 'tired', { item: 'lantern' });
    s.dark(0.84, [...l, h], '#06041a'); s.glow([h], 0.5);
    far.forEach(([x, y, off, i]) => {
      const r = l[i][2], bob = Math.floor(s.t * 3 + i) % 2;
      if (r > 0) { s.shine(x, y, r * 0.5, 1, [255, 206, 110]); s.g.fillStyle = '#1a1030'; s.g.fillRect(s.X(x) - 3, s.Y(y) - 2 + bob, 2, 4); s.g.fillStyle = '#fffbe0'; s.g.fillRect(s.X(x), s.Y(y) + bob, 2, 2); }
      const q = (s.t - off) / 1.3; if (q > 0 && q < 1) for (let j = 0; j < 5; j++) { s.g.globalAlpha = 0.6 * (1 - q); s.g.fillStyle = '#cdd6f4'; s.g.fillRect(s.X(x + Math.sin(q * 6 + j) * 1.8), s.Y(y + 2 + q * 13 + j * 2), 1, 1); }
      s.g.globalAlpha = 1;
    });
    s.stars(60); s.frame(0.6);
  },
};

// ---------------------------------------------------------------- 7. the oak
const OAK = 24;
/** The same road, the same oak, and the rain. */
function wet(s: Stage, dry = 0): void { s.set('rot', { road: 6 }); s.tint('#4a5f8a', 0.32 * (1 - dry)); }
const lostMe: Shot = {
  len: 6.9, air: 'rain', still: 5.4,
  cues: [[2.7, (a) => a.steps(4)]],
  draw: (s) => {
    const t = s.t, wren = lerp(-74, -36, line(t, 2.1, 4.4)); s.lens(1.36); s.camx = lerp(OAK - 14, -4, ease(t, 1.9, 4)); s.camy = lerp(24, 0, ease(t, 0.2, 2)) * (s.tall ? 0.6 : 1);
    wet(s); put(s, 'oak', OAK, 1, { shade: 24 });
    s.who('you', OAK - 26, t % 3.4 < 2.5 || t < 2.8 ? 'ask' : 'bow', { n: Math.floor(t * 1.6), mood: t > 2.8 && t < 5.7 ? { mouth: Math.floor(t * 7) % 2 ? 'open' : undefined } : undefined });
    if (t > 2) s.who('wren', wren, t < 4.4 ? 'walk' : 'munch', { item: 'bread', n: t < 4.4 ? undefined : 0, mood: t > 4.6 ? { eyes: 'wide' } : undefined });
    if (t > 3.2 && t < 6) s.mark('?', OAK - 24, 30 + (Math.floor(t * 3) % 2)); if (t > 5.1) s.mark('...', wren + 1, 31);
    // It thinks about it. One leaf comes down.
    { const q = clamp((t - 4.6) / 2.2); if (q > 0) { s.g.fillStyle = '#c98a4a'; s.g.fillRect(s.X(OAK - 16 + Math.sin(q * 9) * 5), s.Y(66 - q * 64), 2, Math.floor(t * 6) % 2 ? 1 : 2); } }
    s.rain(s.tall ? 130 : 170, 0.55); s.frame(0.5);
  },
};
// ---------------------------------------------------------------- 8. the ditch
/** The near edge of the ditch, from one side of the picture to the other. */
function bank(s: Stage, y: number): void { const n = Math.ceil((s.half + 44) / 88); for (let i = -n; i <= n; i++) put(s, 'ditch', i * 84, y, { flip: !!(i & 1) }); }
const laughs: Shot = {
  len: 6.8, air: 'rain', still: 2,
  cues: [[0.95, (a) => a.thud()], [1.5, (a) => a.puff()]],
  draw: (s) => {
    const t = s.t, sits = t > 0.75, roar = t > 1.45 && t < 2.95, soft = t >= 2.95 && t < 4.4, dry = ease(t, 2.4, 5), me = 9; s.lens(2.05); s.camx = -5;
    wet(s, dry); if (!s.tall) put(s, 'oak', 66, 3, { shade: 24, flip: true });
    s.who('you', -27, t < 1.4 ? 'stand' : 'ask', { n: Math.floor(t * 1.4), mood: t > 1.4 && t < 2.9 ? { eyes: 'wide' } : t > 4.5 ? { mouth: 'smile' } : undefined });
    // The bread goes first.
    const crumb = clamp((t - 0.5) / 0.42); put(s, 'loaf', lerp(me - 7, me - 19, crumb), 1 + 11 * (1 - crumb * crumb) + Math.sin(crumb * Math.PI) * 5 - 1);
    s.who('wren', me, !sits ? 'stand' : roar ? 'roar' : soft ? 'wipe' : t < 1.45 ? 'down' : 'down', { flip: true, y: sits ? -4 : lerp(0, -4, line(t, 0.4, 0.75)), n: Math.floor(t * (roar ? 8 : 2)), mood: !sits ? { eyes: 'wide' } : t >= 4.4 ? { mouth: 'smile', eyes: t > 5.6 ? 'down' : 'open' } : undefined, bare: true, item: '' });
    bank(s, -7);
    // You could hear it as far as the next village.
    if (roar) for (let i = 0; i < 4; i++) { const q = (t * 2.2 + i / 2) % 1, a = 1.5 + i * 0.42, d = 7 + q * 8, x = me + 3, y = 9; s.g.globalAlpha = 1 - q; s.rod([[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * (d + 3.4), y + Math.sin(a) * (d + 3.4)]], '#fff1d2', Math.max(1, Math.round(s.k * 0.6))); } s.g.globalAlpha = 1;
    if (soft) for (let i = 0; i < 2; i++) { const q = (t * 1.1 + i / 2) % 1; s.g.fillStyle = '#bfe8ff'; s.g.fillRect(s.X(me - 4 - i * 2), s.Y(13 - q * 9), Math.max(1, Math.round(s.k * 0.6)), Math.max(1, Math.round(s.k * 0.9))); }
    s.tint('#ffcf7a', dry * 0.14); s.rain(Math.round((s.tall ? 80 : 110) * (1 - dry)), 0.5 * (1 - dry)); s.frame(0.5);
  },
};
// ---------------------------------------------------------------- 9. in that order
/** Somebody from close by, against whatever is behind them. */
export function close(s: Stage, who: Parameters<typeof face>[0], l: Look, o: { x?: number; y?: number; z?: number; flip?: boolean } = {}): number {
  const k = Math.round((s.tall ? s.w / 62 : s.h / (s.flat ? 66 : 64)) * (o.z ?? 1) * 4) / 4, c = face(who, k, l), Y = (s.tall ? s.low + 26 : s.h + 4) + Math.round((o.y ?? 0) * k);
  s.img(c, s.cx + (o.x ?? 0) * k, Y, !!o.flip);
  return k;
}
/** Planks, a floor, and the light of one lamp. */
function room(s: Stage): void {
  const c = s.keep('room', s.w, s.h, (g, w, h) => {
    const k = s.k, y = s.base - Math.round(7 * k); g.fillStyle = '#6d4632'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += Math.round(9 * k)) { g.fillStyle = (x / Math.round(9 * k)) % 2 ? '#75503a' : '#65402e'; g.fillRect(x, 0, Math.round(9 * k), y); g.fillStyle = '#4a2c24'; g.fillRect(x, 0, 1, y); for (let i = 0; i < 4; i++) g.fillRect(x + 2 + ((i * 7) % Math.max(2, Math.round(7 * k))), ((i * 61 + x * 3) % Math.max(1, y)), 1, 5); }
    g.fillStyle = '#4a2c24'; g.fillRect(0, y - 3, w, 3); g.fillStyle = '#8a5a3a'; g.fillRect(0, y, w, h - y); for (let i = 0; i < 12; i++) { g.fillStyle = '#6d4632'; g.fillRect(0, y + Math.round((i * i + i * 3) * 0.9 * k), w, 1); }
  });
  s.g.drawImage(c, 0, 0);
}
const order: Shot = {
  len: 6.4, air: 'fire', still: 3.4,
  cues: [[1.42, (a) => a.puff()], [3.1, (a) => a.thud()], [4.95, (a) => a.clack(1)], [5.2, (a) => a.clack(0.6)], [5.42, (a) => a.clack(0.35)]],
  draw: (s) => {
    const t = s.t, g = s.g;
    if (t < 1.36) {
      // That was you.
      s.lens(2.05); wet(s, 0.6); s.tint('#1b1030', 0.18); close(s, 'you', { eyes: t < 0.4 ? 'up' : t > 0.92 && t < 1.04 ? 'shut' : 'open', mouth: t > 0.6 ? 'smile' : 'shut' }, { y: 1 - ease(t, 0, 1.3) }); s.rain(40, 0.4);
    } else if (t < 3.06) {
      s.lens(2.3); s.camx = 0; const q = ease(t, 1.5, 2.2); wet(s, 1); s.tint('#ffcf7a', 0.14);
      s.who('wren', -12, 'reach', { item: t < 2.25 ? 'half' : '', y: -3, bare: true, mood: { mouth: 'smile' } }); s.who('you', 13 - q, t < 2.25 ? 'reach' : 'eat', { flip: true, item: t < 2.25 ? '' : 'half', y: -3, bare: true, n: Math.floor(t * 5) }); bank(s, -8);
    } else if (t < 3.78) {
      s.lens(2); s.camx = 0; room(s); put(s, 'bed', 0, 0, { shade: 30 }); s.who('you', -14, 'bed', { y: 12.4, bare: true, mood: { eyes: t > 3.5 ? 'shut' : 'open' } }); put(s, 'blanket', 9, 1);
      s.beast('ashling', 14, { y: 17, z: 0.72, bare: true, pace: 3, flip: true }); s.beast('drippet', 27, { y: 16, z: 0.66, bare: true, pace: 3, flip: true });
      const l: Pt3[] = [[-30, 40, 46]]; s.dark(0.42, l); s.glow([[-30, 40, 60]], 0.5);
    } else {
      s.lens(1.86); s.camx = 0; room(s); put(s, 'hooks', -13, 9); put(s, 'door', 32, 5); const n = t < 4.6 ? 0 : 1;
      put(s, 'bucket', 23, 0, { shade: 6 });
      s.who('wren', -20, t < 5.05 ? 'stand' : 'palm', { n: Math.floor(t * 2), y: 0, mood: t < 4.95 ? { mouth: 'smile' } : undefined, item: '' });
      s.who('you', 3, t < 4.55 ? 'hold' : t < 4.76 ? 'wind' : 'swing', { item: 'stick', n, mood: t > 4.95 ? { eyes: 'wide' } : { mouth: 'smile' } });
      if (t > 4.95) { const a = t - 4.95; for (let i = 0; i < 5; i++) { const b = clamp(a * 2.4 - i * 0.06); if (b <= 0 || b >= 1) continue; g.fillStyle = i % 2 ? '#8fdcff' : '#e8f6ff'; g.fillRect(s.X(22 + (i - 2) * b * 8), s.Y(11 + Math.sin(b * Math.PI) * 14 - b * 8), 2, 2); } s.mark('!', 3, 31); }
      const l: Pt3[] = [[-2, 46, 70]]; s.dark(0.34, l); s.glow(l, 0.5);
    }
    s.frame(0.55);
  },
};

// ---------------------------------------------------------------- 10. your turn
/** The fire knows the beat. It leaps three times, and once it waits. */
const FIRST = 0.62;
const beats = (t: number): number => (t - FIRST) / BEAT;
const count = (bt: number): number => ((bt % 4) + 4) % 4;
function camp(s: Stage, big: number, o: { hum: number; chew: boolean; look: boolean }): void {
  s.set('home2', { road: 0 });
  put(s, 'tent', -62, 9, { shade: 30 }); put(s, 'log', -27, -1, { shade: 11, z: 0.8 }); put(s, 'log', 28, -1, { shade: 11, z: 0.8, flip: true });
  s.beast('drippet', 47, { flip: true, z: 0.8, pace: 2, y: o.look ? 1.6 : 0 }); s.beast('ashling', -45, { z: 0.84, pace: 2, y: o.look ? 1.6 : 0 });
  s.who('wren', -25, 'eat', { y: 1.4, item: 'half', bare: true, n: o.chew ? Math.floor(s.t * 5) : 0, mood: o.look ? { eyes: 'wide' } : undefined });
  s.who('you', 26, 'sit', { y: 1.4, flip: true, bare: true, item: 'cup', mood: o.hum > 0 ? { eyes: 'shut', mouth: 'smile' } : undefined });
  put(s, 'pit', 0, -2, { shade: 15 }); s.fire(0, 1.5, big);
  const l: Pt3[] = [[0, 8, 40 + big * 12 + s.flicker() * 2]]; s.dark(0.66, l, '#0a0622'); s.glow(l, 0.5); s.fire(0, 1.5, big); s.sparks(0, 6, 10 + Math.round(big * 4), 7, 34 + big * 8);
}
const listen: Shot = {
  len: 60, song: '', air: 'fire', still: 2.4,
  asks: { hint: 'Tap when the ring closes', right: (s) => { const q = count(beats(s.t)); return s.t > 1.5 && q > 2.3 && q < 3.92; }, how: (s) => clamp(1 - Math.max(0, Math.abs(count(beats(s.t)) - 3) * BEAT - 0.06) / 0.4), till: FIRST + BEAT * 11.4, from: FIRST + BEAT * 4.2,
    sound: (a, well) => { a.heart(1.1); a.flare(); a.bloom(); if (well > 0.7) { a.perfect(20); a.surge(); } } },
  beat: (a, n, w) => { if (((n % 4) + 4) % 4 !== 3) { a.heart(1, w); a.flare(w); } },
  draw: (s) => {
    s.lens(1.62); s.camx = 0;
    const bt = beats(s.t), q = count(bt), n = Math.floor(q), p = bt < 0 ? 0 : thud(bt, 3), done = s.hit >= 0, a = s.t - s.hit, wait = q > 2.5 && q < 3.95;
    camp(s, done ? 1.5 + Math.exp(-a * 1.6) * 2.3 : n < 3 && bt >= 0 ? 1.25 + p * 1.15 : 0.95, { hum: done ? 1 : 0, chew: !done, look: done || (wait && s.t > 3) });
    // The ring closes on every beat. On three of them the fire answers.
    if (!done && bt > -0.7) { const f = ((bt % 1) + 1) % 1, last = Math.floor(count(bt + 1)) === 3 && f > 0; s.ring(0, 9, 15, 0.3, last ? '#cdf0ff' : '#fff1d2', 1); s.ring(0, 9, 15 + (1 - f) * 30, clamp(0.5 - f), last ? '#8fdcff' : '#ffd34f', 2); if (n < 3 && bt >= 0 && f < 0.5) s.ring(0, 9, 15 + f * 40, f * 2, '#ffb03f', 1); }
    if (done && a < 1.4) { s.ring(0, 9, 15 + a * 70, a / 1.4, '#fff6d8', 2); s.ring(0, 9, 10 + a * 54, a / 1.1, '#8fdcff', 2); }
    if (done) for (let i = 0; i < 3; i++) { const b = a * 0.8 - i * 0.28; if (b > 0 && b < 1.3) { s.g.globalAlpha = clamp(1.6 - b * 1.3); s.mark('note', 27 + i * 5 - 4 + Math.sin(b * 5) * 2, 31 + b * 18, ['#ffe99c', '#8fdcff', '#ffb0d0'][i]); } } s.g.globalAlpha = 1;
    s.frame(0.5);
  },
};
// ---------------------------------------------------------------- 11. he stopped chewing
const chews: Shot = {
  len: 5.4, song: '', air: 'fire', still: 3.9,
  cues: [[3.5, (a) => a.heart(0.5)]],
  draw: (s) => {
    const t = s.t, stop = 2.95; s.lens(2); s.g.fillStyle = '#120a1e'; s.g.fillRect(0, 0, s.w, s.h);
    s.stars(26); const f = s.flicker(), y = s.tall ? s.low : s.h; void y;
    s.shine(0, -16, 74 + f * 4, 0.55, [120, 50, 34]);
    close(s, 'wren', t < stop ? { eyes: 'down', mouth: Math.floor(t * 5.2) % 2 ? 'chew' : 'shut' } : t < 3.35 ? { eyes: 'half', mouth: 'chew' } : t < 3.75 ? { eyes: 'half', mouth: 'chew' } : { eyes: t > 4.35 && t < 4.47 ? 'shut' : 'wide', mouth: 'chew' }, { y: t < stop && Math.floor(t * 5.2) % 2 ? 0.6 : 0 });
    // Firelight, from below and from the right.
    s.g.save(); s.g.globalCompositeOperation = 'overlay'; s.g.globalAlpha = 0.5 + f * 0.1; const gr = s.g.createRadialGradient(s.w * 0.72, s.tall ? s.low : s.h, 4, s.w * 0.72, s.tall ? s.low : s.h, s.w * 0.8); gr.addColorStop(0, '#ffb050'); gr.addColorStop(1, 'rgba(60,20,60,.5)'); s.g.fillStyle = gr; s.g.fillRect(0, 0, s.w, s.h); s.g.restore();
    s.sparks(s.tall ? 26 : 50, s.tall ? -14 : -20, 12, 20, 60); s.frame(0.6); s.fade(ease(t, 4.75, 5.35));
  },
};

export const OPENING: readonly Shot[] = [below, street, waits, lost, wraiths, alone, lostMe, laughs, order, listen, chews];
