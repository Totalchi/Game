import { formOf } from '../../core/calc';
import type { Line } from '../../core/data';
import { KNOWN } from '../../core/olddays';
import { tellable } from '../../core/saga';
import type { State } from '../../core/state';
import type { App } from '../app';
import { bodyOf } from '../creatures';
import { AIR } from './cards';
import { Foley } from './foley';
import { BEAT } from './opening';
import type { Act, Actor } from './puppet';
import { by, numbered, sceneOf, script, type Do, type Scene, type Stand } from './scenes';
import { NEAR, SETS, figure, type Fig, type View } from './sets';
import { Stage, clamp, ease, type Pt3 } from './stage';

/**
 * Behind the words of every conversation in the story stand the people who say them.
 * Where that is and what they do is written down in scenes.ts, what it looks like in sets.ts. This is what makes it go:
 * who walks in, who looks at whom, whose mouth moves, where the camera is, and getting the next line ready before anybody asks for it.
 */

/** What somebody does with their hands when nobody has told them: telling, asking, and out loud. */
const MANNER: Record<string, readonly [tell: readonly Act[], ask: readonly Act[], loud: readonly Act[]]> = {
  you: [['hold', 'kept', 'light'], ['cock', 'ask'], ['point', 'raise']], wren: [['light', 'hold', 'kept'], ['cock', 'ask'], ['laugh', 'raise']], hale: [['hold', 'kept', 'hold'], ['cock', 'ask'], ['point', 'raise']],
  pim: [['light', 'kept', 'point'], ['ask', 'cock'], ['jump', 'cheer', 'raise']], edda: [['hold', 'cock', 'hold'], ['cock', 'ask'], ['point', 'raise']], mourne: [['hold', 'kept'], ['cock'], ['palm', 'point']],
  maud: [['kept', 'hold', 'reach'], ['ask', 'cock'], ['raise', 'point']], fray: [['light', 'point', 'kept'], ['cock', 'ask'], ['laugh', 'raise']], ott: [['hold', 'bow', 'kept'], ['cock', 'ask'], ['raise']], lull: [['hold', 'bow'], ['cock'], ['raise']],
  rook: [['light', 'point'], ['cock', 'ask'], ['laugh', 'cheer']], quill: [['kept', 'light', 'hold'], ['cock', 'ask'], ['raise', 'point']], bram: [['hold', 'point'], ['cock'], ['raise', 'point']], jory: [['light', 'toss'], ['cock', 'ask'], ['cheer', 'raise']],
  ilse: [['kept', 'hold'], ['ask', 'cock'], ['raise']], tam: [['hold', 'light'], ['cock', 'ask'], ['jump', 'raise']], wick: [['hold', 'kept'], ['cock', 'ask'], ['jump', 'cheer']], averil: [['hold', 'kept'], ['cock', 'ask'], ['raise']],
};
/** Whoever sits, lies or hangs somewhere stays there while they talk. */
const STAYS: ReadonlySet<Act> = new Set<Act>(['sit', 'down', 'kneel', 'climb', 'write', 'dangle', 'lie', 'bed', 'catch', 'held', 'row', 'eat', 'giggle', 'listen', 'fall', 'back']);
/** Something you do once, and then your hands come down again. */
const ONCE: ReadonlySet<Act> = new Set<Act>(['point', 'light', 'raise', 'cock', 'ask', 'jump', 'cheer', 'palm', 'reach', 'call', 'laugh', 'pull', 'swing', 'toss', 'bow']);
/** What has to be in the picture besides the people. */
const ALSO: Record<string, readonly [number, number]> = {
  gate: [-39, 39], lamp: [0, 32], kite: [0, 31], wood: [0, 41], bell: [-38, 38], stair: [-37, 37], garden: [-36, 38], supper: [-51, 51], hop: [0, 32], mural: [-38, 40], study: [-28, 38], table: [-32, 36], desk: [-26, 26], board: [-31, 33], door: [-24, 48], loom: [0, 48], core: [-26, 26],
  pyre: [-27, 26], sign: [-31, 37], rowing: [-42, 52], cliff: [-26, 24], choir: [-40, 42], yard: [-40, 36], cart: [0, 50], ferry: [0, 44], storm: [0, 32], below: [-24, 28], bakery: [-32, 46], pier: [-46, 46], watch: [-24, 30], ditch: [-30, 42], roof: [-30, 30], quay: [-34, 46], leaf: [-24, 34], sickbed: [-24, 42], washing: [-32, 44], street: [-34, 24], hill: [-20, 24], shelves: [-26, 30],
};
/** What there is to hear when something happens. */
const HEAR: Record<string, (a: Foley) => void> = {
  light: (a) => a.flare(), lamp: (a) => a.flare(), burn: (a) => a.sizzle(1.2), rest: (a) => a.bloom(), gone: (a) => a.fading(2.4), leaving: (a) => a.fading(3.4), fall: (a) => { a.crack(0.7); a.whoosh(0.8, 0.1); }, held: (a) => a.beatnote(3), free: (a) => a.whoosh(0.6), ring: (a) => a.knell(0.8),
  one: (a) => { for (let i = 0; i < 4; i++) a.beatnote(i); }, again: (a) => { a.heart(0.9, 0.1); a.bloom(); }, out: (a) => a.clack(0.7), swings: (a) => a.squeak(0.5), come: (a) => a.splash(0.5), hedge: (a) => a.scamper(4),
  beat: (a) => { for (const t of [0.2, 1.1, 2]) a.heart(0.8, t); }, hush: (a) => a.puff(), open: (a) => { a.slam(0.35); a.bloom(); }, fourth: (a) => a.ting(0.5, 5), dawn: (a) => a.birds(),
};

