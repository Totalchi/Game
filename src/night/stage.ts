import { SP, WARDS, type Ward } from '../core/data';
import type { Grade } from '../core/fight';
import { fmt } from '../core/num';
import type { Skin } from '../ui/creatures';
import { EL_COLOR } from '../ui/theme';
import { GROW, type Note, type Run, type Unit } from './core';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The sky from dusk over midnight to the first light: top, middle, horizon. */
export const SKY: readonly (readonly [number, string, string, string])[] = [[0, '#2b1a4d', '#8a3a5e', '#f0905a'], [0.22, '#150f38', '#3a2461', '#8d4a78'], [0.5, '#060717', '#12143c', '#2b2f6e'], [0.82, '#0b0d2c', '#272a63', '#6d5a98'], [1, '#2a3f7d', '#8a78b5', '#ffb98a'], [1.2, '#4f9bd6', '#a7d6ee', '#ffe9b5']];

export interface Seat { u: Unit; x: number; y: number; pop: number; kick: number; shown: number; rest: number; lv: number }
export interface Flyer { sp: string; form: number; skin: Skin; x0: number; y0: number; x1: number; y1: number; t: number; len: number; u: Unit | null; n: number; el: string }
export interface Orb { x0: number; y0: number; x1: number; y1: number; t: number; len: number; color: string; dmg: number; big: boolean; bend: number }
export interface Text { x: number; y: number; t: number; life: number; text: string; color: string; size: number }
export interface Ring { x: number; y: number; r: number; t: number; color: string; big: boolean }
export interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; color: string; s: number }
export interface Runner { sp: string; x: number; y: number; vx: number; vy: number; t: number; size: number; skin: Skin }
/** `hold` waits at the ward until somebody touches it, `held` is being held down right now. */
export interface Live extends Note { hold?: boolean; held?: boolean }
const GOLD = new WeakMap<HTMLCanvasElement, HTMLCanvasElement[]>();
/** The same creature in its own colours with a golden edge, and with a crown for the last step. */
export function gilded(im: HTMLCanvasElement, lv: number): HTMLCanvasElement {
  const crown = lv >= GROW.length ? 1 : 0, had = GOLD.get(im) ?? [];
  if (had[crown]) return had[crown];
  const w = im.width, h = im.height, rim = document.createElement('canvas'), out = document.createElement('canvas');
  rim.width = out.width = w; rim.height = out.height = h;
  const a = rim.getContext('2d')!, b = out.getContext('2d')!;
  a.drawImage(im, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = '#ffcf4a'; a.fillRect(0, 0, w, h);
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.drawImage(rim, x, y);
  b.drawImage(im, 0, 0);
  if (crown) {
    // The crown sits on the highest part of whoever wears it.
    const d = im.getContext('2d')!.getImageData(0, 0, w, h).data;
    let top = 0, x0 = w, x1 = 0;
    for (let y = 0; y < h && x1 < x0; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { top = y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const x = Math.max(0, Math.min(w - 9, Math.round((x0 + x1) / 2) - 4)), y = Math.max(0, top - 5);
    b.fillStyle = '#7a3f06'; b.fillRect(x - 1, y, 11, 7); b.fillStyle = '#ffd23f'; b.fillRect(x, y + 3, 9, 3); for (const k of [0, 4, 8]) b.fillRect(x + k, y + 1, 1, 2); b.fillRect(x + 2, y + 2, 1, 1); b.fillRect(x + 6, y + 2, 1, 1); b.fillStyle = '#ff5f7a'; b.fillRect(x + 4, y + 4, 1, 1);
  }
  had[crown] = out; GOLD.set(im, had);
  return out;
}

/** Keeps track of the night: who comes down the four paths, who already stands on your side, and everything that flies between them. How it looks is in ui/kit/gate.ts. */
export abstract class Stage {
  protected g: CanvasRenderingContext2D;
  protected back = document.createElement('canvas');
  protected w = 1; protected h = 1; protected dpr = 1;
  /** Screen pixels per drawn pixel. */
  protected z = 1;
  protected t = 0;
  protected seats: Seat[] = [];
  protected flyers: Flyer[] = []; protected orbs: Orb[] = []; protected texts: Text[] = []; protected rings: Ring[] = []; protected bits: Bit[] = []; protected runners: Runner[] = [];
  protected press = [0, 0, 0, 0];
  protected shake = 0; protected hurtT = 0; protected white = 0; protected bossHit = 0; protected bossIn = 0; protected bossGone = 1; protected glow = 1;
  protected sum = { n: 0, t: 9, big: false };
  protected sky = -1; protected place = '';
  shakeOn = true;
  /** How far everything jumps when you are hit. */
  protected abstract readonly jolt: number;
  /** Behind the title nothing is written, or it would run through the words. */
  mute = false;
  /** What stands left and right of the paths behind the title of a phone on its side: how far it comes in from the edge, for dots this large. */
  beside = (_px: number): [number, number] => [0, 0];
  /** It is over: no paths, no wards, no numbers, only the place and who is left. */
  peace = false;
  /** Drawn pixels per screen pixel, at most. A slow phone gets fewer. */
  sharp = 3;
  keys = false;
  /** What somebody on your side looks like. */
  skin: (u: Unit) => Skin = () => 'own';
  /** Milliseconds per beat, and whether rings close on the wards tonight. */
  ms = 500; bare = false;
  topY = 170; wardY = 500; R = 34; col = 74; cx = 0;
  /** Room that the bars at the top and bottom take, and what the phone itself keeps at its edges: above, right, below, left. */
  roof = 90; floor = 76; hem: readonly number[] = [0, 0, 0, 0];
  boss: { sp: string; name: string; big: boolean } | null = null;

  constructor(protected cv: HTMLCanvasElement) { this.g = cv.getContext('2d', { alpha: false })!; }

  abstract resize(): void;
  /** Where a path is, from 0 at the far end to 1 at the ward. */
  abstract at(lane: number, p: number): [number, number];
  /** The nearest path. */
  abstract laneOf(x: number): number;
  protected abstract seatAt(i: number): [number, number];

  reset(r: Run): void {
    this.flyers = []; this.orbs = []; this.texts = []; this.rings = []; this.bits = []; this.runners = [];
    this.seats = []; this.sum = { n: 0, t: 9, big: false }; this.hurtT = this.white = this.shake = 0;
    this.sync(r, true);
  }
  /** Everybody on your side gets a place, and keeps it for as long as they stay. */
  sync(r: Run, now = false): void {
    for (let i = 0; i < this.seats.length; i++) if (!r.team.includes(this.seats[i].u)) {
      const s = this.seats[i], next = r.team.find((u) => !this.seats.some((x) => x.u === u));
      this.runners.push({ sp: s.u.sp, x: s.x, y: s.y, vx: s.x < this.cx ? -120 : 120, vy: 10, t: 0, size: 0.8, skin: 'own' });
      if (next) this.seats[i] = { u: next, x: s.x, y: s.y, pop: 0, kick: 0, shown: now ? next.n : 0, rest: 0, lv: next.lv };
      else this.seats.splice(i--, 1);
    }
    for (const u of r.team) if (!this.seats.some((s) => s.u === u)) { const [x, y] = this.seatAt(this.seats.length); this.seats.push({ u, x, y, pop: 0, kick: 0, shown: now ? u.n : 0, rest: 0, lv: u.lv }); }
    this.seats.forEach((s, i) => { [s.x, s.y] = this.seatAt(i); });
  }
  leader(b: Stage['boss']): void { this.boss = b; this.bossIn = 0; this.bossGone = b ? 0 : 1; }
  /** Draw the creatures of a wave beforehand, so that nothing has to be painted while it matters. */
  abstract warm(ids: string[]): void;

  // ------------------------------------------------------------ what happens
  tap(lane: number): void { this.press[lane] = 1; }
  graded(n: Note, g: Grade, text: string, p: number): void {
    const lane = WARDS.indexOf(n.el), [x] = this.at(lane, 1), y = this.wardY;
    this.say(x, y - this.R - 10, text, g === 'perfect' ? '#fff07a' : g === 'good' ? '#fff' : '#ff9d9d', g === 'perfect' ? 23 : 17, 0.7);
    if (n.kind === 'twice' && g !== 'miss') { this.rings.push({ x, y, r: this.R, t: 0, color: '#fff', big: false }); this.burst(x, y, EL_COLOR[n.el], 5, 150); }
    else if (g === 'perfect') {
      this.rings.push({ x, y, r: this.R, t: 0, color: '#fff07a', big: true }, { x, y, r: this.R * 0.7, t: 0, color: EL_COLOR[n.el], big: false });
      this.burst(x, y, EL_COLOR[n.el], 12, 190);
    } else if (g === 'good') { this.rings.push({ x, y, r: this.R, t: 0, color: '#ffffff', big: false }); this.runners.push({ sp: n.sp, x, y: this.at(lane, p)[1], vx: (lane - 1.5) * 60, vy: -260, t: 0, size: 1, skin: 'wild' }); }
    else this.runners.push({ sp: n.sp, x, y: this.at(lane, p)[1], vx: 0, vy: 330, t: 0, size: 1, skin: 'wild' });
  }
  /** A guest walks through the gate, or turns round because you pushed it away. */
  guest(n: Note, ok: boolean): void {
    const lane = WARDS.indexOf(n.el), [x] = this.at(lane, 1), y = this.wardY;
    this.runners.push({ sp: n.sp, x, y, vx: ok ? 0 : (lane - 1.5) * 90, vy: ok ? 150 : -300, t: 0, size: 1, skin: 'own' });
    this.say(x, y - this.R - 10, ok ? 'Welcome' : 'That was a guest', ok ? '#ffd9a0' : '#ff9d9d', 17, ok ? 0.7 : 1.1);
    if (ok) this.burst(x, y, '#ffcf70', 8, 120);
  }
  mend(n: number): void { this.say(this.cx - 50 * this.z, Math.max(this.roof + 26, this.topY - 20 * this.z), `+${fmt(n)}`, '#9bf0a0', 16, 0.7); }
  /** Somebody jumps over to your side. */
  join(u: Unit, n: number, from: Note | null): void {
    const s = this.seats.find((q) => q.u === u);
    if (!s) return;
    const [x0, y0] = from ? [this.at(WARDS.indexOf(from.el), 1)[0], this.wardY] : [this.cx, this.topY];
    this.flyers.push({ sp: u.sp, form: 0, skin: 'own', x0, y0, x1: s.x, y1: s.y, t: 0, len: 0.42, u, n, el: SP[u.sp].el });
  }
  shot(u: Unit, dmg: number, big: boolean): void {
    const s = this.seats.find((q) => q.u === u);
    if (!s) return;
    s.kick = 1;
    if (this.orbs.length < 60) this.orbs.push({ x0: s.x, y0: s.y - 24 * this.z, x1: this.cx + (Math.random() - 0.5) * 30 * this.z, y1: this.topY - 26 * this.z, t: 0, len: 0.24 + Math.random() * 0.07, color: EL_COLOR[SP[u.sp].el], dmg, big, bend: (s.x < this.cx ? -1 : 1) * (30 + Math.random() * 50) });
    else this.count(dmg, big);
  }
  /** The Watchtower stands behind you: its bolt comes over the wall. */
  tower(dmg: number): void { this.orbs.push({ x0: this.cx - this.col * 2.1, y0: this.wardY + this.R + 6, x1: this.cx, y1: this.topY - 26 * this.z, t: 0, len: 0.34, color: '#ffd76a', dmg, big: true, bend: -70 }); }
  protected count(dmg: number, big: boolean): void {
    if (this.sum.t > 0.3) this.sum = { n: 0, t: 0, big: false };
    this.sum.n += dmg; this.sum.t = Math.min(this.sum.t, 0.06); this.sum.big ||= big;
    this.bossHit = 1;
  }
  grow(u: Unit): void {
    const s = this.seats.find((q) => q.u === u);
    if (!s) return;
    this.rings.push({ x: s.x, y: s.y - 20 * this.z, r: 20 * this.z, t: 0, color: '#ffd76a', big: true });
    this.burst(s.x, s.y - 20 * this.z, '#ffd76a', 20, 210);
    this.say(s.x, s.y - 62 * this.z, u.lv > 3 ? 'Crowned!' : u.lv > 2 ? 'Golden!' : 'Grown!', '#ffd76a', 19, 1.1);
    s.pop = 1.6;
  }
  block(u: Unit): void { const s = this.seats.find((q) => q.u === u); if (s) { s.pop = 1; this.rings.push({ x: s.x, y: s.y - 20 * this.z, r: 26 * this.z, t: 0, color: '#8fd0ff', big: false }); this.say(s.x, s.y - 58 * this.z, 'Blocked', '#a9dcff', 16, 0.8); } }
  heal(u: Unit | undefined, n: number): void { const s = this.seats.find((q) => q.u === u); if (s && n >= 1) this.say(s.x, s.y - 56 * this.z, `+${Math.round(n)}`, '#9bf0a0', 15, 0.7); }
  hurt(n: number): void { if (n > 0) { this.hurtT = 1; if (this.shakeOn) this.shake = Math.min(1, 0.4 + n / 30); } }
  down(): void {
    this.bossGone = 0.001; this.white = 0.5; if (this.shakeOn) this.shake = 0.8;
    const y = this.topY - 24 * this.z;
    for (const c of ['#fff', '#ffd76a', '#ff8fb4']) this.burst(this.cx, y, c, 16, 300);
    this.rings.push({ x: this.cx, y, r: 30 * this.z, t: 0, color: '#fff', big: true });
  }
  volley(why: string): void { this.say(this.cx, lerp(this.topY, this.wardY, 0.36), `${why}!`, '#ffe27a', 27, 0.9); this.white = Math.max(this.white, 0.22); }
  leave(sp: string): void { this.runners.push({ sp, x: this.cx, y: this.wardY, vx: Math.random() < 0.5 ? -240 : 240, vy: -160, t: 0, size: 0.8, skin: 'own' }); }
  say(x: number, y: number, text: string, color: string, size: number, life: number): void {
    if (this.mute || !text) return;
    // The newest word in a place pushes the old one away, or nobody can read either.
    for (const q of this.texts) if (Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 26 && q.t < q.life * 0.6) q.t = q.life * 0.75;
    this.texts.push({ x, y, t: 0, life, text, color, size });
  }
  protected burst(x: number, y: number, color: string, n: number, v: number): void {
    if (this.bits.length > 160) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.3 + Math.random() * 0.7); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 60, t: 0, life: 0.35 + Math.random() * 0.35, color, s: (1 + Math.floor(Math.random() * 3)) * this.z }); }
  }

  // ------------------------------------------------------------ the picture
  /** The sky, the hills and the path, painted once per wave. `k` runs from 0 at dusk to 1 at dawn. */
  abstract scenery(k: number, place: string): void;

  /**
   * One picture. `now` and the landings are in milliseconds; `travel` is how long somebody is on the way.
   * `fog` hides the far end, `beat` is where we are in the music.
   */
  frame(dt: number, r: Run | null, notes: readonly Live[], land_: (n: Note) => number, now: number, travel: number, fog: boolean, beat: number): void {
    const g = this.g, z = this.z, d = this.dpr;
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 3.2); this.hurtT = Math.max(0, this.hurtT - dt * 2.4); this.white = Math.max(0, this.white - dt * 2.2); this.bossHit = Math.max(0, this.bossHit - dt * 7);
    this.bossIn = Math.min(1, this.bossIn + dt * 2.2); if (this.bossGone > 0 && this.bossGone < 1) this.bossGone = Math.min(1, this.bossGone + dt * 2.4);
    const light = r ? r.light / Math.max(1, r.max) : 1;
    this.glow += (light - this.glow) * Math.min(1, dt * 5);
    const sx = Math.round((Math.random() - 0.5) * this.shake * this.jolt), sy = Math.round((Math.random() - 0.5) * this.shake * this.jolt);
    g.setTransform(d, 0, 0, d, sx * d, sy * d);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.back, 0, 0, this.back.width * z, this.back.height * z);
    const pulse = 1 - (((beat % 1) + 1) % 1);
    this.drawLeader(g, r, pulse);
    this.lamp(g, pulse);
    if (!this.peace) this.wards(g, dt, notes, land_, now, pulse);
    // Whoever is furthest away is drawn first.
    for (let i = this.peace ? -1 : notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      if (n.done) continue;
      const p = 1 - (land_(n) - now) / travel;
      if ((p < 0 || p > 1.25) && !n.held) continue;
      this.drawNote(g, n, p, beat, land_, now, travel);
    }
    if (fog) this.drawFog(g);
    this.drawSide(g, dt, beat);
    this.drawRest(g, dt);
    if (this.hurtT > 0) { g.fillStyle = `rgba(255,60,70,${this.hurtT * 0.26})`; g.fillRect(-20, -20, this.w + 40, this.h + 40); }
    if (this.white > 0) { g.fillStyle = `rgba(255,248,225,${this.white})`; g.fillRect(-20, -20, this.w + 40, this.h + 40); }
  }
  protected abstract put(im: HTMLCanvasElement, x: number, y: number, k?: number, sy?: number): void;
  protected abstract shadow(x: number, y: number, r: number): void;
  protected abstract drawLeader(g: CanvasRenderingContext2D, r: Run | null, pulse: number): void;
  protected lampPic: HTMLCanvasElement | null = null;
  protected tint = '#ffb24a';
  /** The colour of your light. */
  set light(c: string) { if (c !== this.tint) { this.tint = c; this.lampPic = null; } }
  protected abstract lamp(g: CanvasRenderingContext2D, pulse: number): void;
  protected abstract wards(g: CanvasRenderingContext2D, dt: number, notes: readonly Live[], land_: (n: Note) => number, now: number, pulse: number): void;
  /** What a sleepwalker drags along: as long as this lies on the ward, you keep it down. */
  protected abstract trail(g: CanvasRenderingContext2D, lane: number, p0: number, p1: number, el: Ward, held: boolean): void;
  protected abstract drawNote(g: CanvasRenderingContext2D, n: Live, p: number, beat: number, land_: (n: Note) => number, now: number, travel: number): void;
  protected abstract drawFog(g: CanvasRenderingContext2D): void;
  protected abstract drawSide(g: CanvasRenderingContext2D, dt: number, beat: number): void;
  protected abstract drawRest(g: CanvasRenderingContext2D, dt: number): void;
  protected abstract write(text: string, x: number, y: number, size: number, color: string, alpha: number): void;
}
