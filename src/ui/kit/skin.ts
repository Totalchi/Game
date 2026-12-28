import type { El } from '../../core/data';
import { big } from '../gear';
import { hex, mix, type RGB } from '../pixel';
import { pixicon } from './icons';

/**
 * What the game is made of: oak for everything that stays put, paper for what you read, brass for what you press.
 * Every frame is drawn here pixel by pixel, at exactly the size the screen needs, and handed to the stylesheet as a picture.
 */
export const TONE = {
  ink: '#2a1a2e', oak0: '#3d2430', oak1: '#5c3628', oaka: '#70432b', oak2: '#7d4c30', oak3: '#a56a3c', oak4: '#d39a5c',
  paper: '#f2e0b5', paper1: '#fbf0d0', paper2: '#e6cd98', paper3: '#c79f62', paper4: '#96683f',
  lamp: '#ffbe3a', lamp1: '#ffe99c', lamp2: '#c8761a', lamp3: '#87440f',
  leaf: '#84c04c', leaf1: '#c6e986', leaf2: '#4d8a34', leaf3: '#2c5a2a',
  ember: '#dc5038', ember1: '#ff9a72', ember2: '#9c2c30', ember3: '#5f1c2a', cloth: '#bb3b2c',
  stone: '#8f8794', stone1: '#bdb5bd', stone2: '#655c6e', stone3: '#443c50',
} as const;
/** Light, plain, shade and deep of every sign. */
export const SIGN: Record<El, [string, string, string, string]> = { ember: ['#ffab7a', '#ef5a38', '#b4371f', '#6d1f22'], tide: ['#8fdcff', '#2f9fdc', '#17699f', '#143c63'], bloom: ['#b6ea84', '#58ab48', '#2f7a38', '#1f4c30'], storm: ['#fff0a0', '#fbbb2c', '#bf7a10', '#6f420c'], hollow: ['#ffb4d6', '#e35f9f', '#9c3069', '#561c42'] };
type Tone = keyof typeof TONE;
type Px = Tone | RGB | null;

/** The world is drawn in larger dots than the boards around it: this many real pixels each, for a window of w by h. A phone held upright shows a narrow strip of it, and a tall one. */
export const dotOf = (w: number, h: number): number => Math.max(1, Math.floor(h > w && !big() ? Math.min(w / 180, h / 290) : Math.min(w / 256, h / (big() ? 126 : 118))));
/** How many real pixels one drawn pixel takes on this screen, and the same in css pixels. */
export let K = 3;
export let PX = 3;
/** How high the ribbon with the name of the region is, in dots. */
export let RIB = 22;
const cache = new Map<string, string>();

/** A picture drawn by asking for every pixel, blown up to whole screen pixels. */
function shot(w: number, hgt: number, at: (x: number, y: number) => Px, k = K): string {
  const c = document.createElement('canvas');
  c.width = w * k;
  c.height = hgt * k;
  const g = c.getContext('2d')!;
  for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) {
    const p = at(x, y);
    if (!p) continue;
    g.fillStyle = typeof p === 'string' ? TONE[p] : `rgb(${p.map(Math.round).join(',')})`;
    g.fillRect(x * k, y * k, k, k);
  }
  return `url(${c.toDataURL()})`;
}
/** Always the same speck in the same place. */
const speck = (x: number, y: number, s = 0): number => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

/** Steps of a pixel corner: how far row y is cut in for a corner of this size. */
const CUT: Record<number, number[]> = { 0: [], 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1] };
/** How deep a pixel lies inside a box with cut corners: 0 is the outline, -1 is outside it. */
function depth(x: number, y: number, w: number, hgt: number, cut: number): number {
  const X = Math.min(x, w - 1 - x), Y = Math.min(y, hgt - 1 - y), c = CUT[cut];
  const d = Math.min(X, Y), a = Y < c.length ? X - c[Y] : d, b = X < c.length ? Y - c[X] : d;
  const q = Math.min(d, a, b);
  // The outline follows the corner, so whatever touches the outside through a side counts as outline as well.
  return q < 0 ? -1 : q;
}
const lit = (x: number, y: number, w: number, hgt: number): boolean => (x < w - 1 - x ? x : w - 1 - x) <= (y < hgt - 1 - y ? y : hgt - 1 - y) ? x < w / 2 : y < hgt / 2;