const hash = (x: string): number => { let v = 7; for (let i = 0; i < x.length; i++) v = (v * 31 + x.charCodeAt(i)) >>> 0; return v; };
interface Say { from: number; till: number; act: Act | null }
/** A line in sentences: about when each of them is said, and what the hands do. */
function sentences(key: string, who: string, text: string): Say[] {
  const m = MANNER[who] ?? MANNER.you; let t = 0.18;
  return (text.match(/[^.!?…]+[.!?…]*/g) ?? [text]).map((x) => x.trim()).filter(Boolean).map((x, i) => {
    const secs = Math.max(0.45, x.length / 15.5), r = hash(`${key}${who}${i}${x}`), end = x.slice(-1), list = end === '?' ? m[1] : end === '!' ? m[2] : m[0], from = t; t += secs + 0.34;
    return { from, till: from + secs, act: end !== '?' && end !== '!' && r % 5 > 2 ? null : list[r % list.length] };
  });
}
/** The part of the picture that is left over by the board: rows in dots, and while there is a question the first column of the answers. */
export interface Room { feet: number; ask: [left: number, top: number] | null; right: number }
interface Now { index: number; speaker: string; before: string; text: string; says: Say[]; stands: Map<string, Stand>; fx: Map<string, number>; q: number; /** Nobody can hear it, or it has been said: when. */ mute: boolean; over: number }
interface Body { x: number; here: boolean; flip: boolean; moves: boolean; /** Steps in a second: somebody who still has far to go hurries. */ pace: number }

