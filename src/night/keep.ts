import { RARITIES, SP, SPECIES, type El, type Rarity } from '../core/data';

/**
 * What stays when a night is over: sparks, the gatehouse, your level as a keeper, the songbook, how well every creature knows
 * you, and the omens you can call upon yourself. Only rules in here. Why it is built this way: docs/NIGHT.md.
 */

// ------------------------------------------------------------ the gatehouse
export type UpId = 'lantern' | 'wick' | 'doors' | 'bell' | 'bowl' | 'bag' | 'pocket' | 'bench';
export interface Up { id: UpId; name: string; icon: string; cost: readonly number[]; step: number; text: (n: number) => string }
const FIVE = [15, 40, 90, 170, 280] as const;
export const UPS: readonly Up[] = [
  { id: 'lantern', name: 'Bigger Lantern', icon: 'lamp', cost: FIVE, step: 8, text: (n) => `Begin every night with ${n} more light.` },
  { id: 'wick', name: 'Longer Wick', icon: 'flame', cost: FIVE, step: 2, text: (n) => `${n} more light comes back after every wave.` },
  { id: 'doors', name: 'Oak Doors', icon: 'shield', cost: FIVE, step: 8, text: (n) => `Leaders you did not drive off cost ${n}% less light.` },
  { id: 'bell', name: 'Gate Bell', icon: 'bell', cost: FIVE, step: 8, text: (n) => `Your side hits ${n}% harder.` },
  { id: 'bag', name: 'Deep Bag', icon: 'shuffle', cost: [25, 100, 240], step: 1, text: (n) => `${n === 1 ? 'Once' : n === 2 ? 'Twice' : `${n} times`} a night you may ask for other charms.` },
  { id: 'bowl', name: 'Full Bowl', icon: 'cookie', cost: [40, 130, 280], step: 1, text: (n) => `Your first friend brings ${n} more of its kind.` },
  { id: 'pocket', name: 'Full Pockets', icon: 'gift', cost: [120], step: 1, text: () => 'Choose a charm before the first wave.' },
  { id: 'bench', name: 'Second Stool', icon: 'users', cost: [160], step: 1, text: () => 'A second friend stands beside you from the start.' },
];
export const UP = Object.fromEntries(UPS.map((u) => [u.id, u])) as Record<UpId, Up>;
export type House = Record<UpId, number>;
export const bare = (): House => ({ lantern: 0, wick: 0, doors: 0, bell: 0, bag: 0, bowl: 0, pocket: 0, bench: 0 });
export const priceOf = (h: House, id: UpId): number | null => UP[id].cost[h[id]] ?? null;

// ------------------------------------------------------------ omens
/** Every omen comes on top of the ones before it. Nobody has to. They are for whoever finds the night too short. */
export const OMENS: readonly { name: string; text: string }[] = [
  { name: 'Tailwind', text: 'They run 8% faster.' },
  { name: 'Broad Shoulders', text: 'Leaders take 20% more.' },
  { name: 'Thin Oil', text: 'You begin with 15 less light.' },
  { name: 'Cold Supper', text: '4 less light comes back after a wave.' },
  { name: 'Sharp Elbows', text: 'A miss costs a quarter more light.' },
  { name: 'Narrow Door', text: 'A Perfect is 10% harder.' },
  { name: 'Light Bag', text: 'Two charms to choose from, not three.' },
  { name: 'Dead of Night', text: 'Leaders take another 50% more.' },
];
export const OMEN_PAY = 0.15;

// ------------------------------------------------------------ the songbook
export type SongId = 'cinder' | 'span' | 'night' | 'pyre' | 'rot' | 'reach' | 'fire' | 'below' | 'hollow' | 'way' | 'boss';
/** `file` in public/music, `bpm` as written in the score, and what the song does while it plays. */
export interface Song { id: SongId; name: string; file: string; bpm: number; land: string; level: number; text: string; el?: El; rare?: number; all?: number; light?: number; waltz?: boolean }
export const SONGS: readonly Song[] = [
  { id: 'cinder', name: 'The Cinder Road', file: 'cinder_f', bpm: 104, land: 'cinder', level: 1, text: 'The one you learned it on.' },
  { id: 'span', name: 'Over the Broken Span', file: 'span_f', bpm: 112, land: 'span2', level: 1, text: 'A brisk walk.' },
  { id: 'night', name: 'Small Hours', file: 'night', bpm: 128, land: 'hollow2', level: 1, text: 'Quick and cold.' },
  { id: 'pyre', name: 'Slow Burn', file: 'pyre_f', bpm: 92, land: 'pyre', level: 2, text: 'Embers hit 30% harder.', el: 'ember' },
  { id: 'rot', name: 'Soft Ground', file: 'rot_f', bpm: 96, land: 'rot', level: 4, text: 'Blooms hit 30% harder.', el: 'bloom' },
  { id: 'reach', name: 'High Water', file: 'reach_f', bpm: 118, land: 'reach', level: 6, text: 'A waltz: they come in threes. Tides hit 30% harder.', el: 'tide', waltz: true },
  { id: 'fire', name: 'By the Fire', file: 'last3', bpm: 88, land: 'home', level: 8, text: '4 more light comes back after a wave.', light: 4 },
  { id: 'below', name: 'Under the Bell', file: 'below', bpm: 126, land: 'hollow', level: 10, text: 'Storms hit 30% harder.', el: 'storm' },
  { id: 'hollow', name: 'Empty House', file: 'hollow_f', bpm: 84, land: 'hollow2', level: 12, text: 'The slowest of all. Epics and rarer hit 30% harder.', rare: 0.3 },
  { id: 'way', name: 'The Way Home', file: 'last4', bpm: 100, land: 'reach2', level: 14, text: 'Everybody hits 15% harder.', all: 0.15 },
  { id: 'boss', name: 'Full Gallop', file: 'boss', bpm: 138, land: 'pyre2', level: 16, text: 'The quickest of all.' },
];
export const SONG = Object.fromEntries(SONGS.map((x) => [x.id, x])) as Record<SongId, Song>;
/** What is played when nobody chooses: one song for each part of the night. */
export const SET: readonly [SongId, SongId, SongId] = ['cinder', 'span', 'night'];
export const PARTS = ['Evening', 'Midnight', 'Small hours'] as const;
/** Quick songs are harder on the hands, so they pay: this many percent more sparks. */
export const quickPay = (x: Song): number => Math.max(0, Math.round((x.bpm - 104) * 0.6));
/** Stars for a song: the share of Perfects in one wave of at least STAR_OF creatures. */
export const STARS = [0.7, 0.85, 0.95] as const, STAR_OF = 14, STAR_PAY = 10;
export const starsFor = (share: number): number => STARS.filter((x) => share >= x).length;

