import { HARD, MOON, MOONS_PER_KEY, beside, hardLimit, hardUp, moons, twistsOf } from './hard';
import { OATHS, SEAL, SEALS_PER_KEY, VOW_AT, VOW_MAX, oathPay, seals, type OathId, type VowId } from './vows';
import { DEEP_AT, DEEP_KIN, HOME_OF, PAGE, about, pageWorth } from './nightfolk';
import { earnThrow } from './dice';
import { cook } from './supper';
import {
  BOONS, BOON, BUILD, LAND, CHARM, CHARMS, MAX_BUILD, NODE, PITY, RARITIES, RARITY, SHINY_ODDS, SPECIES, SP, STAR_COST, STRAY_EVERY, STRAY_MAX, STRAY_WEIGHT, REGIONS, TREE, LEARN, TRIPS, kindOf, poolOf, regionOf, stepOf,
  type BuildId, type Mods, type Rarity,
} from './data';
import { IDLE, add, bankCap, calc, hearthOf, landCount, levelCap, formOf, levelCost, levelOf, makeRate, nearBonus, neighbours, plain, PLAIN, xpNeed, type Stats } from './calc';
import { LAST, fifthOpen, stairOpen } from './acts';
import { Fight, bodies, echoWaves, firstWaves, deepWaves, heroUnits, plainBlow, seeded, siegeWaves, spoils, stageLevel, stageWaves, strayWaves, type Foe, type Limit, type Setup } from './fight';
import { SPLIT_EVERY, SPLIT_FROM, SPLIT_STEPS, WAY_IDS } from './ways';
import { BOND, BREWS } from './tale';
import { emptyBowl, needOf } from './gate';
import { fell } from './journey';
import { brewFights, closer } from './folk';
import { OLD, OLD_DAYS } from './olddays';
import { LAG, fresh, keepRoom, own, type Plot, type State, type Stray } from './state';

export interface Loot {
  essence: number;
  timber: number;
  stone: number;
  keys: number;
  insight: number;
  xp: number;
  charms: string[];
  levels: number;
}
const loot = (x: Partial<Loot> = {}): Loot => ({ essence: 0, timber: 0, stone: 0, keys: 0, insight: 0, xp: 0, charms: [], levels: 0, ...x });

function give(s: State, st: Stats, l: Loot): Loot {
  s.essence += l.essence;
  // Goods that do not fit the stores are lost, but never take away what was already there.
  for (const k of ['timber', 'stone'] as const) {
    const room = Math.max(0, st.cap - s[k]);
    l[k] = Math.min(room, l[k]);
    s[k] += l[k];
  }
  s.keys += l.keys;
  s.insight += l.insight;
  for (const c of l.charms) gainCharm(s, c);
  l.xp *= 1 + (st.mods.xp ?? 0);
  s.xp += l.xp;
  while (s.xp >= xpNeed(s.lvl)) {
    s.xp -= xpNeed(s.lvl);
    s.lvl++;
    s.insight++;
    l.insight++;
    l.levels++;
  }
  return l;
}
export function gainCharm(s: State, id: string): void {
  if (s.charms[id]) s.charms[id].n++;
  else s.charms[id] = { lv: 1, n: 0 };
}
export function rollCharm(s: State, rnd: () => number): string {
  const r = rnd(), want: Rarity = r < 0.5 ? 'common' : r < 0.8 ? 'rare' : r < 0.95 ? 'epic' : r < 0.995 ? 'legendary' : 'mythic';
  const list = CHARMS.filter((c) => c.rarity === want);
  // Prefer something new.
  const missing = list.filter((c) => !s.charms[c.id]);
  const from = missing.length && rnd() < 0.6 ? missing : list;
  return from[Math.floor(rnd() * from.length)].id;
}

// ---------------------------------------------------------------- the road
export const stageEssence = (stage: number): number => 10 * Math.pow(1.1, stage - 1);
/** What a win pays, in `stageEssence`: again, and the first time. */
export const WAGE = { again: 3, first: 6 };
export const stageGoods = (stage: number): number => 7 * Math.pow(1.085, stage - 1);
/** The rounds in which a stage can be won well. Further up the road the fights are longer. */
export const parRounds = (stage: number): number => (stage < 3 ? 5 : { boss: 14, elite: 11, fight: 9 }[kindOf(stage)] + (stage > 40 ? 4 : stage > 10 ? 2 : 0));

