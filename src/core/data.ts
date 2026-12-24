/** Everything tunable about the game world. No logic, no DOM. */
import { MORE, MORE_ALT } from './bestiary';

export type Ward = 'ember' | 'tide' | 'bloom' | 'storm';
export type El = Ward | 'hollow';
export const WARDS: readonly Ward[] = ['ember', 'tide', 'bloom', 'storm'];
export const EL_NAME: Record<El, string> = { ember: 'Ember', tide: 'Tide', bloom: 'Bloom', storm: 'Storm', hollow: 'Hollow' };
/** Which element a Wraith of this element always fears. */
export const FEARS: Record<Ward, Ward> = { ember: 'tide', tide: 'storm', storm: 'bloom', bloom: 'ember' };

// ---------------------------------------------------------------- modifiers: one vocabulary for skills, charms, boons, buildings and passives
export type Mod =
  | 'atk' | 'hp' | 'armor' | 'perfect' | 'counter' | 'react' | 'burn' | 'broken' | 'fresh' | 'low' | 'heal' | 'spirit' | 'regen' | 'leech' | 'thorns' | 'boss'
  | 'crack' | 'focus' | 'focusMax' | 'startSpirit' | 'flask' | 'ultimate' | 'survive' | Ward
  | 'essence' | 'timber' | 'stone' | 'build' | 'haste' | 'patrol' | 'xp' | 'key' | 'luck' | 'shiny' | 'trip' | 'bond' | 'builder' | 'worker'
  | 'domino' | 'everburn' | 'echo' | 'aegis' | 'homefire' | 'caravan' | 'stray' | 'quick';
export type Mods = Partial<Record<Mod, number>>;
/** [text, unit]. "#" is replaced by the value. */
export const MOD_TEXT: Record<Mod, [string, 'pct' | 'flat' | 'hour']> = {
  atk: ['# damage', 'pct'], hp: ['# health', 'pct'], armor: ['# less damage taken', 'pct'], perfect: ['# damage on Perfect strikes', 'pct'], counter: ['# counter damage', 'pct'],
  react: ['# reaction power', 'pct'], burn: ['# burn damage', 'pct'], broken: ['# damage to broken foes', 'pct'], fresh: ['# damage to foes at full health', 'pct'], low: ['# damage below half health', 'pct'],
  heal: ['# healing and shields', 'pct'], spirit: ['# spirit gained', 'pct'], regen: ['# health back each round', 'pct'], leech: ['# of damage returned as health', 'pct'], thorns: ['# of damage taken is thrown back', 'pct'], boss: ['# damage to bosses and elites', 'pct'],
  crack: ['# guard removed by weakness hits', 'flat'], focus: ['# focus in the first round', 'flat'], focusMax: ['# maximum focus', 'flat'], startSpirit: ['# spirit at the start of a fight', 'flat'], flask: ['# flask per fight', 'flat'], ultimate: ['# ultimate power', 'pct'], survive: ['# time per fight, a lethal hit leaves 1 health', 'flat'],
  ember: ['# Ember damage', 'pct'], tide: ['# Tide damage', 'pct'], bloom: ['# Bloom damage', 'pct'], storm: ['# Storm damage', 'pct'],
  essence: ['# essence', 'pct'], timber: ['# timber', 'pct'], stone: ['# stone', 'pct'], build: ['# less build cost', 'pct'], haste: ['# less build time', 'pct'], patrol: ['# patrol and storage time', 'hour'], xp: ['# warden experience', 'pct'], key: ['# faster rift keys', 'pct'],
  luck: ['# better rift luck', 'pct'], shiny: ['# Gilded chance', 'pct'], trip: ['# expedition rewards', 'pct'], bond: ['# damage and health per kind found', 'pct'], builder: ['# builder', 'flat'], worker: ['# worker bonus', 'pct'],
  // Keystones change a rule instead of a number.
  domino: ['When a Wraith breaks, every other Wraith loses 1 guard', 'flat'], everburn: ['Burns never go out', 'flat'], echo: ['Every third Perfect strike gives 1 focus', 'flat'], aegis: ['A Perfect block shields your whole team', 'flat'],
  homefire: ['Every creature at work gives your team 2% damage and health', 'flat'], caravan: ['Room for 2 more expeditions', 'flat'], stray: ['Strays show up twice as often and are easier to bind', 'flat'], quick: ['Tricks are ready one round sooner', 'flat'],
};

// ---------------------------------------------------------------- moves
export type Status = 'burn' | 'weak' | 'expose' | 'regen' | 'taunt';
export type Fx = [Status | 'shield' | 'heal' | 'focus' | 'spirit' | 'break' | 'leech' | 'cleanse' | 'detonate' | 'strip' | 'stagger' | 'again' | 'flow', number];
export type Aim = 'foe' | 'foes' | 'self' | 'ally' | 'team';
export interface Move {
  name: string;
  cost: number;
  /** Damage per hit, as a multiple of attack. */
  pow: number;
  hits: number;
  aim: Aim;
  fx: Fx[];
}
const m = (name: string, cost: number, pow: number, aim: Aim, fx: Fx[] = [], hits = 1): Move => ({ name, cost, pow, aim, fx, hits });

// ---------------------------------------------------------------- creatures
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export const RARITIES: readonly Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
export const RARITY: Record<Rarity, { name: string; odds: number; stat: number; color: string }> = {
  common: { name: 'Common', odds: 0.76, stat: 1, color: '#a9b4b8' },
  rare: { name: 'Rare', odds: 0.192, stat: 1.12, color: '#4fb3ff' },
  epic: { name: 'Epic', odds: 0.042, stat: 1.27, color: '#c98bff' },
  legendary: { name: 'Legendary', odds: 0.0055, stat: 1.45, color: '#ffb43d' },
  mythic: { name: 'Mythic', odds: 0.0005, stat: 1.7, color: '#ff5f8a' },
};
export const PITY = 80;
export const SHINY_ODDS = 0.008;

export type Role = 'Striker' | 'Guardian' | 'Caster' | 'Mender';
export const ROLE: Record<Role, { hp: number; atk: number; note: string }> = {
  Striker: { hp: 0.88, atk: 1.18, note: 'High damage, fragile' },
  Guardian: { hp: 1.4, atk: 0.82, note: 'Protects the team' },
  Caster: { hp: 0.92, atk: 1.08, note: 'Hits many, sets up reactions' },
  Mender: { hp: 1.08, atk: 0.86, note: 'Heals and shields' },
};
/** How a wild one of this kind behaves. */
export type Habit = 'striker' | 'brute' | 'swarm' | 'hexer' | 'healer' | 'warder' | 'burner';
/** What each role builds up, and what it spends that on. */
export const FLOW_MAX = 3;
export const FLOW: Record<Role, { name: string; k: number; text: string }> = {
  Striker: { name: 'Edge', k: 0.5, text: 'Light moves build Edge. Heavy moves and ultimates spend it for 50% more damage each.' },
  Guardian: { name: 'Grit', k: 0.5, text: 'Every blow aimed at it builds Grit. Its next attack spends it for 50% more damage each.' },
  Caster: { name: 'Charge', k: 0.4, text: 'Every reaction of your team builds Charge. Heavy moves and ultimates spend it for 40% more damage each.' },
  Mender: { name: 'Grace', k: 0.3, text: 'Light moves build Grace. Healing and shields spend it to be 30% stronger each.' },
};
export interface Species {
  id: string;
  name: string;
  el: El;
  rarity: Rarity;
  role: Role;
  habit: Habit;
  /** Passive: always on for itself, or for the whole team when aura is true. */
  passive: { name: string; mods: Mods; aura: boolean };
  /** Light, heavy (or support), ultimate, trick. */
  moves: [Move, Move, Move, Move];
  lore: string;
}
const s = (id: string, name: string, el: El, rarity: Rarity, role: Role, habit: Habit, pn: string, mods: Mods, aura: boolean, moves: [Move, Move, Move, Move], lore: string): Species =>
  ({ id, name, el, rarity, role, habit, passive: { name: pn, mods, aura }, moves, lore });

