import { SP } from '../../core/data';
import { FOOT, bodyOf, footAt, frameAt, type Skin } from '../creatures';
import { flame } from '../flame';
import { gear, lying } from '../gear';
import { bayer, growing, type Arena } from '../kit/arena';
import { thing, type Prop as Growth } from '../kit/map';
import { Pix, ramp, silhouette } from '../pixel';
import { land, seeded, themeOf } from '../world';
import { BEATS, drop, handOf, pose, type Act, type Actor, type Item, type Pose } from './puppet';

/**
 * Where a film is made. A shot says what there is to see at a moment; the stage knows the window, the camera, the light and the weather.
 *
 * Everything is measured in steps: a grown-up is 26 steps tall. x goes to the right from the middle of the picture,
 * y goes up from the ground people stand on. `k` is how many dots a step takes, so a lens is a number.
 * What happens stays within 44 steps to either side; on something wide there is more country around it.
 */
export type Pt3 = [x: number, y: number, r: number];
export type Pt2 = readonly [x: number, y: number];
const paper = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')!]; };
export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
/** From 0 to 1 between two moments, gently at both ends. */
export const ease = (t: number, a: number, b: number): number => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
export const line = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, q: number): number => a + (b - a) * q;

/** A rehearsal that stops here and goes on another time. */
const LATER = Symbol('later');
/** A number from 0 to 1 that belongs to a drop, and looks like none of its neighbours'. */
export const scatter = (i: number, salt: number): number => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };
/** A light with an edge of dots, white in the middle. It is cut out of the dark, or laid over what it falls on. */
const stamps = new Map<string, HTMLCanvasElement>();
function stamp(r: number, col: [number, number, number] | null): HTMLCanvasElement {
  const R = Math.max(4, Math.round(r / 3) * 3), key = `${R}|${col ?? ''}`;
  let c = stamps.get(key);
  if (c) return c;
  const [cv, g] = paper(R * 2, R * 2), im = g.createImageData(R * 2, R * 2), m = 8;
  for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
    const q = clamp((1 - Math.hypot(x - R + 0.5, (y - R + 0.5) * 1.12) / R) / (col ? 1 : 0.62)) * m, v = Math.min(m, Math.floor(q) + (q % 1 > bayer(x, y) ? 1 : 0)) / m, i = (y * R * 2 + x) * 4;
    im.data[i] = col?.[0] ?? 0; im.data[i + 1] = col?.[1] ?? 0; im.data[i + 2] = col?.[2] ?? 0; im.data[i + 3] = Math.round(v * 255);
  }
  g.putImageData(im, 0, 0);
  c = cv;
  if (stamps.size > 90) stamps.delete(stamps.keys().next().value as string);
  stamps.set(key, c);
  return c;
}
/** What is left of a creature when its colour has gone: only light and dark, and something burning behind the eyes. */
const greys = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function drained(src: HTMLCanvasElement): HTMLCanvasElement {
  const had = greys.get(src);
  if (had) return had;
  const [c, g] = paper(src.width, src.height); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255, q = Math.pow(l, 1.1); d[i] = 22 + 168 * q; d[i + 1] = 20 + 166 * q; d[i + 2] = 40 + 178 * q; }
  g.putImageData(im, 0, 0);
  greys.set(src, c);
  return c;
}
/** Only its shape. */
const shapes = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function shaped(src: HTMLCanvasElement, col: string): HTMLCanvasElement { let c = shapes.get(src); if (!c) shapes.set(src, (c = silhouette(src, col))); return c; }
/** Every dot on the edge of a picture: x, y, x, y, and so on. */
const rims = new WeakMap<HTMLCanvasElement, number[]>();
function rim(c: HTMLCanvasElement): number[] {
  const had = rims.get(c);
  if (had) return had;
  const w = c.width, h = c.height, d = c.getContext('2d')!.getImageData(0, 0, w, h).data, out: number[] = [], at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y) && !(at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1))) out.push(x, y);
  rims.set(c, out);
  return out;
}
/** Fading the way a small screen does it: dot by dot. */
const nets = new Map<string, CanvasPattern>();
function net(g: CanvasRenderingContext2D, q: number, col: string): CanvasPattern | string {
  const n = Math.round(clamp(q) * 16);
  if (n >= 16) return col;
  const key = `${n}${col}`, had = nets.get(key);
  if (had) return had;
  const [c, p] = paper(4, 4); p.fillStyle = col;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (bayer(x, y) * 16 < n) p.fillRect(x, y, 1, 1);
  const out = g.createPattern(c, 'repeat')!;
  nets.set(key, out);
  return out;
}