export function startStage(s: State, st: Stats, stage: number, rnd?: () => number): Fight {
  const waves = stageWaves(stage), x = strayAt(s, stage);
  if (x) { const last = waves[waves.length - 1]; last[0] = { sp: x.sp, lv: last[0].lv, rank: 0, stray: { shiny: x.shiny } }; }
  const { hit, body } = sizeOf(stage);
  if (!onHard(s, stage)) return new Fight({ heroes: heroUnits(s, st.mods), waves, flasks: st.flasks, hit, body: Math.min(1, body), rnd });
  // With a rule of its own. Whatever was sworn comes on top of that.
  const up = hardUp(stage);
  for (const f of waves.flat()) f.lv += up;
  return new Fight({ heroes: heroUnits(s, st.mods, {}, undefined, hasMoon(s, stage) ? null : limitOf(stage, triesAt(s, stage))), waves, flasks: st.flasks, vows: s.vow, twists: twistsOf(stage), hit: hit * HARD.hit, body, rnd });
}
export const onHard = (s: State, stage: number): boolean => !s.calm && stage >= HARD.from;
export const hasMoon = (s: State, stage: number): boolean => !!((s.stars[stage - 1] ?? 0) & MOON);
/** How strong a creature can be on this stage until it has been won once, and whether that holds this team back. After that it is yours: all your strength counts. */
export const limitOf = (stage: number, tries = 0): Limit => hardLimit(stage, stageLevel(stage), tries);
/** How hard Wraiths of a level hit whoever has come to a stage, next to what that level says. See HARD.bite. `more` raises the most they do. */
export const fitting = (stage: number, lv: number, more = 1): number => Math.min(1, (HARD.bite * PLAIN.hp * plain(limitOf(stage).lv) * beside(stage, HARD.fit) * more) / plainBlow(lv));
/** What every fight away from the road needs to know about how far somebody is: how hard it hits, and what gets past a Perfect. */
export const kept = (s: State, lv: number, more = 1): Pick<Setup, 'hit' | 'graze'> => ({ hit: fitting(s.best + 1, lv, more), graze: s.calm || s.best < HARD.from - 1 ? 0 : HARD.graze });
/** How hard the Wraiths of a stage hit and how much they can take, next to what their level says. */
export function sizeOf(stage: number): { hit: number; body: number } {
  const up = hardUp(stage), at = limitOf(stage), k = plain(at.lv), all = bodies(stageWaves(stage).map((w) => w.map((f) => ({ ...f, lv: f.lv + up }))));
  // The first day comes to it slowly, and a boss takes long enough as it is.
  const most = kindOf(stage) === 'boss' ? 1 : 1 + (HARD.body - 1) * Math.min(1, Math.max(0, stage - HARD.from) / HARD.grown);
  return { hit: fitting(stage, stageLevel(stage) + up), body: Math.min(most, (HARD.long * PLAIN.atk * k * at.extra) / all) };
}
export const triesAt = (s: State, stage: number): number => (s.tries[0] === stage ? s.tries[1] : 0);
/** A stage was lost: next time a little more of the team counts. */
export function learn(s: State, stage: number): void { s.tries = [stage, Math.min(HARD.tries, triesAt(s, stage) + 1)]; }
export const heldBack = (s: State, st: Stats, stage: number): boolean => { if (hasMoon(s, stage)) return false; const free = heroUnits(s, st.mods); return heroUnits(s, st.mods, {}, undefined, limitOf(stage, triesAt(s, stage))).some((u, i) => u.max < free[i].max * 0.995 || u.atk < free[i].atk * 0.995); };
/** Swear something, or take it back. */
export function swear(s: State, id: VowId): boolean {
  if (s.vow.includes(id)) { s.vow = s.vow.filter((x) => x !== id); return true; }
  if (s.vow.length >= VOW_MAX || s.best < VOW_AT) return false;
  s.vow = [...s.vow, id];
  return true;
}
/** Auto walks only where you have won yourself, and a stray wants to be bound by hand. */
export const mayAuto = (s: State, stage: number): boolean => stage > 0 && stage <= s.best && (!onHard(s, stage) || hasMoon(s, stage)) && !strayAt(s, stage);
/** Remember how a ring was hit, slowly. */
export function feel(s: State, g: 'perfect' | 'good' | 'miss'): void {
  const h = s.hand;
  h[0] += ((g === 'perfect' ? 1 : 0) - h[0]) * 0.02;
  h[1] += ((g === 'good' ? 1 : 0) - h[1]) * 0.02;
}
/** And how many ms late it was, on top of what is already allowed for. */
export function late(s: State, off: number): void {
  s.hand[2] = Math.max(-LAG, Math.min(LAG * 2, s.hand[2] + off * 0.06));
}
export function starsFor(f: Fight, stage: number): number {
  return 1 | (f.fainted === 0 ? 2 : 0) | (f.round <= parRounds(stage) ? 4 : 0) | (f.vows.length >= VOW_MAX ? SEAL : 0) | (f.hard ? MOON : 0);
}
export const countStars = (v: number | undefined): number => (v ? [1, 2, 4].filter((b) => v & b).length : 0);
export const totalStars = (s: State): number => s.stars.reduce((a, x) => a + countStars(x), 0);

