import { SP } from '../core/data';
import { COMMON, GOALS, NIGHTS, type GoalId } from './core';
import { bare, brings, DRUMS, GRIT_MAX, LAMPS, levelOf, OMENS, rankOf, SET, SONGS, UPS, type DrumId, type House, type Kit, type LampId, type SongId } from './keep';

/** Everything this trial game remembers, on this device only. */
export interface Save { v: 1; best: number; night: number; dawns: number; runs: number; met: string[]; friends: string[]; friend: string; lag: number; sound: boolean; relax: boolean; seen: string[];
  /** Goals you have reached, and what counts up over all your nights. */
  goals: GoalId[]; guests: number; sleepers: number;
  /** The night of today: which day, how many waves you held and how often you tried. `days` counts the days you came. */
  today: { day: number; best: number; tries: number }; days: number;
  /** Sparks in your pocket and all you ever earned, and what you built with them. */
  sparks: number; earned: number; house: House;
  /** How many of every kind you have won over, all nights together. */
  won: Record<string, number>;
  /** One song for each part of the night, the stars of every song, and what a Perfect sounds and your light looks like. */
  set: [SongId, SongId, SongId]; stars: Partial<Record<SongId, number>>; drum: DrumId; lamp: LampId;
  /** Per night: 0 without a dawn, else one more than the most omens you saw it with. `omen`: how many you call now. */
  omens: number[]; omen: number; grit: number; second: string;
  /** The level whose gifts you have already looked at. */
  shown: number }
