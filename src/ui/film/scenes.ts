import { LAST } from '../../core/acts';
import type { Line } from '../../core/data';
import { OLD } from '../../core/olddays';
import { STORY, chapterOf, landOf } from '../../core/saga';
import { ENDING, LESSON } from '../../core/tale';
import { POSES, type Act, type Actor, type Item, type Pose } from './puppet';

/**
 * The directions for every conversation in the story: where it is, who stands where, and what they do at which line.
 *
 *   place options | who x act, who x act | directions
 *
 * You stand on the left (-14) with your own creature behind you (-33), unless it says otherwise; '-you' and '-pet' leave them out.
 *   wren 12          stands at 12          +edda 28    comes in at the first line she says, or where it says 'n+edda'
 *   y5 z.8           further back, smaller  < >        always looks that way; without it everybody looks at whoever speaks
 *   *kilnback 24     a Wraith: only light and dark, until 'n*rest' gives it its colour back and 'n*gone' lets it go
 *   wren=lad 7       in the old days people were younger, and some of them were still people
 * An act is act/item.mood, all of it optional but the first: hold/letter.d is holding a letter and looking down at it.
 *   4:point          whoever says line 4 does this for as long as it lasts           4:hale=sad    somebody else does
 *   4~hale=sit       from line 4 on this is how somebody stands there                4@hale=20     and walks there first
 *   4+hale  4-hale   comes in, goes away                                             4*rest        something the place knows about
 * Lines are counted as they were written down; what is said after an answer is called q1a.0, and the answer itself q1a.
 * Whoever has no directions talks with their own hands: that is in talks.ts.
 */
export type Mood = Pick<Pose, 'eyes' | 'mouth'>;
export interface Do { act: Act; item?: Item | ''; mood?: Mood }
export interface Part { who: string; /** The way they look here, when that is not the way they look now. */ as?: Actor; x: number; y: number; z: number; act: Do; /** Not there yet. */ late: boolean; face: -1 | 0 | 1; wraith: boolean }
export interface Order { at: string; kind: string; who: string; what: string }
export interface Scene { place: string; land: string; has: ReadonlySet<string>; cast: Part[]; orders: Order[] }

const MOODS: Record<string, Mood> = { s: { mouth: 'smile' }, g: { eyes: 'shut', mouth: 'smile' }, x: { eyes: 'shut' }, d: { eyes: 'down' }, u: { eyes: 'up' }, w: { eyes: 'wide' }, o: { mouth: 'open' }, e: { eyes: 'open' } };
/** What somebody does: act/item.mood. */
export function doing(x: string): Do {
  const m = /^(\w+)(?:\/(\w*))?(?:\.(\w))?$/.exec(x);
  if (!m || !(m[1] in POSES) || (m[3] && !MOODS[m[3]])) throw new Error(`Nobody can do '${x}'`);
  return { act: m[1] as Act, item: m[2] as Item | '' | undefined, mood: m[3] ? MOODS[m[3]] : undefined };
}
const STILL: Do = { act: 'stand' };
function part(x: string): Part {
  const [name, ...rest] = x.split(/\s+/), [who, as] = name.replace(/^[+*]+/, '').split('='), out: Part = { who, as: as as Actor | undefined, x: 12, y: 0, z: 1, act: STILL, late: name.includes('+'), face: 0, wraith: name.includes('*') };
  for (const r of rest) if (/^-?[\d.]+$/.test(r)) out.x = Number(r); else if (/^y-?[\d.]+$/.test(r)) out.y = Number(r.slice(1)); else if (/^z[\d.]+$/.test(r)) out.z = Number(r.slice(1)); else if (r === '<' || r === '>') out.face = r === '<' ? -1 : 1; else out.act = doing(r);
  return out;
}
/** What is said, the way it was written down: a part of the story, one of the endings, the last lesson, or an old day before and after. */
export function script(key: string): readonly Line[] {
  const k = key.slice(0, -1), n = Number(key.slice(-1));
  return STORY[key] ?? (k === 'last' ? LAST[n - 1]?.lines : k === 'end' ? ENDING[n - 1]?.lines : k === 'echo' ? (n ? LESSON.after : LESSON.before) : OLD[k]?.[n ? 'after' : 'before']) ?? [];
}
/** Which country a scene is in, by its place on the road. */
export const countryOf = (key: string): string => { const c = chapterOf(key); return c < 0 ? 'home' : landOf(c); };

