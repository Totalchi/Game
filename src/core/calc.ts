import { KEEP } from './olddays';
import type { RegaliaId } from './regalia';
import {
  BUILD, CHARM, COLS, EVOLVE, EVOLVE_MULT, FIXED, LAND, MAX_BUILD, MAX_LEVEL, NODE, PATHS, RARITIES, RARITY, ROLE, ROWS, SP, STAR_BONUS, TREE, TUNE, landAt,
  type BuildId, type Mod, type Mods,
} from './data';
import type { Plot, State } from './state';
import { TRACKS, TROPHIES, trophyLv } from './book';
import { BLESSINGS } from './ways';
import { STICK, BOND_BONUS, BREWS, ENDING } from './tale';
import { folkMods } from './folk';
import { VILLAGE } from './homes';
import { TIERS, tierOfTable } from './supper';
import { pageWorth } from './nightfolk';
import { LAST } from './acts';

/** Every level, for you and for the Wraiths, multiplies health and attack by this. */
export const GROWTH = 1.075;
export const grow = (lv: number): number => Math.pow(GROWTH, lv - 1);
/** Health and attack of a common creature at level 1. */
export const PLAIN = { hp: 100, atk: 20 };
/** How much of that an ordinary creature has at a level: no stars, no role, nothing learnt. */
export const plain = (lv: number): number => grow(lv) * Math.pow(EVOLVE_MULT, formOf(lv));

export function add(to: Mods, m: Mods, k = 1): Mods {
  for (const key of Object.keys(m) as Mod[]) to[key] = (to[key] ?? 0) + m[key]! * k;
  return to;
}
export const formOf = (lv: number): number => (lv >= EVOLVE[1] ? 2 : lv >= EVOLVE[0] ? 1 : 0);
/** Gilded, on the second path, or as it was born. */
export const skinOf = (o: { lv: number; shiny: boolean; path: number; look?: RegaliaId } | undefined): 'own' | 'gild' | 'alt' | RegaliaId => (o?.look ? o.look : o?.shiny ? 'gild' : o?.path === 2 && formOf(o.lv) ? 'alt' : 'own');
export const nextForm = (lv: number): number | null => EVOLVE.find((e) => e > lv) ?? null;

// ---- the sanctuary ----
export const hearthOf = (s: State): number => s.base.find((p) => p?.b === 'hearth')?.lv ?? 1;
export const levelCap = (s: State): number => Math.min(MAX_LEVEL, hearthOf(s) * 10);
/** Land with something on it stays yours, whatever the table says. */
export const landCount = (s: State): number => { let n = LAND.length; while (n && !s.base[LAND[n - 1]]) n--; return Math.max(n, landAt(hearthOf(s))); };
export const levelOf = (s: State, b: BuildId): number => s.base.reduce((a, p) => Math.max(a, p?.b === b ? p.lv : 0), 0);
export const countOf = (s: State, b: BuildId): number => s.base.filter((p) => p?.b === b).length;
export function neighbours(i: number): number[] {
  const x = i % COLS, y = Math.floor(i / COLS), out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < COLS - 1) out.push(i + 1);
  if (y > 0) out.push(i - COLS);
  if (y < ROWS - 1) out.push(i + COLS);
  return out;
}
/** Bonus from what stands next to tile i, for a building of kind b. Only finished neighbours count. */
export function nearBonus(s: State, i: number, b: BuildId): number {
  let v = 0;
  for (const j of neighbours(i)) {
    const q = s.base[j];
    if (q && q.lv > 0) v += BUILD[b].near[q.b] ?? 0;
  }
  return v;
}
export function workerBonus(s: State, b: BuildId, id: string | null, extra: number): number {
  if (!id || !s.owned[id]) return 0;
  const sp = SP[id], el = BUILD[b].worker;
  return (0.2 + (sp.el === el || sp.el === 'hollow' ? 0.25 : 0) + 0.05 * RARITIES.indexOf(sp.rarity) + 0.03 * s.owned[id].star) * (1 + extra);
}
export const plotMult = (s: State, i: number, p: Plot, extra: number): number => Math.max(0.2, 1 + nearBonus(s, i, p.b) + workerBonus(s, p.b, p.worker, extra));