interface Box { w: number; h: number; cut: number; c: number }
const BOX = {
  win: { w: 48, h: 48, cut: 3, c: 12 }, paper: { w: 40, h: 40, cut: 2, c: 8 }, inset: { w: 28, h: 28, cut: 1, c: 6 }, plank: { w: 60, h: 36, cut: 2, c: 8 }, slot: { w: 24, h: 24, cut: 2, c: 6 },
  gold: { w: 20, h: 20, cut: 2, c: 6 }, leaf: { w: 20, h: 20, cut: 2, c: 6 }, wood: { w: 20, h: 20, cut: 2, c: 6 }, ember: { w: 20, h: 20, cut: 2, c: 6 }, off: { w: 20, h: 20, cut: 2, c: 6 }, pale: { w: 20, h: 20, cut: 2, c: 6 },
  cell: { w: 22, h: 22, cut: 2, c: 5 }, cellon: { w: 22, h: 22, cut: 2, c: 5 }, strap: { w: 40, h: 14, cut: 1, c: 6 },
  tag: { w: 16, h: 13, cut: 1, c: 4 }, tip: { w: 20, h: 20, cut: 2, c: 5 }, post: { w: 44, h: 44, cut: 1, c: 11 },
  bar: { w: 14, h: 9, cut: 1, c: 3 }, ribbon: { w: 44, h: 22, cut: 0, c: 0 }, pick: { w: 24, h: 24, cut: 2, c: 8 }, night: { w: 28, h: 28, cut: 2, c: 7 }, moff: { w: 26, h: 30, cut: 2, c: 7 },
  lit: { w: 20, h: 20, cut: 2, c: 6 }, fine: { w: 20, h: 20, cut: 2, c: 6 }, warn: { w: 20, h: 20, cut: 2, c: 6 }, field: { w: 20, h: 20, cut: 1, c: 6 },
  mEmber: { w: 26, h: 30, cut: 2, c: 7 }, mTide: { w: 26, h: 30, cut: 2, c: 7 }, mBloom: { w: 26, h: 30, cut: 2, c: 7 }, mStorm: { w: 26, h: 30, cut: 2, c: 7 }, mHollow: { w: 26, h: 30, cut: 2, c: 7 },
} satisfies Record<string, Box>;
type Kind = keyof typeof BOX;

const wood = (x: number, y: number, a: Tone, b: Tone, seed: number): Tone => (speck(Math.floor(x / 7) + Math.floor(y * 3.7), y, seed) < 0.24 ? b : a);
/** Paper is never quite even. */
const page = (x: number, y: number): Px => { const v = speck(x, y, 3); return v > 0.985 ? 'paper2' : v < 0.03 ? 'paper1' : 'paper'; };

