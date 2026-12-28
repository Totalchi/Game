import type { El, Ward } from '../core/data';
import type { Grade } from '../core/fight';
import { HARD } from '../core/hard';
import { unit } from './dom';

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
/** `keen` is what is left of the moment for a Perfect: less than 1 for the hardest blows. */
export interface Cue { el: El; born: number; land: number; done: (g: Grade) => void; ward: boolean; decoy: Decoy | null; keen: number }
export interface Mark { x: number; y: number; r: number; t: number; g: Grade; text: string }

/**
 * Everything about when you tap. A ring closes on a button and meets its edge at the moment to press:
 * on whoever you strike when you attack, on one of the four wards when you defend. How it looks is in kit/fight.ts.
 */
export abstract class Timing {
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
  /** Asks where the four signs belong, in css pixels of the window. */
  seats: () => [number, number][] = () => [];
  /** Looks up where they stand now. */
  abstract settle(): void;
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
  protected abstract wardAt(x: number, y: number): Ward;
  resize(): void {
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.u = unit();
    this.w = this.cv.clientWidth;
    this.h = this.cv.clientHeight;
    const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
  }
  start(el: El, ms: number, done: (g: Grade) => void, decoy: Ward | null = null, keen = 1): void {
    const now = performance.now();
    this.cue = { el, born: now, land: now + ms, done, ward: this.mode === 'ward', decoy: decoy && decoy !== el ? { el: decoy, out: now + Math.min(ms * 0.5, Math.max(0, ms - FEINT_MS)) } : null, keen };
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
    const a = Math.abs(off), p = this.span[0] * c.keen, q = this.span[1];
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
  /** Where a ring closes, and how large its edge is. */
  protected abstract place(el: El): [number, number, number];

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
  protected abstract paint(dt: number, now: number): void;
}
