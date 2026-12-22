/** Everything tunable about the game world. No logic, no DOM. */

export type Ward = 'ember' | 'tide' | 'bloom' | 'storm';
export type El = Ward | 'hollow';
export const WARDS: readonly Ward[] = ['ember', 'tide', 'bloom', 'storm'];

/** Each ward button joins the fight at this stage, so newcomers start with two. */
export const WARD_STAGE: Record<Ward, number> = { ember: 1, tide: 1, bloom: 4, storm: 9 };

export const EL_NAME: Record<El, string> = { ember: 'Ember', tide: 'Tide', bloom: 'Bloom', storm: 'Storm', hollow: 'Hollow' };
const BEATS: Record<Ward, Ward> = { ember: 'bloom', bloom: 'storm', storm: 'tide', tide: 'ember' };
export const strongAgainst = (e: El): Ward | null => (e === 'hollow' ? null : BEATS[e]);

export function matchup(att: El, def: El): number {
  if (att === 'hollow') return 1.5;
  if (def === 'hollow') return 1;
  if (BEATS[att] === def) return 1.5;
  if (BEATS[def] === att) return 0.75;
  return 1;
}

// ---------------------------------------------------------------- creatures
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export const RARITIES: readonly Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
export const RARITY: Record<Rarity, { name: string; odds: number; dps: number; color: string }> = {
  common: { name: 'Common', odds: 0.62, dps: 1, color: '#a9b4b8' },
  rare: { name: 'Rare', odds: 0.265, dps: 1.7, color: '#4fb3ff' },
  epic: { name: 'Epic', odds: 0.09, dps: 3, color: '#c98bff' },
  legendary: { name: 'Legendary', odds: 0.022, dps: 6, color: '#ffb43d' },
  mythic: { name: 'Mythic', odds: 0.003, dps: 13, color: '#ff5f8a' },
};
export const PITY = 50;
export const SHINY_ODDS = 0.02;

/** What a creature adds on top of its damage while it is on the team. */
export type Trait = 'dmg' | 'essence' | 'counter' | 'boss' | 'surge' | 'crit';
export interface Species {
  id: string;
  name: string;
  el: El;
  rarity: Rarity;
  trait: Trait;
  power: number;
  lore: string;
}
const s = (id: string, name: string, el: El, rarity: Rarity, trait: Trait, power: number, lore: string): Species => ({ id, name, el, rarity, trait, power, lore });

export const SPECIES: readonly Species[] = [
  s('ashling', 'Ashling', 'ember', 'common', 'dmg', 0.1, 'A coal that refused to go out.'),
  s('drippet', 'Drippet', 'tide', 'common', 'essence', 0.12, 'Carries one drop of the first sea.'),
  s('sporeling', 'Sporeling', 'bloom', 'common', 'essence', 0.12, 'Grows wherever something has ended.'),
  s('zephyrkin', 'Zephyrkin', 'storm', 'common', 'crit', 0.05, 'Mostly weather. Partly opinion.'),
  s('kilnback', 'Kilnback', 'ember', 'rare', 'boss', 0.25, 'Bakes its own armour every winter.'),
  s('mournmaw', 'Mournmaw', 'tide', 'rare', 'counter', 0.25, 'Its lantern shows you what you miss.'),
  s('thornhide', 'Thornhide', 'bloom', 'rare', 'dmg', 0.18, 'Gentle, if you stay behind it.'),
  s('galewisp', 'Galewisp', 'storm', 'rare', 'surge', 0.2, 'A kite whose owner never came back.'),
  s('cindreaver', 'Cindreaver', 'ember', 'epic', 'crit', 0.1, 'Two blades, one grudge.'),
  s('brinewraith', 'Brinewraith', 'tide', 'epic', 'essence', 0.3, 'The tide keeps what it is owed.'),
  s('mossgrave', 'Mossgrave', 'bloom', 'epic', 'boss', 0.4, 'A headstone that got up to look for its name.'),
  s('volthorn', 'Volthorn', 'storm', 'epic', 'surge', 0.35, 'Counts thunder in its shell.'),
  s('pyrelich', 'Pyrelich', 'ember', 'legendary', 'dmg', 0.45, 'Last priest of a burned city.'),
  s('sunkenlord', 'Sunkenlord', 'tide', 'legendary', 'boss', 0.7, 'Wears the temple that drowned it.'),
  s('rotwarden', 'Rotwarden', 'bloom', 'legendary', 'essence', 0.6, 'Forests ask its permission to die.'),
  s('tempestrix', 'Tempestrix', 'storm', 'legendary', 'counter', 0.7, 'Where it lands, the sky is over.'),
  s('voidmoth', 'Voidmoth', 'hollow', 'mythic', 'dmg', 1, 'Drawn to the light at the end of things.'),
  s('knellkeeper', 'Knellkeeper', 'hollow', 'mythic', 'surge', 1, 'It rings, and the world remembers to breathe.'),
];
export const SP: Record<string, Species> = Object.fromEntries(SPECIES.map((x) => [x.id, x]));