export interface Walk { /** The moment of the movement; left out it goes by itself. */ n?: number; item?: Item | ''; /** Looks to the left. */ flip?: boolean; /** Larger or smaller than the lens. */ z?: number; y?: number; gone?: boolean; mood?: Pick<Pose, 'eyes' | 'mouth'>; /** No shadow. */ bare?: boolean; /** Steps in a second. */ pace?: number; lit?: boolean; /** Turned around the feet, or around a place above them. */ tilt?: number; pivot?: number }
export interface Being { form?: number; skin?: Skin; /** It is turning into this, from the feet up, 0 to 1. */ to?: [Skin, number]; flip?: boolean; z?: number; y?: number; n?: number; tilt?: number; bare?: boolean; pace?: number; /** Flat and wide, or tall and thin. */ squash?: number; /** Its colour has gone, from the feet up, 0 to 1. */ drained?: number; /** Only its shape, in this colour. */ shape?: string; /** Only light and dark, and its colour comes back from the feet up, 0 to 1. */ wake?: number }
export interface Place { /** How far below the horizon people stand, in dots. */ deep?: number; /** Half the width of the road; 0 is no road. */ road?: number; /** No wood along the edge. */ open?: boolean; /** Extra distance to the sky. */ high?: number; hills?: boolean; /** This many steps further along the same road, with everybody still where they were. */ slide?: number; /** What stands in the sky behind the hills: stars, or a sun. */ behind?: () => void }

export class Stage {
  w = 0; h = 0; dot = 1;
  tall = false; flat = false;
  /** Dots per step, the row people stand on, the middle, the first row under the title and the last one above the words. */
  k = 1; base = 0; cx = 0; top = 0; low = 0;
  /** Seconds into this shot, and beats of the heart since it began: those fall on the beats of the music. */
  t = 0; bt = 0;
  /** Somebody has done what was asked of them: the moment, or -1. */
  hit = -1;
  camx = 0; camy = 0;
  /** Without shaking and flashes. */
  calm = false;
  /** Whoever was burned out of the pictures is known by now, and stands in them again. */
  known = false;
  /** When there was last something to see on any stage that fills the window. */
  static last = -9999;
  readonly cv: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  private night: [HTMLCanvasElement, CanvasRenderingContext2D] | null = null;
  private store = new Map<string, HTMLCanvasElement>();
  private lands = new Map<string, Arena>();
  /** How many countries it remembers. A film goes back and forth between a few; a stage that stays needs only the last ones. */
  most = 99;
  private sown = new Map<string, () => Arena | null>();
  constructor(cv?: HTMLCanvasElement) { this.cv = cv ?? document.createElement('canvas'); this.g = this.cv.getContext('2d')!; }