export const SPECIES: readonly Species[] = [
  s('ashling', 'Ashling', 'ember', 'common', 'Striker', 'striker', 'Stubborn Coal', { low: 0.35 }, false, [m('Cinder Nip', 1, 1, 'foe'), m('Flare Up', 2, 1.75, 'foe', [['burn', 2]]), m('Bonfire', 0, 1.6, 'foes', [['burn', 3]]), m('Stoke', 1, 0.8, 'foe', [['detonate', 2]])], 'A coal that refused to go out.'),
  s('drippet', 'Drippet', 'tide', 'common', 'Mender', 'healer', 'First Drop', { regen: 0.03 }, true, [m('Splash', 1, 0.95, 'foe'), m('Dew Veil', 2, 0, 'team', [['shield', 0.22]]), m('First Sea', 0, 0, 'team', [['heal', 0.35], ['cleanse', 1], ['regen', 2]]), m('Puddle', 1, 0.5, 'foes', [['cleanse', 1]])], 'Carries one drop of the first sea.'),
  s('sporeling', 'Sporeling', 'bloom', 'common', 'Mender', 'hexer', 'Soft Landing', { heal: 0.2 }, false, [m('Spore Puff', 1, 0.95, 'foe'), m('Mending Cap', 2, 0, 'ally', [['heal', 0.4], ['cleanse', 1]]), m('Spore Cloud', 0, 1.1, 'foes', [['weak', 2]]), m('Sleepy Dust', 1, 0, 'foe', [['stagger', 1]])], 'Grows wherever something has ended.'),
  s('zephyrkin', 'Zephyrkin', 'storm', 'common', 'Striker', 'swarm', 'Early Bird', { fresh: 0.35 }, false, [m('Peck', 1, 0.52, 'foe', [], 2), m('Gust Dive', 2, 0.66, 'foe', [], 3), m('Squall', 0, 0.85, 'foes', [], 2), m('Feather Flick', 1, 0.28, 'foe', [['break', 1]], 3)], 'Mostly weather. Partly opinion.'),
  s('kilnback', 'Kilnback', 'ember', 'rare', 'Guardian', 'brute', 'Baked Shell', { armor: 0.15 }, false, [m('Headbutt', 1, 1.05, 'foe'), m('Kiln Wall', 2, 0, 'self', [['shield', 0.4], ['taunt', 1]]), m('Eruption', 0, 1.8, 'foes', [['break', 1]]), m('Shell Crack', 1, 0.8, 'foe', [['strip', 2], ['break', 1]])], 'Bakes its own armour every winter.'),
  s('mournmaw', 'Mournmaw', 'tide', 'rare', 'Striker', 'striker', 'Patient Lantern', { counter: 0.6 }, false, [m('Bite', 1, 1.05, 'foe'), m('Lure', 2, 1.5, 'foe', [['expose', 2]]), m('Swallow Light', 0, 3.4, 'foe', [['leech', 0.4]]), m('Hold Breath', 0, 0, 'self', [['flow', 3], ['shield', 0.2]])], 'Its lantern shows you what you miss.'),
  s('thornhide', 'Thornhide', 'bloom', 'rare', 'Guardian', 'warder', 'Old Thorns', { thorns: 0.35 }, false, [m('Shove', 1, 1, 'foe'), m('Bramble Stand', 2, 0, 'self', [['shield', 0.3], ['taunt', 1], ['regen', 2]]), m('Overgrowth', 0, 1.3, 'foes', [['weak', 1]]), m('Entangle', 1, 0.5, 'foe', [['stagger', 1]])], 'Gentle, if you stay behind it.'),
  s('galewisp', 'Galewisp', 'storm', 'rare', 'Mender', 'swarm', 'Tailwind', { spirit: 0.3 }, true, [m('Nick', 1, 1, 'foe'), m('Slipstream', 2, 0, 'team', [['spirit', 25]]), m('Updraft', 0, 1.1, 'foes', [['focus', 2]]), m('Second Wind', 1, 0, 'ally', [['again', 1]])], 'A kite whose owner never came back.'),
  s('cindreaver', 'Cindreaver', 'ember', 'epic', 'Striker', 'swarm', 'One Grudge', { perfect: 0.25 }, false, [m('Twin Cut', 1, 0.55, 'foe', [], 2), m('Ember Waltz', 2, 0.68, 'foe', [['burn', 1]], 3), m('Grudge', 0, 1.25, 'foe', [], 3), m('Settle the Score', 1, 0.9, 'foe', [['detonate', 2]])], 'Two blades, one grudge.'),
  s('brinewraith', 'Brinewraith', 'tide', 'epic', 'Caster', 'hexer', 'Undertow', { leech: 0.12 }, false, [m('Cold Hand', 1, 1, 'foe', [['weak', 1]]), m('Undertow', 2, 1.05, 'foes'), m('Owed to the Sea', 0, 1.7, 'foes', [['leech', 0.3]]), m('Rip Current', 1, 0.45, 'foes', [['strip', 1]])], 'The tide keeps what it is owed.'),
  s('mossgrave', 'Mossgrave', 'bloom', 'epic', 'Guardian', 'brute', 'Still Standing', { survive: 1 }, false, [m('Slab', 1, 1.05, 'foe'), m('Gravestone', 2, 0, 'self', [['shield', 0.45], ['taunt', 2]]), m('Wake the Buried', 0, 1.5, 'foes', [['heal', 0.25]]), m('Epitaph', 1, 0.8, 'foe', [['expose', 2]])], 'A headstone that got up to look for its name.'),
  s('volthorn', 'Volthorn', 'storm', 'epic', 'Caster', 'brute', 'Counting Thunder', { crack: 1 }, false, [m('Horn Spark', 1, 1.05, 'foe'), m('Thunder Count', 2, 1.45, 'foe', [['break', 2]]), m('Strike Twice', 0, 0.95, 'foes', [['break', 1]], 2), m('Static Field', 1, 0.4, 'foes', [['break', 1]])], 'Counts thunder in its shell.'),
  s('pyrelich', 'Pyrelich', 'ember', 'legendary', 'Caster', 'burner', 'Last Priest', { burn: 0.5 }, true, [m('Candle', 1, 1, 'foe', [['burn', 1]]), m('Last Rites', 2, 1.05, 'foes', [['burn', 2]]), m('Burned City', 0, 2.1, 'foes', [['burn', 3], ['expose', 1]]), m('Ashes to Ashes', 1, 0.4, 'foes', [['detonate', 2]])], 'Last priest of a burned city.'),
  s('sunkenlord', 'Sunkenlord', 'tide', 'legendary', 'Guardian', 'warder', 'Temple Weight', { armor: 0.07 }, true, [m('Trident', 1, 1.1, 'foe'), m('Temple Shell', 2, 0, 'team', [['shield', 0.24]]), m('Drowned Choir', 0, 1.6, 'foes', [['weak', 2], ['break', 1]]), m('Anchor', 1, 0.7, 'foe', [['stagger', 1]])], 'Wears the temple that drowned it.'),
  s('rotwarden', 'Rotwarden', 'bloom', 'legendary', 'Mender', 'healer', 'Deep Roots', { heal: 0.3 }, true, [m('Antler', 1, 1.05, 'foe'), m('Green Mercy', 2, 0, 'team', [['heal', 0.2], ['regen', 2]]), m('Leave to Die', 0, 2, 'foes', [['heal', 0.3]]), m('Fallow', 1, 0, 'team', [['cleanse', 1], ['regen', 2], ['spirit', 12]])], 'Forests ask its permission to die.'),
  s('tempestrix', 'Tempestrix', 'storm', 'legendary', 'Striker', 'swarm', 'Eye of the Storm', { react: 0.4 }, true, [m('Talon', 1, 0.58, 'foe', [], 2), m('Stoop', 2, 1.9, 'foe', [['expose', 2]]), m('Sky Falls', 0, 0.8, 'foes', [], 3), m('Eye Contact', 1, 0.8, 'foe', [['strip', 2], ['break', 1]])], 'Where it lands, the sky is over.'),
  s('voidmoth', 'Voidmoth', 'hollow', 'mythic', 'Striker', 'hexer', 'Drawn to Ends', { broken: 0.35 }, true, [m('Wing Dust', 1, 1.1, 'foe'), m('Drawn Light', 2, 2, 'foe', [['expose', 1]]), m('Last Lamp', 0, 1.6, 'foe', [], 3), m('Eclipse', 1, 1, 'foe', [['strip', 2], ['expose', 1]])], 'Drawn to the light at the end of things.'),
  s('knellkeeper', 'Knellkeeper', 'hollow', 'mythic', 'Mender', 'warder', 'Heartbeat', { startSpirit: 40 }, true, [m('Toll', 1, 1.1, 'foe'), m('Second Breath', 2, 0, 'team', [['heal', 0.18], ['focus', 1]]), m('The Knell', 0, 2, 'foes', [['focus', 2], ['break', 2]]), m('Encore', 1, 0, 'ally', [['again', 1]])], 'It rings, and the world remembers to breathe.'),
  ...MORE,
];
/**
 * Small corrections to health and attack, so that a creature is worth what its rarity says and not more because of its moves.
 * Measured: thousands of simulated fights with random teams, then a regression on who was in them (docs/RESEARCH.md).
 */