export const TRAIT_TEXT: Record<Trait, (v: string) => string> = {
  dmg: (v) => `+${v} team damage`,
  essence: (v) => `+${v} essence`,
  counter: (v) => `+${v} counter damage on Perfect`,
  boss: (v) => `+${v} damage to guardians`,
  surge: (v) => `+${v} Surge charge`,
  crit: (v) => `+${v} critical chance`,
};

/** Levels at which a creature changes shape and triples in strength. */
export const EVOLVE = [25, 75] as const;
export const EVOLVE_MULT = 3;
/** Copies needed to go from star n to n+1. */
export const STAR_COST = [1, 2, 3, 5, 8, 12, 18, 25] as const;
export const STAR_MULT = 1.6;

// ---------------------------------------------------------------- regions
export interface Region {
  id: string;
  name: string;
  boss: string;
  bossName: string;
  pool: string[];
}
export const STAGES_PER_REGION = 10;
export const REGIONS: readonly Region[] = [
  { id: 'cinder', name: 'The Cinderwaste', boss: 'kilnback', bossName: 'Old Kilnmother', pool: ['ashling', 'drippet', 'kilnback', 'sporeling'] },
  { id: 'reach', name: 'The Drowned Reach', boss: 'sunkenlord', bossName: 'The Sunken King', pool: ['drippet', 'mournmaw', 'zephyrkin', 'brinewraith'] },
  { id: 'rot', name: 'The Rotwood', boss: 'rotwarden', bossName: 'Antlered Quiet', pool: ['sporeling', 'thornhide', 'mossgrave', 'ashling'] },
  { id: 'span', name: 'The Howling Span', boss: 'tempestrix', bossName: 'Mother of Gales', pool: ['zephyrkin', 'galewisp', 'volthorn', 'drippet'] },
  { id: 'pyre', name: 'The Pale Pyre', boss: 'pyrelich', bossName: 'The Ash Bishop', pool: ['cindreaver', 'mossgrave', 'kilnback', 'galewisp'] },
  { id: 'hollow', name: 'The Hollow', boss: 'voidmoth', bossName: 'Mourne, the Hollowed', pool: ['brinewraith', 'cindreaver', 'volthorn', 'mossgrave'] },
];
export const regionOf = (stage: number): number => Math.floor((stage - 1) / STAGES_PER_REGION) % REGIONS.length;
export const nightOf = (stage: number): number => Math.floor((stage - 1) / (STAGES_PER_REGION * REGIONS.length));
export const isRegionBoss = (stage: number): boolean => stage % STAGES_PER_REGION === 0;
export const WAVES = 6;

// ---------------------------------------------------------------- sanctuary
export interface Building {
  id: string;
  name: string;
  cost: number;
  prod: number;
  text: string;
}
export const BUILDINGS: readonly Building[] = [
  { id: 'hearth', name: 'Hearth', cost: 20, prod: 0.25, text: 'Somebody has to keep the fire.' },
  { id: 'well', name: 'Moonwell', cost: 300, prod: 1.8, text: 'Draws essence up from below.' },
  { id: 'garden', name: 'Spore Garden', cost: 4500, prod: 14, text: 'It glows. Do not ask why.' },
  { id: 'loom', name: 'Storm Loom', cost: 75000, prod: 115, text: 'Weaves wind into something useful.' },
  { id: 'forge', name: 'Ward Forge', cost: 1.4e6, prod: 1050, text: 'Every spark is worth collecting.' },
  { id: 'library', name: 'Echo Library', cost: 3e7, prod: 11000, text: 'The dead talk. Someone writes it down.' },
  { id: 'bell', name: 'Bell Tower', cost: 7.5e8, prod: 130000, text: 'Rings with the Knell, a little louder each day.' },
  { id: 'heart', name: 'World Heart', cost: 2.2e10, prod: 1.8e6, text: 'You are rebuilding the thing that broke.' },
];
export const BUILD_GROWTH = 1.15;
/** Every one of these levels doubles that building's output. */
export const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000] as const;

