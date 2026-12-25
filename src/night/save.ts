import { SP } from '../core/data';
import { COMMON, GOALS, NIGHTS, type GoalId } from './core';

/** Everything this trial game remembers, on this device only. */
export interface Save { v: 1; best: number; night: number; dawns: number; runs: number; met: string[]; friends: string[]; friend: string; lag: number; sound: boolean; relax: boolean; seen: string[];
  /** Goals you have reached, and what counts up over all your nights. */
  goals: GoalId[]; guests: number; sleepers: number;
  /** The night of today: which day, how many waves you held and how often you tried. `days` counts the days you came. */
  today: { day: number; best: number; tries: number }; days: number }
const KEY = 'wardbound.night.v1';
export const fresh = (): Save => ({ v: 1, best: 0, night: 1, dawns: 0, runs: 0, met: [], friends: [...COMMON], friend: 'ashling', lag: 0, sound: true, relax: false, seen: [], goals: [], guests: 0, sleepers: 0, today: { day: 0, best: 0, tries: 0 }, days: 0 });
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
  return s;
}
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
