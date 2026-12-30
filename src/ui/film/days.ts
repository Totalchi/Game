import { BANK, boat, chain, river, shore } from './old2';
import { gave, pier, PIER, TONES } from './old';
import { hollow, memory, pane, room, sky, slice } from './places';
import { put } from './props';
import type { Shot } from './shots';
import { clamp, ease, lerp, scatter, type Pt3, type Stage } from './stage';

/**
 * The twelve old days, each as one moving picture: what it was that you were good at there. They are small and go round and round,
 * so every one of them begins and ends at a moment that looks alike.
 */
const SMILE = { mouth: 'smile' } as const, GLAD = { eyes: 'shut', mouth: 'smile' } as const, WIDE = { eyes: 'wide' } as const, DOWN = { eyes: 'down' } as const, SHUT = { eyes: 'shut' } as const;
const says = (t: number, a: number, b: number, or: object | undefined = undefined): object | undefined => (t > a && t < b ? { mouth: Math.floor(t * 7) % 2 ? 'open' : undefined } : or);
/** Part of a film, as a picture of its own. */
const piece = (shot: Shot, from: number, to: number, still: number): Shot => ({ len: to - from, still: still - from, draw: (s) => { const t = s.t; s.t = from + t; shot.draw(s); s.t = t; } });
/** Something comes at you from `from`, is met at `to`, and leaves a good deal faster than it came. Where it is, how high, and how far along it is on its way back. */
function met(t: number, at: number, from: number, to: number): [x: number, y: number, back: number] {
  const a = clamp((t - at) / 0.62), b = clamp((t - at - 0.62) / 0.6);
  return b > 0 ? [lerp(to, from + Math.sign(from - to) * 14, b), Math.sin(b * Math.PI) * 12, b] : [lerp(from, to, a), Math.abs(Math.sin(a * Math.PI * 2)) * 4, 0];
}
/** Exactly on time looks like this. */
function perfect(s: Stage, x: number, y: number, t: number): void {
  if (t < 0 || t > 0.5) return;
  const q = t / 0.5; s.ring(x, y, 3 + q * 13, q, '#ffe99c', 2); s.g.fillStyle = '#fff6d8'; s.g.globalAlpha = 1 - q;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3, d = 5 + q * 11; s.g.fillRect(s.X(x + Math.cos(a) * d), s.Y(y + Math.sin(a) * d), 2, 2); } s.g.globalAlpha = 1;
}