const KEY = 'wardbound.night.v1';
export const fresh = (): Save => ({ v: 1, best: 0, night: 1, dawns: 0, runs: 0, met: [], friends: [...COMMON], friend: 'ashling', lag: 0, sound: true, relax: false, seen: [], goals: [], guests: 0, sleepers: 0, today: { day: 0, best: 0, tries: 0 }, days: 0, sparks: 0, earned: 0, house: bare(), won: {}, set: [...SET], stars: {}, drum: 'chime', lamp: 'candle', omens: NIGHTS.map(() => 0), omen: 0, grit: 0, second: 'drippet', shown: 1 });
const int = (v: unknown, lo: number, hi: number, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : or);
const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && Object.prototype.hasOwnProperty.call(SP, x)))] : []);
/** Whatever was in storage could have been changed by anybody, so nothing is taken over as it is. */
export function clean(x: unknown): Save {
  const s = fresh(), o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  s.best = int(o.best, 0, 999, 0); s.night = int(o.night, 1, NIGHTS.length, 1); s.dawns = int(o.dawns, 0, 99999, 0); s.runs = int(o.runs, 0, 99999, 0); s.lag = int(o.lag, -40, 120, 0);
  s.met = ids(o.met); s.friends = [...new Set([...COMMON, ...ids(o.friends)])];
  if (typeof o.friend === 'string' && s.friends.includes(o.friend)) s.friend = o.friend;
  s.sound = o.sound !== false; s.relax = o.relax === true;
  s.seen = Array.isArray(o.seen) ? o.seen.filter((k): k is string => typeof k === 'string' && /^[a-z]{1,12}$/.test(k)).slice(0, 40) : [];
  s.goals = GOALS.map((g) => g.id).filter((id) => Array.isArray(o.goals) && o.goals.includes(id));
  s.guests = int(o.guests, 0, 1e6, 0); s.sleepers = int(o.sleepers, 0, 1e6, 0); s.days = int(o.days, 0, 99999, 0);
  const t = (o.today && typeof o.today === 'object' ? o.today : {}) as Record<string, unknown>;
  s.today = { day: int(t.day, 0, 1e6, 0), best: int(t.best, 0, 999, 0), tries: int(t.tries, 0, 9999, 0) };
  // Whoever played before there were goals has reached some of them already.
  if (s.dawns && !s.goals.includes('dawn')) s.goals.push('dawn');
  keep(s, o);
  return s;
}
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
export const spent = (h: House): number => UPS.reduce((a, u) => a + u.cost.slice(0, h[u.id]).reduce((x, y) => x + y, 0), 0);
/** What stays between nights. Whoever played before there was a gatehouse gets sparks for the nights they held. */
function keep(s: Save, o: Record<string, unknown>): void {
  const house = rec(o.house), won = rec(o.won), stars = rec(o.stars), omens = Array.isArray(o.omens) ? o.omens : [];
  for (const u of UPS) s.house[u.id] = int(house[u.id], 0, u.cost.length, 0);
  s.sparks = int(o.sparks, 0, 1e7, 0);
  if (o.earned === undefined && s.runs) s.sparks = Math.min(900, s.runs * 12 + s.dawns * 40 + s.goals.length * 15);
  s.earned = Math.max(int(o.earned, 0, 1e7, 0), s.sparks + spent(s.house));
  for (const id of s.met) s.won[id] = 1;
  for (const id of s.friends) if (s.met.includes(id)) s.won[id] = 9;
  for (const id of ids(Object.keys(won))) { const n = int(won[id], 0, 1e7, 0); if (n) s.won[id] = Math.max(n, s.won[id] ?? 0); }
  const lv = levelOf(s.earned), some = <T extends { id: string; level: number }>(v: readonly T[], id: unknown): T | undefined => v.find((x) => x.id === id && x.level <= lv);
  if (Array.isArray(o.set)) s.set = s.set.map((d, i) => some(SONGS, (o.set as unknown[])[i])?.id ?? d) as Save['set'];
  for (const x of SONGS) { const n = int(stars[x.id], 0, 3, 0); if (n) s.stars[x.id] = n; }
  s.drum = some(DRUMS, o.drum)?.id ?? 'chime'; s.lamp = some(LAMPS, o.lamp)?.id ?? 'candle';
  // Every night before the one that is open has seen its dawn.
  s.omens = NIGHTS.map((_, i) => Math.max(i + 1 < s.night || (i + 1 === NIGHTS.length && s.goals.includes('last')) ? 1 : 0, i < s.night ? int(omens[i], 0, OMENS.length + 1, 0) : 0));
  s.omen = int(o.omen, 0, OMENS.length, 0); s.grit = int(o.grit, 0, GRIT_MAX, 0);
  s.shown = int(o.shown, 1, 9999, 1);
  if (typeof o.second === 'string' && s.friends.includes(o.second)) s.second = o.second;
}
export const wonOf = (s: Save, id: string): number => s.won[id] ?? 0;
export const rankIn = (s: Save, id: string): number => rankOf(id, wonOf(s, id));
/** The most omens you may call on this night: one more than you have already seen the dawn with. */
export const mayOmen = (s: Save, night: number): number => Math.min(OMENS.length, s.omens[night - 1] ?? 0);
/** What goes along into a night of your own. Grit is for whoever still looks for a dawn, so it does not go with omens. */
export const kitOf = (s: Save, night: number): Kit => {
  const omen = Math.min(s.omen, mayOmen(s, night));
  return { house: { ...s.house }, omen, grit: omen ? 0 : s.grit, set: [...s.set], bring: brings(rankIn(s, s.friend)), second: { sp: s.second, bring: brings(rankIn(s, s.second)) } };
};
export function load(): Save {
  try { return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return fresh(); }
}
export function store(s: Save): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Storage can be blocked. The game plays on without it. */ }
}
/** A night somebody sent you: `#n=<night>-<seed in base 36>`. */
export function invited(hash: string): { night: number; seed: number } | null {
  const m = /^#n=(\d{1,2})-([0-9a-z]{1,7})$/.exec(hash);
  if (!m) return null;
  const night = Number(m[1]), seed = parseInt(m[2], 36);
  return night >= 1 && night <= NIGHTS.length && seed <= 0xffffffff ? { night, seed } : null;
}
export const invite = (night: number, seed: number): string => `#n=${night}-${(seed >>> 0).toString(36)}`;
/** Which day it is where the player is, and the link to the night of today. */
export const dayOf = (now: number, offset = new Date(now).getTimezoneOffset()): number => Math.floor((now - offset * 60000) / 864e5);
export const TODAY = '#t';
