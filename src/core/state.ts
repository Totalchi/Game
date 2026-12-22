import { BUILDINGS, NODE, RELICS, SP } from './data';

export interface Owned {
  lv: number;
  star: number;
  copies: number;
  shiny: boolean;
}
export interface State {
  v: 5;
  t: number;
  essence: number;
  keys: number;
  keyT: number;
  dawn: number;
  insight: number;
  lvl: number;
  xp: number;
  stage: number;
  maxStage: number;
  best: number;
  bossTry: number;
  owned: Record<string, Owned>;
  team: string[];
  build: number[];
  tree: Record<string, number>;
  relics: Record<string, number>;
  goal: number;
  seen: string[];
  pity: number;
  tut: number;
  stats: { kills: number; perfects: number; flicks: number; pulls: number; rekindles: number; bestCombo: number; surges: number; earned: number; play: number };
  opts: { music: boolean; sfx: boolean; shake: boolean };
}

export function fresh(now: number): State {
  return {
    v: 5, t: now, essence: 0, keys: 0, keyT: 0, dawn: 0, insight: 0, lvl: 1, xp: 0,
    stage: 1, maxStage: 1, best: 1, bossTry: 0,
    owned: { ashling: { lv: 1, star: 0, copies: 0, shiny: false } },
    team: ['ashling'],
    build: BUILDINGS.map(() => 0),
    tree: {}, relics: {}, goal: 0, seen: [], pity: 0, tut: 0,
    stats: { kills: 0, perfects: 0, flicks: 0, pulls: 0, rekindles: 0, bestCombo: 0, surges: 0, earned: 0, play: 0 },
    opts: { music: true, sfx: true, shake: true },
  };
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {});
const num = (v: unknown, def: number, min = 0, max = 1e300): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def);
const int = (v: unknown, def: number, min = 0, max = 1e9): number => Math.floor(num(v, def, min, max));

/** A save is untrusted input: rebuild it field by field so a damaged one can never crash the game. */
export function sanitize(raw: unknown, now: number): State | null {
  const r = rec(raw);
  if (r.v !== 5) return null;
  const s = fresh(now);
  s.t = num(r.t, now, 0, now);
  for (const k of ['essence', 'keyT', 'xp'] as const) s[k] = num(r[k], 0);
  for (const k of ['keys', 'dawn', 'insight', 'goal', 'pity', 'tut', 'bossTry'] as const) s[k] = int(r[k], 0);
  s.lvl = int(r.lvl, 1, 1, 1e6);
  s.maxStage = int(r.maxStage, 1, 1, 1e6);
  s.stage = int(r.stage, 1, 1, s.maxStage);
  s.best = int(r.best, s.maxStage, s.maxStage, 1e6);
  const owned = rec(r.owned);
  for (const id of Object.keys(owned)) {
    if (!Object.prototype.hasOwnProperty.call(SP, id)) continue;
    const o = rec(owned[id]);
    s.owned[id] = { lv: int(o.lv, 1, 1, 1e5), star: int(o.star, 0, 0, 8), copies: int(o.copies, 0), shiny: o.shiny === true };
  }
  if (Array.isArray(r.team)) {
    const team = [...new Set(r.team.filter((x): x is string => typeof x === 'string' && Object.prototype.hasOwnProperty.call(s.owned, x)))];
    if (team.length) s.team = team.slice(0, 4);
  }
  if (Array.isArray(r.build)) s.build = BUILDINGS.map((_, i) => int((r.build as unknown[])[i], 0, 0, 1e5));
  const tree = rec(r.tree);
  for (const id of Object.keys(tree)) if (Object.prototype.hasOwnProperty.call(NODE, id)) s.tree[id] = int(tree[id], 0, 0, NODE[id].max);
  const relics = rec(r.relics);
  for (const x of RELICS) if (relics[x.id] !== undefined) s.relics[x.id] = int(relics[x.id], 0, 0, 1e4);
  if (Array.isArray(r.seen)) s.seen = r.seen.filter((x): x is string => typeof x === 'string').slice(0, 100);
  const st = rec(r.stats);
  for (const k of Object.keys(s.stats) as (keyof State['stats'])[]) s.stats[k] = num(st[k], 0);
  const o = rec(r.opts);
  for (const k of Object.keys(s.opts) as (keyof State['opts'])[]) s.opts[k] = o[k] !== false;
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
