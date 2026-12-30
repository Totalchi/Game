import { bell, blob, brambles, bubble, chains, cutTo, gleam, leaf, memory, pane, pen, redsky, SEA, skyline, swing, water } from './places';
import { house, put } from './props';
import type { Shot } from './shots';
import { clamp, ease, lerp, line, scatter, type Pt3, type Stage } from './stage';

/** What the second night remembers. By now you know who was missing from the first one, so nobody here has been burned out of anything. */
const SMILE = { mouth: 'smile' } as const, GLAD = { eyes: 'shut', mouth: 'smile' } as const, WIDE = { eyes: 'wide' } as const;
const talk = (t: number, a: number, b: number, or: object | undefined = undefined): object | undefined => (t > a && t < b ? { mouth: Math.floor(t * 7) % 2 ? 'open' : undefined } : or);

// ---------------------------------------------------------------- v6. late for the rest of the day
const coward: Shot = {
  len: 6.7, still: 4.7, cues: [[1.95, (a) => a.cheers(2)], [2.5, (a) => a.clack(0.5)], [4.3, (a) => a.whoosh(0.7)], [5.05, (a) => a.whoosh(0.8)], [5.6, (a) => a.steps(4, 0.22, 1.2)]],
  draw: (s) => {
    const t = s.t, off = t > 5.55, near = ease(t, 3.4, 3.8), x = off ? -4 - (t - 5.55) * 40 : lerp(-11, -4, near); s.lens(2); s.camx = 2; s.set('cinder', { road: 6 });
    s.who('smith', -34, 'stand', { z: 0.94, y: 3 }); s.who('girl', 35, 'stand', { flip: true, y: 4, mood: t > 3.6 ? WIDE : undefined });
    const jeer = t > 1.85 && t < 3.6; s.who('rival', 13, jeer ? 'laugh' : off ? 'laugh' : t > 4.2 ? 'stand' : 'point', { flip: true, mood: t > 3.6 && !off ? { eyes: 'wide' } : undefined });
    s.who('you', x, off ? 'march' : t < 3.6 ? 'stand' : 'point', { flip: off || (t > 4.9 && t < 5.55), n: off ? undefined : t > 4.2 && t < 4.95 ? 1 : 0, tilt: near && !off && t < 4.2 ? 0.1 : 0, mood: { eyes: t > 4.2 && t < 5.5 ? 'open' : 'wide', mouth: t > 3.6 && t < 5.4 && Math.floor(t * 7) % 2 ? 'open' : undefined } });
    // It shows, when somebody is that young.
    if (t > 0.9 && !off) for (let i = 0; i < 4; i++) { const q = (t * 1.7 + i / 4) % 1; s.g.globalAlpha = 1 - q; s.g.fillStyle = '#fff1d2'; const c = Math.max(2, Math.round(s.k * (0.8 + q))); s.g.fillRect(s.X(x + (i % 2 ? 6 : -6) + (i % 2 ? 1 : -1) * q * 5), s.Y(27 + q * 9), c, c - 1); } s.g.globalAlpha = 1;
    if (jeer && t > 2.2) s.mark('!', 13, 33, '#ffb0a0'); if (t > 3.6 && t < 4.24) s.mark('!', x, 34, '#ffd34f');
    // A time, and a place.
    const up = s.tall ? 52 : 43; bubble(s, 1, up, (g, X, Y, z) => { if (t < 5.05) { blob(g, X, Y, 4 * z, 4 * z, '#f0a030'); g.fillStyle = '#f0a030'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = 6.2 * z, c = Math.max(2, Math.round(z)); g.fillRect(Math.round(X + Math.cos(a) * d - c / 2), Math.round(Y + Math.sin(a) * d - c / 2), c, c); } } else { g.fillStyle = '#6f9c46'; for (let r = Math.round(6 * z); r > 0; r--) { const w = Math.round(7 * z * Math.sqrt(Math.max(0, 1 - (r / (6 * z)) ** 2))); g.fillRect(Math.round(X) - w, Math.round(Y + 5.6 * z) - r, w * 2, 1); } g.fillStyle = '#4a2430'; g.fillRect(Math.round(X), Math.round(Y - 6 * z), Math.max(1, Math.round(z * 0.7)), Math.round(6.4 * z)); g.fillStyle = '#c9486a'; for (let i = 0; i < 4 * z; i++) g.fillRect(Math.round(X + z * 0.7), Math.round(Y - 6 * z + i), Math.round(5 * z - Math.abs(i - 2 * z) * 1.4), 1); } }, { r: 11, to: [x + 4, 31], q: t < 5.05 ? (t - 4.28) / 0.16 : 1 - (t - 5.75) / 0.12 });
    memory(s, 0.1);
  },
};
/** The ditch, a man, a loaf, and somebody who thinks that it is theirs. */
function inDitch(s: Stage, act: 'down' | 'roar' | 'wipe' | 'eat', o: { flip?: boolean; item?: 'half' | ''; mood?: object; tug?: number; loaf?: boolean } = {}): void {
  const t = s.t, tug = o.tug ?? 0; s.who('wrenthen', 6, act, { y: -4, bare: true, flip: o.flip ?? true, item: o.item ?? '', mood: o.mood, n: Math.floor(t * (act === 'roar' ? 8 : act === 'eat' ? 5 : 1.4)) });
  if (o.loaf !== false) { const x = -9 - tug * 5 + (tug > 0 ? Math.sin(t * 9) * 0.8 : 0); put(s, 'loaf', x, -1); s.beast('wickmouse', x - 9, { y: -1.4, z: 0.5, flip: false, pace: tug > 0 ? 9 : 4, tilt: tug > 0 ? -0.12 + Math.sin(t * 9) * 0.06 : 0 }); }
  const n = Math.ceil((s.half + 44) / 88); for (let i = -n; i <= n; i++) put(s, 'ditch', i * 84, -7, { flip: !!(i & 1) });
}
const passed: Shot = {
  len: 8.3, still: 6.3, cues: [[0, (a) => a.steps(8, 0.21, 1.1)], [2.7, (a) => a.steps(3, 0.36, 0.6)], [5.7, (a) => a.cheers(3)], [6.7, (a) => a.cheers(2)]],
  draw: (s) => {
    const t = s.t, by = t < 1.95, back = t > 2.55 && t < 3.45, x = by ? lerp(-92, 30, line(t, 0, 1.95)) : t < 2.55 ? 30 : lerp(30, -29, ease(t, 2.55, 3.55)); s.lens(lerp(1.5, 2, ease(t, 3.2, 4.4))); s.camx = by ? lerp(-78, 14, line(t, 0, 1.95)) : lerp(14, -6, ease(t, 2.5, 3.8));
    s.set('cinder', { road: 6 }); const roar = t > 5.65 && t < 7.4;
    s.who('you', x, by ? 'march' : back ? 'walk' : t < 2.55 ? 'stand' : 'ask', { flip: t > 2.2 && t < 2.55, y: 3, pace: by ? 9 : undefined, n: back ? 3 - (Math.floor(t * 6) % 4) : undefined, mood: t > 3.5 ? { eyes: 'wide' } : undefined });
    inDitch(s, roar ? 'roar' : 'down', { tug: clamp((t - 3.4) / 1.2), mood: roar ? undefined : t > 4.6 ? SMILE : undefined });
    if (t > 2.05 && t < 2.6) s.mark('?', x, 34);
    if (roar) for (let i = 0; i < 4; i++) { const q = (t * 2.2 + i / 2) % 1, a = 0.7 + i * 0.42, d = 7 + q * 8; s.g.globalAlpha = 1 - q; s.rod([[4 + Math.cos(a) * d, 9 + Math.sin(a) * d], [4 + Math.cos(a) * (d + 3.4), 9 + Math.sin(a) * (d + 3.4)]], '#fff1d2', Math.max(1, Math.round(s.k * 0.6))); } s.g.globalAlpha = 1;
    memory(s, 0.1);
  },
};
const hurry: Shot = {
  len: 6.2, still: 4.9, cues: [[4.75, (a) => a.pop(0, 0.6)]],
  draw: (s) => {
    const t = s.t, broke = t > 4.75; s.lens(2.2); s.camx = -9; s.set('cinder', { road: 6 });
    s.who('you', -29, t > 2.4 && t < 3.9 ? 'point' : 'stand', { y: 3, flip: t > 2.4 && t < 3.9, mood: talk(t, 2.45, 3.7, t > 4.7 ? WIDE : undefined) });
    inDitch(s, 'down', { loaf: false, mood: talk(t, 0.02, 0.95, talk(t, 4.15, 4.95, { eyes: 'open', mouth: 'smile' })) }); s.beast('wickmouse', -8, { y: -2, z: 0.5, pace: broke ? 8 : 4 });
    // He breaks it in two before he has had an answer.
    if (!broke) put(s, 'loaf', -2, 3.4); else { const q = ease(t, 4.75, 5.3); put(s, 'loaf', lerp(-3, -12, q), 3.4 + Math.sin(q * Math.PI) * 4, { z: 0.72 }); put(s, 'loaf', 2, 3.4, { z: 0.72, flip: true }); if (t < 5.2) s.sparks(-2, 6, 8, 5, 10, ['#e8c07a', '#f6ead2']); }
    if (t > 1.1 && t < 2.4) s.mark('...', -29, 36);
    memory(s, 0.1);
  },
};
const stayed: Shot = {
  len: 8.6, still: 6.8, cues: [[2, (a) => a.thud(0.5)], [4, (a) => a.cheers(2)], [6.4, (a) => a.heart(0.6)]],
  draw: (s) => {
    const t = s.t, sat = t > 1.9, late = ease(t, 2.6, 5.4), eve = ease(t, 2.6, 4.2), dark = ease(t, 4.2, 6); s.lens(1.62); s.camx = 2; s.set(dark < 0.5 ? 'cinder' : 'cinder2', { road: 6 }); s.tint('#e8703a', eve * (1 - dark) * 0.34); s.tint('#1a1440', dark > 0 && dark < 0.5 ? dark * 0.7 : 0);
    // Somebody is standing on a hill, at the time that was agreed. After a while they sit down as well.
    const far = s.rim + 8, gone = t > 6.2; s.g.fillStyle = dark > 0.4 ? '#171226' : '#8a4a34'; for (let i = 0; i < 44; i++) { const h = Math.round(Math.cos(((i - 22) / 22) * 1.5) * 9 * s.k); if (h <= 0) continue; const X = s.X(35 + (i - 22) * 0.9), Y = s.Y(s.rim - 1) - h, w = Math.ceil(s.k); s.g.fillRect(X, Y, w, h); s.g.save(); s.g.fillStyle = dark > 0.4 ? '#2c2440' : '#c9764a'; s.g.fillRect(X, Y, w, 2 + (i % 3)); if (i % 4 === 1) s.g.fillRect(X, Y - 2, 1, 2); s.g.restore(); } if (!gone) s.who('rival', 35, t < 3.4 ? 'stand' : t < 4.4 ? 'ask' : 'down', { y: far - 0.6, z: 0.44, bare: true, flip: true, n: Math.floor(t * 1.5) });
    s.who('you', sat ? -13 : -20, sat ? (t < 2.4 ? 'down' : 'eat') : 'stand', { y: sat ? -4 : 3, bare: sat, item: t > 2.4 ? 'half' : '', flip: false, n: sat ? Math.floor(t * 4.6) : 0, mood: t < 0.9 ? { eyes: 'up' } : t > 4 && t < 5 ? GLAD : undefined });
    inDitch(s, t > 3.9 && t < 4.9 ? 'roar' : 'eat', { loaf: false, item: 'half' }); s.beast('wickmouse', -3, { y: -2.4, z: 0.5, pace: 3 });
    if (t < 1.6 && t > 0.3) s.mark('...', -20, 34); if (late > 0) { const l: Pt3[] = [[-3, 8, 34 + s.flicker()]]; s.dark(dark * 0.62, l, '#0e0a26'); s.glow(l, dark * 0.5); if (dark > 0.6) { put(s, 'candle', 17, -1.4); s.fire(17, 7, 0.4); s.stars(40); } }
    memory(s, 0.08);
  },
};

