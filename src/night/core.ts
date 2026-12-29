import { RARITIES, REGIONS, SP, DAYFOLK, WARDS, type Rarity, type Role, type Ward } from '../core/data';
import { seeded, type Grade } from '../core/fight';
import { OATH_K, type OathId } from '../core/vows';
import { GRIT, GRIT_MISS, NOKIT, OMEN_PAY, quickPay, rareStep, SONG, UP, type Kit, type Song, type UpId } from './keep';

/**
 * Beatstiary: creatures storm the gate in time with the music, and whoever you ward off perfectly stays and fights for you.
 * Only rules in here, no pictures and no clock, so that simulated players can play thousands of nights (tests/night.test.ts).
 */
export const DAWN = 15, BOSS_EVERY = 5, SEATS = 7, LIGHT = 100;
/** Copies of the same creature at which it grows up. The third step turns it to gold, the last one crowns it. */
export const GROW = [3, 9, 27, 81] as const;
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
  feints: { name: 'Zigzag', text: 'They swap paths. Watch the creature, not the path. Rarer creatures.', icon: 'shuffle' },
  veils: { name: 'In the dark', text: 'You only see them at the last moment. Rarer creatures.', icon: 'eye-off' },
  rush: { name: 'In a hurry', text: 'They run.', icon: 'wind' },
};
/** Some of those who come are different: they bounce back once, carry a lantern and mean no harm, or walk in their sleep. */
export type Kind = 'twice' | 'guest' | 'sleep';
export const KINDS: readonly Kind[] = ['twice', 'guest', 'sleep'];
/** Every night has a rule of its own. `one`: a different kind in every wave instead of all at once. */
export interface Rule { name: string; text: string; icon: string; kinds: readonly Kind[]; one?: boolean; mend?: number; bare?: boolean; crowd?: number; heal?: number; quick?: number }
export const NIGHTS: readonly Rule[] = [
  { name: 'The first watch', text: 'Four wards and nothing else.', icon: 'moon', kinds: [] },
  { name: 'The stubborn', text: 'Some bounce off and come again on the next beat. Ward them twice and they count as two.', icon: 'rotate-ccw', kinds: ['twice'] },
  { name: 'The guests', text: 'Whoever carries a lantern means no harm. Leave them alone and they bring you light.', icon: 'heart', kinds: ['guest'] },
  { name: 'The sleepwalkers', text: 'Keep the ward down until they have passed. They count as two.', icon: 'bed', kinds: ['sleep'] },
  { name: 'Full moon', text: 'Leaders heal while the music plays. All kinds come.', icon: 'moon', kinds: KINDS, one: true, mend: 0.012 },
  { name: 'No rings', text: 'Nothing closes on the wards. Trust the music. All kinds come.', icon: 'eye-off', kinds: KINDS, one: true, bare: true },
  { name: 'The crowd', text: 'A quarter more of them come. All kinds.', icon: 'users', kinds: KINDS, one: true, crowd: 1.25 },
  { name: 'The short wick', text: 'Only half the light comes back after a wave. All kinds come.', icon: 'lamp', kinds: KINDS, one: true, heal: 0.5 },
  { name: 'The long run', text: 'Everybody runs. All kinds come.', icon: 'wind', kinds: KINDS, one: true, quick: 0.9 },
  { name: 'The last night', text: 'All kinds at once, and leaders heal.', icon: 'crown', kinds: KINDS, mend: 0.01 },
];
export interface Road { sp: string[]; twist: Twist; leader: string; notes: number }

export type CharmId = 'steady' | 'metronome' | 'second' | 'arms' | 'showoff' | 'nerves' | 'echo' | 'drum' | 'table' | 'magnet' | 'gift' | 'bEmber' | 'bTide' | 'bBloom' | 'bStorm' | 'mixed' | 'few' | 'choir' | 'teacup' | 'teeth' | 'magic' | 'wall' | 'oil' | 'supper' | 'grudge' | 'blindfold' | 'fast' | 'glass' | 'signpost' | 'cradle'
  | 'lastbar' | 'gilded' | 'headstart' | 'clean' | 'ambush' | 'oddone' | 'family' | 'encore' | 'guestbook' | 'escort' | 'patience' | 'nothing';