/** Book a won stage. Every victory also pushes the building work forward. */
export function winStage(s: State, st: Stats, f: Fight, stage: number, rnd: () => number = Math.random): { loot: Loot; first: boolean; stars: number; hurried: number; guest: Pull | null; moon: boolean; stray: Stray | null } {
  const first = stage > s.best, kind = kindOf(stage), step = stepOf(stage);
  // Auto gathers, but it does not impress anyone.
  const got = f.auto ? 1 : starsFor(f, stage), had = s.stars[stage - 1] ?? 0, fresh = countStars(got | had) - countStars(had);
  // A stage that was won calmly before pays like a new one when it is won for real.
  const moon = !!(got & MOON) && !(had & MOON), news = first || moon;
  const k = (news ? 3 : 1) * (kind === 'boss' ? 2.5 : kind === 'elite' ? 1.6 : 1) * spoils(f), e = (k * (news ? WAGE.first / 3 : WAGE.again));
  const l = loot({
    essence: stageEssence(stage) * e * (1 + (st.mods.essence ?? 0)), timber: stageGoods(stage) * k * (1 + (st.mods.timber ?? 0)), stone: stageGoods(stage) * 0.8 * k * (1 + (st.mods.stone ?? 0)),
    xp: (8 + stage * 2) * (kind === 'fight' ? 1 : 2) * (first ? 1.5 : 1), insight: Math.max(0, fresh - (had ? 0 : 1)),
  });
  if (first) {
    if (stage === 2 || step === 3 && stage < 10 || step === 6 || step === 10) l.keys += step === 10 ? (stage > 10 ? 2 : 3) : 1;
    if (kind !== 'fight') l.charms.push(rollCharm(s, rnd));
    s.best = stage;
  } else if (kind !== 'fight' && rnd() < 0.12) l.charms.push(rollCharm(s, rnd));
  if ((got & SEAL) && !(had & SEAL) && (seals(s.stars, s.sealed) + 1) % SEALS_PER_KEY === 0) l.keys++;
  if (moon && (moons(s.stars) + 1) % MOONS_PER_KEY === 0) l.keys++;
  s.stars[stage - 1] = got | had;
  if (s.tries[0] === stage) s.tries = [0, 0];
  tally(s, f, true);
  const stray = smell(s, st, rnd);
  split(s, stage, first, rnd);
  const after = calc(s);
  give(s, after, l);
  // At the end of the second night the First Bell comes home with you.
  const guest = first && stage === 120 ? welcome(s, 'knellkeeper', false) : null;
  return { loot: l, first, stars: got, hurried: hurry(s), guest, moon, stray };
}
export function tally(s: State, f: Fight, won: boolean): void {
  if (won) { s.stats.wins++; earnThrow(s); cook(s); }
  else { s.stats.losses++; fell(s); }
  if (s.brew && --s.brew.left <= 0) s.brew = null;
  if (s.bless && --s.bless.left <= 0) s.bless = null;
  if (won) {
    for (const id of new Set(f.heroes.map((h) => h.sp))) if (s.owned[id] && id !== s.friend) s.owned[id].bond++;
    if (s.friend && s.owned[s.friend]) s.owned[s.friend].bond += closer(s);
  }
  s.stats.perfects += f.counts.perfects + f.counts.parries;
  s.stats.parries += f.counts.parries;
  s.stats.reactions += f.counts.reactions;
  s.stats.breaks += f.counts.breaks;
}
/** The road splits now and then. The first time you always meet someone who needs you, or someone who sells to you. */
function split(s: State, stage: number, first: boolean, rnd: () => number): void {
  if (!first) s.steps++;
  if (s.fork || s.best < SPLIT_FROM || !(first ? SPLIT_STEPS.includes(stepOf(stage)) : s.steps >= SPLIT_EVERY)) return;
  s.steps = 0;
  const seed = 1 + Math.floor(rnd() * 99999), all = WAY_IDS.slice();
  const take = (): (typeof all)[number] => all.splice(Math.floor(rnd() * all.length), 1)[0];
  s.fork = stage === SPLIT_FROM && first ? { a: 'wraith', b: 'trader', seed, pick: -1 } : { a: take(), b: take(), seed, pick: -1 };
}
// ---------------------------------------------------------------- strays
export const strayAt = (s: State, stage: number): Stray | undefined => s.strays.find((x) => x.st === stage);
/** After enough wins a stray is seen near one of the stages you cleared. The first one comes early and is always someone new. */
function smell(s: State, st: Stats, rnd: () => number): Stray | null {
  s.scent++;
  const first = s.stats.bound === 0 && !s.strays.length;
  if (s.best < 4 || (first ? false : s.scent < STRAY_EVERY / (1 + (st.mods.stray ?? 0)))) return null;
  const free: number[] = [];
  for (let q = s.best; q > Math.max(0, s.best - 14); q--) if (kindOf(q) === 'fight' && !strayAt(s, q)) free.push(q);
  if (!free.length) return null;
  s.scent = 0;
  const at = first ? free[0] : free[Math.floor(rnd() * free.length)];
  // Mostly who lives there, now and then a visitor from far away.
  const local = poolOf(at), out = SPECIES.filter((x) => about(s, x.id)), pool = out.filter((x) => (first ? x.rarity === 'common' && !s.owned[x.id] : rnd() < 0.12 || local.includes(x.id)));
  const from = pool.length ? pool : out.filter((x) => local.includes(x.id));
  let q = rnd() * from.reduce((a, x) => a + STRAY_WEIGHT[x.rarity], 0), sp = from[0];
  for (const x of from) { q -= STRAY_WEIGHT[x.rarity]; sp = x; if (q < 0) break; }
  const came: Stray = { st: at, sp: sp.id, shiny: rnd() < SHINY_ODDS * 2 + (st.mods.shiny ?? 0) };
  s.strays.push(came);
  while (s.strays.length > STRAY_MAX) s.strays.shift();
  return came;
}
/** One last lesson, always as hard as you are far. */
export const startEcho = (s: State, st: Stats, rnd?: () => number): Fight => { const lv = stageLevel(Math.max(62, s.best + 2)); return new Fight({ heroes: heroUnits(s, st.mods), waves: echoWaves(lv), flasks: st.flasks, ...kept(s, lv), rnd }); };
/** A memory of the old days: borrowed creatures, the same for everybody. */
export function startOld(id: string, rnd?: () => number): Fight {
  const x = OLD[id], s = fresh(0);
  s.owned = Object.fromEntries(x.team.map((k) => [k, { ...own(x.lv, false), star: 1 }]));
  s.team = x.team.slice();
  return new Fight({ heroes: heroUnits(s, x.keep.mods), waves: x.waves, flasks: 1, hold: x.hold, rnd });
}
/** True the first time: then its keepsake is yours, and goes along at once if there is room. */
export function winOld(s: State, id: string): boolean {
  if (s.old.includes(id) || s.best < OLD[id].at) return false;
  s.old.push(id);
  if (s.keep.length < keepRoom(s)) s.keep.push(OLD[id].keep.id);
  return true;
}
/** Take a keepsake along, or leave it at home. The oldest one makes room. */
export function carry(s: State, k: string): boolean {
  if (!OLD_DAYS.some((x) => x.keep.id === k && s.old.includes(x.id)) || s.run) return false;
  if (s.keep.includes(k)) s.keep = s.keep.filter((x) => x !== k); else s.keep = [...s.keep, k].slice(-keepRoom(s));
  return true;
}
export function winEcho(s: State, f: Fight): boolean {
  tally(s, f, true);
  if (s.echo) return false;
  s.echo = true;
  s.keys += 5;
  s.insight += 10;
  return true;
}
/** Down the stair. */
export const startFirst = (s: State, st: Stats, rnd?: () => number): Fight => new Fight({ heroes: heroUnits(s, st.mods), waves: firstWaves(), flasks: st.flasks, ...kept(s, stageLevel(121), HARD.boss), rnd });
/** What the bell will do from now on. The first time you also bring something back up. */
export function decide(s: State, n: number): boolean {
  if (!LAST[n - 1] || !stairOpen(s) || (n === 4 && !fifthOpen(s))) return false;
  const fresh = !s.last;
  s.last = n;
  if (fresh) { s.keys += 10; s.insight += 15; }
  return fresh;
}
/** Welcome a bound stray. It is yours at once, whether or not the fight is won. In the Descent there is no stage, only a floor that is empty from then on. */
export function tame(s: State, stage: number, id: string, shiny: boolean): Pull {
  s.strays = s.strays.filter((x) => x.st !== stage);
  if (!stage && s.run) s.run.met = s.run.floor;
  s.stats.bound++;
  return welcome(s, id, shiny);
}
/** A new creature, or one more copy of someone you know. */
export function welcome(s: State, id: string, shiny: boolean): Pull {
  const had = s.owned[id];
  if (had) {
    had.copies++;
    had.shiny ||= shiny;
  } else {
    // Newcomers arrive half as strong as your best, so they are useful at once.
    const best = Math.max(...Object.keys(s.owned).map((k) => s.owned[k].lv));
    s.owned[id] = own(Math.max(1, Math.floor(best * 0.6)), shiny);
  }
  return { id, isNew: !had, shiny, rarity: SP[id].rarity };
}
/** It comes in, and it already trusts you: its first memory is waiting. */
export function letIn(s: State): Pull | null {
  const g = s.gate, x = g.guest;
  if (!x || x.near < needOf(x.sp)) return null;
  g.guest = null;
  g.in++;
  const p = welcome(s, x.sp, false), o = s.owned[x.sp];
  o.bond = Math.max(o.bond, BOND[0]);
  return p;
}
// ---------------------------------------------------------------- the people by the fire
export const memoryReady = (s: State, id: string): boolean => { const o = s.owned[id]; return !!o && o.mem < 3 && o.bond >= BOND[o.mem]; };
/** A memory comes back. Worth a little strength and 1 insight. Returns which one it was. */
export function remember(s: State, id: string): number {
  if (!memoryReady(s, id)) return -1;
  s.insight++;
  return s.owned[id].mem++;
}
/** Rook melts three spare copies into one charm of the next rarity. */
export function recast(s: State, id: string, rnd: () => number = Math.random): string | null {
  const c = s.charms[id], next = c && RARITIES[RARITIES.indexOf(CHARM[id].rarity) + 1];
  if (!c || !next || c.n < 3) return null;
  c.n -= 3;
  const list = CHARMS.filter((x) => x.rarity === next), fresh = list.filter((x) => !s.charms[x.id]), from = fresh.length ? fresh : list;
  const got = from[Math.floor(rnd() * from.length)].id;
  gainCharm(s, got);
  return got;
}
export const brewCost = (s: State): number => Math.round(stageGoods(Math.max(1, s.best)) * 6);
export function brew(s: State, id: string): boolean {
  if (!BREWS.some((b) => b.id === id) || s.timber < brewCost(s)) return false;
  s.timber -= brewCost(s);
  s.brew = { id, left: brewFights(s) };
  s.stats.brews++;
  return true;
}
/** Use the other move in this slot. */
export function swapMove(s: State, id: string, i: number): boolean {
  const o = s.owned[id];
  if (!o || !LEARN[i] || o.lv < LEARN[i]) return false;
  o.kit[i] = o.kit[i] ? 0 : 1;
  return true;
}
export const needsPath = (s: State, id: string): boolean => !!s.owned[id] && !s.owned[id].path && formOf(s.owned[id].lv) > 0;
/** The first choice is free, changing your mind costs about three levels. */
export const pathCost = (s: State, id: string): number => (s.owned[id].path ? 3 * levelCost(id, s.owned[id].lv) : 0);
export function choosePath(s: State, id: string, p: 1 | 2): boolean {
  const o = s.owned[id];
  if (!o || !formOf(o.lv) || o.path === p || s.essence < pathCost(s, id)) return false;
  s.essence -= pathCost(s, id);
  o.path = p;
  return true;
}
/** Seconds of building work every won fight is worth. */
export const hurrySecs = (s: State): number => 45 * hearthOf(s);
export function hurry(s: State): number {
  const v = hurrySecs(s);
  let used = 0;
  for (const p of s.base) if (p && p.left > 0) { used = Math.max(used, Math.min(v, p.left)); p.left -= v; if (p.left <= 0) finishBuild(s, p); }
  if (s.raise && s.raise.left > 0) { used = Math.max(used, Math.min(v, s.raise.left)); s.raise.left = Math.max(0, s.raise.left - v); }
  return used;
}

