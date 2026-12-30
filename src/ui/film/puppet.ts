import type { Who } from '../../core/data';
import { Pix, ramp, type Opt, type Pt } from '../pixel';
import { PAL, bust, eyesAt } from '../portraits';

/**
 * People who can act. The figures in the sanctuary have two steps and stand up straight;
 * in a film somebody walks, sits down, reaches for something, laughs, or looks away.
 * Every pose is drawn by hand in shapes, so it is as sharp close by as it is far off.
 */

// ---------------------------------------------------------------- who
/** People without a name, who only live in the films. */
export type Folk = 'baker' | 'girl' | 'boy' | 'tot' | 'mother' | 'old' | 'smith' | 'lamp'
  /** Wren when he was twelve, when he was forty, and halfway. */
  | 'lad' | 'wrenthen' | 'wrenmid'
  /** You when you were six, whoever listened for you, whoever kept a place for you, and whoever is still waiting for you on a hill. */
  | 'kid' | 'gran' | 'ferry' | 'rival' | 'priest';
export type Actor = Exclude<Who, 'wraith' | 'journal' | 'teller' | 'paper' | 'lantern'> | Folk;
// skin, cloth, hair, light, dark: the same five as everybody else.
const FOLK: Record<Folk, { pal: string[]; k: number; long?: boolean }> = {
  baker: { pal: ['#d9a07c', '#e8dcc4', '#8a4a34', '#fff5e4', '#33202a'], k: 1.04 },
  girl: { pal: ['#c98a66', '#d98a3c', '#3a2430', '#ffe08a', '#2c1a24'], k: 0.76, long: true },
  boy: { pal: ['#f0bd94', '#5f8f6a', '#9c4a2c', '#ffd04f', '#2c1a22'], k: 0.76 },
  tot: { pal: ['#a8704e', '#7a6cb0', '#2a1c26', '#ffd04f', '#2a1a22'], k: 0.62 },
  mother: { pal: ['#e2a98a', '#5a6f9c', '#5a3426', '#f6ead2', '#241826'], k: 1, long: true },
  old: { pal: ['#c98d6c', '#6d5a72', '#d8d2dc', '#c9b48a', '#241a26'], k: 0.94 },
  smith: { pal: ['#8a5a40', '#5a464c', '#2a1c20', '#c9b48a', '#1c1418'], k: 1.08 },
  lamp: { pal: ['#d9a37c', '#3f5470', '#6a4a38', '#ffcf5e', '#1c1a26'], k: 1 },
  lad: { pal: ['#b98a6a', '#3f7a6c', '#6b4428', '#ffd86b', '#2a1a22'], k: 0.76 },
  wrenthen: { pal: ['#b98a6a', '#3f7a6c', '#6b4428', '#ffd86b', '#2a1a22'], k: 1 },
  wrenmid: { pal: ['#b98a6a', '#3f7a6c', '#a3968c', '#ffd86b', '#2a1a22'], k: 1 },
  kid: { pal: ['#d49a72', '#a34545', '#4a2c2a', '#ffe9a0', '#2a1620'], k: 0.66 },
  gran: { pal: ['#d8a07c', '#56784e', '#d8d2dc', '#c98fae', '#2a1c24'], k: 0.94, long: true },
  ferry: { pal: ['#a88a78', '#8a7fae', '#4a4058', '#ffcf5e', '#221a30'], k: 1.04 },
  rival: { pal: ['#e8b48e', '#4a5a9c', '#d9b45c', '#f6ead2', '#241a2a'], k: 1.02 },
  priest: { pal: ['#c9a184', '#dcd2c4', '#b9b2c4', '#b7a0e8', '#2a2034'], k: 1.04, long: true },
};
const isFolk = (x: Actor): x is Folk => x in FOLK;
export const isActor = (x: string): boolean => x in FOLK || (x in PAL && !['journal', 'teller', 'paper', 'lantern'].includes(x));
export const sizeOf = (x: Actor): number => (isFolk(x) ? FOLK[x].k : x === 'pim' || x === 'wick' ? 0.74 : x === 'rook' || x === 'bram' ? 1.06 : 1);