export interface Charm { id: CharmId; name: string; text: string; icon: string; rare: 0 | 1 | 2; max?: number; needs?: (r: Run) => boolean; goal?: GoalId }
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
  // These are found by reaching a goal, see GOALS.
  { id: 'lastbar', name: 'Big Finish', text: 'In the last eight beats of every round, damage ×2.5.', icon: 'hourglass', rare: 0, goal: 'row' },
  { id: 'gilded', name: 'Golden Rule', text: 'Golden creatures hit 60% harder.', icon: 'crown', rare: 1, goal: 'gold', needs: (r) => r.team.some((u) => u.lv > 1) },
  { id: 'headstart', name: 'Head Start', text: 'In the first eight beats of every round, damage ×2.', icon: 'sunrise', rare: 0, goal: 'dawn' },
  { id: 'clean', name: 'Clean Hands', text: 'A wave with one miss at most gives 15 more light.', icon: 'sparkles', rare: 0, goal: 'clean' },
  { id: 'ambush', name: 'Ambush', text: 'Damage +50% while a leader has more than half its strength.', icon: 'crosshair', rare: 1, goal: 'swift' },
  { id: 'oddone', name: 'Odd One Out', text: 'Whoever is the only one of its colour hits twice as hard.', icon: 'gem', rare: 1, goal: 'rainbow' },
  { id: 'family', name: 'Big Family', text: 'Damage +1% for every 2 creatures on your side, up to 80%.', icon: 'users', rare: 1, goal: 'army' },
  { id: 'encore', name: 'Encore', text: 'Once a night, when your light goes out, it burns on with 35.', icon: 'flame', rare: 2, goal: 'close' },
  { id: 'guestbook', name: 'Guest Book', text: 'Every guest you leave alone also stays.', icon: 'book-open', rare: 0, goal: 'guests', needs: (r) => NIGHTS[r.rule - 1].kinds.includes('guest') },
  { id: 'escort', name: 'Escort', text: 'Epics and rarer hit 80% harder.', icon: 'gem', rare: 1, goal: 'friends', needs: (r) => r.team.some((u) => RARITIES.indexOf(SP[u.sp].rarity) > 1) },
  { id: 'patience', name: 'Patience', text: 'A Good also strikes, with your strongest creature.', icon: 'hand', rare: 0, goal: 'sleepers' },
  { id: 'nothing', name: 'All or Nothing', text: 'A Good is a miss now. Every Perfect brings two.', icon: 'dices', rare: 2, goal: 'last' },
];
export type GoalId = 'row' | 'gold' | 'dawn' | 'clean' | 'swift' | 'rainbow' | 'army' | 'close' | 'guests' | 'friends' | 'sleepers' | 'last';
/** What to aim for in the long run. Each goal puts a new charm in the bag, for good. `count` goals add up over all your nights. */
export interface Goal { id: GoalId; name: string; text: string; count?: number }
export const GOALS: readonly Goal[] = [
  { id: 'row', name: 'Steady as rain', text: 'Ward off 40 in a row.' },
  { id: 'gold', name: 'All that glitters', text: 'Turn a creature to gold.' },
  { id: 'dawn', name: 'First light', text: 'See the dawn.' },
  { id: 'clean', name: 'Not a scratch', text: 'Hold wave 5 or later without a single miss.' },
  { id: 'swift', name: 'Out before the chorus', text: 'Drive off a boss before half its song has passed.' },
  { id: 'rainbow', name: 'All colours', text: 'Have two of every colour on your side at once.' },
  { id: 'army', name: 'Room for one more', text: 'Have 300 creatures on your side.' },
  { id: 'close', name: 'By candlelight', text: 'Hold a wave with 8 light or less left.' },
  { id: 'guests', name: 'Good manners', text: 'Leave 25 guests alone.', count: 25 },
  { id: 'friends', name: 'Known by all', text: 'Make 12 new friends: bring a creature to its last form.', count: 12 },
  { id: 'sleepers', name: 'Sweet dreams', text: 'See 30 sleepwalkers safely past.', count: 30 },
  { id: 'last', name: 'Keeper of the gate', text: 'See the dawn of the last night.' },
];
export const CHARM = Object.fromEntries(CHARMS.map((c) => [c.id, c])) as Record<CharmId, Charm>;

