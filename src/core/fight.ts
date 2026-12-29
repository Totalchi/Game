import { HARD, twistTip, type TwistId } from './hard';
import { VOW_K, vowPay, type VowId } from './vows';
import type { RegaliaId } from './regalia';
import {
  ALT, BIND_NEED, EL_NAME, FEARS, FLOW, FLOW_MAX, HABIT, INTENT, LEARN, PER_REGION, REGIONS, SP, TRAIT, TRAITS, ULTIMATE_LEVEL, WARDS, ECHO, FIRST, bossOf, nightOf, kindOf, poolOf, reactionOf, regionOf, stepOf,
  type El, type Fx, type Intent, type Mod, type Mods, type Move, type Reaction, type Status, type Trait, type Ward, type Boss,
} from './data';
import { baseStats, formOf, grow, heroMods, heroStats, skinOf } from './calc';
import { LAW, LAWS, LESSONS, pricks, type Law } from './laws';
import { NIGHT_KIN } from './nightfolk';
import type { State } from './state';

export type Grade = 'perfect' | 'good' | 'miss';
export interface Unit {
  uid: number;
  hero: boolean;
  sp: string;
  name: string;
  form: number;
  shiny: boolean;
  /** Palette to draw it with. */
  skin: 'own' | 'gild' | 'alt' | 'wild' | 'night' | RegaliaId;
  moves: readonly Move[];
  el: El;
  lv: number;
  hp: number;
  max: number;
  atk: number;
  shield: number;
  mark: Ward | null;
  st: Record<Status, number>;
  /** Burn damage per round. */
  burnDmg: number;
  /** Who lit the fire, gave the shield and cast the healing, by uid. For `did`. */
  burnBy?: number;
  shieldBy?: number;
  regenBy?: number;
  mods: Mods;
  // heroes
  spirit: number;
  acted: boolean;
  lives: number;
  /** Edge, Grit, Charge or Grace, depending on the role. */
  flow: number;
  /** Rounds until the trick is ready again. */
  cool: number;
  // Wraiths
  guard: number;
  guardMax: number;
  fears: Ward[];
  /** 2: just broken, loses its next turn. 1: recovering. */
  broken: number;
  rank: 0 | 1 | 2;
  pattern: Intent[];
  step: number;
  intent: Intent | null;
  /** Wards of the coming hits, shown to the player. */
  wards: Ward[];
  aim: number;
  /** The one rule a boss brings, and the flames it has gathered. */
  law: Law | null;
  count: number;
  /** The move a creature used last, -1 after a round of waiting. */
  used: number;
  calls: string | null;
  trait: Trait | null;
  /** Rounds its trait is switched off by a trick. */
  bare: number;
  /** Trait a boss takes on at half health. */
  next: Trait | null;
  /** A stray: it never falls, and can be bound while broken. */
  stray: boolean;
  spent: boolean;
  tries: number;
  /** On Hard: whether it was hurt this round, and whether it has already stood up again. */
  struck: boolean;
  rose: boolean;
}
export interface Foe {
  trait?: Trait | null;
  stray?: { shiny: boolean };
  /** Second night: another trait at half health, and moonlight instead of ash. */
  next?: Trait | null;
  night?: boolean;
  /** A creature of somebody else, in its own colours, and as grown up as `form` says, whatever its level here. */
  form?: Unit['form'];
  guise?: Unit['skin'];
  sp: string;
  lv: number;
  rank: 0 | 1 | 2;
  boss?: Boss;
}
export type Ev =
  | { k: 'round'; n: number }
  | { k: 'wave'; n: number }
  | { k: 'act'; u: number; name: string; ult: boolean }
  | { k: 'hit'; u: number; from: number; dmg: number; grade: Grade; weak: boolean; el: El; shielded: boolean }
  /** `hard`: a heavy blow or a Nova, for which the moment is shorter. */
  | { k: 'block'; u: number; grade: Grade; el: Ward; hard: boolean }
  | { k: 'counter'; u: number; from: number; dmg: number }
  | { k: 'react'; u: number; r: Reaction }
  | { k: 'tick'; u: number; dmg: number; why: 'burn' | 'thorns' | 'shock' | 'tower' | 'blast' | 'spikes' }
  | { k: 'say'; u: number; text: string; color: string }
  | { k: 'heal'; u: number; v: number }
  | { k: 'shield'; u: number }
  | { k: 'status'; u: number; s: Status }
  | { k: 'guard'; u: number }
  | { k: 'break'; u: number }
  | { k: 'skip'; u: number }
  | { k: 'faint'; u: number }
  | { k: 'survive'; u: number }
  | { k: 'focus'; v: number }
  | { k: 'summon'; u: number }
  | { k: 'bind'; u: number; ok: boolean; left: number }
  | { k: 'flee'; u: number }
  | { k: 'hum'; tier: number; up: boolean }
  | { k: 'end'; won: boolean };

export const FOCUS_MAX = 5;
/** A trick rests this many rounds after use. */
export const TRICK_REST = 3;
/** After this many rounds the Wraiths grow stronger every round. */
export const PATIENCE = 14;
/**
 * Resonance: how well a fight is going, from 0 to 100. Good moments raise it, sloppy ones cost some, and it fades a little
 * every round, so stalling earns nothing. When you win it decides the spoils. It never makes anyone stronger.
 */
export const HUM = { strike: 5, ward: 7, react: 5, break: 12, kill: 5, miss: -5, open: -12, dull: -3, faint: -30, fade: 0.8, tiers: [30, 60, 85], pay: [1, 1.25, 1.5, 2] };
export const humTier = (v: number): number => HUM.tiers.filter((t) => v >= t).length;
/** What the spoils of a won fight are multiplied by. */
export const spoils = (f: Fight): number => (f.auto ? 1 : HUM.pay[humTier(f.hum)] * vowPay(f.vows) * (f.hard ? HARD.pay : 1));
/** Bonus on a strike, and what is left of a blow, by how well it was timed. On the road HARD.graze gets past a Perfect. */
export const STRIKE: Record<Grade, number> = { perfect: 1.5, good: 1.2, miss: 1 };
export const BLOCK: Record<Grade, number> = { perfect: 0, good: 0.5, miss: 1 };
/**
 * The numbers that decide how much a choice is worth. Kept together, because tests/lab.ts turns them one by one.
 * docs/RESEARCH.md says how each was found and what it was before.
 */
export const RULES = {
  /** What a creature that did not act takes of a blow, and whether it steps in front of the others. */
  hold: 0.45, guard: 1,
  /** Blows of its own element, and of the element it fears. */
  resist: 0.5, fear: 1.3,
  /** Strikes on something that fears you, on your own element, and with Hollow, which nothing resists. */
  weak: 1.5, same: 0.5, hollow: 1,
  /** What a trait lets through, and how hard a Broken Wraith is hit. */
  trait: 0.33, broken: 2,
  /** What a Perfect ward gives back: a blow, focus and a crack. */
  counter: 0.55, focus: 1, crack: 1,
  /** Healing and shields. */
  heal: 1.5, shield: 1.6,
  /** Health and attack of every Wraith: fights are shorter, and every round counts for more. */
  tough: 0.8, fierce: 1.55,
};

/** The bargains of the keepsakes, see olddays.ts. */
export const KEEPS = { opener: 1.4, after: 0.85, lone: 0.88, breath: 0.88, bulwark: 0.8 };

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- who stands in the way
/**
 * Levels per stage, and on top of that the first climb: at which stage the road lies how many levels above that line.
 * Steep up to the first boss, highest at the second, lowest in the fifth region, where good hands used to get stuck. Measured with
 * players who come back after hours with everybody well fed: whoever never leaves meets it with lower levels.
 */
export const ROAD: { slope: number; late: number; climb: [number, number][]; first: number } = { slope: 1.6, late: 0.75, climb: [[2, 0], [4, 3], [6, 9], [8, 13], [10, 16], [20, 19.5], [34, 12], [46, 8], [60, 9.5], [70, 6], [88, 13]], first: 7 };
/**
 * Some companies happen to fit together so well that they were a wall, with stages on both sides that fell in one try. They come
 * this many levels lower. Found by counting how often good hands needed more than five tries.
 */