// ---------------------------------------------------------------- skill tree
export type Kind =
  | 'dmg' | 'crit' | 'critDmg' | 'boss' | 'bossTime' | 'slot'
  | 'counter' | 'comboCap' | 'comboPow' | 'surge' | 'surgeDur' | 'surgePow' | 'keep' | 'double'
  | 'essence' | 'build' | 'buildCost' | 'offEff' | 'offCap' | 'auto'
  | 'xp' | 'key' | 'luck' | 'shiny' | 'bond' | 'dawn' | 'start'
  | 'ember' | 'tide' | 'bloom' | 'storm';

export type Unit = 'pct' | 'flat' | 'sec' | 'hour';
export interface Node {
  id: string;
  br: Ward;
  name: string;
  text: string;
  kind: Kind;
  per: number;
  unit: Unit;
  max: number;
  cost: number;
  req: string | null;
  /** Position on the map: ring (distance) and lane (-1, 0, 1 within the branch). */
  ring: number;
  lane: number;
}
const n = (id: string, br: Ward, name: string, text: string, kind: Kind, per: number, unit: Unit, max: number, cost: number, req: string | null, ring: number, lane: number): Node =>
  ({ id, br, name, text, kind, per, unit, max, cost, req, ring, lane });

export const BRANCH: Record<Ward, string> = { ember: 'Fury', tide: 'Rhythm', bloom: 'Harvest', storm: 'Fate' };
export const TREE: readonly Node[] = [
  n('f1', 'ember', 'Kindling', 'Team damage', 'dmg', 0.1, 'pct', 10, 1, null, 1, 0),
  n('f2', 'ember', 'Sharp Fangs', 'Critical chance', 'crit', 0.02, 'pct', 10, 1, 'f1', 2, -1),
  n('f3', 'ember', 'Cruel Edge', 'Critical damage', 'critDmg', 0.2, 'pct', 10, 1, 'f2', 3, -1),
  n('f4', 'ember', 'Ember Pact', 'Ember creatures deal more', 'ember', 0.2, 'pct', 10, 1, 'f1', 2, 0),
  n('f5', 'ember', 'Giantfall', 'Damage to guardians', 'boss', 0.15, 'pct', 10, 1, 'f1', 2, 1),
  n('f6', 'ember', 'Borrowed Time', 'Longer guardian timer', 'bossTime', 1, 'sec', 10, 2, 'f5', 3, 1),
  n('f7', 'ember', 'Pack Hunt', 'Team damage', 'dmg', 0.2, 'pct', 10, 2, 'f4', 3, 0),
  n('f8', 'ember', 'Fourth Bond', 'One more creature on your team', 'slot', 1, 'flat', 1, 20, 'f7', 4, 0),
  n('f9', 'ember', 'Endless Fire', 'Team damage, forever', 'dmg', 0.08, 'pct', 999, 3, 'f8', 5, 0),

  n('k1', 'tide', 'Steady Hand', 'Counter damage on Perfect', 'counter', 0.15, 'pct', 10, 1, null, 1, 0),
  n('k2', 'tide', 'Long Memory', 'Higher combo limit', 'comboCap', 5, 'flat', 10, 1, 'k1', 2, -1),
  n('k3', 'tide', 'Crescendo', 'Each combo point is worth more', 'comboPow', 0.002, 'pct', 10, 2, 'k2', 3, -1),
  n('k4', 'tide', 'Tide Pact', 'Tide creatures deal more', 'tide', 0.2, 'pct', 10, 1, 'k1', 2, 0),
  n('k5', 'tide', 'Rising Water', 'Surge charges faster', 'surge', 0.1, 'pct', 10, 1, 'k1', 2, 1),
  n('k6', 'tide', 'High Tide', 'Surge lasts longer', 'surgeDur', 0.5, 'sec', 10, 2, 'k5', 3, 1),
  n('k7', 'tide', 'Forgiving Bell', 'Keep more combo when you miss', 'keep', 0.05, 'pct', 8, 2, 'k4', 3, 0),
  n('k8', 'tide', 'Second Heartbeat', 'Chance for a Perfect to counter twice', 'double', 0.05, 'pct', 10, 3, 'k7', 4, 0),
  n('k9', 'tide', 'Endless Rhythm', 'Counter damage, forever', 'counter', 0.1, 'pct', 999, 3, 'k8', 5, 0),

  n('h1', 'bloom', 'Gleaning', 'Essence from everything', 'essence', 0.1, 'pct', 10, 1, null, 1, 0),
  n('h2', 'bloom', 'Tended Hearth', 'Building output', 'build', 0.15, 'pct', 10, 1, 'h1', 2, -1),
  n('h3', 'bloom', 'Haggler', 'Buildings cost less', 'buildCost', 0.02, 'pct', 15, 1, 'h2', 3, -1),
  n('h4', 'bloom', 'Bloom Pact', 'Bloom creatures deal more', 'bloom', 0.2, 'pct', 10, 1, 'h1', 2, 0),
  n('h5', 'bloom', 'Sleepwalkers', 'Offline earnings rate', 'offEff', 0.05, 'pct', 10, 1, 'h1', 2, 1),
  n('h6', 'bloom', 'Deep Night', 'Longer offline limit', 'offCap', 1, 'hour', 16, 1, 'h5', 3, 1),
  n('h7', 'bloom', 'Instinct', 'Creatures ward attacks on their own', 'auto', 0.05, 'pct', 10, 2, 'h4', 3, 0),
  n('h8', 'bloom', 'Old Growth', 'Building output', 'build', 0.3, 'pct', 10, 3, 'h7', 4, 0),
  n('h9', 'bloom', 'Endless Harvest', 'Essence, forever', 'essence', 0.08, 'pct', 999, 3, 'h8', 5, 0),

  n('l1', 'storm', 'Quick Study', 'Warden experience', 'xp', 0.08, 'pct', 10, 1, null, 1, 0),
  n('l2', 'storm', 'Rift Sense', 'Rift keys arrive faster', 'key', 0.1, 'pct', 10, 1, 'l1', 2, -1),
  n('l3', 'storm', 'Lucky Star', 'Better odds for Epic and above', 'luck', 0.05, 'pct', 10, 2, 'l2', 3, -1),
  n('l4', 'storm', 'Storm Pact', 'Storm creatures deal more', 'storm', 0.2, 'pct', 10, 1, 'l1', 2, 0),
  n('l5', 'storm', 'Kinship', 'Bigger bonus per creature found', 'bond', 0.01, 'pct', 10, 1, 'l1', 2, 1),
  n('l6', 'storm', 'Strange Light', 'Chance of a Gilded creature', 'shiny', 0.005, 'pct', 10, 2, 'l5', 3, 1),
  n('l7', 'storm', 'Long Dawn', 'More Dawn when you rekindle', 'dawn', 0.06, 'pct', 10, 2, 'l4', 3, 0),
  n('l8', 'storm', 'Head Start', 'Start further in after rekindling', 'start', 3, 'flat', 8, 3, 'l7', 4, 0),
  n('l9', 'storm', 'Endless Bond', 'Bonus per creature found, forever', 'bond', 0.004, 'pct', 999, 3, 'l8', 5, 0),
];
export const NODE: Record<string, Node> = Object.fromEntries(TREE.map((x) => [x.id, x]));