// ---------------------------------------------------------------- v8. the left chain
/** Her cottage, the chair in front of it, and the swing. */
const CHAIR = 31;
function garden(s: Stage, dark: number, a: number, o: { kid?: boolean; gran?: () => void; land?: string } = {}): void {
  s.set(o.land ?? (dark > 0.5 ? 'rot2' : 'rot'), { road: 5 }); if (dark <= 0.5) s.tint('#e8a04a', 0.16 + dark * 0.3); else s.tint('#1a1440', (1 - dark) * 0.5);
  const l = house(s, 2, 60, { lit: dark > 0.3 ? 3 : 0, z: 0.94 }); put(s, 'chair', CHAIR - 1, -1, { flip: true, shade: 6 }); o.gran?.();
  swing(s, -17, a, o.kid === false ? null : (x, y, b) => s.who('kid', x, 'dangle', { y: y - 5.2, tilt: -b * 0.8, pivot: 5, bare: true, n: a > 0 ? 1 : 0, mood: SMILE }));
  if (dark > 0) { const m: Pt3[] = [...l, [CHAIR - 6, 14, 26], [-17, 14, 22]]; s.dark(dark * 0.62, m, '#0a1024'); s.glow(l, 0.5); }
}
const TURN = 1.84;
const swings = (t: number): number => -Math.cos((t / TURN) * Math.PI * 2) * 0.46;
const forest: Shot = {
  len: 4.9, still: 3.9, cues: [[0.4, (a) => a.squeak(0.5)], [2.24, (a) => a.squeak(0.5)], [3.1, (a) => a.gust(1.7)]],
  draw: (s) => {
    const t = s.t, up = ease(t, 2.6, 3.7); s.lens(1.5); s.camx = 12; s.set('rot', { road: 5 });
    if (up > 0) { s.tint('#0f2a1c', up * 0.3); s.g.globalAlpha = up * 0.8; s.beast('thornhide', 12, { form: 2, z: 2.3, y: s.rim * 0.6 - (1 - up) * 14, shape: '#123020', bare: true, pace: 2 }); s.g.globalAlpha = 1; }
    house(s, 2, 60, { z: 0.94 }); swing(s, -17, swings(t + 0.4) * 0.5, null); put(s, 'chair', CHAIR - 1, -1, { flip: true, shade: 6 }); s.who('gran', CHAIR - 9, 'stand', { flip: true, item: 'cup', mood: t > 0.9 && t < 2.6 ? SMILE : undefined });
    s.drift(up > 0 ? 34 : 14, ['#9cc35c', '#6f9c46', '#d9e08a'], 0.08 + up * 0.1); memory(s, 0.12);
  },
};
export const chain: Shot = {
  len: 10.3, still: 4.6, cues: [[1.6, (a) => a.squeak()], [1.6 + TURN, (a) => a.squeak()], [1.6 + 2 * TURN, (a) => a.squeak()], [6.85, (a) => a.squeak(1.6)], [8.3, (a) => a.clack(0.3)], [8.96, (a) => a.squeak(0.7)]],
  draw: (s) => {
    const t = s.t, a = swings(t - 1.6 + TURN / 2), dark = ease(t, 1.8, 5.6);
    if (t > 6.1 && t < 7.85) {
      // This one.
      s.lens(2); s.camx = -30; s.set('rot2', { road: 5 }); s.tint('#0a1024', 0.5); chains(s, a, Math.exp(-Math.abs(t - 7) * 2.6)); s.frame(0.6); cutTo(s, t, 6.1, 0.07); cutTo(s, t, 7.85, 0.07);
    } else {
      s.lens(1.6); s.camx = lerp(6, 14, ease(t, 7.8, 8.6)); const can = t > 7.85, away = t > 9.1;
      garden(s, can ? 1 : dark, a, { gran: () => { s.who('gran', CHAIR, 'sit', { flip: true, y: 0, bare: true, item: can && !away ? 'can' : 'needle', mood: can ? (away ? GLAD : { eyes: 'down' }) : t > 1 && t < 3 ? SMILE : undefined }); if (!can || away) s.art('can', 16, 14, ['#b9c4d8'], (p) => { p.poly([[-3, 0], [-3, -5.6], [2.4, -5.6], [2.4, 0]], 0); p.limb(2, -5, 6, -8, 1.3, 0.8, 0); }, away ? CHAIR + 11 : CHAIR + 8, away ? 3 : 0, { z: 0.9 }); } });
      // Soot, on both hands, and by now on the seat of the swing as well.
      if (t < 3) s.mark('note', CHAIR + 2, 27 + Math.sin(t * 3), '#ffe99c');
    }
    memory(s, 0.1);
  },
};
const hear: Shot = {
  len: 5.2, still: 1.2, cues: [[3.1, (a) => a.steps(2, 0.3, 0.5)]],
  draw: (s) => {
    const t = s.t, look = t > 3.05; s.lens(2.1); s.camx = 24; s.set('rot2', { road: 5 }); const l = house(s, 2, 44, { lit: 3, open: true });
    s.who('gran', 31, look ? 'ask' : 'bow', { flip: true, n: Math.floor(t * 1.5), item: '', mood: talk(t, 0, 0.95, talk(t, 1.8, 3.6, SMILE)) }); s.who('kid', look && t < 4.4 ? 12 : 13, look ? 'hug' : 'ask', { n: Math.floor(t * 1.3), mood: t > 0.9 ? SMILE : undefined, y: t > 4.2 ? Math.max(0, Math.sin(t * 9)) * 2 : 0 });
    const m: Pt3[] = [...l, [22, 14, 34]]; s.dark(0.56, m, '#0a1024'); s.glow(l, 0.5); memory(s, 0.1);
  },
};
const justInCase: Shot = {
  len: 10.3, still: 8.6, air: 'wind', cues: [[0.1, (a) => a.squeak(0.8)], [1.0, (a) => a.squeak(0.35)], [5.3, (a) => a.gust(2)], [6.2, (a) => a.surge()], [7.6, (a) => a.gust(2)]],
  draw: (s) => {
    const t = s.t, a = Math.sin(t * 3.2) * 0.4 * Math.exp(-t * 1.5) * (t < 1.7 ? 1 : 0.4), grow = line(t, 5, 9.4), ask = t > 2 && t < 5; s.lens(1.5); s.camx = 12;
    s.set('rot2', { road: 5 }); const l = house(s, 2, 60, { lit: t < 5.5 ? 3 : 1, z: 0.94 }); put(s, 'chair', CHAIR - 1, -1, { flip: true, shade: 6 });
    for (const [x, y, z, f] of [[-40, 6, 3, 0], [58, 4, 7, 1], [76, 3, 11, 0], [8, 8, 13, 0]] as const) brambles(s, x, y, grow * 1.3 - 0.1, z, 52, { flip: !!f, fat: 1.5 });
    swing(s, -17, a, null); s.who('gran', 21, t < 0.8 ? 'stand' : ask ? 'ask' : t < 6 ? 'sad' : 'hug', { flip: true, n: Math.floor(t * 1.2), item: '', mood: t < 0.8 ? undefined : ask ? { eyes: t > 3.6 ? 'wide' : 'up' } : t > 6 ? { eyes: 'shut' } : undefined });
    // She keeps all of it. She does it carefully.
    for (const [x, y, z, f, h] of [[-34, -2, 4, 0, 46], [-4, -3, 9, 1, 40], [-21, -4, 15, 0, 34], [12, -4, 21, 0, 24], [40, -3, 6, 1, 38], [50, -5, 17, 0, 30], [30, -6, 25, 1, 18]] as const) brambles(s, x, y, clamp(grow * 1.4 - scatter(z, 2) * 0.4), z, h, { flip: !!f, fat: 2 });
    if (ask && t > 2.6) s.mark('?', 21, 32); const m: Pt3[] = [...l, [21, 14, 28 - grow * 8], [-17, 14, 20 - grow * 6]]; s.dark(0.6 + grow * 0.12, m, '#0a1024'); s.glow(l, 0.5); if (grow > 0.3) s.drift(20, ['#9cc35c', '#c9486a', '#6f9c46'], 0.07); memory(s, 0.08);
  },
};

