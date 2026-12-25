import { fresh } from '../src/core/state';
import { ACT_STORY, ACT_TALKS, AFTER, LAST } from '../src/core/acts';
import { PAPERS } from '../src/core/papers';
import { PARTS, placeOf, chapterOf, CHAPTERS } from '../src/core/saga';
import { spoken } from '../tools/voice/lines';
void fresh(0);
const flat = (ls: any[]): any[] => ls.flatMap((x) => [x, ...(x.ask ?? []).flatMap((r: any) => flat(r.then))]);
const all = [...Object.entries(ACT_STORY), ...ACT_TALKS.map((t) => [t.id, t.lines] as const), ...LAST.map((x) => [x.id, x.lines] as const), ...PAPERS.map((x) => [x.id, x.lines] as const)];
for (const [k, ls] of all) { for (const l of flat(ls as any[])) if (l.text.length > 175) console.log(k, l.text.length, l.text); const n = (ls as any[]).filter((x) => !x.if).length; if (n > 9) console.log('LONG', k, n); }
for (const [k, v] of Object.entries(AFTER)) for (const f of v.frames) if (f.text.length > 175) console.log(k, f.text.length, f.text);
for (const [k, ls] of all) for (const l of flat(ls as any[])) for (const r of l.ask ?? []) if (r.say.length > 40) console.log('REPLY', k, r.say.length, r.say);
console.log(all.length, 'texts', all.reduce((a, [, ls]) => a + flat(ls as any[]).length, 0), 'lines; spoken now', spoken().length);
console.log(CHAPTERS.map((_, c) => `${c + 1}: ${PARTS.filter((k) => chapterOf(k) === c).join(' ')}`).join('\n'), PARTS.map(placeOf).length);