// ------------------------------------------------------------ your level, and what it brings
export type DrumId = 'chime' | 'wood' | 'box' | 'glass' | 'drum' | 'choir';
export type LampId = 'candle' | 'moon' | 'glow' | 'rose' | 'frost' | 'violet' | 'dawn';
/** What a Perfect sounds like, and the colour of your light. Both are only for the ears and the eyes. */
export const DRUMS: readonly { id: DrumId; name: string; level: number }[] = [
  { id: 'chime', name: 'Chimes', level: 1 }, { id: 'wood', name: 'Wood blocks', level: 3 }, { id: 'box', name: 'Music box', level: 7 }, { id: 'glass', name: 'Wine glasses', level: 11 }, { id: 'drum', name: 'Big drum', level: 15 }, { id: 'choir', name: 'Small choir', level: 18 },
];
export const LAMPS: readonly { id: LampId; name: string; level: number; color: string }[] = [
  { id: 'candle', name: 'Candle', level: 1, color: '#ffb24a' }, { id: 'moon', name: 'Moonlight', level: 5, color: '#a9c4ff' }, { id: 'glow', name: 'Glow-worms', level: 9, color: '#9bf06a' }, { id: 'rose', name: 'Rose glass', level: 13, color: '#ff7fa8' },
  { id: 'frost', name: 'First frost', level: 17, color: '#7fe6ff' }, { id: 'violet', name: 'Blue hour', level: 19, color: '#b58cff' }, { id: 'dawn', name: 'Bottled dawn', level: 20, color: '#ffe9a0' },
];
export const TOP_LEVEL = 20;
/** All the sparks you ever earned count, whether or not you spent them. */
export const needFor = (level: number): number => Math.round(2 * (level - 1) * level ** 1.15) * 5;
export const levelOf = (earned: number): number => { let n = 1; while (earned >= needFor(n + 1)) n++; return n; };
export type Gift = { level: number; kind: 'song' | 'drum' | 'lamp'; id: string; name: string };
export const GIFTS: readonly Gift[] = [...SONGS.map((x) => ({ level: x.level, kind: 'song' as const, id: x.id, name: x.name })), ...DRUMS.map((x) => ({ level: x.level, kind: 'drum' as const, id: x.id, name: x.name })), ...LAMPS.map((x) => ({ level: x.level, kind: 'lamp' as const, id: x.id, name: x.name }))]
  .filter((g) => g.level > 1).sort((a, b) => a.level - b.level);

// ------------------------------------------------------------ how well they know you
/** How many of a kind you have to win over, over all your nights, for every next rank. */
export const RANKS: Record<Rarity, readonly number[]> = { common: [30, 150, 600, 2000], rare: [20, 100, 400, 1200], epic: [10, 50, 200, 600], legendary: [4, 20, 80, 240], mythic: [1, 6, 24, 72] };
export const RANK = ['Met', 'Known', 'Trusted', 'Loved', 'Sworn'] as const, RANK_PAY = 8;
export const rankOf = (sp: string, n: number): number => RANKS[SP[sp].rarity].filter((x) => n >= x).length;
/** Whoever trusts you brings one more of its kind when it stands beside you at the start, and whoever is sworn to you two. */
export const brings = (rank: number): number => (rank >= 4 ? 2 : rank >= 2 ? 1 : 0);
export const ALL_RANKS = SPECIES.length * (RANK.length - 1);

// ------------------------------------------------------------ what a night takes along
/**
 * Every night on which your light went out makes your side a little stronger. A dawn takes half of that away. Whoever finds this game hard
 * gets there by trying, and never has to ask for help in a menu.
 */
export const GRIT = 0.05, GRIT_MISS = 0.05, GRIT_MAX = 12;
export interface Kit { house: House; omen: number; grit: number; set: readonly [SongId, SongId, SongId]; bring: number; second: { sp: string; bring: number } | null }
/** Nothing at all: the night of today is the same for everybody, and so is a siege of the sanctuary. */
export const NOKIT: Kit = { house: bare(), omen: 0, grit: 0, set: SET, bring: 0, second: null };
export const rareStep = (sp: string): number => RARITIES.indexOf(SP[sp].rarity);