// ---------------------------------------------------------------- v10. one place left
/** The water between what burns and what does not. Everything further away than the boat. */
export function river(s: Stage, burn: number, moon = 0): void { s.set('reach2', { hills: false, open: true, road: 0 }); s.tint('#2a1020', 0.2); redsky(s, 0.75 * burn); skyline(s, burn, { z: 0.72, lit: false }); water(s, s.rim, SEA.night, {}); if (burn > 0) for (const x of [-52, -20, 16, 47]) gleam(s, x + moon, s.rim - 1, s.rim * 1.5, '#e8662a'); }
export function boat(s: Stage, x: number, who: readonly [Parameters<Stage['who']>[0], number][], o: { row?: boolean; box?: boolean; tilt?: number; ferry?: Parameters<Stage['who']>[2] | null; mood?: object; y?: number } = {}): void {
  const y = (o.y ?? 0) + Math.sin(s.t * 1.7) * 0.6; for (const [w, dx] of who) s.who(w, x + dx, 'sit', { y: y + 5.4, bare: true, flip: dx > 20, n: Math.floor(s.t * 1.1 + dx) });
  if (o.box) put(s, 'hatbox', x + 12, y + 8.6); if (o.ferry !== null) s.who('ferry', x - 28, o.ferry ?? 'row', { y: y + 5, bare: true, flip: o.ferry === 'reach', item: o.ferry ? '' : 'oar', n: Math.floor(s.t * 2.2), mood: o.mood }); put(s, 'boat', x, y - 1);
  // The lamp on the bow, so that somebody on the bank can see that he is coming.
  s.rod([[x + 43, y + 12], [x + 43, y + 23]], '#8a5a3a', Math.max(1, Math.round(s.k * 0.8))); s.shine(x + 43, y + 25, 12 + s.flicker(), 0.8); s.g.fillStyle = '#fff2c0'; const c = Math.max(3, Math.round(s.k * 2.2)); s.g.fillRect(s.X(x + 43) - (c >> 1), s.Y(y + 26.4), c, c); gleam(s, x + 43, y - 4, 13, '#ffd77a');
}
const rowed: Shot = {
  len: 7.8, still: 5.95, air: 'sea', cues: [[0.4, (a) => a.oar()], [1.7, (a) => a.oar()], [2.7, (a) => a.oar()], [4.2, (a) => a.oar()], [5.6, (a) => a.oar()], [6.6, (a) => a.pop(12, 0.5)]],
  draw: (s) => {
    const t = s.t, n = t < 2.15 ? 0 : t < 3.75 ? 1 : t < 5.15 ? 2 : 3, a = [0, 2.15, 3.75, 5.15][n]; s.lens(1.5); s.camx = 0; river(s, 0.92, n * 7);
    const x = lerp(-9, 7, line(t, a, a + 2.4));
    boat(s, x, n === 1 ? [['boy', 2], ['tot', 17]] : n === 2 ? [['lamp', 9]] : [], { box: n === 3 }); if (n === 2) { s.shine(x + 17, 19, 12 + s.flicker(), 0.7); }
    if (n === 3 && t > 6.5 && t < 7.4) s.mark('!', x + 12, 32); s.embers(30, undefined, 1.4); for (const c of [2.15, 3.75, 5.15]) cutTo(s, t, c, 0.12); memory(s, 0.06);
  },
};
/** The bank you are standing on, and what is behind you. */
export const BANK = -36;
export function shore(s: Stage, to = BANK + 16): void { const g = s.g, x = s.X(to), y = s.Y(4); g.fillStyle = '#1b0f1c'; g.fillRect(0, y, x + 3, s.h - y); g.fillStyle = '#4a2c30'; g.fillRect(0, y, x, 3); g.fillStyle = '#6d4038'; g.fillRect(0, y, x, 1); for (let i = 0; i < 7; i++) { g.fillStyle = '#2e1a26'; g.fillRect(x - 4 - i * 9, y + 6 + ((i * 5) % 9), 5, 2); } g.fillStyle = '#1b0f1c'; for (let i = 0; i < 5; i++) g.fillRect(x + 3 + i, y + 3 + i * 5, 2, s.h); }
const place: Shot = {
  len: 8.1, still: 4.4, air: 'sea', cues: [[0.3, (a) => a.oar()], [3.4, (a) => a.ting(0.5)], [6.1, (a) => a.sizzle(0.7, 0.4)]],
  draw: (s) => {
    const t = s.t, hot = ease(t, 5.7, 6.4); s.lens(1.5); s.camx = 0; river(s, 0.95); shore(s); const x = 17;
    boat(s, x, [['mother', 4], ['girl', 15], ['old', 27]], { ferry: t > 3.2 ? 'reach' : 'stand', mood: talk(t, 3.4, 4.1) }); if (t > 1.2 && t < 3.6) s.shine(x - 9, 15, 11, 0.34 + 0.2 * Math.sin(t * 6), [255, 224, 150]);
    s.who('you', BANK, hot > 0 ? 'bow' : 'stand', { y: 4, bare: true, mood: hot > 0 ? { eyes: 'down' } : t > 3.4 ? WIDE : undefined, n: 0 }); if (hot > 0) { const [hx, hy] = s.hand('you', BANK, 'bow', { y: 4 }); s.shine(hx, hy, 13 * hot + s.flicker(), 0.8 * hot, [255, 120, 50]); s.shine(hx, hy, 5, hot, [255, 230, 160]); }
    s.embers(34, undefined, 1.4); memory(s, 0.06);
  },
};
const dontWait: Shot = {
  len: 6.6, still: 4.4, air: 'sea', cues: [[2.55, (a) => a.thud(0.5)], [2.8, (a) => a.splash(0.7)], [4.7, (a) => a.steps(5, 0.3)]],
  draw: (s) => {
    const t = s.t, push = t > 2.45, off = ease(t, 2.6, 6.4) * 42, go = t > 4.75, x = go ? BANK - (t - 4.75) * 16 : BANK; s.lens(1.5); s.camx = 0; river(s, 0.95); shore(s);
    boat(s, 17 + off, [['mother', 4], ['girl', 15], ['old', 27]], { ferry: push ? 'reach' : 'stand', mood: push ? { eyes: 'wide', mouth: t > 3.2 ? 'open' : undefined } : undefined });
    s.who('you', x, go ? 'walk' : push && t < 3.1 ? 'wind' : t > 3.5 ? 'cheer' : 'stand', { y: 4, bare: true, flip: go || t < 1.1, n: go ? undefined : 0, item: '', mood: t > 3.5 && !go ? talk(t, 3.6, 4.7) : talk(t, 0.05, 1.9) });
    s.embers(34, undefined, 1.4); memory(s, 0.06);
  },
};
const dryRiver: Shot = {
  len: 9.4, still: 7.9, air: 'wind', cues: [[0.3, (a) => a.oar()], [2.4, (a) => a.gust(1.8)], [3.5, (a) => a.thud(0.6)], [4.4, (a) => a.gust(1.4)], [5.8, (a) => a.clack(0.5)], [7.7, (a) => a.heart(0.6)]],
  draw: (s) => {
    const t = s.t, sink = ease(t, 0.9, 3.3), set = ease(t, 2.4, 3.4), age = t < 3.9 ? 0 : t < 4.7 ? 1 : t < 5.5 ? 2 : 3; s.lens(1.66); s.camx = 2; s.set('pyre2', { road: 0, open: true }); if (sink < 1) { redsky(s, 0.7 * (1 - sink)); skyline(s, 0.9 * (1 - sink), { z: 0.7, lit: false, ruin: sink > 0.6, col: '#241626' }); } else skyline(s, 0, { z: 0.7, lit: false, ruin: true, col: '#241626' });
    // The river goes. He does not.
    const low = lerp(s.rim, -20, sink), g = s.g; g.fillStyle = '#4b3c4a'; g.fillRect(0, s.Y(s.rim), s.w, s.h); for (let i = 0; i < 46; i++) { const d = scatter(i, 31), y = s.Y(s.rim) + d * (s.h - s.Y(s.rim)); g.fillStyle = i % 3 ? '#3a2d3c' : '#6a5866'; g.fillRect(Math.round(scatter(i, 32) * s.w), Math.round(y), 3 + Math.round(d * 9), 1); } if (sink < 1) water(s, low, SEA.night);
    const y = lerp(0, -3, set), x = -2; s.shade(x, y - 1, 34 * set, 1, 0.4 * set); for (const [q, X, a] of [[-1, -30, 0.5], [1, -12, -0.4]] as const) if (set > 0.6) s.rod([[x + X, y + 13], [x + X + q * 15 + 4, y - 5 - a * 2]], '#a9805a', Math.max(2, Math.round(s.k)));
    s.who('ferry', x - 21, 'sit', { y: y + 5.4, bare: true, n: Math.floor(t), mood: t > 7.4 ? { eyes: 'wide' } : age === 2 ? { eyes: 'shut' } : undefined }); put(s, 'boat', x, y - 1); const lit = t < 3 || t > 7.3; s.rod([[x + 43, y + 12], [x + 43, y + 23]], '#8a5a3a', Math.max(1, Math.round(s.k * 0.8))); if (lit) s.shine(x + 43, y + 25, 14 + s.flicker(), 0.85); s.g.fillStyle = lit ? '#fff2c0' : '#6a5866'; const c = Math.max(3, Math.round(s.k * 2.2)); s.g.fillRect(s.X(x + 43) - (c >> 1), s.Y(y + 26.4), c, c);
    if (age === 1) { s.tint('#dfe8ff', 0.16); s.drift(70, ['#ffffff', '#dfe8ff'], 0.2); s.g.fillStyle = '#eef2ff'; s.g.fillRect(s.X(x - 38), s.Y(y + 9.6), Math.round(76 * s.k), Math.max(1, Math.round(s.k * 0.8))); } else if (age === 2) { s.tint('#f2c878', 0.22); s.drift(26, ['#e8b25a', '#c98a4a'], 0.12); } else if (age === 3) s.drift(16, ['#a9b7e8', '#8f8794'], 0.06);
    const l: Pt3[] = [[x - 20, 16, 30], ...(lit ? [[x + 43, y + 25, 30] as Pt3] : [])]; s.dark(age === 2 ? 0.2 : 0.42, l, '#0a0818'); for (const a of [3.9, 4.7, 5.5]) cutTo(s, t, a, 0.12); memory(s, 0.06);
  },
};

