import { RARITIES, REGIONS, SP, SPECIES, WARDS, type El, type Rarity, type Role, type Ward } from '../core/data';
import { seeded, type Grade } from '../core/fight';

/**
 * Night at the Gate: creatures storm the gate in time with the music, and whoever you ward off perfectly stays and fights for you.
 * Only rules in here, no pictures and no clock, so that simulated players can play thousands of nights (tests/night.test.ts).
 */
export const DAWN = 15, BOSS_EVERY = 5, SEATS = 7, LIGHT = 100;
/** Copies of the same creature at which it grows up. The last step turns it to gold. */
export const GROW = [3, 9, 27] as const;
export const POW: Record<Rarity, number> = { common: 1, rare: 1.8, epic: 3.4, legendary: 7, mythic: 20 };
/** How often a rarity shows up among the creatures of one wave. */
const SHARE: Record<Rarity, number> = { common: 10, rare: 7, epic: 4.5, legendary: 2.4, mythic: 1 };
const LEVEL = 1.5;
/** Beats between two throws, by role. A Caster only answers a Perfect in its own colour. */
export const PACE: Record<Role, number> = { Striker: 2, Guardian: 4, Mender: 4, Caster: 0 };
const SPELL = 3.6;
/** So many on your side in one colour wakes something up. */
export const KIN = [2, 4, 6] as const;
export const KINSHIP: Record<Ward, { name: string; text: string; v: readonly [number, number, number] }> = {
  ember: { name: 'Fire', text: 'All damage +{v}%', v: [25, 60, 130] },
  tide: { name: 'Tide', text: 'A Perfect is {v}% easier', v: [15, 30, 50] },
  bloom: { name: 'Growth', text: 'Your Blooms get {v}% stronger after every wave', v: [8, 15, 25] },
  storm: { name: 'Thunder', text: 'Every {v} Perfects everybody strikes', v: [9, 6, 4] },
};

export type Twist = 'plain' | 'pairs' | 'feints' | 'veils' | 'rush';
export const TWIST: Record<Twist, { name: string; text: string; icon: string }> = {
  plain: { name: 'A clear night', text: 'They come one by one.', icon: 'moon' },
  pairs: { name: 'Side by side', text: 'Sometimes two at once.', icon: 'users' },
  feints: { name: 'Zigzag', text: 'They swap paths. Watch the creature, not the path. Rarer guests.', icon: 'shuffle' },
  veils: { name: 'In the dark', text: 'You only see them at the last moment. Rarer guests.', icon: 'eye-off' },
  rush: { name: 'In a hurry', text: 'They run.', icon: 'wind' },
};
export interface Road { sp: string[]; twist: Twist; leader: string; notes: number }

