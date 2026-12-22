import {
  BUILDINGS, BUILD_GROWTH, GOALS, NODE, PITY, RARITIES, RARITY, REKINDLE_STAGE, RELICS, SHINY_ODDS, SPECIES, STAR_COST, TREE,
  type Rarity,
} from './data';
import { buildCost, dawnFor, farmRate, levelCost, type Stats } from './calc';
import type { State } from './state';

export const award = (s: State, v: number): void => {
  s.essence += v;
  s.stats.earned += v;
};
const pay = (s: State, v: number): boolean => {
  if (s.essence < v) return false;
  s.essence -= v;
  return true;
};

export type Qty = 1 | 10 | 'max';

/** Price of the next `q` levels. With 'max', as many as the player can afford (at least one). */
export function levelPlan(s: State, id: string, q: Qty): { n: number; cost: number } {
  const lv = s.owned[id].lv;
  let cost = 0;
  let n = 0;
  const lim = q === 'max' ? 500 : q;
  while (n < lim) {
    const c = levelCost(id, lv + n);
    if (q === 'max' && n > 0 && cost + c > s.essence) break;
    cost += c;
    n++;
  }
  return { n, cost };
}
export function buildPlan(s: State, i: number, q: Qty, st: Stats): { n: number; cost: number } {
  const first = buildCost(i, s.build[i], st.discount);
  let n = q === 'max' ? Math.max(1, Math.floor(Math.log((s.essence * (BUILD_GROWTH - 1)) / first + 1) / Math.log(BUILD_GROWTH))) : q;
  const sum = (k: number): number => (first * (Math.pow(BUILD_GROWTH, k) - 1)) / (BUILD_GROWTH - 1);
  while (q === 'max' && n > 1 && sum(n) > s.essence) n--;
  return { n, cost: sum(n) };
}
export function levelUp(s: State, id: string, q: Qty): number {
  if (!s.owned[id]) return 0;
  const p = levelPlan(s, id, q);
  if (!pay(s, p.cost)) return 0;
  s.owned[id].lv += p.n;
  return p.n;
}
export function buyBuilding(s: State, i: number, q: Qty, st: Stats): number {
  const p = buildPlan(s, i, q, st);
  if (!pay(s, p.cost)) return 0;
  s.build[i] += p.n;
  return p.n;
}
export const buildingOpen = (s: State, i: number): boolean => i === 0 || s.build[i] > 0 || s.build[i - 1] >= 5;

// ---- team ----
export function setTeam(s: State, id: string, slots: number): boolean {
  const at = s.team.indexOf(id);
  if (at >= 0) {
    if (s.team.length <= 1) return false;
    s.team.splice(at, 1);
    return true;
  }
  if (!s.owned[id]) return false;
  if (s.team.length >= slots) s.team.pop();
  s.team.push(id);
  return true;
}
export function starUp(s: State, id: string): boolean {
  const o = s.owned[id];
  if (!o || o.star >= STAR_COST.length || o.copies < STAR_COST[o.star]) return false;
  o.copies -= STAR_COST[o.star];
  o.star++;
  return true;
}

// ---- rifts ----
export function odds(luck: number): Record<Rarity, number> {
  const o = {} as Record<Rarity, number>;
  const base = RARITY.epic.odds + RARITY.legendary.odds + RARITY.mythic.odds;
  // Luck has no level limit, so stop at 60% for the three best together: odds must stay odds.
  const k = Math.min(1 + luck, 0.6 / base);
  let high = 0;
  for (const r of ['epic', 'legendary', 'mythic'] as const) high += o[r] = RARITY[r].odds * k;
  const rest = RARITY.common.odds + RARITY.rare.odds;
  o.common = (RARITY.common.odds / rest) * (1 - high);
  o.rare = (RARITY.rare.odds / rest) * (1 - high);
  return o;
}
export interface Pull {
  id: string;
  rarity: Rarity;
  isNew: boolean;
  shiny: boolean;
}
export function openRift(s: State, st: Stats, rnd: () => number = Math.random): Pull | null {
  if (s.keys < 1) return null;
  s.keys--;
  s.stats.pulls++;
  s.pity++;
  const o = odds(st.luck);
  let roll = rnd();
  let rarity: Rarity = 'common';
  for (const r of [...RARITIES].reverse()) {
    if (roll < o[r]) {
      rarity = r;
      break;
    }
    roll -= o[r];
  }
  if (s.pity >= PITY && rarity !== 'mythic') rarity = 'legendary';
  if (rarity === 'legendary' || rarity === 'mythic') s.pity = 0;
  let pool = SPECIES.filter((x) => x.rarity === rarity);
  // The very first rift always brings a teammate, never a copy.
  if (s.stats.pulls === 1) pool = pool.filter((x) => !s.owned[x.id]);
  const sp = pool[Math.floor(rnd() * pool.length)];
  const shiny = rnd() < SHINY_ODDS + st.shiny;
  const have = s.owned[sp.id];
  if (have) {
    have.copies++;
    if (shiny) have.shiny = true;
  } else {
    s.owned[sp.id] = { lv: 1, star: 0, copies: 0, shiny };
    if (s.team.length < st.slots) s.team.push(sp.id);
  }
  return { id: sp.id, rarity, isNew: !have, shiny };
}