/** `own` came along from your sanctuary: it has its own name and looks, keeps its seat and does not grow by copies. */
export interface Unit { sp: string; n: number; lv: number; grow: number; rest: number; dealt: number; own?: string }
/** A siege of the sanctuary in the big game: fixed waves, the last of which has to be beaten. See siege.ts. */
/** `vows`: what was sworn before this siege, see core/vows.ts. */
export interface Siege { roads: Road[]; hp: number[]; beats: number[]; tower: number; room: number; vows?: readonly OathId[] }
/** `then` is the second visit of somebody stubborn, and `first` the way back from there. `long`: beats to keep the ward down. */
export interface Note { beat: number; sp: string; el: Ward; from: Ward; done?: Grade; kind?: Kind; then?: Note; first?: Note; long?: number }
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
  /** Whose rule holds tonight. Usually that of the night itself, see NIGHTS. */
  rule: number;
  /** Charms you have found by reaching goals. */
  extra: CharmId[];
  feats: GoalId[]; guests: number; sleepers: number; saved: boolean;
  /** Where we are in the wave, in beats, and how every wave went: 2 without losing light, 1 with, 0 it went out. */
  now: number; before: number; tale: number[];
  /** Taps on a path where nobody was, and what a wave cost: by misses, by wrong paths, and by a leader who was still there. */
  wrong: number; byWrong: number;
  /** What you took along from the gatehouse, the omens you called, and which charms you sent back. */
  kit: Kit; rolls: number;
  /** Sparks for this night so far, and what this wave was played well for. */
  sparks: number; clear: readonly [perfects: number, wards: number]; heard: { song: Song; share: number; n: number } | null;
}
export type Ev =
  | { t: 'shot'; u: Unit; dmg: number; big?: boolean } | { t: 'join'; u: Unit; fresh: boolean; k: number } | { t: 'grow'; u: Unit } | { t: 'print'; sp: string } | { t: 'leave'; sp: string }
  | { t: 'block'; u: Unit } | { t: 'hurt'; n: number; free: boolean } | { t: 'heal'; n: number; u?: Unit } | { t: 'down' } | { t: 'out' } | { t: 'volley'; why: string } | { t: 'tower'; dmg: number }
  | { t: 'bounce' } | { t: 'rude' } | { t: 'guest'; sp: string } | { t: 'mend'; n: number } | { t: 'encore' };