export type CharmId = 'steady' | 'metronome' | 'second' | 'arms' | 'showoff' | 'nerves' | 'echo' | 'drum' | 'table' | 'magnet' | 'gift' | 'bEmber' | 'bTide' | 'bBloom' | 'bStorm' | 'mixed' | 'few' | 'choir' | 'teacup' | 'teeth' | 'magic' | 'wall' | 'oil' | 'supper' | 'grudge' | 'blindfold' | 'fast' | 'glass' | 'signpost' | 'cradle';
export interface Charm { id: CharmId; name: string; text: string; icon: string; rare: 0 | 1 | 2; max?: number; needs?: (r: Run) => boolean }
const has = (role: Role) => (r: Run): boolean => r.team.some((u) => SP[u.sp].role === role);
export const CHARMS: readonly Charm[] = [
  { id: 'steady', name: 'Steady Hands', text: 'A Perfect is 15% easier.', icon: 'hand', rare: 0, max: 3 },
  { id: 'metronome', name: 'Metronome', text: 'Every 10 in a row, everybody strikes.', icon: 'timer', rare: 0 },
  { id: 'second', name: 'Spare Lantern', text: 'The first two misses of a wave cost no light.', icon: 'lamp', rare: 0 },
  { id: 'arms', name: 'Open Arms', text: 'A Good is enough. Whoever you ward off stays.', icon: 'heart-handshake', rare: 1 },
  { id: 'showoff', name: 'Show-off', text: 'Damage +2% for every one in a row, up to 80%.', icon: 'trophy', rare: 0 },
  { id: 'nerves', name: 'Cold Nerves', text: 'Below 40 light, damage +70%.', icon: 'skull', rare: 1 },
  { id: 'echo', name: 'Echo', text: 'Every fifth Perfect brings a friend along: two copies.', icon: 'copy', rare: 1 },
  { id: 'drum', name: 'Loud Drum', text: 'Every Perfect also strikes for half your strongest creature.', icon: 'audio-waveform', rare: 0 },
  { id: 'table', name: 'Longer Table', text: 'Room for one more creature.', icon: 'cup-soda', rare: 0, max: 3 },
  { id: 'magnet', name: 'Warm Light', text: 'Rare creatures come twice as often.', icon: 'sparkles', rare: 1 },
  { id: 'gift', name: 'Parting Gift', text: 'Whoever finds no seat leaves you 1 light and 1% damage.', icon: 'gift', rare: 0 },
  { id: 'bEmber', name: 'Ember Banner', text: 'Counts as two more Embers.', icon: 'flame', rare: 0, needs: (r) => kin(r, 'ember') > 0 },
  { id: 'bTide', name: 'Tide Banner', text: 'Counts as two more Tides.', icon: 'waves', rare: 0, needs: (r) => kin(r, 'tide') > 0 },
  { id: 'bBloom', name: 'Bloom Banner', text: 'Counts as two more Blooms.', icon: 'leaf', rare: 0, needs: (r) => kin(r, 'bloom') > 0 },
  { id: 'bStorm', name: 'Storm Banner', text: 'Counts as two more Storms.', icon: 'zap', rare: 0, needs: (r) => kin(r, 'storm') > 0 },
  { id: 'mixed', name: 'Mixed Company', text: 'All four colours on your side: damage +60%.', icon: 'layers', rare: 1 },
  { id: 'few', name: 'Close Friends', text: 'With four creatures or fewer, damage ×2.5.', icon: 'heart', rare: 1, needs: (r) => r.team.length < 6 },
  { id: 'choir', name: 'Drill', text: 'Guardians and Menders strike as often as Strikers.', icon: 'music', rare: 1, needs: (r) => has('Guardian')(r) || has('Mender')(r) },
  { id: 'teacup', name: 'Strong Tea', text: 'When a Mender gives light, it also strikes, five times as hard.', icon: 'cup-soda', rare: 1, needs: has('Mender') },
  { id: 'teeth', name: 'Sharp Teeth', text: 'Strikers hit 60% harder.', icon: 'swords', rare: 0, needs: has('Striker') },
  { id: 'magic', name: 'Old Magic', text: 'Casters answer every Perfect, in any colour, at 70% strength.', icon: 'wand-sparkles', rare: 1, needs: has('Caster') },
  { id: 'wall', name: 'Shield Wall', text: 'Guardians rest half as long.', icon: 'shield', rare: 0, needs: has('Guardian') },
  { id: 'oil', name: 'Lamp Oil', text: '40 light now, and room for 20 more.', icon: 'flask-round', rare: 0, max: 9 },
  { id: 'supper', name: 'Supper', text: '8 more light after every wave.', icon: 'cookie', rare: 0, max: 2 },
  { id: 'grudge', name: 'Grudge', text: 'Every miss makes everybody 12% stronger until the wave ends.', icon: 'angry', rare: 0 },
  { id: 'blindfold', name: 'Blindfold', text: 'You only see them at the last moment. Damage ×2.', icon: 'eye-off', rare: 2 },
  { id: 'fast', name: 'Fast Friends', text: 'Everybody runs 15% faster, and every catch counts one and a half times.', icon: 'wind', rare: 2 },
  { id: 'glass', name: 'Glass Lantern', text: 'Half the light. Damage ×2.5.', icon: 'hourglass', rare: 2 },
  { id: 'signpost', name: 'Third Path', text: 'You choose from three paths instead of two.', icon: 'signpost', rare: 0 },
  { id: 'cradle', name: 'Cradle', text: 'Creatures grow up with half the copies.', icon: 'moon', rare: 1 },
];
export const CHARM = Object.fromEntries(CHARMS.map((c) => [c.id, c])) as Record<CharmId, Charm>;

