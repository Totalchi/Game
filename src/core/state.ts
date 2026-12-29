import { HARD } from './hard';
import { OATH, VOW, VOW_AT, VOW_MAX, type OathId, type VowId } from './vows';
import { DICE_EVERY, DICE_MAX, FACES, LANTERNS, TOP, carryOver, freshDice, type Dice } from './dice';
import { FOLK, HEARTS } from './folk';
import { ARRIVE } from './arrive';
import { GARDEN_HEARTS, HOME_MAX, HOUSES, VILLAGE, comfort, homeLv, homeOf } from './homes';
import { PAIRS, SUPPER_EVERY, SUPPER_MAX } from './supper';
import { PEOPLE } from './tale';
import { KEEP, OLD_DAYS } from './olddays';
import { catchUp, cleanName } from './saga';
import { TASKS, TASK_IDS, TRACKS, type Bounty, type Task } from './book';
import { BLESSINGS, BLESS_FIGHTS, WAY_IDS, type WayId } from './ways';
import { freshGate, readGate, type Gate } from './gate';
import { freshLog, readLog, type Log } from './journey';
import { PEOPLE_SP, BUILD, BOON, CHARM, COLS, LAND, MAX_BUILD, MAX_LEVEL, NODE, ROWS, SP, STAR_COST, STRAY_MAX, TREE, TRIPS, kindOf, type BuildId, type Who } from './data';
import { PAGE } from './nightfolk';
import { freshPost, readPost, type Post } from './letters';
import { PEN_IDS } from './pen';
import { canWear, forSale, isRegalia, type RegaliaId } from './regalia';