const DRAW: Record<Kind, (x: number, y: number, b: Box) => Px> = {
  // A window: an oak frame with brass corners around a sheet of paper.
  win: (x, y, { w, h: H, cut, c }) => {
    const d = depth(x, y, w, H, cut), L = lit(x, y, w, H), X = Math.min(x, w - 1 - x), Y = Math.min(y, H - 1 - y), cap = X < c - 2 && Y < c - 2 && d < 6;
    if (d < 0) return null;
    if (d === 0) return 'ink';
    if (d < 6) {
      if (cap) {
        if (X === c - 3 || Y === c - 3) return 'lamp3';
        if (X === 4 && Y === 4) return 'lamp3'; if (X === 3 && Y === 3) return 'lamp1';
        return d === 1 ? (L ? 'lamp1' : 'lamp') : d === 5 ? 'lamp3' : d === 4 ? 'lamp2' : 'lamp';
      }
      if (X === c - 2 && Y < 6 || Y === c - 2 && X < 6) return 'oak0';
      return d === 1 ? (L ? 'oak4' : 'oak2') : d === 5 ? (L ? 'oak0' : 'oak1') : wood(Y < 6 ? x : y, Y < 6 ? y : x, d === 4 ? 'oak2' : 'oak3', 'oak2', 1);
    }
    if (d === 6) return 'ink';
    if (d === 7) return y < H / 2 && Y <= X ? 'paper3' : x < w / 2 && X <= Y ? 'paper2' : 'paper';
    return page(x, y);
  },
  // A loose sheet.
  paper: (x, y, { w, h: H, cut }) => {
    const d = depth(x, y, w, H, cut);
    if (d < 0) return null;
    if (d === 0) return 'paper4';
    if (d === 1) return y < H / 2 && Math.min(y, H - 1 - y) <= Math.min(x, w - 1 - x) ? 'paper1' : y > H / 2 ? 'paper3' : 'paper2';
    return page(x, y);
  },
  // A darker field on a sheet.
  inset: (x, y, { w, h: H, cut }) => {
    const d = depth(x, y, w, H, cut);
    if (d < 0) return null;
    if (d === 0) return y > H / 2 && y === H - 1 ? 'paper1' : 'paper3';
    return speck(x, y, 5) > 0.98 ? 'paper3' : 'paper2';
  },
  // A board: what hangs from the top of the window.
  plank: (x, y, { w, h: H, cut }) => {
    const d = depth(x, y, w, H, cut), X = Math.min(x, w - 1 - x), Y = Math.min(y, H - 1 - y);
    if (d < 0) return null;
    if (d === 0) return 'ink';
    if (y === 1) return 'oak4'; if (y === H - 2) return 'oak0';
    if (d === 1) return x < w / 2 ? 'oak3' : 'oak1';
    if (X === 3 && Y === 3) return 'lamp'; if (X === 4 && Y === 4 || X === 3 && Y === 4 || X === 4 && Y === 3) return 'oak0';
    return speck(Math.floor(x / 9) + Math.floor(y * 2.3), y, 2) < 0.2 ? 'oaka' : 'oak2';
  },
  // A dark hollow with nothing in it, so what lies behind shows its colour.
  slot: (x, y, { w, h: H, cut }) => {
    const d = depth(x, y, w, H, cut);
    if (d < 0) return null;
    if (d === 0) return 'ink';
    if (d === 1) return lit(x, y, w, H) ? 'oak4' : 'oak2';
    if (d === 2) return 'oak1';
    return d === 3 ? 'ink' : null;
  },
  pick: (x, y, { w, h: H, cut }) => {
    const d = depth(x, y, w, H, cut), X = Math.min(x, w - 1 - x), Y = Math.min(y, H - 1 - y);
    if (d < 0) return null;
    if (d === 0) return 'ink';
    if (d < 3) return d === 1 ? 'lamp1' : 'lamp';
    if (d === 3) return X < 7 && Y < 7 ? 'lamp2' : 'ink';
    return d === 4 && X < 7 && Y < 7 ? 'ink' : null;
  },
  gold: (x, y, b) => knob(x, y, b, 'lamp1', 'lamp', 'lamp2', 'lamp3'), leaf: (x, y, b) => knob(x, y, b, 'leaf1', 'leaf', 'leaf2', 'leaf3'), ember: (x, y, b) => knob(x, y, b, 'ember1', 'ember', 'ember2', 'ember3'),
  wood: (x, y, b) => knob(x, y, b, 'oak4', 'oak2', 'oak1', 'oak0'), off: (x, y, b) => knob(x, y, b, 'paper2', 'paper3', 'paper4', 'oak1'), pale: (x, y, b) => knob(x, y, b, 'paper1', 'paper', 'paper3', 'paper4'),
  // Paper with a coloured rim: picked or ready, done, or careful.
  lit: (x, y, b) => rim(x, y, b, 'lamp1', 'lamp', 'lamp2', 'lamp3'), fine: (x, y, b) => rim(x, y, b, 'leaf1', 'leaf', 'leaf2', 'leaf3'), warn: (x, y, b) => rim(x, y, b, 'ember1', 'ember', 'ember2', 'ember3'),
  // Where you can write.
  field: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'oak1' : d === 1 && (y === 1 || x === 1) ? 'paper3' : 'paper1'; },
  // A pouch on the belt, or one place in a row.
  cell: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : d === 1 ? (lit(x, y, w, H) ? 'oak4' : 'oak2') : mix(hex('#4a2b34'), hex('#33202e'), y / H) as RGB; },
  cellon: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : d === 1 ? (lit(x, y, w, H) ? 'lamp1' : 'lamp') : d === 2 ? 'lamp2' : mix(hex('#a4592c'), hex('#6d3428'), y / H) as RGB; },
  // Leather, with a seam along both edges.
  strap: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : (y === 3 || y === H - 4) && x % 4 < 2 && d > 2 ? 'oak4' : y === 1 ? 'oak3' : y === H - 2 ? 'oak0' : 'oak1'; },
  // A name on the map: a strip of dark wood.
  tag: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : y === 1 ? 'oak1' : 'oak0'; },
  // What comes up when you point at something.
  tip: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : d === 1 ? (y > H / 2 ? 'paper3' : 'paper1') : 'paper'; },
  // A notice, pinned to the world at its corners.
  post: (x, y, { w, h: H, cut, c }) => {
    const d = depth(x, y, w, H, cut), X = Math.min(x, w - 1 - x), Y = Math.min(y, H - 1 - y), pin = Math.hypot(X - 5, Y - 5);
    if (d < 0) return null;
    if (d === 0) return 'ink';
    if (X < c && Y < c && y < H / 2) { if (pin < 1.2) return X === x && y <= 5 && x <= 5 ? 'lamp1' : 'lamp'; if (pin < 2.3) return 'lamp3'; if (pin < 3.3 && y > 5) return 'paper3'; }
    if (d === 1) return y > H / 2 && Y <= X ? 'paper3' : y < H / 2 && Y <= X ? 'paper1' : 'paper2';
    if (d === 3 && !(X < c && Y < c)) return speck(x, y, 9) < 0.72 ? 'paper2' : 'paper';
    return page(x, y);
  },
  bar: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : y === 1 ? 'oak0' : 'oak1'; },
  // Cloth with two tails, cut in three: the ends and what goes in between.
  ribbon: (x, y, { w, h: H }) => {
    const X = Math.min(x, w - 1 - x), tail = X < 12, low = y > 4;
    if (tail) {
      if (!low) return null;
      const notch = Math.max(0, 5 - Math.abs(y - (H + 4) / 2)); if (X < notch) return null;
      if (X === notch || y === 5 || y === H - 1 || X === 11 && y >= H - 4) return 'ink';
      return y === 6 ? 'cloth' : X > 8 ? 'ember3' : 'ember2';
    }
    if (y > H - 5) return X < 13 && y < H - 1 ? 'ink' : null;
    if (y === 0 || y === H - 5 || X === 12) return 'ink';
    return y === 1 ? 'ember1' : y > H - 8 ? 'ember2' : 'cloth';
  },
  // For the hours after dark: the fight, and whatever is said there.
  night: (x, y, { w, h: H, cut }) => {
    const d = depth(x, y, w, H, cut);
    if (d < 0) return null;
    if (d === 0) return 'ink'; if (d === 1) return lit(x, y, w, H) ? 'oak4' : 'oak2'; if (d === 2) return 'ink';
    return mix(hex('#33203a'), hex('#2a1a2e'), y / H) as RGB;
  },
  moff: (x, y, { w, h: H, cut }) => { const d = depth(x, y, w, H, cut); return d < 0 ? null : d === 0 ? 'ink' : y >= H - 4 ? (y === H - 4 ? 'oak1' : 'oak0') : d === 1 ? (lit(x, y, w, H) ? 'oak2' : 'oak1') : mix(hex('#553542'), hex('#432a38'), y / H) as RGB; },
  mEmber: (x, y, b) => tile('ember')(x, y, b), mTide: (x, y, b) => tile('tide')(x, y, b), mBloom: (x, y, b) => tile('bloom')(x, y, b), mStorm: (x, y, b) => tile('storm')(x, y, b), mHollow: (x, y, b) => tile('hollow')(x, y, b),
};
/** What a creature can do, in the colour of its element: a glazed tile in an oak rim. */
const tile = (el: El) => (x: number, y: number, { w, h: H, cut }: Box): Px => {
  const d = depth(x, y, w, H, cut), [a, b, c, e] = SIGN[el].map(hex);
  if (d < 0) return null;
  if (d === 0) return 'ink';
  if (y >= H - 4) return y === H - 4 ? c : e;
  if (d === 1) return y < 3 ? a : x < w / 2 ? mix(a, b, 0.5) as RGB : c;
  return y === H - 5 ? c : mix(b, c, Math.min(1, 0.3 + (y / H) * 0.75)) as RGB;
};
/** A button: light on top, a lip below that disappears when you press it. */
function knob(x: number, y: number, { w, h: H, cut }: Box, a: Tone, b: Tone, c: Tone, e: Tone): Px {
  const d = depth(x, y, w, H, cut);
  if (d < 0) return null;
  if (d === 0) return 'ink';
  if (y >= H - 4) return y === H - 4 ? c : e;
  return d === 1 && (y === 1 || y === 2 && (x < 4 || x > w - 5)) ? a : d === 1 ? (x < w / 2 ? a : c) : y === H - 5 ? c : b;
}
function rim(x: number, y: number, { w, h: H, cut }: Box, a: Tone, b: Tone, c: Tone, e: Tone): Px {
  const d = depth(x, y, w, H, cut);
  if (d < 0) return null;
  if (d === 0) return 'ink';
  if (y >= H - 4) return y === H - 4 ? c : e;
  return d === 1 ? (y === 1 ? a : b) : d === 2 || y === H - 5 ? b : 'paper1';
}
/** The same button, held down: a little lower, and without the lip. */
const down = (kind: Kind) => (x: number, y: number): Px => { const b = BOX[kind], v = y - 2; if (v < 0) return null; const p = DRAW[kind](x, v, b); return y >= b.h - 2 ? (depth(x, y, b.w, b.h, b.cut) < 0 ? null : y === b.h - 1 ? 'ink' : DRAW[kind](x, b.h - 6, b)) : p; };