export interface Stats {
  /** Everything that applies to the whole team and account. */
  mods: Mods;
  essence: number;
  timber: number;
  stone: number;
  cap: number;
  /** Hours that patrols and buildings keep filling up. */
  hours: number;
  builders: number;
  flasks: number;
  tripSlots: number;
  keyEvery: number;
  tower: number;
  slots: number;
  power: number;
}

export const treeMods = (s: State): Mods => {
  const m: Mods = {};
  for (const n of TREE) if (s.tree[n.id]) add(m, n.mods, Math.min(NODE[n.id].max, s.tree[n.id]));
  return m;
};

/** The first 18 kinds count in full, the ones after that for a third, and from sixty on for a sixth: a big collection helps, but never decides a fight. */
export const bondOf = (kinds: number): number => Math.min(18, kinds) + Math.max(0, Math.min(60, kinds) - 18) / 3 + Math.max(0, kinds - 60) / 6;

export function calc(s: State): Stats {
  const mods = treeMods(s);
  const bond = bondOf(Object.keys(s.owned).length) * (0.01 + (mods.bond ?? 0)) + s.sets.reduce((a, id) => a + pageWorth(id).bonus, 0);
  add(mods, { atk: bond, hp: bond });
  if (mods.homefire) { const w = s.base.filter((p) => p?.worker).length * 0.02; add(mods, { atk: w, hp: w }); }
  if (s.ending) add(mods, ENDING[s.ending - 1].mods);
  if (s.last) add(mods, LAST[s.last - 1].mods);
  const brew = BREWS.find((b) => b.id === s.brew?.id);
  if (brew) add(mods, brew.mods);
  const bless = BLESSINGS.find((b) => b.id === s.bless?.id);
  if (bless) add(mods, bless.mods);
  for (const x of TRACKS) if (s.book[x.id]) add(mods, x.mods, s.book[x.id]);
  TROPHIES.forEach((x, i) => { const n = trophyLv(s, i); if (n) add(mods, x.mods, n); });
  if (s.echo) add(mods, STICK);
  for (const id of s.keep) add(mods, KEEP[id].mods);
  folkMods(s, (m, k) => add(mods, m, k));
  for (const x of VILLAGE.slice(0, s.village)) add(mods, x.mods);
  for (const x of TIERS.slice(0, tierOfTable(s.supper.got.length))) add(mods, x.mods);
  const extra = mods.worker ?? 0;
  const rate = { essence: 0, timber: 0, stone: 0 };
  let store = 0, tower = 0;
  s.base.forEach((p, i) => {
    if (!p || p.lv < 1) return;
    const d = BUILD[p.b], k = plotMult(s, i, p, extra);
    add(mods, d.mods, p.lv * k);
    if (p.b === 'store') store += p.lv * k;
    if (p.b === 'tower') tower = p.lv * k;
  });
  s.base.forEach((p, i) => {
    const d = p && BUILD[p.b];
    if (p && d?.makes) rate[d.makes] += makeRate(s, i, p, mods);
  });
  const garden = levelOf(s, 'garden'), watch = levelOf(s, 'tower');
  const st: Stats = {
    mods, ...rate,
    cap: 450 * Math.pow(2.6, hearthOf(s) - 1) * (1 + 0.25 * store),
    hours: 6 + (mods.patrol ?? 0),
    builders: 1 + (hearthOf(s) >= 4 ? 1 : 0) + (mods.builder ?? 0),
    flasks: (garden >= 8 ? 3 : garden >= 4 ? 2 : garden >= 1 ? 1 : 0) + (mods.flask ?? 0),
    tripSlots: watch ? 1 + Math.floor(watch / 3) + 2 * (mods.caravan ?? 0) : 0,
    keyEvery: (9 * 3600) / (1 + (mods.key ?? 0)),
    tower,
    slots: s.best >= 3 ? 3 : 2,
    power: 0,
  };
  st.power = s.team.reduce((a, id) => a + powerOf(s, id, mods), 0);
  return st;
}
/** Essence that comes in by itself: growth per Moonwell level, and what a patrol and a siege pay in wins on your furthest stage (per hour, per siege). Fighting has to stay the main source. */
export const IDLE = { well: 0.95, patrol: 0.8, siege: 5 };
/** Per minute. */
export function makeRate(s: State, i: number, p: Plot, mods: Mods): number {
  const d = BUILD[p.b];
  if (!d.makes || p.lv < 1) return 0;
  return d.rate * p.lv * Math.pow(d.makes === 'essence' ? IDLE.well : 1.4, p.lv - 1) * plotMult(s, i, p, mods.worker ?? 0) * (1 + (mods[d.makes] ?? 0));
}
export const bankCap = (s: State, i: number, p: Plot, st: Stats): number => makeRate(s, i, p, st.mods) * 60 * st.hours;