export const TUNE: Record<string, number> = {
  acorling: 1.09, ashling: 1.15, aurorix: 0.89, brazehorn: 1.12, briarlynx: 1.06, brinewraith: 1.03, cindertail: 0.84, cindreaver: 0.93, dawncoil: 0.95, drippet: 1.17,
  fathom: 0.84, firstseed: 1.22, fleecloud: 0.9, flueling: 1.15, forgehog: 1.17, galehound: 0.91, galewisp: 1.25, glassmanta: 1.08, hivebear: 1.08, jitterbug: 0.89,
  kelpony: 1.25, kilnback: 1.04, maskerade: 0.85, mossgrave: 0.94, mournmaw: 1.11, nevercat: 0.74, nimbaleen: 1.12, orchantis: 1.11, otterby: 1.09, puffmane: 1.16,
  pyrelich: 0.97, rimehare: 0.9, rotwarden: 1.18, scaldrake: 1.07, selkira: 1.18, spirewalker: 0.92, sporeling: 1.25, squibble: 0.79, strawking: 0.9, sunkenlord: 0.75,
  tempestrix: 0.76, toastoad: 1.06, turnipup: 0.83, umbrat: 1.11, vaneling: 0.86, voidmoth: 0.74, volthorn: 0.73, waxwane: 1.25, willowmother: 1.25, wreckback: 0.79,
  zephyrkin: 0.89,
};
/** Someone who can be met but never owned, so not in the collection. */
export const ECHO_SP: Species = s('wrenecho', 'Wren', 'storm', 'mythic', 'Caster', 'striker', 'Old Habits', {}, false, [m('Tap', 1, 1, 'foe'), m('Lesson', 2, 1.8, 'foe'), m('Lecture', 0, 3, 'foes'), m('Joke', 1, 0.5, 'foe')], 'Still early for dinner.');
export const SP: Record<string, Species> = Object.fromEntries([...SPECIES, ECHO_SP].map((x) => [x.id, x]));
/** A second move for every slot, learned at the levels in LEARN. The player picks one of the two. */
export const LEARN = [10, 20, 50, 30] as const;
export const ALT: Record<string, [Move, Move, Move, Move]> = {
  ashling: [m('Hot Breath', 1, 0.8, 'foe', [['burn', 1]]), m('Coal Rush', 2, 0.95, 'foe', [], 2), m('Last Spark', 0, 3.5, 'foe'), m('Smoulder', 1, 0.4, 'foes', [['burn', 2]])],
  drippet: [m('Cold Drop', 1, 0.8, 'foe', [['weak', 1]]), m('Long Rain', 2, 0, 'team', [['heal', 0.12], ['regen', 3]]), m('High Water', 0, 1.4, 'foes', [['weak', 1], ['heal', 0.15]]), m('Ripple', 1, 0, 'ally', [['shield', 0.35]])],
  sporeling: [m('Itch', 1, 0.8, 'foe', [['expose', 1]]), m('Rot Ring', 2, 0.95, 'foes', [['weak', 1]]), m('Great Bloom', 0, 0, 'team', [['heal', 0.4], ['regen', 3]]), m('Compost', 1, 0.8, 'foe', [['leech', 0.15]])],
  zephyrkin: [m('Swoop', 1, 1.02, 'foe'), m('Tailspin', 2, 0.95, 'foes'), m('Hundred Feathers', 0, 0.6, 'foe', [], 6), m('Thermals', 1, 0, 'self', [['flow', 2], ['focus', 1]])],
  kilnback: [m('Soot Kick', 1, 0.85, 'foe', [['burn', 1]]), m('Kiln Slam', 2, 1.85, 'foe', [['break', 1]]), m('Open the Kiln', 0, 0, 'team', [['shield', 0.4]]), m('Bank the Fire', 1, 0, 'self', [['shield', 0.18], ['flow', 2]])],
  mournmaw: [m('Snap', 1, 0.53, 'foe', [], 2), m('Deep Drag', 2, 1.7, 'foe', [['strip', 1]]), m('Whole Dark', 0, 1.5, 'foes', [['expose', 2]]), m('Blood in the Water', 1, 0.8, 'foe', [['leech', 0.2]])],
  thornhide: [m('Bristle', 1, 0.75, 'foe', [['break', 1]]), m('Thicket Charge', 2, 1.8, 'foe', [['weak', 1]]), m('Old Forest', 0, 0, 'team', [['shield', 0.3], ['regen', 3]]), m('Root Wall', 1, 0, 'team', [['shield', 0.12]])],
  galewisp: [m('Whip Tail', 1, 0.52, 'foe', [], 2), m('Cross Wind', 2, 1, 'foes'), m('Let Go', 0, 0, 'team', [['heal', 0.25], ['spirit', 40]]), m('Untie', 1, 0.6, 'foe', [['strip', 2], ['expose', 1]])],
  cindreaver: [m('Lunge', 1, 1.08, 'foe'), m('Cinder Wheel', 2, 1, 'foes', [['burn', 1]]), m('Everyone at Once', 0, 0.9, 'foes', [], 2), m('Feint', 0, 0, 'self', [['flow', 2]])],
  brinewraith: [m('Salt', 1, 0.8, 'foe', [['expose', 1]]), m('Black Wave', 2, 1.7, 'foe', [['weak', 2]]), m('Nobody Swims Here', 0, 1.3, 'foes', [['strip', 2], ['break', 1]]), m('Cold Grip', 1, 0.4, 'foe', [['stagger', 1]])],
  mossgrave: [m('Grave Dirt', 1, 0.85, 'foe', [['weak', 1]]), m('Falling Stone', 2, 1.9, 'foe', [['break', 1]]), m('Long Sleep', 0, 1.2, 'foes', [['stagger', 1]]), m('Moss Over', 1, 0, 'self', [['shield', 0.2], ['regen', 3]])],
  volthorn: [m('Static', 1, 0.53, 'foe', [], 2), m('Chain', 2, 1.05, 'foes'), m('The Last Count', 0, 3.2, 'foe', [['break', 3]]), m('Short Circuit', 1, 0.7, 'foe', [['strip', 2]])],
  pyrelich: [m('Smoke', 1, 0.85, 'foe', [['weak', 1]]), m('Pyre', 2, 1.7, 'foe', [['burn', 3]]), m('Final Sermon', 0, 3, 'foe', [['detonate', 3]]), m('Absolution', 1, 0, 'team', [['cleanse', 1], ['shield', 0.1]])],
  sunkenlord: [m('Barnacle Fist', 1, 0.8, 'foe', [['break', 1]]), m('Flood Gate', 2, 1, 'foes', [['weak', 1]]), m('Raise the Temple', 0, 0, 'team', [['shield', 0.4], ['cleanse', 1]]), m('Low Tide', 1, 0.4, 'foes', [['strip', 1]])],
  rotwarden: [m('Thorn Crown', 1, 0.85, 'foe', [['expose', 1]]), m('Cull', 2, 1.75, 'foe', [['leech', 0.15]]), m('Spring', 0, 0, 'team', [['heal', 0.5], ['regen', 3]]), m('Hush', 1, 0, 'foe', [['stagger', 1], ['weak', 1]])],
  tempestrix: [m('Downdraft', 1, 0.8, 'foe', [['break', 1]]), m('Wingbeat', 2, 0.55, 'foes', [], 2), m('Eye Opens', 0, 3.5, 'foe', [['expose', 2]]), m('Slip the Wind', 0, 0, 'self', [['flow', 2], ['shield', 0.1]])],
  voidmoth: [m('Moth Kiss', 1, 0.95, 'foe', [['leech', 0.05]]), m('Dust Storm', 2, 1.1, 'foes'), m('Lights Out', 0, 1.8, 'foes', [['strip', 2]]), m('Flutter', 0, 0, 'self', [['flow', 3]])],
  knellkeeper: [m('Small Bell', 1, 0.57, 'foe', [], 2), m('Bronze Voice', 2, 1.05, 'foes', [['weak', 1]]), m('Every Heart', 0, 0, 'team', [['heal', 0.35], ['spirit', 50]]), m('Hold the Note', 1, 0, 'foe', [['stagger', 1]])],
  ...MORE_ALT,
};
/** At its first evolution a creature takes one of two paths. The second evolution doubles it. */
export interface Path { name: string; text: string; mods: Mods }
export const PATHS: Record<Role, [Path, Path]> = {
  Striker: [{ name: 'Duelist', text: 'Lives for the clean hit.', mods: { perfect: 0.15 } }, { name: 'Reaver', text: 'Takes back what it loses.', mods: { leech: 0.05, hp: 0.08 } }],
  Guardian: [{ name: 'Bulwark', text: 'Nothing gets past.', mods: { armor: 0.07, heal: 0.15 } }, { name: 'Avenger', text: 'Every blow is answered.', mods: { counter: 0.3, atk: 0.08 } }],
  Caster: [{ name: 'Kindler', text: 'Everything reacts to it.', mods: { react: 0.2, burn: 0.2 } }, { name: 'Breaker', text: 'Finds the crack and leans on it.', mods: { broken: 0.2, boss: 0.06 } }],
  Mender: [{ name: 'Keeper', text: 'Nobody falls today.', mods: { heal: 0.18, regen: 0.01 } }, { name: 'Chorister', text: 'Sings the others to their feet.', mods: { spirit: 0.18, atk: 0.1 } }],
};
// ---------------------------------------------------------------- strays: Wraiths that still have their colour
/** Points needed over three rings: a Perfect gives 2, a Good gives 1. */
export const BIND_NEED: Record<Rarity, number> = { common: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 };
export const STRAY_WEIGHT: Record<Rarity, number> = { common: 10, rare: 5, epic: 1.5, legendary: 0.12, mythic: 0.01 };
/** Wins between two sightings, and how many strays can wait at once. */
export const STRAY_EVERY = 11, STRAY_MAX = 3;
/** Levels at which a creature changes shape. */
export const EVOLVE = [15, 40] as const;
export const EVOLVE_MULT = 1.2;
export const ULTIMATE_LEVEL = 5;
export const MAX_LEVEL = 100;
/** Copies needed to go from star n to n+1. */
export const STAR_COST = [1, 2, 4, 7, 12, 20] as const;
export const STAR_BONUS = 0.12;

