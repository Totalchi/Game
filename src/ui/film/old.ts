import { close, closed, coins, cutTo, emberhand, fingers, hands, hole, hollow, leaf, memory, pane, pen, redsky, room, runaway, SEA, scrawl, shaft, sky, skyline, slice, street, water } from './places';
import { Pix, ramp } from '../pixel';
import { put } from './props';
import type { Shot } from './shots';
import { clamp, ease, lerp, line, scatter, type Pt3, type Stage } from './stage';

/**
 * What the bosses of the first night remember, and what turned out to be missing from it.
 * The times are those of the voice: whatever happens, happens on the word it belongs to.
 *
 * One of the four was burned out of every memory. Where they stood there is a hole that still smoulders, until you know who it was.
 */
const UP = { eyes: 'up' } as const, WIDE = { eyes: 'wide' } as const, SMILE = { mouth: 'smile' } as const, GLAD = { eyes: 'shut', mouth: 'smile' } as const;
/** Speaks between these seconds, and is quiet after. */
const says = (t: number, a: number, b: number, or: object = {}): object => (t > a && t < b ? { mouth: Math.floor(t * 7) % 2 ? 'open' : undefined } : or);

// ---------------------------------------------------------------- v0. the bakery
/** Fresh bread, on its way from one nose to the next. */
function scent(s: Stage, x: number, to: number, y: number, far: number): void {
  const g = s.g, m = Math.sign(to - x), n = Math.abs(to - x) * clamp(far), c = Math.max(1, Math.round(s.k * 0.7));
  for (let i = 0; i < n; i += 0.6) for (const [d, a, col] of [[0, 1, '#fff4cc'], [2.6, 0.7, '#ffd98a'], [-2.4, 0.5, '#f4b860']] as const) {
    const b = clamp((n - i) / 7) * clamp(1.3 - (n - i) / 80) * a; if (b < 0.1) continue;
    s.g.globalAlpha = b; g.fillStyle = col; g.fillRect(s.X(x + m * i), s.Y(y + d + Math.sin(i * 0.15 - s.t * 2.4 + d * 0.5) * 3.2 * clamp(i / 12)), c, 1);
  }
  g.globalAlpha = 1;
}
const smelled: Shot = {
  len: 5.4, still: 4.1, cues: [[0.2, (a) => a.birds()], [3, (a) => a.birds()]], beat: (a, n, w) => { if (n % 2 === 0) a.dough(w); },
  draw: (s) => {
    s.lens(1.12); s.camx = lerp(20, -6, ease(s.t, 0.2, 4.6));
    const q = ease(s.t, 2.3, 4.5) * 84, got = (x: number): object | undefined => (q > Math.abs(x) - 3 ? { eyes: Math.floor(s.t * 0.9 + x) % 3 ? 'shut' : 'up', mouth: 'smile' } : undefined);
    street(s); s.who('baker', 0, 'knead', { y: 4, item: 'dough', bare: true, n: s.bt % 1 < 0.45 ? 1 : 0 }); put(s, 'counter', 0, 2.4);
    s.who('mother', 74, q > 71 ? 'stand' : 'walk', { flip: true, mood: got(74) }); s.who('old', 51, 'stand', { flip: true, mood: got(51) });
    for (const [w, x] of [['girl', 34], ['tot', 26]] as const) s.who(w, x, 'stand', { flip: true, y: q > x ? Math.max(0, Math.sin(s.t * 6 + x)) * 1.6 : 0, mood: got(x) });
    s.who('smith', -66, 'stand', { mood: got(66) }); s.who('lad', -36, q > 34 ? 'sneak' : 'down', { n: 0, mood: q > 34 ? { eyes: 'up', mouth: 'smile' } : undefined }); put(s, 'sacks', -50, -3);
    scent(s, 6, 78, 28, q / 72); scent(s, -8, -68, 24, q / 60);
    memory(s);
  },
};
/** Everybody stands where they stood: she behind the counter, the bread at the edge of it. */
const TOP = 11.6;
function shop(s: Stage, baker: () => void): void { street(s, { mist: 0.5 }); baker(); put(s, 'counter', 6, 2.4); }
const stole: Shot = {
  len: 7.7, still: 2.5, cues: [[2.3, (a) => a.pop(0, 0.5)], [2.95, (a) => a.scamper(9)], [5.42, (a) => a.thud(0.4)], [5.95, (a) => a.whoosh(0.4)]],
  draw: (s) => {
    const t = s.t, near = -16, got = t > 2.42, off = t > 2.9, x = off ? near - (t - 2.9) * 44 : lerp(-52, near, ease(t, 0.1, 1.75)), push = ease(t, 5.75, 6.35);
    s.lens(2); s.camx = -9;
    shop(s, () => s.who('baker', 8, t < 3.4 ? 'back' : t < 4.4 ? 'stand' : t < 5.4 ? 'hold' : t < 6.4 ? 'reach' : 'hold', { y: 4, bare: true, flip: t > 3.05, item: t > 4.55 && t < 5.4 ? 'bread' : '', n: Math.floor(t * 2), mood: t < 3.4 ? undefined : t < 4.4 ? { mouth: 'smile' } : { eyes: t > 6.5 ? 'shut' : 'down', mouth: 'smile' } }));
    if (t < 3) s.mark('note', 12 + Math.sin(t * 3) * 1.5, 33 + ((t * 5) % 4), '#ffe99c');
    if (!got) put(s, 'loaf', -5, TOP + 2); else if (t > 5.4) put(s, 'loaf', lerp(-3, -11, push), TOP + 2);
    if (x > -80) s.who('lad', x, off ? 'run' : t < 1.8 ? 'sneak' : t < 2.75 ? 'reach' : 'hold', { flip: off, item: got ? 'bread' : '', y: t > 1.8 && t < 2.75 ? 1.4 : 0, mood: got && !off ? { eyes: 'wide', mouth: 'smile' } : undefined });
    if (off && t < 3.8) for (let i = 0; i < 5; i++) { const q = clamp((t - 2.9 - i * 0.12) / 0.5); if (q > 0 && q < 1) { s.g.fillStyle = '#f4dcae'; s.g.globalAlpha = 1 - q; s.g.fillRect(s.X(near - 4 - i * 5), s.Y(1 + q * 4), 2 + i % 2, 2); } } s.g.globalAlpha = 1;
    memory(s);
  },
};
const paid: Shot = {
  len: 5.4, still: 3.95, cues: [[0.1, (a) => a.steps(5, 0.34)], [3.22, (a) => a.coins(12)]],
  draw: (s) => {
    const t = s.t, q = ease(t, 0, 1.9), go = t < 1.85; s.lens(1.62); s.camx = lerp(-34, -13, ease(t, 0, 2.6));
    shop(s, () => s.who('baker', 8, t < 3.3 ? 'stand' : t < 4 ? 'hold' : 'palm', { y: 4, bare: true, flip: true, mood: t < 3.3 ? { eyes: t > 1.2 ? 'wide' : 'open' } : t < 4 ? { eyes: 'wide', mouth: 'open' } : { eyes: 'shut', mouth: 'smile' } }));
    const from = lerp(-46, 0, q);
    s.who('four', from - 58, go ? 'walk' : 'stand'); s.who('mourne', from - 44, go ? 'walk' : 'stand', { mood: says(t, 2.2, 2.9) }); s.who('hale', from - 31, go ? 'walk' : 'stand', { mood: t > 3.4 ? SMILE : undefined });
    s.who('wrenthen', from - 15, go ? 'walk' : t < 3 ? 'stand' : t < 3.9 ? 'reach' : 'stand', { item: '', mood: SMILE });
    coins(s, t - 3.16, [-5, 16], [-3, TOP + 1.4], 18, 6);
    if (t > 3.5) s.mark('!', 8, 38, '#ffe99c');
    memory(s);
  },
};
const faces: Shot = {
  len: 6, still: 4.4, cues: [[2.7, (a) => a.sizzle(0.8, 0.7)]],
  draw: (s) => {
    const t = s.t; s.lens(2.4); s.camx = 10; street(s, { mist: 0.5 }); s.tint('#2a1220', 0.42);
    s.shine(s.camx, 20, 40, 0.3, [255, 170, 90]);
    if (t < 0.92) close(s, 'wren', { then: true, mouth: 'smile' }, { y: 1 - t }); else if (t < 1.78) close(s, 'hale', { mouth: t > 1.35 ? 'smile' : 'shut' }, { y: 1.8 - t }); else if (t < 2.68) close(s, 'mourne', { mouth: 'smile', eyes: t > 2.2 && t < 2.32 ? 'shut' : 'open' }, { y: 2.6 - t }); else closed(s);
    for (const a of [0.92, 1.78, 2.68]) cutTo(s, t, a, 0.07, '#2a1220');
    memory(s, 0.12); if (!s.known && t > 2.68) s.sparks(s.camx, 6, 12, 14, 44);
  },
};