// ---- creatures ----
export const charmLevel = (s: State, id: string): number => Math.min(s.charms[id]?.lv ?? 0, MAX_BUILD);
export function charmMods(id: string, lv: number): Mods {
  const out: Mods = {}, m = CHARM[id].mods;
  for (const k of Object.keys(m) as Mod[]) out[k] = FIXED.includes(k) ? m[k]! : m[k]! * lv;
  return out;
}
export const passiveScale = (s: State, id: string): number => 1 + 0.15 * (s.owned[id]?.star ?? 0) + 0.25 * formOf(s.owned[id]?.lv ?? 1);
export function passiveMods(s: State, id: string): Mods {
  const out: Mods = {}, m = SP[id].passive.mods, k = passiveScale(s, id);
  for (const key of Object.keys(m) as Mod[]) out[key] = FIXED.includes(key) ? m[key]! : m[key]! * k;
  return out;
}
/** Everything that applies to one creature when it fights beside `team`. */
export function heroMods(s: State, id: string, team: string[], global: Mods, boons: Mods = {}): Mods {
  const m = add(add({}, global), boons);
  for (const t of team) if (SP[t].passive.aura || t === id) add(m, passiveMods(s, t));
  const o = s.owned[id], f = o ? formOf(o.lv) : 0;
  if (o?.mem) add(m, { atk: BOND_BONUS, hp: BOND_BONUS }, o.mem);
  if (o?.path && f) add(m, PATHS[SP[id].role][o.path - 1].mods, f);
  for (const c of s.owned[id]?.charms ?? []) if (s.charms[c]) add(m, charmMods(c, charmLevel(s, c)));
  return m;
}
export function baseStats(s: State, id: string): { hp: number; atk: number } {
  const o = s.owned[id], sp = SP[id];
  const k = grow(o.lv) * RARITY[sp.rarity].stat * Math.pow(EVOLVE_MULT, formOf(o.lv)) * (1 + STAR_BONUS * o.star) * (o.shiny ? 1.1 : 1) * (TUNE[id] ?? 1);
  return { hp: PLAIN.hp * k * ROLE[sp.role].hp, atk: PLAIN.atk * k * ROLE[sp.role].atk };
}
export function heroStats(s: State, id: string, m: Mods): { hp: number; atk: number } {
  const b = baseStats(s, id);
  return { hp: b.hp * Math.max(0.2, 1 + (m.hp ?? 0)), atk: b.atk * Math.max(0.2, 1 + (m.atk ?? 0)) };
}
export function powerOf(s: State, id: string, global: Mods): number {
  const v = heroStats(s, id, heroMods(s, id, [id], global));
  return v.hp / 10 + v.atk / 2;
}
/** What a level costs. Steeper than what a stage pays, so that essence stays worth fighting for. */
export const COST = { base: 38, growth: 1.18 };
export function levelCost(id: string, lv: number): number {
  return Math.round(COST.base * (1 + 0.25 * RARITIES.indexOf(SP[id].rarity)) * Math.pow(COST.growth, lv - 1));
}
export const xpNeed = (lvl: number): number => 25 * Math.pow(lvl, 1.45);