// ---------------------------------------------------------------- how
/** Feet, knees, hands and head, in the measure of a figure of 26 dots that looks to the right. */
export interface Pose {
  /** Back foot, front foot. */
  feet: [number, number, number, number];
  /** Where the knees bend to; left out they are straight. */
  knees?: [number, number, number, number];
  /** How high the hips are; 7 is standing. */
  hip?: number;
  /** Leaning forward (positive) or back, in radians. */
  lean?: number;
  /** The head against the body: forward, up, and nodding (positive) or thrown back. */
  head?: [number, number, number];
  /** Back hand, front hand. */
  hands?: [number, number, number, number];
  eyes?: 'open' | 'shut' | 'up' | 'down' | 'wide';
  mouth?: 'open' | 'smile';
  /** Seen from behind. */
  back?: boolean;
  /** The whole body turned, for lying down: a quarter turn puts the head on the left. */
  turn?: number;
  /** Under a blanket from here down. */
  under?: boolean;
  /** Sitting on something high: the coat still goes round the hips. */
  seat?: boolean;
}
const walk = (n: number, far: number, bend = 0): Pose => {
  const q = n % 4, a = q === 0 ? far : q === 2 ? -far : 0, lift = q === 1 ? 2.2 : 0, lift2 = q === 3 ? 2.2 : 0;
  return { feet: [-a, -lift2, a, -lift], hip: q % 2 ? 7.6 : 7, lean: bend, hands: [-4 + a * 0.75, -7.4, 4 - a * 0.75, -7.4], head: [0, q % 2 ? 0.6 : 0, 0] };
};
/** Everything somebody can do here. `n` is the moment within it. */
export const POSES = {
  stand: (n: number): Pose => ({ feet: [-3, 0, 3, 0], head: [0, n % 2 ? -0.5 : 0, 0] }),
  walk: (n: number): Pose => walk(n, 4.4),
  tired: (n: number): Pose => ({ ...walk(n, 3), lean: 0.14, head: [1, -0.6, 0.16] }),
  run: (n: number): Pose => { const p = walk(n, 6.6, 0.26); return { ...p, hands: [-6 + p.feet[2] * 0.5, -11, 7 - p.feet[2] * 0.5, -11] }; },
  /** On a log or a chair about five dots high. */
  sit: (n: number): Pose => ({ feet: [6.4, 0, 8, 0], knees: [5, -5.6, 6.6, -5.6], hip: 4.8, hands: [2.6, -6.6, 6.4, -6.8], head: [0.4, n % 2 ? -0.4 : 0, 0.02] }),
  /** On the ground, with the knees up. */
  down: (n: number): Pose => ({ feet: [6.6, 0, 8.6, 0], knees: [3.8, -5.4, 5.6, -5.4], hip: 2.6, lean: -0.08, hands: [2.4, -5.8, 5.6, -5.8], head: [0.4, n % 2 ? -0.4 : 0, 0.05] }),
  kneel: (n: number): Pose => ({ feet: [-5, 0, 4.4, 0], knees: [-0.6, 0, 4.6, -5.4], hip: 4.2, lean: 0.16, hands: [1, -4.4, 7.4, -4.6], head: [1, n % 2 ? -0.4 : 0, 0.2], eyes: 'down' }),
  raise: (n: number): Pose => ({ feet: [-3.4, 0, 3.6, 0], lean: -0.05, hands: [-6.6, -7, 7.6, -21.5 - (n % 2) * 0.5], head: [0, 0, -0.08], eyes: 'up' }),
  hold: (n: number): Pose => ({ feet: [-3, 0, 3, 0], hands: [4.4, -9.6, 7, -9.8], head: [0, n % 2 ? -0.5 : 0, 0.08] }),
  reach: (n: number): Pose => ({ feet: [-4, 0, 3.6, 0], lean: 0.16, hands: [-5, -7.6, 11.4, -12.4 - (n % 2) * 0.4], head: [1.2, 0, 0.04] }),
  point: (n: number): Pose => ({ feet: [-3, 0, 3, 0], hands: [-6.5, -7, 11, -16.4 - (n % 2) * 0.4], head: [0.4, 0, -0.04] }),
  /** Going through the dark with a light held up in front. */
  light: (n: number): Pose => { const p = walk(n, 4.2); return { ...p, hands: [p.hands![0], p.hands![1], 9.4, -15.6 - (n % 2) * 0.6], head: [0.5, n % 2 ? 0.6 : 0, 0.02] }; },
  /** Something to eat, on your feet. */
  munch: (n: number): Pose => ({ feet: [-3, 0, 3, 0], hands: [4.6, -13.2, 5.6, -14.6 + (n % 2) * 1.2], head: [0.6, n % 2 ? -0.5 : 0, 0.06] }),
  /** A hand over the eyes, because it is better not to look. */
  palm: (n: number): Pose => ({ feet: [-3, 0, 3, 0], lean: 0.08, hands: [-5, -7, 4.6, -19.4], head: [1, -0.8, 0.24 + (n % 2) * 0.05], eyes: 'shut' }),
  /** Both arms round somebody. */
  hug: (n: number): Pose => ({ feet: [-3.6, 0, 2.6, 0], lean: 0.17, hands: [7.4, -9.6, 8.4, -12.6], head: [1.2, n % 2 ? -0.4 : 0, 0.2], eyes: 'shut', mouth: 'smile' }),
  laugh: (n: number): Pose => ({ feet: [-3, 0, 3, 0], lean: n % 2 ? -0.12 : -0.2, hands: [-1, -8, 3, -8.4], head: [-1.4, n % 2 ? 0 : -0.8, -0.38], eyes: 'shut', mouth: 'open' }),
  /** Laughing on the ground until it hurts. */
  roar: (n: number): Pose => ({ ...POSES.down(0), lean: n % 2 ? -0.16 : -0.3, hands: [-0.6, -5.4, 2.6, -5.8], head: [-1.4, n % 2 ? 0 : -0.8, -0.44], eyes: 'shut', mouth: 'open' }),
  /** Wiping the eyes with the back of a hand. */
  wipe: (n: number): Pose => ({ ...POSES.down(0), lean: 0.1, hands: [2.4, -5.8, 4.4 + (n % 2), -17], head: [0.6, -0.6, 0.24], eyes: 'shut' }),
  eat: (n: number): Pose => ({ ...POSES.sit(0), hands: [4.6, -13.4, 5.4, -14.8 + (n % 2) * 1.2], head: [0.8, n % 2 ? -0.5 : 0, 0.1] }),
  bow: (n: number): Pose => ({ feet: [-3, 0, 3, 0], lean: 0.5, hands: [-1, -6.4, 5, -7], head: [1.4, -0.6, 0.3 + (n % 2) * 0.04], eyes: 'down' }),
  /** The head to one side, the hands behind the back: asking something. */
  ask: (n: number): Pose => ({ feet: [-3, 0, 3, 0], lean: 0.1, hands: [3, -8.2, 5.4, -8.6], head: [1.6, 0, n % 2 ? 0.16 : 0.24], eyes: 'up' }),
  /** The head on one side, as you do when a clock has stopped. */
  cock: (n: number): Pose => ({ feet: [-3, 0, 3, 0], head: [2, -0.8, 0.42 + (n % 2) * 0.02], eyes: 'up' }),
  sad: (n: number): Pose => ({ feet: [-2.6, 0, 2.8, 0], lean: 0.1, hands: [-3.6, -5.8, 4.8, -5.6], head: [1.4, -1.4, 0.34 + (n % 2) * 0.03], eyes: 'down' }),
  back: (n: number): Pose => ({ feet: [-3, 0, 3, 0], head: [0, n % 2 ? -0.5 : 0, 0], back: true }),
  /** The arm with the stick behind the head, and then through. */
  wind: (n: number): Pose => ({ feet: [-5, 0, 3.4, 0], lean: -0.2, hands: [2.4, -13, -4.6, -21 - (n % 2)], head: [0.4, 0, 0.02], eyes: 'wide' }),
  swing: (n: number): Pose => ({ feet: [-5.6, 0, 6, 0], knees: [-3, -4, 5.4, -4.6], hip: 6, lean: 0.3, hands: [2, -10, 11.4, -9 - (n % 2) * 0.5], head: [1.2, 0, 0.08] }),
  jump: (n: number): Pose => ({ feet: [-3.4, -1.6 - (n % 2), 3, -2.2], knees: [-3.6, -4.2, 3.6, -4.8], hands: [-8, -13, 8, -13.4], head: [0, 0.6, -0.06], mouth: 'smile', eyes: 'open' }),
  cheer: (n: number): Pose => ({ feet: [-3.4, 0, 3.4, 0], hands: [-8, -21 - (n % 2), 8, -21.6 + (n % 2)], head: [0, 0, -0.1], mouth: 'open' }),
  lie: (n: number): Pose => ({ feet: [-1.6, 0, 1.6, 0], hands: [-1.6, -9, 2.6, -9.6], head: [0, n % 2 ? -0.3 : 0, 0], turn: -Math.PI / 2, eyes: 'shut' }),
  /** Awake in bed. */
  bed: (n: number): Pose => ({ ...POSES.lie(n), eyes: 'open' }),
  fall: (n: number): Pose => ({ feet: [-7, -3, 5, -1], hip: 7, lean: -0.7, hands: [-9, -17, 6, -21 - (n % 2)], head: [-1, 0, -0.3], eyes: 'wide', mouth: 'open' }),
  /** Somebody who does not let go. */
  pull: (n: number): Pose => ({ feet: [-7, 0, 1.6, 0], knees: [-5, -4.4, 2.6, -5], hip: 5.4, lean: -0.42, hands: [8.4, -9.8, 9.8, -9 - (n % 2) * 0.4], head: [0, 0, 0.2], eyes: 'shut' }),
  row: (n: number): Pose => { const q = n % 4, a = [0.3, 0, -0.34, 0][q]; return { ...POSES.sit(0), lean: a, hands: [7 + a * 9, -9 + (q === 3 ? -2 : 0), 8 + a * 9, -9.6 + (q === 3 ? -2 : 0)] }; },
  /** Pushing down on something that lies on a table, and letting it come up again. */
  knead: (n: number): Pose => ({ feet: [-3, 0, 3, 0], lean: n % 2 ? 0.2 : 0.03, hands: n % 2 ? [3.4, -10.2, 7, -10.6] : [2.4, -13.2, 6, -13.8], head: [0.6, n % 2 ? -0.8 : 0.2, 0.16], eyes: 'down', mouth: n % 2 ? undefined : 'smile' }),
  /** One end of a rope. */
  spin: (n: number): Pose => { const a = (n % 4) * (Math.PI / 2); return { feet: [-3, 0, 3, 0], hands: [-5.4, -7.4, 7 + Math.sin(a) * 1.6, -11.6 - Math.cos(a) * 3.4], head: [0.3, n % 2 ? -0.4 : 0, 0], mouth: 'smile' }; },
  /** Letting something fly. */
  toss: (n: number): Pose => ({ feet: [-4.6, 0, 4, 0], lean: 0.2, hands: [-6, -8, 9.6, -19 + (n % 2) * 2], head: [0.8, 0, -0.1], eyes: 'up', mouth: 'smile' }),
  /** On hands and knees, with an ear to the ground. */
  listen: (n: number): Pose => ({ feet: [-6.4, 0, -4.4, 0], knees: [-2, 0, 0, 0], hip: 4.6, lean: 1.06, hands: [6, -8, 7.4, -9.4], head: [0.6, -1.2, 0.34 + (n % 2) * 0.05], eyes: 'shut', mouth: 'smile' }),
  /** On the edge of something, with the legs hanging down. */
  dangle: (n: number): Pose => ({ feet: n % 2 ? [2.6, 0.2, 7.4, -1.2] : [4, 0, 5.8, 0], knees: [4.4, -7, 6, -7.2], hip: 8.2, seat: true, hands: [-1.6, -5.6, 6.4, -7.2], head: [0.4, n % 2 ? -0.4 : 0, 0.02] }),
  giggle: (n: number): Pose => ({ ...POSES.dangle(n), lean: n % 2 ? -0.16 : -0.28, hands: [-3.4, -5.8, 3.6, -8.6], head: [-1.4, n % 2 ? 0 : -0.7, -0.4], eyes: 'shut', mouth: 'open' }),
  /** The same, with something to eat. */
  nibble: (n: number): Pose => ({ ...POSES.dangle(0), hands: [3.4, -13.4, 5.2, -14.8 + (n % 2) * 1.2], head: [0.8, n % 2 ? -0.5 : 0, 0.1] }),
  /** Off to somewhere, with both fists. */
  march: (n: number): Pose => { const p = walk(n, 5.6, 0.17); return { ...p, hands: [-4.6 + p.feet[2] * 0.7, -6.2, 5.4 - p.feet[2] * 0.7, -6.4], head: [1.2, n % 2 ? 0.5 : 0, 0.12], eyes: 'down' }; },
  /** On the toes, and lower than the sacks. */
  sneak: (n: number): Pose => { const p = walk(n, 3.4, 0.42); return { ...p, hip: 5.6, knees: [p.feet[0] + 2.4, -4, p.feet[2] + 2.4, -4.2], hands: [4, -10, 7, -11 - (n % 2) * 0.6], head: [1.4, 0, -0.2], eyes: 'wide' }; },
  /** At a table with a pen. */
  write: (n: number): Pose => ({ ...POSES.sit(0), lean: 0.14, hands: [4.4, -10.4, 9.4 + (n % 3) * 0.7, -10.8 + (n % 2) * 0.3], head: [1, n % 2 ? -0.3 : 0, 0.26], eyes: 'down' }),
  /** Loud enough for the other side of the valley. */
  call: (n: number): Pose => ({ feet: [-3.4, 0, 3.6, 0], lean: -0.06, hands: [5.4, -15.6, 6.8, -15 - (n % 2) * 0.3], head: [0.4, 0, -0.16], eyes: n % 2 ? 'shut' : 'open', mouth: 'open' }),
  /** One hand round the other wrist. */
  wrist: (n: number): Pose => ({ ...POSES.down(n), hands: [6.2, -8.8, 7.4, -8.4], head: [0.8, n % 2 ? -0.4 : 0, 0.2], eyes: 'down' }),
  /** On one knee, and somebody has hold of your arm. */
  held: (n: number): Pose => ({ ...POSES.kneel(n), lean: -0.04, hands: [-4, -5, 6.4, -20], head: [0, 0, -0.24], eyes: 'up' }),
  /** Standing the same way, thirty years later: the arm a little out, as if it is being held. */
  kept: (n: number): Pose => ({ feet: [-3, 0, 3, 0], hands: [-5.4, -7, 9.6, -11.4], head: [0, n % 2 ? -0.5 : 0, 0.06] }),
  /** Flat on the edge with both arms down. */
  catch: (n: number): Pose => ({ feet: [-12.6, -0.6, -10.6, 0], knees: [-8, -0.6, -6, 0], hip: 2.4, lean: 1.32, hands: [6, -4, 7 + (n % 2) * 0.4, -4.6], head: [0.4, -0.6, -0.5], eyes: 'shut' }),
  climb: (n: number): Pose => ({ feet: [n % 2 ? -1 : 0.6, 0, n % 2 ? 1.6 : 0, -3], hands: [4.6, n % 2 ? -20 : -16, 5.4, n % 2 ? -15 : -20], head: [0, 0, -0.16], eyes: 'up' }),
} satisfies Record<string, (n: number) => Pose>;
export type Act = keyof typeof POSES;
/** How many moments a movement has. */
export const BEATS: Partial<Record<Act, number>> = { walk: 4, tired: 4, run: 4, row: 4, spin: 4, light: 4 };