/** Who stands in front of whom on the same spot: creatures behind people, and you in front of everybody. */
const rank = (f: Fig): number => (f.wraith ? 0 : f.who === 'pet' ? 1 : f.who === 'you' || f.who === 'four' ? 3 : 2);
/** From one picture into the next, with nobody walking in between. */
const CUT: ReadonlySet<string> = new Set(['swings']);
/** Words that come without a face beside them. */
const FACELESS: ReadonlySet<string> = new Set(['teller', 'journal', 'paper']);
const nameOf = (l: Line): string => (l.who === 'wraith' ? l.sp! : l.who);
/** One conversation, from its first line to its last. */
export class Show {
  k = 1;
  private lo = 0; private hi = 0;
  private readonly bodies = new Map<string, Body>();
  private readonly began = new Map<string, number>();
  private readonly seats: number[];
  private readonly free: number;
  private right = 0;
  private readonly seed: number;
  private camx: number | null = null; private cx = 0; private lift = 0; private q = 0; private slide: number;
  private now: Now | null = null;
  /** Seconds since the curtain went up, and in this line. */
  total = 0; t = 0;
  room: Room | null = null;
  constructor(private readonly save: State, private readonly key: string, readonly sc: Scene) {
    this.seed = hash(key) % 997; this.slide = (this.seed % 61) * 13;
    const low = new Set<number>(), at = new Map(sc.cast.map((p) => [p.who, p.x] as const)); for (const p of sc.cast) if (p.act.act === 'sit' && p.y < 2) low.add(p.x);
    for (const o of sc.orders) if ((o.kind === '~' || o.kind === ':') && /^sit\b/.test(o.what)) { const x = o.who ? at.get(o.who) : undefined; if (x !== undefined && sc.cast.find((p) => p.who === o.who)!.y < 2) low.add(x); }
    this.seats = [...low].sort((a, b) => a - b);
    // The widest place where nobody will ever stand, or else just past the last of them.
    const all = sc.cast.filter((p) => !p.wraith && p.y < 5).map((p) => p.x); for (const o of sc.orders) if (o.kind === '@' && o.who && !sc.cast.find((p) => p.who === o.who)!.wraith) all.push(Number(o.what));
    all.sort((a, b) => a - b); let best = 17, free = (all[all.length - 1] ?? -14) + 13;
    all.forEach((x, i) => { const w = x - (all[i - 1] ?? x); if (w > best && x > -14) { best = w; free = x - w / 2; } }); this.free = free;
  }
  /** How close the camera can be with everybody in the picture, wherever they will walk. */
  size(s: Stage): void {
    const { sc } = this; let lo = Infinity, hi = -Infinity;
    const take = (who: string, x: number, z: number): void => { const p = sc.cast.find((y) => y.who === who)!, m = p.wraith ? 14 * z : who === 'pet' ? this.pet() : 8 * z; lo = Math.min(lo, x - m); hi = Math.max(hi, x + m); };
    for (const p of sc.cast) take(p.who, p.x, p.z);
    for (const o of sc.orders) if (o.kind === '@' && o.who) take(o.who, Number(o.what), 1);
    for (const x of [sc.place, ...sc.has]) { const a = x === 'hop' && !s.tall ? [0, 63] : ALSO[x]; if (a) { lo = Math.min(lo, a[0]); hi = Math.max(hi, a[1]); } }
    let near = (s.tall ? 2.25 : s.flat ? 1.25 : 1.8) * ((NEAR[sc.place] ?? 2.25) / 2.25); this.lo = lo; this.hi = hi;
    // Somebody who sits up high still keeps their head.
    for (const p of sc.cast) if (p.y > 20) near = Math.min(near, (Show.row(s) - 7) / (p.y + 27));
    this.k = Math.max(0.75, Math.floor(Math.min(near, this.wide(s) / (hi - lo)) * 8) / 8);
    this.right = (lo + hi) / 2 + (s.tall ? s.w / 2 : s.w - this.middle(s)) / this.k - 7;
  }
  private pet(): number { const id = this.save.team.find((x) => this.save.owned[x]), o = id ? this.save.owned[id] : null; return id && o ? Math.min(16, bodyOf(id, formOf(o.lv), 'own')[0] * 0.32 + 1) : 8; }
  /** Where the portrait stands there is less to see: only on a tall screen is the whole width for the people. */
  private left(s: Stage): number { return s.tall ? 0 : s.w * (s.flat ? 0.27 : 0.345); }
  private wide(s: Stage): number { return s.w - this.left(s) - 4; }
  private middle(s: Stage): number { return Math.round((this.left(s) + s.w) / 2); }

  /** Everything there is to know about this line. */
  moment(ids: readonly string[], list: readonly Line[], i: number): Now {
    const at = (x: string): boolean => this.sc.cast.some((p) => p.who === x), who = list.slice(0, i + 1).map(nameOf).map((x) => (x === 'you' && !at(x) && at('four') ? 'four' : x)), { stands, fx } = by(this.sc, ids.slice(0, i + 1), who); let before = ''; for (let j = i - 1; j >= 0 && !before; j--) if (who[j] !== who[i] && stands.has(who[j])) before = who[j];
    return { index: i, speaker: who[i], before, text: list[i].text, says: sentences(this.key, who[i], list[i].text), stands, fx, q: list.length > 1 ? i / (list.length - 1) : 0, mute: false, over: -1 };
  }
  say(n: Now, a: Foley | null): void {
    const first = !this.now; this.now = n; this.t = 0;
    for (const x of [...this.began.keys()]) if (!n.fx.has(x)) this.began.delete(x);
    for (const [x, at] of n.fx) if (!this.began.has(x)) { const here = at === n.index; this.began.set(x, here ? this.total : -999); if (here && a) HEAR[x]?.(a); }
    if (first || [...n.fx].some(([x, at]) => at === n.index && CUT.has(x))) { this.q = n.q; this.bodies.clear(); for (const [who, st] of n.stands) if (st.on && !st.leaving) this.bodies.set(who, { x: st.x, here: true, flip: false, moves: false, pace: 25 }); }
    else if (a && [...n.stands].some(([who, st]) => st.on && who !== 'pet' && Math.abs((this.bodies.get(who)?.here ? this.bodies.get(who)!.x : 99) - st.x) > 8)) a.steps(5, 0.2, 0.5);
  }
  quiet(spoken: boolean): void { const n = this.now; if (!n) return; if (spoken) n.over = this.t; else n.mute = true; }
  private talks(n: Now, t: number): boolean { return n.over >= 0 ? t < n.over : n.mute ? t < (n.says[n.says.length - 1]?.till ?? 1) : true; }