// ---------------------------------------------------------------- relics (bought with Dawn, kept forever)
export interface Relic {
  id: string;
  name: string;
  text: string;
  kind: Kind;
  per: number;
  unit: Unit;
  cost: number;
  growth: number;
}
export const RELICS: readonly Relic[] = [
  { id: 'ash', name: 'Phoenix Ash', text: 'Team damage', kind: 'dmg', per: 0.6, unit: 'pct', cost: 1, growth: 1.45 },
  { id: 'husk', name: 'Golden Husk', text: 'Essence from everything', kind: 'essence', per: 0.5, unit: 'pct', cost: 1, growth: 1.45 },
  { id: 'bell', name: 'Cracked Bell', text: 'Counter damage on Perfect', kind: 'counter', per: 0.35, unit: 'pct', cost: 2, growth: 1.5 },
  { id: 'glass', name: "Keeper's Hourglass", text: 'Building output', kind: 'build', per: 0.6, unit: 'pct', cost: 2, growth: 1.5 },
  { id: 'chain', name: 'Unbroken Chain', text: 'Higher combo limit', kind: 'comboCap', per: 5, unit: 'flat', cost: 3, growth: 1.7 },
  { id: 'lantern', name: 'Moth Lantern', text: 'Stronger Surge', kind: 'surgePow', per: 0.4, unit: 'pct', cost: 4, growth: 1.7 },
  { id: 'compass', name: 'Rift Compass', text: 'Rift keys arrive faster', kind: 'key', per: 0.2, unit: 'pct', cost: 3, growth: 1.7 },
  { id: 'journal', name: "Wren's Journal", text: 'Warden experience', kind: 'xp', per: 0.25, unit: 'pct', cost: 2, growth: 1.6 },
];
export const REKINDLE_STAGE = 20;

