import type { State } from './state';

/**
 * Where do people stop? The game keeps its own diary: when you played, how far you got and where you were when you left.
 * It stays in the save, on the device. A player can copy it and give it to somebody, and only with a yes (see link.ts) does it go to the makers by itself.
 */
/** One visit: minutes since the very first start, seconds played, best stage afterwards, fights lost. */
export type Visit = [number, number, number, number];
export interface Log {
  /** Wall clock (ms) of the first start, 0 for games from before the diary. */
  from: number;
  visits: Visit[];
  /** The best stage when the diary began. Above 0 for a game that is older than the diary. */
  since: number;
  /** Seconds of play at which each stage was first cleared. */
  at: number[];
  /** Seconds of play at which something was done for the first time, by name (see MARKS). */
  marks: Record<string, number>;
  /** Fights lost since the last new stage. */
  stuck: number;
  /** Where the player was at the last save. */
  place: string;
  /** Came in through the link for testers. */
  test: boolean;
}
export const freshLog = (now: number): Log => ({ from: now, visits: [], since: 0, at: [], marks: {}, stuck: 0, place: 'title screen', test: false });
/** After this many seconds away it counts as a new visit. */
export const NEW_VISIT = 1800;
const VISITS = 80, STAGES = 200, PLACE = 40;

/** In the order in which most people get there. The first letters of the story are shown in `tools/journey.ts`. */
export const MARKS: readonly { id: string; name: string; is: (s: State) => boolean }[] = [
  { id: 'win1', name: 'Won the first fight', is: (s) => s.best >= 1 },
  { id: 'raise', name: 'Raised a creature', is: (s) => Object.values(s.owned).some((o) => o.lv > 1) },
  { id: 'build', name: 'Built something', is: (s) => s.base.filter(Boolean).length > 1 },
  { id: 'rift', name: 'Opened a rift', is: (s) => s.stats.pulls > 0 },
  { id: 'skill', name: 'Learned a skill', is: (s) => Object.keys(s.tree).length > 0 },
  { id: 'win3', name: 'Cleared stage 3', is: (s) => s.best >= 3 },
  { id: 'bowl', name: 'Put out the first bowl', is: (s) => !!s.gate.guest?.out || !!s.gate.guest?.fed || s.gate.in > 0 },
  { id: 'back', name: 'Came back for a second visit', is: (s) => s.log.visits.length > 1 },
  { id: 'day2', name: 'Came back on another day', is: (s) => days(s.log.visits) > 1 },
  { id: 'boss1', name: 'Beat the first boss', is: (s) => s.best >= 10 },
  { id: 'guest', name: 'The first guest came in', is: (s) => s.gate.in > 0 },
  { id: 'win30', name: 'Cleared stage 30', is: (s) => s.best >= 30 },
  { id: 'win60', name: 'Finished the first night', is: (s) => s.best >= 60 },
  { id: 'win120', name: 'Finished the second night', is: (s) => s.best >= 120 },
];
/** Days on which somebody played, counted from the first start. */
export const days = (v: readonly Visit[]): number => new Set(v.map((x) => Math.floor(x[0] / 1440))).size;

export function visit(s: State, now: number): void {
  const g = s.log;
  if (!g.from) { g.from = now; g.since = s.best; }
  const at = Math.max(0, Math.round((now - g.from) / 60000));
  if (g.visits[g.visits.length - 1]?.[0] === at) return;
  g.visits.push([at, 0, s.best, 0]);
  // The first twenty say how it began, the rest how it went on.
  if (g.visits.length > VISITS) g.visits.splice(20, 1);
}
/** Called with every save. `secs` is the time played since the last call. */
export function note(s: State, secs: number, place: string): void {
  const g = s.log, v = g.visits[g.visits.length - 1], t = Math.round(s.stats.play);
  if (v) { v[1] = Math.round((v[1] + secs) * 10) / 10; v[2] = s.best; }
  while (g.at.length < Math.min(STAGES, s.best)) { g.at.push(t); g.stuck = 0; }
  g.place = place.slice(0, PLACE);
  for (const m of MARKS) if (g.marks[m.id] === undefined && m.is(s)) g.marks[m.id] = t;
}
export function fell(s: State): void {
  const v = s.log.visits[s.log.visits.length - 1];
  s.log.stuck++;
  if (v) v[3]++;
}