// ---------------------------------------------------------------- reactions: a hit on a mark of another element
export type Reaction = 'steam' | 'wildfire' | 'blast' | 'renewal' | 'conduct' | 'quicken' | 'collapse';
export const REACTION: Record<Reaction, { name: string; pair: [El, El]; text: string; color: string }> = {
  steam: { name: 'Steam', pair: ['ember', 'tide'], text: '+50% damage and the foe is weakened', color: '#ffd9c2' },
  wildfire: { name: 'Wildfire', pair: ['ember', 'bloom'], text: 'Burns every foe', color: '#ffb13d' },
  blast: { name: 'Blast', pair: ['ember', 'storm'], text: '+100% damage', color: '#ffe14f' },
  renewal: { name: 'Renewal', pair: ['tide', 'bloom'], text: 'Heals your whole team', color: '#9ff0b0' },
  conduct: { name: 'Conduct', pair: ['tide', 'storm'], text: 'Shocks every foe and cracks their guard', color: '#9fe4ff' },
  quicken: { name: 'Quicken', pair: ['bloom', 'storm'], text: 'Gives back 1 focus', color: '#e2f58a' },
  collapse: { name: 'Collapse', pair: ['hollow', 'hollow'], text: '+80% damage and the foe is exposed', color: '#ff9fd0' },
};
export function reactionOf(mark: Ward | null, el: El): Reaction | null {
  if (!mark || mark === el) return null;
  if (el === 'hollow') return 'collapse';
  return (Object.keys(REACTION) as Reaction[]).find((k) => REACTION[k].pair.includes(mark) && REACTION[k].pair.includes(el)) ?? null;
}

// ---------------------------------------------------------------- Wraith traits: each one asks for a different answer
export type Trait = 'plated' | 'nimble' | 'volatile' | 'spiked' | 'veiled' | 'vengeful' | 'leader';
export const TRAIT: Record<Trait, { name: string; icon: string; text: string; color: string }> = {
  plated: { name: 'Plated', icon: 'shield', text: 'Light moves do a third. Hit it hard.', color: '#c3cbe0' },
  nimble: { name: 'Nimble', icon: 'wind', text: 'Heavy moves do a third. Use light ones.', color: '#a9f0d8' },
  volatile: { name: 'Volatile', icon: 'bomb', text: 'Blows up the other Wraiths when it falls.', color: '#ffb05c' },
  spiked: { name: 'Spiked', icon: 'triangle-alert', text: 'Hurts whoever hits it, unless a strike is Perfect.', color: '#ff9d95' },
  veiled: { name: 'Veiled', icon: 'eye-off', text: 'Takes a third until a reaction tears its veil.', color: '#d3a8ff' },
  vengeful: { name: 'Vengeful', icon: 'angry', text: 'Hits 60% harder for every Wraith that falls.', color: '#ff7b72' },
  leader: { name: 'Leader', icon: 'crown', text: 'The others hit 50% harder while it stands.', color: '#ffd86b' },
};
/** Traits join the pool one region at a time. */
export const TRAITS: readonly Trait[][] = [['plated', 'volatile', 'nimble'], ['spiked'], ['veiled'], ['vengeful'], ['leader'], []];

// ---------------------------------------------------------------- Wraith intents
export type Intent = 'hit' | 'heavy' | 'sweep' | 'flurry' | 'charge' | 'nova' | 'mend' | 'wall' | 'hex' | 'scorch' | 'summon';
export const INTENT: Record<Intent, { name: string; pow: number; hits: number; all: boolean; text: string }> = {
  hit: { name: 'Attack', pow: 1, hits: 1, all: false, text: 'Attacks one creature' },
  heavy: { name: 'Heavy blow', pow: 1.75, hits: 1, all: false, text: 'A hard blow to one creature' },
  sweep: { name: 'Sweep', pow: 0.7, hits: 1, all: true, text: 'Hits your whole team' },
  flurry: { name: 'Flurry', pow: 0.45, hits: 3, all: false, text: 'Three quick hits' },
  charge: { name: 'Gathering power', pow: 0, hits: 0, all: false, text: 'Break its guard to stop the Nova!' },
  nova: { name: 'Nova', pow: 1.7, hits: 1, all: true, text: 'A huge blast to your whole team' },
  mend: { name: 'Mend', pow: 0, hits: 0, all: false, text: 'Heals the most wounded Wraith' },
  wall: { name: 'Wall', pow: 0, hits: 0, all: true, text: 'Shields every Wraith' },
  hex: { name: 'Hex', pow: 0.6, hits: 1, all: false, text: 'Attacks and weakens' },
  scorch: { name: 'Scorch', pow: 0.6, hits: 1, all: false, text: 'Attacks and burns' },
  summon: { name: 'Call', pow: 0, hits: 0, all: false, text: 'Calls another Wraith' },
};
export const HABIT: Record<Habit, Intent[]> = {
  striker: ['hit', 'hit', 'heavy'],
  brute: ['hit', 'charge', 'nova'],
  swarm: ['flurry', 'hit'],
  hexer: ['hex', 'hit', 'sweep'],
  healer: ['hit', 'mend'],
  warder: ['wall', 'heavy'],
  burner: ['scorch', 'sweep'],
};