// ---------------------------------------------------------------- story
export type Who = 'wren' | 'hale' | 'mourne' | 'you';
export interface Line {
  who: Who;
  text: string;
}
export const WHO: Record<Who, string> = { wren: 'Wren', hale: 'Sister Hale', mourne: 'Mourne', you: 'You' };
const l = (who: Who, text: string): Line => ({ who, text });
/** Keys: "r0".."r5" on entering a region, "b0".."b5" after its lord falls, "rk" on the first rekindling. */
export const STORY: Record<string, Line[]> = {
  r0: [l('wren', 'You can hear it, can’t you? That slow beat. The Knell. The world’s heart, and it is failing.'), l('wren', 'Wraiths strike on the beat. So do we. Keep the rhythm and nothing can touch you.')],
  b0: [l('wren', 'The Kilnmother was here before the city burned. She only wanted someone to put the fire out.'), l('you', 'I felt it. When she fell, the Knell got louder.'), l('wren', 'Good. Then it’s working. Go north, to the water.')],
  r1: [l('hale', 'Turn back, Warden. The drowned are quiet at last. You are only waking them.'), l('you', 'Who are you?'), l('hale', 'Someone who learned the same trick as you, and wondered if she should have.')],
  b1: [l('hale', 'You could have finished him. You bound him instead.'), l('you', 'He was holding the temple up. All this time.'), l('hale', '…I did not know that.')],
  r2: [l('wren', 'Slow down in the Rotwood. Things grow back here, but never as what they were.'), l('wren', 'I’m a bit like that myself lately.')],
  b2: [l('you', 'Wren? Wren, the beat is steady. You can rest.'), l('wren', 'It is, isn’t it. Listen to that. You carry it now.'), l('wren', 'Keep my journal. The jokes are at the back.')],
  r3: [l('hale', 'Wren taught me too, you know. A long time ago.'), l('hale', 'Mourne was the best of us. She heard the Knell so clearly she could not sleep. Now she wants it to stop.')],
  b3: [l('mourne', 'You are very loud, little Warden.'), l('you', 'So stop me.'), l('mourne', 'I don’t need to. Everything stops. I am only asking it to be gentle.')],
  r4: [l('hale', 'The Pale Pyre. They burned their own names here so that no one would have to grieve them.'), l('you', 'It didn’t work.'), l('hale', 'No. It never does.')],
  b4: [l('hale', 'I am coming with you to the Hollow. I would like to be wrong about her in person.')],
  r5: [l('mourne', 'Here is where it broke. Put your hand on the ground. Do you feel how tired it is?'), l('you', 'I do. I feel it getting up again every time.')],
  b5: [l('mourne', 'It… still beats. After all that.'), l('you', 'It isn’t healed. It’s held. Come and help hold it.'), l('hale', 'Three Wardens. That is a start.'), l('you', 'Night is falling again out there. Let’s go round once more.')],
  rk: [l('you', 'The fire went out and I lit it again. Everything I knew, I still know.'), l('hale', 'That is all dawn is, Warden. Starting over with better hands.')],
};