// ---------------------------------------------------------------- creatures
export type Qty = 1 | 10 | 'max';
export function levelPlan(s: State, id: string, q: Qty): { n: number; cost: number } {
  const lv = s.owned[id].lv, room = levelCap(s) - lv;
  if (room <= 0) return { n: 0, cost: 0 };
  let n = 0, cost = 0;
  const want = q === 'max' ? room : Math.min(room, q);
  while (n < want) {
    const c = levelCost(id, lv + n);
    if (q === 'max' && n > 0 && cost + c > s.essence) break;
    cost += c;
    n++;
  }
  return { n, cost };
}
export function levelUp(s: State, id: string, q: Qty): number {
  const p = levelPlan(s, id, q);
  if (!p.n || p.cost > s.essence) return 0;
  s.essence -= p.cost;
  s.owned[id].lv += p.n;
  return p.n;
}
export const busyWith = (s: State, id: string): 'team' | 'work' | 'trip' | null =>
  s.team.includes(id) ? 'team' : s.trips.some((t) => t.id === id) ? 'trip' : s.base.some((p) => p?.worker === id) ? 'work' : null;
/** Put a creature in team place i. Swaps when it already has a place. */
export function setTeam(s: State, id: string, i: number, slots: number): boolean {
  if (!s.owned[id] || i >= slots || s.trips.some((t) => t.id === id) || s.run) return false;
  for (const p of s.base) if (p?.worker === id) p.worker = null;
  const at = s.team.indexOf(id);
  if (at === i) return false;
  if (at >= 0) {
    if (i >= s.team.length) return false;
    [s.team[at], s.team[i]] = [s.team[i], s.team[at]];
  } else if (i < s.team.length) s.team[i] = id;
  else s.team.push(id);
  return true;
}
export function leaveTeam(s: State, id: string): boolean {
  if (s.team.length < 2 || !s.team.includes(id) || s.run) return false;
  s.team = s.team.filter((t) => t !== id);
  return true;
}
export function starUp(s: State, id: string): boolean {
  const o = s.owned[id], need = STAR_COST[o.star];
  if (need === undefined || o.copies < need) return false;
  o.copies -= need;
  o.star++;
  return true;
}

// ---------------------------------------------------------------- charms
export const charmSlots = (s: State): number => (levelOf(s, 'forge') >= 5 ? 2 : 1);
export function wear(s: State, id: string, charm: string): boolean {
  if (!s.charms[charm] || !s.owned[id] || s.run) return false;
  const o = s.owned[id];
  if (o.charms.includes(charm)) {
    o.charms = o.charms.filter((c) => c !== charm);
    return true;
  }
  for (const k of Object.keys(s.owned)) s.owned[k].charms = s.owned[k].charms.filter((c) => c !== charm);
  o.charms.push(charm);
  while (o.charms.length > charmSlots(s)) o.charms.shift();
  return true;
}
export function charmCost(s: State, id: string): { stone: number; copies: number } {
  const lv = s.charms[id].lv, r = RARITIES.indexOf(CHARM[id].rarity);
  return { stone: Math.round(40 * (1 + r * 0.5) * Math.pow(2, lv - 1)), copies: lv >= 6 ? 2 : lv >= 3 ? 1 : 0 };
}
export function upCharm(s: State, id: string): boolean {
  const c = s.charms[id];
  if (!c || c.lv >= Math.min(MAX_BUILD, levelOf(s, 'forge'))) return false;
  const p = charmCost(s, id);
  if (s.stone < p.stone || c.n < p.copies) return false;
  s.stone -= p.stone;
  c.n -= p.copies;
  c.lv++;
  return true;
}