export const EASE: Record<number, number> = { 8: 1, 9: 2, 10: 1, 35: 4, 38: 3, 43: 2, 47: 5, 48: 4, 50: 4, 58: 2, 60: 3, 61: 7, 65: 7, 68: 9, 69: 5, 74: 4, 77: 4, 78: 1, 92: 3, 93: 3, 95: 5, 98: 1, 99: 2, 101: 8, 102: 6, 104: 5, 106: 1, 108: 8, 109: 3, 113: 8, 117: 2 };
const climb = (stage: number): number => {
  const c = ROAD.climb, i = c.findIndex(([at]) => stage < at);
  if (i < 1) return i ? c[c.length - 1][1] : 0;
  const [a, x] = c[i - 1], [b, y] = c[i];
  return x + ((y - x) * (stage - a)) / (b - a);
};
/** Levels stop at the last Hearth, so after the first night the road climbs far more gently: strength then comes from stars, skills and charms. */
export const stageLevel = (stage: number): number => 1 + (Math.min(stage, 60) - 1) * ROAD.slope + Math.max(0, stage - 60) * ROAD.late + climb(stage);
const traitPool = (region: number): Trait[] => TRAITS.slice(0, region + 1).flat();
/** Elites stand last, so a trait about the others would mean nothing. */
const elite = (q: Trait | null): Trait | null => (q === 'volatile' || q === 'vengeful' ? 'plated' : q);
/** Chance never gave these two a place on their own part of the road, so they get one. */
const TURN_FOR: Record<number, string> = { 62: 'porchupine', 72: 'napybara' };
/** The Wraiths of a stage are always the same, so a team can be planned for them. */
export function stageWaves(stage: number): Foe[][] {
  const waves = dayWaves(stage);
  if (!nightOf(stage)) return waves;
  if (TURN_FOR[stage]) waves[0][0].sp = TURN_FOR[stage];
  // The old ones are cleverer: elites and now and then an ordinary one change their trait halfway.
  const r = seeded(stage * 53 + 5), turn: Trait[] = ['plated', 'nimble', 'spiked', 'veiled'];
  for (const f of waves.flat()) { f.night = true; const q = turn[Math.floor(r() * 4)]; if (!f.boss && f.trait && q !== f.trait && (f.rank || r() < 0.35)) f.next = q; }
  return waves;
}
function dayWaves(stage: number): Foe[][] {
  const r = seeded(stage * 7919 + 13), step = stepOf(stage), kind = kindOf(stage), lv = stageLevel(stage) - (EASE[stage] ?? 0);
  const early = stage <= PER_REGION;
  const all = poolOf(stage), pool = all.slice(0, early ? 2 + Math.floor(step / 3) : all.length);
  const pick = (): string => pool[Math.floor(r() * pool.length)];
  const traits = traitPool(regionOf(stage) + (stage > PER_REGION * REGIONS.length ? 9 : 0)), odds = stage < 3 ? 0 : stage < 7 ? 0.45 : stage < 11 ? 0.6 : 0.8;
  const mark = (always = false): Trait | null => (always || r() < odds ? traits[Math.floor(r() * traits.length)] : null);
  // Two of a kind next to each other ask only one question, so they get different traits.
  const pack = (n: number): Foe[] => { const seen: (Trait | null)[] = []; return Array.from({ length: n }, () => { const sp = pick(); let q = mark(); if (q && seen.includes(q)) q = null; seen.push(q); return { sp, lv, rank: 0 as const, trait: n < 2 && (q === 'volatile' || q === 'vengeful' || q === 'leader') ? null : q }; }); };
  if (stage === 3) return [[{ sp: 'sporeling', lv, rank: 0 }, { sp: 'drippet', lv, rank: 0 }], [{ sp: 'ashling', lv, rank: 0, trait: 'plated' }]];
  if (stage === 4) return [[{ sp: 'ashling', lv, rank: 0, trait: 'volatile' }, { sp: 'sporeling', lv, rank: 0 }, { sp: 'drippet', lv, rank: 0 }]];
  // The very first boss stands a little lower: a wall, not a cliff.
  if (kind === 'boss') return [[{ sp: bossOf(stage).species, lv: early ? lv - ROAD.first : lv + 1, rank: 2, boss: bossOf(stage) }]];
  if (kind === 'elite') return [pack(stage < 6 ? 1 : 2), [{ sp: all[all.length - 1 - (step === 8 ? 1 : 0)], lv, rank: 1, trait: elite(mark(true)) }, ...pack(stage < 10 ? 0 : 1)]];
  if (stage === 1) return [[{ sp: 'sporeling', lv: 1, rank: 0 }]];
  if (stage === 2) return [[{ sp: 'ashling', lv: 1, rank: 0 }, { sp: 'sporeling', lv: 1, rank: 0 }]];
  return [pack(2), pack(stage < 5 ? 2 : r() < 0.5 ? 3 : 2)];
}
/** The dangerous shortcut: one wave less, but everything in it is stronger. */
export function shortcutWaves(stage: number, seed: number): Foe[][] {
  const r = seeded(seed * 131 + stage), pool = poolOf(stage), lv = Math.max(1, stageLevel(stage) - 3), traits = traitPool(regionOf(stage) + 1);
  const foe = (rank: 0 | 1): Foe => ({ sp: pool[Math.floor(r() * pool.length)], lv, rank, trait: rank ? elite(traits[Math.floor(r() * traits.length)]) : null });
  return [[foe(1), foe(0)], [foe(1), foe(1)]];
}
export const echoWaves = (lv: number): Foe[][] => [[{ sp: ECHO.species, lv, rank: 2, boss: ECHO, night: true }]];
/** Under the First Bell. Always the same strength: the last step of the road, not a new one. */
export const firstWaves = (): Foe[][] => [[{ sp: FIRST.species, lv: stageLevel(121) + 1, rank: 2, boss: FIRST, night: true }]];
/** A few that followed you home from the first stages: small and without tricks. */
export function strayWaves(level: number, seed: number): Foe[][] {
  const r = seeded(seed * 6151 + 3), pool = REGIONS[0].pool.slice(0, 4), pack = (k: number): Foe[] => Array.from({ length: k }, () => ({ sp: pool[Math.floor(r() * pool.length)], lv: level, rank: 0 as const }));
  return [pack(2), pack(seed < 5 ? 2 : 3)];
}
/** `dark`: those who only come out after dark are about as well. */
const everyPool = (dark: boolean): string[][] => REGIONS.map((x) => (dark ? [...x.pool, ...NIGHT_KIN[x.id]] : x.pool));
export function siegeWaves(level: number, n: number, dark = false): Foe[][] {
  const r = seeded(n * 104729 + 7), all = everyPool(dark).flat(), pool = traitPool(1 + n);
  const pack = (k: number, rank: 0 | 1 = 0): Foe[] => Array.from({ length: k }, () => ({ sp: all[Math.floor(r() * all.length)], lv: level, rank, trait: r() < 0.45 ? pool[Math.floor(r() * pool.length)] : null }));
  return [pack(3), pack(3), [...pack(1, 1), ...pack(2)]];
}
export function deepWaves(floor: number, lv: number, seed: number, dark = false): Foe[][] {
  const r = seeded(seed + floor * 331), pool = everyPool(dark)[Math.min(REGIONS.length - 1, Math.floor(r() * REGIONS.length))];
  const pick = (): string => pool[Math.floor(r() * pool.length)];
  if (floor % 10 === 0) { const b = REGIONS[(floor / 10 - 1) % REGIONS.length].boss; return [[{ sp: b.species, lv, rank: 2, boss: b }]]; }
  const tp = traitPool(Math.floor(floor / 4)), mark = (): Trait | null => (r() < 0.55 ? tp[Math.floor(r() * tp.length)] : null);
  if (floor % 5 === 0) return [[{ sp: pick(), lv, rank: 1, trait: elite(mark()) }, { sp: pick(), lv, rank: 0 }]];
  return [Array.from({ length: floor < 3 ? 2 : 3 }, () => ({ sp: pick(), lv, rank: 0 as const, trait: mark() }))];
}

export interface Setup {
  heroes: Unit[];
  waves: Foe[][];
  flasks: number;
  /** Watchtower strength during a siege, 0 otherwise. */
  tower?: number;
  /** Lasting this many rounds is winning. */
  hold?: number;
  /** Practice: nobody can fall, and everyone is well again every round. When calm, nobody hits back either. */
  yard?: 'calm' | 'spar';
  /** What was sworn before this fight. */
  vows?: readonly VowId[];
  /** The rules of a stage on Hard. */
  twists?: readonly TwistId[];
  /** How hard the Wraiths hit and how much they can take, next to what their level says. */
  hit?: number;
  body?: number;
  /** What gets past a Perfect, as a share of the blow. */
  graze?: number;
  rnd?: () => number;
}
let uid = 1;
const blank = (): Omit<Unit, 'hero' | 'sp' | 'name' | 'form' | 'el' | 'lv' | 'hp' | 'max' | 'atk'> => ({
  uid: uid++, shiny: false, skin: 'wild', moves: [], stray: false, spent: false, tries: 0, struck: false, rose: false, shield: 0, mark: null, st: { burn: 0, weak: 0, expose: 0, regen: 0, taunt: 0 }, burnDmg: 0, mods: {}, spirit: 0, acted: false, lives: 0,
  guard: 0, guardMax: 0, fears: [], broken: 0, rank: 0, pattern: [], step: 0, intent: null, wards: [], aim: 0, law: null, count: 0, used: -1, calls: null, flow: 0, cool: 0, trait: null, bare: 0, next: null,
});
/** The four moves a creature takes into a fight. */
export const movesOf = (lv: number, id: string, kit: number[]): Move[] => SP[id].moves.map((m, i) => (kit[i] && lv >= LEARN[i] ? ALT[id][i] : m));
/** `limit` holds health and attack back to a level, and to so many times what a bare creature of that level has. It leaves moves and looks alone. */
export interface Limit { lv: number; extra: number }
export function heroUnits(s: State, global: Mods, boons: Mods = {}, hp?: Record<string, number>, limit: Limit | null = null): Unit[] {
  const as = (id: string, star?: number): State => { const o = s.owned[id]; return limit ? { ...s, owned: { ...s.owned, [id]: { ...o, lv: Math.min(o.lv, limit.lv), star: star ?? o.star } } } : s; };
  return s.team.map((id) => {
    const o = s.owned[id], m = heroMods(s, id, s.team, global, boons), v = heroStats(as(id), id, m);
    if (limit) { const b = baseStats(as(id, 0), id); v.hp = Math.min(v.hp, b.hp * limit.extra); v.atk = Math.min(v.atk, b.atk * limit.extra); }
    return { ...blank(), hero: true, sp: id, name: SP[id].name, form: formOf(o.lv), shiny: o.shiny, skin: skinOf(o), moves: movesOf(o.lv, id, o.kit), el: SP[id].el, lv: o.lv, hp: v.hp * (hp?.[id] ?? 1), max: v.hp, atk: v.atk, mods: m, spirit: Math.min(100, m.startSpirit ?? 0), lives: m.survive ?? 0 };
  });
}
/** Health and attack at level 1 of an ordinary Wraith, an elite and a boss. The first levels are gentler: `soft` of that at level 1, all of it from level `hard`. */
export const BODY = { hp: [210, 560, 1050], atk: [70, 66, 48], soft: 0.55, hard: 14 };
const force = (lv: number): number => grow(lv) * Math.min(1, BODY.soft + ((1 - BODY.soft) * (lv - 1)) / (BODY.hard - 1));
/** An ordinary blow of an ordinary Wraith. */
export const plainBlow = (lv: number): number => BODY.atk[0] * RULES.fierce * force(lv);
/** What a Wraith can take. */
const bodyOf = (f: Foe): number => BODY.hp[f.rank] * RULES.tough * force(f.lv) * (SP[f.sp].role === 'Guardian' ? 1.2 : 1) * (f.stray ? 1.5 : 1) * (f.boss?.heft ?? 1);
/** What all of them can take together. */
export const bodies = (waves: Foe[][]): number => waves.flat().reduce((t, f) => t + bodyOf(f), 0);
function foeUnit(f: Foe, r: () => number): Unit {
  const sp = SP[f.sp], k = force(f.lv);
  const el = sp.el;
  const others = WARDS.filter((w) => w !== el && (el === 'hollow' || w !== FEARS[el]));
  const second = others[Math.floor(r() * others.length)];
  const fears: Ward[] = el === 'hollow' ? [second, others.filter((w) => w !== second)[Math.floor(r() * (others.length - 1))]] : [FEARS[el], second];
  const guard = f.boss?.guard ?? (f.rank === 2 ? 8 : f.rank === 1 ? 5 : f.stray ? 4 : f.lv < 3 ? 2 : 3);
  const hp = bodyOf(f);
  return {
    ...blank(), hero: false, sp: f.sp, name: f.boss?.name ?? sp.name, form: f.rank === 2 ? 2 : f.rank === 1 ? 1 : f.lv > 30 ? 1 : 0, el, lv: f.lv, hp, max: hp,
    atk: BODY.atk[f.rank] * RULES.fierce * k * (f.boss?.heft ?? 1), guard, guardMax: guard, fears, rank: f.rank, pattern: f.boss?.pattern ?? HABIT[sp.habit], step: f.boss ? 0 : Math.floor(r() * 2), law: f.boss?.law ?? null, calls: f.boss?.calls ?? null, trait: f.boss?.traits[0] ?? f.trait ?? null, next: f.boss?.traits[1] ?? f.next ?? null, ...(f.night ? { skin: 'night' as const } : f.guise ? { skin: f.guise, form: f.form ?? 2, shiny: f.guise === 'gild' } : {}),
    ...(f.stray ? { stray: true, tries: 2, shiny: f.stray.shiny, skin: f.stray.shiny ? 'gild' as const : 'own' as const } : {}),
  };
}