// ---------------------------------------------------------------- what they carry
/** Colours for things in the hand, after the five of whoever holds them. */
const THINGS = ['#8a5a3a', '#ffcf5e', '#efe2c2', '#b9c4d8', '#b4553c', '#c98a4a', '#fff2c0', '#6b8f4e'];
const WOOD = 5, BRASS = 6, PAGE = 7, STEEL = 8, RED = 9, CRUST = 10, FLAME = 11, GREEN = 12;
export const ITEMS = ['jar', 'spanner', 'pie', 'spoon', 'lantern', 'dead', 'stick', 'bread', 'half', 'cup', 'book', 'pole', 'oar', 'sack', 'letter', 'ladder', 'flower', 'dough', 'pan', 'needle', 'twig', 'pen', 'plate', 'can', 'bundle', 'bowl', 'boot', 'list'] as const;
export type Item = (typeof ITEMS)[number];
function carry(p: Shape, it: Item, x: number, y: number, act: Act): void {
  switch (it) {
    case 'lantern': case 'dead': {
      const f = it === 'lantern'; p.limb(x, y, x, y + 2, 0.8, 0.8, 4, { t: 1 }); p.poly([[x - 2.8, y + 2.6], [x, y + 0.8], [x + 2.8, y + 2.6]], 4, { d: 1 });
      p.poly([[x - 2.3, y + 2.6], [x + 2.3, y + 2.6], [x + 2.8, y + 7.4], [x - 2.8, y + 7.4]], f ? BRASS : STEEL, { t: f ? 4 : 1 }); if (f) p.ell(x, y + 5.2, 1.2, 1.9, FLAME, { soft: true, t: 4 }); p.limb(x - 2.9, y + 7.8, x + 2.9, y + 7.8, 1, 1, 4, { t: 1 }); return;
    }
    case 'stick': { const [a, b, c, d] = act === 'wind' ? [1, 3, -7, -9] : act === 'swing' ? [-4, -2, 11, 3] : act === 'raise' ? [0, 7, 0.6, -8] : [0.4, 10, 0, -9]; p.limb(x + a, y + b, x + c, y + d, 1.5, 1.8, WOOD); return; }
    case 'pole': p.limb(x + 0.4, y + 10, x + 0.4, y - 22, 1.3, 1.1, WOOD); p.ell(x + 0.6, y - 23, 1.3, 1.9, FLAME, { soft: true, t: 4 }); return;
    case 'oar': p.limb(x - 4, y - 2, x + 12, y + 11, 1.4, 1.4, WOOD); p.limb(x + 11, y + 10, x + 15, y + 13.5, 3, 3.6, WOOD, { d: 1 }); return;
    case 'bread': p.ell(x + 1.4, y - 0.4, 4.2, 2.3, CRUST); for (const q of [-1, 1.4, 3.6]) p.limb(x + q, y - 1.8, x + q + 0.8, y - 0.4, 0.8, 0.8, PAGE, { soft: true, t: 3 }); return;
    case 'half': p.poly([[x - 1, y + 1.6], [x + 0.4, y - 2.6], [x + 4, y + 1]], PAGE, { t: 4 }); p.limb(x - 0.2, y - 0.4, x + 2.6, y + 1.2, 1, 1, GREEN, { soft: true }); p.limb(x + 0.4, y - 2.6, x + 4, y + 1, 0.9, 0.9, CRUST, { soft: true, t: 2 }); return;
    case 'twig': p.limb(x - 3, y + 1.2, x + 4.6, y - 1.4, 1.4, 1.2, WOOD); return;
    case 'dough': p.ell(x + 1, y - 1, 3.6, 2.2, PAGE, { t: 4 }); return;
    case 'cup': p.poly([[x, y - 2.4], [x + 3.4, y - 2.4], [x + 3, y + 1.6], [x + 0.4, y + 1.6]], PAGE); p.ell(x + 4, y - 0.4, 1.1, 1.1, PAGE, { t: 2 }); return;
    case 'book': p.poly([[x - 2.4, y - 1.6], [x + 1, y - 0.6], [x + 5, y - 2.4], [x + 5, y - 1], [x + 1, y + 1], [x - 2.4, y]], PAGE, { t: 4 }); p.limb(x - 2.6, y + 0.6, x + 1, y + 1.6, 1, 1, RED); p.limb(x + 1, y + 1.6, x + 5.2, y - 0.2, 1, 1, RED); return;
    case 'letter': p.poly([[x - 0.6, y - 2.6], [x + 4, y - 3.2], [x + 4.4, y + 0.8], [x - 0.2, y + 1.2]], PAGE, { t: 4 }); return;
    case 'sack': p.ell(x - 1, y + 3, 4, 4.6, PAGE, { d: -1 }); p.limb(x - 2, y - 1, x, y - 1, 1.6, 1.6, WOOD); return;
    case 'ladder': for (const q of [-1.6, 2]) p.limb(x + q - 5, y + 7, x + q + 6, y - 12, 1.3, 1.3, WOOD); for (let i = 0; i < 6; i++) p.limb(x - 5 + i * 1.8, y + 5 - i * 3.1, x - 1 + i * 1.8, y + 6 - i * 3.1, 0.9, 0.9, WOOD, { t: 3, soft: true }); return;
    case 'flower': p.limb(x, y + 2, x + 0.6, y - 4, 0.8, 0.8, GREEN); p.ell(x + 0.6, y - 5, 1.8, 1.7, RED); p.ell(x + 0.6, y - 5, 0.7, 0.7, BRASS, { soft: true, t: 4 }); return;
    case 'pan': p.ell(x + 5, y - 0.6, 3.4, 1.7, 4, { d: 1 }); p.limb(x, y, x + 3, y - 0.4, 1.2, 1.2, 4, { d: 1 }); return;
    case 'pen': p.limb(x + 0.4, y + 1.6, x + 3, y - 4.6, 0.8, 1.6, PAGE); return;
    case 'plate': p.ell(x + 4, y - 0.4, 5, 1.5, PAGE); p.ell(x + 4, y - 0.8, 3, 0.7, PAGE, { t: 2, soft: true }); return;
    case 'bowl': p.poly([[x, y - 2], [x + 8, y - 2], [x + 6.4, y + 1.8], [x + 1.6, y + 1.8]], RED); return;
    case 'can': p.poly([[x + 0.4, y - 1.6], [x + 5, y - 1.6], [x + 5.4, y + 3], [x, y + 3]], STEEL); p.limb(x + 4.6, y - 1, x + 9.4, y - 3.6, 1.3, 0.8, STEEL); return;
    case 'bundle': p.ell(x + 0.6, y - 0.6, 4.6, 3.2, RED); p.ell(x + 2.8, y - 2, 2, 1.9, 0, { t: 4 }); p.ell(x + 3.4, y - 1.8, 0.4, 0.4, 4, { t: 0, soft: true }); return;
    case 'boot': p.poly([[x - 1, y - 4], [x + 2.6, y - 4], [x + 2.8, y], [x + 6, y + 1], [x + 6, y + 2.6], [x - 1, y + 2.6]], WOOD); p.ell(x + 1.4, y - 1, 1.1, 1.1, BRASS, { soft: true, t: 3 }); return;
    case 'list': p.poly([[x - 0.6, y - 4], [x + 4.6, y - 4.6], [x + 5.2, y + 5.4], [x, y + 6]], PAGE, { t: 4 }); for (let i = 0; i < 4; i++) p.limb(x + 0.8, y - 2 + i * 1.9, x + 3.8, y - 2.4 + i * 1.9, 0.5, 0.5, WOOD, { soft: true, t: 1 }); return;
    case 'jar': p.poly([[x - 1.6, y + 2.4], [x - 2, y - 3.4], [x - 0.8, y - 5.4], [x + 3.4, y - 5.4], [x + 4.6, y - 3.4], [x + 4.2, y + 2.4]], STEEL, { t: 3 }); p.ell(x + 1.3, y - 0.8, 2, 2.3, FLAME, { soft: true, t: 4 }); p.limb(x - 0.8, y - 6, x + 3.4, y - 6, 1.7, 1.7, BRASS); return;
    case 'spanner': p.limb(x - 0.6, y + 4.6, x + 1.6, y - 5.4, 1.7, 1.7, STEEL); p.ell(x + 2, y - 7, 2.5, 2.4, STEEL); p.ell(x + 2.6, y - 8.4, 1.1, 1.5, 4, { t: 0, soft: true }); return;
    case 'pie': p.ell(x + 3.4, y + 0.6, 6, 1.7, STEEL, { d: -1 }); p.ell(x + 3.4, y - 1, 5.2, 2.6, CRUST); for (const q of [-2, 0.4, 2.8]) p.limb(x + 3 + q, y - 2.6, x + 3.8 + q, y - 1, 0.8, 0.8, 4, { soft: true, t: 2 }); return;
    case 'spoon': p.limb(x, y + 2.6, x + 1.6, y - 4, 1.2, 1.2, STEEL); p.ell(x + 2, y - 5.8, 1.7, 2.2, STEEL, { t: 4 }); return;
    case 'needle': p.poly([[x - 1, y - 2], [x + 4, y - 1.4], [x + 5, y + 3], [x - 1, y + 3.4]], RED); return;
  }
}