/** An open door, and the evening outside. */
export const way = (s: Stage, x: number, y: number): void => s.art('way', 60, 60, ['#2a3a56', '#6d4632'], (p) => { p.poly([[-15, 0], [-15, -40], [-9, -47], [9, -47], [15, -40], [15, 0]], 1); p.poly([[-12, 0], [-12, -39], [-7.6, -44], [7.6, -44], [12, -39], [12, 0]], 0, { t: 1 }); }, x, y);
/** The top of a roof with a chimney on it, at `y`. */
export const ridge = (s: Stage, y: number): void => s.art('ridge', 300, 96, ['#4a7480', '#8a5a3a', '#7d7894'], (p) => { const T = 47; p.poly([[-150, 0], [-34, T * -1], [44, T * -1], [160, 0]], 0); for (let k = 0; k < 8; k++) { const v = 6 + k * 6, w = v * 2.47, r = (v - 6) * 2.47; p.limb(-34 - w, v - T, 44 + w, v - T, 0.9, 0.9, 0, { soft: true, t: 1 }); for (let i = 0; i < 16; i++) p.limb(-32 - r + (i * (78 + r * 2)) / 15 + (k % 2) * 3, v - T - 6, -33 - w + (i * (78 + w * 2)) / 15 + (k % 2) * 3, v - T, 0.8, 0.8, 0, { soft: true, t: 1 }); } p.limb(-35, -T, 45, -T, 3.4, 3.4, 1); p.poly([[-26, 3 - T], [-26, -13 - T], [-14, -13 - T], [-14, 3 - T]], 2); p.limb(-28, -13 - T, -12, -13 - T, 2.6, 2.6, 2, { d: -1 }); }, 0, y - 47);
/** Not on her own: there is a boy in the doorway. */
const bread: Shot = {
  len: 6, still: 1.5, draw: (s) => {
    const t = s.t, one = met(t, 0.8, 58, 14), two = met(t, 2.5, 58, 14), hit = (t > 1.3 && t < 1.8) || (t > 3 && t < 3.5), proud = t > 4.1; s.lens(1.36); s.camx = 0; room(s); put(s, 'shelf', -50, 4, { z: 0.8 }); for (const [x, y] of [[-62, 20], [-50, 20], [-38, 20], [-56, 35], [-42, 35]]) put(s, 'loaf', x, y - 0.4);
    s.shine(-24, 15, 26 + s.flicker() * 2, 0.55, [255, 150, 60]); s.who('baker', -23, proud ? 'hold' : hit ? 'cheer' : 'hold', { item: proud ? 'bread' : 'oar', n: proud ? 0 : Math.floor(t * 3), mood: proud ? GLAD : t > 0.8 ? WIDE : undefined });
    way(s, 26, 4);
    for (const [q, id, at] of [[one, 'ashling', 0.8], [two, 'zephyrkin', 2.5]] as const) if (t > at && q[2] < 1) s.beast(id, q[0], { flip: q[2] === 0, y: q[1], z: 0.7, drained: 1, pace: 9, tilt: q[2] * 3 });
    s.who('lad', 7, proud ? 'stand' : hit ? 'reach' : 'hug', { flip: proud, item: '', n: 0, mood: proud ? { eyes: 'open', mouth: 'smile' } : hit ? { eyes: 'shut' } : WIDE }); perfect(s, 17, 13, t - 1.42); perfect(s, 17, 13, t - 3.12);
    if (proud && t < 5.4) s.mark('!', 7, 26, '#ffe99c'); memory(s, 0.14);
  },
};
/** Six in the morning. Three of them are on time, and one of them is always early. */
const six: Shot = {
  len: 6.4, still: 5.3, draw: (s) => {
    const t = s.t, on = [0.6, 1.5, 2.1, 3.3], whole = ease(t, 4.05, 4.6), late = t > 2.15 && t < 3; s.lens(1.24); s.camy = 1; pier(s, [{ mood: t < 0.6 ? SHUT : SMILE }, { mood: late ? { eyes: 'open' } : undefined, flip: false }, { act: late ? 'giggle' : 'dangle', mood: SMILE }, {}]);
    s.tint('#ff9a6a', 0.16); on.forEach((a, i) => { if (t < a) return; const x = lerp(PIER[i], 0, whole), y = 33 + Math.sin(whole * Math.PI) * 5, p = Math.exp(-(t - a) * 3); s.shine(x, y, 9 + p * 8, 0.5 + p * 0.4, [...TONES[i]] as [number, number, number]); slice(s, i, x, y, 0.62, whole); });
    if (late) s.mark('!', PIER[1], 32, '#fff1d2'); perfect(s, 0, 33, t - 4.6); memory(s, 0.1);
  },
};
/** Just for tonight. */
const night: Shot = {
  len: 6.6, still: 1.45, draw: (s) => {
    const t = s.t, b = [0.4, 1.3, 2.2, 5.2].reduce((n, a) => Math.max(n, t >= a ? Math.exp(-(t - a) * 3) : 0), 0), nod = t > 3.5 && t < 5.15; s.lens(1.4); s.camx = 0; hollow(s, { road: 0 }, 0.5);
    s.who('hale', -34, 'lie', { y: 5, n: Math.floor(t * 0.8), bare: true }); s.who('mourne', 52, 'lie', { y: 5, n: Math.floor(t * 0.8) + 1, bare: true }); s.who('wrenthen', 1, 'down', { bare: true, n: nod ? 1 : 0, tilt: nod ? 0.1 : 0, pivot: 3, mood: nod ? SHUT : t > 5.1 ? WIDE : DOWN });
    const l: Pt3[] = [[7, 8, 36 + b * 12], [-15, -1, 22]]; s.dark(0.62, l, '#0c0418'); s.shine(7, 8, 15 + b * 9, 0.62 + b * 0.3); s.shine(7, 8, 5.4 + b * 2, 1, [255, 244, 210]);
    // He has put out four.
    for (let i = 0; i < 4; i++) { put(s, 'cup', -23 + i * 6.4, -4); if (i < 3) for (let j = 0; j < 3; j++) { const q = (t * 0.5 + i * 0.3 + j / 3) % 1; s.g.globalAlpha = 0.5 * (1 - q); s.g.fillStyle = '#fff1d2'; s.g.fillRect(s.X(-23 + i * 6.4 + Math.sin(q * 6 + i) * 1.2), s.Y(1.4 + q * 7), 1, 2); } } s.g.globalAlpha = 1;
    if (t > 3.9 && t < 5) s.mark('zzz', -40, 13); memory(s, 0.06);
  },
};
/** One, two, three, and then it falls. Until something is louder. */
const count: Shot = {
  len: 6.4, still: 3.2, draw: (s) => {
    const t = s.t, flash = t > 4 ? Math.exp(-(t - 4) * 2.6) : 0, hush = t > 4 && t < 6.2, x = 0; s.lens(1.6); s.camx = 2; s.set('span2', { road: 0 }); s.tint('#0c1030', 0.3); s.rain(80, 0.5);
    if (flash > 0.3) { const p: [number, number][] = [[26, 62], [21, 48], [27, 40], [22, 27], [25, 20]]; s.rod(p, '#fff6d8', 2, '#b98cff'); }
    s.who('mourne', x, hush ? 'raise' : t > 3.2 ? 'sad' : 'wrist', { bare: false, n: Math.floor(t * 2), mood: hush ? GLAD : t > 3.2 ? undefined : DOWN });
    // She keeps the score, and one is missing from it every time.
    [0.5, 1.3, 2.1].forEach((a, i) => { if (t > a && t < 4) { const X = -11 + i * 6; s.rod([[X, 33], [X + 1, 42]], '#fff1d2', Math.max(1, Math.round(s.k)), '#2a1a4a'); } }); if (t > 2.9 && t < 4) s.mark('?', 9, 36, '#b98cff');
    s.dark(0.3, [[x, 14, 40]], '#0a0a24'); if (flash > 0) s.tint('#e8e0ff', flash * (s.calm ? 0.24 : 0.7)); s.frame(0.7);
  },
};
/** Nobody signs anything until it is light. */
const page: Shot = {
  len: 6.2, still: 3, air: 'fire', draw: (s) => {
    const t = s.t; s.lens(1.36); s.camx = 0; s.set('pyre2', { road: 0 }); put(s, 'pyre', 40, 1, { shade: 24 }); s.who('four', -14, 'sad', { n: Math.floor(t * 0.8) });
    const l: Pt3[] = [[40, 16, 44 + s.flicker() * 2], [-10, 9, 18]]; s.dark(0.66, l, '#0a0618'); s.glow(l, 0.4, [220, 200, 255]); s.fire(40, 12, 0.9, true); s.shine(-9, 8, 7 + s.flicker(), 0.7, [255, 120, 50]);
    // They are yours.
    s.eyes([[-50, 9, '#cfc4ea'], [-41, 14, '#cfc4ea'], [-58, 17, '#cfc4ea'], [-36, 6, '#cfc4ea']]);
    s.who('priest', 13, t > 2.2 && t < 4 ? 'ask' : 'stand', { flip: true, item: '', n: Math.floor(t * 1.4), mood: t > 4.4 ? { eyes: 'up' } : undefined }); if (t > 2.2 && t < 3.8) s.mark('...', 10, 38); s.frame(0.7);
  },
};
/** The first one there ever was. */
const stick: Shot = {
  len: 6.2, still: 2.62, draw: (s) => {
    const t = s.t, [x, y, back] = met(t, 1.9, 52, 3), hit = t > 2.42 && t < 3, yes = t > 3.4 && t < 5.4; s.lens(1.6); s.camx = 0; s.set('cinder', { road: 6 }); s.tree('cinder', 'bush', 48, { z: 1.5, v: 1, y: 2 }); if (t < 1.9 && t > 0.6) s.eyes([[45, 9 + Math.sin(t * 9) * 0.6, '#fff2c0']]);
    if (t > 1.9 && back < 1) s.beast('ashling', x, { flip: back === 0, y, z: 0.7, pace: 9, tilt: back * 5 });
    s.who('you', -9, yes ? 'cheer' : hit ? 'swing' : 'hold', { item: yes ? '' : 'stick', n: Math.floor(t * 6) * (yes ? 1 : 0), mood: yes ? { mouth: 'open' } : hit ? { eyes: 'shut' } : t > 1 ? WIDE : DOWN }); if (yes) s.rod([[-20, 1], [-11, 2]], '#a56a3c', Math.max(1, Math.round(s.k)));
    s.who('wrenthen', -36, yes ? 'roar' : 'down', { y: -4, bare: true, item: '', n: Math.floor(t * (yes ? 8 : 1.4)), mood: yes ? undefined : says(t, 0.7, 1.8, SMILE) }); const n = Math.ceil((s.half + 44) / 88); for (let i = -n; i <= n; i++) put(s, 'ditch', i * 84 - 30, -8, { flip: !!(i & 1) });
    if (t > 0.9 && t < 1.9) s.mark('...', -9, 34); perfect(s, 4, 13, t - 2.54); if (yes) s.sparks(-9, 26, 10, 10, 18, ['#ffd34f', '#ffe99c', '#ffffff']); memory(s, 0.1);
  },
};
/** The back row moves its mouths. */
const ROW = [['old', -40], ['girl', -21], ['mother', 0], ['boy', 20], ['smith', 40]] as const;
export function row(s: Stage, y: number): void { const b = Math.floor(s.t * 2.6); ROW.forEach(([w, x], i) => { s.who(w, x, 'hold', { y, item: 'letter', n: 0, flip: x > 0, mood: { eyes: (b + i) % 5 ? 'open' : 'shut', mouth: (b + (i >> 1)) % 3 ? 'open' : undefined } }); const q = (s.t * 0.6 + i * 0.23) % 1; s.g.globalAlpha = 1 - q; s.mark('note', x + Math.sin(q * 5 + i) * 3, y + 29 + q * 17, `rgb(${TONES[i % 4]})`); s.g.globalAlpha = 1; }); }
const choir: Shot = {
  len: 7.4, still: 1.4, draw: (s) => {
    const t = s.t, off = t > 3.1 && t < 5.9, b = Math.floor(t * 2.6), l: Pt3[] = []; s.lens(1.36); s.camx = 0; s.set('reach2', { road: 0 }); s.tint('#0c1838', 0.2);
    for (const x of [-56, -28, 28, 56]) { put(s, 'candle', x, 27, { z: 1.2 }); s.fire(x, 38, 0.5); l.push([x, 38, 30]); }
    if (off) { const a = t - 3.1, fight = a > 0.7 && a < 1.9; if (a > 0.3) s.beast('mournmaw', 66 - Math.min(1, a) * 8 + (a > 1.9 ? (a - 1.9) * 40 : fight ? Math.sin(a * 22) * 2 : 0), { flip: true, z: 0.8, y: 10, drained: 1, pace: 8 }); if (fight) { perfect(s, 48, 26, (a - 0.7) % 0.42); } }
    for (const [w, x] of [['hale', -10], ['four', 11]] as const) { const q = off ? clamp((t - 3.1) / 0.7) * (1 - clamp((t - 5.1) / 0.8)) : 0, go = q > 0 && q < 1; s.who(w, lerp(x, x + 32, q), go ? 'walk' : q === 1 ? 'swing' : 'stand', { y: 10, bare: true, flip: go && t > 5, n: go ? undefined : Math.floor(t * 6), mood: go || q === 1 ? undefined : { mouth: b % 2 ? 'open' : undefined, eyes: w === 'hale' ? 'open' : 'up' } }); }
    // They have been practising since autumn, and see nothing else.
    row(s, -5);
    s.dark(0.34, l, '#060c24'); s.glow(l, 0.4); s.drift(16, ['#ffffff', '#cfe0ff'], 0.06); memory(s, 0.06);
  },
};
/** I will count, you hold the rod. */
const roof: Shot = {
  len: 5.8, still: 3.18, draw: (s) => {
    const t = s.t, flash = t > 3.05 ? Math.exp(-(t - 3.05) * 2.4) : 0, laugh = t > 2.2 && t < 5.2, lit = t > 3.05 && t < 3.5; s.lens(1.5); s.camx = 0; s.set('span2', { road: 0 }); s.tint('#0c1030', 0.34); s.rain(90, 0.5);
    const y = 13; if (lit) s.rod([[33, 74], [27, 60], [34, 50], [29, y + 32]], '#fff6d8', 2, '#b98cff');
    ridge(s, y);
    s.who('mourne', 0, laugh ? 'laugh' : t > 0.4 && t < 2.2 ? 'raise' : 'stand', { y, bare: true, n: Math.floor(t * (laugh ? 7 : 3)), mood: laugh ? undefined : SMILE }); s.who('four', 24, lit ? 'cheer' : 'hold', { y, bare: true, flip: true, n: lit ? Math.floor(t * 16) : 0 }); s.rod([[29, y + 6], [29, y + 31]], '#cdd6ea', Math.max(1, Math.round(s.k * 0.8)));
    // The laugh comes after two. It could already hear the third.
    [0.6, 1.4].forEach((a, i) => { if (t > a && t < 3) s.rod([[-7 + i * 5, y + 31], [-6 + i * 5, y + 38]], '#fff1d2', Math.max(1, Math.round(s.k))); }); if (lit) s.sparks(29, y + 30, 16, 10, 16, ['#fff6d8', '#b98cff', '#ffe99c']);
    if (flash > 0) s.tint('#e8e0ff', flash * (s.calm ? 0.24 : 0.66)); s.frame(0.7);
  },
};
/** You get in the boat. I will look. */
const ferry: Shot = {
  len: 7.6, still: 3.5, air: 'sea', draw: (s) => {
    const t = s.t, off = ease(t, 1.6, 7.4) * 58, go = t > 4.4; s.lens(1.3); s.camx = 0; river(s, 0.95); shore(s); boat(s, 19 + off, [['edda', 0], ['girl', 14]], { mood: undefined }); s.shine(27 + off, 18, 12 + s.flicker(), 0.7);
    s.who('you', go ? BANK - (t - 4.4) * 13 : BANK, go ? 'run' : t > 0.6 && t < 3.8 ? 'raise' : 'stand', { y: 4, bare: true, flip: go, n: go ? undefined : Math.floor(t * 4), item: '', mood: go ? undefined : { eyes: 'open' } }); if (t > 0.8 && t < 3 && off < 30) s.mark('...', 20 + off, 36);
    s.embers(30, undefined, 1.4); memory(s, 0.06);
  },
};
/** Nothing happens. Nobody says anything that you would write down. */
const supper: Shot = {
  len: 7, still: 3.4, air: 'fire', draw: (s) => {
    const t = s.t, joke = t > 2.6 && t < 4.8, l: Pt3[] = [[0, 20, 46 + s.flicker() * 2]]; s.lens(1.46); s.camx = 0; room(s); pane(s, 0, 30, sky(0, 0.62), { w: 15, h: 11 });
    const at = [['wrenthen', -33, 1], ['hale', -13, 1], ['mourne', 12, -1], ['four', 32, -1]] as const; at.forEach(([w, x, m], i) => s.who(w, x, joke && i !== 1 ? 'laugh' : (Math.floor(t * 0.8 + i * 0.7) % 2 && !joke) ? 'munch' : 'stand', { y: 4, bare: true, flip: m < 0, item: '', n: Math.floor(t * (joke && i !== 1 ? 7 : 3) + i), mood: joke ? (i === 1 ? { eyes: 'down', mouth: t > 3.6 ? 'smile' : undefined } : undefined) : undefined }));
    put(s, 'table', 0, -2, { z: 0.82 }); put(s, 'cloth', 0, -2.4, { z: 0.82 }); put(s, 'pot', 0, 6.6, { z: 0.9 }); put(s, 'candle', -22, 6.6); s.fire(-22, 15, 0.4); for (const [, x] of at) put(s, 'cup', x + (x < 0 ? 5 : -5), 6.6, { z: 1.1 });
    for (let j = 0; j < 6; j++) { const q = (t * 0.36 + j / 6) % 1; s.g.globalAlpha = 0.46 * (1 - q); s.g.fillStyle = '#fff1d2'; const c = 2 + (j % 2); s.g.fillRect(s.X(Math.sin(q * 7 + j * 2) * 3 + scatter(j, 5) * 6 - 3), s.Y(18 + q * 14), c, c); } s.g.globalAlpha = 1;
    s.dark(0.36, l, '#1a0c18'); s.glow(l, 0.5); if (joke && t < 3.6) s.mark('note', 12, 34, '#ffe99c'); memory(s, 0.1);
  },
};
/** By the names they have in core/olddays.ts. */
export const DAYS: Record<string, Shot> = { bread, pier: six, night, count, page, heartbeat: piece(gave, 2.2, 7.8, 5.6), ditch: stick, choir, swing: piece(chain, 0, 6, 4.6), roof, ferry, supper };