/** What one of yours did in a fight, in health: taken from the Wraiths, given back to your side, and kept off it by a shield or by standing in front. */
export interface Deed {
  dealt: number;
  healed: number;
  held: number;
}

/** The blow a Wraith is about to land. */
export interface Blow {
  by: Unit;
  intent: Intent;
  hits: { ward: Ward; targets: Unit[] }[];
}

/** One battle. Pure rules: the interface (or a simulated player) supplies how well each tap was timed. */
export class Fight {
  heroes: Unit[];
  foes: Unit[] = [];
  focus = 0;
  focusMax: number;
  round = 0;
  wave = -1;
  phase: 'player' | 'enemy' | 'won' | 'lost' = 'player';
  flasks: number;
  fainted = 0;
  /** Who of yours fell, and to what. */
  fallen: { name: string; by: string }[] = [];
  ev: Ev[] = [];
  /** Whether Auto had a hand in this fight. */
  auto = false;
  /** Resonance, see HUM. */
  hum = 0;
  /** The stray that was bound in this fight. */
  got: Unit | null = null;
  counts = { perfects: 0, parries: 0, reactions: 0, breaks: 0 };
  /** What `debrief` looks at: strikes, those that hit a weakness or were resisted, wards, those that were missed, and single blows nobody stepped in front of. */
  log = { hits: 0, weak: 0, dull: 0, wards: 0, missed: 0, blows: 0, open: 0, law: 0, lawOf: 0, worn: 0, lost: 0 };
  /** What each of yours did, by uid. */
  did: Record<number, Deed> = {};
  readonly waves: Foe[][];
  readonly tower: number;
  readonly hold: number;
  readonly yard: 'calm' | 'spar' | null;
  readonly vows: readonly VowId[];
  readonly twists: readonly TwistId[];
  readonly hit: number;
  readonly body: number;
  readonly graze: number;
  /** On Hard: those that fell this round and will stand up again. */
  down: Unit[] = [];
  private r: () => number;
  private carry = 0;
  private queue: Unit[] = [];
  private parried = false;
  /** Whether the oar has been used, see olddays.ts. */
  private raft = false;
  // What the laws of the bosses remember. Creatures by uid, 0 for nobody.
  /** Whom the wind carries. */
  wind = 0;
  /** Who acted last this round, and who is silent because of the round before. */
  last = 0;
  silent = 0;
  /** The opponent in the duel. */
  rival = 0;
  /** Whether the wounds of this round stay open, and how deep they are. */
  sealed = false;
  private wound = 0;
  /** Whether the toll was paid when the turn ended. */
  paid = false;

  constructor(x: Setup) {
    this.heroes = x.heroes;
    this.waves = x.waves;
    this.vows = x.vows ?? [];
    this.twists = x.twists ?? [];
    this.hit = x.hit ?? (this.hard ? HARD.hit : 1);
    this.body = x.body ?? 1;
    this.graze = x.graze ?? (this.hard ? HARD.graze : 0);
    this.flasks = this.vows.includes('dry') ? 0 : x.flasks;
    this.tower = x.tower ?? 0;
    this.hold = x.hold ?? 0;
    this.yard = x.yard ?? null;
    this.r = x.rnd ?? Math.random;
    this.focusMax = FOCUS_MAX + Math.max(0, ...x.heroes.map((h) => h.mods.focusMax ?? 0));
    this.nextWave();
    this.startRound();
    this.focus = Math.min(this.focusMax, this.focus + Math.max(0, ...x.heroes.map((h) => h.mods.focus ?? 0)));
  }
  unit(id: number): Unit | undefined {
    return this.heroes.find((h) => h.uid === id) ?? this.foes.find((f) => f.uid === id);
  }
  get live(): Unit[] {
    return this.heroes.filter((h) => h.hp > 0);
  }
  get up(): Unit[] {
    return this.foes.filter((f) => f.hp > 0);
  }
  take(): Ev[] {
    const e = this.ev;
    this.ev = [];
    return e;
  }

