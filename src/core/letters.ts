import { SP, PEOPLE_SP } from './data';
import { TWIST, type TwistId } from './hard';
import { isRegalia, type RegaliaId } from './regalia';
import { cleanName } from './saga';

/**
 * A duel by letter. You choose three of your creatures and one rule, beat them yourself, and send them to a friend as a link.
 * The friend fights them with three of their own. Everybody counts as the same level here: only who you bring and how well
 * you play matters, so nothing anybody owns or buys can win it. There is no server in between: the whole letter is the link.
 */
export const LETTERS_AT = 3;
export const KEPT = 12, ANSWERS = 6;
export type Guise = 'own' | 'gild' | 'alt' | RegaliaId;
export interface Card { sp: string; skin: Guise }
/** Rounds it took, who was still standing, and how much health was left, in percent. */
export interface Mark { rounds: number; up: number; hp: number }
/** What a link holds. An answer brings both marks along, so it can be read by whoever has lost the letter. */
export interface Letter { seed: number; rule: TwistId; team: Card[]; name: string; mark: Mark; answer: { name: string; team: Card[]; mark: Mark } | null }
/** What you keep of it. `mine` is one you wrote, with the answers that came back; otherwise `own` is your best try. */
export interface Kept extends Omit<Letter, 'answer'> { mine: boolean; own: Mark | null; with: Card[] | null; back: { name: string; mark: Mark }[] }
export interface Post { sign: string; kept: Kept[]; folk: Record<string, Mark> }
export const freshPost = (): Post => ({ sign: '', kept: [], folk: {} });

/** Above zero when the first is better: fewer rounds, then more of them standing, then more health. */
export const better = (a: Mark, b: Mark): number => b.rounds - a.rounds || a.up - b.up || a.hp - b.hp;
export const markText = (m: Mark): string => `${m.rounds} round${m.rounds === 1 ? '' : 's'}, ${m.up} standing, ${m.hp}% health`;

