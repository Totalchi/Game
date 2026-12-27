import { EL_NAME, WARDS, type El, type Ward } from '../core/data';
import type { Grade } from '../core/fight';
import { HARD } from '../core/hard';
import { unit } from './dom';
import { EL_COLOR, EL_DARK, glyphPath } from './theme';

/** Milliseconds around the landing that still count, for a Perfect and for a Good: wide while you learn, then a little tighter in every region. */
export function windows(stage: number, region: number, hard = false): [number, number] {
  if (stage > 0 && stage < 4) return [78, 165];
  const k = Math.min(5, region), x = hard ? HARD.ring : 1;
  return [(60 - k * 2.4) * x, (136 - k * 3.2) * x];
}
/** Taps earlier than this before the landing are forgiven, so a double tap never costs a hit. */
const IDLE_MS = 330;

/** Something that looks like a ring and is not one: it fades at `out`, and from then on you can still make it. */
export interface Decoy { el: Ward; out: number }
/** A false ring is gone by half way, and never later than this before the real one lands. */
export const FEINT_MS = 330;
export interface Cue { el: El; born: number; land: number; done: (g: Grade) => void; ward: boolean; decoy: Decoy | null }
export interface Mark { x: number; y: number; r: number; t: number; g: Grade; text: string }

/**
 * Everything about when you tap. A ring closes on a button and meets its edge at the moment to press:
 * on the move you just chose when you attack, on one of the four wards when you defend.
 */
export class Timing {
  protected g: CanvasRenderingContext2D;
  protected cue: Cue | null = null;
  protected marks: Mark[] = [];
  protected press = 0;
  protected pressed: Ward | null = null;
  protected w = 1;
  protected h = 1;
  protected dpr = 1;
  /** How big things are drawn on this screen, 1 on a phone. */
  protected u = 1;
  /** Which key is which ward, for who has keys. */
  keys: string[] | null = null;
  mode: 'off' | 'strike' | 'ward' = 'off';
  /** Relaxed timing makes the moment that counts this much longer. */
  ease = 1;
  /** The windows of this fight, see `windows`. */
  span: [number, number] = [60, 136];
  /** How late this player and this screen are on average, in ms. The landing moves along, so a slow screen costs nothing. */
  lag = 0;
  /** Called with how far off a tap was, whenever it was a real try. */
  onOff: (ms: number) => void = () => undefined;
  /** Hold the ring at the moment of landing until the player taps. Used by the first lessons. */
  hold = false;
  held = false;
  /** When set, an ignored cue is played like this instead of as a miss. */
  auto: (() => Grade) | null = null;
  strikeAt: [number, number] = [0, 0];
  /** Whether a ring may close anywhere in the window, or only on the buttons. */
  readonly free: boolean = false;
  /** Where the four signs belong. Only asked for when they may stand anywhere. */
  seats: () => [number, number][] = () => [];
  settle(): void { /* they always stand in the same row */ }
  onTap: () => void = () => undefined;