// ---------------------------------------------------------------- rifts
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
  isNew: boolean;
  shiny: boolean;
  rarity: Rarity;
}
export function openRift(s: State, st: Stats, rnd: () => number = Math.random): Pull | null {
  if (s.keys < 1) return null;
  s.keys--;
  s.pity++;
  const o = odds(st.mods.luck ?? 0);
  let rarity: Rarity = 'common';
  if (s.pity >= PITY) rarity = rnd() < 0.04 ? 'mythic' : 'legendary';
  else {
    let x = rnd();
    for (const r of RARITIES) {
      x -= o[r];
      rarity = r;
      if (x < 0) break;
    }
  }
  if (rarity === 'legendary' || rarity === 'mythic') s.pity = 0;
  let pool = SPECIES.filter((x) => x.rarity === rarity && canCome(s, x.id));
  // Whoever stands at your gate is not in the rift, unless you asked for it.
  const gate = s.gate.guest?.sp, away = pool.filter((x) => x.id !== gate || x.id === s.wish);
  if (away.length) pool = away;
  // The very first rifts always bring someone new, so the third team place is never empty. The third brings a copy, so that everyone learns what copies are for.
  if (s.stats.pulls < 2) pool = SPECIES.filter((x) => !s.owned[x.id] && canCome(s, x.id) && x.rarity === (s.stats.pulls ? 'rare' : 'common'));
  if (s.stats.pulls === 2 && !Object.values(s.owned).some((o) => o.star || o.copies)) pool = SPECIES.filter((x) => s.team.includes(x.id) && RARITIES.indexOf(x.rarity) < 2);
  if (!pool.length) pool = SPECIES.filter((x) => x.rarity === rarity && about(s, x.id));
  // With so many kinds around, a wish keeps the one you are after within reach.
  const wished = pool.find((x) => x.id === s.wish);
  const sp = wished && rnd() < WISH ? wished : pool[Math.floor(rnd() * pool.length)];
  const shiny = rnd() < SHINY_ODDS + (st.mods.shiny ?? 0);
  s.stats.pulls++;
  return welcome(s, sp.id, shiny);
}

/** Commons and Rares only come from places you have reached. Epics and better travel from anywhere, but nobody who sleeps by day gets up for a Rift. */
export const reached = (s: State, id: string): boolean => s.best >= 60 || !HOME_OF[id] || REGIONS.findIndex((r) => r.id === HOME_OF[id]) <= regionOf(s.best + 1);
export const canCome = (s: State, id: string): boolean => about(s, id) && (RARITIES.indexOf(SP[id].rarity) >= 2 || reached(s, id));
/** When a rift brings the rarity of your wish, this is the chance that it is the one you wished for. */
export const WISH = 0.5;
export function setWish(s: State, id: string | null): void {
  s.wish = id && SPECIES.some((x) => x.id === id) ? id : null;
}
/** The album. A full page pays once and makes everyone stronger for good. */
export const setHave = (s: State, page: string): number => PAGE[page].filter((id) => s.owned[id]).length;
export const setReady = (s: State, page: string): boolean => !s.sets.includes(page) && setHave(s, page) === PAGE[page].length;
export function claimSet(s: State, page: string): boolean {
  if (!setReady(s, page)) return false;
  s.sets.push(page);
  s.keys += pageWorth(page).keys;
  return true;
}

// ---------------------------------------------------------------- skills
export const spentInsight = (s: State): number => TREE.reduce((a, n) => a + n.cost * (s.tree[n.id] ?? 0), 0);
export const freeInsight = (s: State): number => s.insight - spentInsight(s);
export const nodeOpen = (s: State, id: string): boolean => {
  const req = NODE[id].req;
  return !req || (s.tree[req] ?? 0) >= Math.min(3, NODE[req].max);
};
export function buyNode(s: State, id: string): boolean {
  const n = NODE[id];
  if (!nodeOpen(s, id) || (s.tree[id] ?? 0) >= n.max || freeInsight(s) < n.cost || (n.ex && s.tree[n.ex])) return false;
  s.tree[id] = (s.tree[id] ?? 0) + 1;
  return true;
}
export function respec(s: State): void {
  s.tree = {};
}