// ---------------------------------------------------------------- in a link
const RULES = Object.keys(TWIST) as TwistId[];
const TAG = '#letter=';
const whole = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const readMark = (v: unknown): Mark | null => {
  if (!Array.isArray(v) || v.length !== 3) return null;
  const rounds = whole(v[0], 1, 99), up = whole(v[1], 1, 3), hp = whole(v[2], 0, 100);
  return rounds === null || up === null || hp === null ? null : { rounds, up, hp };
};
const readTeam = (v: unknown): Card[] | null => {
  if (!Array.isArray(v) || v.length !== 3) return null;
  const out: Card[] = [];
  for (const x of v) {
    if (typeof x !== 'string' || x.length > 40) return null;
    const [sp, skin] = x.split(':');
    if (!Object.prototype.hasOwnProperty.call(SP, sp) || PEOPLE_SP.includes(sp) || out.some((c) => c.sp === sp)) return null;
    out.push({ sp, skin: skin === 'gild' || skin === 'alt' || isRegalia(skin) ? skin : 'own' });
  }
  return out;
};
const packMark = (m: Mark): number[] => [m.rounds, m.up, m.hp];
const packTeam = (t: readonly Card[]): string[] => t.map((c) => (c.skin === 'own' ? c.sp : `${c.sp}:${c.skin}`));
/** Two letters at the end, so that a link that was cut off is noticed. */
const sum = (t: string): string => { let x = 7; for (let i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) % 1296; return x.toString(36).padStart(2, '0'); };
export function write(l: Letter): string {
  const raw = JSON.stringify([1, l.seed, RULES.indexOf(l.rule), l.name, packTeam(l.team), packMark(l.mark), ...(l.answer ? [l.answer.name, packTeam(l.answer.team), packMark(l.answer.mark)] : [])]);
  const text = btoa(String.fromCharCode(...new TextEncoder().encode(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return TAG + text + sum(text);
}
/** Takes a link, a whole message with a link in it, or only the code. Whatever is not a letter is null: it comes from outside. */
export function read(from: unknown): Letter | null {
  if (typeof from !== 'string' || from.length > 4000) return null;
  const m = /#letter=([\w-]{20,1200})/.exec(from);
  if (!m) return null;
  const text = m[1].slice(0, -2);
  if (sum(text) !== m[1].slice(-2)) return null;
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const v: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!Array.isArray(v) || v[0] !== 1 || (v.length !== 6 && v.length !== 9)) return null;
    const seed = whole(v[1], 1, 0x7fffffff), rule = whole(v[2], 0, RULES.length - 1), team = readTeam(v[4]), mark = readMark(v[5]);
    if (seed === null || rule === null || !team || !mark) return null;
    const l: Letter = { seed, rule: RULES[rule], name: cleanName(v[3]), team, mark, answer: null };
    if (v.length === 9) { const t = readTeam(v[7]), k = readMark(v[8]); if (!t || !k) return null; l.answer = { name: cleanName(v[6]), team: t, mark: k }; }
    return l;
  } catch { return null; }
}

// ---------------------------------------------------------------- the box
/** Newest first. The oldest ones make room, but never one that still waits for you if there is another. */
function keep(p: Post, k: Kept): Kept {
  p.kept = [k, ...p.kept.filter((x) => x !== k)];
  while (p.kept.length > KEPT) { const i = p.kept.map((x) => x.mine || !!x.own).lastIndexOf(true); p.kept.splice(i > 0 ? i : p.kept.length - 1, 1); }
  return k;
}
const find = (p: Post, seed: number, mine: boolean): Kept | undefined => p.kept.find((x) => x.seed === seed && x.mine === mine);
export type Got = { kind: 'new' | 'known'; k: Kept } | { kind: 'mine'; k: Kept } | { kind: 'answer'; l: Letter; k: Kept | null };
/** A letter or an answer comes in. */
export function receive(p: Post, l: Letter): Got {
  const mine = find(p, l.seed, true);
  if (l.answer) {
    const a = l.answer;
    if (mine) {
      const old = mine.back.find((x) => x.name === a.name);
      if (!old) mine.back = [{ name: a.name, mark: a.mark }, ...mine.back].slice(0, ANSWERS);
      else if (better(a.mark, old.mark) > 0) old.mark = a.mark;
      keep(p, mine);
    }
    return { kind: 'answer', l, k: mine ?? null };
  }
  if (mine) return { kind: 'mine', k: mine };
  const had = find(p, l.seed, false);
  if (had) return { kind: 'known', k: keep(p, had) };
  return { kind: 'new', k: keep(p, { seed: l.seed, rule: l.rule, team: l.team, name: l.name, mark: l.mark, mine: false, own: null, with: null, back: [] }) };
}
/** You have beaten your own three: now it can go out. */
export const post = (p: Post, seed: number, rule: TwistId, team: Card[], mark: Mark): Kept => keep(p, { seed, rule, team, name: p.sign, mark, mine: true, own: null, with: null, back: [] });
/** A try of yours at a letter. Only the best one is kept, and nobody hears about the others. */
export function tried(k: Kept, m: Mark, team: Card[]): boolean {
  if (k.own && better(m, k.own) <= 0) return false;
  k.own = m;
  k.with = team;
  return true;
}
/** What goes back once you have won: both marks, and who you did it with. */
export const answerOf = (p: Post, k: Kept): Letter | null => (k.mine || !k.own || !k.with ? null : { seed: k.seed, rule: k.rule, team: k.team, name: k.name, mark: k.mark, answer: { name: p.sign, team: k.with, mark: k.own } });
export const waiting = (p: Post): number => p.kept.filter((k) => !k.mine && !k.own).length;
/** Won and lost against everybody who writes to you, over the letters you still have. */
export function tally(p: Post): { name: string; won: number; lost: number }[] {
  const out = new Map<string, { name: string; won: number; lost: number }>(), add = (name: string, d: number): void => { const x = out.get(name) ?? { name, won: 0, lost: 0 }; if (d > 0) x.won++; else if (d < 0) x.lost++; out.set(name, x); };
  for (const k of p.kept) { if (k.mine) k.back.forEach((a) => add(a.name, better(k.mark, a.mark))); else if (k.own) add(k.name, better(k.own, k.mark)); }
  return [...out.values()].filter((x) => x.name && x.won + x.lost > 0);
}

// ---------------------------------------------------------------- from a save
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const saved = (v: unknown): Mark | null => { const m = rec(v); return readMark([m.rounds, m.up, m.hp]); };
const cards = (v: unknown): Card[] | null => readTeam(Array.isArray(v) ? v.map((c) => { const q = rec(c); return `${String(q.sp)}:${String(q.skin)}`; }) : null);
export function readPost(v: unknown, folk: readonly string[]): Post {
  const r = rec(v), out = freshPost();
  out.sign = cleanName(r.sign);
  for (const x of Array.isArray(r.kept) ? r.kept.slice(0, KEPT) : []) {
    const k = rec(x), seed = whole(k.seed, 1, 0x7fffffff), mark = saved(k.mark), team = cards(k.team), mine = k.mine === true, used = mine ? null : cards(k.with), own = used && saved(k.own);
    if (seed === null || !mark || !team || !RULES.includes(k.rule as TwistId)) continue;
    const back = (Array.isArray(k.back) ? k.back.slice(0, ANSWERS) : []).flatMap((b) => { const m = saved(rec(b).mark); return m ? [{ name: cleanName(rec(b).name), mark: m }] : []; });
    out.kept.push({ seed, rule: k.rule as TwistId, team, name: cleanName(k.name), mark, mine, own, with: own && used, back: mine ? back : [] });
  }
  for (const id of folk) { const m = saved(rec(r.folk)[id]); if (m) out.folk[id] = m; }
  return out;
}
