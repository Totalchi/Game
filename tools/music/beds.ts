/**
 * Which music lies under which conversation. The direction of the voices (tools/voice/direct.json) already says how every line
 * is meant, so the music can follow it: `npx vite-node tools/music/beds.ts` counts the moods per conversation and writes src/core/beds.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { Line } from '../../src/core/data';
import { mute, speakerOf, voiceId } from '../../src/core/voice';

const notes = JSON.parse(readFileSync('tools/voice/direct.json', 'utf8')) as Record<string, string>;
/** One letter per sentence, see tools/voice/direct.py. */
const OF: Record<string, string> = { s: 'weight', b: 'weight', g: 'weight', n: 'weight', f: 'weight', a: 'weight', d: 'weight', o: 'window', h: 'window', t: 'window', r: 'window', w: 'warmth', y: 'warmth', z: 'warmth', j: 'warmth' };
const mods = import.meta.glob('../../src/core/*.ts', { eager: true }) as Record<string, Record<string, unknown>>;
const out: Record<string, string[]> = { weight: [], window: [], warmth: [] }, seen = new Set<unknown>();
let all = 0;
const isLine = (x: unknown): x is Line => !!x && typeof x === 'object' && typeof (x as Line).who === 'string' && typeof (x as Line).text === 'string';
const moods = (l: Line): string[] => [...(notes[voiceId(speakerOf(l), l.text)] ?? '').split(':')[0]];
function scene(list: Line[]): void {
  const first = list.find((l) => l.text.length > 1 && !l.live); if (!first || mute(first.text)) return;
  const n: Record<string, number> = { weight: 0, window: 0, warmth: 0 }; let sum = 0;
  for (const l of list) for (const m of moods(l)) { sum++; if (OF[m]) n[OF[m]]++; }
  all++;
  const [best, k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  if (sum && k / sum >= 0.4) out[best].push(voiceId(speakerOf(first), first.text));
}
function walk(x: unknown, deep = 0): void {
  if (!x || typeof x !== 'object' || deep > 9 || seen.has(x)) return; seen.add(x);
  if (Array.isArray(x) && x.length && x.every(isLine)) return scene(x as Line[]);
  for (const v of Object.values(x)) walk(v, deep + 1);
}
for (const m of Object.values(mods)) walk({ ...m });
const row = (k: string): string => { const ids = [...new Set(out[k])].sort(); let s = ''; for (let i = 0; i < ids.length; i += 20) s += `\n${ids.slice(i, i + 20).join(' ')}`; return `  ${k}: \`${s.trim()}\`,`; };
writeFileSync('src/core/beds.ts', `/** Written by tools/music/beds.ts: the music under a conversation, by its first line. What is not here gets the plain one. */
const LISTS: Record<string, string> = {
${Object.keys(out).map(row).join('\n')}
};
export const BEDS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(LISTS).flatMap(([bed, ids]) => ids.split(/\\s+/).map((id) => [id, bed])));
`);
console.log(all, 'conversations', Object.entries(out).map(([k, v]) => `${k} ${v.length}`).join(', '));