// ---------------------------------------------------------------- v1. the pier
export const PIER = [-36, -12, 12, 36] as const;
type Seat = { act?: 'dangle' | 'giggle' | 'nibble'; item?: 'half' | 'bread' | ''; mood?: object; flip?: boolean };
/** Summer, and the four of them on the edge of it. */
export const jetty = (s: Stage): void => { s.set('reach', { hills: false, open: true, deep: 0 }); water(s, 2.6, SEA.day); put(s, 'pier', 0, 2.4); };
export function pier(s: Stage, seats: readonly Seat[] = []): void {
  jetty(s);
  (['wrenthen', 'hale', 'mourne', 'four'] as const).forEach((w, i) => { const o = seats[i] ?? {}; s.who(w, PIER[i], o.act ?? 'dangle', { y: 1, bare: true, item: o.item ?? '', mood: o.mood, flip: o.flip, n: Math.floor(s.t * (o.act === 'giggle' ? 7 : o.act === 'nibble' ? 5 : 1.4) + i * 1.3) }); });
  // Where a foot goes in, the water answers.
  PIER.forEach((x, i) => { for (let j = 0; j < 2; j++) { const q = (s.t * 0.7 + i * 0.37 + j * 0.5) % 1; s.ring(x + 5 * (seats[i]?.flip ? -1 : 1), 2, 2.4 + q * 7, q, '#e9fff4', 1, 0.3); } });
}
const summer: Shot = {
  len: 5.3, still: 3.6, air: 'sea', cues: [[2.5, (a) => a.splash(0.5)], [3.7, (a) => a.splash(0.35)]],
  draw: (s) => {
    const t = s.t;
    if (t < 2.42) { s.lens(1.26); s.camy = lerp(s.tall ? 30 : 18, 2, ease(t, 0.1, 2.2)); pier(s); } else { s.lens(s.flat ? 2.7 : 3.1); s.camy = s.tall ? -8 : s.flat ? -2 : -5; s.camx = lerp(PIER[0] + 8, PIER[3] - 6, ease(t, 2.42, 4.7)); pier(s); }
    memory(s, 0.1); cutTo(s, t, 2.42, 0.07);
  },
};
/** A heartbeat in four pieces over the water: where each of them is by now. */
function cake(s: Stage, apart: number, off: readonly number[]): void {
  const y = s.flat ? 40 : 45, lap = 11;
  if (off.some((q) => q < 1)) s.shine(0, y + 1, 19 + s.flicker(), 0.4, [255, 220, 140]);
  off.forEach((q, i) => { const who = [0, 1, 2, 3][i], a = i * (Math.PI / 2) + Math.PI + Math.PI / 4, X = Math.cos(a) * apart * 4, Y = -Math.sin(a) * apart * 4 + Math.sin(s.t * 2 + i) * 0.8 * apart, to = PIER[who] + (who === 3 ? -8 : 7), x = lerp(X, to, q), h = lerp(y + Y, lap, q) + Math.sin(q * Math.PI) * 9; if (q >= 1) s.shine(x, h, 9 + s.flicker(i), 0.55, ([[126, 211, 106], [79, 195, 240], [185, 140, 255], [255, 154, 60]] as const)[i] as unknown as [number, number, number]); slice(s, i, x, h, lerp(1, 0.62, q), apart <= 0 ? 1 : 0); });
}
const tide: Shot = {
  len: 9.8, still: 4.4, air: 'sea', cues: [[1.86, (a) => { a.pop(); a.beatnote(0); }], [3.8, (a) => a.beatnote(1)], [7.25, (a) => a.clack(0.3)], [7.6, (a) => a.clack(0.3)], [7.95, (a) => a.clack(0.3)]],
  draw: (s) => {
    const t = s.t, q = ease(t, 3.55, 4.15), proud = t > 6.05 && t < 8.6; s.lens(1.72); s.camx = 0; s.camy = s.tall ? 4 : 3;
    pier(s, [{ mood: t > 1.8 && t < 3.5 ? UP : undefined }, { mood: proud ? { eyes: 'shut', mouth: Math.floor(t * 7) % 2 ? 'open' : 'smile' } : says(t, 3.2, 4.1, UP) }, { act: t > 8.5 ? 'giggle' : 'dangle', flip: t > 5.9, mood: t < 3.5 ? UP : undefined }, { flip: t > 5.9 }]);
    cake(s, ease(t, 1.8, 2.3), [0, q, 0, 0]);
    // Hale's watch. It is two minutes fast, but that will only come out later.
    if (t > 6.9 && t < 9) { const a = Math.sin(t * 4) * 0.3, x = PIER[1] + 9, y = 21; s.rod([[x, y + 5], [x + Math.sin(a) * 6, y - 1]], '#ffe9a0', 1); s.shine(x + Math.sin(a) * 6, y - 2, 5, 0.6); s.g.fillStyle = '#fff6d8'; const c = Math.max(3, Math.round(s.k * 1.6)); s.g.fillRect(s.X(x + Math.sin(a) * 6) - (c >> 1), s.Y(y - 2), c, c); }
    memory(s, 0.1);
  },
};
const bloom: Shot = {
  len: 7.8, still: 4.7, air: 'sea', cues: [[0.05, (a) => a.beatnote(2)], [3.9, (a) => a.beatnote(0)], [5.9, (a) => a.puff()]],
  draw: (s) => {
    const t = s.t, storm = ease(t, 0, 0.3), green = ease(t, 3.7, 4.3); s.lens(1.72); s.camy = s.tall ? 4 : 3;
    pier(s, [{ act: t > 0.8 ? 'nibble' : 'dangle', item: 'half', mood: t > 4.8 && t < 6.7 ? { eyes: 'shut', mouth: Math.floor(t * 9) % 2 ? 'open' : 'smile' } : undefined }, { flip: t > 4.2, mood: t > 0.4 && t < 2.6 ? WIDE : undefined }, { act: t > 6 ? 'giggle' : 'dangle', mood: t < 2.6 ? GLAD : undefined, flip: t > 4.2 }, { flip: true }]);
    cake(s, 1, [green, 1, storm, 0]);
    if (t > 0.4 && t < 2.2) s.mark('!', PIER[1], 34);
    if (t > 5.3 && t < 6.9) for (let i = 0; i < 4; i++) { const q = (t * 1.6 + i / 4) % 1; s.g.fillStyle = '#e8c07a'; s.g.fillRect(s.X(PIER[0] + 6 + q * (4 + i * 2)), s.Y(22 - q * q * 15), 2, 1); }
    memory(s, 0.1);
  },
};
const fire: Shot = {
  len: 5.2, still: 2.6, air: 'sea', cues: [[0.72, (a) => a.cheers(2)], [1.95, (a) => { a.beatnote(3); a.flare(); }], [3.4, (a) => a.bloom()]],
  draw: (s) => {
    const t = s.t, q = ease(t, 1.6, 2.2), x = PIER[3]; s.lens(lerp(1.72, 2.1, ease(t, 1.9, 4))); s.camx = lerp(0, 14, ease(t, 1.9, 4)); s.camy = s.tall ? 4 : 2;
    pier(s, [{ act: 'nibble', item: 'half', mood: t > 1.9 ? SMILE : undefined }, { mood: t > 2 ? UP : undefined }, { act: t > 0.7 && t < 1.6 ? 'giggle' : 'dangle', mood: t > 2.6 ? SMILE : undefined }, { act: t > 0.7 && t < 1.7 ? 'giggle' : 'dangle', flip: true }]);
    cake(s, 1, q < 1 ? [1, 1, 1, q] : [1, 1, 1]);
    // Nobody wanted it, and it wanted somebody.
    if (q >= 1) { const b = Math.sin(t * 7) * 0.8; s.shine(x - 8, 14, 17 + s.flicker(), 0.6, [255, 150, 60]); s.fire(x - 8 + b * 0.3, 10, 0.9 + Math.max(0, Math.sin(t * 5)) * 0.4); s.sparks(x - 8, 17, 7, 5, 20); } else if (t > 0.4) s.sparks(0, 47, 5, 6, 12);
    memory(s, 0.1);
  },
};