  get hard(): boolean {
    return this.twists.length > 0;
  }
  /** Does this creature act for the second round in a row, in heavy air? `used` is what it did in the round before. */
  weary(h: Unit, used = h.used): boolean {
    return used >= 0 && this.twists.includes('air');
  }
  /** Does the bell toll this round? */
  get tolls(): boolean {
    return this.twists.includes('third') && this.round % HARD.bell === 0;
  }
  /** What the i-th hit of a blow weighs: an echo is lighter. */
  private weight(it: Intent, i: number): number {
    return i >= INTENT[it].hits ? HARD.echo : 1;
  }
  /** The boss, if there is one. */
  get judge(): Unit | undefined {
    return this.foes.find((f) => f.law && f.hp > 0);
  }
  /** The law that works right now. */
  get law(): Law | null {
    const b = this.judge;
    return !b ? null : b.law === 'lessons' ? LESSONS[(this.round - 1) % LESSONS.length] : b.law;
  }
  get flood(): boolean {
    return this.law === 'tides' && this.round % LAWS.tide === 0;
  }
  /** What the law makes of a strike on the boss. `used` is the move this creature made before this one. */
  bent(h: Unit, f: Unit, i: number, used = h.used): number {
    if (!f.law) return 1;
    switch (this.law) {
      case 'tides': return this.flood ? LAWS.flood : LAWS.ebb;
      case 'wind': return this.wind === h.uid ? LAWS.tail : LAWS.head;
      case 'names': return used === i ? LAWS.again : 1;
      // Decided when the move begins; before that it is a promise on the button.
      case 'quiet': return this.closing(h) ? LAWS.word : 1;
      case 'choir': return this.up.length > 1 ? LAWS.choir : 1;
      case 'hand': return this.holds(h) || this.freed === h.uid ? LAWS.freed : 1;
      default: return 1;
    }
  }
  /** Whom Averil has by the hand this round, and who has just been pulled loose. */
  held: number[] = [];
  private freed = 0;
  /** Held: nothing can hurt it, and it does nothing by itself. */
  holds(h: Unit): boolean {
    return this.law === 'hand' && this.held.includes(h.uid);
  }
  /** What a move costs right now. */
  price(h: Unit, i: number): number {
    return (i === 2 ? 0 : this.moveOf(h, i).cost) + (this.holds(h) ? LAWS.loose : 0);
  }
  /** Has everyone else acted who still could? */
  private closing(h: Unit): boolean {
    return this.live.length > 1 && this.live.every((x) => x === h || x.acted || this.mute(x));
  }
  /** For the lesson after a defeat: did the law just work against the player? */
  private judged(bad: boolean): void {
    this.log.lawOf++;
    if (bad) this.log.law++;
  }
  private nextWave(): void {
    this.wave++;
    this.down = [];
    this.foes = this.waves[this.wave].map((f) => this.sworn(foeUnit(f, this.r)));
    this.ev.push({ k: 'wave', n: this.wave });
  }
  private sworn(f: Unit): Unit {
    const v = this.vows;
    f.atk *= this.hit * (this.hard && f.rank === 2 ? HARD.boss : 1);
    f.hp = f.max *= this.body;
    if (v.includes('open')) f.atk *= VOW_K.hit;
    if (v.includes('long')) f.hp = f.max *= VOW_K.hp;
    if (v.includes('wary')) f.guard = f.guardMax = Math.ceil(f.guardMax * VOW_K.guard);
    return f;
  }
  private startRound(): void {
    this.round++;
    if (this.hold && this.round > this.hold) { this.phase = 'won'; this.ev.push({ k: 'end', won: true }); return; }
    if (this.round > 1) this.stir(this.hum * (HUM.fade - 1));
    this.cover = null;
    this.phase = 'player';
    this.focus = Math.min(this.focusMax, this.carry + Math.max(1, this.heroes.length - (this.vows.includes('breath') ? 1 : 0)));
    this.carry = 0;
    for (const h of this.heroes) { if (!h.acted) h.used = -1; h.acted = false; h.cool = Math.max(0, h.cool - 1); }
    this.silent = this.rival = this.wound = this.freed = 0;
    const had = this.held;
    this.held = [];
    this.sealed = this.paid = false;
    const boss = this.judge, law = this.law, live = this.live;
    if (boss && law === 'stoke' && this.round > 1 && !boss.broken) boss.count = Math.min(LAWS.flames, boss.count + LAWS.heat);
    if (law === 'wind') { const next = live.filter((h) => h.uid !== this.wind || live.length < 2); this.wind = next[Math.floor(this.r() * next.length)]?.uid ?? 0; }
    if (law === 'quiet' && live.length > 1) this.silent = live.find((h) => h.uid === this.last)?.uid ?? 0;
    // Never the only one left, and never the same one twice if there is another.
    if (boss && law === 'hand' && live.length > 1) for (let n = boss.hp < boss.max * LAWS.both && live.length > 2 ? 2 : 1; n > 0; n--) {
      const free = live.filter((h) => !this.held.includes(h.uid)), other = free.filter((h) => !had.includes(h.uid)), from = other.length ? other : free;
      this.held = [...this.held, from[Math.floor(this.r() * from.length)].uid];
    }
    this.last = 0;
    if (this.yard) for (const x of [...this.heroes, ...this.foes]) { x.hp = x.max; x.shield = 0; }
    if (this.down.length && this.up.length) {
      const back = this.down.map((u): Unit => ({ ...u, uid: uid++, hp: u.max * HARD.rise, shield: 0, guard: u.guardMax, broken: 0, bare: 0, mark: null, burnDmg: 0, st: { burn: 0, weak: 0, expose: 0, regen: 0, taunt: 0 }, struck: false, rose: true }));
      this.foes = [...this.up, ...back];
      for (const u of back) { this.ev.push({ k: 'summon', u: u.uid }); this.say(u, 'It stands up again', '#dfe9ff'); }
    }
    this.down = [];
    for (const f of this.up) {
      // Nobody wins by waiting: long fights turn against you.
      if (this.round > PATIENCE && !this.yard) { f.atk *= 1.12; if (this.round === PATIENCE + 1) this.say(f, 'Restless!', '#ff7b72'); }
      this.plan(f);
    }
    this.ev.push({ k: 'round', n: this.round });
  }
  /** Think again about the next attack, after a lesson has given this Wraith another habit. */
  replan(f: Unit): void {
    this.plan(f);
  }
  private plan(f: Unit): void {
    if (f.broken === 2 || this.yard === 'calm') {
      f.intent = null;
      return;
    }
    let it = f.pattern[f.step % f.pattern.length];
    if (it === 'mend' && this.up.every((x) => x.hp > x.max * 0.95)) it = 'hit';
    if (it === 'summon' && this.up.length > 2) it = 'heavy';
    if (it === 'wall' && this.up.length === 1 && f.rank === 0) it = 'heavy';
    f.intent = it;
    const n = INTENT[it].hits;
    f.wards = Array.from({ length: n }, () => (f.el === 'hollow' ? WARDS[Math.floor(this.r() * 4)] : f.rank > 0 && this.r() < 0.35 ? WARDS[Math.floor(this.r() * 4)] : f.el));
    if (n && this.twists.includes('echo')) { const other = WARDS.filter((w) => w !== f.wards[n - 1]); f.wards.push(other[Math.floor(this.r() * other.length)]); }
    const live = this.live.filter((h) => !this.holds(h));
    f.aim = live.length ? live[Math.floor(this.r() * live.length)].uid : 0;
  }
  /** Attack of a Wraith with a leader next to it and the law of a boss counted in. */
  might(f: Unit): number {
    const law = f.law && this.law, k = law === 'stoke' ? 1 + LAWS.flame * f.count : law === 'toll' ? ((this.phase === 'player' ? this.focus >= 1 : this.paid) ? LAWS.paid : LAWS.owed) : 1;
    return f.atk * k * (this.tolls ? HARD.toll : 1) * (this.up.some((x) => x !== f && this.has(x, 'leader')) ? 1.5 : 1);
  }
  /**
   * Who steps in front of which blow. Creatures that held back while others acted cover for the rest, and share the work:
   * every blow goes to the one that would have most health left after it.
   */
  private covers(): Map<number, number> {
    const out = new Map<number, number>(), live = this.live.filter((h) => !this.holds(h)), wait = live.filter((h) => !h.acted);
    if (!RULES.guard || !wait.length || wait.length === live.length) return out;
    const left = new Map(wait.map((h) => [h.uid, h.hp + h.shield]));
    for (const f of this.up) {
      if (!f.intent || f.broken === 2 || f.spent || INTENT[f.intent].all || !f.wards.length || (f.law && this.duellist)) continue;
      const after = (h: Unit): number => left.get(h.uid)! - this.toll(f, h);
      const h = wait.reduce((a, x) => (after(x) / x.max > after(a) / a.max ? x : a));
      left.set(h.uid, after(h));
      out.set(f.uid, h.uid);
    }
    return out;
  }
  /** What was promised at the end of the player's turn still holds when the blows fall. */
  private cover: Map<number, number> | null = null;
  guardOf(f: Unit): Unit | null {
    const id = (this.cover ?? this.covers()).get(f.uid);
    return this.live.find((h) => h.uid === id) ?? null;
  }
  /** The damage of the announced blow of a Wraith on a creature that misses every ward. */
  private toll(f: Unit, t: Unit): number {
    if (!f.intent || this.holds(t)) return 0;
    let v = 0;
    const it = f.intent;
    f.wards.forEach((w, i) => { v += this.might(f) * INTENT[it].pow * this.weight(it, i) * this.brace(t, w); });
    return v * (f.st.weak ? 0.7 : 1) * (t.st.expose ? 1.25 : 1) * (1 - Math.min(0.6, t.mods.armor ?? 0));
  }
  /** How well a creature takes a blow of this element, whatever the timing. */
  brace(t: Unit, ward: Ward): number {
    return (t.el === ward ? RULES.resist : t.el !== 'hollow' && FEARS[t.el] === ward ? RULES.fear : 1) * (t.acted ? 1 : RULES.hold);
  }
  /** What all announced blows together would cost this creature if every ward were missed. */
  forecast(t: Unit): number {
    return Math.max(0, this.up.reduce((v, f) => v + (f.intent && f.broken !== 2 && !f.spent && (INTENT[f.intent].all || this.aimOf(f) === t) ? this.toll(f, t) : 0), 0) - t.shield);
  }
  /** The opponent of the boss, once somebody has struck it this round. */
  private get duellist(): Unit | undefined {
    return this.law === 'duel' ? this.live.find((h) => h.uid === this.rival) : undefined;
  }
  /** Whom a Wraith will really hit: taunts, guards and fainted creatures change that. */
  aimOf(f: Unit): Unit | null {
    if (!f.intent || INTENT[f.intent].hits === 0 || INTENT[f.intent].all) return null;
    return (f.law ? this.duellist : undefined) ?? this.live.find((h) => h.st.taunt > 0) ?? this.guardOf(f) ?? this.live.find((h) => h.uid === f.aim && !this.holds(h)) ?? this.live.find((h) => !this.holds(h)) ?? this.live[0] ?? null;
  }