  /** Everybody goes where they should be. Somebody who no longer has to be there walks on until nobody sees them any more. */
  tick(s: Stage, dt: number): void {
    this.total += dt; this.t += dt;
    const n = this.now; if (!n) return;
    const calm = s.calm, edge = (right: boolean): number => (right ? (s.w - this.cx) / this.k : -this.cx / this.k) + (this.camx ?? 0) + (right ? 11 : -11);
    // On a wide screen nobody comes all the way from the side of it: they step out from behind whoever is speaking.
    const from = (right: boolean): number => (right || s.tall || !this.room || FACELESS.has(n.speaker) ? edge(right) : (this.room.right - this.cx) / this.k + (this.camx ?? 0) - 9);
    this.q += (n.q - this.q) * (calm ? 1 : 1 - Math.exp(-dt * 1.1));
    for (const [who, st] of n.stands) {
      let b = this.bodies.get(who); const right = st.x >= (this.camx ?? 0), off = !st.on || (st.leaving && (who === n.speaker ? !this.talks(n, this.t) : this.t > 0.3));
      if (!b) { if (off) continue; this.bodies.set(who, (b = { x: 0, here: false, flip: false, moves: false, pace: 25 })); }
      if (!b.here) { if (off) continue; b.here = true; b.x = calm ? st.x : from(right); }
      const to = off ? edge(b.x >= (this.camx ?? 0)) : st.x, way = to - b.x; if (!b.moves) b.pace = clamp(Math.abs(way) / 1.8, 25, 46); const far = b.pace * dt;
      if (calm) { b.x = to; b.moves = false; if (off) b.here = false; continue; }
      b.moves = Math.abs(way) > 0.6; if (b.moves) { b.flip = way < 0; b.x += Math.abs(way) <= far ? way : Math.sign(way) * far; } else { b.x = to; if (off) b.here = false; }
    }
    if (this.sc.has.has('walk') && !calm) this.slide += dt * 15;
    this.camera(s, n, calm ? 1 : 1 - Math.exp(-dt * 3));
  }
  /** The camera leans towards whoever speaks, and keeps everybody in the picture and out from under the words. */
  private camera(s: Stage, n: Now, q: number): void {
    const { k, lo, hi, room } = this, ask = room?.ask, m = this.middle(s), beside = s.flat && ask && ask[0] - room.right > 46, cx = beside ? (room.right + ask[0]) / 2 : m;
    if (this.camx === null) { q = 1; this.cx = cx; }
    const half = (s.tall ? s.w / 2 : s.w - m) / k, mid = (lo + hi) / 2, at = this.sc.cast.find((p) => p.who === n.speaker), sx = at && n.stands.get(n.speaker)?.on ? n.stands.get(n.speaker)!.x : mid, a = hi - half, b = lo + half, to = a > b ? mid : clamp(mid + (sx - mid) * 0.34, a, b);
    this.camx = (this.camx ?? to) + (to - (this.camx ?? to)) * q; this.cx += (cx - this.cx) * Math.min(1, q * 1.6);
    const row = Show.row(s), feet = Math.min(row, room?.feet ?? row, ask && !beside ? ask[1] : row);
    // When it is that tight, legs may go behind the answers, but nobody loses their head: also not somebody at the back.
    let high = 27; for (const x of n.stands.values()) if (x.on && !x.part.wraith && x.part.y < 14) high = Math.max(high, x.part.y + 22);
    const up = row - Math.max(feet, Math.round(s.top * 0.4 + high * k)); this.lift += (up - this.lift) * Math.min(1, q * 1.8);
    if (Math.abs(up - this.lift) < 0.6) this.lift = up;
  }
  /** The row people stand on is the same in every conversation, so that a country has to grow only once. */
  private static row(s: Stage): number { return Math.round(s.h * (s.tall ? 0.57 : s.flat ? 0.555 : 0.667)); }