// ---------------------------------------------------------------- drawing them
/** Pix, or something that turns and shifts before it draws. */
export interface Shape {
  ell(cx: number, cy: number, rx: number, ry: number, mat: number, o?: Opt): unknown;
  poly(pts: Pt[], mat: number, o?: Opt): unknown;
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, mat: number, o?: Opt): unknown;
}
/** Turned around a point and then moved. */
export function turned(p: Shape, a: number, cx: number, cy: number, dx = 0, dy = 0): Shape & { at: (x: number, y: number) => Pt } {
  const c = Math.cos(a), s = Math.sin(a), at = (x: number, y: number): Pt => [cx + dx + (x - cx) * c - (y - cy) * s, cy + dy + (x - cx) * s + (y - cy) * c], flip = Math.abs(s) > 0.7;
  return {
    at,
    ell: (x, y, rx, ry, m, o) => { const [X, Y] = at(x, y); return p.ell(X, Y, flip ? ry : rx, flip ? rx : ry, m, o); },
    poly: (pts, m, o) => p.poly(pts.map(([x, y]) => at(x, y)), m, o),
    limb: (x0, y0, x1, y1, w0, w1, m, o) => { const [a0, b0] = at(x0, y0), [a1, b1] = at(x1, y1); return p.limb(a0, b0, a1, b1, w0, w1, m, o); },
  };
}
/** What makes somebody themselves: on the head, and on the body. The same shapes as in the sanctuary. */
const HEAD: Partial<Record<Actor, (p: Shape, back: boolean) => void>> = {
  wren: (p, b) => { if (!b) p.poly([[-2, -18], [0, -13], [4, -14], [5, -18]], 2); },
  bram: (p, b) => { p.poly([[-6, -20], [-3, -27], [4, -27], [7, -20]], 3); if (!b) p.limb(-2, -17, 5, -17, 2, 2, 2); },
  maud: (p) => { p.ell(2, -26, 2.8, 2.4, 2); },
  lull: (p) => { p.poly([[-6, -14], [-6, -22], [-2, -26], [4, -26], [7, -21], [6, -14], [4, -21], [-3, -22]], 1); },
  fray: (p) => { p.poly([[-6, -21], [-6, -27], [-2, -25], [1, -29], [4, -25], [8, -27], [7, -21]], 2); },
  averil: (p) => { p.poly([[-6, -10], [-6, -22], [-2, -26], [4, -26], [7, -21], [7, -10], [4, -20], [-3, -21]], 2); },
  rook: (p) => { p.limb(-4, -22, 6, -22, 2.4, 2.4, 3); },
  ilse: (p) => { p.ell(-1, -26, 2.6, 2.2, 2); },
  mourne: (p) => { for (const s of [-1, 1]) p.poly([[s * 2, -25], [s * 6, -29], [s * 5, -23]], 3); },
  jory: (p) => { p.poly([[-6, -21], [-4, -26], [4, -27], [6, -23], [9, -21]], 1); },
  tam: (p, b) => { if (!b) p.poly([[-2, -17], [0, -14], [4, -15], [5, -18]], 2); },
  edda: (p) => { p.poly([[-6, -21], [-4, -26], [4, -26], [6, -21]], 1); },
  quill: (p, b) => { p.poly([[-9, -22], [9, -22], [4, -24], [3, -29], [-3, -29], [-4, -24]], 1); if (!b) p.poly([[3, -19], [9, -17], [4, -16]], 0); },
  baker: (p) => { p.ell(-1, -26.5, 4.6, 3, 3); p.limb(-5, -24, 5, -24, 2, 2, 3, { d: -1 }); },
  girl: (p) => { p.limb(-5, -20, -8, -12, 2.4, 1.6, 2); p.ell(-7.4, -13, 1.2, 1, 3, { soft: true, t: 4 }); },
  boy: (p) => { p.ell(0.4, -23.4, 5.4, 3.2, 2); p.poly([[-3, -25], [-1, -29], [1.4, -26]], 2, { soft: true }); p.poly([[3.6, -24], [6.6, -22], [5, -20.4]], 2, { soft: true }); },
  tot: (p) => { p.ell(0, -26, 2, 1.8, 2); },
  mother: (p) => { p.poly([[-6, -12], [-6.4, -22], [-1, -26.6], [5, -25], [6, -20], [2, -23.4], [-3, -21], [-3, -12]], 2); },
  old: (p, b) => { if (!b) p.poly([[-1, -17], [0, -14], [4, -14.4], [5, -17]], 2); p.poly([[-7, -22], [-3, -26], [5, -26], [9, -22]], 1); },
  smith: (p, b) => { if (!b) p.poly([[-2, -18], [0, -13.6], [4, -14], [5.4, -18]], 2); },
  priest: (p) => { p.poly([[-6, -21.4], [-5.4, -29], [0.4, -34], [6, -29], [7, -21.4]], 1); p.limb(-5.8, -22.6, 6.8, -22.6, 1.8, 1.8, 3, { d: -1 }); p.limb(0.5, -31, 0.5, -26, 1, 1, 3, { soft: true }); },
  lamp: (p) => { p.poly([[-6, -22], [-4, -27], [4, -27], [6, -22]], 1); p.limb(-7, -21.6, 8, -21.6, 1.8, 1.8, 1, { d: -1 }); },
  lad: (p) => { p.ell(0.2, -23.6, 5.4, 3, 2); p.poly([[-3.4, -25], [-2.6, -29], [0.4, -26.4], [2, -28.6], [3, -25]], 2, { soft: true }); },
  wrenthen: (p, b) => { if (!b) p.poly([[-2, -18], [0, -13.6], [4, -14.4], [5, -18]], 2); },
  wrenmid: (p, b) => { if (!b) p.poly([[-2, -18], [0, -13.2], [4, -14.2], [5, -18]], 2); },
  kid: (p) => { p.ell(0, -23.6, 5.6, 3.4, 2); p.poly([[-5, -22], [-7.4, -25.4], [-3, -25]], 2, { soft: true }); p.poly([[-1, -26], [1.6, -30], [3, -25.6]], 2, { soft: true }); },
  gran: (p) => { p.ell(-2.4, -26, 3, 2.6, 2); p.poly([[-5.6, -18], [-6, -22.6], [-1, -26], [5, -25], [5.6, -21.4], [1, -23.4], [-3, -21]], 2); },
  ferry: (p, b) => { p.poly([[-6.4, -13], [-6.8, -22], [-2.4, -27.4], [3, -27], [7, -22.4], [5.4, -21.4], [2, -24], [-2.4, -22], [-3.4, -13]], 1); if (!b) p.poly([[-1, -17], [0.4, -12], [4, -13], [5, -17]], 2); },
  rival: (p) => { p.poly([[-5.6, -20], [-6.6, -25], [-1, -28], [6, -26], [8, -23], [3, -24], [-2, -21.6]], 2); p.limb(-5, -19, -7.4, -13, 2, 1.2, 2, { soft: true }); },
};
const BODY: Partial<Record<Actor, (p: Shape, back: boolean) => void>> = {
  pim: (p) => { p.poly([[-5, -16], [5, -16], [6, -12], [-5, -12]], 3); },
  maud: (p, b) => { if (!b) p.poly([[-4, -13], [4, -13], [5, -4], [-5, -4]], 3, { d: -1 }); },
  lull: (p, b) => { if (!b) p.poly([[5, -6], [6, -9], [8, -9], [9, -6]], 3, { t: 4 }); },
  fray: (p) => { p.poly([[-6, -4], [-5, -14], [-1, -14], [-2, -4]], 3); },
  ott: (p, b) => { if (!b) p.poly([[-4, -15], [0, -13], [5, -15], [3, -11], [-2, -11]], 3, { t: 4 }); },
  jory: (p) => { p.poly([[-4, -15], [4, -15], [3, -12], [-3, -12]], 3); },
  edda: () => undefined,
  baker: (p, b) => { if (!b) p.poly([[-4, -13], [4, -13], [5, -4], [-5, -4]], 3, { t: 4 }); },
  smith: (p, b) => { if (!b) p.poly([[-4, -13], [4, -13], [5, -3], [-5, -3]], 2, { d: 1 }); },
  mother: (p, b) => { if (!b) p.poly([[-3.6, -10], [3.6, -10], [5, -2], [-5, -2]], 3, { d: -1 }); },
  priest: (p, b) => { if (!b) p.poly([[-1.6, -15], [2.6, -15], [3.4, -2], [-2.4, -2]], 3); },
  gran: (p, b) => { p.poly([[-5.4, -15.4], [5, -15.6], [6.4, -9.4], [b ? 0 : 1.4, -8], [-6.4, -9.4]], 3); },
  rival: (p, b) => { if (!b) p.limb(-4, -14, 4.6, -5, 1.6, 1.6, 3, { t: 4 }); },
};
/** Whose hood goes round the whole head, and whose hair does. */
const HOOD: readonly Actor[] = ['hale', 'you', 'four', 'ferry'], BEARD: readonly Actor[] = ['wren', 'wrenthen', 'wrenmid', 'tam', 'bram', 'old', 'smith', 'ferry'];
/** What somebody always has with them, unless they carry something else. */
const OWN: Partial<Record<Actor, Item>> = { edda: 'pole', averil: 'lantern' };