  // ------------------------------------------------------------ the player's turn
  moveOf(h: Unit, i: number): Move {
    return h.moves[i];
  }
  canUse(h: Unit, i: number): boolean {
    if (this.phase !== 'player' || h.hp <= 0 || h.acted || this.mute(h)) return false;
    if (i === 3 && (h.cool > 0 || (this.moveOf(h, 3).fx.some(([k]) => k === 'again') && !this.friend(h)))) return false;
    return this.focus >= this.price(h, i) && (i !== 2 || (h.spirit >= 100 && h.lv >= ULTIMATE_LEVEL));
  }
  /** Silent this round, because it had the last word in the round before. */
  mute(h: Unit): boolean {
    return h.uid === this.silent && this.law === 'quiet';
  }
  get canAct(): boolean {
    return this.phase === 'player' && this.heroes.some((h) => [0, 1, 2, 3].some((i) => this.canUse(h, i)));
  }
  private any(k: Mod): number {
    return Math.max(0, ...this.heroes.map((h) => h.mods[k] ?? 0));
  }
  // ------------------------------------------------------------ binding a stray
  bindable(f: Unit | null | undefined): f is Unit {
    return !!f && this.phase === 'player' && f.stray && f.hp > 0 && f.broken > 0 && f.tries > 0;
  }
  bindNeed(f: Unit): number {
    return Math.max(1, BIND_NEED[SP[f.sp].rarity] - (f.spent ? 1 : 0) - this.any('stray'));
  }
  /** Three rings decide it. Costs nobody their turn. */
  bind(f: Unit, g: Grade[]): boolean {
    if (!this.bindable(f)) return false;
    const score = g.slice(0, 3).reduce((a, x) => a + (x === 'perfect' ? 2 : x === 'good' ? 1 : 0), 0), ok = score >= this.bindNeed(f);
    f.tries--;
    this.ev.push({ k: 'bind', u: f.uid, ok, left: f.tries });
    if (ok) { this.got = f; this.gone(f); } else if (f.tries <= 0) this.flee(f);
    this.check();
    return ok;
  }
  private gone(f: Unit): void {
    f.hp = 0;
    f.intent = null;
    this.foes = this.foes.filter((x) => x !== f);
  }
  private flee(f: Unit): void {
    this.ev.push({ k: 'flee', u: f.uid });
    this.gone(f);
  }
  /** Who gets to act again: the chosen creature, or else the strongest that already acted. */
  private friend(h: Unit, t: Unit | null = null): Unit | null {
    const done = this.live.filter((x) => x !== h && x.acted);
    return done.find((x) => x === t) ?? done.reduce<Unit | null>((a, x) => (!a || x.atk > a.atk ? x : a), null);
  }
  /** Is this trait working right now? A broken or stripped Wraith has none. */
  has(f: Unit, q: Trait): boolean {
    return f.trait === q && !f.broken && f.bare <= 0;
  }
  /** How a trait changes the damage of a move. */
  resist(f: Unit, i: number): number {
    return (this.has(f, 'plated') && (i === 0 || i === 3)) || (this.has(f, 'nimble') && (i === 1 || i === 2)) || this.has(f, 'veiled') ? RULES.trait : 1;
  }
  /** What a creature has built up adds to this move. */
  surge(h: Unit, i: number): number {
    const role = SP[h.sp].role, mv = this.moveOf(h, i), on = role === 'Guardian' ? mv.pow > 0 : role === 'Mender' ? mv.fx.some(([k]) => k === 'heal' || k === 'shield') : (i === 1 || i === 2) && mv.pow > 0;
    return on ? 1 + h.flow * FLOW[role].k : 1;
  }
  targetsOf(h: Unit, i: number, t: Unit | null): Unit[] {
    const mv = this.moveOf(h, i);
    if (mv.fx.some(([k]) => k === 'again')) { const x = this.friend(h, t); return x ? [x] : []; }
    if (mv.aim === 'foes') return this.up;
    if (mv.aim === 'team') return this.live;
    if (mv.aim === 'self') return [h];
    if (mv.aim === 'ally') return [t?.hero && t.hp > 0 ? t : this.live.reduce((a, x) => (x.hp / x.max < a.hp / a.max ? x : a))];
    return [t && !t.hero && t.hp > 0 ? t : this.up[0]].filter(Boolean);
  }
  /** Rough outcome of a move on one foe, for the hint above its head. */
  preview(h: Unit, i: number, f: Unit): { dmg: number; react: Reaction | null; weak: boolean; breaks: boolean; kills: boolean; half: boolean } {
    const mv = this.moveOf(h, i), react = reactionOf(f.mark, h.el), weak = this.isWeak(h.el, f), rk = 1 + (h.mods.react ?? 0);
    const boom = react === 'blast' ? 1 : react === 'collapse' ? 0.8 : react === 'steam' ? 0.5 : 0;
    const res = react && f.trait === 'veiled' ? 1 : this.resist(f, i);
    let dmg = this.damage(h, f, mv.pow * res * this.bent(h, f, i) * (this.weary(h) ? HARD.tired : 1) * this.surge(h, i) * this.bargain(h, i, !!react, !this.last) * (i === 2 ? 1 + (h.mods.ultimate ?? 0) : 1), 'good', 1) * (mv.hits + boom * rk);
    const det = mv.fx.find(([k]) => k === 'detonate');
    if (det && f.st.burn) dmg += f.burnDmg * f.st.burn * det[1];
    const chip = (weak && !(f.law && this.flood) ? mv.hits * (1 + Math.min(2, h.mods.crack ?? 0)) : 0) + (react ? 1 : 0) + (react === 'conduct' ? 1 : 0) + mv.fx.reduce((a, [k, v]) => a + (k === 'break' ? v : 0), 0);
    return { dmg, react, weak, breaks: f.broken === 0 && chip >= f.guard, kills: !f.stray && dmg >= f.hp + f.shield, half: res < 1 };
  }
  /** What a keepsake makes of a strike: something for something. `first` is whether nobody acted before it this round. */
  private bargain(h: Unit, i: number, react: boolean, first: boolean): number {
    const m = h.mods;
    return (m.opener ? (first ? KEEPS.opener : KEEPS.after) : 1) * (m.chorus && !react ? KEEPS.lone : 1) * (m.breath && i !== 2 ? KEEPS.breath : 1);
  }
  private isWeak(el: El, f: Unit): boolean {
    return el === 'hollow' ? f.el !== 'hollow' : f.fears.includes(el);
  }
  private damage(h: Unit, f: Unit, pow: number, g: Grade, rnd: number): number {
    const m = h.mods;
    let k = (g === 'good' && m.strict ? STRIKE.miss : STRIKE[g]) + (g === 'perfect' ? m.perfect ?? 0 : 0);
    k *= h.el === 'hollow' && f.el !== 'hollow' ? RULES.hollow : this.isWeak(h.el, f) ? RULES.weak : h.el === f.el ? RULES.same : 1;
    if (h.el !== 'hollow') k *= 1 + (m[h.el] ?? 0);
    if (f.broken) k *= RULES.broken + (m.broken ?? 0) + (f.law === 'store' ? LAWS.store : 0);
    if (f.st.expose) k *= 1.25;
    if (h.st.weak) k *= 0.7;
    if (f.hp >= f.max * 0.999) k *= 1 + (m.fresh ?? 0);
    if (h.hp < h.max / 2) k *= 1 + (m.low ?? 0);
    if (f.rank) k *= 1 + (m.boss ?? 0);
    return h.atk * pow * k * rnd;
  }
  private cur: { h: Unit; i: number; t: Unit[]; mv: Move; left: number; best: Grade; surge: number; used: number; first: boolean } | null = null;
  /** Pay for a move. Then call `strike` once per hit (once for moves that do no damage). */
  begin(h: Unit, i: number, target: Unit | null): number {
    if (!this.canUse(h, i)) return 0;
    const mv = this.moveOf(h, i);
    const t = this.targetsOf(h, i, target), surge = this.surge(h, i), role = SP[h.sp].role;
    this.focus -= this.price(h, i);
    if (i === 2) h.spirit = 0;
    if (this.holds(h)) { this.held = this.held.filter((x) => x !== h.uid); this.freed = h.uid; this.say(h, 'Loose!', '#ffe98a'); }
    if (i === 3) h.cool = TRICK_REST - Math.min(2, h.mods.quick ?? 0);
    if (surge > 1) h.flow = 0;
    else if (i === 0 && (role === 'Striker' || role === 'Mender')) this.build(h, 1);
    h.acted = true;
    this.cur = { h, i, t, mv, left: mv.hits, best: 'miss', surge, used: h.used, first: !this.last };
    h.used = i;
    this.last = h.uid;
    this.ev.push({ k: 'act', u: h.uid, name: mv.name, ult: i === 2 });
    const boss = this.judge;
    if (boss && mv.pow > 0 && t.includes(boss)) {
      if (this.law === 'duel' && !this.duellist) { this.rival = h.uid; this.say(h, 'The duel is on!', '#ffe98a'); }
    }
    return mv.hits;
  }
  /** Raise or lower the resonance. */
  private stir(v: number): void {
    const was = humTier(this.hum);
    this.hum = Math.max(0, Math.min(100, this.hum + v));
    const now = humTier(this.hum);
    if (now !== was) this.ev.push({ k: 'hum', tier: now, up: now > was });
  }
  strike(g: Grade): void {
    const c = this.cur;
    if (!c) return;
    const { h, mv, i } = c;
    if (g !== 'good') this.stir((g === 'perfect' ? HUM.strike : HUM.miss) / mv.hits);
    if (g === 'perfect') {
      this.counts.perfects++;
      if (h.mods.echo && this.counts.perfects % 3 === 0) this.addFocus(1);
      this.gain(h, 6);
      c.best = 'perfect';
    } else if (g === 'good' && c.best === 'miss') c.best = 'good';
    if (mv.pow > 0) {
      const first = c.left === mv.hits;
      let list = c.t.filter((x) => x.hp > 0);
      if (!list.length && mv.aim === 'foe' && this.up.length) list = c.t = [this.up[0]];
      const ult = i === 2 ? 1 + (h.mods.ultimate ?? 0) : 1;
      for (const f of list) this.hitFoe(h, f, mv.pow * ult * c.surge, g, first, i);
    }
    c.left--;
    if (c.left <= 0) this.finish();
  }
  private finish(): void {
    const c = this.cur!;
    this.cur = null;
    const k = (c.best === 'perfect' ? 1.3 : 1) * (SP[c.h.sp].role === 'Mender' ? c.surge : 1);
    for (const f of c.mv.fx) this.apply(c.h, f, c.t, k, c.mv.pow > 0);
    if (c.i !== 2) this.gain(c.h, 16 + 8 * c.mv.cost);
    const boss = this.judge;
    if (boss && this.law === 'thorns' && c.mv.pow > 0 && c.t.includes(boss)) {
      this.judged(pricks(c.i));
      if (pricks(c.i)) this.tick(c.h, c.h.max * LAWS.thorn, 'spikes');
    }
    this.check();
  }
  private hitFoe(h: Unit, f: Unit, pow: number, g: Grade, first: boolean, i: number): void {
    // A reaction on its neighbour may have finished it a moment ago.
    if (f.hp <= 0) return;
    const weak = this.isWeak(h.el, f);
    const react = first ? reactionOf(f.mark, h.el) : null;
    if (react && this.has(f, 'veiled')) { f.trait = null; this.say(f, 'Veil torn!', TRAIT.veiled.color); }
    this.log.hits++;
    if (this.resist(f, i) < 1 || h.el === f.el) { this.log.dull++; this.stir(HUM.dull / (this.cur?.mv.hits ?? 1)); }
    else if (weak) this.log.weak++;
    const law = f.law ? this.law : null, bent = this.bent(h, f, i, this.cur?.used);
    if (bent !== 1 || law === 'names' || law === 'tides') this.judged(bent < 1);
    if (law === 'regrow') this.judged(!this.sealed && !react);
    let dmg = this.damage(h, f, pow * this.resist(f, i) * bent * (this.weary(h, this.cur?.used) ? HARD.tired : 1) * this.bargain(h, i, !!react, !!this.cur?.first), g, 0.95 + this.r() * 0.1);
    if (g !== 'perfect' && first && this.has(f, 'spiked')) this.tick(h, h.max * 0.09, 'spikes');
    const rk = 1 + (h.mods.react ?? 0);
    if (react === 'blast') dmg *= 1 + rk;
    if (react === 'collapse') dmg *= 1 + 0.8 * rk;
    if (react === 'steam') dmg *= 1 + 0.5 * rk;
    if (law === 'regrow' && react && !this.sealed) { this.sealed = true; this.say(f, 'Wounds stay open', '#9ff0d8'); }
    this.hurtFoe(h, f, dmg, g, weak);
    if (law === 'stoke' && weak && first && f.count > 0) { f.count--; this.say(f, 'A flame goes out', '#9fe4ff'); }
    if (law === 'bell' && h.el !== 'hollow' && f.intent && f.hp > 0) f.wards = f.wards.map(() => h.el as Ward);
    if (weak && !(f.law && this.flood)) this.crack(f, 1 + Math.min(2, h.mods.crack ?? 0));
    if (react) {
      f.mark = null;
      this.counts.reactions++;
      this.stir(HUM.react);
      for (const x of this.live) if (SP[x.sp].role === 'Caster') this.build(x, 1);
      this.ev.push({ k: 'react', u: f.uid, r: react });
      this.crack(f, 1);
      if (react === 'steam') this.give(f, 'weak', 2);
      if (react === 'collapse') this.give(f, 'expose', 2);
      if (react === 'wildfire') for (const x of this.up) this.burn(h, x, 2);
      if (react === 'renewal') for (const x of this.live) this.heal(x, x.max * 0.1 * rk, h);
      if (react === 'quicken') this.addFocus(1);
      if (react === 'conduct') for (const x of this.up) { this.tick(x, h.atk * 0.5 * rk, 'shock', h); this.crack(x, 1); }
    } else if (h.el !== 'hollow' && f.hp > 0) f.mark = h.el;
    if (h.mods.leech) this.heal(h, Math.min(dmg, f.max) * h.mods.leech, null, h);
  }
  private hurtFoe(h: Unit, f: Unit, dmg: number, grade: Grade, weak: boolean): void {
    const shielded = f.shield > 0;
    this.ev.push({ k: 'hit', u: f.uid, from: h.uid, dmg, grade, weak, el: h.el, shielded });
    this.lose(f, dmg, '', h);
  }
  /** Remember who did it, if it was one of yours. */
  private credit(u: Unit | undefined, what: keyof Deed, v: number): void {
    if (u?.hero && v > 0) (this.did[u.uid] ??= { dealt: 0, healed: 0, held: 0 })[what] += v;
  }
  /** `by` says what it was, for whoever falls to it. */
  private lose(u: Unit, dmg: number, by = '', from?: Unit): void {
    if (u.hp <= 0) return;
    if (dmg > 0) u.struck = true;
    const s = Math.min(u.shield, dmg);
    if (u.hero) { if (s > 0) this.credit(this.unit(u.shieldBy ?? 0), 'held', s); this.log.lost += Math.min(u.hp, dmg - s); }
    else this.credit(from, 'dealt', Math.min(dmg, u.hp + s));
    u.shield -= s;
    u.hp -= dmg - s;
    if (u.law && !this.sealed) this.wound += dmg - s;
    if (u.hp > 0 && u.next && u.hp < u.max / 2) { u.trait = u.next; u.next = null; u.bare = 0; this.say(u, `Now ${TRAIT[u.trait].name}!`, TRAIT[u.trait].color); }
    if (u.hp > 0) return;
    if (this.yard && !u.stray) { u.hp = 1; return; }
    if (u.stray) {
      // It gives out, but does not fall. One round to bind it, then it slips away.
      u.hp = 1;
      if (!u.spent) { u.spent = true; u.guard = 0; u.broken = 2; u.intent = null; u.wards = []; this.say(u, 'Exhausted!', '#9ff0d8'); }
      return;
    }
    if (u.hero && (u.lives > 0 || (u.mods.raft && !this.raft))) {
      if (u.lives > 0) u.lives--; else this.raft = true;
      u.hp = 1;
      this.ev.push({ k: 'survive', u: u.uid });
      return;
    }
    u.hp = 0;
    u.shield = 0;
    if (u.hero) { this.fainted++; this.fallen.push({ name: u.name, by }); }
    this.stir(u.hero ? HUM.faint : HUM.kill);
    this.ev.push({ k: 'faint', u: u.uid });
    if (u.hero) return;
    if (this.twists.includes('kin') && !u.rose && !u.law) this.down.push(u);
    for (const x of this.up) if (this.has(x, 'vengeful')) { x.atk *= 1.6; this.say(x, 'Furious!', TRAIT.vengeful.color); }
    if (this.has(u, 'volatile')) for (const x of this.up) this.tick(x, u.max * 0.55, 'blast');
    const boss = this.judge;
    if (boss && this.law === 'choir') { this.say(boss, 'Out of tune!', '#dfe9ff'); this.crack(boss, LAWS.tune); }
  }
  private say(u: Unit, text: string, color: string): void {
    this.ev.push({ k: 'say', u: u.uid, text, color });
  }
  private build(h: Unit, n: number): void {
    h.flow = Math.min(FLOW_MAX, h.flow + n);
  }
  private tick(u: Unit, dmg: number, why: 'burn' | 'thorns' | 'shock' | 'tower' | 'blast' | 'spikes', from = why === 'burn' ? this.unit(u.burnBy ?? 0) : undefined): void {
    if (u.hp <= 0) return;
    this.ev.push({ k: 'tick', u: u.uid, dmg, why });
    this.lose(u, dmg, why === 'burn' ? 'burning' : why, from);
  }
  private crack(f: Unit, n: number): void {
    if (f.hp <= 0 || f.broken || n <= 0) return;
    f.guard = Math.max(0, f.guard - n);
    this.ev.push({ k: 'guard', u: f.uid });
    if (f.guard > 0) return;
    f.broken = 2;
    if (f.law === 'stoke') f.count = 0;
    if (f.law === 'regrow') this.sealed = true;
    // A broken Wraith forgets what it was preparing.
    const it = f.pattern[f.step % f.pattern.length];
    f.step += it === 'charge' ? 2 : 1;
    f.intent = null;
    this.counts.breaks++;
    this.stir(HUM.break);
    this.ev.push({ k: 'break', u: f.uid });
    if (this.any('domino')) for (const x of this.up) if (x !== f) this.crack(x, 1);
  }
  private give(u: Unit, st: Status, n: number): void {
    if (u.hp <= 0) return;
    u.st[st] = Math.max(u.st[st], n);
    this.ev.push({ k: 'status', u: u.uid, s: st });
  }
  private burn(h: Unit, f: Unit, n: number): void {
    if (f.hp <= 0) return;
    f.burnDmg = Math.max(f.st.burn ? f.burnDmg : 0, h.atk * 0.3 * (1 + (h.mods.burn ?? 0)));
    f.burnBy = h.uid;
    this.give(f, 'burn', n);
  }
  private get balm(): number {
    return this.vows.includes('dry') ? VOW_K.heal : 1;
  }
  /** Give a shield, unless there is a better one already. `by`: nobody, if it comes from the whole team. */
  private wall(u: Unit, v: number, by?: Unit): void {
    if (v > u.shield) { u.shield = v; u.shieldBy = by?.uid; }
    this.ev.push({ k: 'shield', u: u.uid });
  }
  private heal(u: Unit, v: number, by: Unit | null, thanks: Unit | undefined = by ?? undefined): void {
    if (u.hp <= 0) return;
    const x = Math.min(u.max - u.hp, v * (1 + (by?.mods.heal ?? 0)) * (u.hero ? this.balm : 1));
    if (x < 0.5) return;
    u.hp += x;
    if (u.hero) this.credit(thanks, 'healed', x);
    this.ev.push({ k: 'heal', u: u.uid, v: x });
  }
  private addFocus(v: number): void {
    this.focus = Math.min(this.focusMax, this.focus + v);
    this.ev.push({ k: 'focus', v });
  }
  private gain(h: Unit, v: number): void {
    if (h.lv >= ULTIMATE_LEVEL && h.hp > 0) h.spirit = Math.min(100, h.spirit + v * (1 + (h.mods.spirit ?? 0)));
  }
  private apply(h: Unit, [k, v]: Fx, targets: Unit[], q: number, attack: boolean): void {
    // Helpful effects of an attack go to the whole team.
    const allies = attack ? this.live : targets.filter((t) => t.hero && t.hp > 0);
    const foes = targets.filter((t) => !t.hero && t.hp > 0);
    switch (k) {
      case 'burn': for (const f of foes) this.burn(h, f, v); break;
      case 'weak': case 'expose': for (const f of foes) this.give(f, k, v); break;
      case 'break': for (const f of foes) this.crack(f, v); break;
      case 'regen': for (const a of allies) { this.give(a, 'regen', v); a.regenBy = h.uid; } break;
      case 'taunt': this.give(h, 'taunt', v); break;
      case 'shield': for (const a of allies) this.wall(a, a.max * v * q * RULES.shield * (1 + (h.mods.heal ?? 0)) * this.balm, h); break;
      case 'heal': for (const a of allies) this.heal(a, a.max * v * q * RULES.heal, h); break;
      case 'leech': this.heal(h, h.max * v, h); break;
      case 'focus': this.addFocus(v); break;
      case 'spirit': for (const a of this.live) if (a !== h) this.gain(a, v * q); break;
      case 'detonate': for (const f of foes) if (f.st.burn > 0) { const d = f.burnDmg * f.st.burn * v; f.st.burn = 0; this.tick(f, d, 'blast', h); } break;
      case 'strip': for (const f of foes) if (f.trait) { f.bare = Math.max(f.bare, v); this.say(f, 'Stripped!', '#ffffff'); } break;
      case 'stagger': for (const f of foes) {
        // Bosses only stumble.
        if (f.rank === 2) this.give(f, 'weak', 1);
        else if (f.intent) { f.intent = null; f.wards = []; this.say(f, 'Staggered!', '#dfe9ff'); }
      } break;
      case 'again': for (const a of allies) { a.acted = false; this.say(a, 'Again!', '#ffe98a'); } break;
      case 'flow': this.build(h, v); break;
      case 'cleanse': for (const a of allies) a.st.burn = a.st.weak = a.st.expose = 0; break;
    }
  }
  flask(t: Unit): boolean {
    if (this.phase !== 'player' || this.flasks < 1 || t.hp >= t.max || !t.hero) return false;
    this.flasks--;
    if (t.hp <= 0) {
      t.hp = 1;
      t.acted = true;
    }
    this.heal(t, t.max * 0.4, null);
    t.st.burn = 0;
    return true;
  }
  /** After each move: is the wave or the fight over? */
  private check(): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    if (!this.live.length) {
      this.phase = 'lost';
      this.ev.push({ k: 'end', won: false });
    } else if (!this.up.length) {
      if (this.wave + 1 >= this.waves.length) {
        this.phase = 'won';
        this.ev.push({ k: 'end', won: true });
        return;
      }
      this.queue = [];
      this.carry = Math.min(2, this.phase === 'player' ? this.focus : this.carry);
      this.nextWave();
      this.startRound();
    }
  }

  // ------------------------------------------------------------ the Wraiths' turn
  endTurn(): void {
    if (this.phase !== 'player') return;
    this.cover = this.covers();
    const boss = this.judge, law = this.law;
    if (boss && law) {
      if (law === 'toll' && boss.broken !== 2) { this.paid = this.focus >= 1; if (this.paid) this.focus--; this.judged(!this.paid); }
      if (this.flood) for (const h of this.live) if (!h.acted) { this.gain(h, LAWS.float); this.say(h, `+${LAWS.float} spirit`, '#9fe4ff'); }
      if (law === 'stoke') this.judged(boss.count > 2);
      if (law === 'hand') this.judged(this.held.length > 0 && this.focus >= LAWS.loose + 1);
      if (law === 'store' && !boss.broken) { this.judged(boss.guard < boss.guardMax); boss.guard = boss.guardMax; this.ev.push({ k: 'guard', u: boss.uid }); }
    }
    this.phase = 'enemy';
    this.carry = Math.min(2, this.focus);
    this.focus = 0;
    if (this.tower > 0 && this.up.length) {
      const f = this.up[Math.floor(this.r() * this.up.length)];
      this.tick(f, (this.heroes.reduce((a, h) => a + h.atk, 0) / this.heroes.length) * (0.4 + 0.12 * this.tower), 'tower');
    }
    for (const f of this.foes) if (f.st.burn > 0 && f.hp > 0) { this.tick(f, f.burnDmg, 'burn'); if (!this.any('everburn')) f.st.burn--; }
    this.queue = this.up.slice();
    this.check();
  }
  blow: Blow | null = null;
  /** The next Wraith acts. Returns a blow to defend against, 'quiet' for anything else, or null when their turn is over. */
  next(): Blow | 'quiet' | null {
    if (this.phase !== 'enemy') return null;
    const f = this.queue.shift();
    if (!f) {
      this.endEnemy();
      return null;
    }
    if (f.hp <= 0) return 'quiet';
    if (f.broken === 2) {
      // In the yard a stray waits until you have bound it.
      if (!this.yard || !f.stray) f.broken = 1;
      this.ev.push({ k: 'skip', u: f.uid });
      return 'quiet';
    }
    if (f.spent) {
      this.flee(f);
      this.check();
      return 'quiet';
    }
    if (f.broken === 1) {
      f.broken = 0;
      f.guard = f.guardMax;
    }
    const it = f.intent;
    if (!it) return 'quiet';
    f.step++;
    this.ev.push({ k: 'act', u: f.uid, name: INTENT[it].name, ult: it === 'nova' });
    if (it === 'mend') {
      const t = this.up.reduce((a, x) => (x.hp / x.max < a.hp / a.max ? x : a));
      this.heal(t, t.max * (t.rank === 2 ? 0.08 : 0.25), null);
    } else if (it === 'wall') {
      for (const x of this.up) this.wall(x, x.max * (x.rank ? 0.08 : 0.2));
    } else if (it === 'summon') {
      const n = this.sworn(foeUnit({ sp: f.calls ?? f.sp, lv: f.lv, rank: 0, night: f.skin === 'night' }, this.r));
      if (f.law === 'choir') n.hp = n.max *= LAWS.singer;
      this.foes = [...this.up, n];
      this.ev.push({ k: 'summon', u: n.uid });
    }
    const d = INTENT[it];
    if (!d.hits) return 'quiet';
    const one = this.aimOf(f);
    const targets = d.all ? this.live : one ? [one] : [];
    this.parried = false;
    this.blow = { by: f, intent: it, hits: f.wards.map((ward) => ({ ward, targets })) };
    if (f.law && (this.law === 'bell' || (this.law === 'duel' && !d.all))) this.judged(targets.some((t) => t.el !== 'hollow' && FEARS[t.el] === f.wards[0]));
    return this.blow;
  }
  /** Resolve hit i of the current blow. */
  land(i: number, g: Grade): void {
    const b = this.blow;
    if (!b || !b.hits[i]) return;
    const f = b.by, { ward, targets } = b.hits[i];
    const d = INTENT[b.intent];
    if (g === 'perfect') this.counts.parries++;
    this.log.wards++;
    if (g === 'miss') this.log.missed++;
    if (g !== 'good') this.stir((g === 'perfect' ? HUM.ward : HUM.open) / b.hits.length);
    if (i === 0 && !d.all) { this.log.blows++; if (targets[0]?.acted) this.log.open++; }
    for (const t of targets) {
      if (t.hp <= 0 || this.holds(t)) continue;
      this.ev.push({ k: 'block', u: t.uid, grade: g, el: ward, hard: keenOf(b.intent, i) < 1 });
      if (i === 0 && SP[t.sp].role === 'Guardian') this.build(t, 1);
      const through = g === 'perfect' ? this.graze : BLOCK[g], by = `${i >= d.hits ? 'the echo of ' : ''}${b.intent === 'hit' ? 'an attack' : `a ${d.name}`}`;
      if (through > 0) {
        let dmg = this.might(f) * d.pow * this.weight(b.intent, i) * through * (0.94 + this.r() * 0.12) * (1 - Math.min(0.6, t.mods.armor ?? 0));
        if (f.st.weak) dmg *= 0.7;
        if (t.st.expose) dmg *= 1.25;
        // Whoever steps in for somebody else keeps the whole blow off them, and whoever waits keeps off what waiting saves.
        const spared = d.all ? undefined : this.live.find((x) => x.uid === f.aim && x !== t);
        this.credit(t, 'held', Math.min((spared ?? t).max, spared ? dmg * this.brace(spared, ward) : dmg * Math.max(0, 1 - this.brace(t, ward))));
        dmg *= this.brace(t, ward);
        // A scratch never ends anybody: whoever wards perfectly stays on their feet.
        if (g === 'perfect') dmg = Math.min(dmg, t.shield + t.hp - 1);
        if (g !== 'miss') this.log.worn += Math.min(t.hp, Math.max(0, dmg - t.shield));
        // For whoever stands on your side 'perfect' means a scratch, and anything else a real blow.
        this.ev.push({ k: 'hit', u: t.uid, from: f.uid, dmg, grade: g, weak: false, el: ward, shielded: t.shield > 0 });
        this.lose(t, dmg, by);
        if (t.mods.thorns) this.tick(f, dmg * t.mods.thorns, 'thorns', t);
        if (g === 'miss' && b.intent === 'hex') this.give(t, 'weak', 2);
        if (g === 'miss' && b.intent === 'scorch') { t.burnDmg = f.atk * 0.25; this.give(t, 'burn', 2); }
      }
      this.gain(t, g === 'perfect' ? 12 : 6);
      // Whoever stands in the doorway hits back, once per blow.
      if (t.mods.bulwark && !t.acted && !d.all && i === 0 && t.hp > 0 && f.hp > 0 && this.live.some((x) => x.acted)) { const dmg = t.atk * KEEPS.bulwark; this.ev.push({ k: 'counter', u: f.uid, from: t.uid, dmg }); this.lose(f, dmg, '', t); }
    }
    if (g === 'perfect' && f.hp > 0) {
      const t = targets.filter((x) => x.hp > 0).reduce<Unit | null>((a, x) => (!a || x.atk * (1 + (x.mods.counter ?? 0)) > a.atk * (1 + (a.mods.counter ?? 0)) ? x : a), null);
      if (t) {
        const dmg = t.atk * RULES.counter * (1 + (t.mods.counter ?? 0)) * (b.hits.length > 1 ? 0.6 : 1) * (f.broken ? 1.5 : 1) * (f.law && t === this.duellist ? LAWS.riposte : 1);
        this.ev.push({ k: 'counter', u: f.uid, from: t.uid, dmg });
        this.lose(f, dmg, '', t);
        if (!this.parried) {
          this.crack(f, RULES.crack);
          this.carry = Math.min(this.focusMax, this.carry + RULES.focus);
          if (RULES.focus) this.ev.push({ k: 'focus', v: 1 });
          if (this.any('aegis')) for (const x of this.live) this.wall(x, x.max * 0.08);
        }
        this.parried = true;
      }
    }
    if (i === b.hits.length - 1 || !this.live.length || f.hp <= 0) this.blow = null;
    this.check();
  }
  private endEnemy(): void {
    for (const h of this.live) {
      if (h.st.burn > 0) this.tick(h, h.burnDmg, 'burn');
      const back = (h.mods.regen ?? 0) + (h.st.regen > 0 ? 0.08 : 0);
      if (back > 0) this.heal(h, h.max * back, h, h.st.regen > 0 ? this.unit(h.regenBy ?? 0) : h);
    }
    for (const u of [...this.heroes, ...this.foes]) for (const k of Object.keys(u.st) as Status[]) if (u.st[k] > 0 && !(k === 'burn' && !u.hero)) u.st[k]--;
    for (const f of this.foes) f.bare = Math.max(0, f.bare - 1);
    if (this.twists.includes('mend')) for (const f of this.up) {
      if (!f.struck && !f.stray && f.hp < f.max * 0.999) { this.say(f, 'Left alone', '#8fe08a'); this.heal(f, f.max * HARD.back, null); }
      if (!f.struck && !f.broken) f.guard = f.guardMax;
      f.struck = false;
    }
    const boss = this.judge;
    if (boss && this.law === 'regrow' && this.wound > 0) {
      this.say(boss, 'It grows back', '#8fe08a');
      this.heal(boss, this.wound * LAWS.close, null);
    }
    this.check();
    if (this.phase === 'enemy') this.startRound();
  }
}