  /** Takes the size of the window, or the size it is given. True when that is a new one. */
  fit(to?: [w: number, h: number, dot: number, tall?: boolean, flat?: boolean]): boolean {
    const [w, h, dot] = to ?? gear().film();
    if (w === this.w && h === this.h && dot === this.dot) return false;
    this.w = w; this.h = h; this.dot = dot; this.cv.width = w; this.cv.height = h; this.cv.style.width = `${w * dot}px`; this.cv.style.height = `${h * dot}px`;
    this.tall = to?.[3] ?? h > w * 1.15; this.flat = to?.[4] ?? (to ? h < 130 : lying());
    this.night = null; this.wings = null; this.store.clear(); this.lands.clear(); this.sown.clear();
    this.reset();
    return true;
  }
  /** What every shot begins with. */
  reset(): void {
    this.cx = this.w / 2; this.base = Math.round(this.h * (this.tall ? 0.525 : this.flat ? 0.655 : 0.72)); this.top = this.tall ? Math.round(this.h * 0.07) : this.flat ? 11 : 15; this.low = this.tall ? Math.round(this.h * 0.61) : this.base + 8;
    this.camx = 0; this.camy = 0; this.lens(1.6);
  }
  /** How close we are: 1 is a small figure in a large country, 2 is somebody you know. */
  lens(z: number): void { this.k = Math.round(z * (this.tall ? 1.15 : this.flat ? 0.86 : 1.06) * 8) / 8; }
  X(x: number, far = 1): number { return Math.round(this.cx + (x - this.camx * far) * this.k); }
  Y(y: number, far = 1): number { return Math.round(this.base - (y - this.camy * far) * this.k); }
  /** Steps from the middle to the edge of the picture. */
  get half(): number { return this.w / 2 / this.k; }
  /** Steps from the ground to the top of what can be seen. */
  get room(): number { return (this.base - this.top) / this.k; }
  /** How far the ground goes on behind the people on it, in steps: there the country begins. */
  get rim(): number { return (this.tall ? 26 : this.flat ? 15 : 20) / this.k; }
  /** Something painted once, for as long as the window keeps its size. */
  keep(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
    let c = this.store.get(key);
    if (!c) { this.enough(); const [cv, g] = paper(Math.ceil(w), Math.ceil(h)); g.imageSmoothingEnabled = false; draw(g, cv.width, cv.height); if (this.store.size > 90) this.store.delete(this.store.keys().next().value as string); this.store.set(key, (c = cv)); }
    return c;
  }
  /** A drawing in shapes, at the size of the lens. Its feet are at x, y. */
  art(key: string, w: number, h: number, pal: string[], draw: (p: Pix) => void, x: number, y = 0, o: { z?: number; flip?: boolean; far?: number; line?: [number, number, number] } = {}): void {
    const z = this.k * (o.z ?? 1), at = this.X(x, o.far), half = (w * z) / 2 + 2; if (at < -half || at > this.w + half) return;
    const c = this.keep(`${key}@${z}`, w * z, h * z, (g) => { const p = new Pix(Math.ceil(w * z), Math.ceil(h * z), pal.map(ramp)); p.view((w * z) / 2, h * z - 2 * z, z); draw(p); g.drawImage(p.bake(o.line), 0, 0); });
    this.img(c, at, this.Y(y, o.far) + Math.round(2 * z), !!o.flip);
  }
  /** A picture with the middle of its lower edge at X, Y, in dots. */
  img(c: HTMLCanvasElement, X: number, Y: number, flip = false): void {
    const g = this.g;
    if (!flip) { g.drawImage(c, Math.round(X - c.width / 2), Y - c.height); return; }
    g.save(); g.translate(Math.round(X), Y); g.scale(-1, 1); g.drawImage(c, -Math.round(c.width / 2), -c.height); g.restore();
  }

  private wings: CanvasRenderingContext2D | null = null;
  private grown = new Set<string>();
  /** Until when there may be made something new in this rehearsal; 0 when it is for real. */
  private till = 0;
  private fresh = 0;
  /** Something is moving on the screen in the meantime, so there is only time for a little: one new thing, and more if that went fast. The rest comes the next time. */
  private enough(): void { if (this.till && this.fresh++ && performance.now() > this.till) throw LATER; }
  /** Draws a moment where nobody sees it, so that everything in it has been made by the time it is needed. True when all of it was there. */
  rehearse(draw: (s: Stage) => void, t: number, bt: number, ms = 5): boolean {
    const { g, t: t0, bt: bt0, hit, camx, camy, k } = this;
    this.wings ??= paper(this.w, this.h)[1];
    this.g = this.wings; this.reset(); this.t = t; this.bt = bt; this.hit = -1; this.fresh = 0; this.till = performance.now() + ms;
    try { draw(this); return true; } catch (e) { if (e !== LATER) throw e; this.wings = null; return false; } finally { this.till = 0; this.g = g; this.t = t0; this.bt = bt0; this.hit = hit; this.camx = camx; this.camy = camy; this.k = k; }
  }
  /** A film goes back and forth between a few places, and keeps them for as long as it lasts. */
  private country(id: string, gy: number, road: [number, number]): Arena {
    const key = `${id}|${gy}|${road}`, had = this.lands.get(key);
    if (had) return had;
    let next = this.sown.get(key);
    if (!next) this.sown.set(key, (next = growing(id, this.w, this.h, gy, road)));
    for (;;) { this.enough(); const a = next(); if (a) { if (this.lands.size >= this.most) this.lands.delete(this.lands.keys().next().value as string); this.lands.set(key, a); this.sown.delete(key); return a; } }
  }