// ---- tree, relics, rekindle ----
export const spentInsight = (s: State): number => TREE.reduce((a, n) => a + n.cost * (s.tree[n.id] ?? 0), 0);
export const freeInsight = (s: State): number => s.insight - spentInsight(s);
export const nodeOpen = (s: State, id: string): boolean => {
  const r = NODE[id].req;
  return r === null || (s.tree[r] ?? 0) >= Math.min(3, NODE[r].max);
};
export function buyNode(s: State, id: string): boolean {
  const n = NODE[id];
  const have = s.tree[id] ?? 0;
  if (have >= n.max || !nodeOpen(s, id) || freeInsight(s) < n.cost) return false;
  s.tree[id] = have + 1;
  return true;
}
/** Free, so nobody is punished for trying a build. */
export function respec(s: State): void {
  s.tree = {};
  s.team = s.team.slice(0, s.best >= 12 ? 3 : s.best >= 4 ? 2 : 1);
}
export function relicCost(s: State, id: string): number {
  const r = RELICS.find((x) => x.id === id)!;
  return Math.ceil(r.cost * Math.pow(r.growth, s.relics[id] ?? 0));
}
export function buyRelic(s: State, id: string): boolean {
  const c = relicCost(s, id);
  if (s.dawn < c) return false;
  s.dawn -= c;
  s.relics[id] = (s.relics[id] ?? 0) + 1;
  return true;
}
/** Start the world over for Dawn. Creatures, stars, tree, relics and keys stay. */
export function rekindle(s: State, st: Stats): number {
  if (s.maxStage < REKINDLE_STAGE) return 0;
  const d = dawnFor(s, st);
  s.dawn += d;
  s.stats.rekindles++;
  s.essence = 0;
  s.build = BUILDINGS.map(() => 0);
  for (const id of Object.keys(s.owned)) s.owned[id].lv = 1;
  s.stage = s.maxStage = Math.min(s.best, Math.max(1, Math.floor(st.startStage)));
  s.bossTry = 0;
  return d;
}

// ---- goals ----
export function goalAt(i: number): (typeof GOALS)[number] {
  if (i < GOALS.length) return GOALS[i];
  const k = i - GOALS.length;
  const stage = 45 + k * 3;
  return { text: `Reach stage ${stage}`, need: stage, have: (s) => s.best, keys: 2, mins: 20, insight: k % 3 === 2 ? 1 : 0 };
}
export function goalReward(s: State, st: Stats): number {
  const g = goalAt(s.goal);
  return Math.max(20, (st.prodTotal + farmRate(s, st)) * 6 * g.mins);
}
export function claimGoal(s: State, st: Stats): boolean {
  const g = goalAt(s.goal);
  if (g.have(s) < g.need) return false;
  award(s, goalReward(s, st));
  s.keys += g.keys;
  s.insight += g.insight;
  s.goal++;
  return true;
}

// ---- time passing ----
export function passTime(s: State, st: Stats, dt: number): void {
  award(s, st.prodTotal * dt);
  s.stats.play += dt;
  tickKeys(s, st, dt);
}
function tickKeys(s: State, st: Stats, dt: number): number {
  s.keyT += dt;
  const n = Math.floor(s.keyT / st.keyEvery);
  s.keyT -= n * st.keyEvery;
  s.keys += n;
  return n;
}
export interface Away {
  secs: number;
  counted: number;
  essence: number;
  keys: number;
}
/** Settle everything that happened while the game was closed. */
export function comeBack(s: State, st: Stats, now: number): Away {
  const secs = Math.max(0, (now - s.t) / 1000);
  const counted = Math.min(secs, st.offCap);
  const essence = (st.prodTotal + farmRate(s, st)) * counted * st.offEff;
  award(s, essence);
  const keys = tickKeys(s, st, counted);
  s.t = now;
  return { secs, counted, essence, keys };
}