// ---------------------------------------------------------------- v2. what Wren wrote down
const wrote: Shot = {
  len: 5.3, still: 4.3, cues: [[0.1, (a) => a.scratch(8)], [1.1, (a) => a.scratch(7)], [2.1, (a) => a.ting(0.4)], [2.75, (a) => a.scratch(5)], [2.95, (a) => a.clack(0.3)], [3.8, (a) => a.gust(1.4)]],
  draw: (s) => {
    const t = s.t, age = t < 2.62 ? 0 : t < 3.5 ? 1 : 2, looks = t > 4; s.lens(1.9); s.camx = 0; room(s);
    // Every night, and there were a great many of them.
    pane(s, -26, 27, sky(0, (t * (age < 2 ? 1.7 : 0.16) + 0.1) % 1)); put(s, 'hooks', 24, 14, { shade: 0 });
    if (age === 2) put(s, 'chair', 27, 0, { shade: 6, flip: true });
    s.who((['wrenthen', 'wrenmid', 'wren'] as const)[age], -8, looks ? 'sit' : 'write', { y: 4.4, bare: true, item: 'pen', mood: looks ? {} : undefined }); put(s, 'desk', 0, 0, { shade: 22 });
    put(s, 'book', 1, 10.4); put(s, 'candle', -17, 10.4); s.fire(-17, 18.6, 0.32);
    if (age === 0 && t > 1.9) { put(s, 'plate', 13, 10.4); if (t < 2.4) put(s, 'loaf', 13, 11.4, { z: 0.6 }); } if (age === 1) s.art('mend', 20, 16, ['#8a5a3a', '#ffcf5e'], (p) => { p.poly([[-4, -10], [0, -10], [0.4, -4], [6, -2.4], [6, 0], [-4, 0]], 0); p.ell(-1.8, -6, 1.6, 1.6, 1, { soft: true, t: 4 }); }, 14, 10.6);
    const l: Pt3[] = [[-17, 20, 40 + s.flicker()], [2, 14, 26]]; s.dark(0.5, l, '#140a26'); s.glow(l, 0.5);
    if (looks) s.mark('...', 27, 27, '#cdd6f4');
    for (const a of [2.62, 3.5]) cutTo(s, t, a, 0.09); s.frame(0.6);
  },
};
/** A fingertip that follows a line. */
const tip = (s: Stage, X: number, Y: number): void => { const z = s.tall ? s.w / 184 : 1.15, c = s.keep('tip', 62 * z, 92 * z, (g, w, h) => { const p = new Pix(w, h, ['#b98a6a', '#3f7a6c', '#f0c8a0'].map(ramp)); p.view(0, 0, z); p.limb(36, 60, 50, 86, 25, 28, 1); p.limb(31, 47, 36, 58, 19, 21, 0); p.limb(8, 9, 30, 46, 10, 15, 0); p.ell(7.4, 7.6, 2.6, 3.2, 2, { soft: true, t: 4 }); p.limb(15.4, 27, 23, 22.6, 0.9, 0.9, 0, { soft: true, t: 1 }); p.limb(33, 53, 45, 47, 5, 5, 1, { d: 1 }); g.drawImage(p.bake(), 0, 0); }); s.g.drawImage(c, Math.round(X - 6 * z), Math.round(Y)); };
const INK = '#4a2430';
const three: Shot = {
  len: 9.2, still: 7.8, cues: [[0.1, (a) => a.paper()], [5.55, (a) => a.pop(0, 0.4)], [6.25, (a) => a.pop(2, 0.4)], [6.95, (a) => a.pop(4, 0.4)], [7.9, (a) => a.sizzle(0.9, 0.5)]],
  draw: (s) => {
    const t = s.t, g = s.g;
    if (t < 4.62) {
      const [x, y, w, row] = leaf(s, 2), lines = s.tall ? ['WE FOUR WENT', 'DOWN TO THE', 'HOLLOW.'] : ['WE FOUR WENT', 'DOWN TO THE HOLLOW.'], z = Math.max(1, Math.floor((w - 26) / (lines[1].length * 5.7))), step = row * Math.ceil((z * 7 + 6) / row), at = (i: number): number => y + row * 3 + 6 + i * step;
      // First with the whole line, then with that one word.
      const q = t < 2.7 ? line(t, 0.1, 2) : ease(t, 3.55, 4.4), n = lines.length, all = q * n, on = Math.min(n - 1, Math.floor(all)), part = clamp(all - on), len = lines[on].length * 5.6 * z;
      if (t > 3.5) { g.fillStyle = 'rgba(255,190,90,.34)'; g.fillRect(x + 12, at(0) - 2, Math.round(7.2 * 5.6 * z), z * 7 + 4); }
      lines.forEach((l, i) => pen(s, l, x + 14, at(i), z, INK)); if (t < 2.4 || t > 3.3) tip(s, x + 14 + (t > 3.5 ? 1 - (1 - q) ** 2 : part) * (t > 3.5 ? 7 * 5.6 * z : len), at(t > 3.5 ? 0 : on) + 7 * z + 3);
      const m = Math.round(row * 0.32); for (let i = 0; i < 2; i++) scrawl(g, x + 14, at(n) + row * (i + 1) - m, w - 30, row, 30 + i);
      s.shine(0, 30, 70, 0.12, [255, 180, 90]);
    } else {
      s.lens(1.5); s.camx = 0; room(s); const n = t < 5.5 ? 0 : t < 6.2 ? 1 : t < 6.9 ? 2 : 3, z = s.tall ? 1.02 : 0.82; s.dark(0.62, [[0, 26, 60]], '#140a26'); s.glow([[0, 26, 70]], 0.4);
      const tips = fingers(s, n, 0, s.tall ? -6 : -10, z), [X, Y] = tips[3], a = ease(t, 7.7, 8.5);
      // One of them stays where it is, and he could not say why he keeps looking at it.
      if (a > 0) { s.shine(X, Y - 15 * z, 13 + s.flicker() * 2, a * 0.7, [255, 120, 50]); s.sparks(X, Y - 14 * z, Math.round(9 * a), 5, 24); }
    }
    cutTo(s, t, 4.62, 0.1); s.frame(0.6);
  },
};
const WORDS: readonly [string, number][] = [['THERE', 3.12], ['IS', 3.32], ['SOMEBODY', 3.56], ['I', 4.14], ['HAVE', 4.3], ['FORGOTTEN.', 4.56], ['FIND', 6.1], ['THEM.', 6.52]];
const large: Shot = {
  len: 8, still: 7.2, cues: [[0.4, (a) => a.scratch(4)], [3.12, (a) => a.scratch(6, 0.07, 1.5)], [3.6, (a) => a.scratch(7, 0.07, 1.5)], [4.3, (a) => a.scratch(4, 0.07, 1.5)], [4.6, (a) => a.scratch(9, 0.07, 1.5)], [6.1, (a) => a.scratch(5, 0.07, 2)], [6.5, (a) => { a.scratch(6, 0.07, 2); a.heart(0.7); }]],
  draw: (s) => {
    const t = s.t, [x, y, w, row] = leaf(s, 2), rows = [[0, 1], [2], [3, 4], [5], [6, 7]], z = Math.max(1, Math.min(Math.floor((w - 24) / 57), Math.floor((s.tall ? s.low - y - row * 3 : s.h - y - row * 2.4) / (5 * 8.6)))), step = Math.round(z * 8.7);
    let at: [number, number] = [x + 26, y + row * 3 + 4];
    rows.forEach((r, i) => { let X = x + 14; for (const n of r) { const [word, from] = WORDS[n], many = Math.ceil(clamp((t - from) / (word.length * 0.062)) * word.length); if (many > 0) at = pen(s, word, X, y + row * 2 + 8 + i * step, z, i === 4 ? '#8d2430' : INK, many); X += (word.length * 5.9 + 5) * z; } });
    // The pen, as long as there is something to write.
    if (t < 7.1) { const come = 1 - ease(t, 0.15, 1.5), j = (t > 3.1 ? Math.round(Math.sin(t * 40)) : Math.round(Math.sin(t * 2.6) * 1.6)) + come * s.w * 0.7, c = s.keep('quill', 34, 40, (g) => { for (let i = 0; i < 34; i++) { g.fillStyle = '#2a1a22'; g.fillRect(Math.round(i * 0.62), 36 - i, 3 + (i > 9 ? Math.min(6, (i - 9) * 0.6) : 0), 1); g.fillStyle = i < 5 ? '#c9a05e' : '#f6ead2'; g.fillRect(1 + Math.round(i * 0.62), 36 - i, 1 + (i > 9 ? Math.min(5, (i - 9) * 0.55) : 0), 1); } }); s.g.drawImage(c, Math.round(at[0] + j), Math.round(at[1] - 36 - come * 40)); if (t > 1.94 && t < 3.3) { const q = clamp((t - 1.94) / 0.3); s.g.fillStyle = INK; s.g.fillRect(Math.round(x + 27), Math.round(lerp(y + row * 3 + 4, y + row * 4, q * q)), q < 1 ? 2 : 4, q < 1 ? 3 : 2); } }
    s.shine(0, 30, 70, 0.12, [255, 180, 90]); s.frame(0.6);
  },
};
const lookFor: Shot = {
  len: 5.4, still: 3.9, cues: [[0.8, (a) => a.beatnote(0)], [1.3, (a) => a.beatnote(3)], [2.1, (a) => a.steps(4)], [3.15, (a) => a.slam(0.35)]],
  draw: (s) => {
    const t = s.t, one = t > 0.85, two = t > 1.4, x = t < 1.75 ? -17 : lerp(-17, 34, line(t, 1.75, 3.1)), out = t > 3.05; s.lens(1.66); s.camx = 1; room(s);
    pane(s, 4, 26, sky(0, 0.7)); s.art('sill', 60, 34, ['#a9764e', '#6d4632'], (p) => { p.limb(-15, -19, 14, -19, 4, 4, 0); for (const X of [-12, 11]) p.limb(X, -18, X, -13, 2.4, 1.6, 1); }, -31, 0);
    // Four cups. He has never been able to say why he keeps washing four.
    for (let i = 0; i < 4; i++) put(s, 'cup', -7 + i * 7.4, 24.4, { z: 0.86 });
    put(s, 'door', 34, 5); if (t > 2.7) { s.art('dusk', 34, 44, ['#1a2340'], (p) => p.poly([[-10, 0], [-10, -33], [-6.4, -37], [6.4, -37], [10, -33], [10, 0]], 0, { t: 2, soft: true }), 34, 5); }
    if (!one) { s.shine(-37, 26, 10 + s.flicker(), 0.6, [126, 211, 106]); slice(s, 0, -37, 26, 0.6, 0); } if (!two) { s.shine(-26, 26, 10 + s.flicker(3), 0.6, [255, 154, 60]); slice(s, 3, -26, 26, 0.6, 0); }
    if (!out) s.who('wren', x, t < 0.6 ? 'stand' : t < 1.75 ? 'reach' : 'walk', { flip: t < 1.75, item: '', mood: t > 1.0 && t < 1.7 ? { eyes: 'down' } : undefined });
    if (one && !out) { const X = t < 1.75 ? -27 : x + 5; s.shine(X, 12, 13 + s.flicker(), 0.55, [126, 211, 106]); if (two) s.shine(X + 3, 10, 13 + s.flicker(2), 0.6, [255, 154, 60]); }
    const l: Pt3[] = [[4, 32, 40], [out ? 34 : x, 14, 34]]; s.dark(0.46, l, '#140a26'); s.glow(l, 0.4); if (out) s.shine(4, 27, 22, 0.24, [200, 215, 255]);
    s.frame(0.6);
  },
};
// ---------------------------------------------------------------- v3. the wrist
/** Where the floor of the Hollow is gone, and how far. */
const dreamed: Shot = {
  len: 6.9, still: 3.9, air: 'fire', cues: [[4.3, (a) => a.puff()]],
  draw: (s) => {
    const t = s.t, tries = t > 3.5 && t < 4.4; s.lens(2); s.camx = 0; hollow(s, { road: 0, open: true }, 0.5);
    // The first evening after it. Two of them can sleep.
    s.who('wrenthen', -15, 'lie', { y: 9, bare: true, z: 0.8 }); s.who('hale', 30, 'lie', { y: 8, bare: true, z: 0.8 });
    if ((t * 0.4) % 1 < 0.8) s.mark('zzz', -19 + ((t * 0.4) % 1) * 3, 21 + ((t * 0.4) % 1) * 5);
    put(s, 'pit', -17, -4, { shade: 15 }); put(s, 'log', 15, -1, { z: 0.8, shade: 11 });
    s.who('mourne', 13, 'wrist', { flip: true, y: 2, bare: true, mood: tries ? { eyes: 'open', mouth: 'open' } : { eyes: t > 4.7 && t < 5.6 ? 'shut' : 'down' } });
    if (tries) s.mark('...', 12, 31, '#ffb0d0');
    const l: Pt3[] = [[-17, 3, 44 + s.flicker() * 2], [12, 13, 24]]; s.dark(0.6, l, '#0a0418'); s.glow(l, 0.5); s.fire(-17, -0.6, 0.8); s.sparks(-17, 6, 11, 7, 34); s.shine(5, 11, 8 + s.flicker(), 0.4, [255, 130, 60]); emberhand(s, 5.6, 11, 0, { arm: 7, a: 0.55 + s.flicker() * 0.2, flip: true });
    memory(s, 0.08);
  },
};
const ground: Shot = {
  len: 7.5, still: 2.9, song: '', air: 'wind', cues: [[0.56, (a) => a.crack(1.2)], [0.9, (a) => a.crack(0.8)], [1.35, (a) => a.whoosh(1.2)], [2.5, (a) => a.gust(2.4)], [3.52, (a) => a.crack(1)], [3.9, (a) => a.crack(0.7)], [4.96, (a) => { a.thud(1.2); a.heart(1.2); }], [5.9, (a) => a.heart(0.8)]],
  draw: (s) => {
    const t = s.t;
    if (t < 1.42) {
      s.lens(1.5); s.camx = 6; const q = clamp((t - 0.56) / 0.45), down = clamp((t - 0.72) / 0.6); s.shake(q > 0 ? 2.6 : 0, () => { hollow(s); hole(s, 14, 1, ease(t, 0.56, 1)); s.who('wrenthen', -30, q > 0.3 ? 'sad' : 'stand', { mood: q > 0.3 ? WIDE : undefined }); s.who('hale', -12, 'stand', { mood: q > 0.3 ? WIDE : undefined });
        s.g.save(); s.g.beginPath(); s.g.rect(0, 0, s.w, s.Y(-7)); s.g.clip(); s.who('mourne', 14, q > 0.2 ? 'fall' : 'stand', { y: -down * down * 42, bare: down > 0, mood: q > 0.2 ? { eyes: 'wide', mouth: 'open' } : undefined }); s.g.restore(); });
      if (q > 0) for (let i = 0; i < 12; i++) { const a = q * (0.6 + scatter(i, 4) * 0.7), x = 14 + (scatter(i, 2) - 0.5) * 62; s.g.fillStyle = i % 3 ? '#8a3a78' : '#ff8fb4'; const c = 1 + (i % 3); s.g.fillRect(s.X(x), s.Y(3 + Math.sin(a * 2.4) * 15 - a * 8), c, c); }
    } else if (t < 4.92) {
      const f = t - 1.42, y = f * 26 + f * f * 26, cold = ease(t, 2.4, 3), loud = t > 3.5 ? 3.4 : 0.8; s.lens(1.7);
      s.shake(loud, () => { shaft(s, y); s.who('mourne', Math.sin(t * 1.7) * 5, 'fall', { bare: true, y: lerp(38, 12, ease(t, 1.42, 4.9)) + Math.sin(t * 3) * 2, tilt: Math.sin(t * 1.9) * 0.5 - 0.2 + f * 0.16, pivot: 12, n: Math.floor(t * 9), z: lerp(1.2, 0.8, ease(t, 1.42, 4.9)) }); });
      // Cold first. Then the noise.
      s.tint('#4f7ac8', cold * 0.3); for (let i = 0; i < 34; i++) { const q = (t * (1.1 + scatter(i, 3) * 1.2) + scatter(i, 5)) % 1; s.g.globalAlpha = 0.25 + cold * 0.5; s.g.fillStyle = i % 3 ? '#cfe6ff' : '#ff8fb4'; s.g.fillRect(Math.round(scatter(i, 7) * s.w), Math.round((1 - q) * (s.tall ? s.low + 20 : s.h)), 1, 5 + (i % 4) * 3); } s.g.globalAlpha = 1;
    } else { const q = clamp((t - 4.92) / 0.13); s.shake(t < 5.4 ? 4 * (1 - (t - 4.92) / 0.5) : 0, () => hands(s, { near: q, sway: Math.sin(t * 3) * 2, zoom: t > 5.92 })); if (!s.calm && t < 5.02) s.tint('#ffe9f4', 0.7 - (t - 4.92) * 7); }
    s.frame(0.6);
  },
};
const exactly: Shot = {
  len: 8.5, still: 5.4, song: '', cues: [[0.2, (a) => a.heart(0.8)], [1.9, (a) => a.heart(0.8)], [2.8, (a) => a.fading(1.2)], [4.2, (a) => a.sizzle(1.2, 0.5)], [5.8, (a) => { a.whoosh(1.2); a.heart(1.1); }], [6.8, (a) => a.bloom()]],
  draw: (s) => {
    const t = s.t, warm = ease(t, 2.6, 3.7), burn = ease(t, 4.1, 4.8), pull = ease(t, 5.75, 7), light = ease(t, 6.5, 7.9);
    hands(s, { near: 1, warm: 0.12 + warm * 0.88, burn, zoom: t > 4.1, sway: Math.sin(t * (3 - warm * 1.6)) * (2.4 - warm * 1.4) - pull * 4, up: pull * 58 });
    // Up, to wherever there is light.
    if (light > 0) { s.lens(1.6); s.shine(s.camx, s.room * 1.05, 40 + light * 70, light * 0.95, [255, 236, 206]); s.sparks(0, 0, 18, 40, 80, ['#fff6d8', '#ffd9a0', '#ff9a3c']); }
    s.frame(0.6);
  },
};
/** Where she is by now does not matter much. How she stands does. */
const stillHeld: Shot = {
  len: 9.5, still: 7.4, air: 'wind', cues: [[0.4, (a) => a.thud(0.4)], [1.25, (a) => a.gust(1.4)], [3, (a) => a.gust(1.6)], [4.6, (a) => a.gust(1.6)], [7.7, (a) => a.heart(0.5)]],
  draw: (s) => {
    const t = s.t, gone = ease(t, 1, 2.5), later = t > 2.95, where = t < 2.95 ? 0 : t < 4.2 ? 1 : t < 5.45 ? 2 : 3; s.lens(later ? 2 : 1.6); s.camx = later ? 0 : 2;
    if (where) s.set((['', 'span', 'cinder2', 'span2'] as const)[where]); else hollow(s, { road: 0 });
    if (!later) {
      hole(s, 22, -1, 1); s.who('mourne', -6, t < 0.9 ? 'held' : 'kneel', { mood: t < 0.9 ? undefined : { eyes: t < 2.2 ? 'wide' : 'down' }, n: 0 });
      // Somebody was here. It is still warm.
      emberhand(s, 1, t < 0.9 ? 18.4 : lerp(18.4, 13, ease(t, 0.9, 1.4)), gone, { a: 1 }); s.shine(2, 18, 15, (1 - gone) * 0.6, [255, 130, 60]);
    } else {
      s.who('mourne', 0, 'kept', { mood: t > 6.7 ? { eyes: t > 8.3 ? 'shut' : 'down' } : undefined }); if (where === 1) s.drift(60, ['#ffffff', '#dfe8ff'], 0.16); else if (where === 2) s.embers(30); else s.drift(40, ['#a9b7e8', '#ffffff'], 0.1);
      const a = 0.62 + 0.28 * Math.sin(t * 2.1); s.shine(11, 11.6, 13 + s.flicker(), 0.42 + ease(t, 6.7, 7.6) * 0.3, [255, 130, 60]); emberhand(s, 11.4, 11.4, 0, { arm: 8, a });
      if (where === 3) s.dark(0.3, [[8, 14, 34]], '#0a0622');
    }
    for (const a of [2.95, 4.2, 5.45]) cutTo(s, t, a, 0.12); memory(s, 0.06);
  },
};

