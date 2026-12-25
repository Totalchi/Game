/** One overview out of many diaries: how far people came, where they are now and what they said. */
import { MARKS, WHYS, days, type Report } from '../src/core/journey';

const mid = (v: number[]): number => { const s = v.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };
const mins = (secs: number): string => (secs < 6000 ? `${Math.round(secs / 6) / 10} min` : `${Math.round(secs / 360) / 10} h`);
const bar = (n: number, of: number): string => '█'.repeat(Math.round((n / Math.max(1, of)) * 24)).padEnd(24, '·');

export function overview(all: Report[]): string {
  const out: string[] = [], n = all.length, line = (s = ''): void => { out.push(s); }, pct = (k: number): string => `${Math.round((k / Math.max(1, n)) * 100)}%`.padStart(4);
  if (!n) return 'No codes found. A code starts with WBJ1.';
  line(`${n} player${n === 1 ? '' : 's'}. In the middle: stage ${mid(all.map((r) => r.best))}, ${mins(mid(all.map((r) => r.play)))} played, ${mid(all.map((r) => r.visits.length))} visits on ${mid(all.map((r) => days(r.visits)))} days.`);
  if (n < 5) line('Fewer than five players: read this as stories, not as numbers.');
  line(); line('HOW FAR THEY CAME');
  for (const m of MARKS) { const hit = all.filter((r) => r.marks[m.id] !== undefined), when = hit.filter((r) => !r.since).map((r) => r.marks[m.id]); line(`${m.name.padEnd(30)} ${bar(hit.length, n)} ${pct(hit.length)}  ${when.length ? `after ${mins(mid(when))}` : ''}`); }
  line(); line('WHERE THEY ARE NOW');
  const at = new Map<number, Report[]>();
  for (const r of all) at.set(r.best, [...(at.get(r.best) ?? []), r]);
  for (const [b, rs] of [...at].sort((x, y) => y[1].length - x[1].length || x[0] - y[0]).slice(0, 12)) line(`stage ${String(b).padStart(3)}: ${rs.length}x. Last seen: ${[...new Set(rs.map((r) => r.place))].join('; ')}. Lost there ${rs.map((r) => r.stuck).join(', ')} times`);
  // The slowest steps: the time between one new stage and the next, for people who began with the diary.
  const gaps = new Map<number, number[]>();
  for (const r of all) if (!r.since) r.at.forEach((t, i) => { if (i) gaps.set(i + 1, [...(gaps.get(i + 1) ?? []), t - r.at[i - 1]]); });
  const slow = [...gaps].filter(([, v]) => v.length >= Math.min(3, n)).map(([s, v]) => [s, mid(v)]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (slow.length) { line(); line('SLOWEST STAGES'); for (const [s, t] of slow) line(`stage ${String(s).padStart(3)}: ${mins(t)} after the one before`); }
  const first = all.map((r) => r.visits[0]?.[1] ?? 0);
  line(); line(`FIRST VISIT lasted ${mins(mid(first))} in the middle, ${mins(Math.min(...first))} at the shortest.`);
  const moods = all.filter((r) => r.mood).map((r) => r.mood), whys = WHYS.map((w, i) => [w, all.filter((r) => r.why === i).length] as const).filter(([, k]) => k).sort((a, b) => b[1] - a[1]);
  if (moods.length) line(`FUN: ${(moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1)} of 5, from ${moods.length}.`);
  if (whys.length) { line(); line('WHAT NEARLY MADE THEM STOP'); for (const [w, k] of whys) line(`${w.padEnd(34)} ${k}x`); }
  const said = all.filter((r) => r.text);
  if (said.length) { line(); line('IN THEIR OWN WORDS'); for (const r of said) line(`- (stage ${r.best}) ${r.text}`); }
  return out.join('\n');
}
