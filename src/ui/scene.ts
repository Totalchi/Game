import { TRAIT } from '../core/data';
import { INTENT, REACTION, type El, type Ward } from '../core/data';
import { RULES, type Ev, type Fight, type Unit } from '../core/fight';
import { fmt } from '../core/num';
import { isRegalia, type RegaliaId } from '../core/regalia';
import { bodyOf, FOOT, flash, frameAt } from './creatures';
import { FLAIR, drawBit, drawBlow, drawCut, drift, fling, type Bit } from './regalfx';
import { TILE, land } from './world';
import { EL_COLOR, glyphPath } from './theme';

export interface Num { x: number; y: number; vx: number; t: number; text: string; size: number; color: string; life: number }
interface Blow { x: number; y: number; floor: number; t: number; id: RegaliaId; k: number }
interface Ring { x: number; y: number; t: number; color: string; r: number }
interface Slash { x: number; y: number; t: number; color: string; a: number; big: boolean }
/** A creature on stage. The rules decide what happens at once; an actor shows it over time. */
export interface Actor {
  u: Unit;
  x: number;
  y: number;
  hp: number;
  trail: number;
  hit: number;
  kick: number;
  lunge: number;
  toX: number;
  toY: number;
  hop: number;
  dead: number;
  size: number;
  /** From its feet to the top of its head, in scene pixels. */
  tall: number;
  wide: number;
}

const FONT = '"Baloo 2", system-ui, sans-serif';
const easeOut = (t: number): number => 1 - (1 - t) ** 3;
const SIZE = [1, 1.18, 1.5];

/** Draws a battle. Backdrop and sprites go to a small canvas that is scaled up in whole steps; bars, light and numbers go on top at full resolution. */
export class Scene {
  protected g: CanvasRenderingContext2D;
  protected low: HTMLCanvasElement;
  protected lg: CanvasRenderingContext2D;
  protected W = 180;
  protected H = 180;
  protected z = 4;
  protected dpr = 1;
  protected t = 0;
  protected scroll = 0;
  protected walk = 0;
  protected actors: Actor[] = [];
  protected nums: Num[] = [];
  protected bits: Bit[] = [];
  protected rings: Ring[] = [];
  protected slashes: Slash[] = [];
  protected blows: Blow[] = [];
  private readonly glows = new Map<string, HTMLCanvasElement>();
  protected cut: { u: Unit; id: RegaliaId; t: number } | null = null;
  /** True while an ultimate lands: regalia strike bigger then. */
  grand = false;
  protected shake = 0;
  private freeze = 0;
  protected white = 0;
  /** How far the water of the Sunken King has come in, 0 to 1. */
  private water = 0;
  private dark = 0;
  private darkTo = 0;
  protected id = 'cinder';
  protected f: Fight | null = null;
  shakeOn = true;
  /** uid of the foe the player aims at, and of the creature about to act. */
  target = 0;
  chosen = 0;
  attacker = 0;