/** What is left of the moment for a Perfect on the i-th hit of a blow. An echo is an ordinary one. */
export const keenOf = (it: Intent, i: number): number => (i < INTENT[it].hits ? INTENT[it].keen ?? 1 : 1);
/** Out of the share of Perfects somebody usually makes, how many are left on that hit. The others become a Good. Whoever is hardly ever off loses less. */
export const sharp = (perfect: number, it: Intent, i: number): number => { const k = keenOf(it, i); return perfect * (k + (1 - k) * perfect ** 6); };

/** "Ashling and Drippet fell to a Nova, Zephyrkin to burning." */
export function fellTo(list: Fight['fallen']): string {
  const by = [...new Set(list.map((x) => x.by))].map((w) => ({ w, who: [...new Set(list.filter((x) => x.by === w).map((x) => x.name))] }));
  return by.length ? `${by.map(({ w, who }, i) => `${who.length > 1 ? `${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}` : who[0]}${i ? '' : ' fell'} to ${w}`).join(', ')}.` : '';
}

/** What each of yours did in a fight, the most important first and at most two things, measured against what the whole team did or can take. Damage counts for more: it is what most of them are there for. */
export function deeds(f: Fight): { u: Unit; did: { what: keyof Deed; n: number }[] }[] {
  const all = f.heroes.map((u) => f.did[u.uid] ?? { dealt: 0, healed: 0, held: 0 }), hurt = Math.max(1, all.reduce((a, d) => a + d.dealt, 0)), team = Math.max(1, f.heroes.reduce((a, u) => a + u.max, 0));
  return f.heroes.map((u, i) => {
    const d = all[i], share = { dealt: d.dealt / hurt, healed: d.healed / team, held: d.held / team };
    return { u, did: (['dealt', 'healed', 'held'] as const).filter((k) => share[k] > 0.02).sort((a, b) => share[b] * (b === 'dealt' ? 1.5 : 1) - share[a] * (a === 'dealt' ? 1.5 : 1)).slice(0, 2).map((what) => ({ what, n: d[what] })) };
  });
}