// ---------------------------------------------------------------- the sanctuary
export function buildCost(b: BuildId, lv: number, st: Stats): { timber: number; stone: number; secs: number } {
  const d = BUILD[b], k = Math.pow(3.2, lv) * (1 - Math.min(0.5, st.mods.build ?? 0));
  return { timber: Math.round(d.timber * k), stone: Math.round(d.stone * k), secs: Math.min(86400, d.secs * (b === 'hearth' ? 1 : lv ? 4 : 1) * Math.pow(3, lv)) * (1 - Math.min(0.6, st.mods.haste ?? 0)) };
}
export const landOpen = (s: State, i: number): boolean => LAND.indexOf(i) < landCount(s);
export const busyBuilders = (s: State): number => s.base.filter((p) => p && p.left > 0).length;
export const allowed = (s: State, b: BuildId): number => BUILD[b].at.filter((h) => h <= hearthOf(s)).length;
export type Why = 'ok' | 'land' | 'count' | 'max' | 'hearth' | 'builder' | 'goods' | 'busy';
export function canBuild(s: State, st: Stats, i: number, b: BuildId): Why {
  if (!landOpen(s, i) || s.base[i]) return 'land';
  if (s.base.filter((p) => p?.b === b).length >= allowed(s, b)) return 'count';
  return pay(s, st, b, 0);
}
export function canUpgrade(s: State, st: Stats, i: number): Why {
  const p = s.base[i];
  if (!p) return 'land';
  if (p.left > 0) return 'busy';
  if (p.lv >= MAX_BUILD) return 'max';
  if (p.b !== 'hearth' && p.lv >= hearthOf(s)) return 'hearth';
  return pay(s, st, p.b, p.lv);
}
function pay(s: State, st: Stats, b: BuildId, lv: number): Why {
  if (busyBuilders(s) >= st.builders) return 'builder';
  const c = buildCost(b, lv, st);
  return s.timber < c.timber || s.stone < c.stone ? 'goods' : 'ok';
}
function finishBuild(s: State, p: Plot): void {
  p.left = 0;
  p.lv++;
  s.stats.built++;
  if (p.b === 'library') s.insight++;
}
export function build(s: State, st: Stats, i: number, b: BuildId): boolean {
  if (canBuild(s, st, i, b) !== 'ok') return false;
  const c = buildCost(b, 0, st);
  s.timber -= c.timber;
  s.stone -= c.stone;
  s.base[i] = { b, lv: 0, left: Math.max(1, c.secs), worker: null, bank: 0 };
  return true;
}
export function upgrade(s: State, st: Stats, i: number): boolean {
  if (canUpgrade(s, st, i) !== 'ok') return false;
  const p = s.base[i]!, c = buildCost(p.b, p.lv, st);
  s.timber -= c.timber;
  s.stone -= c.stone;
  p.left = Math.max(1, c.secs);
  return true;
}
/** Move a building, or swap two. Free, always. */
export function move(s: State, a: number, b: number): boolean {
  if (a === b || !s.base[a] || !landOpen(s, b)) return false;
  [s.base[a], s.base[b]] = [s.base[b], s.base[a]];
  return true;
}
export function assign(s: State, i: number, id: string | null): boolean {
  const p = s.base[i];
  if (!p || !BUILD[p.b].worker) return false;
  if (id) {
    const w = busyWith(s, id);
    if (!s.owned[id] || w === 'team' || w === 'trip') return false;
    for (const q of s.base) if (q?.worker === id) q.worker = null;
  }
  p.worker = id;
  return true;
}
export function collect(s: State, st: Stats, i: number): { kind: 'essence' | 'timber' | 'stone'; v: number } | null {
  const p = s.base[i], kind = p && BUILD[p.b].makes;
  if (!p || !kind || p.bank < 1) return null;
  const v = kind === 'essence' ? p.bank : Math.min(p.bank, Math.max(0, st.cap - s[kind]));
  if (v < 1) return null;
  s[kind] += v;
  p.bank -= v;
  return { kind, v };
}
/** A good place for this building: the open tile with the best neighbours. */
export function bestTile(s: State, b: BuildId): number {
  let best = -1, top = -9;
  LAND.slice(0, landCount(s)).forEach((i) => {
    if (s.base[i]) return;
    const v = nearFor(s, i, b);
    if (v > top) { top = v; best = i; }
  });
  return best;
}
export function nearFor(s: State, i: number, b: BuildId): number {
  const c = { ...s, base: s.base.slice() };
  c.base[i] = { b, lv: 1, left: 0, worker: null, bank: 0 };
  return nearAll(c, i);
}
/** What standing here does for this building and for everything around it. */
const nearAll = (s: State, i: number): number => nearBonus(s, i, s.base[i]!.b) + neighbours(i).reduce((a, j) => a + (s.base[j] ? BUILD[s.base[j]!.b].near[s.base[i]!.b] ?? 0 : 0), 0);

// ---------------------------------------------------------------- patrol, expeditions
/** Per hour, from the furthest stage you have cleared. */
export function patrolRate(s: State, st: Stats): { essence: number; timber: number; stone: number } {
  const b = Math.max(1, s.best);
  return { essence: stageEssence(b) * IDLE.patrol * (1 + (st.mods.essence ?? 0)), timber: stageGoods(b) * 5 * (1 + (st.mods.timber ?? 0)), stone: stageGoods(b) * 4 * (1 + (st.mods.stone ?? 0)) };
}
export function claimPatrol(s: State, st: Stats, rnd: () => number = Math.random): Loot | null {
  if (s.patrol < 60) return null;
  const h = s.patrol / 3600, r = patrolRate(s, st);
  const l = loot({ essence: r.essence * h, timber: r.timber * h, stone: r.stone * h, xp: (8 + s.best * 2) * 2 * h });
  if (rnd() < h * 0.03) l.charms.push(rollCharm(s, rnd));
  s.patrol = 0;
  return give(s, st, l);
}
export function startTrip(s: State, st: Stats, id: string, k: number): boolean {
  if (s.trips.length >= st.tripSlots || !s.owned[id] || !TRIPS[k]) return false;
  const w = busyWith(s, id);
  if (w === 'team' || w === 'trip') return false;
  for (const p of s.base) if (p?.worker === id) p.worker = null;
  s.trips.push({ id, k, left: TRIPS[k].hours * 3600 });
  return true;
}
export function tripLoot(s: State, st: Stats, id: string, k: number): Loot {
  const r = patrolRate(s, st), el = SP[id].el, t = TRIPS[k];
  const q = t.hours * 0.8 * (1 + 0.15 * RARITIES.indexOf(SP[id].rarity) + 0.05 * s.owned[id].star + 0.01 * s.owned[id].lv) * (1 + (st.mods.trip ?? 0));
  const w = (a: string): number => (el === 'hollow' ? 1.4 : el === a ? 2 : 0.6);
  return loot({ essence: r.essence * q * w('tide'), timber: r.timber * q * w('bloom'), stone: r.stone * q * w('ember') });
}
export function claimTrip(s: State, st: Stats, i: number, rnd: () => number = Math.random): Loot | null {
  const t = s.trips[i];
  if (!t || t.left > 0) return null;
  const l = tripLoot(s, st, t.id, t.k), d = TRIPS[t.k];
  const lucky = SP[t.id].el === 'storm' || SP[t.id].el === 'hollow' ? 1.4 : 1;
  if (rnd() < d.key * lucky) l.keys++;
  if (rnd() < d.charm * lucky) l.charms.push(rollCharm(s, rnd));
  s.trips.splice(i, 1);
  s.stats.trips++;
  return give(s, st, l);
}