const pics = new Map<string, HTMLCanvasElement>();
export interface Wear { act: Act; n: number; item?: Item | ''; k: number; /** Burned out of the picture. */ gone?: boolean; mood?: Pick<Pose, 'eyes' | 'mouth'> }
/** Room around the feet, in the measure of the figure: left and right, up, and down. */
const WIDE = 25, HIGH = 48, LOW = 13;
/** One pose of one person. The feet are in the middle, `drop(k)` above the bottom edge. */
export function pose(who: Actor, w: Wear, fresh?: () => void): HTMLCanvasElement {
  const item = w.item ?? OWN[who] ?? '', key = `${who}|${w.act}|${w.n}|${item}|${w.k}|${w.gone ? 1 : 0}|${w.mood?.eyes ?? ''}${w.mood?.mouth ?? ''}`;
  let c = pics.get(key);
  if (c) return c;
  // Whoever is only rehearsing may want to do this another time.
  fresh?.();
  const k = w.k * sizeOf(who), p = new Pix(Math.ceil(WIDE * 2 * w.k), Math.ceil((HIGH + LOW) * w.k), [...(isFolk(who) ? FOLK[who].pal : PAL[who]), ...THINGS].map(ramp));
  p.view(Math.round(WIDE * w.k), Math.round(HIGH * w.k), k);
  body(p, who, { ...POSES[w.act](w.n), ...w.mood }, w.act, item, k);
  c = p.bake(w.gone ? [18, 9, 14] : undefined);
  // A film shows a few dozen poses at a time; what was used longest ago goes first.
  if (pics.size > 420) pics.delete(pics.keys().next().value as string);
  pics.set(key, c);
  return c;
}
export const drop = (k: number): number => Math.ceil((HIGH + LOW) * k) - Math.round(HIGH * k);