export interface Owned {
  /** The regalia it wears, if any. */
  look?: RegaliaId;
  lv: number;
  star: number;
  copies: number;
  shiny: boolean;
  charms: string[];
  /** Which of its two moves it uses in each slot. */
  kit: number[];
  /** 0 until chosen, then 1 or 2. */
  path: number;
  /** Fights won together, and how many memories came back. */
  bond: number;
  mem: number;
}
/** A Wraith that kept its colour and can be bound. */
export interface Stray {
  st: number;
  sp: string;
  shiny: boolean;
}
export interface Plot {
  b: BuildId;
  lv: number;
  /** Seconds of building work left; 0 when idle. */
  left: number;
  worker: string | null;
  /** Goods waiting to be collected. */
  bank: number;
}
export interface Trip {
  id: string;
  k: number;
  left: number;
}
/** One trip down the Loom. */
export interface Run {
  floor: number;
  lv: number;
  hp: Record<string, number>;
  boons: string[];
  /** Boons offered right now; empty when the next fight is waiting. */
  offer: string[];
  flasks: number;
  /** The last floor on which somebody came along with you, so that it is empty from then on. */
  met?: number;
}
export interface State {
  v: 6;
  /** Wall clock (ms) of the last save. */
  t: number;
  essence: number;
  timber: number;
  stone: number;
  keys: number;
  keyT: number;
  insight: number;
  lvl: number;
  xp: number;
  /** Highest stage cleared. */
  best: number;
  /** Three flags per cleared stage: won, nobody fainted, fast. */
  stars: number[];
  owned: Record<string, Owned>;
  team: string[];
  base: (Plot | null)[];
  tree: Record<string, number>;
  charms: Record<string, { lv: number; n: number }>;
  patrol: number;
  trips: Trip[];
  siege: number;
  /** The last stage after which stragglers were turned away at the gate. Only counts before the first boss. */
  early: number;
  /** Times you lost to the ones that are waiting at your gate now. Some of them go home each time, see siege.ts. */
  turned: number;
  /** Sets of regalia you own, and the one you may choose at the gate: not won yet, won, chosen. */
  robes: RegaliaId[];
  robe: 0 | 1 | 2;
  /** Who was won over at the gate in the last siege: one of them may stay. */
  stay: string[];
  run: Run | null;
  deep: number;
  goal: number;
  /** Which list of goals and story this save has met. */
  gv: number;
  /** Your own name, once you have it back. */
  name: string;
  /** Per person by the fire: hearts, and the errand they asked for. */
  folk: Record<string, { n: number; from: number; on: boolean }>;
  /** How good a home everybody has: 1 for a tent up to 5. Being in here means having been let in, see homes.ts. */
  homes: Partial<Record<Who, number>>;
  /** The home that is being built. At 0 seconds it waits until you come and look. */
  raise: { who: Who; left: number } | null;
  /** How much of a village there is between the homes. */
  village: number;
  /** Wins since the last supper, and who sat next to whom. */
  supper: { n: number; got: string[] };
  seen: string[];
  pity: number;
  tut: number;
  strays: Stray[];
  /** Wins since the last sighting. */
  scent: number;
  /** 0 until Mourne's question is answered, then 1 (held) or 2 (rested). */
  ending: number;
  /** What you decided under the First Bell: 0 until then, otherwise the place in LAST plus one. */
  last: number;
  /** What Ilse brewed, and for how many fights it lasts. */
  brew: { id: string; left: number } | null;
  /** Where the road split, and which way was taken (-1: not yet). */
  fork: { a: WayId; b: WayId; seed: number; pick: number } | null;
  /** Repeat wins since the last split. */
  steps: number;
  /** A shrine's blessing, and for how many fights it lasts. */
  bless: { id: string; left: number } | null;
  /** Quill's stock: which one, what is sold out, and the stage it was priced for. */
  shop: { n: number; got: number[]; lv: number };
  /** Pages claimed per track in Pim's book. */
  book: Record<string, number>;
  /** Bram's three open tasks, and how many were ever handed out. */
  bounties: Bounty[];
  paid: number;
  /** The Long Watch: this week, best run, prizes paid, and the best ever. */
  week: { n: number; best: number; got: number; top: number };
  /** Whether the last lesson behind the torn page was learned. */
  echo: boolean;
  /** Memories of the old days you have lived through, and the keepsakes your team carries. */
  old: string[];
  keep: string[];
  /** What you have sworn for your next fight on the road, see vows.ts. */
  vow: VowId[];
  /** The same for the gate, and how often you held it with everything sworn: every time leaves a seal. */
  oath: OathId[];
  sealed: number;
  /** Whether somebody chose the calm way: stages without a rule of their own, see hard.ts. */
  calm: boolean;
  /** The stage that was lost last, and how many times in a row. */
  tries: [stage: number, n: number];
  /** Who you hope to meet in the rift. */
  wish: string | null;
  /** Regions whose ten creatures were all found, and paid for. */
  sets: string[];
  /** Jory's dice. */
  dice: Dice;
  /** Who stands at the gate, see gate.ts. */
  gate: Gate;
  /** The diary of this save, see journey.ts. */
  log: Log;
  /** The creature Pim looks after. */
  friend: string | null;
  /** Duels by letter: what came, what went out, and how you sign. */
  post: Post;
  /** How this player taps: share of Perfects, share of Goods, and how many ms late on average. Only used to be honest about odds and fair to slow screens. */
  hand: [number, number, number];
  stats: { wins: number; perfects: number; parries: number; reactions: number; breaks: number; pulls: number; sieges: number; trips: number; built: number; play: number; bound: number; losses: number; kind: number; bounties: number; games: number; brews: number; buys: number; met: number };
  opts: { shake: boolean; fast: boolean; auto: boolean; relax: boolean; voice: boolean; read: boolean };
  /** Loudness from 0 to 1, and the size of story text (0, 1 or 2). */
  set: { music: number; sfx: number; voice: number; text: number };
}
const TILES = COLS * ROWS;
/** Goals that were added in between later on: where, so that an older save keeps its place. */
const GV = 3, NEW_GOALS: readonly number[][] = [[15, 17], [21]];
/** Keepsakes you can carry at the same time. */
export const keepRoom = (s: { best: number }): number => (s.best >= 90 ? 2 : 1);
const NODES_EX = TREE.filter((n) => n.ex).map((n) => [n.id, n.ex!] as const);
/** The most ms a screen may be early or (twice that) late. */
export const LAG = 35;
export const own = (lv = 1, shiny = false): Owned => ({ lv, star: 0, copies: 0, shiny, charms: [], kit: [0, 0, 0, 0], path: 0, bond: 0, mem: 0 });