// ---------------------------------------------------------------- the road
export interface Region {
  id: string;
  name: string;
  pool: string[];
  boss: { species: string; name: string; pattern: Intent[]; trick: 'rage' | 'shift' | 'feint' | 'none'; calls: string; tip: string; traits: [Trait, Trait] };
}
export const PER_REGION = 10;
export const REGIONS: readonly Region[] = [
  { id: 'cinder', name: 'The Cinderwaste', pool: ['ashling', 'drippet', 'sporeling', 'wickmouse', 'acorling', 'jitterbug', 'toastoad', 'flueling', 'forgehog', 'kilnback'], boss: { species: 'kilnback', name: 'Old Kilnmother', pattern: ['scorch', 'charge', 'nova', 'summon'], trick: 'none', calls: 'ashling', tip: 'When she gathers power, break her guard before the Nova.', traits: ['plated', 'spiked'] } },
  { id: 'reach', name: 'The Drowned Reach', pool: ['drippet', 'otterby', 'acorling', 'squibble', 'zephyrkin', 'buoyling', 'mournmaw', 'stillheron', 'wreckback', 'brinewraith'], boss: { species: 'sunkenlord', name: 'The Sunken King', pattern: ['sweep', 'heavy', 'wall', 'flurry'], trick: 'shift', calls: 'drippet', tip: 'His weakness changes every round. Look before you spend focus.', traits: ['veiled', 'nimble'] } },
  { id: 'rot', name: 'The Rotwood', pool: ['sporeling', 'ashling', 'bumbleaf', 'stillheron', 'turnipup', 'forgehog', 'thornhide', 'fleecloud', 'waxwane', 'briarlynx', 'puffmane', 'hivebear', 'willowmother', 'mossgrave'], boss: { species: 'rotwarden', name: 'Antlered Quiet', pattern: ['hex', 'summon', 'sweep', 'mend', 'heavy'], trick: 'none', calls: 'sporeling', tip: 'It heals. Broken Wraiths cannot heal.', traits: ['spiked', 'veiled'] } },
  { id: 'span', name: 'The Howling Span', pool: ['zephyrkin', 'drippet', 'fleecloud', 'puffmane', 'vaneling', 'glassmanta', 'galewisp', 'scaldrake', 'galehound', 'umbrat', 'coilback', 'nimbaleen', 'cragbolt', 'volthorn'], boss: { species: 'tempestrix', name: 'Mother of Gales', pattern: ['flurry', 'heavy', 'flurry', 'charge', 'nova'], trick: 'feint', calls: 'zephyrkin', tip: 'Her rings lie. The sign above her head never does.', traits: ['nimble', 'spiked'] } },
  { id: 'pyre', name: 'The Pale Pyre', pool: ['kilnback', 'mossgrave', 'cindertail', 'rimehare', 'cindreaver', 'orchantis', 'scaldrake', 'brazehorn', 'pyrelich'], boss: { species: 'pyrelich', name: 'The Ash Bishop', pattern: ['scorch', 'sweep', 'hex', 'charge', 'nova'], trick: 'rage', calls: 'cindreaver', tip: 'He grows stronger every round. Do not let it drag on.', traits: ['plated', 'nimble'] } },
  { id: 'hollow', name: 'The Hollow', pool: ['brinewraith', 'cindreaver', 'volthorn', 'thornhide', 'kelpony', 'glassmanta', 'maskerade', 'nevercat', 'voidmoth'], boss: { species: 'voidmoth', name: 'Mourne, the Hollowed', pattern: ['flurry', 'hex', 'sweep', 'summon', 'charge', 'nova'], trick: 'feint', calls: 'brinewraith', tip: 'She uses every element and every trick you have seen.', traits: ['veiled', 'plated'] } },
];
export type Boss = Region['boss'];
/** The second night. These are the oldest ones: nobody heard them until the Knell beat again. */
export const NIGHT2: readonly Boss[] = [
  { species: 'cindreaver', name: 'The Duellist', pattern: ['heavy', 'flurry', 'heavy', 'charge', 'nova'], trick: 'feint', calls: 'kilnback', tip: 'Feints before every real blow. Trust the sign above the head, not the ring.', traits: ['nimble', 'vengeful'] },
  { species: 'mournmaw', name: 'The Drowned Choir', pattern: ['summon', 'sweep', 'mend', 'sweep', 'charge', 'nova'], trick: 'none', calls: 'brinewraith', tip: 'It calls singers and heals them. Break it before the Nova, and hit them all at once.', traits: ['leader', 'veiled'] },
  { species: 'thornhide', name: 'Grandmother Bramble', pattern: ['wall', 'heavy', 'hex', 'wall', 'sweep'], trick: 'none', calls: 'sporeling', tip: 'Her thorns hurt you unless a strike is Perfect. Burns do not mind thorns.', traits: ['spiked', 'plated'] },
  { species: 'volthorn', name: 'The Unsent Thunder', pattern: ['charge', 'nova', 'flurry', 'charge', 'nova'], trick: 'rage', calls: 'galewisp', tip: 'It gathers power every other round and grows angrier. Save focus to break its guard.', traits: ['plated', 'nimble'] },
  { species: 'brinewraith', name: 'The Ferryman', pattern: ['hex', 'scorch', 'heavy', 'summon', 'sweep'], trick: 'shift', calls: 'mournmaw', tip: 'His weakness changes every round, and he weakens and burns. Bring someone who cleanses.', traits: ['veiled', 'spiked'] },
  { species: 'knellkeeper', name: 'The First Bell', pattern: ['sweep', 'wall', 'flurry', 'summon', 'charge', 'nova'], trick: 'shift', calls: 'voidmoth', tip: 'It rings in every element. Watch what it fears, every single round.', traits: ['plated', 'veiled'] },
];
/** Behind the torn page. */
export const ECHO: Boss = { species: 'wrenecho', name: 'Wren', pattern: ['flurry', 'heavy', 'sweep', 'flurry', 'charge', 'nova'], trick: 'feint', calls: 'ashling', tip: 'Everything you know, you know from here.', traits: ['nimble', 'veiled'] };
export const bossOf = (stage: number): Boss => (nightOf(stage) % 2 ? NIGHT2 : REGIONS.map((x) => x.boss))[regionOf(stage)];
export const regionOf = (stage: number): number => Math.floor((stage - 1) / PER_REGION) % REGIONS.length;
export const nightOf = (stage: number): number => Math.floor((stage - 1) / (PER_REGION * REGIONS.length));
export const stepOf = (stage: number): number => ((stage - 1) % PER_REGION) + 1;
export type StageKind = 'fight' | 'elite' | 'boss';
export const kindOf = (stage: number): StageKind => (stepOf(stage) === 10 ? 'boss' : stepOf(stage) === 5 || stepOf(stage) === 8 ? 'elite' : 'fight');

// ---------------------------------------------------------------- sanctuary
export type BuildId = 'hearth' | 'well' | 'grove' | 'quarry' | 'store' | 'garden' | 'yard' | 'forge' | 'library' | 'loom' | 'tower' | 'sEmber' | 'sTide' | 'sBloom' | 'sStorm';
export interface Building {
  id: BuildId;
  name: string;
  text: string;
  /** Hearth level needed for the 1st, 2nd and 3rd copy. */
  at: number[];
  timber: number;
  stone: number;
  secs: number;
  /** Effect per level on you and your team. */
  mods: Mods;
  /** Produces this per minute per level. */
  makes: 'essence' | 'timber' | 'stone' | null;
  rate: number;
  /** Bonus (or penalty) for each neighbour of that kind. */
  near: Partial<Record<BuildId, number>>;
  /** Element that works best here, or null when nobody can work here. */
  worker: Ward | null;
}
const b = (id: BuildId, name: string, text: string, at: number[], timber: number, stone: number, secs: number, x: Partial<Building> = {}): Building =>
  ({ id, name, text, at, timber, stone, secs, mods: {}, makes: null, rate: 0, near: {}, worker: null, ...x });