  constructor(protected cv: HTMLCanvasElement, protected top: () => number) {
    this.g = cv.getContext('2d', { alpha: false })!;
    this.low = document.createElement('canvas');
    this.lg = this.low.getContext('2d', { alpha: false })!;
  }
  resize(): void {
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.cv.clientWidth * this.dpr)), h = Math.max(1, Math.round(this.cv.clientHeight * this.dpr));
    if (this.cv.width === w && this.cv.height === h) return;
    this.cv.width = w;
    this.cv.height = h;
    this.z = this.zoom(w, h);
    this.W = Math.ceil(w / this.z);
    this.H = Math.ceil(h / this.z);
    this.roof = (this.top() * this.dpr) / this.z + 7;
    this.low.width = this.W;
    this.low.height = this.H;
    for (const a of this.actors) { this.fit(a); [a.x, a.y] = this.spot(a.u); }
  }
  /** How many real pixels one drawn pixel takes. */
  protected zoom(w: number, h: number): number { return Math.max(1, Math.floor(Math.min(w / 150, h / 126))); }
  start(f: Fight, landId: string): void {
    this.f = f;
    this.id = landId;
    this.actors = [];
    this.nums = [];
    this.bits = [];
    this.rings = [];
    this.slashes = [];
    this.blows = [];
    this.cut = null;
    this.grand = false;
    this.dark = this.darkTo = this.water = 0;
    for (const h of f.heroes) this.enter(h, 0);
  }
  /** Lowest line covered by the buttons on top, in scene pixels. */
  protected roof = 24;
  protected get horizon(): number {
    return Math.round(this.H * 0.37);
  }
  /** Two rows on each side: the ones in front stand close to the middle, the ones behind them further out. */
  protected get rows(): [front: number, back: number] {
    const front = Math.min(44, this.W * 0.125);
    return [front, Math.min(this.W / 2 - 20, front + Math.max(32, Math.min(56, this.W * 0.225)))];
  }
  protected get floor(): [far: number, near: number] { return [this.horizon + 15, this.H - 17]; }
  protected spot(u: Unit): [number, number] {
    const f = this.f!, list = u.hero ? f.heroes : f.foes, [front, back] = this.rows, [lo, hi] = this.floor;
    const n = list.length, i = Math.max(0, list.indexOf(u));
    const q = n === 1 ? 0.62 : n === 2 ? [0.12, 0.92][i] : i / (n - 1), out = n === 1 ? (front + back) / 2 + 4 : n === 2 ? [back - 4, front + 8][i] : i % 2 ? front : back;
    return [Math.round(this.W / 2 + (u.hero ? -1 : 1) * out), Math.round(Math.min(hi, Math.max(lo + (hi - lo) * q, this.roof + this.span(u)[1] + (u.hero ? 4 : 13))))];
  }
  /** How big somebody may be, so that nobody stands in front of anybody else: whatever level, shape or clothes. */
  protected span(u: Unit): [size: number, tall: number, wide: number] {
    const n = (u.hero ? this.f!.heroes : this.f!.foes).length, [w, h] = bodyOf(u.sp, u.form, u.skin), [front, back] = this.rows, [lo, hi] = this.floor;
    const wide = n > 1 ? back - front + 10 : this.W * 0.42, high = n > 2 ? (hi - lo) * 0.74 : n > 1 ? (hi - lo) * 0.9 : this.H * 0.6, want = u.hero ? (n > 2 ? 0.88 : 1) : SIZE[u.rank];
    // Whoever has grown further still stands out a little.
    const size = Math.round(Math.min(want, (wide * (0.94 + 0.05 * u.form)) / w, (high * (0.92 + 0.05 * u.form)) / h) * 50) / 50;
    return [size, h * size, w * size];
  }
  protected body(u: Unit): [number, number] { return bodyOf(u.sp, u.form, u.skin); }
  protected fit(a: Actor): void { [a.size, a.tall, a.wide] = this.span(a.u); }
  private enter(u: Unit, from: number): Actor {
    const [x, y] = this.spot(u);
    const a: Actor = { u, x: x + from, y, hp: u.hp, trail: u.hp, hit: 0, kick: 0, lunge: 0, toX: 0, toY: 0, hop: Math.random() * 4, dead: u.hp > 0 ? 0 : 1, size: 1, tall: 40, wide: 30 };
    this.fit(a);
    this.actors.push(a);
    return a;
  }
  protected of(uid: number): Actor | undefined {
    return this.actors.find((a) => a.u.uid === uid);
  }
  /** The unit under a finger, with a generous margin. */
  pick(cx: number, cy: number): Unit | null {
    const r = this.cv.getBoundingClientRect();
    const x = ((cx - r.left) * this.dpr) / this.z, y = ((cy - r.top) * this.dpr) / this.z;
    let best: Unit | null = null, top = 34;
    for (const a of this.actors) {
      if (a.u.hp <= 0) continue;
      const d = Math.hypot(x - a.x, (y - (a.y - 18)) * 0.8);
      if (d < top) { top = d; best = a.u; }
    }
    return best;
  }
  /** Where the middle of somebody is on the screen. */
  where(uid: number): [number, number] | null {
    const a = this.of(uid), r = this.cv.getBoundingClientRect(), k = this.z / this.dpr;
    return a ? [r.left + a.x * k, r.top + (a.y - a.tall * 0.48) * k] : null;
  }
  stop(s: number): void {
    this.freeze = Math.max(this.freeze, s);
  }
  /** Whether whoever is about to act stands in a light. */
  protected readonly halo: boolean = true;
  /** Whoever the mouse is on. */
  hover = 0;
  dim(on: boolean): void {
    this.darkTo = on ? 1 : 0;
  }
  /** The entrance before an ultimate. Says whether this creature has one. */
  entrance(uid: number): boolean {
    const u = this.of(uid)?.u;
    if (!u || !isRegalia(u.skin) || !this.shakeOn) return false;
    this.cut = { u, id: u.skin, t: 0 };
    return true;
  }
  lungeAt(from: number, to: number): void {
    const a = this.of(from), b = this.of(to);
    if (!a) return;
    a.lunge = 1;
    const dir = a.u.hero ? 1 : -1;
    a.toX = b && b !== a ? b.x - a.x - dir * 26 : dir * 8;
    a.toY = b && b !== a ? (b.y - a.y) * 0.8 : 0;
  }

  react(e: Ev): void {
    switch (e.k) {
      case 'wave':
        this.actors = this.actors.filter((a) => a.u.hero || a.dead > 0);
        for (const u of this.f!.foes) this.enter(u, 90 + Math.random() * 20);
        break;
      case 'summon': {
        const u = this.f!.unit(e.u);
        if (u) { const a = this.enter(u, 60); this.rings.push({ x: a.x - 60, y: a.y - 16, t: 0, color: EL_COLOR[u.el], r: 34 }); }
        break;
      }
      case 'hit': {
        const a = this.of(e.u);
        if (!a) break;
        const foe = !a.u.hero, p = e.grade === 'perfect', w = foe ? (p ? 1.5 : e.grade === 'good' ? 1.15 : 0.9) : 1.2;
        a.hit = 0.16;
        a.kick = (foe ? 1 : -1) * 7 * w;
        const y = a.y - 22 * a.size;
        this.slashes.push({ x: a.x, y, t: 0, color: EL_COLOR[e.el], a: Math.random() * 1.2 - 0.6 + (foe ? 0 : Math.PI), big: p });
        this.burst(a.x, y, p ? 16 : 8, EL_COLOR[e.el], p ? 110 : 70);
        if (p) this.burst(a.x, y, 8, '#fff6c4', 130);
        const by = this.of(e.from)?.u.skin;
        if (foe && isRegalia(by)) {
          const k = (this.grand ? 1.5 : p ? 1.05 : e.grade === 'good' ? 0.75 : 0.5) * Math.min(1.25, a.size);
          if (this.blows.length < 8) this.blows.push({ x: a.x, y, floor: a.y + 1, t: 0, id: by, k });
          if (this.bits.length < 220) this.bits.push(...fling(by, a.x, y, Math.round(12 * k), 90 * k));
        }
        const heavy = Math.min(1, e.dmg / a.u.max / 0.3);
        this.num(a.x + (Math.random() - 0.5) * 14, a.y - 40 * a.size, fmt(Math.max(1, e.dmg)), (foe ? 9 : 8) * w + heavy * 5, foe ? (e.weak ? '#ffe14f' : '#ffffff') : '#ff8d8d');
        if (foe && this.f!.law === 'bell' && a.u.law && e.el !== 'hollow') this.rings.push({ x: a.x, y: a.y - 30, t: 0, color: EL_COLOR[e.el], r: 70 }, { x: a.x, y: a.y - 30, t: -0.18, color: EL_COLOR[e.el], r: 52 });
        if (e.weak) this.num(a.x, a.y - 40 * a.size - 11, 'Weak!', 6.5, '#ffe14f');
        if (e.shielded) this.rings.push({ x: a.x, y, t: 0, color: '#9fe4ff', r: 20 });
        this.shake = Math.max(this.shake, (foe ? 2.5 : 4) * w + heavy * 4);
        this.stop(p ? 0.09 : 0.05);
        break;
      }
      case 'block': {
        const a = this.of(e.u);
        if (!a) break;
        if (e.grade === 'perfect') { this.rings.push({ x: a.x + 8, y: a.y - 20, t: 0, color: '#fff3b0', r: 34 }); this.burst(a.x + 12, a.y - 20, 14, EL_COLOR[e.el], 90); this.num(a.x, a.y - 44, 'Blocked!', 7.5, '#fff07a'); }
        else if (e.grade === 'good') this.rings.push({ x: a.x + 8, y: a.y - 20, t: 0, color: EL_COLOR[e.el], r: 22 });
        break;
      }
      case 'counter': {
        const a = this.of(e.u);
        if (!a) break;
        this.lungeAt(e.from, e.u);
        a.hit = 0.18;
        a.kick = 9;
        this.num(a.x, a.y - 42 * a.size, fmt(Math.max(1, e.dmg)), 13, '#7df0ff');
        this.slashes.push({ x: a.x, y: a.y - 22 * a.size, t: 0, color: '#bff6ff', a: 0.3, big: true });
        this.shake = Math.max(this.shake, 5);
        this.stop(0.08);
        break;
      }
      case 'react': {
        const a = this.of(e.u);
        if (!a) break;
        const r = REACTION[e.r];
        this.num(a.x, a.y - 54 * a.size, r.name + '!', 13, r.color, 1.15);
        this.rings.push({ x: a.x, y: a.y - 20, t: 0, color: r.color, r: 60 }, { x: a.x, y: a.y - 20, t: -0.12, color: '#ffffff', r: 42 });
        this.burst(a.x, a.y - 22, 26, r.color, 150);
        this.shake = Math.max(this.shake, 7);
        this.white = Math.max(this.white, 0.22);
        this.stop(0.1);
        break;
      }
      case 'break': {
        const a = this.of(e.u);
        if (!a) break;
        this.num(a.x, a.y - 56 * a.size, 'BREAK!', 16, '#ffffff', 1.3);
        for (let i = 0; i < 22; i++) this.bits.push({ x: a.x + (Math.random() - 0.5) * 24, y: a.y - 20 - Math.random() * 20, vx: (Math.random() - 0.5) * 190, vy: -60 - Math.random() * 120, t: 0, life: 0.7, size: 2 + Math.random() * 3, color: i % 2 ? '#dfe9ff' : '#8fa3d8', g: 420 });
        this.shake = 9;
        this.white = 0.35;
        this.stop(0.16);
        break;
      }
      case 'tick': {
        const a = this.of(e.u);
        if (!a) break;
        a.hit = 0.1;
        this.num(a.x + 6, a.y - 36 * a.size, fmt(Math.max(1, e.dmg)), 7, e.why === 'burn' ? '#ff9a5c' : e.why === 'shock' ? '#9fe4ff' : e.why === 'spikes' ? '#ff8d8d' : '#ffd86b');
        this.burst(a.x, a.y - 16, 6, e.why === 'burn' ? '#ff9a3c' : '#ffe98a', 50);
        if (e.why === 'tower') { this.slashes.push({ x: a.x, y: a.y - 22, t: 0, color: '#ffd86b', a: 0.9, big: true }); this.shake = 4; }
        break;
      }
      case 'heal': {
        const a = this.of(e.u);
        if (a) { this.num(a.x, a.y - 38, '+' + fmt(e.v), 8, '#9ff0a0'); for (let i = 0; i < 8; i++) this.bits.push({ x: a.x + (Math.random() - 0.5) * 26, y: a.y - 4, vx: 0, vy: -30 - Math.random() * 40, t: 0, life: 0.7, size: 1.8, color: '#9ff0a0', g: 0 }); }
        break;
      }
      case 'shield': {
        const a = this.of(e.u);
        if (a) this.rings.push({ x: a.x, y: a.y - 18, t: 0, color: '#9fe4ff', r: 24 });
        break;
      }
      case 'faint': {
        const a = this.of(e.u);
        if (!a) break;
        a.dead = Math.max(a.dead, 0.001);
        this.burst(a.x, a.y - 18, a.u.rank ? 36 : 16, a.u.hero ? '#cdb8c9' : '#c9b2ff', a.u.rank ? 150 : 90);
        if (a.u.rank === 2) { this.shake = 12; this.white = 0.7; this.rings.push({ x: a.x, y: a.y - 24, t: 0, color: '#fff', r: 130 }); this.stop(0.25); }
        break;
      }
      case 'bind': {
        const a = this.of(e.u);
        if (!a) break;
        for (const c of ['#ffffff', '#9ff0d8', EL_COLOR[a.u.el]]) this.rings.push({ x: a.x, y: a.y - 20, t: c === '#ffffff' ? 0 : -0.15, color: c, r: e.ok ? 70 : 30 });
        this.num(a.x, a.y - 50, e.ok ? 'BOUND!' : e.left ? 'Broke free!' : 'Slipped away', e.ok ? 16 : 9.5, e.ok ? '#9ff0d8' : '#ffffff', 1.4);
        if (e.ok) { a.dead = 0.001; this.burst(a.x, a.y - 20, 40, '#9ff0d8', 150); this.white = 0.3; }
        this.shake = e.ok ? 6 : 3;
        break;
      }
      case 'flee': {
        const a = this.of(e.u);
        if (a) { a.dead = Math.max(a.dead, 0.001); this.num(a.x, a.y - 44, 'It slipped away', 8.5, '#dfe9ff', 1.2); }
        break;
      }
      case 'survive': {
        const a = this.of(e.u);
        if (a) this.num(a.x, a.y - 50, 'Holds on!', 9, '#ffd86b', 1.2);
        break;
      }
      case 'say': {
        const a = this.of(e.u);
        if (a) { this.num(a.x, a.y - 48 * a.size, e.text, 9.5, e.color, 1.2); this.rings.push({ x: a.x, y: a.y - 20, t: 0, color: e.color, r: 34 }); }
        break;
      }
      case 'skip': {
        const a = this.of(e.u);
        if (a) this.num(a.x, a.y - 40 * a.size, 'Stunned', 8, '#dfe9ff');
        break;
      }
      default:
        break;
    }
  }
  private num(x: number, y: number, text: string, size: number, color: string, life = 0.85): void {
    if (this.nums.length > 26) this.nums.shift();
    this.nums.push({ x, y, vx: (Math.random() - 0.5) * 12, t: 0, text, size, color, life });
  }
  private burst(x: number, y: number, n: number, color: string, speed: number): void {
    if (this.bits.length > 240) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (0.3 + Math.random() * 0.7);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, life: 0.3 + Math.random() * 0.35, size: 1 + Math.random() * 2, color, g: 150 });
    }
  }

  frame(real: number): void {
    if (!this.f) return;
    this.freeze -= real;
    const dt = this.freeze > 0 ? real * 0.06 : real;
    this.t += dt;
    this.shake = Math.max(0, this.shake - real * 24);
    this.white = Math.max(0, this.white - real * 2.6);
    this.dark += (this.darkTo - this.dark) * Math.min(1, real * 9);
    this.water += ((this.f.flood ? 1 : 0) - this.water) * Math.min(1, real * 2.4);
    let coming = 0;
    for (const a of this.actors) {
      const [tx, ty] = this.spot(a.u);
      if (a.u.hp > 0 || a.u.hero) {
        const k = Math.min(1, dt * 7);
        if (!a.u.hero) coming = Math.max(coming, a.x - tx);
        a.x += (tx - a.x) * k;
        a.y += (ty - a.y) * k;
      }
      a.hit = Math.max(0, a.hit - dt);
      a.kick *= Math.max(0, 1 - dt * 12);
      a.lunge = Math.max(0, a.lunge - dt * 3.4);
      a.hp += (a.u.hp - a.hp) * Math.min(1, dt * 18);
      a.trail += (a.u.hp - a.trail) * Math.min(1, dt * 3.2);
      if (a.dead > 0 && a.u.hp <= 0) a.dead = Math.min(1, a.dead + dt * 2);
      else if (a.u.hp > 0) a.dead = 0;
    }
    this.actors = this.actors.filter((a) => a.u.hero || a.dead < 1);
    this.walk += ((coming > 14 ? 1 : 0) - this.walk) * Math.min(1, dt * 9);
    this.scroll += this.walk * dt * 90;
    this.actors.sort((a, b) => a.y - b.y);
    this.draw();
    const z = this.z, sh = this.shakeOn ? this.shake : 0;
    this.show(dt, Math.round((Math.random() - 0.5) * sh * z * 0.6), Math.round((Math.random() - 0.5) * sh * z * 0.6));
  }
  /** Puts the small picture on the screen, with the light, the bars and the numbers over it. */
  protected show(dt: number, ox: number, oy: number): void {
    const g = this.g, z = this.z;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.low, ox, oy, this.W * z, this.H * z);
    g.setTransform(z, 0, 0, z, ox, oy);
    this.light();
    this.plates();
    this.flashes(dt);
    this.numbers(dt);
    this.cutIn(dt);
    if (this.white > 0 && this.shakeOn) { g.globalAlpha = Math.min(0.6, this.white); g.fillStyle = '#fff'; g.fillRect(-9, -9, this.W + 18, this.H + 18); g.globalAlpha = 1; }
  }

  /** The land behind them, and the ground they stand on. */
  protected backdrop(): void {
    const l = land(this.id), g = this.lg, W = this.W, gy = this.horizon, top = gy - 100;
    g.fillStyle = l.theme.sky[0];
    g.fillRect(0, 0, W, Math.max(0, top) + 1);
    const sw = Math.max(W, 230);
    g.drawImage(l.sky, 0, 0, l.sky.width, l.sky.height, Math.round((W - sw) / 2), top, sw, l.sky.height);
    l.layers.forEach((c, k) => { for (let q = Math.floor(-((this.scroll * [0.12, 0.28, 0.55][k]) % TILE)); q < W; q += TILE) g.drawImage(c, q, top); });
    // The ground is stretched away from the horizon so three rows of fighters have room to stand.
    const room = this.H - gy;
    for (let q = Math.floor(-(this.scroll % TILE)); q < W; q += TILE) g.drawImage(l.ground, 0, 0, TILE, 60, q, gy, TILE, Math.max(60, Math.round(room * 1.25)));
  }
  /** On the ground under somebody. */
  protected feet(_a: Actor, _x: number, _y: number): void { /* nothing on a small screen */ }
  /** What stands between them and you. */
  protected close(): void { /* nothing on a small screen */ }
  protected draw(): void {
    const g = this.lg, W = this.W, gy = this.horizon;
    g.imageSmoothingEnabled = false;
    this.backdrop();
    if (this.dark > 0.02) { g.fillStyle = `rgba(18,6,28,${this.dark * 0.62})`; g.fillRect(0, 0, W, this.H); }
    const fr = Math.floor(this.t * 5.2);
    for (const a of this.actors) {
      const u = a.u;
      if (u.hero && a.dead >= 1) continue;
      let img = frameAt(u.sp, u.form, u.skin, a.size, u.broken === 2 ? 0 : fr + u.uid);
      if (a.hit > 0.07) img = flash(img);
      const lu = Math.sin(Math.min(1, a.lunge) * Math.PI), walkHop = u.hero ? this.walk * Math.abs(Math.sin(this.t * 11 + a.hop)) * 4 : 0;
      const x = Math.round(a.x + a.kick + lu * a.toX), y = Math.round(a.y + lu * a.toY - lu * 6);
      g.fillStyle = 'rgba(20,8,30,0.34)';
      g.beginPath();
      g.ellipse(x, y, 13 * a.size, 3.4 * a.size, 0, 0, 6.3);
      g.fill();
      this.feet(a, x, y);
      g.save();
      g.translate(x, y + FOOT - walkHop);
      if (!u.hero) g.scale(-1, 1);
      if (u.broken === 2) g.rotate(0.12);
      if (a.dead > 0) {
        g.globalAlpha = 1 - a.dead;
        for (let q = 0; q < img.height; q += 2) g.drawImage(img, 0, q, img.width, 2, Math.round(-img.width / 2 + Math.sin(q * 2.3) * a.dead * 26), q - img.height - a.dead * 14, img.width, 2);
      } else g.drawImage(img, -Math.round(img.width / 2), -img.height);
      g.restore();
    }
    this.close();
    if (this.water > 0.02) {
      // In front of everyone, in steps of whole pixels like the rest of the picture.
      const y = Math.round(this.H - this.water * (this.H - gy) * 0.62);
      g.fillStyle = 'rgba(46,142,190,0.42)';
      g.fillRect(0, y, W, this.H - y);
      g.fillStyle = '#c9f4ff';
      for (let x = 0; x < W; x += 4) g.fillRect(x, y + Math.round(Math.sin(x * 0.13 + this.t * 2.2) * 1.6), 4, 1);
      g.fillStyle = 'rgba(201,244,255,0.35)';
      for (let i = 0; i < 9; i++) g.fillRect((i * 53 + Math.floor(this.t * 14)) % (W + 20) - 20, y + 8 + ((i * 29) % Math.max(9, this.H - y - 10)), 14, 1);
    }
  }
  /** What the law of the boss looks like. */
  private law(): void {
    const f = this.f!, law = f.law, b = f.judge && this.of(f.judge.uid);
    if (!law || !b) return;
    const g = this.g, at = (id: number): Actor | undefined => { const a = this.of(id); return a && a.u.hp > 0 ? a : undefined; };
    if (law === 'stoke' && b.u.count) {
      this.glow(b.x, b.y - 26, 40 + b.u.count * 5, '#ff7a2c', 0.18 + b.u.count * 0.07);
      if (this.bits.length < 200 && Math.random() < b.u.count * 0.05) this.bits.push({ x: b.x + (Math.random() - 0.5) * 60, y: b.y - 8 - Math.random() * 40, vx: 0, vy: -36, t: 0, life: 0.8, size: 2.4, color: '#ffb13d', g: -30 });
    }
    if (law === 'wind') {
      const a = at(f.wind);
      if (a) { this.glow(a.x, a.y - 18, 32, '#bff6ff', 0.4); if (this.bits.length < 200 && Math.random() < 0.3) this.bits.push({ x: a.x - 34, y: a.y - 4 - Math.random() * 38, vx: 130, vy: -6, t: 0, life: 0.45, size: 1.6, color: '#e6fbff', g: 0 }); }
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 7; i++) { g.globalAlpha = 0.16 + (i % 3) * 0.06; g.fillRect((i * 61 + this.t * (120 + i * 17)) % (this.W + 60) - 40, this.roof + ((i * 37) % Math.max(20, this.H - this.roof - 20)), 22 + (i % 3) * 8, 0.9); }
      g.globalAlpha = 1;
    }
    if (law === 'regrow' && !f.sealed && this.bits.length < 200 && Math.random() < 0.1) this.bits.push({ x: b.x + (Math.random() - 0.5) * 50, y: b.y - Math.random() * 12, vx: 0, vy: -16, t: 0, life: 1, size: 2, color: '#8fe08a', g: 0 });
  }
  /** Rings and threads on the ground, under the health bars. */
  protected lawLines(): void {
    const f = this.f!, law = f.law, b = f.judge && this.of(f.judge.uid);
    if (!law || !b) return;
    const g = this.g, ring = (a: Actor, c: string, k = 1): void => { g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.ellipse(a.x, a.y, 20 * a.size * k, 6 * a.size * k, 0, 0, 6.3); g.stroke(); };
    if (law === 'duel') { const a = this.of(f.rival); if (a && a.u.hp > 0) { ring(a, '#ffd86b'); ring(b, '#ffd86b', 1.1); } }
    if (law === 'choir') for (const x of f.up) {
      const a = this.of(x.uid);
      if (!a || a === b) continue;
      g.strokeStyle = '#e9d8ff'; g.lineWidth = 1.2; g.globalAlpha = 0.5 + 0.3 * Math.sin(this.t * 5);
      g.beginPath(); g.moveTo(a.x, a.y - 20); g.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 48, b.x, b.y - 24); g.stroke(); g.globalAlpha = 1;
    }
    if (law === 'thorns') {
      g.fillStyle = '#d8485a';
      for (let i = -3; i <= 3; i++) { const x = b.x + i * 9, h = 7 + (i % 2 ? 3 : 0) + Math.sin(this.t * 6 + i); g.beginPath(); g.moveTo(x - 2.4, b.y + 1); g.lineTo(x, b.y + 1 - h); g.lineTo(x + 2.4, b.y + 1); g.fill(); }
    }
  }
  protected light(): void {
    const g = this.g, th = land(this.id).theme;
    g.globalCompositeOperation = 'lighter';
    if (th.sun) this.glow(th.sun.x * this.W, this.horizon - 100 + th.sun.y, 74, th.sky[3], 0.24);
    for (const a of this.actors) {
      if (a.dead) continue;
      if (a.u.stray) { this.glow(a.x, a.y - 18, 40 + 4 * Math.sin(this.t * 4), '#7df0d0', a.u.broken ? 0.75 : 0.42); if (Math.random() < 0.12) this.bits.push({ x: a.x + (Math.random() - 0.5) * 26, y: a.y - Math.random() * 34, vx: 0, vy: -14, t: 0, life: 0.8, size: 1.6, color: '#c9fff0', g: 0 }); }
      if (isRegalia(a.u.skin)) { this.glow(a.x, a.y - 18, 34, FLAIR[a.u.skin].glow, 0.3); if (this.bits.length < 200 && Math.random() < 0.07) this.bits.push(drift(a.u.skin, a.x, a.y, a.size)); }
      if (a.u.uid === this.chosen && this.halo) this.glow(a.x, a.y - 14, 34, '#ffe9a0', 0.4 + 0.1 * Math.sin(this.t * 6));
      if (a.u.hero && a.u.spirit >= 100) this.glow(a.x, a.y - 18, 30, EL_COLOR[a.u.el], 0.5 + 0.2 * Math.sin(this.t * 9));
      if (a.u.intent === 'nova') this.glow(a.x, a.y - 24, 54 + 6 * Math.sin(this.t * 12), '#ff5a7a', 0.6);
      if (a.u.uid === this.attacker) this.glow(a.x, a.y - 20, 40, '#ff8a8a', 0.55);
      if (a.u.st.burn > 0 && Math.random() < 0.18) this.bits.push({ x: a.x + (Math.random() - 0.5) * 20, y: a.y - 6 - Math.random() * 20, vx: 0, vy: -30, t: 0, life: 0.5, size: 2, color: '#ff9a3c', g: -40 });
    }
    this.law();
    g.fillStyle = th.mote;
    for (let i = 0; i < 14; i++) {
      const x = (i * 47.3 + this.t * (5 + (i % 4) * 3)) % this.W, y = (((i * 31.7 - this.t * (4 + (i % 5) * 2.2)) % this.H) + this.H) % this.H;
      g.globalAlpha = 0.28 + 0.24 * Math.sin(this.t * 2 + i * 1.7);
      g.fillRect(x, y, 1.1, 1.1);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  private glow(x: number, y: number, r: number, color: string, a: number): void {
    // Painted once per colour: a fresh gradient every frame is what slows a phone down.
    let c = this.glows.get(color);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = 64;
      const q = c.getContext('2d')!, gr = q.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, color);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = gr;
      q.fillRect(0, 0, 64, 64);
      this.glows.set(color, c);
    }
    this.g.globalAlpha = Math.max(0, Math.min(1, a));
    this.g.drawImage(c, x - r, y - r, r * 2, r * 2);
    this.g.globalAlpha = 1;
  }
  private disc(x: number, y: number, r: number, el: El): void {
    const g = this.g;
    g.fillStyle = '#24132b';
    g.beginPath(); g.arc(x, y, r + 0.7, 0, 6.3); g.fill();
    g.fillStyle = EL_COLOR[el];
    g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
    const s = (r * 1.35) / 24;
    g.save();
    g.translate(x - 12 * s, y - 12 * s);
    g.scale(s, s);
    g.fillStyle = '#fff';
    g.fill(glyphPath(el), 'evenodd');
    g.restore();
  }
  private pill(x: number, y: number, w: number, h: number, color: string): void {
    const g = this.g;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y, w, h, h / 2);
    g.fill();
  }

  /** Health, guard, weaknesses and what each Wraith is about to do. */
  protected plates(): void {
    const g = this.g, f = this.f!;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const planning = f.phase === 'player';
    this.lawLines();
    const incoming = new Map<number, Ward[]>();
    if (planning) for (const w of f.up) {
      if (!w.intent || w.broken === 2) continue;
      const d = INTENT[w.intent], one = f.aimOf(w);
      for (const h of d.all && d.hits ? f.live : one ? [one] : []) incoming.set(h.uid, [...(incoming.get(h.uid) ?? []), w.wards[0]]);
    }
    for (const a of this.actors) {
      const u = a.u;
      if (a.dead || u.hp <= 0) continue;
      const w = u.hero ? 30 : u.rank === 2 ? 58 : 34, x = Math.max(3, Math.min(this.W - w - 3, a.x - w / 2)), y = a.y + 3.5;
      if (u.uid === this.target && planning) {
        g.strokeStyle = '#fff';
        g.lineWidth = 1.3;
        g.setLineDash([5, 3.5]);
        g.lineDashOffset = -this.t * 8;
        g.beginPath(); g.ellipse(a.x, a.y, 18 * a.size, 5.4 * a.size, 0, 0, 6.3); g.stroke();
        g.setLineDash([]);
      }
      this.pill(x - 1, y - 1, w + 2, 5.4, '#24132b');
      if (a.trail > a.hp) this.pill(x, y, Math.max(3.4, (w * Math.min(u.max, a.trail)) / u.max), 3.4, '#fff1c9');
      this.pill(x, y, Math.max(3.4, (w * a.hp) / u.max), 3.4, u.hero ? '#5fd07a' : '#ff5d5d');
      if (u.hero && planning) {
        // The part of its health that is at stake if every coming ward is missed.
        const cost = Math.min(a.hp, f.forecast(u)), px = (w * cost) / u.max;
        if (px > 0.6) { g.globalAlpha = (cost >= a.hp ? 0.8 : 0.6) + 0.2 * Math.sin(this.t * 5); this.pill(x + Math.max(0, (w * a.hp) / u.max - px), y, Math.max(1.6, px), 3.4, cost >= a.hp ? '#ff4d4d' : '#ffb13d'); g.globalAlpha = 1; }
      }
      if (u.shield > 0) this.pill(x, y, Math.max(3.4, w * Math.min(1, u.shield / u.max)), 1.6, '#bfeaff');
      // Whatever it wears, this is what it is made of.
      if (u.hero) this.disc(x - 2.4, y + 1.7, 3.3, u.el);
      let sx = x;
      if (!u.hero) {
        const gw = Math.min(5, (w - 13) / u.guardMax);
        for (let i = 0; i < u.guardMax; i++) {
          const px = x + i * gw + 2, py = y + 7.6;
          g.fillStyle = u.broken === 2 ? '#6d5a78' : i < u.guard ? '#dfe9ff' : 'rgba(36,19,43,.75)';
          g.beginPath(); g.moveTo(px, py - 2.5); g.lineTo(px + 1.9, py); g.lineTo(px, py + 2.5); g.lineTo(px - 1.9, py); g.fill();
        }
        // What it fears stands to the right of its guard.
        u.fears.forEach((el, i) => this.disc(x + w - 2 - i * 7.4, y + 8.4, 3.1, el));
        if (u.stray || u.trait) {
          const q = u.trait ? TRAIT[u.trait] : { name: 'Stray', color: '#9ff0d8' }, off = !!u.trait && (u.broken > 0 || u.bare > 0);
          g.font = `800 5.4px ${FONT}`;
          g.textAlign = 'left';
          const tw = g.measureText(q.name).width + 6, tx = Math.min(this.W - tw - 2, x - 1);
          this.pill(tx, y + 12.2, tw, 7.4, '#24132b');
          g.fillStyle = off ? '#8d7d98' : q.color;
          g.fillText(q.name, tx + 3, y + 16.3);
          if (off) g.fillRect(tx + 2, y + 15.6, tw - 4, 0.7);
        }
        sx = a.x + 15 * a.size;
      } else sx = x + w + 4;
      let sy = a.y - 6;
      for (const [k, c, t] of [['burn', '#ff7a3c', '♨'], ['weak', '#8f7bd6', '↓'], ['expose', '#e0508a', '◎'], ['regen', '#4fc26b', '+'], ['taunt', '#e5a72c', '!']] as const) {
        if (u.st[k] <= 0) continue;
        this.pill(sx, sy - 3.4, 6.8, 6.8, '#24132b');
        this.pill(sx + 0.6, sy - 2.8, 5.6, 5.6, c);
        g.fillStyle = '#fff';
        g.font = `800 5px ${FONT}`;
        g.textAlign = 'center';
        g.fillText(t, sx + 3.4, sy + 0.4);
        sy -= 7.4;
      }
      const head = a.y - a.tall - (u.hero ? 3 : 7);
      if (u.mark) this.disc(a.x - 21 * a.size, a.y - 15 * a.size + Math.sin(this.t * 4) * 1.5, 4.6, u.mark);
      if (u.hero) {
        const inc = incoming.get(u.uid);
        const side = !!inc && this.taken(a, a.x - 7, a.x + 7, head - 7, head + 8);
        if (inc) inc.forEach((el, i) => { const ix = side ? a.x + a.wide / 2 + 5 + i * 11 : a.x + (i - (inc.length - 1) / 2) * 11, head = side ? a.y - a.tall * 0.6 : a.y - a.tall - 3; const k = f.brace(u, el) / (u.acted ? 1 : RULES.hold); g.fillStyle = k < 1 ? '#5fd07a' : k > 1 ? '#ff2f45' : '#ffb13d'; if (k !== 1) { g.beginPath(); g.arc(ix, head, 6, 0, 6.3); g.fill(); } g.beginPath(); g.moveTo(ix - 3.4, head + 3); g.lineTo(ix + 3.4, head + 3); g.lineTo(ix, head + 8); g.fill(); this.disc(ix, head, 4.3, el); });
      } else if (planning) this.intent(a, Math.max(this.roof, head), f.up.length < 2 || u.uid === this.target);
    }
  }
  /** Whether somebody else of the same side, or the bars at its feet, is already there. */
  protected taken(a: Actor, x0: number, x1: number, y0: number, y1: number): boolean {
    return this.actors.some((b) => b !== a && b.u.hero === a.u.hero && !b.dead && b.u.hp > 0 && b.y < a.y && y0 < b.y + (b.u.hero ? 8 : 13) && y1 > b.y - b.tall * 0.8 && x0 < b.x + Math.max(17, b.wide * 0.4) && x1 > b.x - Math.max(17, b.wide * 0.4));
  }
  /** In a crowd only the one you look at says in words what it will do. The others show the sign and how hard it hits. */
  protected intent(a: Actor, y: number, full: boolean): void {
    const g = this.g, u = a.u;
    g.font = `800 6.4px ${FONT}`;
    g.textAlign = 'left';
    const it = u.intent;
    const danger = it === 'nova' || it === 'charge';
    if (!it && u.broken !== 2 && this.f?.yard === 'calm') return;
    const text = u.broken === 2 ? 'Broken' : !it ? 'Staggered' : INTENT[it].hits ? `${full ? `${INTENT[it].name} ` : danger ? '! ' : ''}${fmt(Math.max(1, this.f!.might(u) * INTENT[it].pow * (u.st.weak ? 0.7 : 1)))}${INTENT[it].hits > 1 ? `×${INTENT[it].hits}` : ''}` : it === 'charge' ? 'Charging!' : INTENT[it].name;
    const same = u.wards.every((q) => q === u.wards[0]), wards = !it || !INTENT[it].hits ? [] : same ? u.wards.slice(0, 1) : u.wards;
    const tw = g.measureText(text).width, w = tw + 8 + wards.length * 8.4;
    // Above its head, a little to the side if somebody else is there, or else next to its feet.
    let px = Math.max(3, Math.min(this.W - w - 3, a.x - w / 2));
    const from = px;
    while (from - px < 26 && this.taken(a, px, px + w, y - 6, y + 6)) px -= 2;
    if (this.taken(a, px, px + w, y - 6, y + 6)) { px = Math.max(3, Math.min(from, a.x - a.wide / 2 - w)); y = a.y - 5; }
    const bob = danger ? Math.sin(this.t * 9) * 1.2 : 0;
    this.pill(px - 0.8, y - 6 + bob, w + 1.6, 11.6, danger ? '#ffd257' : '#24132b');
    this.pill(px, y - 5.2 + bob, w, 10, it === null ? '#6d5a78' : danger ? '#a32537' : '#fff5e4');
    wards.forEach((el, i) => this.disc(px + 5.2 + i * 8.4, y - 0.2 + bob, 3.6, el));
    g.fillStyle = danger || !it ? '#fff' : '#24132b';
    g.fillText(text, px + 4 + wards.length * 8.4, y + 0.5 + bob);
  }

  /** Blows, cuts, rings and sparks. */
  protected flashes(dt: number): void {
    const g = this.g;
    for (const b of this.blows) { b.t += dt * 1.7; if (b.t < 1) drawBlow(g, b.id, b.t, b.x, b.y, b.floor, b.k); }
    this.blows = this.blows.filter((b) => b.t < 1);
    for (const s of this.slashes) {
      s.t += dt * 4.6;
      if (s.t >= 1) continue;
      const L = (s.big ? 34 : 22) * easeOut(Math.min(1, s.t * 2.2)), w = (s.big ? 9 : 5.5) * (1 - s.t);
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.a - 0.7);
      for (const [c, k] of [[s.color, 1], ['#ffffff', 0.45]] as const) {
        g.fillStyle = c;
        g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -w * k * 1.6, L, 0); g.quadraticCurveTo(0, w * k * 0.5, -L, 0); g.fill();
      }
      g.restore();
    }
    this.slashes = this.slashes.filter((s) => s.t < 1);
    for (const r of this.rings) {
      r.t += dt * 2.4;
      if (r.t >= 1 || r.t < 0) continue;
      g.globalAlpha = 1 - r.t;
      g.strokeStyle = r.color;
      g.lineWidth = 4 * (1 - r.t) + 0.4;
      g.beginPath(); g.arc(r.x, r.y, 6 + easeOut(r.t) * r.r, 0, 6.3); g.stroke();
    }
    this.rings = this.rings.filter((r) => r.t < 1);
    for (const p of this.bits) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
      g.globalAlpha = Math.max(0, 1 - Math.max(0, p.t / p.life - 0.6) / 0.4);
      drawBit(g, p);
    }
    this.bits = this.bits.filter((p) => p.t < p.life);
    g.globalAlpha = 1;
  }
  protected numbers(dt: number): void {
    const g = this.g;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (const n of this.nums) {
      n.t += dt;
      const q = n.t / n.life;
      if (q >= 1) continue;
      const pop = q < 0.12 ? 0.4 + (q / 0.12) * 1.05 : q < 0.26 ? 1.45 - ((q - 0.12) / 0.14) * 0.45 : 1;
      g.font = `800 ${n.size * pop}px ${FONT}`;
      const half = g.measureText(n.text).width / 2;
      const x = Math.max(half + 3, Math.min(this.W - half - 3, n.x + n.vx * n.t)), y = Math.max(this.roof + n.size * 0.4, n.y - easeOut(q) * 15);
      g.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
      g.lineWidth = n.size * 0.28;
      g.strokeStyle = '#2a1230';
      g.strokeText(n.text, x, y);
      g.fillStyle = n.color;
      g.fillText(n.text, x, y);
    }
    this.nums = this.nums.filter((n) => n.t < n.life);
    g.globalAlpha = 1;
  }
  protected cutIn(dt: number): void {
    const g = this.g;
    if (this.cut) { this.cut.t += dt / 1.05; if (this.cut.t >= 1) this.cut = null; else drawCut(g, this.cut.id, frameAt(this.cut.u.sp, this.cut.u.form, this.cut.id, 1, Math.floor(this.t * 5.2)), this.cut.t, this.W, this.H); }
  }
}