// ---------------------------------------------------------------- sieges: the Wraiths come to you
export const SIEGE_EVERY = 6 * 3600;
/** From the first boss on they lay siege, every six hours. Before that a few stragglers follow you home, once after every stage. */
export const siegeTimed = (s: State): boolean => s.best >= 10;
export const strayTime = (s: State): boolean => s.best >= 2 && s.best < 10;
export const siegeOpen = (s: State): boolean => s.best >= 2;
export const siegeReady = (s: State): boolean => (siegeTimed(s) ? s.siege >= SIEGE_EVERY : strayTime(s) && s.early < s.best);
/** The one thing that is to be won besides essence: a set of regalia the first time, and something small after each of the first stages. */
export type Prize = 'robe' | 'key' | 'stay' | 'charm';
const STRAY_PRIZE: readonly Prize[] = ['stay', 'key', 'stay', 'key', 'stay', 'charm', 'stay', 'key'];
export const prizeOf = (s: State): Prize | null => (!s.robe ? 'robe' : strayTime(s) ? STRAY_PRIZE[s.best - 2] : null);
export const siegeLevel = (s: State): number => Math.max(1, stageLevel(s.best) * 0.93 - 2);
export function startSiege(s: State, st: Stats, rnd?: () => number): Fight {
  const lv = siegeLevel(s);
  return new Fight({ heroes: heroUnits(s, st.mods), waves: strayTime(s) ? strayWaves(lv, s.best) : siegeWaves(lv, s.stats.sieges, s.best >= 60), flasks: st.flasks, tower: st.tower, ...kept(s, lv), rnd });
}
/** `guests` are those who may stay when that is what there is to win. */
export function winSiege(s: State, st: Stats, f: Fight, rnd: () => number = Math.random, guests: string[] = []): { loot: Loot; hurried: number } {
  if (prizeOf(s) === 'stay') s.stay = guests.slice(0, 5);
  tally(s, f, true);
  return siegePays(s, st, spoils(f), !strayTime(s) && rnd() < 0.5 ? rollCharm(s, rnd) : null, rnd);
}
function siegePays(s: State, st: Stats, pay: number, charm: string | null, rnd: () => number = Math.random, keys = 2): { loot: Loot; hurried: number } {
  const prize = prizeOf(s);
  if (prize === 'robe') s.robe = 1;
  if (strayTime(s)) {
    s.early = s.best;
    s.turned = 0;
    const l = loot({ essence: stageEssence(s.best) * 1.5 * (1 + (st.mods.essence ?? 0)) * pay, timber: stageGoods(s.best), stone: stageGoods(s.best) * 0.8, keys: prize === 'key' ? 1 : 0, xp: 8 + s.best * 2, charms: prize === 'charm' ? [rollCharm(s, rnd)] : [] });
    give(s, st, l);
    return { loot: l, hurried: 0 };
  }
  s.siege = 0;
  s.stats.sieges++;
  const l = loot({ essence: stageEssence(Math.max(1, s.best)) * IDLE.siege * (1 + (st.mods.essence ?? 0)) * pay, timber: st.cap * 0.25, stone: st.cap * 0.2, keys, xp: (8 + s.best * 2) * 4 });
  if (charm) l.charms.push(charm);
  give(s, st, l);
  return { loot: l, hurried: hurry(s) };
}

/** They break off, regroup and return sooner than a fresh siege would. */
export function loseSiege(s: State, f: Fight): void {
  tally(s, f, false);
  // Stragglers are in no hurry: they wait until you try again.
  if (strayTime(s)) return;
  s.siege = SIEGE_EVERY * 0.75;
}
/**
 * The other way to meet a siege: hold the gate in time with the music, see src/night/siege.ts. It pays the same, but where
 * a fight may turn up a charm, one of those you won over may stay. `stay` is kept until you have chosen. `sworn`: the vows it was held with.
 */
export function winGate(s: State, st: Stats, x: { perfects: number; pay: number; stay: string[]; sworn?: readonly OathId[] }): { loot: Loot; hurried: number } {
  s.stats.wins++;
  earnThrow(s);
  cook(s);
  for (const id of s.team) if (s.owned[id] && id !== s.friend) s.owned[id].bond++;
  if (s.friend && s.owned[s.friend]) s.owned[s.friend].bond += closer(s);
  s.stats.perfects += x.perfects;
  if (!strayTime(s)) { if (!s.seen.includes('held')) s.seen.push('held'); s.stay = x.stay.slice(0, 5); } else if (prizeOf(s) === 'stay') s.stay = x.stay.slice(0, 5);
  const v = x.sworn ?? [], key = v.length === OATHS.length && seals(s.stars, ++s.sealed) % SEALS_PER_KEY === 0;
  return siegePays(s, st, x.pay * oathPay(v), null, undefined, key ? 3 : 2);
}
/** Vows at the gate are for whoever has held it before. Nobody needs one. */
export const mayOath = (s: State): boolean => siegeTimed(s) && s.seen.includes('held');
export function swearGate(s: State, id: OathId): boolean {
  if (!mayOath(s)) return false;
  s.oath = s.oath.includes(id) ? s.oath.filter((x) => x !== id) : [...s.oath, id];
  return true;
}
/** Until you have held the gate once, they wait for you to try again. */
export function loseGate(s: State, perfects: number): boolean {
  s.stats.losses++;
  fell(s);
  s.stats.perfects += perfects;
  const wait = strayTime(s) || !s.seen.includes('held');
  if (strayTime(s)) s.turned = Math.min(9, s.turned + 1);
  if (!wait) s.siege = SIEGE_EVERY * 0.75;
  return wait;
}
/** One of those from the last siege stays for good. */
export function letStay(s: State, id: string): Pull | null {
  if (!s.stay.includes(id)) return null;
  s.stay = [];
  return welcome(s, id, false);
}