export const BUILDINGS: readonly Building[] = [
  b('hearth', 'Hearth', 'The heart of the sanctuary. Raises the level limit of everything else.', [1], 70, 50, 100),
  b('well', 'Moonwell', 'Draws essence up from below.', [1, 3, 6], 20, 10, 5, { makes: 'essence', rate: 2.5, near: { garden: 0.15, sTide: 0.2, loom: 0.15 }, worker: 'tide' }),
  b('grove', 'Timber Grove', 'Grows back overnight.', [1, 2, 5], 15, 15, 5, { makes: 'timber', rate: 2, near: { well: 0.2, sBloom: 0.2, garden: 0.1 }, worker: 'bloom' }),
  b('quarry', 'Quarry', 'Loud, dusty and very useful.', [1, 2, 5], 25, 5, 5, { makes: 'stone', rate: 1.6, near: { forge: 0.2, sStorm: 0.2 }, worker: 'storm' }),
  b('store', 'Storehouse', 'Holds more timber and stone.', [2, 4], 50, 30, 15, { near: { grove: 0.15, quarry: 0.15 } }),
  b('garden', 'Herb Garden', 'Fills your flasks and toughens your team.', [1], 35, 15, 10, { mods: { hp: 0.05 }, near: { well: 0.2, sBloom: 0.2, quarry: -0.2 }, worker: 'bloom' }),
  b('yard', 'Proving Yard', 'Creatures spar here at dawn.', [2, 6], 50, 50, 20, { mods: { atk: 0.05 }, near: { forge: 0.2, sEmber: 0.2, hearth: 0.1 }, worker: 'ember' }),
  b('forge', 'Ward Forge', 'Improves charms and sharpens your counters.', [3], 80, 120, 40, { mods: { counter: 0.08 }, near: { quarry: 0.2, sEmber: 0.2 }, worker: 'ember' }),
  b('library', 'Echo Library', 'Each level teaches you 1 insight.', [3], 120, 80, 40, { mods: { xp: 0.06 }, near: { loom: 0.2, hearth: 0.1, forge: -0.15, quarry: -0.15 }, worker: 'tide' }),
  b('loom', 'Rift Loom', 'Weaves rift keys and opens the Descent.', [2], 60, 60, 20, { mods: { key: 0.1 }, near: { library: 0.2, sStorm: 0.2 }, worker: 'storm' }),
  b('tower', 'Watchtower', 'Sends expeditions and shoots during sieges.', [3], 100, 100, 40, { mods: { patrol: 0.5 }, near: { yard: 0.2, hearth: 0.1 }, worker: 'storm' }),
  b('sEmber', 'Ember Shrine', 'A flame that never needs feeding.', [4], 160, 160, 60, { mods: { ember: 0.06 }, near: { library: 0.15, sStorm: 0.15, hearth: 0.1 } }),
  b('sTide', 'Tide Shrine', 'The water in it rises with the moon.', [4], 160, 160, 60, { mods: { tide: 0.06 }, near: { library: 0.15, sBloom: 0.15, well: 0.1 } }),
  b('sBloom', 'Bloom Shrine', 'Something has always just flowered.', [4], 160, 160, 60, { mods: { bloom: 0.06 }, near: { library: 0.15, sTide: 0.15, garden: 0.1 } }),
  b('sStorm', 'Storm Shrine', 'Hums before you hear the thunder.', [4], 160, 160, 60, { mods: { storm: 0.06 }, near: { library: 0.15, sEmber: 0.15, tower: 0.1 } }),
];
export const BUILD: Record<BuildId, Building> = Object.fromEntries(BUILDINGS.map((x) => [x.id, x])) as Record<BuildId, Building>;
export const COLS = 4;
export const ROWS = 5;
/** The order in which land is cleared as the Hearth grows. */
export const LAND: readonly number[] = [9, 10, 5, 6, 13, 14, 8, 11, 4, 7, 12, 15, 1, 2, 17, 18, 0, 3, 16, 19];
export const landAt = (hearth: number): number => Math.min(LAND.length, 4 + hearth * 2);
export const MAX_BUILD = 10;

export interface Trip {
  name: string;
  hours: number;
  key: number;
  charm: number;
}
export const TRIPS: readonly Trip[] = [
  { name: 'Forage', hours: 0.5, key: 0, charm: 0 },
  { name: 'Survey', hours: 2, key: 0.15, charm: 0.05 },
  { name: 'Long trek', hours: 8, key: 0.75, charm: 0.3 },
];

// ---------------------------------------------------------------- charms
export interface Charm {
  id: string;
  name: string;
  rarity: Rarity;
  /** Per level. Whole-number effects do not grow with level. */
  mods: Mods;
  icon: string;
}
export const FIXED: readonly Mod[] = ['crack', 'focus', 'focusMax', 'flask', 'survive', 'builder'];
const c = (id: string, name: string, rarity: Rarity, icon: string, mods: Mods): Charm => ({ id, name, rarity, icon, mods });
export const CHARMS: readonly Charm[] = [
  c('fang', 'Chipped Fang', 'common', 'sword', { atk: 0.05 }),
  c('bark', 'Bark Plate', 'common', 'shield', { hp: 0.08 }),
  c('wick', 'Long Wick', 'common', 'flame', { burn: 0.15 }),
  c('feather', 'Lucky Feather', 'common', 'crosshair', { fresh: 0.1 }),
  c('bell', 'Cracked Bell', 'rare', 'shield', { counter: 0.18 }),
  c('metronome', 'Metronome', 'rare', 'timer', { perfect: 0.07 }),
  c('nectar', 'Night Nectar', 'rare', 'heart-handshake', { heal: 0.1, regen: 0.005 }),
  c('prism', 'Storm Prism', 'rare', 'sparkles', { react: 0.12 }),
  c('leech', 'Marsh Leech', 'epic', 'waves', { leech: 0.03, atk: 0.02 }),
  c('pick', 'Guardbreaker', 'epic', 'hammer', { crack: 1, broken: 0.05 }),
  c('drum', 'War Drum', 'epic', 'zap', { spirit: 0.08, ultimate: 0.05 }),
  c('horn', 'Hunter Horn', 'epic', 'skull', { boss: 0.07 }),
  c('ember', 'Undying Ember', 'legendary', 'flame', { survive: 1, low: 0.08 }),
  c('hourglass', "Keeper's Hourglass", 'legendary', 'hourglass', { focus: 1, startSpirit: 5 }),
  c('crown', 'Drowned Crown', 'legendary', 'layers', { atk: 0.05, hp: 0.05, armor: 0.01 }),
  c('heartbeat', 'A Second Heartbeat', 'mythic', 'repeat', { perfect: 0.08, counter: 0.12, focusMax: 1 }),
];
export const CHARM: Record<string, Charm> = Object.fromEntries(CHARMS.map((x) => [x.id, x]));

// ---------------------------------------------------------------- boons (only during a Descent)
export interface Boon {
  id: string;
  name: string;
  mods: Mods;
  big: boolean;
}
const o = (id: string, name: string, mods: Mods, big = false): Boon => ({ id, name, mods, big });
export const BOONS: readonly Boon[] = [
  o('b1', 'Sharp Night', { atk: 0.2 }), o('b2', 'Thick Skin', { hp: 0.25 }), o('b3', 'Clean Strikes', { perfect: 0.25 }), o('b4', 'Answering Bell', { counter: 0.6 }),
  o('b5', 'Dry Season', { burn: 0.8 }), o('b6', 'Volatile Air', { react: 0.4 }), o('b7', 'Mercy Denied', { broken: 0.4 }), o('b8', 'First Blood', { fresh: 0.5 }),
  o('b9', 'Slow Mending', { regen: 0.05 }), o('b10', 'Fervour', { spirit: 0.35 }), o('b11', 'Ember Oath', { ember: 0.4 }), o('b12', 'Tide Oath', { tide: 0.4 }),
  o('b13', 'Bloom Oath', { bloom: 0.4 }), o('b14', 'Storm Oath', { storm: 0.4 }), o('b15', 'Hard Shell', { armor: 0.12 }), o('b16', 'Bramble Coat', { thorns: 0.4 }),
  o('b17', 'Blood Price', { atk: 0.55, hp: -0.25 }, true), o('b18', 'Open Mind', { focusMax: 1, focus: 1 }, true), o('b19', 'Splitting Maul', { crack: 1 }, true), o('b20', 'Hungry Ghost', { leech: 0.12 }, true),
  o('b21', 'Grand Finale', { ultimate: 0.8 }, true), o('b22', 'Borrowed Life', { survive: 1 }, true), o('b23', 'Glass Garden', { heal: 0.5, react: 0.3 }, true), o('b24', 'Spare Flask', { flask: 1, heal: 0.2 }, true),
];
export const BOON: Record<string, Boon> = Object.fromEntries(BOONS.map((x) => [x.id, x]));