// ---------------------------------------------------------------- goals: there is always exactly one next thing to do
interface GoalView {
  best: number;
  build: number[];
  owned: Record<string, { lv: number; star: number }>;
  tree: Record<string, number>;
  relics: Record<string, number>;
  team: string[];
  stats: { perfects: number; pulls: number; kills: number; surges: number; bestCombo: number; rekindles: number };
}
export interface Goal {
  text: string;
  need: number;
  have: (s: GoalView) => number;
  keys: number;
  /** Essence reward, in minutes of current income. */
  mins: number;
  insight: number;
}
const g = (text: string, need: number, have: Goal['have'], keys: number, mins: number, insight = 0): Goal => ({ text, need, have, keys, mins, insight });
const topLv = (s: GoalView): number => Math.max(...Object.values(s.owned).map((o) => o.lv));
const topStar = (s: GoalView): number => Math.max(...Object.values(s.owned).map((o) => o.star));
const sum = (r: Record<string, number>): number => Object.values(r).reduce((a, b) => a + b, 0);
const found = (s: GoalView): number => Object.keys(s.owned).length;

export const GOALS: readonly Goal[] = [
  g('Land 3 Perfect wards', 3, (s) => s.stats.perfects, 0, 1),
  g('Raise a creature to level 5', 5, topLv, 1, 1),
  g('Open your first rift', 1, (s) => s.stats.pulls, 0, 2),
  g('Light the Hearth', 1, (s) => s.build[0], 0, 2),
  g('Reach stage 4', 4, (s) => s.best, 1, 2),
  g('Put 2 creatures on your team', 2, (s) => s.team.length, 0, 2),
  g('Learn a skill', 1, (s) => sum(s.tree), 1, 2),
  g('Unleash a Surge', 1, (s) => s.stats.surges, 1, 3),
  g('Hearth to level 10', 10, (s) => s.build[0], 0, 3),
  g('Reach stage 7', 7, (s) => s.best, 2, 3),
  g('Raise a creature to level 25', 25, topLv, 2, 4, 1),
  g('Build the Moonwell', 1, (s) => s.build[1], 1, 4),
  g('Defeat Old Kilnmother', 11, (s) => s.best, 3, 5, 1),
  g('Reach a 30 combo', 30, (s) => s.stats.bestCombo, 1, 5),
  g('Find 5 different creatures', 5, found, 2, 5),
  g('Put 3 creatures on your team', 3, (s) => s.team.length, 1, 5),
  g('Learn 8 skill ranks', 8, (s) => sum(s.tree), 2, 5),
  g('Build the Spore Garden', 1, (s) => s.build[2], 1, 6),
  g('Reach stage 15', 15, (s) => s.best, 3, 6),
  g('Give a creature its first star', 1, topStar, 2, 6),
  g('Land 150 Perfect wards', 150, (s) => s.stats.perfects, 2, 8, 1),
  g('Moonwell to level 25', 25, (s) => s.build[1], 1, 8),
  g('Reach stage 20', 20, (s) => s.best, 3, 8, 1),
  g('Rekindle the world', 1, (s) => s.stats.rekindles, 5, 5, 2),
  g('Own a relic', 1, (s) => sum(s.relics), 2, 5),
  g('Build the Storm Loom', 1, (s) => s.build[3], 2, 8),
  g('Reach stage 25', 25, (s) => s.best, 3, 10, 1),
  g('Raise a creature to level 75', 75, topLv, 3, 10, 1),
  g('Find 9 different creatures', 9, found, 3, 10),
  g('Learn 30 skill ranks', 30, (s) => sum(s.tree), 3, 12),
  g('Reach stage 31', 31, (s) => s.best, 4, 12, 1),
  g('Build the Ward Forge', 1, (s) => s.build[4], 2, 12),
  g('Own 8 relic levels', 8, (s) => sum(s.relics), 3, 12),
  g('Land 750 Perfect wards', 750, (s) => s.stats.perfects, 4, 15, 2),
  g('Reach stage 41', 41, (s) => s.best, 5, 15, 1),
  g('Rekindle 5 times', 5, (s) => s.stats.rekindles, 5, 15, 2),
];