function body(pix: Pix, who: Actor, q: Pose, act: Act, item: Item | '', k: number): void {
  const p: Shape = q.turn ? turned(pix, q.turn, 0, 0, 12, -4.4) : pix, near = k > 1.35;
  if (who === 'wick') return flameChild(p, q);
  const hip = q.hip ?? 7, lift = 7 - hip, [bx, by, fx, fy] = q.feet, kn = q.knees, hands = q.hands ?? [-6.5, -7, 6.5, -7], skirt = isFolk(who) && !!FOLK[who].long;
  // Everything above the hips turns around them.
  const top = turned(p, q.lean ?? 0, 0, -4, 0, lift), [hx, hy, nod] = q.head ?? [0, 0, 0], skull = turned(top, nod, 0, -15, hx, -hy);
  const arm = (x: number, y: number, side: -1 | 1): void => {
    const sx = side * 4.6, sy = -13.2, far = Math.hypot(x - sx, y - sy), mx = (sx + x) / 2 + (side < 0 ? -1 : 0.4) * Math.max(0, 1.6 - far * 0.08), my = (sy + y) / 2 + Math.max(0, 7 - far) * 0.34;
    top.limb(sx, sy, mx, my, 2.7, 2.5, 1); top.limb(mx, my, x, y, 2.5, 2.1, 1); top.ell(x, y, 1.35, 1.35, 0, { soft: !near });
  };
  const leg = (x: number, y: number, a: number, b: number | null): void => {
    const o: Opt = { t: near ? undefined : 1, d: -1 };
    if (b === null) p.limb(a, -hip, x, y - 0.6, 3.4, 3, 4, o); else { p.limb(a > 0 ? 1.4 : -1.4, -hip + 0.6, a, b, 3.6, 3.2, 4, o); p.limb(a, b, x, y - 0.6, 3.2, 2.8, 4, o); }
    p.limb(x - 0.4, y - 0.5, x + 1.7, y - 0.3, 2.2, 1.9, 4, { t: 1 });
  };
  if (kn) { leg(bx, by, kn[0], kn[1]); leg(fx, fy, kn[2], kn[3]); } else { leg(bx, by, -2.2, null); leg(fx, fy, 2.2, null); }
  arm(hands[0], hands[1], -1);
  if (kn && (hip < 6 || q.seat)) p.poly([[-5.4, -hip + 3], [-4.6, -hip - 3], [4.6, -hip - 3], [5.6, -hip + 2]], 1);
  top.poly(skirt ? [[-7, -2.4], [-4.3, -15], [4.3, -15], [7, -2.4]] : who === 'tam' ? [[-7, -2], [-5, -15], [5, -15], [7, -2]] : [[-6, -4], [-4.5, -15], [4.5, -15], [6, -4]], 1);
  if (near) { top.limb(-5, -7.6, 5, -7.6, 1.1, 1.1, 4, { soft: true, t: 1 }); if (!q.back) top.limb(0.6, -14, 0.8, -8.4, 0.7, 0.7, 1, { soft: true, t: 1 }); }
  BODY[who]?.(top, !!q.back);
  // The head: hood or hair round it, the face, and what is on it.
  const wrap = HOOD.includes(who) ? 1 : 2;
  skull.ell(0, -20, 5.5, 5.6, wrap);
  if (q.back) { skull.ell(0.2, -19.6, 5, 5.1, wrap, { soft: true }); if (wrap === 1) skull.limb(0, -24, 0.4, -16, 0.9, 0.9, 1, { soft: true, t: 1 }); }
  else {
    skull.ell(1, -19, 4.2, 4.4, 0);
    if (near && who === 'you') skull.poly([[-2.6, -20.6], [-1.6, -23.2], [2, -23.8], [4.8, -21.6], [2.8, -22], [0.6, -21]], 2, { soft: true });
  }
  HEAD[who]?.(skull, !!q.back);
  if (!q.back && who !== 'four') eyes(skull, who, q, near);
  if (item) carry(top, item, hands[2], hands[3], act);
  arm(hands[2], hands[3], 1);
}
function eyes(p: Shape, who: Actor, q: Pose, near: boolean): void {
  const m = who === 'mourne' ? 3 : 4, t = who === 'mourne' ? 4 : 0, e = q.eyes ?? 'open';
  for (const x of [1, 4]) {
    if (e === 'shut') { p.limb(x - 0.5, -18.6, x + 0.9, -18.6, 0.7, 0.7, 4, { t: 0, soft: true }); continue; }
    const y = -18.8 + (e === 'up' ? -1 : e === 'down' ? 1 : 0), s = e === 'wide' ? 0.95 : 0.66;
    p.ell(x + 0.2, y, near ? s * 0.92 : s, near ? s * 1.3 : s, m, { t, soft: true });
    if (near && t === 0) p.ell(x + 0.55, y - 0.45, 0.3, 0.3, FLAME, { t: 4, soft: true });
  }
  const beard = BEARD.includes(who);
  if (q.mouth === 'open') p.ell(2.6, beard ? -15.8 : -16.2, 1.2, near ? 1.3 : 1, 4, { t: 0, soft: true });
  else if (near && !beard) p.limb(1.7, -16.2, 3.5, q.mouth === 'smile' ? -16.7 : -16.2, 0.6, 0.6, 4, { t: 1, soft: true });
  if (near) p.ell(-0.6, -17.2, 0.9, 0.6, 0, { d: -1, soft: true });
}
/** Wick is six, and made of fire. */
function flameChild(p: Shape, q: Pose): void {
  const a = (q.feet[2] - q.feet[0]) / 6, y = (q.hip ?? 7) - 7;
  p.poly([[-6, -y], [-7, -8 - y], [-4, -15 - y], [-1 + a, -23 - y], [3, -14 - y], [6 - a, -17 - y], [7, -7 - y], [5, -y]], 1, { soft: true }); p.ell(0, -9 - y, 4.2, 5, 0, { soft: true, t: 3 }); p.limb(2.5, -2 - y, 3, -y, 3, 3, 4);
  for (const x of [-1, 2]) p.ell(x + 0.3, -9.6 - y, 0.7, 0.8, 4, { t: 0, soft: true });
}
/** Where the front hand is, seen from the feet, so that a light can hang from it. */
export function handOf(who: Actor, act: Act, n: number, k: number, flip = false): Pt {
  const q = POSES[act](n), f = sizeOf(who) * k, a = q.lean ?? 0, [x, y] = [q.hands?.[2] ?? 6.5, q.hands?.[3] ?? -7], hip = 7 - (q.hip ?? 7);
  const X = x * Math.cos(a) - (y + 4) * Math.sin(a), Y = -4 + x * Math.sin(a) + (y + 4) * Math.cos(a) + hip;
  return [Math.round(X * f) * (flip ? -1 : 1), Math.round(Y * f)];
}