  // -------------------------------------------------------------- where it is
  /** The country, with the people on its road. The camera slides past all of it, the far things slower. */
  set(id: string, o: Place = {}): void {
    const g = this.g, deep = o.deep ?? (this.tall ? 26 : this.flat ? 15 : 20), gy = this.base - deep, wide = o.road ?? 5, a = this.country(id, gy, wide ? [deep + 1, wide] : [this.h, 3]), px = (this.camx + (o.slide ?? 0)) * this.k, py = Math.round(this.camy * this.k), up = Math.round(this.h * 0.04) + (o.high ?? 0);
    g.imageSmoothingEnabled = false;
    // The sky hangs a little higher than the ground begins, so that hills have something to stand against. It moves least of all.
    const slip = Math.round(py * 0.3);
    g.fillStyle = themeOf(id).sky[0]; g.fillRect(0, 0, this.w, this.h);
    g.drawImage(a.sky, 0, 0, this.w, a.sky.height, 0, slip - up, this.w, a.sky.height); g.drawImage(a.sky, 0, a.sky.height - 1, this.w, 1, 0, a.sky.height - up + slip, this.w, up + 40);
    o.behind?.();
    if (o.hills !== false) land(id).layers.forEach((c, i) => this.tile(c, -60 - i * 50 - px * (0.1 + i * 0.1), gy - 100 + Math.round(py * (0.45 + i * 0.12)), c.width));
    if (!o.open) this.tile(a.far, -20 - px * 0.5, Math.round(py * 0.8), a.tw);
    this.tile(a.ground, -px, gy + py, a.tw);
    // Below the last row the ground goes on as its own reflection: there is always enough of it, and nowhere a seam.
    if (py < 0) { g.save(); g.translate(0, gy + py + a.ground.height); g.scale(1, -1); this.tile(a.ground, -px, -a.ground.height, a.tw); g.restore(); }
    if (!o.open) this.tile(a.woods, -8 - px * 0.8, Math.round(py * 0.92), a.tw);
  }
  /** Leaves in front of your nose. */
  leaves(id: string, share = 1): void { const deep = this.tall ? 26 : this.flat ? 15 : 20, a = this.country(id, this.base - deep, [deep + 1, 5]); this.tile(a.near, -this.camx * this.k * 1.7 - 30, Math.round((this.tall ? this.low + 26 : this.h) - 64 * share + this.camy * this.k * 1.4), a.tw); }
  private tile(c: HTMLCanvasElement, x: number, y: number, len: number): void { let X = Math.round(x) % len; if (X > 0) X -= len; for (; X < this.w; X += len) this.g.drawImage(c, X, Math.round(y)); }
  /** Something that grows here. */
  tree(id: string, kind: Growth, x: number, o: { z?: number; v?: number; y?: number; far?: number; flip?: boolean } = {}): void {
    const z = Math.round((o.z ?? 2) * this.k * 4) / 4, key = `${id}${kind}${o.v ?? 0}@${z}`; if (!this.grown.has(key)) { this.enough(); this.grown.add(key); }
    const c = thing(id, kind, o.v ?? 0, z); this.shade(x, o.y ?? 0, 9 * (o.z ?? 2), o.far);
    this.img(c, this.X(x, o.far), this.Y(o.y ?? 0, o.far) + Math.round(3 * z), !!o.flip);
  }
  /** A line of dots with a dark edge: a rope, a stick, a string. In steps, thick in dots. */
  rod(pts: readonly Pt2[], col: string, thick = 1, rim = '#1b0b26'): void {
    const g = this.g, q = pts.map(([x, y]) => [this.X(x), this.Y(y)] as const), run = (c: string, w: number, d: number): void => {
      g.fillStyle = c;
      for (let i = 1; i < q.length; i++) { const [a, b] = q[i - 1], [x, y] = q[i], n = Math.max(1, Math.abs(x - a), Math.abs(y - b)); for (let j = 0; j <= n; j++) g.fillRect(Math.round(a + ((x - a) * j) / n) - d, Math.round(b + ((y - b) * j) / n) - d, w, w); }
    };
    if (rim) run(rim, thick + 2, 1);
    run(col, thick, 0);
  }
  shade(x: number, y: number, half: number, far = 1, a = 0.34): void { const g = this.g; g.fillStyle = `rgba(16,6,28,${a})`; g.beginPath(); g.ellipse(this.X(x, far), this.Y(y, far), half * this.k, Math.max(1.4, half * this.k * 0.24), 0, 0, 6.3); g.fill(); }