/** `own` came along from your sanctuary: it has its own name and looks, keeps its seat and does not grow by copies. */
export interface Unit { sp: string; n: number; lv: number; grow: number; rest: number; dealt: number; own?: string }
/** A siege of the sanctuary in the big game: fixed waves, the last of which has to be beaten. See siege.ts. */
export interface Siege { roads: Road[]; hp: number[]; beats: number[]; tower: number; room: number }
export interface Note { beat: number; sp: string; el: Ward; from: Ward; done?: Grade }
export interface Run {
  seed: number; night: number; wave: number; light: number; max: number;
  team: Unit[]; charms: CharmId[]; roads: Road[]; road: Road | null;
  /** Half catches: two Goods on the same creature make one. */
  prints: Record<string, number>;
  hp: number; full: number;
  streak: number; best: number; perfects: number; hits: number; misses: number; bound: number; gift: number; grudge: number; spare: number; top: number; phrase: number; byMiss: number; byNight: number;
  met: string[]; over: boolean;
  /** How often each of them was won over, whether or not there was a seat left. */
  caught: Record<string, number>;
  siege: Siege | null;
}
export type Ev =
  | { t: 'shot'; u: Unit; dmg: number; big?: boolean } | { t: 'join'; u: Unit; fresh: boolean; k: number } | { t: 'grow'; u: Unit } | { t: 'print'; sp: string } | { t: 'leave'; sp: string }
  | { t: 'block'; u: Unit } | { t: 'hurt'; n: number; free: boolean } | { t: 'heal'; n: number; u?: Unit } | { t: 'down' } | { t: 'out' } | { t: 'volley'; why: string } | { t: 'tower'; dmg: number };

