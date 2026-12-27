/** Everything that is spoken in the game. `npx vite-node tools/voice/print.ts` writes it out as [{id, who, text}]. */
import type { Line } from '../../src/core/data';
import { LAST } from '../../src/core/acts';
import { PAPERS } from '../../src/core/papers';
import { CHAPTERS, STORY, VISION } from '../../src/core/saga';
import { ENDING, LESSON, MEMORY, TALKS } from '../../src/core/tale';
import { FOLK } from '../../src/core/folk';
import { LAMP_NAMES, OLD_DAYS } from '../../src/core/olddays';
import { LESSONS, LOOK, TOURS, WHERE } from '../../src/core/lessons';
import { COURSE } from '../../src/core/course';
import { desk } from '../../src/core/desk';
import { TABLE } from '../../src/core/table';
import { MOVED } from '../../src/core/warm';
import { mute, speakerOf, voiceId } from '../../src/core/voice';

export interface Spoken { id: string; who: string; text: string }
export function spoken(): Spoken[] {
  const out = new Map<string, Spoken>();
  const say = (who: string, text: string): void => { if (mute(text)) return; const id = voiceId(who, text), had = out.get(id); if (had && had.text !== text) throw new Error(`Two lines share ${id}`); out.set(id, { id, who, text }); };
  const talk = (lines: readonly Line[]): void => { for (const l of lines) { say(speakerOf(l), l.text); for (const r of l.ask ?? []) { say('you', r.say); talk(r.then); } } };
  Object.values(STORY).forEach(talk);
  for (const v of Object.values(VISION)) for (const f of v.frames) say('teller', f.text);
  for (const c of CHAPTERS) { say('teller', c.open); say('teller', c.recap); }
  for (const x of OLD_DAYS) { talk(x.before); talk(x.after); }
  for (const t of LAMP_NAMES) say('edda', t);
  for (const t of TALKS) talk(t.lines);
  talk(LESSON.before); talk(LESSON.after);
  for (const e of ENDING) talk(e.lines);
  for (const e of LAST) talk(e.lines);
  for (const x of PAPERS) talk(x.lines);
  for (const f of Object.values(FOLK)) for (const e of f!.errands) { talk(e.ask); talk(e.done); }
  Object.values(TABLE).forEach(talk);
  for (const who of Object.keys(MOVED) as (keyof typeof MOVED)[]) for (const t of MOVED[who]!) say(who, t);
  for (const m of Object.values(MEMORY)) for (const t of m) say('teller', t);
  // What he explains is said for a thumb, for a mouse, and for a big screen you touch. Most lines are the same in all three.
  const show = (text: string): void => { say('wren', text); say('wren', desk(text)); say('wren', desk(text, false)); };
  for (const x of [...LESSONS, LOOK]) { for (const s of x.steps) show(s.say); if (x.learned) show(x.learned); }
  for (const t of [...Object.values(TOURS), [WHERE]]) for (const s of t) show(s.text);
  for (const x of COURSE) { for (const s of x.steps) show(s.text); show(x.learned); }
  return [...out.values()];
}