  /** What somebody does at this moment. */
  private act(who: string, st: Stand, n: Now, t: number, moves: boolean, calm: boolean): Do & { n?: number } {
    const base = st.act, own = st.now, speaks = who === n.speaker, talks = speaks && this.talks(n, t), first = n.says[0], once = own && ONCE.has(own.act) && !own.item, till = clamp((first?.till ?? 2) + 0.4, 2, 3.4), walk = this.sc.has.has('walk') && !calm;
    let d: Do = base, hand = false;
    if (own && (!once || t < till)) d = own;
    else if (talks && !STAYS.has(base.act)) {
      const g = n.says.find((x) => x.act && t >= x.from - 0.1 && t < Math.min(x.from + 1.8, x.till + 0.3)), item = own?.item ?? base.item;
      if (g) { hand = true; d = item ? { act: 'hold', item, mood: base.mood } : { act: g.act!, item, mood: base.mood }; } else if (own?.item !== undefined) d = { ...base, item: own.item };
    }
    if (walk && (d.act === 'stand' || hand)) { const lit = who === 'you' && (this.sc.land.endsWith('2') || this.sc.land === 'below'); d = lit ? { act: 'light', item: 'lantern', mood: d.mood } : { act: hand ? 'light' : 'walk', item: d.item, mood: d.mood }; }
    if (moves) return { act: 'walk', item: d.item, mood: d.mood, n: Math.floor(this.total * 9) };
    const late = n.says[n.says.length - 1]?.till ?? 0, lips = talks && (t > late || n.says.some((x) => t >= x.from && t < x.till)) && Math.floor(t * 6.6 + who.length) % 2 === 0, blink = (this.total * 0.93 + (hash(who) % 41) * 0.11) % 4.1 < 0.12;
    return { act: d.act, item: d.item, mood: { eyes: d.mood?.eyes ?? (speaks && t < 1.3 && n.text.startsWith('…') ? 'down' : blink ? 'shut' : undefined), mouth: lips ? 'open' : d.mood?.mouth } };
  }
  private fx = (name: string, n: Now, t: number, live: boolean): number => { const at = n.fx.get(name); if (at === undefined) return -1; if (live) return this.total - (this.began.get(name) ?? this.total); return at === n.index ? t : 999; };
  private figs(s: Stage, n: Now, t: number, live: boolean): Fig[] {
    const out: Fig[] = [], x = new Map<string, number>(), walk = this.sc.has.has('walk') && !s.calm;
    for (const [who, st] of n.stands) { const b = this.bodies.get(who); if (live ? b?.here : st.on) x.set(who, live ? b!.x : st.x); }
    const near = (who: string): number | undefined => { let best: number | undefined; const me = x.get(who)!; for (const [o, a] of x) if (o !== who && o !== 'pet' && (best === undefined || Math.abs(a - me) < Math.abs(best - me))) best = a; return best; };
    for (const [who, st] of n.stands) {
      const at = x.get(who), b = this.bodies.get(who); if (at === undefined) continue;
      const moves = live && !!b?.moves, d = this.act(who, st, n, t, moves, s.calm), to = who === n.speaker ? (n.before && x.has(n.before) ? x.get(n.before) : near(who)) : x.get(n.speaker) ?? near(who), { part: p } = st;
      let flip = moves ? b!.flip : p.face ? p.face < 0 : to === undefined ? at > 0 : Math.abs(to - at) < 2 ? !!b?.flip : to < at; if (d.act === 'climb' || d.act === 'catch') flip = false; if (live && b && !moves) b.flip = flip;
      const rest = p.wraith ? this.fx('rest', n, t, live) : -1, gone = p.wraith ? this.fx('gone', n, t, live) : -1, hop = who !== 'pet' || s.calm ? 0 : moves || walk ? Math.abs(Math.sin(this.total * 8.4)) * 1.8 : t < 0.9 && /!/.test(n.text.slice(0, 40)) ? Math.abs(Math.sin(t * 7)) * 3 : 0;
      out.push({ who, as: p.as ?? (who as Actor), x: at, y: p.y + hop, z: p.z, act: d.act, n: d.n, item: d.item, mood: d.mood, flip, wraith: p.wraith, rest: rest < 0 ? 0 : ease(rest, 0.1, 2.8), gone: gone < 0 ? 0 : ease(gone, 0.5, 3.4) });
    }
    return out.sort((a, b) => Math.round(b.y - a.y) || rank(a) - rank(b));
  }
  /** The picture at this moment, or, when it is only a rehearsal, the way it will be at that one. */
  draw(s: Stage, n: Now | null = this.now, t = this.t, live = true): void {
    if (!n) return;
    const { sc } = this; if (this.camx === null) this.camera(s, n, 1);
    s.base = Show.row(s); s.low = s.tall ? Math.round(s.h * 0.75) : s.h; s.k = this.k; s.cx = Math.round(this.cx); s.camx = Math.round(this.camx! * s.k) / s.k; s.camy = -Math.round(this.lift) / s.k;
    const figs = this.figs(s, n, t, live), night = sc.land.endsWith('2') || sc.land === 'below', land = sc.land.replace('2', ''), g = s.g;
    const v: View = { save: this.save, land: sc.land, night, figs, seed: this.seed, slide: this.slide, q: live ? this.q : n.q, seats: this.seats, room: s.room - Math.round(this.lift) / s.k, free: Math.min(this.free, this.right), has: (x) => sc.has.has(x), fx: (x) => this.fx(x, n, t, live), folk: (only) => { for (const f of figs) if (!only || only(f)) figure(s, v, f); } };
    g.fillStyle = '#120818'; g.fillRect(0, 0, s.w, s.h);
    const look = SETS[sc.place](s, v), l: Pt3[] = [...(look.lights ?? [])], held: Pt3[] = [];
    for (const f of figs) if (!f.wraith && (f.item === 'lantern' || (f.who === 'averil' && f.item === undefined))) { const [x, y] = s.hand(f.as, f.x, f.act, { n: f.n ?? 0, y: f.y, z: f.z, flip: f.flip }); held.push([x, y - 3, 9 + s.flicker()]); l.push([x, y - 2, 46 + s.flicker() * 2]); }
    if (look.dark) s.dark(look.dark, l, look.col);
    const warm = look.warm ?? (look.dark ? 0.34 : 0); if (warm && l.length) s.glow(l, warm);
    if (!look.inside) AIR[land]?.(s);
    look.after?.(); if (look.dark) for (const [x, y, r] of held) s.shine(x, y, r, 0.8);
    this.mark(s, figs.find((f) => f.who === n.speaker), n, t);
    if (live) this.air = look.air ?? null;
  }
  /** The weather here, for whoever has ears. */
  air: Parameters<Foley['air']>[0] = null;
  private mark(s: Stage, f: Fig | undefined, n: Now, t: number): void {
    if (!f || f.wraith) return;
    const first = n.says[0], text = n.text, y = f.y + (f.act === 'down' ? 21 : f.act === 'sit' || f.act === 'kneel' || f.act === 'write' ? 25 : 31) * f.z;
    if (text.startsWith('…') && t < 1.25) s.mark('...', f.x, y + 1);
    else if (first && /^[^.?…]{1,34}!/.test(text) && t > 0.05 && t < 0.95) s.mark('!', f.x, y, '#ffe99c');
    else if (text.length <= 24 && text.endsWith('?') && t > 0.1 && t < 1.3) s.mark('?', f.x, y, '#8fdcff');
  }
}