export const isBoss = (wave: number): boolean => wave % BOSS_EVERY === 0;
export const bossAt = (wave: number): { species: string; name: string } => REGIONS[(Math.floor(wave / BOSS_EVERY) - 1) % REGIONS.length].boss;
const wardOf = (sp: string, r: () => number): Ward => { const el = SP[sp].el; return el === 'hollow' ? WARDS[Math.floor(r() * 4)] : el; };
export const count = (r: Run, id: CharmId): number => r.charms.filter((c) => c === id).length;
export const got = (r: Run, id: CharmId): boolean => r.charms.includes(id);
export const seats = (r: Run): number => (r.siege?.room ?? SEATS) + count(r, 'table');
/** The last wave before dawn, whether this one has to be beaten, and how deep in the night it feels. */
export const lastWave = (r: Run): number => r.siege?.roads.length ?? DAWN;
export const bossNow = (r: Run): boolean => (r.siege ? r.wave >= r.siege.roads.length : isBoss(r.wave));
export const depth = (r: Run): number => (r.siege ? r.wave * 2 + 1 : r.wave);
/** Hollow creatures belong to everybody. */
export function kin(r: Run, el: Ward): number {
  const b = ({ ember: 'bEmber', tide: 'bTide', bloom: 'bBloom', storm: 'bStorm' } as const)[el];
  return r.team.filter((u) => SP[u.sp].el === el || SP[u.sp].el === 'hollow').length + 2 * count(r, b);
}
export const kinStep = (r: Run, el: Ward): number => KIN.filter((k) => kin(r, el) >= k).length;
export const kinOf = (r: Run, el: Ward): number => { const k = kinStep(r, el); return k ? KINSHIP[el].v[k - 1] : 0; };
export const growAt = (r: Run | null, lv: number): number => { const n = GROW[lv] ?? Infinity; return r && got(r, 'cradle') ? Math.ceil(n / 2) : n; };
export const powOf = (u: Unit): number => POW[SP[u.sp].rarity] * u.n * Math.pow(LEVEL, u.lv) * u.grow;
/** Everything that makes the whole side stronger. */
export function force(r: Run): number {
  let k = (1 + kinOf(r, 'ember') / 100) * (1 + Math.min(60, r.gift) * 0.01);
  if (got(r, 'showoff')) k *= 1 + Math.min(0.8, r.streak * 0.02);
  if (got(r, 'nerves') && r.light < 40) k *= 1.7;
  if (got(r, 'grudge')) k *= 1 + 0.12 * r.grudge;
  if (got(r, 'mixed') && WARDS.every((w) => r.team.some((u) => SP[u.sp].el === w || SP[u.sp].el === 'hollow'))) k *= 1.6;
  if (got(r, 'few') && r.team.length <= 4) k *= 2.5;
  if (got(r, 'blindfold')) k *= 2;
  if (got(r, 'glass')) k *= 2.5;
  return k;
}
/** How much wider the moment for a Perfect is. */
export const ease = (r: Run): number => (1 + kinOf(r, 'tide') / 100) * (1 + 0.15 * count(r, 'steady'));
/** Milliseconds between the first glimpse of a creature and the gate. */
export function travel(r: Run): number {
  const t = 1750 - Math.min(depth(r), 20) * 32 - (r.night - 1) * 18;
  return Math.max(760, t * (r.road?.twist === 'rush' ? 0.76 : 1) * (got(r, 'fast') ? 0.85 : 1));
}
export const hidden = (r: Run): boolean => r.road?.twist === 'veils' || got(r, 'blindfold');
/** Light lost by a miss (and per wave), regained after a wave (and in a siege), lost when the night is still standing (and per wave). */
export const RULE = { miss: 3, missUp: 0.62, heal: 14, siege: 3, rest: 8, burn: 6, burnUp: 3, siegeBurn: 12, bite: 23, biteUp: 1.8 };
export const missCost = (r: Run): number => (r.siege ? RULE.siege + r.wave - 1 : Math.round((RULE.miss + depth(r) * RULE.missUp) * (1 + 0.08 * (r.night - 1))));
/** What the night can take. Measured with simulated players, see docs/NIGHT.md. */
export const HP: { waves: number[]; on: number; night: number } = { waves: [50, 150, 400, 800, 2600, 4500, 9000, 15500, 25000, 70000, 78000, 125000, 200000, 300000, 750000], on: 1.3, night: 1.2 };
export const nightHp = (wave: number, night: number): number => Math.round((HP.waves[wave - 1] ?? HP.waves[DAWN - 1] * Math.pow(HP.on, wave - DAWN)) * Math.pow(HP.night, (night - 1) * Math.min(1, wave / 6)));
export const beatsOf = (wave: number): number => (isBoss(wave) ? 40 : wave < 3 ? 24 : 32);
export const beatsNow = (r: Run): number => r.siege?.beats[r.wave - 1] ?? beatsOf(r.wave);
const notesOf = (wave: number, tw: Twist): number => Math.round((isBoss(wave) ? 30 : 11 + Math.min(wave, 16) * 1.25) * (tw === 'rush' || tw === 'pairs' ? 1.25 : 1));