/** After a defeat: how close it was, and the one thing that would have helped most. Read from the fight itself, never a guess. */
export function debrief(f: Fight, relaxed = false): { near: string; tip: string } {
  const { hits, weak, dull, wards, missed, blows, open, law, lawOf, worn, lost } = f.log, boss = f.foes.find((x) => x.law), one = (n: number, of: number): string => `${n} of ${of}`;
  const back = Object.values(f.did).reduce((a, d) => a + d.healed + d.held, 0) / Math.max(1, f.heroes.reduce((a, h) => a + h.max, 0));
  const left = f.up.reduce((a, x) => a + x.hp, 0) / Math.max(1, f.foes.reduce((a, x) => a + x.max, 0)), last = f.wave === f.waves.length - 1;
  const count = WARDS.map((w) => [w, f.up.filter((x) => x.fears.includes(w)).length] as const).sort((a, b) => b[1] - a[1]), fear = count[0][1] ? EL_NAME[count[0][0]] : '';
  // How far each part was from good play, on one scale.
  const list: [number, string][] = [
    [wards < 4 ? 0 : (missed / wards - 0.25) * 1.6, `You missed ${one(missed, wards)} wards. Even a Good ward halves a blow.${relaxed ? '' : ' Relaxed timing in Settings gives you more time.'}`],
    [hits < 5 ? 0 : (dull / hits - 0.15) * 1.5, `${one(dull, hits)} strikes were resisted. A red tag on a move means it does little: try another creature, move or target.`],
    [hits < 5 ? 0 : 0.42 - weak / hits, `Only ${one(weak, hits)} strikes hit a weakness.${fear ? ` Whoever is left here fears ${fear}.` : ''} The signs under its health show what it fears.`],
    [!boss?.law || lawOf < 4 ? 0 : (law / lawOf - 0.35) * 1.4, boss?.law ? LAW[boss.law].lost(one(law, lawOf)) : ''],
    [wards < 8 || back > 0.35 ? 0 : (worn / Math.max(1, lost) - 0.45) * 0.7, 'Most of what you lost slipped past wards that were good. Healing, shields and taking turns in front make up for that.'],
    [f.flasks > 0 ? 0.2 : 0, 'You still had a flask. It gives 40% health back, wakes whoever fainted and costs no turn.'],
    [blows < 4 ? 0 : (open / blows - 0.6) * 0.8, `Nobody stood in front for ${one(open, blows)} blows. A creature that waits steps in front and takes less than half.`],
  ];
  const [score, tip] = list.reduce((a, b) => (b[0] > a[0] ? b : a));
  return {
    near: last && left < 0.25 ? `So close: ${Math.max(1, Math.round(left * 100))}% of their health was left.` : last ? 'You reached the last of them.' : `You fell in wave ${f.wave + 1} of ${f.waves.length}.`,
    tip: score > 0.06 ? tip : f.hard ? twistTip(f.twists) : 'You played this well. They are simply stronger: a few levels, a charm or a Proving Yard will do it.',
  };
}