// ---------------------------------------------------------------- skill tree
export interface Node {
  id: string;
  br: Ward;
  name: string;
  mods: Mods;
  max: number;
  cost: number;
  req: string | null;
  icon: string;
  ring: number;
  lane: number;
  /** Keystones come in pairs: learning one closes the other. */
  ex?: string;
}
const n = (id: string, br: Ward, name: string, icon: string, mods: Mods, max: number, cost: number, req: string | null, ring: number, lane: number): Node => ({ id, br, name, icon, mods, max, cost, req, ring, lane });
const key = (id: string, ex: string, br: Ward, name: string, icon: string, mods: Mods, req: string, lane: number): Node => ({ ...n(id, br, name, icon, mods, 1, 10, req, 4, lane), ex });
export const BRANCH: Record<Ward, string> = { ember: 'Fury', tide: 'Rhythm', bloom: 'Haven', storm: 'Fate' };
export const TREE: readonly Node[] = [
  n('f1', 'ember', 'Kindling', 'sword', { atk: 0.03 }, 10, 1, null, 1, 0),
  n('f2', 'ember', 'Weak Points', 'crosshair', { broken: 0.06 }, 8, 1, 'f1', 2, -1),
  n('f3', 'ember', 'Splinter', 'hammer', { crack: 1 }, 1, 8, 'f2', 3, -1),
  n('f4', 'ember', 'Volatile', 'flame', { react: 0.06 }, 10, 1, 'f1', 2, 0),
  n('f5', 'ember', 'Giantfall', 'skull', { boss: 0.04 }, 10, 1, 'f1', 2, 1),
  n('f6', 'ember', 'Slow Burn', 'flame', { burn: 0.12 }, 8, 1, 'f5', 3, 1),
  n('f7', 'ember', 'Grand Entrance', 'zap', { ultimate: 0.08 }, 10, 2, 'f4', 3, 0),
  n('f8', 'ember', 'Head Start', 'hourglass', { focus: 1 }, 1, 15, 'f7', 4, 0),
  n('f9', 'ember', 'Endless Fire', 'infinity', { atk: 0.02 }, 999, 3, 'f8', 5, 0),
  key('fA', 'fB', 'ember', 'Dominoes', 'layers', { domino: 1 }, 'f3', -1),
  key('fB', 'fA', 'ember', 'Everburning', 'flame', { everburn: 1 }, 'f6', 1),

  n('k1', 'tide', 'Clean Hits', 'audio-waveform', { perfect: 0.04 }, 10, 1, null, 1, 0),
  n('k2', 'tide', 'Riposte', 'swords', { counter: 0.12 }, 10, 1, 'k1', 2, -1),
  n('k3', 'tide', 'Flowing Spirit', 'waves', { spirit: 0.04 }, 8, 2, 'k2', 3, -1),
  n('k4', 'tide', 'Thick Hide', 'shield', { hp: 0.04 }, 10, 1, 'k1', 2, 0),
  n('k5', 'tide', 'Soothing Water', 'heart-handshake', { heal: 0.05 }, 10, 1, 'k1', 2, 1),
  n('k6', 'tide', 'Second Wind', 'repeat', { regen: 0.004 }, 8, 2, 'k5', 3, 1),
  n('k7', 'tide', 'Steady Nerves', 'shield', { armor: 0.012 }, 10, 2, 'k4', 3, 0),
  n('k8', 'tide', 'Deep Breath', 'plus', { focusMax: 1 }, 1, 15, 'k7', 4, 0),
  n('k9', 'tide', 'Endless Rhythm', 'infinity', { hp: 0.02 }, 999, 3, 'k8', 5, 0),
  key('kA', 'kB', 'tide', 'Echo', 'audio-waveform', { echo: 1 }, 'k3', -1),
  key('kB', 'kA', 'tide', 'Shared Shield', 'shield', { aegis: 1 }, 'k6', 1),

  n('h1', 'bloom', 'Gleaning', 'coins', { essence: 0.06 }, 10, 1, null, 1, 0),
  n('h2', 'bloom', 'Green Hands', 'house', { timber: 0.08 }, 10, 1, 'h1', 2, -1),
  n('h3', 'bloom', 'Quick Hammers', 'timer', { haste: 0.03 }, 10, 1, 'h2', 3, -1),
  n('h4', 'bloom', 'Good Company', 'paw-print', { worker: 0.08 }, 10, 1, 'h1', 2, 0),
  n('h5', 'bloom', 'Stonecutter', 'layers', { stone: 0.08 }, 10, 1, 'h1', 2, 1),
  n('h6', 'bloom', 'Haggler', 'tag', { build: 0.02 }, 10, 1, 'h5', 3, 1),
  n('h7', 'bloom', 'Night Watch', 'moon', { patrol: 1 }, 8, 1, 'h4', 3, 0),
  n('h8', 'bloom', 'Another Pair of Hands', 'users', { builder: 1 }, 1, 12, 'h7', 4, 0),
  n('h9', 'bloom', 'Endless Harvest', 'infinity', { essence: 0.04 }, 999, 3, 'h8', 5, 0),
  key('hA', 'hB', 'bloom', 'Homefires', 'flame', { homefire: 1 }, 'h3', -1),
  key('hB', 'hA', 'bloom', 'Caravan', 'footprints', { caravan: 1 }, 'h6', 1),

  n('l1', 'storm', 'Quick Study', 'book-open', { xp: 0.05 }, 10, 1, null, 1, 0),
  n('l2', 'storm', 'Rift Sense', 'key', { key: 0.06 }, 10, 1, 'l1', 2, -1),
  n('l3', 'storm', 'Lucky Star', 'star', { luck: 0.04 }, 10, 2, 'l2', 3, -1),
  n('l4', 'storm', 'Kinship', 'layers', { bond: 0.001 }, 10, 1, 'l1', 2, 0),
  n('l5', 'storm', 'Trailblazer', 'flag', { trip: 0.08 }, 10, 1, 'l1', 2, 1),
  n('l6', 'storm', 'Strange Light', 'sparkles', { shiny: 0.001 }, 10, 2, 'l5', 3, 1),
  n('l7', 'storm', 'Spark of Will', 'zap', { startSpirit: 3 }, 10, 1, 'l4', 3, 0),
  n('l8', 'storm', 'Deeper Pockets', 'plus', { flask: 1 }, 1, 15, 'l7', 4, 0),
  n('l9', 'storm', 'Endless Bond', 'infinity', { bond: 0.0005 }, 999, 3, 'l8', 5, 0),
  key('lA', 'lB', 'storm', 'Whisperer', 'paw-print', { stray: 1 }, 'l3', -1),
  key('lB', 'lA', 'storm', 'Sleight of Hand', 'zap', { quick: 1 }, 'l6', 1),
];
export const NODE: Record<string, Node> = Object.fromEntries(TREE.map((x) => [x.id, x]));

