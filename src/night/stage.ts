import { SP, WARDS, type Ward } from '../core/data';
import type { Grade } from '../core/fight';
import { fmt } from '../core/num';
import { FOOT, flash, frameAt, still, type Skin } from '../ui/creatures';
import { EL_COLOR, EL_DARK, glyphPath } from '../ui/theme';
import { hex, mix, type RGB } from '../ui/pixel';
import { land } from '../ui/world';
import { GROW, type Note, type Run, type Unit } from './core';

const FONT = '"Baloo 2", system-ui, sans-serif';
const css = (c: RGB): string => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')})`;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
/** The sky from dusk over midnight to the first light: top, middle, horizon. */
export const SKY: readonly (readonly [number, string, string, string])[] = [[0, '#2b1a4d', '#8a3a5e', '#f0905a'], [0.22, '#150f38', '#3a2461', '#8d4a78'], [0.5, '#060717', '#12143c', '#2b2f6e'], [0.82, '#0b0d2c', '#272a63', '#6d5a98'], [1, '#2a3f7d', '#8a78b5', '#ffb98a'], [1.2, '#4f9bd6', '#a7d6ee', '#ffe9b5']];
/** Sizes a creature is drawn in while it comes closer. The pixels stay the same size, the creature does not. */
export const NEAR = [0.7, 0.82, 0.94, 1.06, 1.18];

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


/** Draws the night: the path with its four wards, whoever comes down it, and whoever already stands on your side. */
export class Stage {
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
  protected was = -1; protected sky = -1; protected place = '';
  shakeOn = true;
  /** How far everything jumps when you are hit. */
  protected readonly jolt: number = 12;
  /** Behind the title nothing is written, or it would run through the words. */
  mute = false;
  /** It is over: no paths, no wards, no numbers, only the place and who is left. */
  peace = false;
  /** Drawn pixels per screen pixel, at most. A slow phone gets fewer. */
  sharp = 3;
  keys = false;
  /** What somebody on your side looks like. */
  skin: (u: Unit) => Skin = () => 'own';
  /** Milliseconds per beat, and whether rings close on the wards tonight. */
  ms = 500; bare = false;
  topY = 170; wardY = 500; R = 34; col = 74; cx = 0; wide = false;
  /** Room that the bars at the top and bottom take. */
  roof = 90; floor = 76;
  boss: { sp: string; name: string; big: boolean } | null = null;

  constructor(protected cv: HTMLCanvasElement) { this.g = cv.getContext('2d', { alpha: false })!; }