/** The stops along the road: discs that lie on the ground. */
const DISC: Record<string, [Tone, Tone, Tone, Tone]> = { lock: ['stone1', 'stone', 'stone2', 'stone3'], open: ['paper1', 'paper', 'paper3', 'oak1'], here: ['lamp1', 'lamp', 'lamp2', 'lamp3'], elite: ['ember1', 'ember', 'ember2', 'ember3'], far: ['stone', 'stone2', 'stone3', 'oak0'] };
const DW = 22, DH = 20;
const disc = (k: string) => (x: number, y: number): Px => {
  const [a, b, c, e] = DISC[k], q = (cy: number, rx: number, ry: number): number => ((x + 0.5 - DW / 2) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2, spike = k === 'elite' || k === 'far';
  if (spike) for (const sx of [-1, 1]) { const X = (x + 0.5 - DW / 2) * sx; if (X > 5.5 && X < 10.5 && y < 5 && X - 6 >= (4 - y) * 0.9) return X - 7 >= (4 - y) * 0.9 && X < 9.6 ? c : 'ink'; }
  if (q(8.5, 10, 8.2) <= 1) return q(8.5, 8.9, 7.1) > 1 ? 'ink' : q(8.5, 7.6, 5.9) > 1 ? (y < 7 ? a : c) : b;
  return q(11.4, 10, 8.2) <= 1 ? (q(10.4, 8.9, 7.6) <= 1 ? e : 'ink') : null;
};

/** One, two or three small stars in a row, as they lie under a stop. */
const STAR = ['..#..', '#####', '.###.', '#.#.#'];
const stars = (n: number) => (x: number, y: number): Px => {
  const on = (a: number, b: number): boolean => { const k = Math.floor(a / 7), q = a - k * 7; return a >= 0 && k < n && q < 5 && STAR[b]?.[q] === '#'; }, X = x - 1, Y = y - 1;
  return on(X, Y) ? (Y < 1 || STAR[Y - 1]?.[X % 7] !== '#' ? 'lamp1' : 'lamp') : on(X - 1, Y) || on(X + 1, Y) || on(X, Y - 1) || on(X, Y + 1) ? 'ink' : null;
};

/** Focus: a drop of light in a brass ring, or an empty ring. */
const gem = (on: boolean) => (x: number, y: number): Px => { const d = Math.hypot(x - 5, y - 5); return d > 5.5 ? null : d > 4.6 ? 'ink' : d > 3.5 ? (y < 5 ? 'lamp1' : 'lamp2') : on ? hex(d < 1.6 && x < 6 && y < 5 ? '#ffffff' : y < 4 ? '#bfeaff' : y < 7 ? '#5fc0f4' : '#2a86c8') : hex(y < 4 ? '#22131f' : '#3d2430'); };
/** The rounds of a stage: done, now, still to come. */
const pip = (a: Tone, b: Tone) => (x: number, y: number): Px => { const d = Math.abs(x - 4) + Math.abs(y - 4); return d > 4 ? null : d === 4 ? 'ink' : y < 4 ? a : b; };

/** Points at whatever the keyboard is on. */
const HAND = ['##........', '#@##......', '#@@@##....', '#@@@@@##..', '#@@@@@@@#.', '#@@@@@@@#.', '#ooooo##..', '#ooo##....', '#o##......', '##........'];
const point = (x: number, y: number): Px => { const c = HAND[y]?.[x]; return !c || c === '.' ? null : c === '#' ? 'ink' : c === '@' ? (y < 4 ? 'paper1' : 'lamp1') : 'lamp'; };

const PRESS: Kind[] = ['gold', 'leaf', 'wood', 'ember', 'pale', 'off', 'lit', 'fine', 'warn', 'mEmber', 'mTide', 'mBloom', 'mStorm', 'mHollow'];
export const frameOf = (kind: Kind, pressed = false): string => {
  const key = `${kind}${pressed}${K}/${BOX[kind].h}`;
  let v = cache.get(key);
  if (!v) { const b = BOX[kind]; v = shot(b.w, b.h, pressed ? down(kind) : (x, y) => DRAW[kind](x, y, b)); cache.set(key, v); }
  return v;
};
/** The pointer: an arrow, and a glove over whatever can be pressed. Sixteen dots high, two pixels a dot, because browsers refuse larger ones near the edge. */
const ARROW = ['##..........', '#o#.........', '#oo#........', '#ooo#.......', '#oooo#......', '#ooooo#.....', '#oooooo#....', '#ooooooo#...', '#oooooooo#..', '#ooooooosss#', '#oooosss####', '#oos#oo#....', '#os##oo#....', '##...#oo#...', '.....#ss#...', '......##....'];
const GLOVE = ['....##.......', '...#oo#......', '...#oo#......', '...#oo#......', '...#oo###....', '...#oo#oo##..', '.###oo#oo#o#.', '#oo#oooooo#o#', '#ooooooooooo#', '.#oooooooooo#', '..#oooooooos#', '..#ooooooosd#', '...#oooossd#.', '...#########.', '...#ggggghh#.', '...#########.'];
const HUE: Record<string, string> = { '#': '#2a1a2e', o: '#fff6dc', s: '#e6cd98', d: '#c79f62', g: '#ffbe3a', h: '#c8761a' };
function pointer(rows: string[], x: number, y: number, dpr: number): string {
  const z = dpr >= 1.5 ? 4 : 2, c = document.createElement('canvas');
  c.width = c.height = 16 * z;
  const g = c.getContext('2d')!;
  rows.forEach((r, j) => [...r].forEach((q, i) => { if (HUE[q]) { g.fillStyle = HUE[q]; g.fillRect(i * z, j * z, z, z); } }));
  const u = `url(${c.toDataURL()})`;
  return `${z === 4 ? `image-set(${u} 2x)` : u} ${x * 2} ${y * 2}`;
}
let sheet: HTMLStyleElement | null = null, was = 0, large = false;
/** Work out the sizes for this window, and hand the pictures over. On a phone the dots are finer than the letters ask for: at least 195 of them next to each other, and 330 the long way. */
export function dress(): void {
  const wide = big(), dpr = window.devicePixelRatio || 1, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, short = Math.min(innerWidth, innerHeight) * dpr, long = Math.max(innerWidth, innerHeight) * dpr;
  const k = Math.max(1, wide ? Math.round((rem / 5.25) * dpr) : Math.floor(Math.min(short / 195, long / 330)));
  document.documentElement.style.setProperty('--dot', `${dotOf(innerWidth * dpr, innerHeight * dpr) / dpr}px`);
  if (sheet && k === K && PX === k / dpr && rem === was && wide === large) return;
  was = rem;
  large = wide;
  K = k;
  PX = k / dpr;
  // Two lines stand on the ribbon, 34 px together. Where the dots are small, it needs more of them.
  RIB = BOX.ribbon.h = wide ? 22 : Math.max(22, Math.ceil(((34 * rem) / 16 + 1) / PX + 4.4));
  const vars = [`--px:${PX}px`, `--k:${K}`, `--rib:${RIB}`];
  for (const kind of Object.keys(BOX) as Kind[]) vars.push(`--f-${kind}:${frameOf(kind)}`);
  for (const kind of PRESS) vars.push(`--p-${kind}:${frameOf(kind, true)}`);
  for (const k of Object.keys(DISC)) vars.push(`--s-${k}:${shot(DW, DH, disc(k))}`);
  vars.push(`--s-focus:${shot(11, 11, gem(true))}`, `--s-nofocus:${shot(11, 11, gem(false))}`, `--s-pip0:${shot(9, 9, pip('oak1', 'oak0'))}`, `--s-pip1:${shot(9, 9, pip('ember1', 'ember'))}`, `--s-pip2:${shot(9, 9, pip('lamp1', 'lamp'))}`);
  for (const n of [1, 2, 3]) vars.push(`--s-stars${n}:${shot(n * 7, 6, stars(n))}`);
  // A small diamond, five dots across: next to the name of what is rare.
  vars.push(`--p-gem:${shot(7, 5, (x, y) => (Math.abs(x - 2) + Math.abs(y - 2) < 3 && x < 5 ? 'paper1' : null))}`);
  vars.push(`--s-point:${shot(10, 10, point)}`, `--c-arrow:${pointer(ARROW, 0, 0, dpr)}`, `--c-glove:${pointer(GLOVE, 5, 0, dpr)}`);
  vars.push(`--i-gem:url(${pixicon('essence')!.toDataURL()})`);
  // Drawings are eighteen dots wide. Small ones between the words, larger ones beside them, and the ones on the belt.
  const icon = (want: number): number => (18 * Math.max(1, Math.round((want * rem * dpr) / 18))) / dpr;
  vars.push(`--i1:${icon(1.2)}px`, `--i2:${icon(wide ? 2.2 : 1.75)}px`, `--i3:${18 * PX}px`);
  // Letters of the big face are ten dots high. At a whole number of screen pixels per dot they are perfectly sharp.
  const dot = 56 / 3 / dpr, sharp = (want: number): number => Math.max(1, Math.round((want * rem) / dot)) * dot;
  const [t0, t1, t2, t3] = wide ? [1.45, 2.1, 3.2, 5] : [1.45, 1.8, 2.6, 3.4];
  vars.push(`--t0:${sharp(t0)}px`, `--t1:${sharp(t1)}px`, `--t2:${sharp(t2)}px`, `--t3:${sharp(t3)}px`);
  sheet ??= document.head.appendChild(document.createElement('style'));
  sheet.textContent = `:root{${vars.join(';')}}`;
}
