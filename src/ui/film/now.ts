import { Pix, ramp } from '../pixel';
import { bell, blob, bubble, close, cutTo, gleam, heaven, hours, leaf, pane, pen, rampart, room, runaway, scrawl, SEA, sky, street, water } from './places';
import { house, put } from './props';
import type { Shot } from './shots';
import { clamp, ease, lerp, line, scatter, type Pt3, type Stage } from './stage';

/** What the world looks like when you come back up: four times the same evening, and it depends on you which. Nothing here is a memory, so nothing has turned yellow. */
const SMILE = { mouth: 'smile' } as const, GLAD = { eyes: 'shut', mouth: 'smile' } as const, WIDE = { eyes: 'wide' } as const, DOWN = { eyes: 'down' } as const, SHUT = { eyes: 'shut' } as const;
/** For as long as this lasts, no later than that: the wind stops, and the leaves with it. */
function frozen(s: Stage, at: number, draw: () => void): void { const t = s.t; s.t = Math.min(t, at); draw(); s.t = t; }

// ---------------------------------------------------------------- w1. everything in its place
const sameBreath: Shot = {
  len: 9.5, still: 7.7, song: '', cues: [[4.56, (a) => { a.flare(); a.knell(0.35); }], [7, (a) => a.clack(0.3)]],
  draw: (s) => {
    const t = s.t, on = t > 4.58, near = t > 5.75; s.lens(near ? 1.9 : 1.2); s.camx = near ? lerp(-13, -17, ease(t, 5.75, 9)) : lerp(4, 0, line(t, 0, 5.75));
    const l = street(s, { land: 'cinder2', lit: on ? 7 : 0, bakery: false, far: '#2a2440', mist: 0.5 }); put(s, on ? 'lamp' : 'lampout', -31, 1, { shade: 5 }); if (on) l.push([-31, 46, 34]);
    // Four hundred and twelve of them. It used to take her until midnight.
    s.who('edda', -14, t > 6.9 ? 'sad' : t > 4.7 ? 'ask' : 'hold', { flip: true, item: 'ladder', n: t > 6.9 ? Math.floor(t) : 0, mood: t < 4.7 ? { eyes: 'up' } : t < 6.9 ? WIDE : undefined });
    s.dark(on ? 0.5 : 0.66, l, '#0a0818'); s.glow(l, on ? 0.5 : 0); if (on && t < 5) s.tint('#ffe0a0', 0.4 * (1 - (t - 4.58) / 0.42)); if (t > 7.2) s.mark('...', -14, 34);
    cutTo(s, t, 5.75, 0.09); s.frame(0.7);
  },
};
const quiet: Shot = {
  len: 9.8, still: 7.8, song: '',
  draw: (s) => {
    const t = s.t, g = s.g;
    if (t < 2.55) { s.lens(1.24); s.camx = 0; s.set('home', { road: 6 }); s.tint('#e8c08a', 0.12); put(s, 'gate', 0, 4); put(s, 'doors', 0, 4); const q = clamp((t - 0.3) / 2); g.fillStyle = '#c98a3a'; if (q < 1) g.fillRect(s.X(26 - q * 34 + Math.sin(q * 9) * 5), s.Y(46 - q * 44), 4, 3); else g.fillRect(s.X(-8), s.Y(2), 4, 3); }
    else if (t < 5.65) { s.lens(1.3); s.camx = lerp(-62, 62, line(t, 2.55, 5.65)); s.set('cinder', { road: 12 }); s.tint('#e8c08a', 0.14); for (let i = -3; i <= 3; i++) put(s, 'fence', i * 46, s.rim - 2, { z: 0.8 }); for (const x of [-84, 0, 84]) put(s, 'lamp', x, -1, { shade: 5 }); }
    else { s.lens(1.24); s.camx = 0; s.set('reach', { hills: false, open: true, road: 0 }); frozen(s, 6, () => { water(s, s.rim + 6, SEA.still, { calm: 1 }); }); g.fillStyle = '#eef6f2'; g.globalAlpha = 0.5; g.fillRect(0, s.Y(s.rim + 6), s.w, 1); g.globalAlpha = 1; rampart(s, -16, 28); s.tint('#e8c08a', 0.1); }
    cutTo(s, t, 2.55, 0.12); cutTo(s, t, 5.65, 0.12); s.frame(0.7);
  },
};
/** The post of the door from close by. The line that is drawn now, 0 to 1, comes `up` higher than the last one. */
function marks(s: Stage, q: number, up: number): void {
  const g = s.g, W = Math.round(s.w * 0.72), X = Math.round((s.w - W) / 2), mid = Math.round(s.tall ? s.low * 0.46 : s.h * 0.42), row = Math.round(s.tall ? 23 : 19);
  g.drawImage(s.keep('grain', s.w, s.h, (c, w, h) => { c.fillStyle = '#4a2c24'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a5a3a'; c.fillRect(X, 0, W, h); c.fillStyle = '#a9764e'; c.fillRect(X, 0, 3, h); c.fillStyle = '#6d4632'; c.fillRect(X + W - 5, 0, 5, h); for (let i = 0; i < 40; i++) { const x = X + 5 + scatter(i, 71) * (W - 14), y = scatter(i, 72) * h; c.fillStyle = i % 3 ? '#7c5034' : '#96633f'; c.fillRect(Math.round(x), Math.round(y), i % 7 ? 1 : 2, Math.round(20 + scatter(i, 73) * 70)); } }), 0, 0);
  const x = X + Math.round(W * 0.2), far = Math.round(W * 0.42);
  for (let i = 0; i < 5; i++) { const y = mid + i * row, w = i ? far - i * 5 : far; g.fillStyle = '#3a2018'; g.fillRect(x, y, w, 2); g.fillStyle = '#d9b48a'; g.fillRect(x, y + 2, w, 1); g.fillStyle = '#3a2018'; for (let j = 0; j < 6; j++) if (scatter(i * 7 + j, 74) > 0.25) g.fillRect(x + w + 8 + j * 4, y - 3 + Math.round(scatter(i * 9 + j, 75) * 3), 2, 5); }
  const y = mid - Math.round(up * row), d = Math.round(far * 1.08 * q); if (q > 0) { g.fillStyle = '#1b0b16'; g.fillRect(x - 2, y - 1, d, 4); }
  const p = s.keep('pencil', 54, 66, (c, w, h) => { const b = new Pix(w, h, ['#c9803c', '#f0d2a4', '#2a1620', '#d9a37c'].map(ramp)); b.limb(4, 6, 12, 15, 1.4, 7, 1); b.limb(3, 4.6, 5, 7, 1.2, 2.6, 2); b.limb(12, 15, 34, 41, 7.4, 7.4, 0); b.limb(26, 46, 56, 70, 22, 26, 3); b.limb(20, 34, 32, 44, 8, 9, 3); b.limb(29, 27, 38, 40, 7.4, 9, 3); c.drawImage(b.bake(), 0, 0); }); g.drawImage(p, x - 2 + d, y - 3 + (q <= 0 || q >= 1 ? 6 : 0));
  s.frame(0.7);
}
const sameMark: Shot = {
  len: 11, still: 6, song: 'last1', cues: [[0.9, (a) => a.steps(2, 0.3, 0.5)], [2.62, (a) => a.scratch(3, 0.08, 0.7)], [3.9, (a) => a.scratch(9, 0.1)]],
  draw: (s) => {
    const t = s.t;
    if (t > 3.35 && t < 6.35) marks(s, line(t, 3.8, 5.1), 0);
    else {
      const back = ease(t, 0.4, 1.5); s.lens(1.9); s.camx = 3; room(s); pane(s, -29, 28, sky(1, 0.62)); put(s, 'post', 9, 0); const drawn = t > 6;
      s.who('pim', lerp(-2, 1.4, back), t < 1.4 ? 'walk' : 'stand', { flip: t < 1.4 ? undefined : true, bare: true, n: t < 1.4 ? undefined : 0, mood: t > 6 ? { eyes: 'up', mouth: 'smile' } : t > 1.4 ? { eyes: 'shut', mouth: 'smile' } : undefined });
      s.who('tam', -14, drawn ? (t > 7.2 ? 'sad' : 'stand') : t > 1.5 ? 'reach' : 'hug', { item: 'pen', n: t > 2.4 && t < 3.4 ? Math.floor(t * 8) : 0, mood: drawn ? DOWN : { eyes: 'open' } });
      s.who('you', 31, 'stand', { flip: true, n: 0, mood: t > 8.8 ? DOWN : t > 6 ? { eyes: 'open' } : SMILE });
      s.dark(0.3, [[-29, 42, 34], [2, 16, 40]], '#1a1024'); s.frame(0.6);
    }
    cutTo(s, t, 3.35, 0.06); cutTo(s, t, 6.35, 0.06);
  },
};
const herSight: Shot = {
  len: 8.7, still: 5.2, cues: [[1.5, (a) => a.flare()], [3.8, (a) => a.steps(3, 0.3, 0.5)], [6.72, (a) => a.heart(0.6)]],
  draw: (s) => {
    const t = s.t, pull = ease(t, 3.7, 4.7), give = ease(t, 5.3, 6);
    if (t < 6.7) {
      s.lens(lerp(1.5, 2, ease(t, 0, 3.4))); s.camx = lerp(4, -6, ease(t, 0, 3.4)); s.set('hollow2', { road: 0 }); s.tint('#0c1030', 0.24); bell(s, 16, 2, 0, { dim: true, z: 0.8 });
      const x = lerp(-12, 3, pull) - give * 8, go = t > 3.7 && t < 5.9; s.who('averil', -20, t < 3.6 ? 'hug' : 'reach', { item: '', bare: true, n: 0, mood: t < 3.6 ? GLAD : { eyes: 'open', mouth: 'smile' } }); s.who('wick', x, go ? 'walk' : 'stand', { flip: t < 3.6 || t > 5.3, tilt: pull * (1 - give) * 0.24, n: go ? undefined : 0 });
      const l: Pt3[] = [[x, 10, 30 + s.flicker() * 2]]; s.dark(0.56, l, '#060a20'); s.glow(l, 0.5); s.sparks(x, 14, 6, 4, 14); if (pull > 0.5 && give < 0.5) s.mark('!', x + 2, 25, '#ffd34f');
    } else { s.lens(2.6); s.camx = -20; s.set('hollow2', { road: 0 }); s.tint('#080c22', 0.62); close(s, 'averil', { eyes: 'open', mouth: 'shut', tear: true }); s.shine(-6, 4, 30 + s.flicker(), 0.42, [255, 140, 60]); }
    cutTo(s, t, 6.7, 0.07); s.frame(0.7);
  },
};

// ---------------------------------------------------------------- w2. not a sound
/** Everybody who was on the road, on a Thursday. */
const ROAD = [['bram', -36, 1, 2.75], ['hale', -13, -1, 3], ['ilse', 12, 1, 3.25], ['jory', 35, -1, 3.4]] as const;
const thursday: Shot = {
  len: 9.9, still: 5.9, song: '', cues: [[0, (a) => a.heart(1.1)], [6.95, (a) => a.clack(0.24)], [7.35, (a) => a.clack(0.2)], [7.75, (a) => a.clack(0.14)]],
  draw: (s) => {
    const t = s.t;
    if (t < 6.86) {
      s.lens(1.6); s.camx = 0; frozen(s, 2.7, () => { s.set('home', { road: 8 }); put(s, 'fence', -30, s.rim - 1, { z: 0.8 }); put(s, 'fence', 22, s.rim - 1, { z: 0.8 }); s.drift(16, ['#c98a3a', '#8fae5a', '#e0b45a'], 0.12); });
      for (const [w, x, m, at] of ROAD) { const go = t < at, a = at + 1.7 + scatter(x + 50, 3) * 0.6; s.who(w, go ? x - m * (at - t) * 12 : x, go ? 'walk' : t < a ? 'stand' : 'cock', { flip: m < 0, y: m > 0 ? 0 : 4, n: go ? undefined : 0, mood: go ? undefined : t < a ? { eyes: 'open' } : { eyes: 'up' } }); }
      s.tint('#8fa0b8', ease(t, 2.8, 4.4) * 0.22);
    } else {
      // It does one more, and then it does not.
      s.lens(2); s.camx = 0; room(s); const z = 1.9, y = s.tall ? 34 : 24, dead = t > 7.75, a = dead ? Math.sin((t - 7.75) * 7.85) * 0.34 * Math.exp(-(t - 7.75) * 2.4) : Math.sin((t - 6.95) * 7.85) * 0.34;
      s.rod([[0, y + 4], [Math.sin(a) * 21, y - Math.cos(a) * 21 + 4]], '#c9a05e', 2); s.art('bob', 12, 12, ['#e8c86a'], (p) => p.ell(0, -4, 3.4, 3.4, 0), Math.sin(a) * 21, y - Math.cos(a) * 21); hours(s, 0, y, 4 + 11 / 60, z); s.dark(0.34, [[0, y + 14, 44]], '#1a1024');
    }
    cutTo(s, t, 6.86, 0.07); s.frame(0.7);
  },
};
const bedtime = [['toastoad', -31], ['fleecloud', 31], ['sporeling', 0]] as const;
const jars: Shot = {
  len: 8.8, still: 7.6, song: 'last2', cues: [[0.7, (a) => a.puff()], [1.25, (a) => a.puff()], [1.8, (a) => a.puff()], [3.62, (a) => a.fading(1.4)], [6.5, (a) => a.thud(0.5)]],
  draw: (s) => {
    const t = s.t;
    if (t < 2.32) {
      s.lens(1.3); s.camx = 0; s.set('span2', { road: 0 }); s.tint('#0a0c26', 0.12);
      // Wherever they had got to by then. Somebody has gone round with blankets.
      const l: Pt3[] = []; bedtime.forEach(([id, x], i) => { const out = t > 0.7 + i * 0.55, down = ease(t, 0.1 + i * 0.5, 0.7 + i * 0.55), y = i === 2 ? -9 : 0; s.beast(id, x - 5, { y, z: 0.66, drained: 1, pace: out ? 1 : 3, squash: 1 - down * 0.2 }); s.art('quilt', 40, 22, ['#5a7fb0', '#c9486a', '#e8c86a'], (p) => { p.poly([[-16, 0], [-14, -8], [-4, -11], [9, -9], [16, 0]], 0); for (const [a, b, c] of [[-8, -5, 1], [2, -6, 2], [9, -3, 1]]) p.poly([[a - 3, b + 3], [a - 3, b - 2], [a + 3, b - 2], [a + 3, b + 3]], c, { soft: true }); }, x, y - 1.5 - (1 - down) * 2, { z: 0.9 }); put(s, 'candle', x + 18, y - 1); if (!out) { s.fire(x + 18, y + 7.4, 0.4); l.push([x + 10, y + 9, 34]); } });
      s.dark(0.42, l, '#080a20'); s.glow(l, 0.5); s.drift(24, ['#ffffff', '#cfd8ff'], 0.07);
    } else {
      s.lens(1.56); s.camx = 0; room(s, { floor: 4 }); const l: Pt3[] = [], low = t > 6.3;
      for (const x of [-35, 35]) { put(s, 'shelf', x, 3); [4.6, 23.6, 42.6].forEach((y, j) => { for (let i = 0; i < 5; i++) { const n = i + j * 5 + (x > 0 ? 15 : 0), empty = n % 2 === (j & 1), off = empty && t > 3.5 + scatter(n, 81) * 1.5, X = x - 24 + i * 12; put(s, off ? 'jar' : 'jarlit', X, y + 3); if (!off) l.push([X, y + 7, 9]); } }); }
      s.who('ott', 0, low ? 'down' : t > 4 ? 'ask' : 'stand', { y: low ? -6 : -4, n: low ? Math.floor(t * 0.8) : Math.floor(t * 1.2), item: '', flip: t > 4.9 && t < 5.7, mood: low ? DOWN : t > 3.7 ? WIDE : undefined }); if (low) { const [hx, hy] = s.hand('ott', 0, 'down', { y: -6 }); put(s, 'jar', hx + 1, hy - 1); }
      s.dark(0.6, [...l, [0, 14, 24]], '#0c0a20'); s.glow(l, 0.3, [255, 210, 130]);
    }
    cutTo(s, t, 2.32, 0.1); s.frame(0.7);
  },
};
const rotten: Shot = {
  len: 9.1, still: 7.4, cues: [[2.02, (a) => a.scratch(2, 0.1, 0.9)], [2.3, (a) => a.flare()], [4.4, (a) => a.clack(0.5)], [4.75, (a) => a.clack(0.5)]],
  draw: (s) => {
    const t = s.t, match = t > 2.12 && t < 3.3, lit = t > 2.95, ear = t > 6; s.lens(2); s.camx = 0; s.set('cinder2', { road: 7 }); s.tint('#0a0818', 0.3); put(s, 'lampout', -28, 1, { shade: 5 }); const act = ear ? 'munch' : 'hold';
    // The one that used to be in it did not need a match.
    s.who('edda', -3, act, { item: lit ? 'lantern' : 'dead', n: ear ? 0 : t > 4.3 && t < 5.1 ? Math.floor(t * 6) : 0, tilt: ear ? 0.05 : 0, mood: ear ? SHUT : t < 0.7 ? DOWN : t > 5.1 ? { eyes: 'down' } : { eyes: 'down' } });
    const [hx, hy] = s.hand('edda', -3, act, {}), l: Pt3[] = []; if (match) { const q = clamp((t - 2.12) / 0.2); s.rod([[hx - 7, hy + 3], [hx - 2, hy + 4.4]], '#d9b48a', 1); s.fire(hx - 2, hy + 4.6, 0.34 * q); l.push([hx, hy + 5, 24 * q]); } if (lit) l.push([hx + 3, hy - 2, 30]);
    s.dark(0.72, [...l, [-3, 14, 15]], '#080616'); s.glow(l, 0.42); if (match) s.fire(hx - 2, hy + 4.6, 0.34); if (t > 7 && t < 8.6) s.mark('...', -3, 33);
    s.frame(0.7);
  },
};
const writeDown: Shot = {
  len: 11, still: 8.4, air: 'wind', cues: [[1.6, (a) => a.steps(4, 0.2, 0.6)], [2.5, (a) => a.clack(0.5)], [6.7, (a) => a.scratch(9, 0.12)], [8.6, (a) => a.scratch(7, 0.13)], [9.9, (a) => a.scratch(5, 0.13)]],
  draw: (s) => {
    const t = s.t;
    if (t < 5.6) {
      const open = t > 2.5; s.lens(1.9); s.camx = 10; s.set('home2', { road: 6 }); const l = house(s, 2, 2, { lit: 1, open, z: 1.1 }); if (open) { s.who('pim', lerp(19, 24, ease(t, 2.6, 3.3)), t < 3.2 ? 'walk' : t > 4.6 ? 'sad' : 'stand', { flip: t > 3.9 && t < 4.6, y: 1, n: t < 3.2 ? undefined : 0, mood: t < 3.4 ? SMILE : t < 4.6 ? { eyes: 'open' } : undefined }); l.push([28, 6, 26]); }
      s.dark(0.6, l, '#0a1024'); s.glow(l, 0.5); if (t > 4.4) s.mark('...', 24, 24);
    } else {
      // Everybody. With what they liked in their soup.
      const n = Math.floor((t - 5.6) / 0.34), up = t > 9.9; s.lens(2); s.camx = 0; room(s); pane(s, 25, 24, sky(0, 0.3 + (t - 5.6) * 0.06)); put(s, 'lantern', 25, 21.6, { z: 0.8 }); s.fire(25, 24, 0.3); s.who('pim', -5, up ? 'sit' : 'write', { y: 7.4, bare: true, item: up ? '' : 'pen', mood: up ? { eyes: 'open' } : undefined }); put(s, 'desk', 0, 0); put(s, 'candle', -17, 10.6); s.fire(-17, 19, 0.4); put(s, 'book', 3, 10.6);
      const g = s.g, w = Math.round(9 * s.k); for (let i = 0; i < Math.min(12, n); i++) { g.fillStyle = i % 2 ? '#e2d2ac' : '#f6ead2'; g.fillRect(s.X(13) + ((i * 5) % 3) - 1, s.Y(11.6 + i * 0.62), w, Math.max(1, Math.round(s.k * 0.5))); }
      const l: Pt3[] = [[-17, 21, 34 + s.flicker()], [25, 28, 24]]; s.dark(0.52, l, '#120a1c'); s.glow(l, 0.45);
    }
    cutTo(s, t, 5.6, 0.1); s.frame(0.7);
  },
};

// ---------------------------------------------------------------- w3. everybody at once
/** It has done as it was told for quite some time. */
const tenPast: Shot = {
  len: 6.5, still: 1.6, song: 'last3', air: 'sea', cues: [[0.45, (a) => a.pop(0, 0.7)], [0.6, (a) => a.birds()], [3.3, (a) => a.pop(-5, 0.4)], [4.7, (a) => a.pop(4, 0.8)], [4.9, (a) => a.birds()]],
  draw: (s) => {
    const t = s.t, hop = (a: number): number => { const q = clamp((t - a) / 0.55); return q <= 0 ? 0 : q >= 1 ? 1 : 1 + Math.sin(q * Math.PI * 1.5) * (1 - q) * 0.9 - (1 - q) ** 2; }, next = t > 2.35; s.lens(1.3); s.camx = 0; const sea = s.rim;
    // Up. The next day it has a look first, and goes back down for a bit.
    const day = next ? clamp((t - 4.65) / 0.4) : clamp((t - 0.4) / 0.4) * (1 - clamp((t - 2) / 0.35)), y = next ? (t < 4.65 ? -8 + Math.max(0, Math.sin(clamp((t - 3.2) / 0.95) * Math.PI)) * 10 : lerp(-8, 21, hop(4.65))) : lerp(-10, 21, hop(0.4)) + Math.max(0, t - 1.95) * 90, h = next ? lerp(8.9, 9.2, line(t, 3.4, 4.6)) - 0.35 : 8 + 10 / 60;
    heaven(s, 'dawn', ['#1f2a56', '#4a4a80', '#8a5a86', '#c9788a']); heaven(s, 'light', ['#4aa0b8', '#8cc8b8', '#f0dca0', '#ffd08a'], day);
    if (y < 60) { const Y = s.Y(sea + y), r = Math.round(9 * s.k); s.shine(4, sea + y, 26, 0.35 + day * 0.35, [255, 220, 130]); blob(s.g, s.X(4), Y, r + 1, r + 1, '#f0a84a'); blob(s.g, s.X(4), Y, r, r, '#fff0b8'); if (next && t < 4.65) s.mark('zzz', 17, sea + 9 + y * 0.4, '#fff0b8'); }
    water(s, sea, day > 0.5 ? SEA.day : SEA.dusk); if (y > 0) gleam(s, 4, sea - 1, sea * 1.3, '#ffe9b0');
    put(s, 'pier', 14, -4); s.who('jory', -20, 'dangle', { y: -5.4, bare: true, mood: next && t < 4.65 ? { eyes: t > 3.9 ? 'shut' : 'open' } : t > 0.5 ? { eyes: 'up', mouth: 'smile' } : undefined }); hours(s, s.tall ? -30 : -52, s.tall ? 62 : 50, h, 1.05); s.frame(0.6); cutTo(s, t, 2.35, 0.12);
  },
};
const untilSpring: Shot = {
  len: 9.5, still: 6.4, cues: [[1.35, (a) => a.scratch(12, 0.07, 0.6)], [2.8, (a) => a.cheers(3)], [6.4, (a) => a.ting(0.5)], [7.9, (a) => a.steps(4, 0.36, 0.5)]],
  draw: (s) => {
    const t = s.t;
    if (t < 4.42) {
      const back = Math.max(0, t - 1.3), glee = t > 2.7; s.lens(1.9); s.camx = 1; s.set('span', { road: 0 }); put(s, 'stool', 15, 0, { z: 1.5, shade: 9 }); hours(s, 15, 13.6, 20 + t * 0.02 - back * back * 0.9, 1.15); if (t > 1.35) for (let i = 0; i < 3; i++) { const a = -s.t * 5 + i * 2.1; s.rod([[15 + Math.cos(a) * 15, 26.4 + Math.sin(a) * 15], [15 + Math.cos(a + 0.4) * 15, 26.4 + Math.sin(a + 0.4) * 15]], '#fff1d2', 1); }
      s.who('fray', -13, glee ? 'jump' : t > 1.3 ? 'ask' : 'hold', { y: glee ? Math.abs(Math.sin((t - 2.7) * 7)) * 7 : 0, item: '', mood: glee ? { eyes: 'shut', mouth: 'open' } : t > 1.5 ? WIDE : undefined }); if (glee) s.sparks(-13, 24, 12, 12, 24, ['#ffd34f', '#ff9ab0', '#8fd0ff']);
    } else {
      // Nobody is angry. It was a very good spring.
      const go = t > 7.7, d = Math.max(0, t - 7.8) * 11; s.lens(1.9); s.camx = 0; s.set('home', { road: 6 }); s.tree('home', 'tree', -3, { y: s.rim - 4, z: 1.7, v: 2 }); for (let i = 0; i < 90; i++) { const a = scatter(i, 33) * 6.3, d = Math.sqrt(scatter(i, 34)) * 17; s.g.fillStyle = ['#ffd6e2', '#ff9ab8', '#fff1f4'][i % 3]; s.g.fillRect(s.X(-3 + Math.cos(a) * d), s.Y(s.rim + 21 + Math.sin(a) * d * 0.62), 2 + (i % 2), 2); } put(s, 'log', 0, 1, { z: 1.2, shade: 14 }); s.tint('#ffc9d8', 0.16);
      for (const [w, x, m] of [['lamp', -8, -1], ['mother', 9, 1]] as const) s.who(w, x + (go ? m * d : 0), go ? 'walk' : t > 7 ? 'sit' : 'sit', { flip: go ? m < 0 : m > 0, y: go ? 0 : 1, bare: !go, n: go ? undefined : 0, mood: go ? (t > 8.7 ? GLAD : SMILE) : t < 6.2 ? GLAD : t < 7 ? WIDE : SMILE });
      if (!go) s.shine(0.5, 9.5, 8, t < 7 ? 0.24 : 0.24 * (1 - (t - 7) / 0.7)); s.drift(44, ['#ffd6e2', '#ff9ab8', '#fff1f4'], 0.09); if (t > 6.2 && t < 7) s.mark('!', 0, 33);
    }
    cutTo(s, t, 4.42, 0.1); s.frame(0.6);
  },
};
/** Where the road meets the sky, a little to the right of where you would look. */
const small: Shot = {
  len: 12.8, still: 7.4, air: 'wind', cues: [[0.6, (a) => a.scamper(14)], [2.6, (a) => a.scamper(10)], [8.95, (a) => a.ting(0.4)], [10.2, (a) => a.gust(2)]],
  draw: (s) => {
    const t = s.t, q = line(t, 0.5, 8.9), far = 1 - (1 - q) ** 2.4, night = ease(t, 8.6, 10.6); s.lens(lerp(1.7, 1.5, ease(t, 6, 12))); s.camx = lerp(0, 3, q); s.set(night > 0.5 ? 'cinder2' : 'cinder', { road: 16, open: true }); s.tint('#1a1440', night < 0.5 ? night * 0.8 : 0);
    const x = lerp(-26, 25, far), y = lerp(-6, s.rim - 0.5, far), z = lerp(1, 0.1, far); if (t > 0.4 && t < 9) { for (let i = 1; i < 7; i++) { const f = Math.max(0, far - i * 0.02 * (1 - far * 0.7)); s.g.globalAlpha = 0.6 - i * 0.08; s.g.fillStyle = i % 2 ? '#ffd34f' : '#ff8a2a'; const c = Math.max(1, Math.round(s.k * z)); s.g.fillRect(s.X(lerp(-26, 25, f)), s.Y(lerp(-6, s.rim - 0.5, f) + 3 * z), c, c); } s.g.globalAlpha = 1; runaway(s, x, y, z); }
    s.who('edda', -23, t < 1 ? 'reach' : t < 2.4 ? 'raise' : 'back', { item: t < 2.4 ? '' : '', y: -9, n: t < 2.4 ? undefined : 0, flip: false, mood: t < 2.4 ? { mouth: t > 0.9 ? 'open' : undefined } : undefined });
    if (night > 0) { const l: Pt3[] = [[-23, 6, 20]]; s.dark(night * 0.42, l, '#0a0818'); if (night > 0.6) s.stars(Math.round((night - 0.5) * 80)); }
    // From here it could be anything. A window, or a star.
    if (t > 8.9) { const b = 0.5 + 0.5 * Math.sin(t * 3.1); s.shine(25, s.rim + 1, 5, 0.5 * b, [255, 190, 90]); s.g.fillStyle = '#fff0b8'; s.g.globalAlpha = 0.4 + 0.6 * b; s.g.fillRect(s.X(25), s.Y(s.rim + 1), 2, 2); s.g.globalAlpha = 1; } s.frame(0.7);
  },
};
/** An arm that has been measured twice, and has not taken any notice. */
function sleeve(s: Stage, out: number): void {
  const z = s.tall ? s.w / 184 : s.h / 150, Y = Math.round(s.tall ? s.low * 0.44 : s.h * 0.44), cuff = Math.round(s.w * 0.46), g = s.g; s.lens(2); s.camx = 0; room(s); s.tint('#1a1024', 0.24);
  const arm = s.keep('arm', 150 * z, 60 * z, (c, w, h) => { const p = new Pix(w, h, ['#c98a66', '#a8704e'].map(ramp)); p.view(0, h / 2, z); p.limb(-10, 0, 92, 2, 19, 15, 0); p.ell(103, 2, 13, 11, 0); p.limb(106, -4, 128, -7, 7, 5, 0); p.limb(108, 1, 133, 0, 7, 5, 0); p.limb(107, 6, 128, 8, 7, 5, 0); p.limb(98, -7, 108, -17, 7, 5, 0); c.drawImage(p.bake(), 0, 0); }); g.drawImage(arm, Math.round(cuff - 92 * z + out * 46 * z), Y - Math.round(30 * z));
  g.drawImage(s.keep('sleeve', s.w, 74 * z, (c, w, h) => { const p = new Pix(w, h, ['#4f8f8a', '#e8b33c', '#f6ead2', '#3f726e'].map(ramp)), y = h / 2; p.poly([[-20, y - 28 * z], [cuff - 34 * z, y - 19 * z], [cuff - 34 * z, y + 21 * z], [-20, y + 30 * z]], 0); p.poly([[cuff - 34 * z, y - 19 * z], [cuff - 16 * z, y - 17.6 * z], [cuff - 16 * z, y + 19.4 * z], [cuff - 34 * z, y + 21 * z]], 1); p.poly([[cuff - 16 * z, y - 17.6 * z], [cuff, y - 16.4 * z], [cuff, y + 18 * z], [cuff - 16 * z, y + 19.4 * z]], 3); for (const x of [cuff - 34 * z, cuff - 16 * z]) for (let v = y - 15 * z; v < y + 17 * z; v += 7 * z) p.limb(x - 2.6 * z, v, x + 2.6 * z, v + 2 * z, 1.4 * z, 1.4 * z, 2); c.drawImage(p.bake(), 0, 0); }), 0, Y - Math.round(37 * z));
}
const sleeves: Shot = {
  len: 11.5, still: 9.9, cues: [[0.5, (a) => a.pop(0, 0.4)], [1.2, (a) => a.pop(4, 0.4)], [3.4, (a) => a.rope()], [3.9, (a) => a.rope()], [4.9, (a) => a.scamper(9)], [6.2, (a) => a.whoosh(0.7)], [9.7, (a) => a.bloom()]],
  draw: (s) => {
    const t = s.t;
    if (t < 2.62) { sleeve(s, 0.2 + ease(t, 0.35, 0.8) * 0.3 + ease(t, 1.05, 1.5) * 0.5); }
    else if (t < 4.8) { s.lens(2.1); s.camx = 1; room(s); pane(s, 27, 26, sky(1, 0.4)); s.who('pim', 8, 'point', { flip: true, y: 5.4, z: 1.14, bare: true, n: 0, mood: { eyes: 'open', mouth: 'smile' } }); put(s, 'stool', 8, 0); s.who('tam', -13, 'reach', { item: 'needle', n: Math.floor(t * 5), mood: DOWN }); s.dark(0.24, [[27, 38, 34], [-2, 16, 44]], '#1a1024'); }
    else if (t < 7.35) {
      // From one post to the next one, with both arms wide, and not looking down.
      const x = lerp(-42, 46, line(t, 4.8, 7.35)); s.lens(1.6); s.camx = lerp(-10, 10, line(t, 4.8, 7.35)); s.set('home', { road: 6 }); s.who('tam', x - 13, 'run', { y: 2, item: '', mood: { eyes: 'wide', mouth: 'open' } }); rampart(s, -4, 19); s.who('pim', x, 'cheer', { y: 15 + Math.abs(Math.sin(t * 8)) * 2.4, z: 1.14, bare: true, tilt: Math.sin(t * 5) * 0.16, n: Math.floor(t * 6) }); s.mark('!', x - 13, 35, '#ffb0a0');
    } else { const grin = t > 9.35; s.lens(2.4); s.camx = 12; s.set('home', { road: 0 }); s.tint('#2a1830', 0.42); close(s, 'tam', { eyes: grin ? 'open' : t > 8.4 ? 'shut' : 'wide', mouth: grin ? 'smile' : t < 8.2 && Math.floor(t * 7) % 2 ? 'oh' : 'shut', tear: grin }); }
    for (const c of [2.62, 4.8, 7.35]) cutTo(s, t, c, 0.07); s.frame(0.6);
  },
};

// ---------------------------------------------------------------- w4. who else is coming?
/** The gate stands open, somebody has lit both lamps, and it is six o'clock. */
function gateway(s: Stage, dusk: number): Pt3[] { s.set(dusk > 0.6 ? 'home2' : 'home', { road: 7 }); if (dusk <= 0.6) s.tint('#e8803a', 0.1 + dusk * 0.3); put(s, 'gate', 0, 4); return [[-32, 47, 26], [32, 47, 26]]; }
const outLoud: Shot = {
  len: 8.9, still: 5.3, song: 'last4', cues: [[0.9, (a) => a.cheers(1)], [3.5, (a) => a.ting(0.7)], [5.1, (a) => { a.cheers(2); a.rhyme(5); }], [7.35, (a) => a.scratch(3, 0.1)]],
  draw: (s) => {
    const t = s.t;
    if (t < 6.42) {
      const loud = t > 5.05 && t < 6.2, ask = t > 0.85 && t < 2.2; s.lens(lerp(1.24, 1.7, ease(t, 2.4, 4.6))); s.camx = lerp(0, -4, ease(t, 2.4, 4.6)); const l = gateway(s, 0.4); hours(s, -32, 22, t < 3.5 ? 5.98 : 6, 0.86); s.who('pim', -19, loud ? 'call' : 'stand', { y: -1, mood: loud ? undefined : SMILE }); s.who('you', -5, loud || ask ? 'call' : 'stand', { y: -2, n: loud ? Math.floor(t * 6) : undefined, mood: loud || ask ? undefined : SMILE });
      if (loud) for (let i = 0; i < 3; i++) { const q = t - 5.08 - i * 0.24; if (q > 0) s.ring(2, 14, 8 + q * 56, clamp(q / 1.1), '#ffe99c', 2); } s.dark(0.16, l); s.glow(l, 0.4); s.mark(loud ? '!' : '?', ask || loud ? -1 : 999, 32, '#ffd34f');
    } else {
      // Between the nails and the beans.
      const [x, y, w, row] = leaf(s, 0), g = s.g, z = Math.max(2, Math.floor(w / 62)), box = 4 * z; ([[0, 1], [0, 2], [1, 3], [0, 4]] as const).forEach(([mine, n], i) => { const Y = y + row * (2 + i * 2.6), tick = clamp((t - 7.35) / 0.3); g.fillStyle = '#4a2430'; g.fillRect(x + 16, Y, box, 1); g.fillRect(x + 16, Y + box, box, 1); g.fillRect(x + 16, Y, 1, box); g.fillRect(x + 16 + box, Y, 1, box + 1); if (mine) pen(s, 'ASK', x + 28 + box, Y - z, z, '#8d2430'); else scrawl(g, x + 28 + box, Y, Math.round(w * (0.34 + scatter(n, 91) * 0.26)), box, 90 + n, 1, '#4a2430'); if (!mine || tick > 0) { g.fillStyle = mine ? '#8d2430' : '#6a4a4a'; for (let j = 0; j < box * 1.5 * (mine ? tick : 1); j++) { const a = j < box * 0.5 ? [j, box * 0.4 + j] : [j, box * 0.9 - (j - box * 0.5) * 1.15]; g.fillRect(x + 17 + Math.round(a[0]), Y + Math.round(a[1]), 2, 2); } } }); s.frame(0.6);
    }
    cutTo(s, t, 6.42, 0.07);
  },
};
/** Her table. What stands on it: the lantern, and this many plates. */
function table(s: Stage, o: { night: number; plates: readonly number[]; lit?: number; who?: () => void }): void {
  s.lens(1.9); s.camx = 3; room(s); pane(s, 28, 27, sky(1 - o.night, 0.3 + o.night * 0.3)); o.who?.(); put(s, 'table', 0, -2, { z: 0.96 }); put(s, 'cloth', 0, -2.6, { z: 0.96 }); for (const x of o.plates) put(s, 'plate', x, 8.4, { z: 1.15 }); put(s, 'lantern', 17, 8, { z: 1.12 });
  const lit = o.lit ?? 0; if (lit > 0) { s.fire(17, 11.4, 0.56 * lit); s.shine(17, 15, 22 * lit + s.flicker(), 0.8 * lit); }
}
const fewer: Shot = {
  len: 13.8, still: 12.2, cues: [[0.3, (a) => a.pop(0, 0.5)], [0.95, (a) => a.pop(4, 0.5)], [1.5, (a) => a.pop(7, 0.5)], [3.2, (a) => a.puff()], [5.85, (a) => a.fading(1.2)], [8.15, (a) => a.clack(0.3)], [8.6, (a) => a.clack(0.3)], [9.05, (a) => a.clack(0.3)], [9.8, (a) => a.clack(0.2)]],
  draw: (s) => {
    const t = s.t;
    if (t < 2.05) {
      s.lens(1.3); s.camx = 0; const l = gateway(s, 0.5); s.who('you', -22, 'stand', { mood: SMILE, y: -1 }); ([['ashling', 24, 0.25], ['bumbleaf', 10, 0.9], ['drippet', 38, 1.45]] as const).forEach(([id, x, a], i) => { const q = clamp((t - a) / 0.45), go = Math.max(0, t - a - 0.45); s.beast(id, x - go * 40, { flip: true, z: 0.62, y: Math.sin(q * Math.PI) * 9 + (go > 0 ? Math.abs(Math.sin(go * 9)) * 3 : 0) - i * 1.5, pace: 6 }); if (q > 0 && q < 1) s.mark('note', x, 26, '#ffe99c'); }); s.dark(0.16, l); s.glow(l, 0.4);
    } else if (t < 4.62) {
      const down = ease(t, 2.9, 3.5); s.lens(1.6); s.camx = 8; const l = gateway(s, 1); s.who('you', -9, t > 3.5 ? 'stand' : 'ask', { mood: t > 3.5 ? SMILE : undefined, n: 0 }); s.beast('mossgrave', 24, { flip: true, z: 0.95, drained: 0.7, squash: 1 - down * 0.22, pace: down ? 1 : 3 }); if (down > 0.7) s.mark('zzz', 33 + ((t * 0.7) % 1) * 3, 32 + ((t * 0.7) % 1) * 5);
      const [ox, oy] = [s.tall ? 7 : 2, s.tall ? 55 : 44]; bubble(s, ox, oy, (g, X, Y, z) => { blob(g, X, Y + z, 5.4 * z, 5.4 * z, '#f0a030'); g.fillStyle = '#f6ead2'; g.fillRect(Math.round(X - 7 * z), Math.round(Y + 1.6 * z), Math.round(14 * z), Math.round(6 * z)); g.fillStyle = '#4a2430'; g.fillRect(Math.round(X - 7 * z), Math.round(Y + 1.6 * z), Math.round(14 * z), Math.max(1, Math.round(z * 0.7))); }, { r: 10.5, to: [18, 32], q: (t - 2.2) / 0.16 }); l.push([-9, 14, 22]); s.dark(0.44, l, '#0a1024'); s.glow(l, 0.5);
    } else {
      // Five have always been enough for that end of the table.
      const spot = [-33, -20, -7, 5], down = [8.1, 8.55, 9], n = down.filter((a) => t > a).length, night = ease(t, 5, 7.2), sat = t > 10.5, hold = t > 9.2 && t < 9.95, x = sat ? 1 : t < 7.8 ? 4 : lerp(-26, -2, line(t, 7.9, 9.3));
      table(s, { night, plates: spot.slice(0, n), who: () => s.who('edda', x, sat ? 'write' : t < 7.8 ? 'ask' : hold ? 'reach' : 'hold', { y: sat ? 5.6 : 3, bare: true, item: !sat && t > 7.8 && t < 9.95 ? 'plate' : '', n: 0, mood: sat ? { eyes: t > 12.6 ? 'shut' : 'down' } : t < 7.8 ? { eyes: t > 6.9 ? 'wide' : 'down' } : DOWN }) });
      if (t > 9.95) put(s, 'plate', -38, 9.6, { z: 1.15 }); put(s, 'candle', -46, 8.4); s.fire(-46, 17, 0.4); const l: Pt3[] = [[-46, 19, 40], [6, 18, 30]]; s.dark(0.2 + night * 0.38, l, '#120a1c'); s.glow([l[0]], 0.4);
      if (sat) { const [hx, hy] = s.hand('edda', x, 'write', { y: 5.6 }); s.shine(hx + 1, hy + 1, 7, 0.14 * ease(t, 11, 12.4)); }
    }
    cutTo(s, t, 2.05, 0.08); cutTo(s, t, 4.62, 0.1); s.frame(0.6);
  },
};
/** She asks. It is the only thing in this whole story that you have to do more than once. */
const askedAgain: Shot = {
  len: 6.4, still: 4.6, cues: [[0.5, (a) => a.steps(2, 0.3, 0.5)]],
  asks: { hint: 'Tap to ask again', from: 1.8, right: (s) => s.t > 0.9, how: () => 1, sound: (a) => { a.cheers(1); a.flare(0.35); a.ting(0.8); a.bloom(); }, till: 4.4 },
  draw: (s) => {
    const t = s.t, a = s.hit >= 0 ? t - s.hit : -1, lit = a < 0.35 ? 0 : 1 + Math.exp(-(a - 0.35) * 4) * Math.sin((a - 0.35) * 16) * 0.6, glad = a > 0.8;
    table(s, { night: 0, plates: [-33, -20, -7, ...(a > 1.5 ? [5] : [])], lit, who: () => s.who('edda', 1, glad ? 'hug' : a >= 0 || t > 0.6 ? 'ask' : 'stand', { y: 3, bare: true, item: '', n: 0, mood: glad ? GLAD : a >= 0 && a < 0.35 ? { eyes: 'down', mouth: 'open' } : { eyes: a > 0.35 ? 'wide' : 'down' } }) });
    if (a >= 0 && a < 0.7) s.mark('?', 4, 35, '#ffd34f'); if (lit > 0) { s.sparks(17, 18, 10, 6, 20); if (a < 0.6 && !s.calm) s.tint('#ffe9b0', (0.6 - a) * 0.6); } s.dark(0.16, [[17, 16, 30 * lit], [28, 40, 40]], '#1a1024'); s.frame(0.55);
  },
};
/** Everybody who came to you with a good plan, and everybody who had to listen to it. */
const SUPPER = [['hale', -47], ['ott', -36], ['maud', -25.5], ['lull', -14.5], ['averil', -3.5], ['wick', 5.5], ['fray', 15], ['mourne', 26], ['edda', 37], ['pim', 46.5]] as const;
const spoons: Shot = {
  len: 10.4, still: 7.7, cues: [[0.4, (a) => a.cheers(2)], [2.4, (a) => a.cheers(1)], [4.6, (a) => a.clack(0.4)], [5.3, (a) => a.cheers(3)], [6.95, (a) => a.ting(0.6)], [7.3, (a) => a.cheers(4)], [9.5, (a) => a.knock()]],
  draw: (s) => {
    const t = s.t, sat = t > 4.55, tug = t > 6.7 && t < 9.5, ears = t > 9.65, near = ease(t, 6.2, 6.9) * (1 - ease(t, 8.6, 9.4)); s.lens(s.tall ? lerp(1.36, 1.9, near) : lerp(1.36, 1.7, near)); s.camx = lerp(0, 11, near); s.set('home2', { road: 6 }); const l = house(s, 0, -40, { lit: 3, z: 0.9, y: s.rim, far: 1 }).concat(house(s, 2, 44, { lit: 1, z: 0.9, y: s.rim }));
    for (const [w, x] of SUPPER) { const i = SUPPER.findIndex((q) => q[0] === w), talk = Math.floor(t * 1.4 + i * 1.7) % 4, m = x > 0 ? -1 : 1, fight = tug && (w === 'fray' || w === 'mourne'); if (!sat && t < 0.2 + i * 0.05) continue; s.who(w, x + (sat ? 0 : Math.sin(t * 2 + i) * 0.6), fight ? 'pull' : sat ? 'stand' : talk === 0 ? 'point' : 'stand', { y: (w === 'wick' || w === 'pim' ? 7 : 3) + (fight ? 0 : sat ? 0 : 0.6), bare: true, item: '', flip: !ears && (fight ? w === 'mourne' : talk > 1 ? m < 0 : m > 0), n: Math.floor(t * 2 + i), mood: ears ? { eyes: 'wide' } : fight ? undefined : tug && Math.abs(x - 20) < 24 ? GLAD : talk === 1 ? { mouth: 'open' } : talk === 2 ? GLAD : SMILE }); }
    put(s, 'table', 0, -3, { z: 1.02, shade: 50 }); put(s, 'cloth', 0, -3.4, { z: 1.02 }); for (let i = 0; i < 9; i++) put(s, i % 3 === 1 ? 'pot' : i % 2 ? 'cup' : 'plate', -44 + i * 11, 7.8, { z: i % 3 === 1 ? 0.62 : 1 }); for (const x of [-32, 6, 41]) { put(s, 'candle', x, 7.8, { z: 0.9 }); s.fire(x, 15.4, 0.36); l.push([x, 17, 34]); }
    if (tug) { const j = Math.sin(t * 13) * 1.4; s.art('spoon', 8, 16, ['#d5dcea'], (p) => { p.limb(0, 0, 0, -7, 1.3, 1.3, 0); p.ell(0, -9, 2, 2.7, 0); }, 20.4 + j, 11, { z: 1.2 }); s.mark('!', 20.4 + j, 30, '#ffd34f'); }
    s.dark(0.44, l, '#0a1024'); s.glow(l, 0.45); s.stars(30); if (ears) s.mark('?', 0, 38, '#ffd34f'); s.frame(0.6);
  },
};

export const NOW: Record<string, readonly Shot[]> = {
  w1: [sameBreath, quiet, sameMark, herSight],
  w2: [thursday, jars, rotten, writeDown],
  w3: [tenPast, untilSpring, small, sleeves],
  w4: [outLoud, fewer, askedAgain, spoons],
};