  resize(): void {
    const w = Math.max(1, this.cv.clientWidth), h = Math.max(1, this.cv.clientHeight), dpr = Math.min(this.sharp, window.devicePixelRatio || 1);
    const bars = this.roof * 1000 + this.floor;
    if (w === this.w && h === this.h && dpr === this.dpr && bars === this.was) return;
    this.was = bars;
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.wide = w > h * 1.05;
    const low = h < 480;
    this.z = Math.max(1 / dpr, Math.round((this.wide ? clamp(h / 480, 0.8, 2.2) : clamp(Math.min(w / 340, h / 580), 0.85, 2)) * dpr) / dpr);
    this.cx = w / 2;
    this.col = this.wide ? clamp(w * 0.085, 62, 132) : Math.min(w * 0.19, 116);
    this.R = Math.min(this.col * 0.43, low ? 27 : 52);
    this.topY = this.roof + (low ? 44 : 76) * this.z;
    this.wardY = h - this.floor - this.R - (low ? 4 : 12);
    this.sky = -1;
    for (const s of this.seats) [s.x, s.y] = this.seatAt(this.seats.indexOf(s));
  }
  /** Where a path is, from 0 at the far end to 1 at the ward. */
  at(lane: number, p: number): [number, number] {
    const near = this.col, far = this.col * (this.wide ? 0.42 : 0.46);
    return [this.cx + (lane - 1.5) * lerp(far, near, p), lerp(this.topY, this.wardY, p)];
  }
  /** The nearest path for a mouse, a quarter of the screen for a thumb. */
  laneOf(x: number, touch: boolean): number {
    return touch ? Math.max(0, Math.min(3, Math.floor((x / this.w) * 4))) : Math.max(0, Math.min(3, Math.round((x - this.cx) / this.col + 1.5)));
  }
  protected seatAt(i: number): [number, number] {
    const side = i % 2 ? 1 : -1, k = i >> 1;
    if (this.wide) {
      const edge = this.col * 2.3, room = this.cx - edge, [a, b] = ([[0.3, 0.96], [0.62, 0.7], [0.24, 0.46], [0.8, 0.98], [0.66, 0.28]] as const)[k % 5];
      return [this.cx + side * (edge + room * a), lerp(this.topY + 34 * this.z, this.wardY + 8, b)];
    }
    const y = this.wardY - this.R * 0.4 - k * Math.min(76 * this.z, (this.wardY - this.topY) / 4.4), p = clamp((y - this.topY) / (this.wardY - this.topY));
    const edge = this.at(3, p)[0] + this.col * lerp(0.24, 0.5, p) - this.cx, x = Math.min(this.cx - 21 * this.z, edge + 25 * this.z);
    return [this.cx + side * x, y];
  }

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
  warm(ids: string[]): void { for (const id of ids) for (const s of NEAR) still(id, 0, 'wild', s); }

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
  scenery(k: number, place: string): void {
    const at = place + (this.peace ? '.' : '');
    if (Math.abs(k - this.sky) < 0.004 && at === this.place) return;
    this.sky = k; this.place = at;
    const z = this.z, W = Math.ceil(this.w / z), H = Math.ceil(this.h / z), c = this.back, l = land(place), hor = Math.round(this.topY / z) - 6;
    c.width = W; c.height = H;
    const g = c.getContext('2d', { alpha: false })!;
    let i = 0;
    while (i < SKY.length - 2 && k > SKY[i + 1][0]) i++;
    const a = SKY[i], b = SKY[i + 1], q = clamp((k - a[0]) / (b[0] - a[0])), cols = [1, 2, 3].map((n) => mix(hex(a[n] as string), hex(b[n] as string), q)), steps = 16;
    for (let y = 0; y <= hor + 8; y++) { const v = Math.floor((y / (hor + 8)) * steps) / steps, m = v < 0.5 ? mix(cols[0], cols[1], v * 2) : mix(cols[1], cols[2], v * 2 - 1); g.fillStyle = css(m); g.fillRect(0, y, W, 1); }
    const dark = clamp(1 - Math.abs(k - 0.5) * 2.1);
    let s = 9;
    const r = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let n = 0; n < W / 4; n++) { const x = Math.floor(r() * W), y = Math.floor(r() * hor * 0.85), v = r(); if (v < 0.25 + dark * 0.75) { g.fillStyle = `rgba(255,250,230,${(0.25 + v * 0.6) * (0.25 + dark * 0.75)})`; g.fillRect(x, y, v > 0.93 ? 2 : 1, v > 0.93 ? 2 : 1); } }
    // The moon crosses the sky while the night passes.
    if (k < 1.05) {
      const mx = Math.round(W * (0.1 + 0.8 * k)), hi = this.roof / z + 14, my = Math.round(lerp(Math.max(hi, hor * 0.8), hi, Math.sin(k * 3.14))), mr = 9;
      for (let y = -mr * 2; y <= mr * 2; y++) for (let x = -mr * 2; x <= mr * 2; x++) { const d = Math.hypot(x, y); if (d <= mr) { g.fillStyle = Math.hypot(x + 4, y + 3) < 2.4 || Math.hypot(x - 3, y - 2) < 3 ? '#d9d2ea' : '#fbf6ea'; g.fillRect(mx + x, my + y, 1, 1); } else if (d < mr * 2 && (x + y * 3) % 5 === 0) { g.fillStyle = 'rgba(251,246,234,.22)'; g.fillRect(mx + x, my + y, 1, 1); } }
    } else { g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(W / 2, hor - 4, 22, 0, 6.3); g.fill(); }
    const night = mix(hex('#0a0820'), cols[2], 0.25);
    l.layers.forEach((im, n) => {
      const y = hor - 104 + n * 5;
      for (let x = -((n * 97) % im.width); x < W; x += im.width) g.drawImage(im, x, y);
    });
    // Everything far away takes the colour of the hour.
    g.globalAlpha = k > 1.05 ? 0.1 : 0.42 + dark * 0.3;
    g.fillStyle = css(night); g.fillRect(0, hor - 60, W, H);
    g.globalAlpha = 1;
    const ground = l.theme.ground.map(hex), tone = (m: RGB, v: number): RGB => mix(m, night, clamp(v));
    for (let y = hor; y < H; y++) { const v = (y - hor) / (H - hor); g.fillStyle = css(tone(mix(ground[1], ground[2], Math.floor(v * 9) / 9), (k > 1.05 ? 0.1 : 0.45) + dark * 0.18)); g.fillRect(0, y, W, 1); }
    for (let n = 0; n < (W * H) / 520; n++) { const y = hor + 4 + Math.floor(r() * (H - hor)), x = Math.floor(r() * W); g.fillStyle = css(tone(r() < 0.5 ? ground[0] : ground[2], 0.5 + dark * 0.2)); g.fillRect(x, y, 2 + Math.floor(r() * 4), 1); if (r() < 0.3) { g.fillRect(x, y - 3, 1, 3); g.fillRect(x + 2, y - 2, 1, 2); } }
    // Four paths, each in the colour of its ward.
    if (!this.peace) for (let y = Math.round(this.topY / z); y < H; y++) {
      const p = (y * z - this.topY) / (this.wardY - this.topY);
      for (let n = 0; n < 4; n++) {
        const [x] = this.at(n, p), half = (this.at(1, p)[0] - this.at(0, p)[0]) / 2, x0 = Math.round((x - half) / z), x1 = Math.round((x + half) / z);
        g.fillStyle = css(mix(mix(hex('#1a1030'), hex(EL_DARK[WARDS[n]]), 0.34 + clamp(p) * 0.26), night, 0.12 + (n % 2) * 0.06)); g.fillRect(x0, y, x1 - x0, 1);
        g.fillStyle = 'rgba(255,240,215,.16)'; g.fillRect(x0, y, 1, 1); if (n === 3) g.fillRect(x1, y, 1, 1);
      }
    }
    // The wall with the gate you stand on.
    const top = Math.round((this.wardY + this.R + 9) / z);
    g.fillStyle = '#140b22'; g.fillRect(0, top, W, H);
    g.fillStyle = '#2f2147'; g.fillRect(0, top, W, 2);
    for (let x = 0; x < W; x += 14) { g.fillStyle = '#2f2147'; g.fillRect(x, top - 4, 8, 5); g.fillStyle = '#463463'; g.fillRect(x, top - 4, 8, 1); }
    g.fillStyle = '#21163a'; for (let y = top + 6, n = 0; y < H; y += 7, n++) for (let x = (n % 2) * 9 - 9; x < W; x += 18) g.fillRect(x, y, 16, 5);
  }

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
  protected put(im: HTMLCanvasElement, x: number, y: number, k = 1, sy = 1): void {
    const z = this.z, d = this.dpr, w = im.width * z * k, h = im.height * z * k;
    this.g.drawImage(im, Math.round((x - w / 2) * d) / d, Math.round((y - (h - FOOT * z * k) * sy) * d) / d, w, h * sy);
  }
  protected shadow(x: number, y: number, r: number): void { const g = this.g; g.fillStyle = 'rgba(8,3,16,.42)'; g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, 6.3); g.fill(); }
  protected drawLeader(g: CanvasRenderingContext2D, r: Run | null, pulse: number): void {
    const b = this.boss;
    if (!b || this.bossGone >= 1) return;
    const z = this.z, form = b.big ? 2 : 1, size = b.big ? 1.45 : 1.15, y = this.topY - (1 - this.bossIn) ** 2 * 60 * z, im = frameAt(b.sp, form, 'wild', size, Math.floor(this.t * 5));
    if (this.bossGone > 0) { g.globalAlpha = 1 - this.bossGone; this.put(flash(im), this.cx, y - this.bossGone * 26 * z, 1 + this.bossGone * 0.4); g.globalAlpha = 1; return; }
    g.globalAlpha = this.bossIn;
    this.shadow(this.cx, y, 30 * z * size);
    const x = this.cx + (this.bossHit > 0.3 && this.shakeOn ? (Math.random() - 0.5) * 5 : 0);
    this.put(this.bossHit > 0.72 ? flash(im) : im, x, y, 1, 1 + pulse * 0.035);
    g.globalAlpha = 1;
    void r;
  }
  protected lampPic: HTMLCanvasElement | null = null;
  protected tint = '#ffb24a';
  /** The colour of your light. */
  set light(c: string) { if (c !== this.tint) { this.tint = c; this.lampPic = null; } }
  protected lamp(g: CanvasRenderingContext2D, pulse: number): void {
    if (!this.lampPic) {
      const c = (this.lampPic = document.createElement('canvas')); c.width = c.height = 128;
      const q = c.getContext('2d')!, k = q.createRadialGradient(64, 64, 4, 64, 64, 64);
      const t = hex(this.tint), at = (m: number, a: number): string => `rgba(${t.map((v) => Math.round(v + (255 - v) * m)).join(',')},${a})`;
      k.addColorStop(0, at(0.22, 0.62)); k.addColorStop(0.5, at(0, 0.22)); k.addColorStop(1, at(0, 0));
      q.fillStyle = k; q.fillRect(0, 0, 128, 128);
    }
    const s = Math.max(this.col * 7, 300) * (0.45 + this.glow * 0.7 + pulse * 0.03);
    g.imageSmoothingEnabled = true; g.globalAlpha = 0.3 + this.glow * 0.7;
    g.drawImage(this.lampPic, this.cx - s, this.wardY + this.R - s * 0.55, s * 2, s * 1.1);
    g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  }
  protected wards(g: CanvasRenderingContext2D, dt: number, notes: readonly Live[], land_: (n: Note) => number, now: number, pulse: number): void {
    const R = this.R;
    for (let i = 0; i < 4; i++) {
      const el = WARDS[i], p = (this.press[i] = Math.max(0, this.press[i] - dt * 7)), [x, y0] = this.at(i, 1), y = y0 + p * 3, q = R * (1 - p * 0.08 + pulse * 0.018);
      g.fillStyle = 'rgba(8,3,16,.5)'; this.disc(x, y0 + 5, R + 3);
      g.fillStyle = EL_DARK[el]; this.disc(x, y, q);
      g.fillStyle = EL_COLOR[el]; g.globalAlpha = 0.55 + p * 0.45; this.disc(x, y, q - 4); g.globalAlpha = 1;
      this.glyph(el, x, y, q * 1.05, 'rgba(255,255,255,.92)');
      if (this.keys) { g.font = `800 13px ${FONT}`; g.textAlign = 'center'; g.fillStyle = 'rgba(255,245,228,.85)'; g.fillText('DFJK'[i], x, y0 + R + 24); }
      // A ring closes on the ward, for the next one who arrives there.
      let next: Live | null = null;
      for (const n of notes) if (!n.done && !n.held && n.el === el && n.kind !== 'guest' && !(n.first && !n.first.done) && (!next || land_(n) < land_(next))) next = n;
      if (!next || (this.bare && !next.hold)) continue;
      const left = land_(next) - now;
      if (left > 620 || left < -180) continue;
      const near = Math.abs(left) < 62;
      g.globalAlpha = clamp((620 - left) / 260) * (left < 0 ? clamp(1 + left / 180) : 1);
      g.strokeStyle = near ? '#fff' : '#fff3d6'; g.lineWidth = near ? 6 : 3.5;
      this.circle(x, y0, R + Math.max(-3, (left / 620) * R * 1.5)); g.globalAlpha = 1;
      if (next.hold && left <= 1) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.globalAlpha = 0.55 + 0.45 * Math.sin(this.t * 9); this.circle(x, y0, R + 9); g.globalAlpha = 1; }
    }
  }
  /** What a sleepwalker drags along: as long as this lies on the ward, you keep it down. */
  protected trail(g: CanvasRenderingContext2D, lane: number, p0: number, p1: number, el: Ward, held: boolean): void {
    if (p1 <= p0) return;
    const w = (p: number): number => this.col * lerp(this.wide ? 0.42 : 0.46, 1, p) * 0.2, [xa, ya] = this.at(lane, p0), [xb, yb] = this.at(lane, p1), a = w(p0), b = w(p1);
    g.beginPath(); g.moveTo(xa - a, ya); g.lineTo(xa + a, ya); g.lineTo(xb + b, yb); g.lineTo(xb - b, yb); g.closePath();
    g.globalAlpha = held ? 0.95 : 0.6; g.fillStyle = EL_COLOR[el]; g.fill();
    g.globalAlpha = held ? 1 : 0.7; g.strokeStyle = held ? '#fff' : '#fff3d6'; g.lineWidth = held ? 3 : 2; g.stroke(); g.globalAlpha = 1;
  }
  protected heart(x: number, y: number, r: number, color: string): void {
    const g = this.g;
    g.fillStyle = color; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.9, y - r * 1.5, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 1.9, y - r * 0.2, x, y + r); g.fill();
  }
  protected drawNote(g: CanvasRenderingContext2D, n: Live, p: number, beat: number, land_: (n: Note) => number, now: number, travel: number): void {
    if (n.first) {
      // It bounced off the ward: up in the air and back again, within one beat.
      if (!n.first.done) return;
      const from = land_(n.first), t = (now - from) / Math.max(1, land_(n) - from);
      if (t < 1) p = 1 - Math.sin(clamp(t) * Math.PI) * 0.42;
    }
    if (n.kind === 'sleep') {
      const end = 1 - (land_(n) + n.long! * this.ms - now) / travel;
      this.trail(g, WARDS.indexOf(n.el), clamp(end), n.held ? 1 : clamp(p), n.el, !!n.held);
      if (n.held) p = 1;
    }
    const a = WARDS.indexOf(n.from), b = WARDS.indexOf(n.el), sw = a === b ? 1 : clamp((p - 0.34) / 0.24), lane = lerp(a, b, sw * sw * (3 - 2 * sw)), [x, y] = this.at(lane, p);
    const k = NEAR[Math.min(NEAR.length - 1, Math.floor(clamp(p) * NEAR.length))], im = still(n.sp, 0, 'wild', k), hop = Math.abs(Math.sin(beat * Math.PI)) * 9 * this.z * k + (sw > 0 && sw < 1 ? Math.sin(sw * 3.14) * 12 * this.z : 0);
    const el = n.el, r = (6 + 4.6 * clamp(p)) * Math.max(1, this.z * 0.92), top = y - hop - 43 * this.z * k - r;
    g.globalAlpha = clamp(p * 9);
    this.shadow(x, y, 17 * this.z * k);
    if (n.kind === 'guest') {
      // A guest carries a light, and a heart instead of a ward.
      const z = this.z * k, lx = x + 15 * z, ly = y - hop - 15 * z;
      if (this.lampPic) { g.imageSmoothingEnabled = true; g.drawImage(this.lampPic, x - 46 * z, y - hop - 62 * z, 92 * z, 92 * z); g.imageSmoothingEnabled = false; }
      this.put(im, x, y - hop);
      g.fillStyle = '#3a1d08'; g.fillRect(lx - 5 * z, ly - 7 * z, 10 * z, 14 * z); g.fillStyle = '#ffe08a'; g.fillRect(lx - 3 * z, ly - 4 * z, 6 * z, 8 * z); g.fillStyle = '#fff8dc'; g.fillRect(lx - z, ly - 2 * z, 2 * z, 4 * z);
      g.fillStyle = '#1b0d28'; this.disc(x, top, r + 2.5); g.fillStyle = '#fff5e4'; this.disc(x, top, r); this.heart(x, top + r * 0.1, r * 0.55, '#e8456b');
      g.globalAlpha = 1;
      return;
    }
    this.put(im, x, y - hop);
    // Whose ward it needs is always written above it, in colour and in shape.
    g.fillStyle = '#1b0d28'; this.disc(x, top, r + 2.5);
    g.fillStyle = EL_COLOR[el]; this.disc(x, top, r);
    this.glyph(el, x, top, r * 1.15, '#fff');
    if (n.kind === 'twice') {
      const fs = r * 1.25;
      g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#fff5e4'; g.beginPath(); g.roundRect(x + r * 0.9, top - fs * 0.62, fs * 1.5, fs * 1.24, fs * 0.5); g.fill();
      g.fillStyle = '#2a1738'; g.fillText('×2', x + r * 0.9 + fs * 0.75, top + fs * 0.36);
    } else if (n.kind === 'sleep') for (let i = 0; i < 2; i++) { const q = (this.t * 0.7 + i * 0.5) % 1; g.font = `800 ${(9 + q * 7) * Math.max(1, this.z * 0.9)}px ${FONT}`; g.globalAlpha = 1 - q; g.fillStyle = '#fff5e4'; g.fillText('z', x + r + 5 + q * 11, top + 2 - q * 15); }
    g.globalAlpha = 1;
  }
  protected drawFog(g: CanvasRenderingContext2D): void {
    const y0 = this.topY - 8, y1 = lerp(this.topY, this.wardY, 0.62), k = g.createLinearGradient(0, y0, 0, y1);
    k.addColorStop(0, 'rgba(10,5,22,0)'); k.addColorStop(0.08, 'rgba(10,5,22,1)'); k.addColorStop(0.72, 'rgba(10,5,22,1)'); k.addColorStop(1, 'rgba(10,5,22,0)');
    g.fillStyle = k; g.beginPath();
    const half = (p: number): number => (this.at(3, p)[0] - this.cx) * 1.36, a = half(0) + 10, b = half(0.62) + 10;
    g.moveTo(this.cx - a, y0); g.lineTo(this.cx + a, y0); g.lineTo(this.cx + b, y1); g.lineTo(this.cx - b, y1); g.fill();
  }
  protected drawSide(g: CanvasRenderingContext2D, dt: number, beat: number): void {
    const z = this.z;
    for (const s of this.seats.slice().sort((a, b) => a.y - b.y)) {
      s.pop = Math.max(0, s.pop - dt * 3.4); s.kick = Math.max(0, s.kick - dt * 5);
      if (!s.shown) continue;
      const u = s.u, form = Math.min(2, s.lv), skin = this.skin(u), gold = (im: HTMLCanvasElement): HTMLCanvasElement => (s.lv > 2 && !u.own ? gilded(im, s.lv) : im), left = s.x < this.cx ? 1 : -1, hop = Math.abs(Math.sin((beat + (left > 0 ? 0 : 0.5)) * Math.PI)) * 3 * z + s.kick * 9 * z;
      // Copies stand behind it: you should be able to see how many you have.
      const crowd = u.own ? 0 : Math.min(this.wide ? 6 : 2, Math.floor(s.shown / (this.wide ? 2 : 4)));
      for (let i = crowd - 1; i >= 0; i--) { const row = i >> 1, dx = (i % 2 ? 1 : -1) * (this.wide ? 26 + row * 15 : 13) * z, dy = -(this.wide ? 8 + row * 11 : 9) * z, im = gold(still(u.sp, Math.max(0, form - 1), skin, 0.7)); this.shadow(s.x + dx, s.y + dy, 13 * z); this.put(im, s.x + dx, s.y + dy - Math.abs(Math.sin((beat + i * 0.3) * Math.PI)) * 4 * z); }
      const im = gold(frameAt(u.sp, form, skin, this.wide ? 1.1 : 0.92, Math.floor(this.t * 5 + (left > 0 ? 0 : 2))));
      this.shadow(s.x, s.y, 20 * z);
      if (u.rest > 0) g.globalAlpha = 0.72;
      this.put(im, s.x, s.y - hop, 1 + s.pop * 0.14, 1 + s.pop * 0.1);
      g.globalAlpha = 1;
      // On a phone the name of somebody you know would only lie across the wards.
      if (this.peace || (u.own && !this.wide)) continue;
      const txt = u.own ?? `×${s.shown}`, fs = clamp(12.5 * Math.max(1, z * 0.85), 13, 19), y = s.y + fs * 0.95;
      g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'center';
      const half = g.measureText(txt).width / 2 + fs * 0.75, x = clamp(s.x, half + 3, this.w - half - 3);
      g.fillStyle = 'rgba(20,10,32,.82)'; g.beginPath(); g.roundRect(x - half, y - fs * 0.92, half * 2, fs * 1.28, fs * 0.6); g.fill();
      g.fillStyle = EL_COLOR[SP[u.sp].el]; this.disc(x - half + fs * 0.56, y - fs * 0.28, fs * 0.27);
      g.fillStyle = s.lv > 2 && !u.own ? '#ffd76a' : '#fff5e4'; g.fillText(txt, x + fs * 0.32, y);
    }
  }
  protected drawRest(g: CanvasRenderingContext2D, dt: number): void {
    const z = this.z;
    for (const n of this.runners) { n.t += dt; n.x += n.vx * dt; n.y += n.vy * dt; g.globalAlpha = clamp(1.6 - n.t * 3.2); this.put(still(n.sp, 0, n.skin, n.size), n.x, n.y); }
    g.globalAlpha = 1;
    this.runners = this.runners.filter((n) => n.t < 0.5);
    for (const f of this.flyers) {
      f.t += dt;
      const q = clamp(f.t / f.len), x = lerp(f.x0, f.x1, q), y = lerp(f.y0, f.y1, q) - Math.sin(q * 3.14) * 70 * z;
      this.put(still(f.sp, f.form, f.skin, 0.9), x, y);
      if (Math.random() < dt * 60) this.bits.push({ x, y: y - 20 * z, vx: 0, vy: 20, t: 0, life: 0.3, color: EL_COLOR[f.el as Ward], s: 2 * z });
      if (q < 1) continue;
      const s = this.seats.find((k) => k.u === f.u);
      if (s) { s.shown += f.n; s.pop = Math.max(s.pop, 1); if (s.shown > s.u.n) s.shown = s.u.n; s.lv = s.u.lv; }
    }
    this.flyers = this.flyers.filter((f) => f.t < f.len);
    for (const s of this.seats) if (!this.flyers.some((f) => f.u === s.u)) { s.shown = s.u.n; s.lv = s.u.lv; }
    for (const o of this.orbs) {
      o.t += dt;
      const q = clamp(o.t / o.len), e = q * q * (3 - 2 * q), x = lerp(o.x0, o.x1, e) + Math.sin(q * 3.14) * o.bend, y = lerp(o.y0, o.y1, e), s = (o.big ? 6 : 4) * z;
      g.fillStyle = o.color; g.fillRect(x - s, y - s, s * 2, s * 2); g.fillStyle = '#fff'; g.fillRect(x - s * 0.5, y - s * 0.5, s, s);
      if (Math.random() < dt * 40) this.bits.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.22, color: o.color, s: s * 0.7 });
      if (q >= 1) { this.count(o.dmg, o.big); this.burst(o.x1, o.y1, o.color, 3, 130); }
    }
    this.orbs = this.orbs.filter((o) => o.t < o.len);
    for (const b of this.bits) { b.t += dt; b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = clamp(2 - (b.t / b.life) * 2); g.fillStyle = b.color; g.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); }
    g.globalAlpha = 1;
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const q of this.rings) { q.t += dt * 2.6; if (q.t >= 1) continue; g.globalAlpha = 1 - q.t; g.strokeStyle = q.color; g.lineWidth = (q.big ? 9 : 5) * (1 - q.t); this.circle(q.x, q.y, q.r * (1 + q.t * (q.big ? 1.1 : 0.7))); }
    g.globalAlpha = 1;
    this.rings = this.rings.filter((q) => q.t < 1);
    // All damage of one beat is one number: ten small ones say less than one that grows.
    if (this.sum.n && !this.mute && !this.peace) {
      this.sum.t += dt;
      if (this.sum.t < 0.75) this.write(fmt(this.sum.n), this.cx + 50 * z, Math.max(this.roof + 26, this.topY - 34 * z) - this.sum.t * 18, clamp(17 + Math.log10(this.sum.n + 1) * 4.2, 17, 40) * (1 + clamp(0.12 - this.sum.t) * 2), this.sum.big ? '#ffe27a' : '#fff', clamp(3 - this.sum.t * 4));
    }
    for (const q of this.texts) { q.t += dt; if (q.t < q.life) this.write(q.text, q.x, q.y - (q.t / q.life) * 14, q.size * (1 + clamp(0.1 - q.t) * 3), q.color, clamp((q.life - q.t) * 4)); }
    this.texts = this.texts.filter((q) => q.t < q.life);
  }
  protected write(text: string, x: number, y: number, size: number, color: string, alpha: number): void {
    const g = this.g;
    g.globalAlpha = alpha; g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = Math.max(4, size * 0.24); g.strokeStyle = '#1d0d2a';
    const half = g.measureText(text).width / 2;
    x = clamp(x, half + 5, this.w - half - 5);
    g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); g.globalAlpha = 1;
  }
  protected glyph(el: Ward, x: number, y: number, size: number, color: string): void {
    const g = this.g, s = size / 24;
    g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s); g.fillStyle = color; g.fill(glyphPath(el), 'evenodd'); g.restore();
  }
  protected disc(x: number, y: number, r: number): void { this.g.beginPath(); this.g.arc(x, y, Math.max(0, r), 0, 6.3); this.g.fill(); }
  protected circle(x: number, y: number, r: number): void { if (r > 0) { this.g.beginPath(); this.g.arc(x, y, r, 0, 6.3); this.g.stroke(); } }
}