// ---------------------------------------------------------------- close by
export interface Look { eyes?: 'open' | 'shut' | 'half' | 'up' | 'down' | 'wide'; mouth?: 'shut' | 'open' | 'smile' | 'chew' | 'oh'; /** Wet eyes. */ tear?: boolean; /** Before his hair turned white. */ then?: boolean }
const faces = new Map<string, HTMLCanvasElement>();
/** A face that fills the picture, `k` times as large as in a conversation. */
export function face(who: Exclude<Actor, Folk | 'four' | 'wick'>, k: number, l: Look = {}): HTMLCanvasElement {
  const key = `${who}|${k}|${l.eyes ?? ''}|${l.mouth ?? ''}|${l.tear ? 1 : 0}${l.then ? 1 : 0}`;
  let c = faces.get(key);
  if (c) return c;
  const p = new Pix(Math.ceil(52 * k), Math.ceil(50 * k), (l.then ? FOLK.wrenthen.pal : PAL[who]).map(ramp)), lit = who === 'mourne', y = eyesAt(who), e = l.eyes ?? 'open', child = who === 'pim', m = child ? -14.5 : who === 'ilse' ? -18.5 : -20;
  p.view(Math.round(26 * k), Math.ceil(50 * k), k);
  bust(p, who);
  for (const x of [-0.2, 6.8]) {
    const Y = y + 0.9 + (e === 'up' ? -0.9 : e === 'down' ? 1 : 0);
    if (e === 'shut' || e === 'down') { p.limb(x - 1.5, y + 1.5, x + 1.5, y + 1.7, 0.9, 0.9, 4, { t: 0, soft: true }); continue; }
    p.ell(x, y + 0.8, 1.9, e === 'wide' ? 2.2 : 1.8, 0, { t: 4, soft: true }); p.ell(x + 0.25, Y, 1.15, e === 'half' ? 1 : e === 'wide' ? 1.7 : 1.5, lit ? 3 : 4, { t: lit ? 4 : 0, soft: true }); p.ell(x + 0.7, Y - 0.6, 0.45, 0.45, 3, { t: 4, soft: true });
    if (e === 'half') p.limb(x - 1.8, y - 0.2, x + 1.9, y - 0.1, 1.5, 1.5, 0, { t: 2, soft: true });
  }
  for (const [x, s] of [[-0.2, -1], [6.8, 1]]) p.limb(x - 1.7, y - 2.6 - (e === 'wide' || e === 'up' ? 1 : 0) + (s < 0 ? 0.3 : 0), x + 1.7, y - 2.6 - (e === 'wide' || e === 'up' ? 1 : 0) + (s > 0 ? 0.3 : 0), 0.9, 0.9, 2, { t: 1, soft: true });
  p.limb(4.4, y + 2.4, 4.8, y + 4, 1, 1.5, 0, { t: 2, soft: true });
  const beard = who === 'wren' || who === 'tam' || who === 'bram', X = 3;
  if (who !== 'quill') {
    if (l.mouth === 'open') p.ell(X, m + 0.4, 2.1, 1.7, 4, { t: 0, soft: true }); else if (l.mouth === 'oh') p.ell(X, m + 0.3, 1.1, 1.2, 4, { t: 0, soft: true });
    else if (l.mouth === 'chew') { p.ell(X + 0.8, m, 2.2, 0.8, 4, { t: 0, soft: true }); p.ell(X + 4.4, m - 1.2, 1.9, 1.7, 0, { t: 3, soft: true }); } else p.limb(X - 1.9, m, X + 1.9, m - (l.mouth === 'smile' ? 0.9 : 0), 0.8, 0.8, 4, { t: beard ? 0 : 1, soft: true });
    if (l.mouth === 'smile') p.limb(X - 1.9, m, X - 2.5, m - 0.8, 0.7, 0.7, 4, { t: beard ? 0 : 1, soft: true });
  }
  if (l.tear) { p.ell(8.2, y + 3.4, 0.7, 1.1, 3, { t: 4, soft: true }); }
  c = p.bake();
  if (faces.size > 40) faces.delete(faces.keys().next().value as string);
  faces.set(key, c);
  return c;
}