// ---------------------------------------------------------------- v4. a tidy sort of despair
const tenDays: Shot = {
  len: 8.9, still: 7.4, song: '', air: 'fire', cues: [[0.1, (a) => a.flare()], [1.2, (a) => a.flare()], [2.3, (a) => a.flare()], [3.5, (a) => a.gust(2.6)], [4.9, (a) => a.steps(6, 0.44, 0.7)], [6.72, (a) => a.sizzle(1.1, 0.7)]],
  draw: (s) => {
    const t = s.t, ash = ease(t, 3.25, 4), day = t < 3.3 ? 0.5 + 0.5 * Math.sin(t * 19) : 1; s.lens(1.2); s.set('cinder2', { road: 6, open: true, hills: false });
    // Ten days and ten nights. The smoke made very little difference.
    redsky(s, (0.72 + 0.28 * Math.sin(t * 5)) * (1 - ash)); s.tint(day > 0.5 ? '#d8a07a' : '#14081c', t < 3.3 ? 0.16 : 0); if (ash > 0) s.tint('#a39aa6', ash * 0.62);
    skyline(s, 0.9 * (1 - ash), { z: 0.86, lit: false, ruin: ash > 0.5, col: ash > 0.5 ? '#463a44' : '#1c0d18' }); if (t < 3.6) s.embers(46, undefined, 2.2); else s.drift(70, ['#e4dfe6', '#b6aeba', '#8f8794'], 0.07, 14);
    if (t > 4.3) {
      const q = ease(t, 4.3, 7), walk = t < 7, z = lerp(0.5, 1.5, q), x = lerp(16, 0, q), y = lerp(15, -3, q), hot = ease(t, 6.45, 7.1); s.burned(x, walk ? 'walk' : 'stand', { z, y, n: walk ? Math.floor(t * 5) : 0 });
      const [hx, hy] = s.hand('you', x, 'stand', { z, y }); if (hot > 0) { s.shine(hx, hy, 13 * hot + s.flicker(), 0.85 * hot, [255, 120, 50]); s.shine(hx, hy, 5 * hot, hot, [255, 230, 160]); s.sparks(hx, hy, 8, 5, 20); }
      if (t < 6.4) s.tint('#a39aa6', 0.4 * (1 - q));
    }
    s.frame(0.7);
  },
};
/** One hand, one heartbeat, one city: written in what was left of the fire. */
const SUM = {
  hand: ['...#.#....', '..#.#.#.#.', '..#.#.#.#.', '..#.#.#.#.', '#.#.#.#.#.', '#.#.....#.', '.##.....#.', '..#.....#.', '...#...#..', '...#####..'],
  beat: ['..........', '.##...##..', '#..#.#..#.', '#...#...#.', '#.......#.', '.#.....#..', '..#...#...', '...#.#....', '....#.....', '..........'],
  city: ['.....#....', '.#..###...', '###.#.#.#.', '#.#.#.####', '#.#.#.##.#', '#.###.##.#', '#.#.#.##.#', '#.#.#.##.#', '#.#.#.##.#', '##########'],
};
function sum(s: Stage, kind: keyof typeof SUM, x: number, y: number, a: number, blown = 0): void {
  if (a <= 0 || blown >= 1) return;
  const g = s.g, z = Math.max(3, Math.round(s.k * 1.7)), X = s.X(x) - 5 * z, Y = s.Y(y) - 5 * z; let n = 0;
  s.shine(x, y, 15, 0.3 * a * (1 - blown), [255, 120, 50]);
  SUM[kind].forEach((r, j) => { for (let i = 0; i < 10; i++) if (r[i] === '#') { n++; const on = clamp(a * 2 - scatter(n, 3)), hot = 0.5 + 0.5 * Math.sin(s.t * 4 + n * 1.3), off = clamp(blown * 1.8 - scatter(n, 8) * 0.8); if (on <= 0 || off >= 1) continue; g.globalAlpha = on * (1 - off); g.fillStyle = hot > 0.7 ? '#ffe08a' : hot > 0.3 ? '#ff9a3c' : '#d8502a'; g.fillRect(Math.round(X + i * z + off * 26), Math.round(Y + j * z - off * (10 + scatter(n, 9) * 26)), z - 1, z - 1); } }); g.globalAlpha = 1;
}
const allNight: Shot = {
  len: 9.8, still: 5.9, air: 'fire', cues: [[2.9, (a) => a.sizzle(0.4, 0.6)], [4.02, (a) => { a.sizzle(0.4, 0.6); a.heart(0.6); }], [5.2, (a) => a.sizzle(0.5, 0.7)], [6.35, (a) => a.puff()], [6.95, (a) => a.sizzle(0.5, 0.7)], [7.85, (a) => a.puff()], [8.3, (a) => a.sizzle(0.5, 0.7)]],
  draw: (s) => {
    const t = s.t, y = s.tall ? 46 : 38; s.lens(1.5); s.camx = 0; s.set('pyre2', { road: 0 });
    put(s, 'pyre', 26, 0, { shade: 24 }); s.fire(26, 11, 0.9, true); s.burned(-14, 'sit', { y: 0.6, n: Math.floor(t * 0.7) }); put(s, 'log', -16, -1, { z: 0.7 });
    const l: Pt3[] = [[26, 15, 40 + s.flicker() * 2], [-14, 12, 22]]; s.dark(0.74, l, '#0a0618'); s.glow(l, 0.4, [220, 200, 255]); s.fire(26, 11, 0.9, true);
    for (const [k, x, a] of [['hand', -29, 2.86], ['beat', 0, 3.98], ['city', 29, 5.18]] as const) { if (t < 6.95) sum(s, k, x, y, line(t, a, a + 0.4), ease(t, 6.3, 6.9)); else if (t < 8.35) sum(s, k, x, y, line(t, 6.95, 7.3), ease(t, 7.8, 8.3)); else sum(s, k, x, y, line(t, 8.35, 8.7)); }
    s.frame(0.7);
  },
};
const forgive: Shot = {
  len: 9.9, still: 6.9, air: 'fire', cues: [[0.2, (a) => a.scratch(6)], [3.1, (a) => a.paper()], [7.86, (a) => { a.flare(); a.sizzle(1.2, 1); }]],
  draw: (s) => {
    const t = s.t, over = ease(t, 5.7, 6.9), lit = ease(t, 7.8, 9.2); s.lens(1.85); s.camx = 1; s.set('pyre', { road: 0 }); s.tint('#2a1830', 0.3);
    // Whoever followed them all the way out here is still waiting to be told where they are going.
    for (const [b, x, y] of [['toastoad', -21, 6], ['ashling', -33, 3], ['wickmouse', -24, -3]] as const) s.beast(b, x, { y, z: 0.62, pace: 2 });
    put(s, 'pyre', 27, 0, { shade: 24 }); s.fire(27, 11, 1.05 + lit * 0.9, true);
    s.burned(-3, over > 0 ? 'reach' : 'hold', { n: 0 }); const x = lerp(5.4, 11.6, over), y = lerp(11, 14.5, over), w = 11, h = 13, g = s.g, X = s.X(x), Y = s.Y(y + h), W = Math.round(w * s.k), H = Math.round(h * s.k), left = Math.round(H * (1 - lit));
    if (left > 0) { g.fillStyle = '#2a1a22'; g.fillRect(X - 1, Y - 1, W + 2, left + 2); g.fillStyle = '#f0e2c0'; g.fillRect(X, Y, W, left); g.save(); g.beginPath(); g.rect(X, Y, W, left); g.clip(); for (let i = 0; i < 3; i++) scrawl(g, X + 2, Y + Math.round(H * (0.2 + i * 0.16)), W - 4, 5, 60 + i, clamp((t - 0.1) * 0.9 - i)); g.fillStyle = '#8d2430'; g.fillRect(X + 3, Y + Math.round(H * 0.72), Math.round((W - 6) * clamp((t - 2) / 0.8)), 2); g.restore(); }
    if (lit > 0 && lit < 1) { for (let i = 0; i < W; i += 2) { g.fillStyle = i % 4 ? '#ffb347' : '#fff0b8'; g.fillRect(X + i, Y + left - 1 + Math.round(Math.sin(i + t * 14)), 2, 2); } s.fire(x + w / 2, y + h * lit - 1, 0.5 + lit * 0.4); s.sparks(x + 5, y + 8, 14, 9, 40); }
    const l: Pt3[] = [[27, 16, 44 + s.flicker() * 2], [2, 14, 30]]; s.dark(0.5, l, '#140a22'); s.glow(l, 0.4, [230, 214, 255]); s.fire(27, 11, 1.05 + lit * 0.9, true);
    s.frame(0.7);
  },
};
/** Three places next to each other, each with somebody in the middle of a sentence. */
const breath: Shot = {
  len: 10.4, still: 7.1, song: '', cues: [[0.72, (a) => { a.flare(); a.gust(1.4); }], [2.2, (a) => a.whoosh(0.5)], [6.24, (a) => a.fading(1.6)], [8.6, (a) => a.heart(0.4)]],
  draw: (s) => {
    const t = s.t, g = s.g;
    if (t < 2.1) { s.lens(1.85); s.camx = 27; s.set('pyre', { road: 0 }); s.tint('#2a1830', 0.3); const q = t < 0.72 ? 0 : Math.exp(-(t - 0.72) * 1.2); put(s, 'pyre', 27, 0, { shade: 24 }); const l: Pt3[] = [[27, 18, 44 + q * 40]]; s.dark(0.6, l, '#140a22'); s.fire(27, 11, 1.2 + q * 3.4, true); s.sparks(27, 20, 26, 12, 70, ['#ffffff', '#d9cfd6', '#8f7d92']); if (!s.calm && t > 0.72) s.tint('#f4f1ff', q * 0.4); s.frame(0.7); cutTo(s, t, 2.1, 0.12); return; }
    const stop = t > 6.24, look = t > 7.55, n = Math.floor(t * 6), W = s.w / 3, bot = s.tall ? s.low + 30 : s.h;
    ([['wrenthen', 'rot', 'munch'], ['hale', 'reach', 'point'], ['mourne', 'span', 'hold']] as const).forEach(([who, where, act], i) => {
      const q = ease(t, 2.1 + i * 0.16, 2.6 + i * 0.16); if (q <= 0) return;
      g.save(); g.beginPath(); g.rect(Math.round(i * W) + 1, 0, Math.round(W) - 2, bot * q); g.clip();
      s.lens(s.tall ? 1.9 : 2); s.camx = -((i + 0.5) * W - s.cx) / s.k; s.set(where);
      s.who(who, look ? -5 : -4, stop ? 'stand' : act, { item: act === 'munch' && !stop ? 'half' : act === 'hold' && !stop ? 'cup' : '', n: stop ? 0 : n, mood: look ? { eyes: 'down' } : stop ? { eyes: 'wide', mouth: 'open' } : { mouth: (n + i) % 2 ? 'open' : undefined } });
      if (stop && t < 7.7) s.mark('...', -4, 32); if (look) { s.shine(9, 1, 9, 0.24 * (1 - ease(t, 8.6, 9.9)), [255, 130, 60]); s.sparks(9, 0, Math.round(5 * (1 - ease(t, 8.4, 9.8))), 3, 14); }
      s.tint('#5f78b8', ease(t, 6.24, 7.4) * 0.3); g.restore(); if (q < 1) return;
    });
    s.camx = 0; g.fillStyle = '#120818'; for (const i of [1, 2]) g.fillRect(Math.round(i * W) - 1, 0, 3, bot); s.frame(0.5); s.fade(ease(t, 9.5, 10.4)); cutTo(s, t, 2.1, 0.12);
  },
};
// ---------------------------------------------------------------- v5. one heartbeat
/** The heart of the world, small enough to stand round. */
function core(s: Stage, y: number, p: number, col: readonly [number, number, number] = [255, 196, 92]): void {
  s.shine(0, y, 24 + p * 9, 0.55 + p * 0.3, col as [number, number, number]); s.shine(0, y, 11 + p * 4, 0.9, [255, 240, 200]);
  s.art('core', 40, 38, ['#e88a2c', '#ffd77a', '#fff6d8'], (q) => { q.ell(0, -13, 11, 10.6, 0); q.ell(-5.6, -19, 7.4, 7, 0, { soft: true }); q.ell(6, -18.6, 6.8, 6.6, 0, { soft: true, d: 1 }); q.ell(1, -14, 6.6, 6.4, 1, { soft: true, t: 4 }); q.ell(1.6, -14.6, 3.4, 3.4, 2, { soft: true, t: 4 }); }, 0, y - 9, { z: 0.66 });
}
const ROUND = [['wrenthen', -41, 0], ['hale', -17, 1], ['mourne', 17, 2], ['four', 41, 3]] as const;
export const TONES = [[126, 211, 106], [79, 195, 240], [185, 140, 255], [255, 154, 60]] as const;
const limps: Shot = {
  len: 7.5, still: 4.5, song: '', cues: [[0.5, (a) => { a.heart(1); a.beatnote(0); }], [1.4, (a) => { a.heart(1); a.beatnote(1); }], [2.3, (a) => { a.heart(1); a.beatnote(2); }], [3.2, (a) => { a.heart(1); a.beatnote(3); }], [4.9, (a) => a.heart(0.9)], [5.8, (a) => a.heart(0.8)], [6.25, (a) => a.heart(0.4)], [6.75, (a) => a.crack(0.4)]],
  draw: (s) => {
    const t = s.t, y = s.tall ? 39 : 37, at = [0.5, 1.4, 2.3, 3.2, 4.9, 5.8, 6.25], now = at.reduce((n, a, i) => (t >= a ? i : n), -1), p = now < 0 ? 0 : Math.exp(-(t - at[now]) * 3.4), off = t > 5.9; s.lens(1.62); s.camx = 0;
    s.shake(off && t > 6.7 ? 1.4 : 0, () => {
      hollow(s, { road: 0 }, 0.36); core(s, y - (off ? Math.sin(t * 13) * 0.7 : 0), p, now >= 0 && now < 4 ? TONES[now] : undefined);
      // Each of them holds a quarter of it.
      ROUND.forEach(([w, x, i]) => { const mine = now === i || now === 4, b = mine ? p : 0, lit = t > at[i] ? 0.28 : 0; for (let j = 0; j < 17; j++) { const q = j / 17, c = TONES[i]; s.g.globalAlpha = clamp(lit + b * 0.8 - (off ? 0.2 + 0.2 * Math.sin(t * 21 + j) : 0)); s.g.fillStyle = `rgb(${c})`; if ((j + Math.floor(t * 12)) % 3) s.g.fillRect(s.X(lerp(x + (x < 0 ? 6 : -6), 0, q)), s.Y(lerp(14, y, q) + Math.sin(q * Math.PI) * 3), 2, 2); } s.g.globalAlpha = 1; if (lit) s.shine(x + (x < 0 ? 6 : -6), 11, 9 + b * 8, 0.35 + b * 0.5, c3(i)); s.who(w, x, 'hold', { flip: x > 0, n: off ? 1 : 0, mood: off ? WIDE : undefined }); });
      if (off) s.mark('?', -17, 33);
    });
    memory(s, 0.06);
  },
};
const c3 = (i: number): [number, number, number] => [...TONES[i]] as [number, number, number];
/** The one with the fire has it by the hand. */
const EDGE = 6;
export const gave: Shot = {
  len: 7.8, still: 5.6, song: '', air: 'wind', cues: [[0.6, (a) => a.crack(1.3)], [0.95, (a) => a.crack(1)], [1.4, (a) => a.whoosh(1.2)], [2.4, (a) => a.steps(5, 0.17)], [3.45, (a) => a.thud(0.6)], [4.6, (a) => { a.flare(); a.beatnote(3); }], [5.6, (a) => a.flare()]],
  draw: (s) => {
    const t = s.t, q = clamp((t - 0.6) / 0.5), down = clamp((t - 0.95) / 0.7), run = t > 2.3 && t < 3.4, x = lerp(48, 27, ease(t, 2.3, 3.4)), near = ease(t, 3.3, 4.6); s.lens(lerp(1.5, 2.05, near)); s.camx = lerp(4, 16, near);
    s.shake(q > 0 && t < 2 ? 3 * (1 - (t - 0.6) / 1.6) : 0, () => {
      hollow(s, { road: 0 }, 0.4); hole(s, EDGE, 1, ease(t, 0.6, 1.1));
      s.who('wrenthen', -40, 'stand', { mood: q > 0 ? { eyes: 'wide', mouth: 'open' } : undefined }); s.who('hale', -29, t > 1.4 ? 'point' : 'stand', { mood: q > 0 ? { eyes: 'wide', mouth: 'open' } : undefined });
      if (down < 1) { s.g.save(); s.g.beginPath(); s.g.rect(0, 0, s.w, s.Y(-7)); s.g.clip(); s.who('mourne', EDGE, q > 0.3 ? 'fall' : 'stand', { y: -down * down * 40, bare: down > 0, mood: q > 0.3 ? { eyes: 'wide', mouth: 'open' } : undefined, flip: q < 0.3 }); s.g.restore(); }
      // All the fire there is, and it holds on.
      const b = Math.sin(t * 6) * 0.5; s.shine(x + 11, 12, 24 + near * 10 + s.flicker() * 2, 0.6, [255, 140, 50]);
      if (t > 3.4) { s.burned(x, 'catch', { flip: true, y: 0.6, n: 0 }); } else s.burned(x, run ? 'run' : 'stand', { flip: true, n: run ? Math.floor(t * 11) : 0 });
      runaway(s, x + (t > 3.4 ? 13 : 10), b > 0.3 ? 0.6 : 0, 0.92, true);
    });
    if (q > 0 && t < 2.2) for (let i = 0; i < 14; i++) { const a = clamp((t - 0.6) / 1.5) * (0.7 + scatter(i, 4) * 0.6), X = EDGE + (scatter(i, 2) - 0.5) * 70; s.g.fillStyle = i % 3 ? '#8a3a78' : '#ff8fb4'; const c = 1 + (i % 3); s.g.fillRect(s.X(X), s.Y(3 + Math.sin(a * 2.6) * 18 - a * 8), c, c); }
    s.sparks(x + 12, 14, 12, 7, 40); memory(s, 0.06);
  },
};
/** There is nothing to time here. It only takes somebody who does it. */
const LET = 5.1;
const letGo: Shot = {
  len: 9.6, still: 6.4, song: '',
  asks: { hint: 'Hold and release, or tap', from: 1.9, right: (s) => s.t > 1.2, how: () => 1, sound: (a) => { a.whoosh(1.3); a.thud(1.1); a.heart(1.3); a.flare(); a.scamper(10); }, till: LET, rest: 4.6 },
  cues: [[0.35, (a) => a.heart(0.8)], [1.5, (a) => a.heart(0.9)], [2.6, (a) => a.heart(1)], [3.7, (a) => a.heart(1.1)], [4.6, (a) => a.heart(1.2)]],
  draw: (s) => {
    const t = s.t, done = s.hit >= 0, a = done ? t - s.hit : 0;
    if (a < 2.1) {
      // One hand reaches, the other one still has the whole world in it.
      const near = done ? clamp(0.5 + a / 0.14 * 0.5) : 0.5 + Math.sin(t * 2.1) * 0.03, slip = done ? 0 : line(t, 0, LET) * 16, bright = done ? Math.max(0, 1 - a * 1.6) : 1;
      s.shake(done ? 4 * Math.exp(-a * 5) : 0.6 + line(t, 2, LET), () => hands(s, { near, sway: done ? Math.sin(t * 2.4) * 1.4 : Math.sin(t * 5) * 1.2, up: -slip * (done ? 0 : 1), warm: done ? ease(a, 0.1, 0.8) * 0.9 : 0.14, burn: done ? ease(a, 0.2, 0.7) : 0, zoom: done && a > 0.75 }));
      s.lens(1.6); s.camx = 0; const X = s.half - 6, Y = s.tall ? 78 : 58; if (bright > 0) { s.shine(X, Y, 50 + s.flicker() * 3, 0.75 * bright, [255, 140, 50]); s.shine(X, Y, 26 + s.flicker() * 2, 0.85 * bright, [255, 220, 130]); s.sparks(X, Y - 10, 16, 14, 40); }
      if (done && !s.calm && a < 0.12) s.tint('#fff1d2', 0.8 - a * 6.6);
    } else {
      // It runs. Once, it looks as if it is going to turn round.
      const b = a - 2.1, look = b > 0.75 && b < 1.15, x = b < 0.75 ? lerp(24, 44, b / 0.75) : look ? 44 : 44 + (b - 1.15) * 46; s.lens(1.62); s.camx = 12; hollow(s, { road: 0 }, 0.5); hole(s, EDGE - 6, 1, 1);
      s.g.save(); s.g.beginPath(); s.g.rect(0, 0, s.w, s.Y(-6)); s.g.clip(); s.who('mourne', -3, 'held', { y: -13, bare: true, mood: { eyes: 'up' } }); s.g.restore(); s.burned(20, 'catch', { flip: true, y: 0.6, n: 0 });
      const l: Pt3[] = [[x, 9, 34 + s.flicker() * 2], [8, 6, 20]]; s.dark(0.6, l, '#0a0418'); s.glow(l, 0.5); if (x < s.half + 40) runaway(s, x, 0, 0.92, look); s.shine(7, 5, 13, 0.5, [255, 130, 60]); cutTo(s, a, 2.1, 0.1);
    }
    memory(s, 0.05);
  },
};
const leapt: Shot = {
  len: 5.6, still: 3.1, song: '', cues: [[1.4, (a) => a.scamper(9)], [2.1, (a) => a.flare()], [2.55, (a) => { a.flare(); a.knell(0.5); }], [2.9, (a) => a.flare()], [3.3, (a) => a.flare()], [3.7, (a) => a.gust(1.6)]],
  draw: (s) => {
    const t = s.t, x = lerp(-96, 104, line(t, 1.05, 3.05)), hot = (at: number): number => clamp((x - at) / 26); s.lens(1.06); s.camx = 0;
    const l = street(s, { land: 'cinder2', lit: 7, far: '#4a2434', mist: 0.5 }); const red = ease(t, 2.3, 4.2); redsky(s, 0); s.tint('#d8401f', red * 0.2);
    // It runs home, and it does not know which one that is any more, so it tries every hearth.
    for (const at of [-109, -58, 0, 57, 112]) { const h = hot(at); if (h <= 0) continue; for (const [dx, y, z] of [[-9, 21, 1.1], [8, 24, 1.3], [-2, 43, 1.7], [11, 55, 1.3]] as const) { const f = clamp(h * 1.6 - (y - 20) / 60); if (f > 0) { s.shine(at + dx, y + 5, 13 * f, 0.5, [255, 120, 40]); s.fire(at + dx, y, z * f * (1 + Math.max(0, 1 - h) * 0.8)); } } l.push([at, 34, 46 * h]); }
    l.push([x, 8, 26]); s.dark(0.62 - red * 0.2, l, '#0c0618'); s.glow(l, 0.5); for (const at of [-58, 0, 57]) { const h = hot(at); if (h > 0) { s.fire(at - 9, 21, 1.1 * h); s.fire(at + 9, 26, 1.3 * h); s.sparks(at, 50, 10, 16, 50); } }
    if (t > 1 && x < 100) { for (let i = 1; i < 9; i++) { s.g.fillStyle = i < 3 ? '#ffd34f' : i < 6 ? '#ff8a2a' : '#c9482c'; s.g.globalAlpha = 1 - i / 9; s.g.fillRect(s.X(x - i * 4), s.Y(5 + Math.sin(i * 1.7 + t * 20) * 2.4), 2, 2); } s.g.globalAlpha = 1; runaway(s, x, 0, 0.8); }
    s.embers(Math.round(red * 50), undefined, 2); s.frame(0.7); s.fade(ease(t, 4.8, 5.6));
  },
};
/** One, two, three, and then the one that had been missing all this time. */
const YOU = [1.95, 1.95 + 60 / 66, 1.95 + 120 / 66, 1.95 + 180 / 66];
const itWasYou: Shot = {
  len: 9.6, still: 6.6, song: '', cues: [[0.02, (a) => a.sizzle(1, 0.8)], [YOU[0], (a) => a.heart(1)], [YOU[1], (a) => a.heart(1)], [YOU[2], (a) => a.heart(1)], [YOU[3], (a) => { a.heart(1.4); a.rhyme(4); }], [YOU[3] + 0.9, (a) => a.bloom()]],
  draw: (s) => {
    const t = s.t, b = t - YOU[3], back = s.known ? 1 : ease(b, 0, 1.25), warm = ease(b, 0.3, 2.4), take = ease(b, 1.5, 2.3); s.lens(lerp(1.72, 2.1, ease(t, 0, 7))); s.camx = lerp(-3, 0, ease(t, 0, 5));
    hollow(s, { road: 0 }, 0.5 - warm * 0.2); const n = YOU.filter((a) => t >= a).length;
    s.who('hale', -29, b > 1 ? 'palm' : 'stand', { mood: b > 0.2 && b < 1 ? { eyes: 'wide', mouth: 'open' } : undefined }); s.who('mourne', lerp(-13, -9, take), take > 0.1 ? 'hold' : 'stand', { mood: b > 0.2 ? { eyes: take > 0.6 ? 'open' : 'wide', mouth: take > 0.7 ? 'smile' : undefined } : undefined });
    const l: Pt3[] = [[8, 14, 26 + warm * 26 + (n && t < YOU[3] ? 8 * Math.exp(-(t - YOU[n - 1]) * 3) : 0)], [-14, 14, 22 + warm * 16]]; s.dark(0.62 - warm * 0.4, l, '#0a0418');
    s.burned(10, take > 0.1 ? 'hold' : b > 0.2 ? 'stand' : 'back', { back, flip: true, n: 0, bare: true, mood: { eyes: b > 1.1 ? 'open' : 'shut', mouth: take > 0.8 ? 'smile' : undefined } }); s.glow(l, 0.2 + warm * 0.3);
    for (let i = 0; i < n; i++) { const a = t - YOU[i]; if (a < 1.3) { const col = ['#7ed36a', '#4fc3f0', '#b98cff', '#ffb03f'][i]; s.ring(10, 13, 9 + a * (i === 3 ? 78 : 46), a / 1.3, col, 2); if (i === 3) s.ring(10, 13, 5 + a * 60, a / 1.1, '#fff1d2', 2); } }
    if (b > 0 && b < 1.6) s.sparks(10, 4 + back * 22, 26, 12, 34); if (take > 0.5) s.shine(0.5, 10.4, 12 + s.flicker(), 0.55, [255, 170, 90]);
    s.frame(0.55);
  },
};

export const OLD: Record<string, readonly Shot[]> = {
  v0: [smelled, stole, paid, faces],
  v1: [summer, tide, bloom, fire],
  v2: [wrote, three, large, lookFor],
  v3: [dreamed, ground, exactly, stillHeld],
  v4: [tenDays, allNight, forgive, breath],
  v5: [limps, gave, letGo, leapt, itWasYou],
};
