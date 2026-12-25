/** One overview out of many diaries, for the terminal. The page for the makers (owner.html) shows the same. */
import type { Report } from '../src/core/journey';
import { mins, stats } from '../src/core/stats';

const bar = (n: number, of: number): string => '█'.repeat(Math.round((n / Math.max(1, of)) * 24)).padEnd(24, '·');

export function overview(all: Report[]): string {
  const s = stats(all), n = s.n, out: string[] = [], line = (t = ''): void => { out.push(t); }, pct = (k: number): string => `${Math.round((k / Math.max(1, n)) * 100)}%`.padStart(4);
  if (!n) return 'No codes found. A code starts with WBJ1.';
  line(`${n} player${n === 1 ? '' : 's'}. In the middle: stage ${s.best}, ${mins(s.play)} played, ${s.visits} visits on ${s.days} days.`);
  if (n < 5) line('Fewer than five players: read this as stories, not as numbers.');
  line(); line('HOW FAR THEY CAME');
  for (const x of s.steps) line(`${x.name.padEnd(30)} ${bar(x.hit, n)} ${pct(x.hit)}  ${x.after === null ? '' : `after ${mins(x.after)}`}`);
  line(); line('WHERE THEY ARE NOW');
  for (const x of s.stops) line(`stage ${String(x.stage).padStart(3)}: ${x.n}x. Last seen: ${x.places.join('; ')}. Lost there ${x.lost.join(', ')} times`);
  if (s.slow.length) { line(); line('SLOWEST STAGES'); for (const x of s.slow) line(`stage ${String(x.stage).padStart(3)}: ${mins(x.secs)} after the one before`); }
  line(); line(`FIRST VISIT lasted ${mins(s.first.mid)} in the middle, ${mins(s.first.min)} at the shortest.`);
  if (s.fun) line(`FUN: ${s.fun.mean.toFixed(1)} of 5, from ${s.fun.n}.`);
  if (s.whys.length) { line(); line('WHAT NEARLY MADE THEM STOP'); for (const x of s.whys) line(`${x.name.padEnd(34)} ${x.n}x`); }
  if (s.words.length) { line(); line('IN THEIR OWN WORDS'); for (const x of s.words) line(`- (stage ${x.stage}) ${x.text}`); }
  return out.join('\n');
}
