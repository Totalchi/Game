import {
  BUILDINGS, BUILD_GROWTH, EVOLVE, EVOLVE_MULT, MILESTONES, NODE, RARITY, RELICS, SP, STAR_MULT, TREE, WARDS, isRegionBoss,
  type El, type Kind, type Trait,
} from './data';
import type { State } from './state';

// ---- world curves ----
export const enemyHp = (stage: number): number => 22 * Math.pow(1.9, Math.min(stage, 10) - 1) * Math.pow(1.38, Math.max(0, stage - 10)) * Math.pow(1.01, Math.pow(Math.max(0, stage - 30), 1.15));
export const bossMult = (stage: number): number => (isRegionBoss(stage) ? 11 : 7);
export const enemyReward = (stage: number): number => 4 * Math.pow(1.34, stage - 1);
export const xpFor = (stage: number): number => 1 + stage * 0.6;
export const xpNeed = (lvl: number): number => 12 * Math.pow(lvl, 1.55) * Math.pow(1.018, lvl);

// ---- creatures ----
export function levelCost(id: string, lv: number): number {
  const r = SP[id].rarity;
  const mult = r === 'common' ? 1 : r === 'rare' ? 1.5 : r === 'epic' ? 2.4 : r === 'legendary' ? 4 : 7;
  return 14 * mult * Math.pow(1.11, lv - 1);
}
export const formOf = (lv: number): number => (lv >= EVOLVE[1] ? 2 : lv >= EVOLVE[0] ? 1 : 0);
/** Past the last shape change, every further 50 levels still counts as a power spike. */
export function spikes(lv: number): number {
  let k = formOf(lv);
  if (lv >= 125) k += 1 + Math.floor((lv - 125) / 50);
  return k;
}
export function nextSpike(lv: number): number {
  if (lv < EVOLVE[0]) return EVOLVE[0];
  if (lv < EVOLVE[1]) return EVOLVE[1];
  return lv < 125 ? 125 : 125 + 50 * (Math.floor((lv - 125) / 50) + 1);
}
export function baseDps(s: State, id: string): number {
  const o = s.owned[id];
  if (!o) return 0;
  return 5 * RARITY[SP[id].rarity].dps * (0.6 + 0.4 * o.lv) * Math.pow(EVOLVE_MULT, spikes(o.lv)) * Math.pow(STAR_MULT, o.star) * (o.shiny ? 1.5 : 1);
}
export function traitValue(s: State, id: string): number {
  const o = s.owned[id];
  return o ? SP[id].power * (1 + 0.25 * o.star + 0.25 * formOf(o.lv)) : 0;
}

// ---- buildings ----
export const milestonesHit = (lv: number): number => MILESTONES.filter((m) => lv >= m).length;
export const nextMilestone = (lv: number): number | null => MILESTONES.find((m) => m > lv) ?? null;
export function buildCost(i: number, lv: number, discount: number): number {
  return BUILDINGS[i].cost * Math.pow(BUILD_GROWTH, lv) * (1 - discount);
}

/** Every multiplier in the game, derived from the save. Recomputed only when something is bought. */
export interface Stats {
  add: Record<Kind, number>;
  slots: number;
  bond: number;
  dps: Record<string, number>;
  teamDps: number;
  crit: number;
  critDmg: number;
  boss: number;
  bossTime: number;
  counter: number;
  comboCap: number;
  comboPow: number;
  keep: number;
  double: number;
  surgeGain: number;
  surgeDur: number;
  surgePow: number;
  auto: number;
  essence: number;
  prod: number[];
  prodTotal: number;
  discount: number;
  offEff: number;
  offCap: number;
  keyEvery: number;
  xp: number;
  luck: number;
  shiny: number;
  dawn: number;
  startStage: number;
}

export const slotCount = (s: State): number => (s.best >= 12 ? 3 : s.best >= 4 ? 2 : 1) + (s.tree.f8 ?? 0);

export function calc(s: State): Stats {
  const add = {} as Record<Kind, number>;
  const mul: Partial<Record<Kind, number>> = {};
  for (const nd of TREE) add[nd.kind] = add[nd.kind] ?? 0;
  add.surgePow = 0;
  for (const id of Object.keys(s.tree)) add[NODE[id].kind] += NODE[id].per * s.tree[id];
  for (const r of RELICS) {
    const lv = s.relics[r.id] ?? 0;
    if (r.unit === 'flat') add[r.kind] += r.per * lv;
    else mul[r.kind] = 1 + r.per * lv;
  }
  const tr: Record<Trait, number> = { dmg: 0, essence: 0, counter: 0, boss: 0, surge: 0, crit: 0 };
  for (const id of s.team) tr[SP[id].trait] += traitValue(s, id);
  const M = (k: Kind, t = 0): number => (1 + add[k] + t) * (mul[k] ?? 1);

  const found = Object.keys(s.owned).length - 1;
  const bond = 1 + found * (0.06 + add.bond);
  const mst = s.build.reduce((a, lv) => a + milestonesHit(lv), 0);
  const dmg = M('dmg', tr.dmg) * bond * (1 + 0.05 * mst);

  const dps: Record<string, number> = {};
  let teamDps = 0;
  for (const id of s.team) {
    const el: El = SP[id].el;
    const pact = el === 'hollow' ? WARDS.reduce((a, w) => a + add[w], 0) / 4 : add[el];
    dps[id] = baseDps(s, id) * dmg * (1 + pact);
    teamDps += dps[id];
  }
  const essence = M('essence', tr.essence) * bond;
  const build = M('build') * essence;
  const prod = s.build.map((lv, i) => BUILDINGS[i].prod * lv * Math.pow(2, milestonesHit(lv)) * build);
  return {
    add, slots: slotCount(s), bond, dps, teamDps,
    crit: Math.min(0.9, 0.05 + add.crit + tr.crit),
    critDmg: 2 + add.critDmg,
    boss: M('boss', tr.boss),
    bossTime: 30 + add.bossTime,
    counter: M('counter', tr.counter),
    comboCap: 30 + add.comboCap,
    comboPow: 0.02 + add.comboPow,
    keep: Math.min(0.95, 0.5 + add.keep),
    double: add.double,
    surgeGain: M('surge', tr.surge),
    surgeDur: 8 + add.surgeDur,
    surgePow: 3 * (mul.surgePow ?? 1),
    auto: add.auto,
    essence, prod, prodTotal: prod.reduce((a, b) => a + b, 0),
    discount: add.buildCost,
    offEff: Math.min(1, 0.5 + add.offEff),
    offCap: (4 + add.offCap) * 3600,
    keyEvery: 2700 / M('key'),
    xp: M('xp'),
    luck: add.luck,
    shiny: add.shiny,
    dawn: M('dawn'),
    startStage: 1 + add.start,
  };
}

/** Essence per second the team earns by farming its current stage without any help. */
export function farmRate(s: State, st: Stats): number {
  const kill = enemyHp(s.stage) / Math.max(1e-9, st.teamDps * (1 + st.crit * (st.critDmg - 1)));
  return (enemyReward(s.stage) * st.essence) / (Math.max(0.35, kill) + 0.7);
}

export function dawnFor(s: State, st: Stats): number {
  if (s.maxStage < 20) return 0;
  return Math.floor(2 * Math.pow((s.maxStage - 10) / 10, 1.9) * st.dawn);
}