// ---------------------------------------------------------------- story
export type Who = 'wren' | 'hale' | 'mourne' | 'you' | 'rook' | 'pim' | 'ilse' | 'bram' | 'quill' | 'journal' | 'lantern' | 'jory';
export interface Line {
  who: Who;
  text: string;
}
export const WHO: Record<Who, string> = { wren: 'Wren', hale: 'Sister Hale', mourne: 'Mourne', you: 'You', rook: 'Rook', pim: 'Pim', ilse: 'Ilse', bram: 'Bram', quill: 'Quill', jory: 'Jory', journal: 'Wren’s journal', lantern: 'Mourne’s lantern' };
const l = (who: Who, text: string): Line => ({ who, text });
/** Keys: "r0".."r5" on entering a region, "b0".."b5" after its lord falls, others when something opens. */
export const STORY: Record<string, Line[]> = {
  r0: [l('wren', 'You can hear it, can’t you? That slow beat. The Knell. The world’s heart, and it is failing.'), l('wren', 'You are a Warden now. Your creatures fight beside you. The Wraiths ahead are what the Knell lost its grip on.'), l('wren', 'Walk the road and calm them, one by one. I’ll show you how. Come.')],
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
  b5: [l('mourne', 'It… still beats. After all that.'), l('mourne', 'It is in your hands now. You can hold it, as Wren did, until your hands give out.'), l('mourne', 'Or you can let it rest, once, and see if it starts again by itself. I was always too afraid to find out.'), l('hale', 'I cannot tell you which. Nobody can.')],
  // The second night.
  r6: [l('hale', 'The Knell beats. And still the road went dark at dusk. I do not understand it.'), l('pim', 'They’re not angry this time. Listen. It’s more like knocking.'), l('you', 'Who is it?'), l('hale', 'The oldest ones, I think. Nobody ever came for them, because nobody could hear them. Now they can hear us.')],
  b6: [l('you', 'You have been standing here a long time.'), l('hale', 'A duel. Forty years ago, at dawn. The other one never came, and nobody told them it was over.'), l('you', 'I came. It’s over. You can go home.')],
  r7: [l('you', 'There is singing in the water.'), l('hale', 'There was a choir here. The sea came in the middle of a hymn. They did not want to stop before the end.')],
  b7: [l('hale', 'Do you know the last line?'), l('you', 'No.'), l('hale', 'I do. Give me a moment. I have not sung in thirty years.')],
  r8: [l('pim', 'Hale says there was a playground here. Before the brambles.'), l('you', 'Someone let it grow over.'), l('pim', 'Or someone put it away safe.')],
  b8: [l('you', 'It’s all still here. The swing. The slide. She grew over it so nothing could break it.'), l('pim', 'Can I…?'), l('you', 'I think that’s what she kept it for.')],
  r9: [l('hale', 'This village prayed for dry weather, every year, for a hundred years. And every year the thunder turned around and went home.'), l('you', 'Where did it all go?'), l('hale', 'Look up.')],
  b9: [l('you', 'It just wanted to rain.'), l('hale', 'Then let it. Put up your hood, Warden. Or don’t.')],
  r10: [l('you', 'There’s a boat here. In the ash. There’s no water for miles.'), l('hale', 'He rowed them all across, one by one, when the city burned. He would not take a coin. Nobody ever asked who would row him.')],
  b10: [l('you', 'Sit down. I’ll row.'), l('hale', 'There is no water, Warden.'), l('you', 'He doesn’t mind. Look at him.')],
  r11: [l('pim', 'It’s the first one. The first bell, from before there were Wardens.'), l('hale', 'It rang once for everyone who was ever born. Nobody taught it how.'), l('you', 'And who rang for the bell?')],
  b11: [l('you', 'It isn’t fighting us. It’s calling the roll. It wants to know if anyone is still there.'), l('pim', 'I’ve got a spoon.'), l('rook', 'I’ve got an anvil.'), l('ilse', 'I’ve no idea what it sounds like, love, but I can feel it from here. Again.'), l('you', 'Everyone, then. Once, all together.'), l('hale', '…There. That one was for you. Come home.')],
  r12: [l('hale', 'It is getting dark again.'), l('bram', 'Course it is. It’s evening. That’s what it does.'), l('pim', 'We could go round once more. To see if everyone’s all right. I’ll bring sandwiches.')],
  s63: [l('you', 'They step aside, some of them. They let us look first.'), l('hale', 'You have a reputation, Warden. I never had one of those. I was only punctual.')],
  s67: [l('bram', 'Message from the gate. There’s a man there, tall, blue coat. Won’t come in. Says he’s only looking.'), l('you', 'Looking for what?'), l('bram', 'I asked. He showed me how high, with his hand.')],
  s74: [l('pim', 'Bram says there’s a man. He says he has a patch on his elbow.'), l('you', 'Do you want to go and see?'), l('pim', 'What if I don’t remember him?'), l('you', 'Then he can tell you.')],
  s78: [l('hale', 'I sang in a choir once. I was asked to stand at the back.'), l('you', 'And?'), l('hale', 'And I stood at the back. I have always been very good at instructions.')],
  s84: [l('pim', 'He had a drawing in his pocket. It was all soft from being folded. I made it. I don’t remember making it.'), l('pim', 'It’s of him. That’s his arm. That’s also his arm.')],
  s87: [l('rook', 'The blue coat fellow asked if there was work. I said, can you hold a lamp? He’s been holding it for three nights.'), l('rook', 'Turns out he just wanted to stand where he could see the little one sleep.')],
  s94: [l('pim', 'He told me my whole name. It’s Pimpernel. That’s a flower. I’m a FLOWER.'), l('you', 'Do you remember it?'), l('pim', 'No. But I like it. We’re starting again from the beginning. He says he doesn’t mind, it was a good beginning.')],
  s98: [l('ilse', 'It rained on my washing. First time in years. I stood there like a fool and let it.')],
  s103: [l('you', 'What will you do when it’s over, Hale?'), l('hale', 'I had not planned for an over.'), l('hale', 'I might get a second chair.')],
  s107: [l('quill', 'I had a coin from the Ferryman once. Tried to pay him. He folded it into a little boat and gave it back.'), l('quill', 'Only thing on the cart that’s not for sale.')],
  s113: [l('you', 'I keep hearing Wren’s stick on the stones behind us.'), l('hale', 'So do I. I have decided not to turn around. It is nicer that way.')],
  s117: [l('pim', 'If it rings for everybody who’s born, did it ring for me?'), l('hale', 'Yes.'), l('pim', 'What did it sound like?'), l('hale', 'Like a spoon on a pan, I should think.')],
  // Along the way, after a stage is cleared for the first time.
  s4: [l('you', 'That last one looked at me before it fell. As if it knew me.'), l('wren', 'They were all somebody’s something. A hearth, a song, a dog. The Knell held them together. It’s letting go.')],
  s7: [l('wren', 'Smell that? Bread, under all this ash.'), l('wren', 'She’s close. Be kind, if you can. If you can’t, be quick.')],
  s14: [l('you', 'There are bells under the water.'), l('hale', 'You are not the first Warden to walk here with an open mouth. Close it. Listen for the one that is out of time.')],
  s17: [l('hale', 'He was king of three streets and a fish market. He was very good at it.'), l('hale', 'When the sea came, he counted everyone twice.')],
  s23: [l('wren', 'My knees say rain. My ears say nothing at all, which is new.'), l('you', 'We can go back.'), l('wren', 'We can’t. But it’s nice of you to lie.')],
  s27: [l('wren', 'I was going to give you a speech here. I had it all ready.'), l('wren', 'It went: you’re doing fine.')],
  s33: [l('you', 'It’s heavier than I thought.'), l('hale', 'Yes.'), l('you', 'How did Wren laugh so much?'), l('hale', 'I believe that was how.')],
  s37: [l('mourne', 'I can hear you counting. One, two, one, two. Does it not make you tired?'), l('you', 'All the time.'), l('mourne', '…At least you are honest. Wren never was.')],
  s43: [l('hale', 'They thought that if nobody remembered them, nobody would hurt.'), l('you', 'Pyrelich remembers. It says the names while it burns.'), l('hale', 'Then somebody should tell it to rest its voice. We can carry some.')],
  s47: [l('mourne', 'Turn around. Please. I am asking, not threatening.'), l('mourne', 'I have done such a lot of threatening. I am so tired of the sound of me.')],
  s52: [l('hale', 'This is where the three of us stood, the first time. Wren made a joke. Mourne laughed too early.'), l('hale', 'I told them both to be serious. I would give a great deal to take that back.')],
  s54: [l('you', 'It’s so quiet I can hear my own heart.'), l('mourne', 'That is not yours.')],
  s57: [l('hale', 'I had a whole list of things to say to her.'), l('you', 'And now?'), l('hale', 'Now it is mostly “hello”.')],
  base: [l('wren', 'This was a sanctuary once. Clear a spot, put something up. What you build here fights beside you out there.'), l('wren', 'Mind what stands next to what. A forge beside a library makes for poor reading.')],
  siege: [l('hale', 'The Wraiths have found your fire. They will come here now, and they will come in numbers.'), l('you', 'Then we hold them at the gate.')],
  deep: [l('wren', 'The Loom goes down further than I ever did. Take what it offers, and come back up.')],
};