// ---------------------------------------------------------------- v11. the hour you were born
const raining: Shot = {
  len: 3.4, still: 1.9, air: 'rain', cues: [[1.7, (a) => a.cheers(3)]],
  draw: (s) => {
    const t = s.t, g = s.g; s.lens(lerp(1.9, 2.15, ease(t, 0, 3.4))); s.camx = 0;
    // From outside, where it is wet.
    const c = s.keep('gable', s.w, s.h, (p, w, h) => { p.fillStyle = '#2a2238'; p.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 11) for (let x = -((y / 11) % 2) * 9; x < w; x += 18) { p.fillStyle = (x + y) % 5 ? '#322a44' : '#3a314e'; p.fillRect(x + 1, y + 1, 16, 9); p.fillStyle = '#443a5a'; p.fillRect(x + 1, y + 1, 16, 1); } }); g.drawImage(c, 0, 0);
    s.shine(0, 24, 62 + s.flicker(), 0.5, [255, 190, 90]);
    pane(s, 0, 7, (p, X, Y, w, h) => { p.fillStyle = '#ffcf7a'; p.fillRect(X, Y, w, h); p.fillStyle = '#e8a04a'; for (let i = 0; i < w; i += 9) p.fillRect(X + i, Y, 1, h); s.who('gran', 11, 'hug', { y: 4, bare: true, flip: true, mood: GLAD }); s.who('mother', -8, t > 1.3 ? 'laugh' : 'hold', { y: 4, bare: true, item: 'bundle', n: Math.floor(t * 6), mood: t > 1.3 ? undefined : { eyes: 'down', mouth: 'smile' } }); s.tint('#ffb84a', 0.16); }, { w: 46, h: 40 });
    s.rain(s.tall ? 130 : 160, 0.55); s.frame(0.62);
  },
};
/** One push, and then less and less. */
const sway = (t: number, a: number, far = 0.5): number => (t < a ? 0 : Math.sin((t - a) * 2.5) * far * Math.exp(-(t - a) * 0.34));
function belfry(s: Stage, a: number): void { s.set('hollow2', { road: 0 }); s.tint('#0c1030', 0.24); bell(s, 0, 1, a); }
const byItself: Shot = {
  len: 6.2, still: 3.9, air: 'wind', cues: [[3.05, (a) => a.clack(0.4)], [3.62, (a) => a.knell(1)]],
  draw: (s) => {
    const t = s.t, a = sway(t, 3), rung = t - 3.62; s.lens(lerp(1.2, 1.42, ease(t, 0, 6))); s.camx = 0; belfry(s, a);
    if (t > 2.9 && t < 5) for (let i = 0; i < 16; i++) { const q = (t - 2.95 - scatter(i, 3) * 0.5) / 1.3; if (q > 0 && q < 1) { s.g.fillStyle = '#c9b8d8'; s.g.globalAlpha = 1 - q; s.g.fillRect(s.X((scatter(i, 4) - 0.5) * 60), s.Y(78 - q * q * 70), 1 + (i & 1), 1); } } s.g.globalAlpha = 1;
    if (rung > 0) for (let i = 0; i < 3; i++) { const q = rung - i * 0.34; if (q > 0) s.ring(Math.sin(a) * 40, 34, 14 + q * 58, clamp(q / 2.2), i ? '#ffd34f' : '#fff6d8', 2); }
    const l: Pt3[] = [[0, 40, 50]]; s.dark(0.46, l, '#060a20'); if (rung > 0) s.shine(0, 34, 40, Math.exp(-rung * 1.4) * 0.5, [255, 220, 130]); s.stars(30); memory(s, 0.06);
  },
};
const unring: Shot = {
  len: 7.4, still: 5.6, cues: [[0.4, (a) => a.sizzle(1.3, 0.8)], [2.1, (a) => a.paper()], [2.9, (a) => a.puff()], [4.5, (a) => a.knell(0.7)]],
  draw: (s) => {
    const t = s.t, g = s.g;
    if (t < 2.25) {
      const [x, y, w, row] = leaf(s, 2), z = Math.max(2, Math.floor((w - 40) / 48)), X = x + Math.round((w - 45 * z) / 2), Y = y + row * 4 + 4; g.fillStyle = INK; for (let i = 0; i < 3; i++) g.fillRect(x + 14, Y + z * 7 + row * (2 + i), Math.round((w - 30) * (0.9 - i * 0.16)), 1);
      // Whatever stood there, it was not long.
      pen(s, 'MY FRIEND', X - 4 * z, Y, z, INK); const q = ease(t, 0.35, 1.75) * 58 * z - 6 * z; g.fillStyle = '#1a0d12'; for (let i = -4 * z; i < Math.min(q, 54 * z); i += 2) { const h = z * 9 + Math.round((scatter(i + 90, 3) - 0.5) * 6); g.fillRect(X + i, Y - z - Math.round(scatter(i + 90, 5) * 3), 2, h); } for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? '#ff9a3c' : '#fff0b8'; if (q > 0 && q < 58 * z) g.fillRect(X + Math.round(q) + (i % 3) - 1, Y - z + ((i * 5) % (z * 9)), 2, 2); } if (q > 0) s.shine((X + q - s.cx) / s.k, (s.base - Y) / s.k, 16, 0.5, [255, 130, 50]); s.frame(0.6);
    } else if (t < 4.12) {
      s.lens(1.8); s.camx = 0; s.set('home2', { road: 6 }); const at = [2.45, 2.85, 3.2]; (['wrenthen', 'hale', 'mourne'] as const).forEach((w, i) => { const x = (i - 1) * 25, q = ease(t, at[i], at[i] + 0.5); s.who(w, x, 'stand', { n: 0, mood: q > 0.6 ? { eyes: 'wide' } : { eyes: 'up' } }); g.fillStyle = '#f6ead2'; const r = Math.round(9 * s.k), X = s.X(x + 3), Y = s.Y(43); g.beginPath(); g.ellipse(X, Y, r, r * 0.86, 0, 0, 6.3); g.fill(); g.fillRect(X - r * 0.5, Y + r, 3, 3); if (q < 1) { s.who('you', x + 3, 'stand', { y: 36, z: 0.44, bare: true, n: 0 }); if (q > 0) { g.fillStyle = '#1a0d12'; for (let j = 0; j < 22; j++) if (scatter(j, i) < q) g.fillRect(X - 9 + ((j * 7) % 18), Y - 10 + ((j * 5) % 20), 4, 3); } } else s.sparks(x + 3, 43, 5, 4, 16); });
      s.dark(0.3, [[0, 20, 60]]); s.frame(0.6);
    } else {
      // It goes on, over everything, and nothing stops it.
      s.lens(0.72); const q = t - 4.12; s.camx = lerp(-30, 60, ease(t, 4.1, 7.4)); s.set(q < 1.2 ? 'hollow2' : 'home2', { road: 3, deep: s.tall ? 26 : 20 }); if (q >= 1.2) house(s, 2, 74, { z: 0.8, lit: 3 }); s.dark(0.34, []); for (let i = 0; i < 7; i++) { const r = q * 92 - i * 26; if (r > 0) s.ring(-60, 30, r, clamp(r / 330), i % 2 ? '#ffd34f' : '#fff6d8', 2, 0.82); } s.stars(40); cutTo(s, t, 5.32, 0.1); s.frame(0.6);
    }
    cutTo(s, t, 2.25, 0.08); cutTo(s, t, 4.12, 0.1);
  },
};
const INK = '#4a2430';
const again: Shot = {
  len: 7, still: 2.9, cues: [[0.62, (a) => a.knell(1)], [2.3, (a) => a.bloom()], [3.6, (a) => a.knell(0.4)]],
  draw: (s) => {
    const t = s.t, a = sway(t + 0.55, 0.45, 0.46), rung = t - 0.62, through = Math.exp(-Math.abs(t - 2.3) * 1.5); s.lens(lerp(1.42, 1.7, ease(t, 0.4, 5))); s.camx = lerp(-4, -10, ease(t, 0.4, 5)); belfry(s, a);
    s.who('you', -32, t < 1.4 ? 'back' : t < 3 ? 'raise' : 'hold', { n: 0, item: '', mood: t > 2.2 ? { eyes: t < 3.4 ? 'wide' : 'shut', mouth: 'smile' } : undefined });
    if (rung > 0) for (let i = 0; i < 4; i++) { const q = rung - i * 0.42; if (q > 0) s.ring(0, 34, 12 + q * 34, clamp(q / 3), i % 2 ? '#ffd34f' : '#fff6d8', 2); }
    const l: Pt3[] = [[0, 40, 50], [-32, 14, 22 + through * 12]]; s.dark(0.44, l, '#060a20'); s.shine(-32, 14, 20, through * 0.7, [255, 226, 140]); s.glow(l, 0.2 + through * 0.3); s.sparks(-32, 6, Math.round(through * 16), 9, 34, ['#fff6d8', '#ffd34f', '#ff9a3c']); s.stars(30); s.frame(0.6);
  },
};

export const OLD2: Record<string, readonly Shot[]> = {
  v6: [coward, passed, hurry, stayed],
  v8: [forest, chain, hear, justInCase],
  v10: [rowed, place, dontWait, dryRiver],
  v11: [raining, byItself, unring, again],
};