export function staged(key: string, text: string): Scene {
  const [where, who = '', how = ''] = text.split('|').map((x) => x.trim()), [place, ...o] = where.split(/\s+/), out = new Set<string>(), cast: Part[] = [];
  for (const x of who.split(',').map((y) => y.trim()).filter(Boolean)) if (/^-[a-z]/.test(x)) x.split(/\s+/).forEach((y) => out.add(y.slice(1))); else cast.push(part(x));
  if (!out.has('you') && !cast.some((x) => x.who === 'you')) cast.unshift({ ...part('you'), x: -14 });
  if (!out.has('pet') && !cast.some((x) => x.who === 'pet')) cast.push({ ...part('pet'), x: Math.min(...cast.map((x) => x.x)) - 19 });
  const orders = how.split(/\s+/).filter(Boolean).map((x): Order => {
    const m = /^(\d+|q\d+[a-d](?:\.\d+)?)([:~@+\-*])(.*)$/.exec(x); if (!m) throw new Error(`${key}: what is '${x}'?`);
    const [, at, kind, rest] = m, cut = rest.indexOf('='); return kind === '+' || kind === '-' ? { at, kind, who: rest, what: '' } : kind === '*' ? { at, kind, who: '', what: rest } : { at, kind, who: cut < 0 ? '' : rest.slice(0, cut), what: cut < 0 ? rest : rest.slice(cut + 1) };
  });
  return { place, land: o.find((x) => x[0] === '@')?.slice(1) ?? countryOf(key), has: new Set(o.filter((x) => x[0] !== '@')), cast, orders };
}
const made = new Map<string, Scene | null>();
/** The scene of a part of the story, if it has one. */
export function sceneOf(key: string): Scene | null { let x = made.get(key); if (x === undefined) made.set(key, (x = SCENES[key] ? staged(key, SCENES[key]) : null)); return x; }

/** Every line of a scene with the name the directions use for it, in the order in which it is heard. */
export function numbered(lines: readonly Line[], said: readonly Line[]): string[] {
  let at = 0;
  return said.map((l) => { for (let i = at; i < lines.length; i++) if (lines[i].who === l.who && (lines[i].text === l.text || (l.live && lines[i].text.includes('{name}')))) { at = i + 1; return String(i); } return '?'; });
}

/** Where somebody is by now, and how they stand there. */
export interface Stand { part: Part; x: number; act: Do; on: boolean; /** They came in with this line, or they are going. */ fresh: boolean; leaving: boolean; /** Only while this line lasts. */ now: Do | null }
/** Everything that has been asked for up to this line. The last of the path is the line that is being said. */
export function by(sc: Scene, path: readonly string[], who: readonly string[]): { stands: Map<string, Stand>; fx: Map<string, number> } {
  const stands = new Map<string, Stand>(), fx = new Map<string, number>(), last = path.length - 1;
  for (const p of sc.cast) stands.set(p.who, { part: p, x: p.x, act: p.act, on: !p.late, fresh: false, leaving: false, now: null });
  path.forEach((id, i) => {
    const speaker = stands.get(who[i]); if (speaker && !speaker.on) { speaker.on = true; speaker.fresh = i === last; }
    for (const o of sc.orders) {
      if (o.at !== id) continue;
      if (o.kind === '*') { fx.set(o.what, i); continue; }
      const x = stands.get(o.who || who[i]); if (!x) continue;
      if (o.kind === '+') { if (!x.on) { x.on = true; x.fresh = i === last; } } else if (o.kind === '-') { x.leaving = i === last; x.on = i === last; } else if (o.kind === '@') x.x = Number(o.what); else if (o.kind === '~') x.act = doing(o.what); else if (i === last) x.now = doing(o.what);
    }
  });
  return { stands, fx };
}