const rnd = (r: Run, salt: number): (() => number) => seeded((Math.imul(r.seed ^ (r.wave * 7919), 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0);
const pick = <T,>(v: readonly T[], r: () => number): T => v[Math.floor(r() * v.length)];
const ODDS: readonly (readonly number[])[] = [[84, 16, 0, 0, 0], [66, 29, 4.7, 0.3, 0], [46, 38, 14, 1.9, 0.1], [30, 40, 25, 4.7, 0.3], [18, 38, 34, 9.3, 0.7]];
export function rarityAt(wave: number, lucky: number, r: () => number): Rarity {
  const o = ODDS[Math.min(ODDS.length - 1, Math.floor((wave - 1) / 3))].map((v, i) => (i ? v * lucky : v)), sum = o.reduce((a, b) => a + b, 0);
  let x = r() * sum;
  for (let i = 0; i < o.length; i++) if ((x -= o[i]) < 0) return RARITIES[i];
  return 'common';
}

/** Whoever may stand beside you when a night begins, with as many copies as makes them about equally strong. */
/** The four everybody knows, one in every colour. */
export const COMMON = ['ashling', 'drippet', 'sporeling', 'zephyrkin'] as const;
export const startCopies = (sp: string): number => ({ common: 3, rare: 2, epic: 1, legendary: 1, mythic: 1 })[SP[sp].rarity];
export const empty = (seed: number, night = 1): Run => ({ seed: seed >>> 0, night, wave: 1, light: LIGHT, max: LIGHT, team: [], charms: [], roads: [], road: null, prints: {}, hp: 0, full: 0, streak: 0, best: 0, perfects: 0, hits: 0, misses: 0, bound: 0, gift: 0, grudge: 0, spare: 0, top: 0, phrase: 0, byMiss: 0, byNight: 0, met: [], over: false, caught: {}, siege: null });
export function begin(seed: number, night = 1, friend = 'ashling'): Run {
  const r = empty(seed, night);
  bind(r, friend, startCopies(friend), []);
  r.bound = 0; r.caught = {};
  // The first wave is not a choice: your own creature and two in other colours, so that a new player reads the wards.
  const others = COMMON.filter((x) => x !== friend && SP[x].el !== SP[friend].el).slice(0, 2);
  r.roads = [{ sp: [friend, ...others], twist: 'plain', leader: others[0], notes: notesOf(1, 'plain') }];
  return r;
}

/** Who could come next. One path always brings somebody you know, so that a plan can work. */
export function paths(r: Run): Road[] {
  if (r.siege) return [r.siege.roads[r.wave - 1]];
  if (r.wave === 1) return r.roads;
  const q = rnd(r, 1), n = got(r, 'signpost') ? 3 : 2, out: Road[] = [], boss = isBoss(r.wave), used = new Set<Twist>();
  for (let i = 0; i < n; i++) {
    const many: Twist[] = r.wave < 3 ? ['plain'] : r.wave < 5 ? ['plain', 'pairs', 'feints'] : ['plain', 'pairs', 'feints', 'veils', 'rush'];
    const free = many.filter((t) => !used.has(t)), twist = boss ? (['feints', 'pairs', 'veils'] as const)[(Math.floor(r.wave / BOSS_EVERY) - 1) % 3] : pick(free.length ? free : many, q);
    used.add(twist);
    const lucky = (got(r, 'magnet') ? 2 : 1) * (twist === 'feints' || twist === 'veils' ? 1.8 : 1), sp: string[] = [];
    const known = r.team.filter((u) => u.lv < 3).map((u) => u.sp).sort(() => q() - 0.5);
    for (const id of known.slice(0, i ? 1 : 2)) if (sp.length < 2) sp.push(id);
    for (let guard = 0; sp.length < 3 && guard < 60; guard++) {
      const rar = rarityAt(r.wave, lucky, q), some = SPECIES.filter((x) => x.rarity === rar && !sp.includes(x.id));
      const x = some.length ? pick(some, q) : null;
      // Never all three in one colour: then there would be nothing to read.
      if (x && !(sp.length === 2 && sp.every((id) => SP[id].el === x.el))) sp.push(x.id);
    }
    const lead = sp.slice().sort((a, b) => POW[SP[b].rarity] - POW[SP[a].rarity])[0];
    out.push({ sp, twist, leader: boss ? bossAt(r.wave).species : lead, notes: notesOf(r.wave, twist) });
  }
  return out;
}

const RHYTHM: readonly (readonly (readonly number[])[])[] = [
  [[0, 2], [0, 2]],
  [[0, 1, 2], [0, 2, 3]],
  [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2, 2.5], [0, 1.5, 2, 3], [0, 0.5, 2, 3]],
  [[0, 0.5, 1, 2, 3], [0, 1, 1.5, 2, 3], [0, 1, 2, 2.5, 3], [0, 1.5, 2, 3, 3.5], [0, 0.5, 1.5, 2, 3]],
  [[0, 0.5, 1, 1.5, 2, 3], [0, 0.5, 1.5, 2, 2.5, 3], [0, 1, 1.5, 2, 3, 3.5], [0, 0.5, 1, 2, 2.5, 3, 3.5]],
];
/**
 * One phrase of attackers: bars that repeat, as in a song, so that a player can learn it while it happens.
 * `n` creatures over `beats` beats. The first bars are the calmest.
 */
export function phrase(r: Run, road: Road, beats: number, n: number, salt = 0): Note[] {
  const q = rnd(r, 20 + salt), bars = beats / 4, out: Note[] = [];
  // Who comes, in the right proportions, as a bag to draw from.
  const w = road.sp.map((id) => SHARE[SP[id].rarity]), sum = w.reduce((a, b) => a + b, 0), bag: string[] = [];
  road.sp.forEach((id, i) => { for (let k = Math.max(1, Math.round((w[i] / sum) * n)); k > 0; k--) bag.push(id); });
  while (bag.length < n) bag.push(road.sp[0]);
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  // Two bars of every kind, that come back as the need arises: a tune, not a random row.
  const tunes = RHYTHM.map((v) => [pick(v, q), pick(v, q)]);
  const alone = road.twist === 'pairs' ? Math.ceil(bag.length * 0.72) : bag.length;
  let at = 0;
  for (let b = 0; b < bars && at < alone; b++) {
    const need = b === bars - 1 ? 1 : ((alone - at) / (bars - b - 0.5)) * (b % 4 === 3 ? 1.2 : 1), fit = (v: readonly number[]): number => Math.abs(v.length - need);
    const tune = need <= 1.5 ? [0] : tunes.map((v) => v[b % 2]).sort((x, y) => fit(x) - fit(y))[0];
    for (const x of tune) {
      if (at >= alone) break;
      const sp = bag[at++], el = wardOf(sp, q);
      out.push({ beat: b * 4 + x, sp, el, from: el });
    }
  }
  // What did not fit walks beside somebody else, on the strong beats.
  for (const x of out.slice().sort(() => q() - 0.5)) {
    if (at >= bag.length) break;
    if (x.beat % 1 || out.some((y) => y !== x && y.beat === x.beat)) continue;
    const j = bag.findIndex((id, i) => i >= at && SP[id].el !== x.el);
    if (j < 0) break;
    const sp = bag[j]; bag.splice(j, 1); bag.splice(at, 0, sp); at++;
    let el = wardOf(sp, q);
    if (el === x.el) el = WARDS[(WARDS.indexOf(el) + 1) % 4];
    out.push({ beat: x.beat, sp, el, from: el });
  }
  if (road.twist === 'feints') for (const x of out) if (q() < 0.5) { const i = WARDS.indexOf(x.el), to = [i - 1, i + 1].filter((k) => k >= 0 && k < 4); x.from = WARDS[pick(to, q)]; }
  return out.sort((a, b) => a.beat - b.beat || WARDS.indexOf(a.el) - WARDS.indexOf(b.el));
}

export function open(r: Run, road: Road): Note[] {
  r.road = road; r.phrase = 0; r.grudge = 0; r.spare = got(r, 'second') ? 2 : 0;
  r.full = r.hp = r.siege?.hp[r.wave - 1] ?? nightHp(r.wave, r.night);
  for (const u of r.team) u.rest = 0;
  return phrase(r, road, beatsNow(r), road.notes);
}
/** Beats of silence before a boss comes back. Your side does not wait. */
export const LULL = 4;
/** A boss does not leave by itself: another round, a little faster, and the lantern burns down meanwhile. */
export function again(r: Run, ev: Ev[]): Note[] {
  r.phrase++;
  const n = (r.siege ? RULE.siegeBurn : RULE.burn) + r.phrase * RULE.burnUp;
  r.byNight += Math.min(r.light, n);
  hurt(r, n, ev, true);
  return phrase(r, r.road!, 16, 12 + r.phrase, r.phrase);
}

function strike(r: Run, u: Unit, k: number, ev: Ev[], big = false): void {
  if (r.hp <= 0) return;
  const dmg = Math.max(1, Math.round(powOf(u) * k * force(r) * (SP[u.sp].role === 'Striker' && got(r, 'teeth') ? 1.6 : 1)));
  r.hp = Math.max(0, r.hp - dmg);
  u.dealt += dmg;
  r.top = Math.max(r.top, dmg);
  ev.push({ t: 'shot', u, dmg, big });
  if (r.hp <= 0) ev.push({ t: 'down' });
}
function volley(r: Run, why: string, ev: Ev[]): void {
  ev.push({ t: 'volley', why });
  for (const u of r.team) strike(r, u, 1.4, ev);
}
function heal(r: Run, n: number, ev: Ev[], u?: Unit): void {
  const v = Math.min(n, r.max - r.light);
  if (v > 0) { r.light += v; ev.push({ t: 'heal', n: v, u }); }
}
function hurt(r: Run, n: number, ev: Ev[], sure = false): void {
  if (!sure) {
    if (r.spare > 0) { r.spare--; ev.push({ t: 'hurt', n: 0, free: true }); return; }
    const g = r.team.find((u) => SP[u.sp].role === 'Guardian' && u.rest <= 0);
    if (g) { g.rest = (got(r, 'wall') ? 16 : 32) / (1 + g.lv * 0.25); ev.push({ t: 'block', u: g }); return; }
  }
  r.light = Math.max(0, r.light - n);
  ev.push({ t: 'hurt', n, free: false });
  if (r.light <= 0) { r.over = true; ev.push({ t: 'out' }); }
}
/** `k` copies of somebody come to stand on your side. */
export function bind(r: Run, sp: string, k: number, ev: Ev[]): void {
  if (!r.met.includes(sp)) r.met.push(sp);
  r.bound += k; r.caught[sp] = (r.caught[sp] ?? 0) + k;
  let u = r.team.find((x) => x.sp === sp);
  const fresh = !u;
  if (!u) {
    u = { sp, n: 0, lv: 0, grow: 1, rest: 0, dealt: 0 };
    if (r.team.length >= seats(r)) {
      const low = r.team.filter((x) => !x.own).reduce((a, b) => (powOf(b) < powOf(a) ? b : a));
      if (powOf(low) >= POW[SP[sp].rarity] * k) { if (got(r, 'gift')) { r.gift++; heal(r, 1, ev); } ev.push({ t: 'leave', sp }); return; }
      r.team.splice(r.team.indexOf(low), 1);
      if (got(r, 'gift')) { r.gift++; heal(r, 1, ev); }
      ev.push({ t: 'leave', sp: low.sp });
    }
    r.team.push(u);
  }
  u.n += k;
  ev.push({ t: 'join', u, fresh, k });
  while (!u.own && u.lv < 3 && u.n >= growAt(r, u.lv)) { u.lv++; ev.push({ t: 'grow', u }); }
}
/** Somebody reached the gate, and this is how well you warded. */
export function ward(r: Run, x: Note, g: Grade): Ev[] {
  const ev: Ev[] = [];
  x.done = g;
  if (g === 'miss') {
    r.misses++; r.streak = 0; r.grudge++;
    // Without their leader they only walk past: a strong side also keeps you safe.
    if (r.hp > 0) { const was = r.light; hurt(r, missCost(r), ev); r.byMiss += was - r.light; } else ev.push({ t: 'hurt', n: 0, free: true });
    return ev;
  }
  r.hits++;
  r.best = Math.max(r.best, ++r.streak);
  let k = 0;
  if (g === 'perfect') {
    r.perfects++;
    k = got(r, 'echo') && r.perfects % 5 === 0 ? 2 : 1;
    if (got(r, 'fast') && r.perfects % 2 === 0) k++;
  } else if (got(r, 'arms')) k = 1;
  else if ((r.prints[x.sp] = (r.prints[x.sp] ?? 0) + 1) >= 2) { r.prints[x.sp] = 0; k = 1; } else ev.push({ t: 'print', sp: x.sp });
  if (k) bind(r, x.sp, k, ev);
  if (g === 'perfect') {
    for (const u of r.team) {
      const s = SP[u.sp], same = s.el === x.el || s.el === 'hollow';
      if (s.role === 'Caster' && (same || got(r, 'magic'))) strike(r, u, SPELL * (got(r, 'magic') ? 0.7 : 1), ev, true);
      else if (s.role === 'Mender' && same) { heal(r, 1 + u.lv * 0.5, ev, u); if (got(r, 'teacup')) strike(r, u, 5, ev, true); }
    }
    if (got(r, 'drum') && r.team.length) { const u = r.team.reduce((a, b) => (powOf(b) > powOf(a) ? b : a)); strike(r, u, 0.5, ev); }
    const every = kinOf(r, 'storm');
    if (every && r.perfects % every === 0) volley(r, 'Thunder', ev);
  }
  if (got(r, 'metronome') && r.streak % 10 === 0) volley(r, 'Metronome', ev);
  return ev;
}
/** A tap on a path where nobody was, while somebody stood elsewhere. Pressing everything at once is not warding. */
export function stray(r: Run): Ev[] {
  const ev: Ev[] = [], n = Math.min(2, r.light - 1);
  r.streak = 0;
  if (n > 0 && r.hp > 0) { r.light -= n; r.byMiss += n; ev.push({ t: 'hurt', n, free: false }); }
  return ev;
}
/** Called on every beat of the music: whose turn is it to throw something at the night? */
export function beat(r: Run, b: number): Ev[] {
  const ev: Ev[] = [];
  r.team.forEach((u, i) => {
    if (u.rest > 0) u.rest--;
    const role = SP[u.sp].role, p = PACE[role] && got(r, 'choir') ? 2 : PACE[role];
    if (p && (b + i) % p === 0) strike(r, u, role === 'Striker' ? 1 : 1.35, ev);
  });
  // The Watchtower of the sanctuary shoots along, once a bar.
  if (r.siege?.tower && r.hp > 0 && b % 4 === 2) {
    const dmg = Math.max(1, Math.round(r.siege.tower * force(r)));
    r.hp = Math.max(0, r.hp - dmg);
    ev.push({ t: 'tower', dmg });
    if (r.hp <= 0) ev.push({ t: 'down' });
  }
  return ev;
}
/** The wave is over: what was not driven off bites. Then supper, and everybody catches their breath. */
export function close(r: Run): { bite: number; heal: number; ev: Ev[] } {
  const ev: Ev[] = [], left = r.hp / r.full, bite = Math.round(left * (RULE.bite + depth(r) * RULE.biteUp));
  if (bite) { r.byNight += Math.min(r.light, bite); hurt(r, bite, ev, true); }
  else if (r.road) bind(r, r.road.leader, bossNow(r) ? 2 : 1, ev);
  if (r.over) return { bite, heal: 0, ev };
  const was = r.light;
  heal(r, (r.siege ? RULE.rest : RULE.heal) + 8 * count(r, 'supper') + (bossNow(r) ? 15 : 0), ev);
  const k = kinOf(r, 'bloom');
  if (k) for (const u of r.team) if (SP[u.sp].el === 'bloom' || SP[u.sp].el === 'hollow') u.grow *= 1 + k / 100;
  return { bite, heal: Math.round(r.light - was), ev };
}
/** Charms that need a whole night to be worth anything. A siege is over in three waves. */
const SLOW: readonly CharmId[] = ['table', 'magnet', 'gift', 'signpost', 'cradle', 'supper', 'few', 'fast'];
export function charmsFor(r: Run): Charm[] {
  const q = rnd(r, 2), pool = CHARMS.filter((c) => !(r.siege && SLOW.includes(c.id)) && count(r, c.id) < (c.max ?? 1) && (!c.needs || c.needs(r))), out: Charm[] = [];
  while (out.length < 3 && pool.length) {
    const w = pool.map((c) => [10, 5, 2.5][c.rare] * (c.id === 'oil' && r.light < 45 ? 2 : 1));
    let x = q() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < pool.length - 1 && (x -= w[i]) > 0) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
export function take(r: Run, id: CharmId): void {
  r.charms.push(id);
  if (id === 'oil') { r.max += 20; r.light = Math.min(r.max, r.light + 40); }
  if (id === 'glass') { r.max = Math.max(20, Math.round(r.max / 2)); r.light = Math.min(r.light, r.max); }
  if (id === 'cradle') for (const u of r.team) while (!u.own && u.lv < 3 && u.n >= growAt(r, u.lv)) u.lv++;
}
export function next(r: Run): void {
  r.wave++;
  r.road = null;
  r.roads = paths(r);
}
export const elOf = (sp: string): El => SP[sp].el;