// ---------------------------------------------------------------- the Descent
export const deepOpen = (s: State): boolean => levelOf(s, 'loom') >= 1;
export function enterDeep(s: State, st: Stats): boolean {
  if (s.run || !deepOpen(s)) return false;
  s.run = { floor: 1, lv: deepStart(s.best), hp: Object.fromEntries(s.team.map((id) => [id, 1])), boons: [], offer: [], flasks: st.flasks };
  return true;
}
/** Levels the Wraiths gain per floor, how much harder that makes them hit than on the road, and the health of a boss, who would be a wall without the rest of a road behind you. */
export const DEEP = { step: 2.4, more: 0.05, boss: 0.6, flat: [46, 70] };
/** Where it begins for whoever has come that far. It follows the road, but goes straight on where that climbs faster than anybody grows: nobody gets less deep by getting further. */
export function deepStart(best: number): number {
  const at = (n: number): number => stageLevel(n) * 0.78 - 3, [a, b] = DEEP.flat;
  return Math.max(1, best > a && best < b ? at(a) + ((at(b) - at(a)) * (best - a)) / (b - a) : at(best));
}
export const deepLevel = (s: State): number => (s.run ? s.run.lv + s.run.floor * DEEP.step : 1);
export const boonMods = (s: State): Mods => (s.run?.boons ?? []).reduce<Mods>((a, id) => add(a, BOON[id].mods), {});
/** How often somebody you know already is at home on its floor. Now and then, so that it can grow as well. */
export const AGAIN: Record<Rarity, number> = { common: 1, rare: 0.25, epic: 0.2, legendary: 0.12, mythic: 0.05 };
const deepSeed = (s: State): number => Math.floor(s.run!.lv * 977) + s.stats.pulls;
/** Six creatures have never been up. Each has a floor of its own, and is always there until you know it. */
export function dweller(s: State): string | null {
  const run = s.run, id = run && run.met !== run.floor ? DEEP_KIN.find((k) => DEEP_AT[k] === run.floor) : undefined;
  return run && id && (!s.owned[id] || seeded(deepSeed(s) * 31 + run.floor * 7717 + s.stats.wins)() < AGAIN[SP[id].rarity]) ? id : null;
}
/** The first floor from here on down where somebody lives that you do not know yet. */
export const nextHome = (s: State): number => Math.min(...DEEP_KIN.filter((k) => !s.owned[k] && DEEP_AT[k] > (s.run?.floor ?? 0)).map((k) => DEEP_AT[k]));
/** Who waits on the floor where you are now. */
export function deepFoes(s: State): Foe[][] {
  const run = s.run!, lv = deepLevel(s), waves = deepWaves(run.floor, lv, deepSeed(s), s.best >= 60), id = dweller(s);
  if (id) waves[0][0] = { sp: id, lv, rank: 0, stray: { shiny: false } };
  return waves;
}
export function startDeep(s: State, st: Stats, rnd?: () => number): Fight {
  const run = s.run!, m = boonMods(s), lv = deepLevel(s);
  return new Fight({ heroes: heroUnits(s, st.mods, m, run.hp), waves: deepFoes(s), flasks: run.flasks, ...kept(s, lv, 1 + DEEP.more * (run.floor - 1)), body: run.floor % 10 ? 1 : DEEP.boss, rnd });
}
/** What the Descent pays when you come back up. */
export function deepLoot(s: State, st: Stats): Loot {
  const n = (s.run?.floor ?? 1) - 1, r = patrolRate(s, st);
  const l = loot({ essence: r.essence * 0.22 * n, timber: r.timber * 0.25 * n, stone: r.stone * 0.25 * n, xp: (6 + s.best) * n });
  // Keys and insight are for new depths only.
  for (let f = s.deep + 1; f <= n; f++) {
    if (f % 5 === 0) l.keys++;
    if (f % 3 === 0) l.insight++;
  }
  return l;
}
export function winDeep(s: State, f: Fight, rnd: () => number = Math.random): void {
  const run = s.run!;
  tally(s, f, true);
  for (const h of f.heroes) run.hp[h.sp] = Math.min(1, Math.max(0.15, h.hp / h.max) + 0.12);
  run.flasks = f.flasks + (run.floor % 5 === 0 ? 1 : 0);
  const big = run.floor % 5 === 0;
  const pool = BOONS.filter((b) => b.big === big || (!big && rnd() < 0.12));
  run.offer = [];
  while (run.offer.length < 3) {
    const b = pool[Math.floor(rnd() * pool.length)].id;
    if (!run.offer.includes(b)) run.offer.push(b);
  }
  run.floor++;
}
export function takeBoon(s: State, id: string): boolean {
  if (!s.run?.offer.includes(id)) return false;
  s.run.boons.push(id);
  s.run.flasks += BOON[id].mods.flask ?? 0;
  s.run.offer = [];
  return true;
}
export function leaveDeep(s: State, st: Stats, rnd: () => number = Math.random): { loot: Loot; floors: number; record: boolean } {
  const floors = s.run!.floor - 1, l = deepLoot(s, st), record = floors > s.deep;
  if (floors >= 5) l.charms.push(rollCharm(s, rnd));
  if (floors >= 15) l.charms.push(rollCharm(s, rnd));
  s.deep = Math.max(s.deep, floors);
  s.run = null;
  give(s, st, l);
  return { loot: l, floors, record };
}

// ---------------------------------------------------------------- time
/** Let `dt` seconds pass, whether the game is open or not. Returns the buildings that were finished. */
export function passTime(s: State, st: Stats, dt: number): BuildId[] {
  const done: BuildId[] = [];
  s.base.forEach((p, i) => {
    if (!p) return;
    if (p.lv > 0 && BUILD[p.b].makes) {
      const cap = bankCap(s, i, p, st);
      if (p.bank < cap) p.bank = Math.min(cap, p.bank + (makeRate(s, i, p, st.mods) / 60) * dt);
    }
    if (p.left > 0) {
      p.left -= dt;
      if (p.left <= 0) {
        finishBuild(s, p);
        done.push(p.b);
      }
    }
  });
  if (s.raise) s.raise.left = Math.max(0, s.raise.left - dt);
  if (s.best >= 1) s.patrol = Math.min(st.hours * 3600, s.patrol + dt);
  for (const t of s.trips) t.left = Math.max(0, t.left - dt);
  if (siegeTimed(s)) s.siege = Math.min(SIEGE_EVERY, s.siege + dt);
  if (s.gate.guest?.out) s.gate.guest.left = Math.max(0, s.gate.guest.left - dt);
  s.keyT += dt;
  const n = Math.floor(s.keyT / st.keyEvery);
  s.keyT -= n * st.keyEvery;
  s.keys += n;
  return done;
}
/** Settle everything that happened while the game was closed. */
export function comeBack(s: State, st: Stats, now: number): { secs: number; done: BuildId[]; keys: number; bowl: boolean } {
  const secs = Math.max(0, (now - s.t) / 1000), keys = s.keys, had = emptyBowl(s);
  // Nothing fills for longer than a month, however far the clock has jumped.
  const done = passTime(s, st, Math.min(secs, 30 * 86400));
  s.t = now;
  return { secs, done, keys: s.keys - keys, bowl: !had && emptyBowl(s) };
}