export const ruleOf = (r: Run): Rule => NIGHTS[r.siege ? 0 : r.rule - 1];
/** Who may be among them in this wave. The first wave is always calm. */
export function kindsNow(r: Run): readonly Kind[] {
  const x = ruleOf(r);
  return r.wave < 2 ? [] : x.one ? [KINDS[(r.wave + (r.seed % 3)) % 3]] : x.kinds;
}
export const isBoss = (wave: number): boolean => wave % BOSS_EVERY === 0;
export const bossAt = (wave: number): { species: string; name: string } => REGIONS[(Math.floor(wave / BOSS_EVERY) - 1) % REGIONS.length].boss;
const wardOf = (sp: string, r: () => number): Ward => { const el = SP[sp].el; return el === 'hollow' ? WARDS[Math.floor(r() * 4)] : el; };
export const count = (r: Run, id: CharmId): number => r.charms.filter((c) => c === id).length;
export const got = (r: Run, id: CharmId): boolean => r.charms.includes(id);
export const seats = (r: Run): number => (r.siege?.room ?? SEATS) + count(r, 'table');
/** The last wave before dawn, whether this one has to be beaten, and how deep in the night it feels. */
export const lastWave = (r: Run): number => r.siege?.roads.length ?? DAWN;
/** The song of a wave. Bosses bring their own. */
export const songAt = (r: Run, wave = r.wave): Song | null => (r.siege || isBoss(wave) ? null : SONG[r.kit.set[Math.min(2, Math.floor((wave - 1) / BOSS_EVERY)) as 0 | 1 | 2]]);
const has2 = (r: Run, id: UpId): number => r.kit.house[id] * UP[id].step;
const omen = (r: Run, n: number): boolean => r.kit.omen >= n;
const sworn = (r: Run, id: OathId): number => (r.siege?.vows?.includes(id) ? OATH_K[id] : 1);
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
export const size = (r: Run): number => r.team.reduce((a, u) => a + u.n, 0);
/** Everything that makes the whole side stronger. */
export function force(r: Run): number {
  let k = (1 + kinOf(r, 'ember') / 100) * (1 + Math.min(60, r.gift) * 0.01) * (1 + has2(r, 'bell') / 100) * (1 + GRIT * r.kit.grit);
  if (got(r, 'showoff')) k *= 1 + Math.min(0.8, r.streak * 0.02);
  if (got(r, 'nerves') && r.light < 40) k *= 1.7;
  if (got(r, 'grudge')) k *= 1 + 0.12 * r.grudge;
  if (got(r, 'mixed') && WARDS.every((w) => r.team.some((u) => SP[u.sp].el === w || SP[u.sp].el === 'hollow'))) k *= 1.6;
  if (got(r, 'few') && r.team.length <= 4) k *= 2.5;
  if (got(r, 'blindfold')) k *= 2;
  if (got(r, 'glass')) k *= 2.5;
  // A wave is one round. A boss that is still standing gets more of them, of sixteen beats.
  if (got(r, 'headstart') && r.now < 8) k *= 2;
  if (got(r, 'lastbar') && r.now >= (r.phrase ? 16 : beatsNow(r)) - 8) k *= 2.5;
  if (got(r, 'ambush') && r.hp > r.full / 2) k *= 1.5;
  if (got(r, 'family')) k *= 1 + Math.min(0.8, size(r) * 0.005);
  return k;
}
/** How much wider the moment for a Perfect is. */
export const ease = (r: Run): number => (1 + kinOf(r, 'tide') / 100) * (1 + 0.15 * count(r, 'steady')) * (omen(r, 6) ? 0.9 : 1) * sworn(r, 'narrow');
/** And how much shorter the moment that still counts as Good. */
export const strict = (r: Run): number => sworn(r, 'narrow');
/** Milliseconds between the first glimpse of a creature and the gate. */
export function travel(r: Run): number {
  const t = 1750 - Math.min(depth(r), 20) * 32 - (r.night - 1) * 18;
  return Math.max(760, t * (r.road?.twist === 'rush' ? 0.76 : 1) * (got(r, 'fast') ? 0.85 : 1) * (ruleOf(r).quick ?? 1) * (omen(r, 1) ? 0.92 : 1) * sworn(r, 'quick'));
}
export const hidden = (r: Run): boolean => r.road?.twist === 'veils' || got(r, 'blindfold');
/** Light lost by a miss (and per wave), regained after a wave (and in a siege), lost when the night is still standing (and per wave). */
export const RULE = { miss: 3, missUp: 0.62, heal: 14, siege: 5, few: 4, rest: 8, burn: 6, burnUp: 3, siegeBurn: 12, bite: 23, biteUp: 1.8, rude: 5, guest: 3, encore: 35 };
export const missCost = (r: Run): number => (r.siege ? (r.siege.roads.length > 2 ? RULE.siege : RULE.few) + r.wave - 1 : Math.round((RULE.miss + depth(r) * RULE.missUp) * (1 + 0.08 * (r.night - 1)) * (omen(r, 5) ? 1.25 : 1) * (1 - GRIT_MISS * r.kit.grit)));
/** What the night can take. Measured with simulated players, see docs/NIGHT.md. */
export const HP: { waves: number[]; on: number; night: number } = { waves: [50, 150, 400, 800, 2600, 4500, 9000, 15500, 25000, 70000, 78000, 125000, 200000, 300000, 750000], on: 1.3, night: 1.14 };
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
export const empty = (seed: number, night = 1): Run => ({ seed: seed >>> 0, night, wave: 1, light: LIGHT, max: LIGHT, team: [], charms: [], roads: [], road: null, prints: {}, hp: 0, full: 0, streak: 0, best: 0, perfects: 0, hits: 0, misses: 0, bound: 0, gift: 0, grudge: 0, spare: 0, top: 0, phrase: 0, byMiss: 0, byNight: 0, wrong: 0, byWrong: 0, met: [], over: false, caught: {}, siege: null, rule: night, extra: [], feats: [], guests: 0, sleepers: 0, saved: false, now: 0, before: LIGHT, tale: [], kit: NOKIT, rolls: 0, sparks: 0, clear: [0, 0], heard: null });
export function begin(seed: number, night = 1, friend = 'ashling', rule = night, kit: Kit = NOKIT): Run {
  const r = empty(seed, night);
  r.rule = rule; r.kit = kit;
  r.max = r.light = r.before = LIGHT + has2(r, 'lantern') - (omen(r, 3) ? 15 : 0);
  bind(r, friend, startCopies(friend) + has2(r, 'bowl') + kit.bring, []);
  if (kit.house.bench && kit.second && kit.second.sp !== friend) bind(r, kit.second.sp, startCopies(kit.second.sp) + kit.second.bring, []);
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
    const known = r.team.filter((u) => u.lv < GROW.length).map((u) => u.sp).sort(() => q() - 0.5);
    for (const id of known.slice(0, i ? 1 : 2)) if (sp.length < 2) sp.push(id);
    for (let guard = 0; sp.length < 3 && guard < 60; guard++) {
      const rar = rarityAt(r.wave, lucky, q), some = DAYFOLK.filter((x) => x.rarity === rar && !sp.includes(x.id));
      const x = some.length ? pick(some, q) : null;
      // Never all three in one colour: then there would be nothing to read.
      if (x && !(sp.length === 2 && sp.every((id) => SP[id].el === x.el))) sp.push(x.id);
    }
    const lead = sp.slice().sort((a, b) => POW[SP[b].rarity] - POW[SP[a].rarity])[0];
    out.push({ sp, twist, leader: boss ? bossAt(r.wave).species : lead, notes: Math.round(notesOf(r.wave, twist) * (ruleOf(r).crowd ?? 1)) });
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
/** The same for a waltz: three beats in a bar. */
const WALTZ: typeof RHYTHM = [
  [[0], [0]],
  [[0, 1], [0, 2]],
  [[0, 1, 2], [0, 1.5, 2], [0, 1, 1.5]],
  [[0, 1, 1.5, 2], [0, 0.5, 1, 2], [0, 1, 2, 2.5]],
  [[0, 0.5, 1, 1.5, 2], [0, 1, 1.5, 2, 2.5], [0, 0.5, 1, 2, 2.5]],
];
export const barOf = (r: Run): number => (songAt(r)?.waltz ? 3 : 4);
export function phrase(r: Run, road: Road, beats: number, n: number, salt = 0): Note[] {
  const three = barOf(r) === 3, bar = three ? 3 : 4, q = rnd(r, 20 + salt), bars = Math.floor(beats / bar), out: Note[] = [];
  // Who comes, in the right proportions, as a bag to draw from.
  const w = road.sp.map((id) => SHARE[SP[id].rarity]), sum = w.reduce((a, b) => a + b, 0), bag: string[] = [];
  road.sp.forEach((id, i) => { for (let k = Math.max(1, Math.round((w[i] / sum) * n)); k > 0; k--) bag.push(id); });
  while (bag.length < n) bag.push(road.sp[0]);
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  // Two bars of every kind, that come back as the need arises: a tune, not a random row.
  const tunes = (three ? WALTZ : RHYTHM).map((v) => [pick(v, q), pick(v, q)]);
  const alone = road.twist === 'pairs' ? Math.ceil(bag.length * 0.72) : bag.length;
  let at = 0;
  for (let b = 0; b < bars && at < alone; b++) {
    const need = b === bars - 1 ? 1 : ((alone - at) / (bars - b - 0.5)) * (b % 4 === 3 ? 1.2 : 1), fit = (v: readonly number[]): number => Math.abs(v.length - need);
    const tune = need <= 1.5 ? [0] : tunes.map((v) => v[b % 2]).sort((x, y) => fit(x) - fit(y))[0];
    for (const x of tune) {
      if (at >= alone) break;
      const sp = bag[at++], el = wardOf(sp, q);
      out.push({ beat: b * bar + x, sp, el, from: el });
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
  mingle(out, kindsNow(r), beats, q);
  return out.sort((a, b) => a.beat - b.beat || WARDS.indexOf(a.el) - WARDS.indexOf(b.el));
}

/** Turns some of a phrase into the stubborn, guests and sleepwalkers, so that two thumbs are always enough. */
function mingle(out: Note[], kinds: readonly Kind[], beats: number, q: () => number): void {
  const share = kinds.length > 1 ? 0.1 : 0.17, n = out.length, all = out.slice();
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const at = (b: number): number => out.filter((x) => x.beat === b).length;
  /** Nobody else on this path from `a` to `b` beats after somebody. */
  const free = (x: Note, a: number, b: number): boolean => !out.some((y) => y !== x && y.el === x.el && y.beat >= x.beat + a && y.beat <= x.beat + b);
  const asleep = (b: number): boolean => out.some((x) => x.kind === 'sleep' && b >= x.beat && b <= x.beat + x.long! + 0.5);
  for (const kind of kinds) {
    let left = Math.max(1, Math.round(n * share));
    for (const x of all) {
      if (!left) break;
      if (x.kind || x.first) continue;
      if (kind === 'guest') { if (at(x.beat) > 1 || !free(x, -1, 1)) continue; x.kind = 'guest'; }
      else if (kind === 'twice') {
        const b = x.beat + 1;
        if (b > beats - 1 || !free(x, 0, 1.5) || at(b) > 1 || asleep(b) || asleep(x.beat)) continue;
        x.kind = 'twice'; x.then = { beat: b, sp: x.sp, el: x.el, from: x.el, first: x };
        out.push(x.then);
      } else {
        const long = 2;
        if (x.beat + long > beats - 0.5 || !free(x, 0, long + 0.5) || at(x.beat) > 1 || asleep(x.beat) || asleep(x.beat + long)) continue;
        // One thumb is busy, so the others come one at a time meanwhile.
        if (out.some((y) => y.beat > x.beat && y.beat <= x.beat + long + 0.5 && (at(y.beat) > 1 || y.kind === 'sleep'))) continue;
        x.kind = 'sleep'; x.long = long;
      }
      left--;
    }
  }
}

export function open(r: Run, road: Road): Note[] {
  r.road = road; r.phrase = 0; r.clear = [r.perfects, r.hits + r.misses]; r.grudge = 0; r.now = 0; r.before = r.light; r.spare = got(r, 'second') ? 2 : 0;
  r.full = r.hp = r.siege?.hp[r.wave - 1] ?? Math.round(nightHp(r.wave, r.night) * (omen(r, 2) ? 1.2 : 1) * (omen(r, 8) ? 1.5 : 1));
  for (const u of r.team) u.rest = 0;
  const notes = phrase(r, road, beatsNow(r), road.notes);
  // Whoever you brought along: good hands always hold the gate.
  if (r.siege) r.full = r.hp = Math.max(1, Math.round(Math.min(r.full, reach(r) * FAIR.room) * sworn(r, 'stout')));
  return notes;
}
/** At the gate of the sanctuary nobody is stronger than what this many Perfects (the rest Good) can drive off with a little time to spare. */
export const FAIR = { perfect: 0.8, room: 0.95 };
/** What this side does in one wave with hands like that. Played on a copy, always the same way. */
function reach(r: Run): number {
  const c: Run = structuredClone(r), len = beatsNow(c), notes = phrase(c, c.road!, len, c.road!.notes);
  c.hp = c.full = 1e12;
  let i = 0, p = 0.35;
  for (let b = 0; b < len; b++) {
    beat(c, b);
    for (; i < notes.length && notes[i].beat < b + 1; i++) { const x = notes[i]; if (x.done) continue; p += FAIR.perfect; const good = p < 1; if (!good) p -= 1; ward(c, x, good ? 'good' : 'perfect'); }
  }
  return 1e12 - c.hp;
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

/** What a charm does for this one alone. */
export function alone(r: Run, u: Unit): number {
  const x = SP[u.sp], s = songAt(r);
  let k = x.role === 'Striker' && got(r, 'teeth') ? 1.6 : 1;
  if (s) { if (s.el && (x.el === s.el || x.el === 'hollow')) k *= 1.3; if (s.rare && rareStep(u.sp) > 1) k *= 1 + s.rare; if (s.all) k *= 1 + s.all; }
  if (u.lv > 2 && got(r, 'gilded')) k *= 1.6;
  if (got(r, 'escort') && RARITIES.indexOf(x.rarity) > 1) k *= 1.8;
  if (got(r, 'oddone') && r.team.filter((y) => SP[y.sp].el === x.el).length === 1) k *= 2;
  return k;
}
function strike(r: Run, u: Unit, k: number, ev: Ev[], big = false): void {
  if (r.hp <= 0) return;
  const dmg = Math.max(1, Math.round(powOf(u) * k * force(r) * alone(r, u)));
  r.hp = Math.max(0, r.hp - dmg);
  u.dealt += dmg;
  r.top = Math.max(r.top, dmg);
  ev.push({ t: 'shot', u, dmg, big });
  if (r.hp <= 0) { ev.push({ t: 'down' }); if (!r.siege && isBoss(r.wave) && !r.phrase && r.now < beatsNow(r) / 2) feat(r, 'swift'); }
}
const feat = (r: Run, id: GoalId): void => { if (!r.feats.includes(id)) r.feats.push(id); };
const best = (r: Run): Unit => r.team.reduce((a, b) => (powOf(b) > powOf(a) ? b : a));
function volley(r: Run, why: string, ev: Ev[]): void {
  ev.push({ t: 'volley', why });
  for (const u of r.team) strike(r, u, 1.4, ev);
}
function heal(r: Run, n: number, ev: Ev[], u?: Unit): void {
  const v = Math.min(n * sworn(r, 'dry'), r.max - r.light);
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
  if (r.light > 0) return;
  if (got(r, 'encore') && !r.saved) { r.saved = true; r.light = Math.min(r.max, RULE.encore); ev.push({ t: 'encore' }); return; }
  r.over = true; r.tale.push(0); score(r); ev.push({ t: 'out' });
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
  while (!u.own && u.lv < GROW.length && u.n >= growAt(r, u.lv)) { u.lv++; ev.push({ t: 'grow', u }); if (u.lv === 3) feat(r, 'gold'); }
  if (size(r) >= 300) feat(r, 'army');
  if (WARDS.every((w) => r.team.filter((y) => SP[y.sp].el === w || SP[y.sp].el === 'hollow').length > 1)) feat(r, 'rainbow');
}
/** Somebody reached the gate, and this is how well you warded. */
export function ward(r: Run, x: Note, g: Grade): Ev[] {
  const ev: Ev[] = [];
  if (x.kind === 'guest') {
    // A guest wanted nothing. That you pushed it away costs you.
    x.done = 'miss'; r.streak = 0;
    ev.push({ t: 'rude' });
    if (r.hp > 0) { const was = r.light; hurt(r, RULE.rude, ev, true); r.byMiss += Math.max(0, was - r.light); }
    return ev;
  }
  if (g === 'good' && got(r, 'nothing')) g = 'miss';
  x.done = g;
  if (g === 'miss') {
    // Whoever is through does not come again.
    if (x.then) x.then.done = 'miss';
    r.misses++; r.streak = 0; r.grudge++;
    // Without their leader they only walk past: a strong side also keeps you safe.
    if (r.hp > 0) { const was = r.light; hurt(r, missCost(r), ev); r.byMiss += was - r.light; } else ev.push({ t: 'hurt', n: 0, free: true });
    return ev;
  }
  r.hits++;
  r.best = Math.max(r.best, ++r.streak);
  if (r.streak >= 40) feat(r, 'row');
  if (x.kind === 'sleep') r.sleepers++;
  const two = x.first || x.kind === 'sleep' ? 2 : 1;
  let k = 0;
  if (g === 'perfect') {
    r.perfects++;
    k = got(r, 'echo') && r.perfects % 5 === 0 ? 2 : 1;
    if (got(r, 'fast') && r.perfects % 2 === 0) k++;
    if (got(r, 'nothing')) k++;
  } else {
    if (got(r, 'arms')) k = 1;
    else if (x.kind !== 'twice') { if ((r.prints[x.sp] = (r.prints[x.sp] ?? 0) + two) >= 2) { r.prints[x.sp] = 0; k = 1 / two; } else ev.push({ t: 'print', sp: x.sp }); }
    if (got(r, 'patience') && r.team.length) strike(r, best(r), 1.4, ev);
  }
  // The stubborn only stay the second time.
  if (x.kind === 'twice') ev.push({ t: 'bounce' }); else if (k) bind(r, x.sp, k * two, ev);
  if (g === 'perfect') {
    for (const u of r.team) {
      const s = SP[u.sp], same = s.el === x.el || s.el === 'hollow';
      if (s.role === 'Caster' && (same || got(r, 'magic'))) strike(r, u, SPELL * (got(r, 'magic') ? 0.7 : 1), ev, true);
      else if (s.role === 'Mender' && same) { heal(r, 1 + u.lv * 0.5, ev, u); if (got(r, 'teacup')) strike(r, u, 5, ev, true); }
    }
    if (got(r, 'drum') && r.team.length) strike(r, best(r), 0.5, ev);
    const every = kinOf(r, 'storm');
    if (every && r.perfects % every === 0) volley(r, 'Thunder', ev);
  }
  if (got(r, 'metronome') && r.streak % 10 === 0) volley(r, 'Metronome', ev);
  return ev;
}
/** A guest came through, and nobody stood in its way. */
export function pass(r: Run, x: Note): Ev[] {
  const ev: Ev[] = [{ t: 'guest', sp: x.sp }];
  x.done = 'perfect'; r.guests++;
  heal(r, RULE.guest, ev);
  if (got(r, 'guestbook')) bind(r, x.sp, 1, ev);
  return ev;
}
/** A tap on a path where nobody was, while somebody stood elsewhere. Pressing everything at once is not warding. */
export function stray(r: Run): Ev[] {
  const ev: Ev[] = [], n = Math.min(2, r.light - 1);
  r.streak = 0; r.wrong++;
  if (n > 0 && r.hp > 0) { r.light -= n; r.byWrong += n; ev.push({ t: 'hurt', n, free: false }); }
  return ev;
}
/** Called on every beat of the music: whose turn is it to throw something at the night? */
export function beat(r: Run, b: number): Ev[] {
  const ev: Ev[] = [], mend = ruleOf(r).mend;
  r.now = b;
  if (mend && b % 4 === 3 && r.hp > 0 && r.hp < r.full) { const was = r.hp; r.hp = Math.min(r.full, r.hp + Math.ceil(r.full * mend)); ev.push({ t: 'mend', n: r.hp - was }); }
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
  const ev: Ev[] = [], left = r.hp / r.full, bite = Math.round(left * (RULE.bite + depth(r) * RULE.biteUp) * (1 - has2(r, 'doors') / 100));
  if (bite) { r.byNight += Math.min(r.light, bite); hurt(r, bite, ev, true); }
  else if (r.road) bind(r, r.road.leader, bossNow(r) ? 2 : 1, ev);
  if (r.over) return { bite, heal: 0, ev };
  score(r);
  if (r.light <= 8) feat(r, 'close');
  if (!r.grudge && r.wave >= 5) feat(r, 'clean');
  if (r.wave >= DAWN && !r.siege) { feat(r, 'dawn'); if (r.night >= NIGHTS.length) feat(r, 'last'); }
  r.tale.push(r.light >= r.before ? 2 : 1);
  const was = r.light;
  heal(r, Math.round(((r.siege ? RULE.rest : RULE.heal) + 8 * count(r, 'supper') + (bossNow(r) ? 15 : 0) + has2(r, 'wick') + (songAt(r)?.light ?? 0) - (omen(r, 4) ? 4 : 0)) * (ruleOf(r).heal ?? 1)) + (got(r, 'clean') && r.grudge < 2 ? 15 : 0), ev);
  const k = kinOf(r, 'bloom');
  if (k) for (const u of r.team) if (SP[u.sp].el === 'bloom' || SP[u.sp].el === 'hollow') u.grow *= 1 + k / 100;
  return { bite, heal: Math.round(r.light - was), ev };
}
/** What a wave pays in sparks, held or not, and how well its song was played. Later nights, omens and quick songs pay more. */
export function score(r: Run): void {
  if (r.siege) return;
  const p = r.perfects - r.clear[0], n = r.hits + r.misses - r.clear[1], s = songAt(r);
  r.sparks += ((r.over ? 0 : 2 + (isBoss(r.wave) ? 8 : 0)) + p * 0.1) * (1 + 0.12 * (r.night - 1)) * (1 + OMEN_PAY * r.kit.omen) * (1 + (s ? quickPay(s) : 0) / 100);
  r.heard = s && !r.over ? { song: s, share: p / Math.max(1, n), n } : null;
  r.clear = [r.perfects, r.hits + r.misses];
}
/** Charms that need a whole night to be worth anything. A siege is over in three waves. */
const SLOW: readonly CharmId[] = ['table', 'magnet', 'gift', 'signpost', 'cradle', 'supper', 'few', 'fast'];
/** `early`: a charm before the first wave. */
export const rollsLeft = (r: Run): number => has2(r, 'bag') - r.rolls;
export function charmsFor(r: Run, early = false): Charm[] {
  const q = rnd(r, (early ? 3 : 2) + r.rolls * 100), pool = CHARMS.filter((c) => !(r.siege && SLOW.includes(c.id)) && (!c.goal || r.extra.includes(c.id)) && count(r, c.id) < (c.max ?? 1) && (!c.needs || c.needs(r))), out: Charm[] = [];
  while (out.length < (omen(r, 7) ? 2 : 3) && pool.length) {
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
  if (id === 'cradle') for (const u of r.team) while (!u.own && u.lv < GROW.length && u.n >= growAt(r, u.lv)) u.lv++;
}
export function next(r: Run): void {
  r.wave++;
  r.road = null;
  r.roads = paths(r);
}

/** The night of a day: the same for everybody, with every charm in the bag and a first friend you did not choose. */
export function tonight(day: number): { seed: number; friend: string; rule: number } {
  const seed = (Math.imul(day + 7, 0x9e3779b1) ^ 0x5bd1e995) >>> 0, q = seeded(seed), some = DAYFOLK.filter((x) => x.rarity === 'rare' || x.rarity === 'common');
  return { seed, friend: pick(some, q).id, rule: 2 + (((day % 8) + 8) % 8) };
}
export const EXTRA: readonly CharmId[] = CHARMS.filter((c) => c.goal).map((c) => c.id);
export function beginTonight(day: number): Run { const t = tonight(day), r = begin(t.seed, 1, t.friend, t.rule); r.extra = [...EXTRA]; return r; }
