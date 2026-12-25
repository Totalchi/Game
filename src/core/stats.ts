import { MARKS, WHYS, days, type Report } from './journey';

/** Many diaries, one picture: how far people came, where they are now and what they said. */
export const mid = (v: readonly number[]): number => { const s = v.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };
export const mins = (secs: number): string => (secs < 6000 ? `${Math.round(secs / 6) / 10} min` : `${Math.round(secs / 360) / 10} h`);

export interface Step { name: string; hit: number; after: number | null }
export interface Stop { stage: number; n: number; places: string[]; lost: number[] }
export interface Stats {
  n: number; best: number; play: number; visits: number; days: number; again: number;
  steps: Step[]; stops: Stop[]; slow: { stage: number; secs: number }[];
  first: { mid: number; min: number }; fun: { n: number; mean: number } | null; whys: { name: string; n: number }[]; words: { stage: number; text: string }[];
}
export function stats(all: readonly Report[]): Stats {
  const steps = MARKS.map((m) => { const hit = all.filter((r) => r.marks[m.id] !== undefined), when = hit.filter((r) => !r.since).map((r) => r.marks[m.id]); return { name: m.name, hit: hit.length, after: when.length ? mid(when) : null }; });
  const at = new Map<number, Report[]>();
  for (const r of all) at.set(r.best, [...(at.get(r.best) ?? []), r]);
  const stops = [...at].sort((x, y) => y[1].length - x[1].length || x[0] - y[0]).slice(0, 12).map(([stage, rs]) => ({ stage, n: rs.length, places: [...new Set(rs.map((r) => r.place))], lost: rs.map((r) => r.stuck) }));
  // The slowest steps: the time between one new stage and the next, for people who began with the diary.
  const gaps = new Map<number, number[]>();
  for (const r of all) if (!r.since) r.at.forEach((t, i) => { if (i) gaps.set(i + 1, [...(gaps.get(i + 1) ?? []), t - r.at[i - 1]]); });
  const slow = [...gaps].filter(([, v]) => v.length >= Math.min(3, all.length)).map(([stage, v]) => ({ stage, secs: mid(v) })).sort((a, b) => b.secs - a.secs).slice(0, 5);
  const first = all.map((r) => r.visits[0]?.[1] ?? 0), moods = all.filter((r) => r.mood).map((r) => r.mood);
  return {
    n: all.length, best: mid(all.map((r) => r.best)), play: mid(all.map((r) => r.play)), visits: mid(all.map((r) => r.visits.length)), days: mid(all.map((r) => days(r.visits))), again: all.filter((r) => days(r.visits) > 1).length,
    steps, stops, slow, first: { mid: mid(first), min: first.length ? Math.min(...first) : 0 },
    fun: moods.length ? { n: moods.length, mean: moods.reduce((a, b) => a + b, 0) / moods.length } : null,
    whys: WHYS.map((name, i) => ({ name, n: all.filter((r) => r.why === i).length })).filter((x) => x.n).sort((a, b) => b.n - a.n),
    words: all.filter((r) => r.text).map((r) => ({ stage: r.best, text: r.text })),
  };
}
/** The step on which most people are lost, compared with the people who reached the step before it. Needs a handful of people to mean anything. */
export function drop(s: Stats): { from: string; to: string; lost: number; of: number } | null {
  let worst: { from: string; to: string; lost: number; of: number } | null = null, before = { name: 'Started', hit: s.n };
  for (const x of s.steps) {
    // Some steps can be skipped or come in another order, so only a real fall counts.
    if (before.hit >= 5 && x.hit < before.hit && (!worst || (before.hit - x.hit) / before.hit > worst.lost / worst.of)) worst = { from: before.name, to: x.name, lost: before.hit - x.hit, of: before.hit };
    if (x.hit <= before.hit) before = x;
  }
  return worst;
}