  // -------------------------------------------------------------- who is there
  /** Somebody, with their feet at x. Without a moment of its own a movement goes on by itself. */
  who(who: Actor, x: number, act: Act = 'stand', o: Walk = {}): void {
    if (who === 'four') return this.burned(x, act, o);
    const k = this.k * (o.z ?? 1), y = o.y ?? 0, c = this.posed(who, act, o);
    if (!o.bare) this.shade(x, y, 7.4 * (o.z ?? 1));
    if (!o.tilt) return this.img(c, this.X(x), this.Y(y) + drop(k), !!o.flip);
    const g = this.g, up = Math.round((o.pivot ?? 0) * k); g.save(); g.translate(this.X(x), this.Y(y) - up); g.rotate(o.tilt); if (o.flip) g.scale(-1, 1); g.drawImage(c, -Math.round(c.width / 2), up + drop(k) - c.height); g.restore();
  }
  posed(who: Actor, act: Act, o: Walk): HTMLCanvasElement {
    const many = BEATS[act] ?? 2, n = o.n ?? Math.floor(this.t * (o.pace ?? (act === 'run' ? 9 : act === 'walk' || act === 'light' || act === 'march' ? 6.4 : act === 'tired' || act === 'sneak' ? 4.6 : act === 'roar' || act === 'laugh' || act === 'giggle' ? 7 : act === 'write' ? 5 : act === 'row' ? 2.4 : 1.3)) + who.length * 0.37);
    return pose(who, { act, n: ((n % many) + many) % many, item: o.item, k: this.k * (o.z ?? 1), gone: o.gone ?? who === 'four', mood: o.mood }, () => this.enough());
  }
  /** Somebody who was burned out of the picture: a hole in the shape of them, and along its edge it still smoulders. `back` closes it again, from the feet up, and then there is somebody there. */
  burned(x: number, act: Act = 'stand', o: Walk & { back?: number; as?: Actor } = {}): void {
    const k = this.k * (o.z ?? 1), y = o.y ?? 0, back = this.known ? 1 : o.back ?? 0, hole = this.posed('four', act, { ...o, n: o.n ?? Math.floor(this.t * 1.1), mood: undefined }), X = this.X(x), Y = this.Y(y) + drop(k), flip = !!o.flip, top = Y - hole.height, left = X - Math.round(hole.width / 2);
    if (!o.bare) this.shade(x, y, 7.4 * (o.z ?? 1));
    const feet = Y - drop(k), edge = Math.round(feet - back * 31 * k), whole = back > 0 ? this.posed(o.as ?? 'you', act, o) : null, g = this.g;
    if (back < 1) this.img(hole, X, Y, flip);
    if (whole) { g.save(); g.beginPath(); for (let i = 0; i < hole.width; i += 2) { const e = back >= 1 ? top : edge + Math.round(Math.sin(i * 0.9 + this.t * 5) * 1.6 + Math.sin(i * 0.37) * 1.4); g.rect(left + i, e, 2, Y - e + 2); } g.clip(); this.img(whole, X, Y, flip); g.restore(); }
    if (back < 1) this.smoulder(hole, left, top, flip, back > 0 ? edge : Infinity);
  }
  /** The edge of a burned hole: the glow wanders along it, and never quite goes out. Below `till` there is nothing left to burn. */
  smoulder(hole: HTMLCanvasElement, left: number, top: number, flip = false, till = Infinity): void {
    const g = this.g, list = rim(hole), t = this.t;
    for (let i = 0; i < list.length; i += 2) {
      const a = list[i], b = list[i + 1], y = top + b; if (y > till) continue;
      const q = 0.5 + 0.34 * Math.sin(a * 0.31 + t * 2.3) + 0.3 * Math.sin(b * 0.43 - t * 3.1 + a * 0.12) + (till - y < 4 ? 0.7 : 0) + (scatter(i, Math.floor(t * 9)) - 0.5) * 0.36;
      if (q < 0.42) continue;
      g.fillStyle = q > 1.02 ? '#fff0b8' : q > 0.8 ? '#ffb347' : q > 0.6 ? '#f0702a' : '#8a3320'; g.fillRect(left + (flip ? hole.width - 1 - a : a), y, 1, 1);
    }
  }
  /** Where the front hand of somebody is, in steps. */
  hand(who: Actor, x: number, act: Act, o: Walk = {}): [number, number] { const [a, b] = handOf(who, act, o.n ?? 0, 1, !!o.flip); return [x + a * (o.z ?? 1), (o.y ?? 0) - b * (o.z ?? 1)]; }
  /** A creature. At size 1 most of them come up to somebody's shoulder. */
  beast(id: string, x: number, o: Being = {}): void {
    const g = this.g, form = o.form ?? 0, size = Math.round(this.k * (o.z ?? 1) * 0.8 * 8) / 8, skin = o.skin ?? 'own', n = o.n ?? Math.floor(this.t * (o.pace ?? 5) + id.length), y = o.y ?? 0, flip = !!o.flip, [bw] = bodyOf(id, form, 'own'), c = o.wake === undefined ? frameAt(id, form, skin, size, n) : drained(frameAt(id, form, 'wild', size, n));
    if (!o.bare) this.shade(x, y, (bw * size * 0.36) / this.k);
    const X = this.X(x), Y = this.Y(y) + footAt(size) - 1, put = (img: HTMLCanvasElement): void => {
      if (o.shape) img = shaped(img, o.shape);
      g.save(); g.translate(X, Y - footAt(size)); if (o.tilt) g.rotate(o.tilt); const q = o.squash ?? 1; g.scale(flip ? -q : q, 1 / q); g.drawImage(img, -Math.round(img.width / 2), footAt(size) - img.height); g.restore();
    };
    const to: [HTMLCanvasElement, number] | null = o.wake !== undefined ? [frameAt(id, form, skin, size, n), o.wake] : o.drained ? [drained(frameAt(id, form, 'wild', size, n)), o.drained] : o.to ? [frameAt(id, form, o.to[0], size, n), o.to[1]] : null;
    if (!to || to[1] <= 0) return put(c);
    const [other, far] = to;
    if (far >= 1) return put(other);
    // From the feet up, with a ragged edge.
    const [mixed, m] = paper(c.width, c.height), high = bodyOf(id, form, 'own')[1] * size + 10, edge = Math.round(c.height - footAt(size) - far * (high + 8)) + 6;
    m.drawImage(c, 0, 0);
    for (let r = Math.max(0, edge - 8); r < c.height; r++) { const q = clamp((r - edge + 8) / 16); if (q >= 1) { m.clearRect(0, r, c.width, 1); m.drawImage(other, 0, r, c.width, 1, 0, r, c.width, 1); continue; } for (let i = 0; i < c.width; i += 2) if (bayer(i >> 1, r) < q) { m.clearRect(i, r, 2, 1); m.drawImage(other, i, r, 2, 1, i, r, 2, 1); } }
    put(mixed);
  }
  /** How far the feet of a creature are below its picture, for whoever holds it. */
  static readonly FOOT = FOOT;
  elOf(id: string): string { return SP[id]?.el ?? 'ember'; }