// ---------------------------------------------------------------- the one stage there is
let own: Stage | null = null, turn = 0, current: (() => void) | null = null;
const stage = (): Stage => { if (!own) { own = new Stage(); own.most = 4; } return own; };
/** What will be told next. It is built up while something else is still on the screen, a few thousandths of a second at a time. */
const coming: { key: string; show: Show; first: Now }[] = [];
let building = false;
export function prepare(app: App, key: string): void {
  const sc = sceneOf(key); if (!sc || coming.some((x) => x.key === key)) return;
  const said = tellable(app.s, script(key)); if (!said.length) return;
  const show = new Show(app.s, key, sc); coming.push({ key, show, first: show.moment(numbered(script(key), said), said, 0) });
  if (building) return;
  building = true; let odd = false;
  const step = (): void => { if (!coming.length) { building = false; return; } requestAnimationFrame(step); if (!current && (odd = !odd)) build(4); };
  requestAnimationFrame(step);
}
/** A little more of what comes next. True when there is nothing left to do. */
function build(ms: number): boolean {
  const x = coming[0], s = stage(); if (!x) return true;
  if (!s.w) s.fit(); x.show.size(s);
  if (!s.rehearse((q) => x.show.draw(q, x.first, 0.05, false), 0.05, 0, ms)) return false;
  coming.shift(); return true;
}