  constructor(readonly cv: HTMLCanvasElement) {
    this.g = cv.getContext('2d')!;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.mode === 'off') return;
      const r = cv.getBoundingClientRect();
      this.tap(this.mode === 'ward' ? this.wardAt(e.clientX - r.left, e.clientY - r.top) : null);
    });
  }
  /** Which sign lies under this point. */
  protected wardAt(x: number, _y: number): Ward { return WARDS[Math.max(0, Math.min(3, Math.floor((x / this.w) * 4)))]; }
  resize(): void {
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.u = unit();
    this.w = this.cv.clientWidth;
    this.h = this.cv.clientHeight;
    const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
  }
  start(el: El, ms: number, done: (g: Grade) => void, decoy: Ward | null = null): void {
    const now = performance.now();
    this.cue = { el, born: now, land: now + ms, done, ward: this.mode === 'ward', decoy: decoy && decoy !== el ? { el: decoy, out: now + Math.min(ms * 0.5, Math.max(0, ms - FEINT_MS)) } : null };
    this.held = false;
  }
  get busy(): boolean {
    return this.cue !== null;
  }
  clear(): void {
    this.cue = null;
    this.held = false;
  }
  tap(ward: Ward | null): void {
    this.onTap();
    this.press = 1;
    this.pressed = ward;
    const c = this.cue;
    if (!c) return;
    const off = performance.now() - c.land - this.lag;
    if (this.held) {
      if (c.ward && ward !== c.el) return;
      this.finish('perfect', ward);
      return;
    }
    if (off < -IDLE_MS * this.ease) return;
    if (c.ward && ward !== c.el) return this.finish('miss', ward, 'Wrong ward');
    const a = Math.abs(off), [p, q] = this.span;
    if (a <= q * this.ease) this.onOff(off);
    this.finish(a <= p * this.ease ? 'perfect' : a <= q * this.ease ? 'good' : 'miss', ward, a > q * this.ease ? (off < 0 ? 'Too early' : 'Too late') : a > p * this.ease ? (off < 0 ? 'Good, early' : 'Good, late') : '');
  }
  private finish(g: Grade, ward: Ward | null, text = ''): void {
    const c = this.cue!;
    this.cue = null;
    this.held = false;
    const [x, y, r] = this.place((ward ?? c.el) as El);
    this.marks.push({ x, y, r, t: 0, g, text: text || (g === 'perfect' ? 'PERFECT' : g === 'good' ? 'Good' : 'Miss') });
    c.done(g);
  }
  protected place(el: El): [number, number, number] {
    if (this.mode === 'ward') {
      const col = this.w / 4;
      return [(Math.max(0, WARDS.indexOf(el as Ward)) + 0.5) * col, this.h * 0.54, Math.min(this.h * 0.25, col * 0.4, 54 * this.u)];
    }
    const r = Math.min(this.h * 0.27, 60 * this.u);
    return [Math.max(r + 14, Math.min(this.w - r - 14, this.strikeAt[0])), this.h * 0.57, r];
  }

  frame(dt: number, gap: number): void {
    const { w, h } = this;
    if (w < 10 || h < 10) return;
    const now = performance.now(), c = this.cue;
    if (c && gap > 0.25) { c.land += gap * 1000; c.born += gap * 1000; if (c.decoy) c.decoy.out += gap * 1000; }
    if (c) {
      if (this.hold && now >= c.land) { c.land = now; c.born = now - 900; this.held = true; }
      else if (now > c.land + (this.auto ? 0 : this.lag + this.span[1] * this.ease)) this.finish(this.auto ? this.auto() : 'miss', null);
    }
    this.press = Math.max(0, this.press - dt * 7);
    this.paint(dt, now);
  }
  protected paint(dt: number, now: number): void {
    const g = this.g, { w, h } = this, c = this.cue;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (this.mode === 'ward') for (const el of WARDS) this.button(el, this.pressed === el ? this.press : 0, true);
    else if (this.mode === 'strike' && c) this.button(c.el, this.press, false);
    if (c) this.ring(c, now);
    for (const m of this.marks) {
      m.t += dt * 1.9;
      if (m.t >= 1) continue;
      const p = m.g === 'perfect';
      g.globalAlpha = 1 - Math.max(0, m.t - 0.5) * 2;
      if (p) { g.strokeStyle = '#fff07a'; g.lineWidth = 11 * (1 - m.t); this.circle(m.x, m.y, m.r + m.t * m.r); }
      g.font = `800 ${Math.round((p ? 27 : 19) * this.u)}px "Baloo 2", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = 6;
      g.strokeStyle = '#2a1230';
      const half = g.measureText(m.text).width / 2, x = Math.max(half + 6, Math.min(w - half - 6, m.x)), y = Math.max(24 * this.u, m.y - m.r - 8 - m.t * 12);
      g.strokeText(m.text, x, y);
      g.fillStyle = p ? '#fff07a' : m.g === 'good' ? '#fff' : '#ff9d9d';
      g.fillText(m.text, x, y);
      g.globalAlpha = 1;
    }
    this.marks = this.marks.filter((m) => m.t < 1);
  }
  private button(el: El, p: number, label: boolean): void {
    const g = this.g, [x, cy, R] = this.place(el), r = R * (1 - p * 0.09), y = cy + p * 4;
    g.fillStyle = EL_DARK[el]; this.disc(x, cy + 6, r);
    g.fillStyle = EL_COLOR[el]; this.disc(x, y, r);
    const s = (r * 1.12) / 24;
    g.save();
    g.translate(x - 12 * s, y - 12 * s);
    g.scale(s, s);
    g.fillStyle = '#fff';
    g.fill(glyphPath(el), 'evenodd');
    g.restore();
    if (!label) return;
    g.fillStyle = 'rgba(255,246,232,0.8)';
    g.font = `700 ${Math.round(14 * this.u)}px "Baloo 2", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText(this.keys ? `${this.keys[WARDS.indexOf(el as Ward)]}  ${EL_NAME[el]}` : EL_NAME[el], x, cy + R + 10 + 14 * this.u);
  }
  private ring(c: Cue, now: number): void {
    // The false one goes under the real one, looks exactly the same, and falls apart in a tenth of a second.
    if (c.decoy && now < c.decoy.out + 120) this.hoop(c, c.decoy.el, now, 1 - Math.max(0, now - c.decoy.out) / 120);
    this.hoop(c, c.el, now, 1);
  }
  private hoop(c: Cue, el: El, now: number, show: number): void {
    const g = this.g, total = c.land - c.born, left = c.land - now, q = 1 - left / total;
    const [x, y, R] = this.place(el), near = Math.abs(left + this.lag) < this.span[0] * this.ease;
    const r = R + Math.max(-5, (left / 900) * Math.min(120, R * 1.9));
    g.globalAlpha = Math.min(1, q * 5) * (left < 0 ? Math.max(0, 1 + left / (260 * this.ease)) : 1) * show;
    g.strokeStyle = near ? '#fff' : '#fff3d6';
    g.lineWidth = near ? 8 : 5;
    this.circle(x, y, r);
    if (!near) { g.strokeStyle = EL_COLOR[el]; g.lineWidth = 2; this.circle(x, y, r + 3.6); }
    if (this.held) { g.globalAlpha = 0.5 + 0.5 * Math.sin(now / 110); g.lineWidth = 5; g.strokeStyle = '#fff'; this.circle(x, y, R + 9); }
    g.globalAlpha = 1;
  }
  private disc(x: number, y: number, r: number): void { this.g.beginPath(); this.g.arc(x, y, r, 0, 6.3); this.g.fill(); }
  private circle(x: number, y: number, r: number): void { if (r > 0) { this.g.beginPath(); this.g.arc(x, y, r, 0, 6.3); this.g.stroke(); } }
}