  // -------------------------------------------------------------- light
  /** Night over everything, except where a light reaches. x, y and r in steps. */
  dark(a: number, lights: readonly Pt3[] = [], col = '#0a0622'): void {
    if (a <= 0.01) return;
    this.night ??= paper(this.w, this.h);
    const [c, n] = this.night;
    n.globalCompositeOperation = 'copy'; n.globalAlpha = a; n.fillStyle = col; n.fillRect(0, 0, this.w, this.h); n.globalAlpha = 1; n.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lights) { if (r <= 0) continue; const s = stamp(r * this.k, null); n.drawImage(s, this.X(x) - s.width / 2, this.Y(y) - s.height / 2); }
    this.g.drawImage(c, 0, 0);
  }
  /** The colour a light gives to what it falls on. */
  glow(lights: readonly Pt3[], a = 0.42, col: [number, number, number] = [255, 138, 48]): void {
    const g = this.g; g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a;
    for (const [x, y, r] of lights) { if (r <= 0) continue; const s = stamp(r * this.k, col); g.drawImage(s, this.X(x) - s.width / 2, this.Y(y) - s.height / 2); }
    g.restore();
  }
  /** Something that gives light by itself, also where it is pitch dark. */
  shine(x: number, y: number, r: number, a = 1, col: [number, number, number] = [255, 196, 92]): void { if (r <= 0 || a <= 0) return; const g = this.g, c = stamp(r * this.k, col); g.globalAlpha = Math.min(1, a); g.drawImage(c, this.X(x) - c.width / 2, this.Y(y) - c.height / 2); g.globalAlpha = 1; }
  /** A colour over the whole picture. */
  tint(col: string, a: number): void { if (a <= 0) return; const g = this.g; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, this.w, this.h); g.globalAlpha = 1; }
  /** Darker at the edges. In the middle nothing changes. */
  frame(a = 0.7): void {
    const c = this.keep(`frame${a}`, this.w, this.h, (g, w, h) => { const y = this.tall ? h * 0.32 : h * 0.48, v = g.createRadialGradient(w / 2, y, Math.min(w, h) * 0.36, w / 2, y, Math.max(w * 0.72, h * (this.tall ? 0.44 : 0.8))); v.addColorStop(0, 'rgba(14,6,22,0)'); v.addColorStop(1, `rgba(14,6,22,${a})`); g.fillStyle = v; g.fillRect(0, 0, w, h); });
    this.g.drawImage(c, 0, 0);
  }
  /** On something tall the words stand below the picture: there the country sinks away into the dark, row by row. */
  floor(col = '#120818'): void {
    if (!this.tall) return;
    const c = this.keep(`floor${col}`, this.w, this.h, (g, w, h) => { g.fillStyle = col; const a = this.low - 20, b = this.low + 8; for (let y = a; y < b; y++) for (let x = 0; x < w; x++) if (bayer(x, y) < (y - a) / (b - a)) g.fillRect(x, y, 1, 1); g.fillRect(0, b, w, h - b); });
    this.g.drawImage(c, 0, 0);
  }
  /** Into the dark, or out of it, dot by dot. 1 is gone. */
  fade(q: number, col = '#0b0714'): void { if (q <= 0) return; this.g.fillStyle = net(this.g, q, col); this.g.fillRect(0, 0, this.w, this.h); }
  /** A fire with a light of its own. Its foot is at x, y. */
  fire(x: number, y: number, size: number, pale = false): void { flame(this.g, this.X(x), this.Y(y), (size * this.k) / 1.6, this.t, pale); }
  flicker(p = 0): number { return [0, 1, 0, 2, 1, 0, 2, 1][((Math.floor(this.t * 7 + p) % 8) + 8) % 8] / 2; }

  // -------------------------------------------------------------- what moves by itself
  /** A ring of dots. `q` is how much of it has already faded. */
  ring(x: number, y: number, r: number, q = 0, col = '#ffe99c', thick = 1, flat = 1): void {
    if (r <= 0 || q >= 1) return;
    const g = this.g, X = this.X(x), Y = this.Y(y), R = r * this.k, n = Math.round(R * 6.6); g.fillStyle = col;
    for (let i = 0; i < n; i++) { if (bayer(i, i >> 2) < q) continue; const a = (i / n) * 6.2832; g.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * flat), thick, thick); }
  }
  embers(n = 26, col: readonly string[] = ['#ffe9a0', '#ff9a3c', '#c9482c'], fast = 1): void { const g = this.g; for (let i = 0; i < n; i++) { const q = (this.t * fast * (0.12 + (i % 5) * 0.03) + i * 0.37) % 1; g.fillStyle = col[Math.min(col.length - 1, Math.floor(q * col.length))]; g.fillRect(Math.round(((((i * 53 - this.camx * this.k * 0.7) % this.w) + this.w) % this.w) + Math.sin(q * 8 + i) * 6), Math.round(this.low - q * this.low), i % 5 ? 1 : 2, 1); } }
  /** Sparks from one spot. */
  sparks(x: number, y: number, n = 14, wide = 8, high = 40, col: readonly string[] = ['#ffe9a0', '#ff9a3c', '#c9482c']): void { const g = this.g, X = this.X(x), Y = this.Y(y); for (let i = 0; i < n; i++) { const q = (this.t * (0.2 + (i % 4) * 0.05) + i * 0.27) % 1; g.fillStyle = col[Math.min(col.length - 1, Math.floor(q * col.length))]; g.fillRect(Math.round(X + (((i * 5) % 9) / 4 - 1) * wide * 0.4 * this.k + Math.sin(q * 7 + i) * (2 + q * wide * this.k * 0.7)), Math.round(Y - q * high * this.k), 1, 1); } }
  rain(n = 90, a = 0.5): void {
    const g = this.g, h = this.tall ? this.low + 30 : this.h, wide = this.w + 20, slip = this.camx * this.k; g.fillStyle = `rgba(200,225,255,${a})`;
    for (let i = 0; i < n; i++) { const q = (this.t * (1.7 + (i % 5) * 0.09) + scatter(i, 7)) % 1; g.fillRect(Math.round((((scatter(i, 3) * wide - q * 18 - slip) % wide) + wide) % wide) - 10, Math.round(q * h), 1, i % 3 ? 4 : 6); }
    for (let i = 0; i < n / 4; i++) { const q = (this.t * 2.2 + scatter(i, 11)) % 1; if (q > 0.35) continue; const x = Math.round((((scatter(i, 5) * wide - slip) % wide) + wide) % wide) - 10, y = this.base + 2 + ((i * 13) % 14); g.fillRect(x - 1 - Math.round(q * 6), y, 1, 1); g.fillRect(x + 1 + Math.round(q * 6), y, 1, 1); }
  }
  /** Leaves, ash or snow, coming down. */
  drift(n: number, col: readonly string[], fall = 0.09, sway = 10): void { const g = this.g, h = this.low + 20; for (let i = 0; i < n; i++) { const q = (this.t * (fall + (i % 4) * fall * 0.3) + i * 0.317) % 1; g.fillStyle = col[i % col.length]; g.fillRect(Math.round((((i * 47 + Math.sin(q * 9 + i) * sway - q * 14 - this.camx * this.k * 0.9) % this.w) + this.w) % this.w), Math.round(q * h), i % 4 ? 1 : 2, 1); } }
  stars(n = 40): void { const g = this.g, r = seeded(17); for (let i = 0; i < n; i++) { const x = Math.floor(r() * this.w), y = Math.floor(r() * this.base * 0.62), q = Math.sin(this.t * (0.8 + r()) + i); g.fillStyle = q > 0.7 ? '#ffffff' : '#a9b7e8'; g.fillRect(x, y, 1, 1); } }
  /** Eyes that look out of the dark. */
  eyes(list: readonly [x: number, y: number, col: string][]): void { const g = this.g; list.forEach(([x, y, c], i) => { if ((this.t * 0.7 + i * 1.7) % 3.1 < 0.1) return; g.fillStyle = c; const X = this.X(x), Y = this.Y(y), s = Math.max(1, Math.round(this.k * 0.8)); g.fillRect(X, Y, s + 1, s); g.fillRect(X + s * 3 + 1, Y, s + 1, s); }); }
  /** What somebody thinks, over their head. */
  mark(kind: keyof typeof MARK, x: number, y: number, col = '#fff1d2'): void {
    const m = MARK[kind], g = this.g, z = Math.max(1, Math.round(this.k * 1.06)), w = m[0].length, X = this.X(x) - Math.round((w * z) / 2), Y = this.Y(y) - m.length * z;
    for (const [dx, dy, c] of [[-1, 0, '#1b0b26'], [1, 0, '#1b0b26'], [0, -1, '#1b0b26'], [0, 1, '#1b0b26'], [0, 0, col]] as const) { g.fillStyle = c; m.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] === '#') g.fillRect(X + i * z + dx, Y + j * z + dy, z, z); }); }
  }
  /** The picture shakes, unless somebody asked for quiet. Give the rest of the shot as `draw`. */
  shake(a: number, draw: () => void): void { if (this.calm || a <= 0.2) return draw(); const g = this.g; g.save(); g.translate(Math.round(Math.sin(this.t * 71) * a), Math.round(Math.cos(this.t * 57) * a * 0.7)); draw(); g.restore(); }
}
const MARK = {
  '!': ['##', '##', '##', '##', '..', '##'],
  '?': ['###.', '...#', '..#.', '.#..', '....', '.#..'],
  '...': ['#..#..#'],
  note: ['..##', '..#.#', '..#..', '###..', '###..', '.#...'],
  drop: ['.#.', '.#.', '###', '###', '.#.'],
  zzz: ['###', '..#', '.#.', '#..', '###'],
} as const;