export const SCENES: Record<string, string> = {
  // -------------------------------------------------------------- at home
  base: 'yard | wren 12 | 0:light 1:point',
  folk: 'fire | rook 12 | 0:point 1:light',
  gate: 'gate eyes @home2 | wren 11 | 0:hold.w 0:you=stand.w 1:cock.w 2:hold.x 2*gone 3:point',
  gate2: 'gate eyes @home2 | pim 9 | 0:palm 1:cock.w 2:light 2*gone 3:point',
  gate3: 'gate bowl @home2 | wren 11 | 0:light 1:stand.s 2:stand.s',
  gate4: 'gate bowl @home2 | pim 9 | 0:jump 1:stand.s 2:point',
  siege: 'gate siege @home2 | hale 12 | 0:point 1:raise/stick 1:hale=stand.w',
  dark: 'yard eyes @home2 | pim 9 | 0:light 1:cock 2:cheer',
  deep: 'loom @below | wren 11 | 0:point',

  // -------------------------------------------------------------- the Cinderwaste
  r0: 'road | wren 12 | 0:cock.x 1:raise.x 1*beat 2:ask 3:hold/half.s 4:light 4@wren=20',
  s3: 'road | wren 12 | 0:hold.d 1:cock 2:ask 3:sad',
  s4: 'road | wren 12 | 0:hold.d 1:sad 2:light 3:hold/stick.d 4:raise/stick 4~wren=stand/stick',
  s5: 'street lamp | you -10, edda 19 y15 climb/, +wren -29, -pet | 2:raise/ 2*light 4:stand/.d 5:stand.d 6:climb/ 7:you=hold 8:sad',
  s6: 'door | you -9, wren 13 | 0:point.u 1:point.u 2:cock 3:stand.d 4:reach.u 4*fourth 5:hold/half',
  s7: 'street | wren 12 | 0:cock.x 1:sad',
  s8: 'street lamp lit | you -12, edda 19 y15 climb/ | 0:cock.u 3:stand/.d 5:reach.u 6:raise/',
  s9: 'street | wren 12 | 0:cock.u 1:light 2:ask 3:stand.w',
  b0: 'street | you -14, wren -31, *kilnback 24 z1.4, -pet | 1:cock 3@wren=0 3:reach 3*rest 4:sad 4*gone 5:hold 6:stand.d 7:cock 8:point',

  // -------------------------------------------------------------- the Drowned Reach
  r1: 'water | hale 13 | 0:back 1:hale=back 2:hold.d',
  s11: 'water | hale 12 | 0:ask 1:hold.d 2:stand.x 3:kept 5:hold',
  s12: 'water | you -14 stand/stick, hale 12 | 0:cock 2:stand.d',
  s13: 'temple hop | hale 14 | 0:point.d 1:hold 2:kneel 3:stand.d',
  s14: 'water bells | hale 12 | 0:point.d 1:hold 2:cock.x 3:stand.w',
  s15: 'road | pim 4, wren 25 | 0:jump 1:cock 2:roar 2~pim=down 3:cock 4~pim=stand 4:point',
  s16: 'yard @home | edda 9, wren 29 y9 z.7 sit > | 0:point 1:cock 2:hold 3:stand.s 4:kept',
  s17: 'temple | hale 5, *sunkenlord 31 y7 z1.1 | 0:hold.u 1:sad',
  s18: 'street lamp | you -13 stand/twig, edda 15 | 0:reach/twig 1:stand 2:ask/twig 3:light/ 4:point/',
  s19: 'temple mural | hale 14 | 0:point.u 1:stand.u 2:point.u 3:reach.u',
  b1: 'temple | hale 3, *sunkenlord 28 y5 z1.35 | 0*rest 1:hold.u 2:sad 3:hold.d 4:ask',

  // -------------------------------------------------------------- the Rotwood
  r2: 'road | wren 12 | 0:light 1:sad',
  s21: 'road | maud 8, +wren 28 | 0:reach/pie 1:ask 2:kept/pie 2~you=hold/pie 2~maud=stand/ 4:cock 5:hold/pie 6:stand.s',
  s22: 'table | you -15 y4.4, wren 11 y4.4 | 0:hold/cup.d 1:cock 2:hold/cup.d',
  s23: 'road log | wren 12 sit | 0:sit.x 1:cock 2:sit.s',
  s24: 'fire | you -9, ilse 8 | 0:hold.d 0:you=kept 1:kept 1~you=kept 2:hold.d',
  s25: 'study | you -20, wren 1 y7.4 write/pen > | 0:sit 1:ask 2:sit.x',
  s26: 'study sill | you -31, edda -8, wren 16 sit <, -pet | 1:sit.s 2:hold 3:sit 4:sad 5:sit 6:stand.d 7-edda 7*lamp 7:point 8:sit.s',
  s27: 'road log | wren 12 sit | 0:sit 1:sit.s',
  s28: 'road log wood | wren 12 sit | 0:hold.d 1:sit.d 2:ask 3:sit 4:sit',
  s29: 'road | wren 12 | 0:reach 1:light 2:cock.s',
  b2: 'hill dusk | you -7 down, wren 9 down, pet -27 | 0:you=down 1:down.x 2:down 3:down.u 3*late 4~wren=down.x 4*sleep 6~you=down.x',

  // -------------------------------------------------------------- the Howling Span
  r3: 'road | hale 12 | 0:hold.s 1:stand.d',
  s31: 'road | you -14 stand/book, hale 12 | 0:hold/book.d 1:stand 2:point/book 3:stand.d',
  s32: 'hill grave dusk | edda 14 | 0:hold.d 1:cock 2:stand 3:light 4:ask 5:stand.u',
  s33: 'road | you -14 stand/stick, hale 12 | 0:hold/stick.d 1:stand 2:ask/stick 3:stand.u',
  s34: 'hill grave | +lull 8, hale 29 | 0:bow 1:point 2:hold.d 3:kept 4:stand 5:sad 6:hold 7:bow',
  s35: 'road | hale 12 | 0:hold.x 1:ask 2:stand.x',
  s36: 'road | mourne 14 | 0:back 1:mourne=back 1:cock.w 2:hold.x 3:stand 4:reach 5:back',
  s37: 'road | mourne 15 | 0:palm',
  s38: 'road kite | you -12 raise, hale 15 | 0:raise 1:hold.u 2:pull 3:stand.u q9a~you=stand.u q9a*free q9b~you=hold.u q9b*mine',
  s39: 'road | mourne 11, hale 29 | 0:point 1:ask 2:stand 3:stand.w',
  b3: 'road | mourne 10, +hale 30 | 0:palm 1:point 2:stand 3:hold.d 4:hold 5:stand.d 6:sad 7:back',

  // -------------------------------------------------------------- the Pale Pyre
  r4: 'road | hale 12 | 0:hold.d 1:stand 2:stand.x',
  s41: 'pyre | fray 6, hale 27 | 0:light 1:ask 2:cheer 3:hold 4:cock 5:point',
  s42: 'desk | hale 17 | 0:point.d 1:hold.d',
  s43: 'pyre | hale 13 | 0:hold.d 1:point.u 2:sad',
  s44: 'desk | you -20, edda 13 | 0:stand.d 1:cock 2:point.d 3:hold.d 4:sad 5:stand',
  s45: 'desk | you -11, hale 18 | 0:point.d 1:cock.d 2:hold.d 3:palm',
  s46: 'desk board | you -15, hale 17 | 0:point.u 1:stand 2:cock 3:light 4:raise/lantern 4~you=stand/lantern 5:stand.w',
  s47: 'road | mourne 14 | 0:sad 1:kept',
  s48: 'cart | ott 4, +quill 24 | 0:bow/jar 1:hold/jar 2:kept/jar 3:ask 4:raise/ 4~you=stand/jar 4~ott=stand/ 5-ott 5:cock q10a~you=stand q10a:reach/jar q10a.0:hold/jar.d q10a.1:sad/jar q10b:stand/jar q10b.0:light q10c:reach/jar q10c.0:kept q10c.1:hold/jar.d q10c.2:point',
  s49: 'desk paper | you -6 y7.4 write/pen, hale 19 | 0:reach 1:write/pen 2:cock.d 3:sit 4:stand.x',
  b4: 'pyre | you -16, hale -33, *pyrelich 18 z1.35, -pet | 0:hold.u 1:stand.w 3:point 4:stand.d 5*rest 6:reach 7*gone 8@hale=6 8:stand',

  // -------------------------------------------------------------- the Hollow
  r5: 'road crack | mourne 10 | 0:kneel 1~you=kneel 1:kneel 2:hold.d',
  s51: 'road log | lull 9 sit/spanner, +mourne 29 | 0:sit/spanner 2:sit/spanner.d 4:sit/spanner.d 5:point',
  s52: 'road marks | hale 15 | 0:hold.d 1:point.d 2:stand.d 3:sad',
  s53: 'road walk | hale 11 |',
  s54: 'road | mourne 12 | 0:cock.x 1:stand 2:point 3:hold.w',
  s55: 'road log | hale 10 | 0:hold.d 1:hold.w 2~hale=sit 2:sit 3~you=sit 3:sit.s',
  s56: 'fire | you -10 sit/book.d, hale 12 sit | 2:hale=wipe',
  s57: 'road walk | hale 11 |',
  s58: 'road | hale 12 | 0:hold.d 1:stand 2:sad 3:stand.d 4:ask 5:reach',
  s59: 'road | hale 12 | 0:hold.d q5a.0:palm q5b.0:hug',
  b5: 'cliff | you -14, mourne 7 | 0:sad 1:kept 2:hold 3*fall 3~you=catch 3~mourne=held 4:held 5:held.w 6:held 7:held.w',
  x5: 'core | you -20, mourne 1, hale 24 | 0:hold.d 1:stand 2:point 3:cheer 4:sad 5:kept 6:palm 7:stand',

  // -------------------------------------------------------------- the second night: Candlewick
  r6: 'road | hale 8, pim 27 | 0:hold.u 1:cock.x 2:ask 3:point',
  fire: 'fire ring @home2 | you -33, pim -16 down, quill 17 down, hale 33, rook -25 y10, ilse -8 y10, jory 9 y10, bram 26 y10, -pet | 0:hold.d 1:point 2:cock.w 3:stand.d 4:down.d 5:stand.d 6:hold.d 7~pim=stand 7:cock 8:cheer 9:hold.s 10:light',
  s61: 'street lamp | you -14, edda 17 stand/ladder | 1:hold.d 3:hold/ladder q6a:hold.d q6a.0:stand/ladder.w q6a.2:stand/ladder q6b:reach q6b.2:stand/ladder 4:hold/ladder.d 5:sad 6:stand/ladder 7:stand/ladder.d',
  s62: 'road | hale 12 | 0:cock 1:stand 2:hold/letter 3:hold/half',
  s63: 'road eyes | hale 11, *cindreaver 31 y12 z.8 <, *mournmaw -34 y12 z.8 > | 0:point 1:hold',
  s64: 'street lamp dark | pim 2, hale 21 | 0:hold.d 1:stand.d 2:sad 3:hold 4:cock 5:stand 6:reach/ladder',
  s65: 'street lamp | you 19 y15 climb/, edda -13, -pet | 0:climb/ 1:point 2:stand/ 3:point 4:cock/ 5:call 6:hold/list 7:cock/ 8:point',
  s66: 'yard @home2 | maud 12 | 0:hold.d 1:stand.d 2:kept 3:ask 4:stand.w 5:reach/pie',
  s67: 'yard @home2 | bram 13 | 0:point 1:cock 2:kept',
  s68: 'sickbed | you -33, pim -20, maud 34, -pet | 0:hold.d 1:reach 2:hold.d 3:ask q11a:raise q11a*held q11a.0:raise.d q11a.1:hold.d q11a.2:cock q11b:sad q11b.0:sad q11b*dawn q11b.1:hold.x q11b.2:stand.d',
  s69: 'fire @home2 | pim -9 down/bowl, edda 12 sit/bowl, -you -pet | 0:down/bowl 1:sit/bowl 2:cock 3:sit/bowl 4:down/bowl.w 5:eat',
  b6: 'road dawn | you -14, hale -31, *cindreaver 22 z1.3, -pet | 0:stand 1:hold 2:kept 2*rest 3@hale=4 3:stand 3*gone 4:stand.d',

  // -------------------------------------------------------------- the second night: the sea
  r7: 'water choir | hale 12 | 0:cock.x 1:hold.x',
  s71: 'yard @home2 | pim 5 kneel, hale 25 | 0:listen 1:hold 2~pim=stand 2:cock 3:ask 4:kept',
  s72: 'water | you -14 stand/stick, hale 12 | 0:cock 1:swing/stick 2:stand.s',
  s73: 'gate @home2 | you -30, bram -10, fray 12 y33 dangle, -pet | 0:point.u 1:dangle.s 2:stand.u 4:hold.u 5:dangle 6:raise.u 7:dangle.w',
  s74: 'yard @home2 | pim 8 | 0:light 1:ask 2:sad 3:reach',
  s75: 'water choir | lull 7, hale 27 | 0:point.d 1:cock 2:hold.d 3:reach 4:hold 5:kept q12a:stand.d q12a*hush q12a.0:hold.x q12a.1:cock.w q12b.0:sad q12b.2:sad',
  s76: 'street lamp | you -31, pim -8, edda 14 stand/lantern, quill 32, -pet | 0:point.u 1:hold/lantern 2:cock 3:hold/lantern.d 4:cock 5:stand/lantern',
  s77: 'fire @home2 | jory -21, ilse 1 y7, rook 21, -you -pet | 0:toss 1:hold 2:light',
  s78: 'water | hale 12 | 0:hold.x 1:ask 2:cock.w 3:cock 4:stand.s',
  s79: 'yard @home2 | pim 3, hale 24 | 0:jump 1:ask 2:cheer 3:hold.w',
  b7: 'water choir | hale 11 | 0:hold.d 2:stand.x 2*rest 3:reach 3@you=-5',

  // -------------------------------------------------------------- the second night: the wood
  r8: 'garden wild | pim 9 | 0:point 1:stand 2:cock',
  s81: 'road log | lull 7 sit/spanner, hale 27 | 1:hold 2:sit/spanner.d 3:sad/spanner 4:cock 5:sit.s',
  s82: 'garden wild | bram 14 | 0:reach.s 1:palm 2:point',
  s83: 'cart @home2 | you -13 sit, quill 10 sit | 0:sit.s 1:sit.d 2:sit 3:sit.d 4:sit 5:sit.d 6:sit 7:sit.d',
  s84: 'yard @home2 | pim 8 | 0:hold/letter.d 1:point/letter.s',
  s85: 'garden wild ladder | edda 14 | 0:point.d 1:kneel 2:stand.u 3:ask 4:stand 5:hold.d',
  s86: 'gate @home2 | fray 5, bram 26 | 0:hold.d 1:cock 2:palm 3:point 4:cheer 5:kept q13a.0:palm q13a.1:light q13b.0:cock q13b.2:stand.w',
  s87: 'yard @home2 | you -17, rook 4, tam 31 y10 z.8 stand/lantern > | 0:point 1:hold.s',
  s88: 'street lamp | you -13 stand/ladder, edda 15 | 0:hold q7a.0:palm q7b.0:point q7b.1:hold.x q7b.3:stand.x 1:light',
  s89: 'gate @home2 | bram 5 hold/plate, pim 24 | 0:hold/plate 1:bram=hold/plate.d 2:bram=hold/plate.d 3:bram=hold/plate.d 4:jump',
  b8: 'garden | pim 6 | 0:point 1:cock.w 2:reach 3@pim=17 3*ride 4:stand.s 5*ride',

  // -------------------------------------------------------------- the second night: the storm
  r9: 'storm | hale 12 | 0:hold.u 1:ask 2:point.u',
  s91: 'yard @home2 | maud 12 | 0:reach 0:you=kept 1:hold.s 2:stand.d 3:ask 4:cock.w',
  s92: 'storm | tam 12 | 0:hold.u 1:ask 2:stand.s',
  s93: 'shelves | you -21, ott 4 y7.4 write/pen >, -pet | 0:sit 1:write/pen 2:sit 3:sit q14a.0:write/pen q14b.0:write/pen q14b.1:sit.w q14c.0:sit.w q14c.2:sit.x',
  s94: 'yard @home2 | pim 8 | 0:jump 1:ask 2:light',
  s95: 'fire @home2 | you -17, quill 5, hale 23, rook -8 y11, ilse 14 y11 | 0:reach/list 0~you=stand/list 1:hold/list.d 2:point 3:hold/list.d 4:sad 5:kept q15a.0:stand.x q15a.1:cheer q15a.2:reach/bread q15b.0:hold/list q15b~you=stand q15b.1:hold/list.d q15c~you=stand q15c*burn q15c.1:stand.d q15c.2:stand.d',
  s96: 'street lamp | you -31, mourne -8, edda 14, -pet | 0:hold 1:stand 2:sad 3:light 4:kept 5:hold.d 6:stand.x 7:hold/letter 8:hold/letter.d 9:cock 10:hold/letter.x 11:stand.x',
  s97: 'yard @home2 | you -16, mourne 4, edda 25 stand/lantern | 0:hold.d 1:sad 2:edda=hold/lantern.d 3:stand.w 4:stand/lantern 5:hold/lantern.x',
  s98: 'washing @home2 | ilse 10 | 0:kept.u',
  s99: 'supper | pim -43, maud -28, lull -14, you 0, fray 14, ott 28, edda 43, -pet | 0:cheer 1:reach 2:hold.d 3:light 4:raise 5:cock 6:hold 7:stand 8:stand.x 9:stand',
  b9: 'storm rain | hale 12 | 0:stand.u 1:kept.u 2:raise.u 3:point.u 3*leaving',

  // -------------------------------------------------------------- the second night: the ash
  r10: 'ferry | hale 13 | 0:point 1:hold.d',
  s101: 'road walk | hale 11 |',
  s102: 'gate open @home2 | you -29, maud -7, fray 15, -pet | 0:cock 1:stand 2:hold.d 3:cock 4:stand.x 5:hold 6:stand.s',
  s103: 'road log | you -12 sit, hale 10 sit | 1:sit 2:sit.s',
  s104: 'ferry | edda 13 | 0:point 1:hold.d 2:palm 3:you=stand.d 4:stand.x 5:sad 6:stand 7:hold',
  s105: 'fire @home2 | you -32, ilse -13, rook 3 y7, jory 17, hale 34, -pet | 0:hold 1:light 2:hold.d 3:cheer 4:sad 5:toss',
  s106: 'ferry | hale 13 | 0:point 1:hold 2:stand.d',
  s107: 'cart @home2 | quill 12 | 0:kept 1:hold.s',
  s108: 'shelves | you -21, ott 5, hale 27, -pet | 0:hold/list 1:cock 2:hold/list.d 3:hold.w 4:hold/list.x',
  s109: 'sign | you -14, edda 21 | 0:point 1:cock 2:reach 3:stand.w 4:stand.d 5:hold.x',
  b10: 'rowing | you -8 row/oar, hale 10 sit <, -pet | 0:row/oar 1:sit 2:row/oar.s',

  // -------------------------------------------------------------- the second night: the First Bell
  r11: 'bell | pim 5, hale 25 | 0:point.u 1:hold.u 2:cock.u',
  s111: 'bell | hale 13 | 0:hold q8a.0:stand.x q8b.0:hold.s 1:stand.d',
  s112: 'bell | hale 8, +edda 28 | 0:hold.d 1:stand.d 2:kept.d 3:point.d 4:raise 5:stand 6:stand.d 7:stand.x 8:point',
  s113: 'road walk | hale 11 |',
  s114: 'gate pear @home2 | pim 4, hale 25 | 0:point.u 1:stand.u 2:hold.u 3:stand.u 4:kept 5:stand.u 6:stand.s',
  s115: 'road walk | hale 11 |',
  s116: 'fire | you -10 sit/book.d, pim 11 down | 2~pim=stand 2:jump',
  s117: 'bell | pim 4, hale 23 | 0:cock 1:stand.s 2:ask 3:hold.s',
  s118: 'road | you -30, pim -10, edda 9 hold/lantern, hale 29, -pet | 0:pull/lantern 1:hold.u 2:hold/lantern 3:ask 4:hold/lantern.d 5:hold.w 6:stand.w 7:hold/lantern.d 8:hug/lantern',
  s119: 'gate open @home2 | you -31, pim -13, edda 4 hold/lantern, tam 21, bram 36, -pet | 0:hold/lantern.d 1:cock 2:stand/lantern.w 3:ask 4:hold/lantern.x 5:point',
  b11: 'bell all | you -40, pim -27, rook -13, ilse 1, mourne 15, edda 28 stand/list, hale 42, -pet | 0:point.u 1:raise/spoon 2:light 3:hold.g 4:stand.x 5:hold/list 6:cheer 6*ring 7:hold.u',
  x11: 'bell | you -18, pim -2, hale 14, mourne 31 | 0:hold.s 1:kept 2:jump 3:hold.g 4:stand.s 5:cock 6:hold 7:stand.s',
  x12: 'street lamp lit all @home2 | edda 14 stand/lantern | 0:hold/lantern.w 1:cock.w 2:hold/lantern.s 3:stand 4:stand.d 5:hold.x 6:stand.d 7:point 8:cock 9:light',

  // -------------------------------------------------------------- afterwards, and below
  r12: 'gate open @home | pim -1, hale 16, bram 33 | 0:hold.u 1:stand 2:light/half',
  z0: 'stair @hollow2 | you -26, pim -9 listen, hale 9, edda 28, -pet | 0:listen 1:hold.d 2:cock.d 3:hold.d 4:point 4~pim=stand',
  z1: 'below | averil 15 kneel/ < | 0:kneel/ 1:hold 2:kneel/ 3:ask 4:kneel/ 5:sad 6:kneel/',
  z2: 'below | averil 15 kneel/ <, +mourne -30, +hale -32 y4, +wick 1 | 0:kneel/ 1:hold 2:kneel/.w 3:reach 4*open 5:kneel/.w 6:stand 7:hold 8:hold 7~averil=down/ 8~averil=down/ 9:down/.x',

  // -------------------------------------------------------------- what was decided
  end1: 'core | you -20, mourne 1, hale 24 | 0:reach 1:cock.w 2~you=raise.u 2~mourne=raise.u 2~hale=raise.u',
  end2: 'core | you -20, mourne 1, hale 24 | 0:hold.x 1*still 1:cock.w 2:light.w 3*again 3:hold.g 4:kept 5:hold.g',
  last1: 'below open @below | you -14, averil 17 kneel/ <, wick 2, +hale -33 y4, +maud 37, -pet | 0@you=-10 0:reach 1:kneel/ 2:hold.s 3:cock 4:kneel/ 5:stand.d 6~wick=down.d 6:hold.g 7:kept.s',
  last2: 'below open clapper @below | you -14, lull -33, averil 17 down/ <, wick 1, +mourne 38, +hale -39 y5, +edda -31 hold/dead, -pet | 0:point.u 1*out 1:hold 2@wick=12 2~wick=down.x 3:down 4-lull 5:hold.w 6:hold.x 7:hold/dead.d 8:reach 9:hold/dead.g',
  last3: 'below open @below | you -14, fray -31, averil 17 kneel/ <, wick 3, +edda 36, +hale -42 y5, +pim 2, -pet | 0:palm 1:kneel/.w 2:light 3:ask.s 4-wick 4:reach/ 4~averil=stand/ 5*free 5:raise/ 5~edda=stand/ 6:cock.x 7:jump',
  last4: 'below open @below | you -14, averil 17 kneel/ <, wick 2, +edda 36, +hale -40 y4, +pim -28, -pet | 0:hold.d 1:ask 2:kneel/.w 3:light 4:kneel/ 5:hold.s 6:kneel/.d 7:light.s 8:cock 9:hold.g 10:jump 10~wick=cheer 10~you=cheer 10~averil=stand/.s',
  echo0: 'leaf | wren 12 | 0:cock.w 1:light.s 2:raise/stick 2~wren=stand/stick',
  echo1: 'leaf | wren 12 stand/stick | 0:hold/stick.s 1:point 2:cock/stick 3:ask 4:hold/stick 5:cock 6:hold/stick.s 7:reach/stick 7:you=hold',

  // -------------------------------------------------------------- the old days, before and after
  bread0: 'bakery grey @cinder | kilnback=baker -9 hold/oar, wren=lad 15 y1 down/, -you -pet | 1:kilnback=raise/oar 2:raise/oar 3~wren=stand/ 3:cock.w 4:hold/oar 5:hold/bread.d 5~wren=stand/bread 6:raise/oar',
  bread1: 'bakery @cinder | kilnback=baker -9, wren=lad 13 stand/bread, -you -pet | 0:hold/bread 1:hold.s 2:sad/ 3:kept 4:reach/bread 4~wren=hold/bread 5~wren=munch/bread 5~kilnback=stand.s',
  pier0: 'pier @reach | wren=wrenthen -36 dangle/, hale -12 dangle/, mourne 12 dangle/, four 36 dangle/, -you -pet | 2:giggle/ 3:dangle/.x 4:dangle/.u 6:giggle/',
  pier1: 'pier @reach | wren=wrenthen -36 dangle/, hale -12 dangle/, mourne 12 dangle/, four 36 dangle/, -you -pet | 0*one 0:giggle/ 1:dangle/.s 2:dangle/.s 3:dangle/.w 5~wren=giggle/ 5~mourne=giggle/',
  night0: 'watch @hollow | hale 13, mourne 34 sad, wren=wrenthen -19, -you -pet | 1:hold.d 2:palm 3@wren=-8 3~wren=down/ 3:light.s 4:kept.d',
  night1: 'watch cups @hollow | wren=wrenthen -8 down/.d, hale 15, mourne 46 y5 lie, -you -pet | 0:down/ 1:hold.d 2:down/.w 3:hold.d 4:down/.d 5~wren=down/.x',
  count0: 'table night @span | wren=wrenthen -30 y4.4 stand.x, hale 0 y4.4 stand.x, mourne 29 y4.4, -you -pet | 1:hold.w 2:hold.x 3:palm.w 4:hold.x 5:sad 6:hold.d 7-mourne',
  count1: 'storm rain alone @span2 | mourne 6, -you -pet | 0:cock.w 1:hold.u 2:hold.g 3~mourne=back',
  page0: 'pyre @pyre2 | four -14 sad, pyrelich=priest 16, -you -pet | 1:raise 2:hold.d 3:ask 4:sad 5:point.w 5*eyes 6:hold.d 7@four=17 7@pyrelich=-13 7:raise',
  page1: 'pyre @pyre | four -14 stand.d, pyrelich=priest 16, -you -pet | 0:kept 1:sad 2:ask 3:hold.d 4~pyrelich=hold.x',
  heartbeat0: 'core @hollow | wren=wrenthen -38, hale -13, mourne 13, four 38, -you -pet | 0:point 1:hold.x 2:cheer 3:light 4:hold.s 5:cock.w 6~wren=stand.u 6~hale=stand.u 6~mourne=stand.u 6~four=stand.u',
  heartbeat1: 'cliff @hollow | four -14, mourne 7, -you -pet | 0*fall 0~four=catch 0~mourne=held 1:catch.w',
  ditch0: 'ditch @cinder | wren=wrenthen -18 down/, four 9, -you -pet | 0:down/ 1:hold.d 2:down/.s 3:stand.d 4:down/stick 5:hold/stick.d 5~four=stand/stick 6:down/ 6*hedge',
  ditch1: 'ditch @cinder | wren=wrenthen -18 down/, four 9 stand/stick, -you -pet | 0:cheer/stick 1:down/.s 2:cock/stick 3:down/half 4:hold/stick 5:down/.s 6~four=stand/bread',
  choir0: 'choir @reach2 | hale -12 y10, four 12 y10, -you -pet | 0:hale=stand.x 1:point 2:cock 3:hold 4:light 5:hold.x 6*come 6:point.w 7:stand',
  choir1: 'choir @reach2 | hale -12 y10, four 12 y10, -you -pet | 0:cock.w 1:hold 2:hold.s 3:hold.x 4~hale=stand.d',
  swing0: 'garden snow rides @rot | thornhide=gran -10, four=kid 15, -you -pet | 1:dangle/.w 2:hold 3:dangle/.d 4:raise 4~thornhide=stand',
  swing1: 'garden snow rides @rot | thornhide=gran -10, four=kid 15, -you -pet | 0:dangle/.w 1:hold.s 2:dangle/ 3:kept 4~thornhide=back',
  roof0: 'roof @span2 | mourne -7, four 19, -you -pet | 0:raise 1:hold 2:light.s 3:hold 4:laugh 5:hold 6:hold.g',
  roof1: 'roof @span2 | mourne -7, four 19, -you -pet | 0:cock 1:hold 2:ask 3:hold.s 4:ask.w 5:hold 6~mourne=laugh',
  ferry0: 'quay @cinder2 | brinewraith=ferry 30 y5 stand/oar, edda -26 stand/, four -4, -you -pet | 0:hold/oar 1:point 2:stand/.d 3:ask 4:stand/.u 5:hold 6:hold/.d 7:kept 8:stand/.w 9:hold',
  ferry1: 'quay @cinder2 | brinewraith=ferry 30 y5 stand/oar, four -4, -you -pet | 0:stand/oar 1:stand.d 2*swings 2-brinewraith 2@four=-12 2~four=stand.d 3~four=sad 4:hold.d',
  supper0: 'table pot @home | wren=wrenthen -33 y4.4, hale -12 y4.4, mourne 12 y4.4, four 33 y4.4, -you -pet | 1:hold/spoon.s 2:cock 3:raise/spoon 4:hold 5:light 6:laugh',
  supper1: 'table pot @home | wren=wrenthen -33 y4.4, hale -12 y4.4, mourne 12 y4.4, four 33 y4.4, -you -pet | 0:point 1:palm 2:hold.d 3:cock.x 4:hold.x 5:kept.s 6:light.s 7:hold.s 8~wren=munch 8~mourne=cock.x 9~four=stand.s',
};