// ---------------------------------------------------------------- giving it to somebody
export const WHYS = ['Nothing did', 'Too hard', 'Too easy', 'Too slow', 'I did not understand something', 'Too much to read', 'It got boring', 'Something was broken'] as const;
export interface Answer { mood: number; why: number; text: string }
export interface Report extends Answer { visits: Visit[]; since: number; at: number[]; marks: Record<string, number>; stuck: number; place: string; best: number; play: number; kinds: number; screen: string }
const TAG = 'WBJ1.';
export const report = (s: State, a: Answer, screen: string): Report => ({ visits: s.log.visits, since: s.log.since, at: s.log.at, marks: s.log.marks, stuck: s.log.stuck, place: s.log.place, best: s.best, play: Math.round(s.stats.play), kinds: Object.keys(s.owned).length, screen, ...a });
export const pack = (r: Report): string => TAG + btoa(unescape(encodeURIComponent(JSON.stringify(r)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** For people: what it says, and then the code for the tool. */
export function letter(r: Report): string {
  const n = r.visits.length, d = days(r.visits);
  return [`WARDBOUND, how it went`, `Stage ${r.best} after ${Math.round(r.play / 60)} minutes, ${n} visit${n === 1 ? '' : 's'} on ${d} day${d === 1 ? '' : 's'}.`, `Last seen: ${r.place}.${r.stuck ? ` Lost ${r.stuck} time${r.stuck === 1 ? '' : 's'} since the last new stage.` : ''}`,
    r.mood ? `Fun: ${r.mood} of 5.` : '', r.why >= 0 ? `What nearly made me stop: ${WHYS[r.why]}.` : '', r.text ? `“${r.text}”` : '', pack(r)].filter(Boolean).join('\n');
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {});
const num = (v: unknown, max = 1e9, min = 0): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min);
const str = (v: unknown, n: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').slice(0, n) : '');
const list = (v: unknown, n: number): unknown[] => (Array.isArray(v) ? v.slice(0, n) : []);
const readVisits = (v: unknown): Visit[] => list(v, VISITS).filter(Array.isArray).map((x) => [num(x[0]), num(x[1]), Math.floor(num(x[2], 1e4)), Math.floor(num(x[3], 1e6))]);
const readMarks = (v: unknown): Record<string, number> => { const r = rec(v), out: Record<string, number> = {}; for (const m of MARKS) if (typeof r[m.id] === 'number') out[m.id] = num(r[m.id]); return out; };
export function readLog(v: unknown, best: number): Log {
  const r = rec(v);
  return { from: num(r.from, 1e14), visits: readVisits(r.visits), since: Math.floor(num(r.since, best)), at: list(r.at, Math.min(STAGES, best)).map((x) => num(x)), marks: readMarks(r.marks), stuck: Math.floor(num(r.stuck, 1e6)), place: str(r.place, PLACE), test: r.test === true };
}
export function readReport(v: unknown): Report {
  const r = rec(v), best = Math.floor(num(r.best, 1e4));
  return { visits: readVisits(r.visits), since: Math.floor(num(r.since, 1e4)), at: list(r.at, STAGES).map((x) => num(x)), marks: readMarks(r.marks), stuck: Math.floor(num(r.stuck, 1e6)), place: str(r.place, PLACE), best, play: num(r.play), kinds: Math.floor(num(r.kinds, 1e3)), screen: str(r.screen, 40), mood: Math.floor(num(r.mood, 5)), why: Math.floor(num(r.why, WHYS.length - 1, -1)), text: str(r.text, 600) };
}
/** Reads every code in a text, however it was pasted. A code comes from a stranger, so nothing in it is trusted. */
export function unpack(text: string): Report[] {
  const out: Report[] = [];
  for (const [, code] of text.matchAll(/WBJ1\.([\w-]+)/g)) {
    try {
      out.push(readReport(JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/')))))));
    } catch { /* half a code: skip it */ }
  }
  return out;
}