/** What a sensible but uninspired player would do. Used by the Auto button and by the balance tests. */
export function autoPick(f: Fight, allow: (h: Unit, i: number, t: Unit | null) => boolean = () => true): { h: Unit; i: number; t: Unit | null } | null {
  let best: { h: Unit; i: number; t: Unit | null } | null = null, top = 0;
  const live = f.live, hurt = live.reduce((a, h) => a + (1 - h.hp / h.max), 0) / Math.max(1, live.length);
  const danger = f.up.reduce((a, x) => a + (x.intent ? INTENT[x.intent].pow * INTENT[x.intent].hits * x.atk * (INTENT[x.intent].all ? live.length : 1) : 0), 0) / Math.max(1, live.reduce((a, h) => a + h.hp, 0));
  const ready = f.heroes.filter((h) => h.hp > 0 && !h.acted).length;
  for (const h of f.heroes) for (let i = 0; i < 4; i++) {
    if (!f.canUse(h, i) || !allow(h, i, null)) continue;
    const mv = f.moveOf(h, i);
    // Leave focus for the others unless this is clearly better.
    const cost = i === 2 ? 0.4 : mv.cost + (mv.cost > 1 && f.focus < ready + 1 ? 0.35 : 0);
    const threat = (x: Unit): number => (x.intent && x.rank < 2 ? (INTENT[x.intent].pow * INTENT[x.intent].hits * f.might(x) * (INTENT[x.intent].all ? live.length : 1)) / Math.max(1, live.reduce((a, q) => a + q.max, 0) / live.length) : 0) + (x.intent === 'mend' ? 0.3 : x.intent === 'charge' ? 0.8 : 0);
    const again = mv.fx.some(([k]) => k === 'again'), stagger = mv.fx.some(([k]) => k === 'stagger');
    if (again) { const v = f.focus > mv.cost ? 1.3 : 0; if (v > top) { top = v; best = { h, i, t: null }; } continue; }
    if (mv.pow === 0 && mv.aim === 'foe') {
      const x = f.up.reduce((a, q) => (threat(q) > threat(a) ? q : a)), v = threat(x) * 3.2;
      if (v > top) { top = v; best = { h, i, t: x }; }
      continue;
    }
    if (mv.pow === 0) {
      const v = f.surge(h, i) * mv.fx.reduce((a, [k, x]) => a + (k === 'heal' ? x * hurt * 14 * (mv.aim === 'team' ? 1.5 : 0.8) : k === 'shield' ? x * danger * 16 * (mv.aim === 'team' ? 1.2 : 0.6) : k === 'spirit' ? 0.9 : k === 'focus' ? 0.8 : k === 'flow' ? 0.35 * (3 - h.flow) : 0), 0) / Math.max(0.6, cost);
      if (v > top) { top = v; best = { h, i, t: null }; }
      continue;
    }
    const aim = f.up.filter((x) => !x.spent && allow(h, i, x));
    if (!aim.length) continue;
    for (const t of mv.aim === 'foes' ? [aim[0]] : aim) {
      let v = 0;
      for (const x of mv.aim === 'foes' ? aim : [t]) {
        const p = f.preview(h, i, x);
        v += Math.min(p.dmg, x.hp + x.shield) / h.atk + (p.kills ? 1.2 : 0) + (p.breaks ? (x.intent === 'charge' || x.intent === 'nova' ? 3 : 1.3) : p.weak ? 0.35 : 0) + (p.react ? 0.4 + (f.has(x, 'veiled') ? 1 : 0) : 0);
        if (f.has(x, 'spiked')) v -= 0.35;
        if (p.kills && f.has(x, 'volatile')) v += f.up.length - 1;
        if (f.has(x, 'leader') || f.has(x, 'vengeful')) v += 0.35;
        if (stagger) v += threat(x) * 3;
        if (x.trait && mv.fx.some(([k]) => k === 'strip')) v += 0.5;
      }
      // Build up first when a heavy move is not ready to use it.
      if (h.flow === 0 && i === 1 && SP[h.sp].role === 'Striker') v *= 0.9;
      v /= cost;
      if (v > top) { top = v; best = { h, i, t }; }
    }
  }
  return best;
}

/** Let the simple player above fight to the end with ordinary timing. */
export function rehearse(f: Fight, r: () => number, perfect = 0.25, good = 0.5): boolean {
  const g = (p = perfect): Grade => { const x = r(); return x < p ? 'perfect' : x < perfect + good ? 'good' : 'miss'; };
  for (let n = 0; n < 600 && f.round < 45; n++) {
    if (f.phase === 'player') {
      const low = f.live.find((h) => h.hp < h.max * 0.3);
      if (low && f.flasks) f.flask(low);
      const s = f.foes.find((x) => f.bindable(x));
      if (s) { f.bind(s, [g(), g(), g()]); f.ev.length = 0; continue; }
      const p = autoPick(f);
      if (!p) f.endTurn();
      else for (let i = f.begin(p.h, p.i, p.t); i > 0; i--) f.strike(g());
    } else if (f.phase === 'enemy') {
      const b = f.next();
      if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, g(sharp(perfect, b.intent, i)));
    } else break;
    f.ev.length = 0;
  }
  return f.phase === 'won';
}