/** The people behind the words, for as long as the conversation lasts. */
export interface Theatre {
  cv: HTMLCanvasElement;
  /** Something else of the story was on the screen just now: then this is a cut, and nothing in between. */
  follows: boolean;
  /** The next line, out of everything that has been said and is still going to be. */
  say(ids: readonly string[], list: readonly Line[], i: number): void;
  /** The voice has finished, or there is none. */
  quiet(spoken: boolean): void;
  end(): void;
}
/** Moments of a line that are drawn beforehand, so that whoever opens their mouth does not have to be painted first. */
const TRIES = [0.05, 0.3, 0.45, 1, 1.9, 2.9];
export function theatre(app: App, key: string | undefined, measure: () => Room): Theatre | null {
  const sc = key ? sceneOf(key) : null; if (!key || !sc) return null;
  current?.();
  const at = coming.findIndex((x) => x.key === key); if (at >= 0) coming.splice(at, 1);
  const s = stage(), mine = ++turn, a = new Foley(app.snd), show = new Show(app.s, key, sc), follows = performance.now() - Stage.last < 420;
  let now: Now | null = null, next: Now | null = null, tried = 0, last = 0, ready = false, seen = false, stale = false, letters = app.s.set.text, asks = false;
  const turned = (): void => { stale = true; }, look = (): void => { show.room = measure(); };
  const end = (): void => { if (current !== end) return; current = null; a.still(); window.removeEventListener('resize', turned); };
  // For whoever wants it calm the world stands still, and only the people in it do something.
  const paint = (): void => { s.calm = !app.shakeOn; s.t = s.calm ? 2.2 : show.total; s.bt = s.t / BEAT; s.reset(); show.draw(s); };
  const open = (ms: number): boolean => { const n = now; return !!n && s.rehearse((q) => show.draw(q, n, 0.05, false), 0.05, 0, ms); };
  const reveal = (soft: boolean): void => { ready = true; paint(); s.cv.style.visibility = ''; if (soft) s.cv.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); };
  const step = (ms: number): void => {
    if (mine !== turn) return;
    if (!s.cv.isConnected) { if (seen) return end(); requestAnimationFrame(step); return; }
    seen = true; requestAnimationFrame(step);
    if (ms - last < 30) return;
    const dt = clamp((ms - last) / 1000, 0, 0.12); last = ms;
    if (stale) { stale = false; if (s.fit()) { show.size(s); ready = false; } look(); }
    if (letters !== app.s.set.text) { letters = app.s.set.text; look(); }
    if (!ready) { if (open(9)) reveal(!follows); return; }
    show.tick(s, dt); paint(); Stage.last = performance.now(); a.air(show.air, 0.55); a.alive(show.total);
    if (show.t < 0.12) return;
    // What comes next is painted now, one moment at a time: first the next line, and then whatever is told after this.
    if (next && tried < TRIES.length + (next.fx.size ? 2 : 0)) { const n = next, t = TRIES[tried] ?? 1.4 + (tried - TRIES.length) * 2; if (s.rehearse((q) => show.draw(q, n, t, false), show.total + t, 0, 4)) tried++; } else if (coming.length) build(4);
  };
  s.cv.className = 'reel whole'; s.cv.setAttribute('aria-hidden', 'true'); s.cv.style.visibility = 'hidden';
  s.known = app.s.seen.includes(KNOWN); s.calm = !app.shakeOn; s.fit(); show.size(s); window.addEventListener('resize', turned); current = end;
  return {
    cv: s.cv, follows,
    say(ids, list, i) {
      const n = show.moment(ids, list, i), ask = !!list[i].ask; now = n; show.say(n, a); next = list[i + 1] && !ask ? show.moment(ids, list, i + 1) : null; tried = 0;
      if (!seen || ask || asks) look(); asks = ask;
      if (!seen) { if (open(14)) reveal(!follows); requestAnimationFrame(step); }
    },
    quiet: (spoken) => show.quiet(spoken),
    end,
  };
}