export function fresh(now: number): State {
  const base: (Plot | null)[] = Array.from({ length: TILES }, () => null);
  base[LAND[0]] = { b: 'hearth', lv: 1, left: 0, worker: null, bank: 0 };
  return {
    v: 6, t: now, essence: 30, timber: 60, stone: 40, keys: 0, keyT: 0, insight: 0, lvl: 1, xp: 0, best: 0, stars: [],
    owned: { ashling: own(), drippet: own() }, team: ['ashling', 'drippet'], base, tree: {}, charms: {},
    patrol: 0, trips: [], siege: 0, early: 0, turned: 0, robes: [], robe: 0, stay: [], run: null, deep: 0, goal: 0, gv: GV, name: '', folk: {}, homes: {}, raise: null, village: 0, supper: { n: 0, got: [] }, seen: [], pity: 0, tut: 0, strays: [], scent: 0, ending: 0, last: 0, brew: null, friend: null, post: freshPost(), wish: null, sets: [], dice: freshDice(), gate: freshGate(), log: freshLog(now), fork: null, steps: 0, bless: null, shop: { n: -1, got: [], lv: 1 }, week: { n: 0, best: 0, got: 0, top: 0 }, echo: false, book: {}, bounties: [], paid: 0,
    hand: [0.5, 0.35, 0],
    stats: { wins: 0, perfects: 0, parries: 0, reactions: 0, breaks: 0, pulls: 0, sieges: 0, trips: 0, built: 0, play: 0, bound: 0, losses: 0, kind: 0, bounties: 0, games: 0, brews: 0, buys: 0, met: 0 },
    opts: { shake: true, fast: false, auto: false, relax: false, voice: true, read: true },
    old: [], keep: [], vow: [], oath: [], sealed: 0, calm: false, tries: [0, 0], set: { music: 0.7, sfx: 0.8, voice: 1, text: 0 },
  };
}

/** Everything there is to see, hear and answer fits in here several times over. */
const SEEN_MAX = 3000;
type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {});
const num = (v: unknown, def: number, min = 0, max = 1e15): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def);
const int = (v: unknown, def: number, min = 0, max = 1e9): number => Math.floor(num(v, def, min, max));
const has = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** A save is untrusted input: rebuild it field by field so a damaged one can never crash the game. */
export function sanitize(raw: unknown, now: number): State | null {
  const r = rec(raw);
  if (r.v === 5) return fromV5(r, now);
  if (r.v !== 6) return null;
  const s = fresh(now);
  s.t = num(r.t, now, 0, now);
  for (const k of ['essence', 'timber', 'stone', 'keyT', 'xp', 'patrol', 'siege'] as const) s[k] = num(r[k], s[k]);
  for (const k of ['keys', 'insight', 'goal', 'pity', 'tut', 'deep', 'scent'] as const) s[k] = int(r[k], 0);
  s.lvl = int(r.lvl, 1, 1, 1e4);
  s.best = int(r.best, 0, 0, 1e4);
  s.stars = Array.from({ length: s.best }, (_, i) => int(list(r.stars)[i], 1, 1, 31) | 1);
  const ch = rec(r.charms);
  for (const id of Object.keys(ch)) if (has(CHARM, id)) s.charms[id] = { lv: int(rec(ch[id]).lv, 1, 1, MAX_BUILD), n: int(rec(ch[id]).n, 0) };
  readOwned(s, r);
  const worn = new Set<string>();
  const owned = rec(r.owned);
  for (const id of Object.keys(s.owned)) {
    s.owned[id].charms = list(rec(owned[id]).charms).filter((c): c is string => has(s.charms, c) && !worn.has(c) && !!worn.add(c)).slice(0, 2);
  }
  const team = [...new Set(list(r.team).filter((x): x is string => has(s.owned, x)))].slice(0, 3);
  s.team = team.length ? team : Object.keys(s.owned).slice(0, 1);
  const busy = new Set(s.team);
  s.trips = list(r.trips).map(rec).filter((x) => has(s.owned, x.id) && !busy.has(x.id) && !!busy.add(x.id)).slice(0, 6)
    .map((x) => { const k = int(x.k, 0, 0, TRIPS.length - 1); return { id: x.id as string, k, left: num(x.left, 0, 0, TRIPS[k].hours * 3600) }; });
  const count: Record<string, number> = {};
  const base: (Plot | null)[] = Array.from({ length: TILES }, (_, i) => {
    const p = rec(list(r.base)[i]);
    if (!has(BUILD, p.b)) return null;
    const b = p.b as BuildId;
    count[b] = (count[b] ?? 0) + 1;
    if (count[b] > BUILD[b].at.length) return null;
    const w = has(s.owned, p.worker) && !busy.has(p.worker) && BUILD[b].worker ? p.worker : null;
    if (w) busy.add(w);
    return { b, lv: int(p.lv, 0, 0, MAX_BUILD), left: num(p.left, 0, 0, 86400), worker: w, bank: num(p.bank, 0) };
  });
  if (count.hearth) s.base = base;
  s.base.find((p) => p?.b === 'hearth')!.lv ||= 1;
  const tree = rec(r.tree);
  for (const id of Object.keys(tree)) if (has(NODE, id)) s.tree[id] = int(tree[id], 0, 0, NODE[id].max);
  for (const a of NODES_EX) if (s.tree[a[0]] && s.tree[a[1]]) delete s.tree[a[1]];
  s.strays = list(r.strays).map(rec).filter((x) => has(SP, x.sp) && !PEOPLE_SP.includes(x.sp) && int(x.st, 0) >= 1 && int(x.st, 0) <= s.best && kindOf(int(x.st, 0)) === 'fight').slice(0, STRAY_MAX).map((x) => ({ st: int(x.st, 1), sp: x.sp as string, shiny: x.shiny === true }));
  s.ending = s.best >= 60 ? int(r.ending, 0, 0, 2) : 0;
  s.last = s.best >= 120 && s.ending ? ([1, 2, 3, 4].includes(r.last as number) ? (r.last as number) : 0) : 0;
  const brew = rec(r.brew);
  if (['root', 'pepper', 'clear'].includes(String(brew.id)) && int(brew.left, 0) > 0) s.brew = { id: String(brew.id), left: int(brew.left, 1, 1, 10 + 2 * (HEARTS + GARDEN_HEARTS)) };
  const bless = rec(r.bless);
  if (BLESSINGS.some((b) => b.id === bless.id) && int(bless.left, 0) > 0) s.bless = { id: String(bless.id), left: int(bless.left, 1, 1, BLESS_FIGHTS) };
  const fork = rec(r.fork), way = (v: unknown): v is WayId => (WAY_IDS as readonly unknown[]).includes(v);
  if (way(fork.a) && way(fork.b) && fork.a !== fork.b) s.fork = { a: fork.a, b: fork.b, seed: int(fork.seed, 1, 1, 1e9), pick: int(fork.pick, -1, -1, 1) };
  s.steps = int(r.steps, 0);
  const shop = rec(r.shop);
  s.shop = { n: int(shop.n, -1, -1), got: Array.isArray(shop.got) ? shop.got.filter((x): x is number => [0, 1, 2, 3].includes(x as number)).slice(0, 4) : [], lv: int(shop.lv, 1, 1) };
  const week = rec(r.week);
  s.week = { n: int(week.n, 0), best: int(week.best, 0, 0, 25), got: int(week.got, 0, 0, 3), top: int(week.top, 0, 0, 25) };
  s.echo = r.echo === true && s.best >= 60;
  const book = rec(r.book);
  for (const x of TRACKS) { const n = int(book[x.id], 0, 0, x.tiers.length); if (n) s.book[x.id] = n; }
  s.paid = int(r.paid, 0);
  if (Array.isArray(r.bounties)) for (const v of r.bounties.slice(0, 3)) {
    const b = rec(v), k = b.k as Task;
    if (!TASK_IDS.includes(k) || s.bounties.some((x) => x.k === k) || !['essence', 'goods', 'insight', 'key'].includes(String(b.pay))) continue;
    s.bounties.push({ k, need: int(b.need, TASKS[k].need[1], ...TASKS[k].need), from: int(b.from, 0), pay: b.pay as Bounty['pay'] });
  }
  s.early = int(r.early, 0, 0, Math.min(9, s.best));
  s.turned = int(r.turned, 0, 0, 9);
  s.robe = int(r.robe, 0, 0, 2) as State['robe'];
  // Before sets had to be won or bought everybody could try them on. Whatever somebody was wearing then stays theirs.
  s.robes = Array.isArray(r.robes) ? [...new Set(r.robes)].filter(forSale) : [...new Set(Object.values(s.owned).map((o) => o.look))].filter(forSale);
  s.stay = s.best < 2 ? [] : [...new Set(list(r.stay))].filter((id): id is string => has(SP, id) && !PEOPLE_SP.includes(id) && ['common', 'rare', 'epic'].includes(SP[id].rarity)).slice(0, 5);
  s.friend = has(s.owned, r.friend) ? r.friend : null;
  // There is one of every set. In older saves several could wear the same: it stays with whoever is on the team, then with the highest level.
  const taken = new Set<string>(), rank = (id: string): number => (s.team.includes(id) ? 1e6 - s.team.indexOf(id) * 1e4 : 0) + s.owned[id].lv;
  for (const id of Object.keys(s.owned).sort((a, b) => rank(b) - rank(a))) { const o = s.owned[id]; if (!o.look) continue; if (!canWear(s, o.look) || taken.has(o.look)) delete o.look; else taken.add(o.look); }
  s.wish = has(SP, r.wish) && !PEOPLE_SP.includes(r.wish) ? r.wish : null;
  s.sets = Object.keys(PAGE).filter((id) => list(r.sets).includes(id) && PAGE[id].every((k) => s.owned[k]));
  if (r.dice) {
    const d = rec(r.dice), on = d.on === true, now = d.v === 2;
    s.dice = { left: int(d.left, 0, 0, DICE_MAX), n: int(d.n, 0, 0, DICE_EVERY - 1), on, pts: !on ? 0 : now ? int(d.pts, 0, 0, TOP) : carryOver(int(d.pts, 0, 0, TOP)), out: on ? int(d.out, 0, 0, LANTERNS - 1) : 0, last: now ? list(d.last).slice(0, 3).map((x) => int(x, 0, 0, FACES - 1)) : [], v: 2 };
  }
  s.gate = readGate(r.gate, s.best);
  s.log = readLog(r.log, s.best);
  s.post = readPost(r.post, PEN_IDS);
  const run = rec(r.run);
  if (int(run.floor, 0) > 0) {
    const boon = (v: unknown): string[] => list(v).filter((x): x is string => has(BOON, x)).slice(0, 400);
    const hp: Record<string, number> = {};
    for (const id of s.team) hp[id] = num(rec(run.hp)[id], 1, 0, 1);
    if (Object.values(hp).some((x) => x > 0)) s.run = { floor: int(run.floor, 1, 1, 1e4), lv: num(run.lv, 1, 1, 1e4), hp, boons: boon(run.boons), offer: boon(run.offer).slice(0, 3), flasks: int(run.flasks, 0, 0, 9), ...(int(run.met, 0) ? { met: int(run.met, 0, 0, 1e4) } : {}) };
  }
  readCommon(s, r);
  s.name = s.best >= 120 ? cleanName(r.name) : '';
  const folk = rec(r.folk);
  for (const k of Object.keys(FOLK)) {
    const f = rec(folk[k]), n = int(f.n, 0, 0, FOLK[k as keyof typeof FOLK]!.errands.length);
    if (n || f.on === true) s.folk[k] = { n, from: int(f.from, 0), on: f.on === true && n < FOLK[k as keyof typeof FOLK]!.errands.length };
  }
  readHomes(s, r);
  s.old = OLD_DAYS.filter((x) => s.best >= x.at && list(r.old).includes(x.id)).map((x) => x.id);
  s.keep = [...new Set(list(r.keep))].filter((k): k is string => has(KEEP, k) && OLD_DAYS.some((x) => x.keep.id === k && s.old.includes(x.id))).slice(0, keepRoom(s));
  s.calm = r.calm === true && s.best >= HARD.from - 1;
  const tries = list(r.tries);
  s.tries = [int(tries[0], 0, 0, s.best + 1), int(tries[1], 0, 0, HARD.tries)];
  s.vow = s.best < VOW_AT ? [] : [...new Set(list(r.vow))].filter((k): k is VowId => has(VOW, k)).slice(0, VOW_MAX);
  s.oath = s.best < 10 || !s.seen.includes('held') ? [] : [...new Set(list(r.oath))].filter((k): k is OathId => has(OATH, k));
  s.sealed = int(r.sealed, 0, 0, s.stats.sieges);
  if (int(r.gv, 0) < 2) {
    for (const list of NEW_GOALS.slice(int(r.gv, 0))) for (const at of list) if (s.goal >= at) s.goal++;
    if (s.best) catchUp(s);
  }
  return s;
}
/** Before there were homes people came much earlier. Whoever lives in an older save stays, in a home that suits the friendship. */
function readHomes(s: State, r: Rec): void {
  const homes = rec(r.homes);
  if (r.homes === undefined) {
    const was: [Who, boolean][] = [['rook', s.best >= 6], ['jory', s.best >= 7], ['bram', s.best >= 8], ['pim', s.stats.bound >= 1 || s.best >= 12], ['ilse', s.best >= 14], ['quill', s.best >= 16 || s.seen.includes('quill')], ['hale', s.best >= 20], ['edda', s.best > 65], ['tam', s.best >= ARRIVE.tam],
      ...(['maud', 'fray', 'lull', 'ott'] as Who[]).map((w): [Who, boolean] => [w, s.best >= 99 && s.seen.includes('s99')])];
    for (const [w, here] of was) if (here) s.homes[w] = HOUSES.includes(w) ? Math.min(4, Math.max(1, (s.folk[w]?.n ?? 0) + (s.folk[w]?.on ? 1 : 0))) : 1;
    // The village that belongs to those homes is there already, without a present for every step.
    const c = comfort(s);
    s.village = VILLAGE.filter((x) => c >= x.need).length;
    return;
  }
  for (const p of PEOPLE) { const n = int(homes[p.id], 0, 0, HOUSES.includes(p.id) ? HOME_MAX : 1); if (n) s.homes[p.id] = n; }
  s.village = int(r.village, 0, 0, VILLAGE.length);
  const up = rec(r.raise), who = HOUSES.find((w) => w === up.who);
  if (who && homeLv(s, who) && homeOf(s, who) < HOME_MAX) s.raise = { who, left: num(up.left, 0, 0, 86400) };
  const sup = rec(r.supper);
  s.supper = { n: int(sup.n, 0, 0, SUPPER_EVERY * SUPPER_MAX), got: [...new Set(list(sup.got))].filter((x): x is string => PAIRS.includes(x as string)) };
}
function readOwned(s: State, r: Rec): void {
  const owned = rec(r.owned);
  const out: Record<string, Owned> = {};
  for (const id of Object.keys(owned)) {
    if (!has(SP, id) || PEOPLE_SP.includes(id)) continue;
    const o = rec(owned[id]);
    out[id] = { lv: int(o.lv, 1, 1, MAX_LEVEL), star: int(o.star, 0, 0, STAR_COST.length), copies: int(o.copies, 0), shiny: o.shiny === true, charms: [], kit: [0, 1, 2, 3].map((i) => int(list(o.kit)[i], 0, 0, 1)), path: int(o.path, 0, 0, 2), bond: int(o.bond, 0), mem: int(o.mem, 0, 0, 3) };
    if (isRegalia(o.look)) out[id].look = o.look;
  }
  if (Object.keys(out).length) s.owned = out;
}
function readCommon(s: State, r: Rec): void {
  s.seen = list(r.seen).filter((x): x is string => typeof x === 'string').slice(0, SEEN_MAX);
  const st = rec(r.stats), o = rec(r.opts), q = list(r.hand);
  s.hand = [num(q[0], 0.5, 0, 1), num(q[1], 0.35, 0, 1), num(q[2], 0, -LAG, LAG * 2)];
  s.hand[1] = Math.min(s.hand[1], 1 - s.hand[0]);
  const v = rec(r.set);
  for (const k of ['music', 'sfx', 'voice'] as const) s.set[k] = num(v[k], rec(r.opts)[k] === false ? 0 : s.set[k], 0, 1);
  s.set.text = int(v.text, 0, 0, 2);
  for (const k of Object.keys(s.stats) as (keyof State['stats'])[]) s.stats[k] = num(st[k], 0);
  for (const k of Object.keys(s.opts) as (keyof State['opts'])[]) s.opts[k] = typeof o[k] === 'boolean' ? (o[k] as boolean) : s.opts[k];
}
/** The idle version: creatures, stars, Gilded colours, keys and earned insight come along; levels start over in the new rules. */
function fromV5(r: Rec, now: number): State {
  const s = fresh(now);
  readOwned(s, r);
  for (const id of Object.keys(s.owned)) s.owned[id].lv = 1;
  s.owned.ashling ??= own();
  s.owned.drippet ??= own();
  s.keys = int(r.keys, 0, 0, 200) + 5;
  s.insight = Math.min(30, Math.floor(int(r.insight, 0) / 3));
  readCommon(s, { opts: r.opts });
  return s;
}

export function encode(s: State): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(s))));
}
export function decode(code: string, now: number): State | null {
  try {
    return sanitize(JSON.parse(decodeURIComponent(escape(atob(code.trim())))), now);
  } catch {
    return null;
  }
}
