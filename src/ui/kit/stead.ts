import { bestTile, canUpgrade, landOpen, nearFor } from '../../core/actions';
import { bankCap, landCount, neighbours, type Stats } from '../../core/calc';
import { BUILD, COLS, LAND, landAt } from '../../core/data';
import { type News } from '../../core/folk';
import { hasStep, homeLv, homeReady, residents } from '../../core/homes';
import { fmt } from '../../core/num';
import type { State } from '../../core/state';
import { peopleHere } from '../../core/tale';
import { unit } from '../dom';
import { HOME_H, HOME_W } from '../homeart';
import { hex, mix, type RGB } from '../pixel';
import { seeded } from '../world';
import { CALL, camp, KERB, PAD, roams, street, TH, TW, VW, Yard } from '../yard';
import { pixicon } from './icons';
import { css, field, HALF, lookOf, thing, type Prop } from './map';
import { TONE } from './skin';

/** What the boards leave free of the window, in css pixels: how far right and down, where the board in the corner ends, and where the belt starts.
 *  On a phone (`tall`) the village lies below the plots and you push the land up and down; there the belt says where the land begins at the left. */
export interface Room { right: number; foot: number; hud: [number, number]; belt: number; tall?: boolean }

/** Plots and village side by side take this many dots. */
const NEED = VW * 2 + 3, HEAD = 14;
/** Small signs, dot by dot. */
const SIGNS: Record<string, [string, string, string[]]> = {
  talk: ['#ffbe3a', '#8a430e', ['.#########.', '###########', '####***####', '####***####', '####***####', '#####*#####', '###########', '#####*#####', '###########', '.#########.', '...#####...', '....###....', '.....#.....']],
  ask: ['#fff6e2', '#3a2230', ['.#########.', '###########', '###****####', '####..**###', '#####**####', '#####*#####', '###########', '#####*#####', '###########', '.#########.', '...#####...', '....###....', '.....#.....']],
  done: ['#84c04c', '#ffffff', ['.#########.', '###########', '########**#', '#######**##', '##**##**###', '###****####', '####**#####', '###########', '###########', '.#########.', '...#####...', '....###....', '.....#.....']],
  plus: ['#6fbf4a', '#ffffff', ['.#####.', '###*###', '###*###', '#*****#', '###*###', '###*###', '.#####.']],
  minus: ['#dc5038', '#ffffff', ['.#####.', '#######', '#######', '#*****#', '#######', '#######', '.#####.']],
  raise: ['#ffbe3a', '#6d3608', ['.#######.', '####*####', '###***###', '##*****##', '####*####', '####*####', '####*####', '.#######.']],
};
const DAB: Record<string, string> = { essence: '#f08a24', 'tree-pine': '#c98a4e', mountain: '#b5adb8', hammer: '#ffe99c' };
const drawn = new Map<string, HTMLCanvasElement>();
/** A sign with a dark edge around it. */
function sign(k: string): HTMLCanvasElement {
  let c = drawn.get(k);
  if (c) return c;
  const [fill, ink, rows] = SIGNS[k], w = rows[0].length + 2, h = rows.length + 2, at = (x: number, y: number): string => rows[y - 1]?.[x - 1] ?? ' ';
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!, solid = (x: number, y: number): boolean => at(x, y) === '#' || at(x, y) === '*' || (at(x, y) === '.' && x > 1 && x < w - 2 && y > 1 && y < h - 2 && (at(x - 1, y) !== ' ' && at(x + 1, y) !== ' ') && rows[y - 1].slice(0, x - 1).includes('#') && rows[y - 1].slice(x).includes('#'));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (solid(x, y)) g.fillStyle = at(x, y) === '*' ? ink : y === 1 || (!solid(x, y - 1)) ? css(mix(hex(fill), [255, 255, 255], 0.45)) : fill;
    else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => solid(x + a, y + b))) g.fillStyle = TONE.ink;
    else continue;
    g.fillRect(x, y, 1, 1);
  }
  drawn.set(k, c);
  return c;
}

/** The sanctuary: the plots and the village, in a land that fills the window. */
export class Homestead extends Yard {
  /** How far the land is wider than what the book leaves free, in css pixels. The picture slides that far to show the plots. */
  over = 0;
  hover = -1;
  private wait = 0;
  private later = 0;
  private ready = new Set<number>();
  private glints: [number, number][] = [];
  private motes: [number, number, number, number][] = [];
  private tall = false;
  /** Dots of open air that the highest roof of the village leaves in its tile. */
  private sky = 0;
  private words = new Map<string, HTMLCanvasElement>();

  constructor(cv: HTMLCanvasElement, onTile: (i: number) => void, private room: () => Room) {
    super(cv, onTile);
    cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(), k = this.dpr / this.z, c = Math.floor(((e.clientX - r.left) * k - PAD - this.fx) / TW), q = Math.floor(((e.clientY - r.top) * k - this.top) / TH) + this.rows[0], on = c >= 0 && c < COLS && q >= this.rows[0] && q <= this.rows[1]; this.hover = on ? q * COLS + c : -1; cv.classList.toggle('press', on); });
    cv.addEventListener('pointerleave', () => { this.hover = -1; });
  }
  override layout(s: State): void {
    const n0 = Math.min(LAND.length, landCount(s) + 2), rows = LAND.slice(0, n0).map((i) => Math.floor(i / COLS)), r = this.room(), q = (this.dpr = Math.min(3, window.devicePixelRatio || 1));
    this.rows = [Math.min(...rows), Math.max(...rows)];
    this.camp = camp(peopleHere(s).length);
    this.bottom = this.camp + street(residents(s).length);
    this.paved = hasStep(s, 'path');
    const n = this.rows[1] - this.rows[0] + 1, tall = HEAD + n * TH + 4;
    if ((this.tall = !!r.tall)) return this.fold(s, r, q, n);
    // As large as it goes. A few dots too wide is fine: then the land slides along. Never so small that you cannot tell who is who.
    this.z = Math.ceil(1.9 * q);
    while (this.z > 1 && (r.right * q) / this.z < VW + 8) this.z--;
    for (let k = 14; k > this.z; k--) if ((r.right * q) / k >= NEED * 0.88 && (r.foot * q) / k >= tall && ((innerHeight - r.hud[1]) * q) / k >= this.bottom - 8) { this.z = k; break; }
    const z = this.z, d = (v: number): number => (v * q) / z, vh = Math.ceil(d(innerHeight)), free = Math.floor(d(r.right)), over = Math.max(0, NEED - free), spare = Math.max(0, free - NEED);
    this.over = (over * z) / q;
    this.W = Math.ceil(d(innerWidth)) + over;
    this.ox = 3 + Math.floor(spare * 0.36);
    this.fx = free + over - 1 - VW - Math.floor(spare * 0.26);
    // Next to the board in the corner the plots may start at the very top, otherwise they start below it.
    const foot = d(r.foot), low = d(r.hud[1]), end = foot - 3 - n * TH, from = this.fx - over + PAD >= d(r.hud[0]) - 3 ? HEAD : Math.ceil(low) + HEAD;
    this.top = Math.round(from < end ? from + (end - from) * 0.42 : Math.max(HEAD, end));
    const under = this.ox + VW > d(r.belt) - 2 ? foot - 7 : vh - 9;
    this.base = Math.round(under - Math.max(0, under - low - 6 - this.bottom) * 0.44);
    this.fit(s, vh);
  }
  /** The plots with the village below them, as wide as the screen. */
  private fold(s: State, r: Room, q: number, n: number): void {
    const wide = (r.right - r.belt) * q, z = (this.z = Math.max(1, Math.floor(Math.min(wide / (VW + 6), ((r.foot - r.hud[1]) * q) / (HEAD + Math.min(n, 3) * TH - 8))))), d = (v: number): number => (v * q) / z;
    this.over = 0;
    this.W = Math.ceil(d(innerWidth));
    this.ox = this.fx = Math.floor(d(r.belt) + (d(r.right - r.belt) - VW) / 2);
    this.top = Math.ceil(d(r.hud[1])) + HEAD - 3;
    // The village begins right below the plots, so that its roofs look over the edge of the book and you see that somebody lives there.
    const town = this.bottom > this.camp, best = Math.max(0, ...residents(s).map((w) => homeLv(s, w)));
    this.sky = !town || s.raise ? 0 : hasStep(s, 'lights') ? -1 : HOME_H - (best > 3 ? 30 : best > 2 ? 23 : 20);
    this.base = this.top + n * TH + (town ? 6 - this.sky : 8) + this.bottom;
    this.fit(s, Math.max(Math.ceil(d(innerHeight)), this.base + 17 + Math.ceil(d(innerHeight - r.foot))));
  }
  /** Where the village begins, in css pixels from the top of the land. */
  get village(): number { return ((this.base - this.bottom + this.sky - 9) * this.z) / this.dpr; }
  /** From this line down you see that people live here: the foot of their homes, or their faces by the fire. */
  get faces(): number { return ((this.base - (this.bottom > this.camp ? this.camp + KERB : 32)) * this.z) / this.dpr; }
  /** The middle of a plot, the same way. */
  row(i: number): number { return ((this.at(i)[1] - TH / 2) * this.z) / this.dpr; }
  private fit(s: State, vh: number): void {
    const z = this.z, q = this.dpr, W = this.W * z, H = vh * z;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.cv.style.width = `${W / q}px`;
    this.cv.style.height = `${H / q}px`;
    this.cv.parentElement?.style.setProperty('--m', `${z / q}px`);
    this.low.width = this.W;
    this.low.height = vh;
    const key = [landCount(s), this.rows, this.top, this.bottom, this.W, vh, this.ox, this.fx, this.base, this.paved, hasStep(s, 'beds')].join('|');
    if (key !== this.key) { this.key = key; this.paint(s, vh); }
    this.words.clear();
    this.later = 0;
  }

  // ---------------------------------------------------------------- the land
  protected override paint(s: State, vh: number): void {
    const { W, fx, ox, base } = this, { look } = lookOf('home'), r = seeded(77), n1 = field(41), n2 = field(42), n3 = field(43), n = this.rows[1] - this.rows[0] + 1, open = landCount(s);
    const c = document.createElement('canvas'); c.width = W; c.height = vh;
    const g = c.getContext('2d')!, im = g.createImageData(W, vh), dist = new Float32Array(W * vh).fill(99), dark: RGB = [40, 20, 44], white: RGB = [255, 246, 220];
    const L = look.land.map(hex), R = look.road.map(hex), Q = look.low.map(hex), town = this.bottom > this.camp, kerb = base - this.camp - KERB + 7, mid = town ? kerb : base - this.camp * 0.42, x0 = fx + PAD, x1 = x0 + COLS * TW, y0 = this.top, y1 = y0 + n * TH, goal = Math.max(y0 + 16, Math.min(y1 - 14, mid));
    // One road: in from the left, past the front doors, and on to the plots.
    const wide = town ? 4.6 : 4, line: [number, number][] = [], way: [number, number][] = [];
    // On a phone it runs across below the plots, with a path up to them: past the last front door, or straight up from the fire.
    if (this.tall) { for (let x = -8; x <= W + 8; x++) line.push([x, mid + (town ? 0 : Math.sin(x * 0.05) * 2.4)]); for (let y = y1 - 6; y < mid; y++) way.push([town ? ox + VW + 4 : ox + VW / 2 + Math.sin(y * 0.09) * 5, y]); }
    else for (let x = -8; x <= x0 + 4; x++) { const a = Math.max(0, Math.min(1, (x - (ox + VW - 12)) / Math.max(8, x0 - ox - VW + 14))), e = a * a * (3 - 2 * a); line.push([x, mid + (goal - mid) * e + (town ? 0 : Math.sin(x * 0.05) * 2.4)]); }
    for (const [x, y] of [...line, ...way]) for (let j = Math.max(0, Math.floor(y - 18)); j < Math.min(vh, y + 18); j++) for (let i = Math.max(0, Math.floor(x - 18)); i < Math.min(W, x + 18); i++) { const a = i - x, b = (j - y) * 1.1, d = Math.sqrt(a * a + b * b), k = j * W + i; if (d < dist[k]) dist[k] = d; }
    const fire = (x: number, y: number): number => Math.hypot((x - ox - VW / 2) / (VW * 0.54), (y - (base - this.camp * 0.42)) / (this.camp * 0.66));
    const busy = [[x0 - 5, y0 - 5, x1 + 5, y1 + 5], [ox - 3, base - this.bottom - 6, ox + VW + 3, base + 9]], near = (x: number, y: number, m: number): boolean => busy.some(([a, b, e, f]) => x > a - m && x < e + m && y > b - m && y < f + m);
    const low = new Uint8Array(W * vh);
    for (let y = 0; y < vh; y++) for (let x = 0; x < W; x++) if (dist[y * W + x] > 14 && !near(x, y, 12) && n1(x / 40, y / 30) * 0.74 + n2(x / 15, y / 12) * 0.26 < 0.33) low[y * W + x] = 1;
    this.glints = [];
    for (let y = 0; y < vh; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, v = n1(x / 26, y / 20) + n2(x / 8, y / 6) * 0.5 + (r() - 0.5) * 0.2, d = dist[k] + (n3(x / 5, y / 5) - 0.5) * 2.6 + (wide === 4.6 ? 0 : 0.4);
      let p: RGB = v > 1.02 ? L[2] : v > 0.94 ? ((x + y) % 2 ? L[2] : L[1]) : v < 0.46 ? L[0] : v < 0.54 ? ((x + y) % 2 ? L[0] : L[1]) : L[1];
      if (low[k]) {
        let up = 0; while (up < look.drop && y - up >= 0 && low[(y - up) * W + x]) up++;
        const w = n2(x / 13 + 9, y / 6) + (r() - 0.5) * 0.06;
        if (up < look.drop && y >= up) p = up === 0 ? mix(Q[3], dark, 0.5) : mix(Q[3], up < 3 ? white : dark, up < 3 ? 0.16 : 0.3);
        else { p = w > 0.72 ? Q[2] : w > 0.52 ? Q[1] : w > 0.47 && (x + y) % 2 ? Q[1] : Q[0]; if (x % 7 === 0 && y % 5 === 0) this.glints.push([x, y]); }
      } else if (y + 1 < vh && low[k + W]) p = mix(L[2], white, 0.45);
      else if ((y > 0 && low[k - W]) || (x > 0 && low[k - 1]) || (x < W - 1 && low[k + 1])) p = mix(L[1], Q[3], 0.55);
      else if (d < 5.4) p = d < 3.6 && n2(x / 6, y / 4) > 0.6 ? R[2] : d > 4.3 ? mix(R[1], R[0], 0.35) : r() < 0.05 ? mix(R[1], R[0], 0.3) : R[1];
      else if (d < 6.8) p = mix(R[0], L[0], 0.35);
      else {
        // Around the fire the grass is worn away, and lighter the closer you get.
        const e = fire(x, y) + (n3(x / 7, y / 5) - 0.5) * 0.26 + (r() - 0.5) * 0.05;
        if (e < 1 && (!town || y > mid - 2)) p = mix(mix(p, R[1], e > 0.93 ? 0.4 : 0.86), hex('#f2bf72'), Math.max(0, 0.62 - e * 0.9) + (r() < 0.06 ? 0.14 : 0));
      }
      im.data[k * 4] = p[0]; im.data[k * 4 + 1] = p[1]; im.data[k * 4 + 2] = p[2]; im.data[k * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (this.paved) for (const [x, y] of line) if (x > -8 && x % 9 === 0) for (const [a, b] of [[0, -3.4], [4, 0.6]]) { const X = x + a, Y = Math.round(y + b); g.fillStyle = '#6f6878'; g.fillRect(X, Y + 1, 7, 3); g.fillStyle = (x / 9 + b) % 3 < 1 ? '#bdb7c8' : '#a9a3b4'; g.fillRect(X, Y, 7, 3); }
    const flat = (x: number, y: number): boolean => { const k = Math.round(y) * W + Math.round(x); return !low[k] && dist[k] > 9 && fire(x, y) > 1.08 && !(x > x0 - 3 && x < x1 + 3 && y > y0 - 2 && y < y1 + 3); };
    for (let i = 0; i < (W * vh) / 110; i++) { const x = Math.floor(r() * (W - 5)), y = 1 + Math.floor(r() * (vh - 4)); if (!flat(x, y)) continue; const q = r(); if (q < 0.72) { g.fillStyle = css(mix(L[0], dark, 0.2)); g.fillRect(x, y, 1, 2); g.fillRect(x + 2, y - 1, 1, 3); g.fillRect(x + 4, y, 1, 2); } else if (q < 0.94) { g.fillStyle = ['#fff3b0', '#ff9f8a', '#ffffff'][Math.floor(r() * 3)]; g.fillRect(x, y, 2, 2); g.fillStyle = css(mix(L[0], dark, 0.2)); g.fillRect(x, y + 2, 1, 1); } else { g.fillStyle = css(mix(L[0], dark, 0.35)); g.fillRect(x, y + 1, 3, 1); g.fillStyle = css(mix(L[2], white, 0.3)); g.fillRect(x, y, 2, 1); } }
    if (hasStep(s, 'beds')) for (let k = 0; k < 7; k++) for (const q of [-9, -7, 7, 9]) { const x = ox + 15 + k * HOME_W + q, y = kerb - 7; g.fillStyle = '#3f8a44'; g.fillRect(x, y, 1, 3); g.fillStyle = ['#ff7f8e', '#ffd34f', '#fff5e4', '#c79bff'][(k + q + 9) % 4]; g.fillRect(x - 1, y - 2, 2, 2); }
    // Plots: raked earth between four pegs. Where nobody has cleared the land yet, things grow.
    const stand: { x: number; y: number; kind: Prop; v: number }[] = [];
    LAND.forEach((i, k) => {
      const row = Math.floor(i / COLS), x = x0 + (i % COLS) * TW, y = y0 + (row - this.rows[0]) * TH;
      if (row < this.rows[0] || row > this.rows[1]) return;
      if (k < open) {
        const X = x + 2, Y = y + 5, w = TW - 4, h = TH - 6;
        g.fillStyle = css(mix(L[0], dark, 0.3)); g.fillRect(X + 1, Y + h, w - 1, 1); g.fillRect(X + w, Y + 2, 1, h - 2);
        g.fillStyle = '#7a5836'; g.fillRect(X + 1, Y, w - 2, h); g.fillRect(X, Y + 1, w, h - 2);
        for (let b = 1; b < h - 1; b++) for (let a = 1; a < w - 1; a++) { const v = r(), rake = (b + Math.round(Math.sin(a * 0.16 + i) * 1.4)) % 6; g.fillStyle = rake === 0 ? '#b08655' : rake === 1 ? '#d9b27a' : v < 0.04 ? '#a97e4e' : v > 0.97 ? '#e4c18c' : '#c89f68'; g.fillRect(X + a, Y + b, 1, 1); }
        for (const [a, b] of [[0, -3], [w - 2, -3], [0, h - 5], [w - 2, h - 5]]) { g.fillStyle = TONE.ink; g.fillRect(X + a - 1, Y + b - 1, 4, 7); g.fillStyle = '#a56a3c'; g.fillRect(X + a, Y + b, 2, 5); g.fillStyle = '#d39a5c'; g.fillRect(X + a, Y + b, 1, 5); }
      } else for (const [a, b] of [[12, 15], [29, 18], [20, 31]]) stand.push({ x: x + a + r() * 5 - 2, y: y + b + r() * 3, kind: (['bush', 'rock', 'bush', 'stump', 'reed'] as const)[Math.floor(r() * 5)], v: Math.floor(r() * 4) });
    });
    // Woods, thickest along the edges, and never over anything you need to see.
    const spots: { x: number; y: number; hw: number }[] = [], kinds: [Prop, number][] = [['tree', 6], ['pine', 3], ['bush', 4], ['rock', 1], ['stump', 1]], all = kinds.reduce((a, [, k]) => a + k, 0);
    const pick = (): Prop => { let q = r() * all; for (const [p, k] of kinds) if ((q -= k) <= 0) return p; return 'tree'; };
    for (let i = 0; i < 2600; i++) {
      const x = r() * (W + 20) - 10, y = r() * (vh + 24), rim = Math.min(x, W - x, y - 8, vh + 12 - y) < 14, kind = pick(), hw = HALF[kind], up = kind === 'tree' || kind === 'pine' ? 36 : 14, k = Math.min(vh - 1, Math.round(y)) * W + Math.max(0, Math.min(W - 1, Math.round(x)));
      if (!rim && n3(x / 34, y / 26) < 0.5 && r() < 0.95) continue;
      if (low[k] || dist[k] < 11 || busy.some(([a, b, e, f]) => x + hw > a && x - hw < e && y + 3 > b && y - up < f) || spots.some((q) => Math.abs(q.x - x) < (q.hw + hw) * 0.7 && Math.abs(q.y - y) < 10) || line.some(([a, b], j) => j % 4 === 0 && Math.abs(a - x) < hw && y > b && y < b + up)) continue;
      spots.push({ x, y, hw }); stand.push({ x, y, kind, v: Math.floor(r() * 4) });
    }
    for (const q of stand.sort((a, b) => a.y - b.y)) { const x = Math.round(q.x), y = Math.round(q.y); g.fillStyle = 'rgba(42,20,50,.3)'; g.beginPath(); g.ellipse(x + 2, y, HALF[q.kind] * 0.95, 3.2, 0, 0, 6.3); g.fill(); g.drawImage(thing('home', q.kind, q.v), x - 24, y - 57); }
    this.motes = Array.from({ length: Math.round((W * vh) / 3200) }, () => [r() * W, r() * vh, 2 + r() * 4, r() * 6.3]);
    this.ground = c;
  }

  override frame(dt: number, s: State, st: Stats): void {
    // Thirty pictures a second are plenty for a place where nobody is in a hurry.
    if ((this.wait += dt) < 0.03) return;
    if ((this.later -= this.wait) <= 0) { this.later = 1; this.ready = new Set(s.base.flatMap((p, i) => (p && p.lv > 0 && canUpgrade(s, st, i) === 'ok' ? [i] : []))); }
    super.frame(this.wait, s, st);
    this.wait = 0;
  }

  // ---------------------------------------------------------------- what is written on it
  /** A word in the letters of the boards with a dark edge, kept as a picture. */
  private word(v: string, size: number, color: string, bold = true): HTMLCanvasElement {
    const key = `${v}|${size}|${color}|${bold}`;
    let c = this.words.get(key);
    if (c) return c;
    if (this.words.size > 260) this.words.clear();
    c = document.createElement('canvas');
    const px = Math.round(size * unit() * this.dpr), o = Math.max(1, Math.round(px / 9)), font = `400 ${px}px ${bold ? "'Ward Bold'" : "'Ward'"}, sans-serif`, m = c.getContext('2d')!;
    m.font = font;
    c.width = Math.ceil(m.measureText(v).width) + o * 2 + 2; c.height = Math.ceil(px * 1.2) + o * 2;
    m.font = font; m.textBaseline = 'middle'; m.fillStyle = TONE.ink;
    const x = o + 1, y = c.height / 2;
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2]]) m.fillText(v, x + a * o, y + (b === 2 ? 1.6 : b) * o);
    m.fillStyle = color; m.fillText(v, x, y);
    this.words.set(key, c);
    return c;
  }
  /** Puts a picture made of real pixels on the land, its middle at x, y in dots. */
  private stick(c: HTMLCanvasElement, x: number, y: number, k = 1): void {
    const g = this.g, z = this.z;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(c, Math.round(x * z - (c.width * k) / 2), Math.round(y * z - (c.height * k) / 2), c.width * k, c.height * k);
    g.setTransform(z, 0, 0, z, 0, 0);
  }
  protected override text(v: string, x: number, y: number, size: number, color: string): void { this.stick(this.word(v, size > 8 ? 21 : 16, color), x, y); }
  /** A small board with something written on it, and a picture in front if you like. Tells where its left edge is. */
  private board(v: string, x: number, y: number, o: { ic?: string; hot?: boolean; size?: number; left?: boolean } = {}): number {
    // On small plots a dab of colour stands in for the picture.
    const g = this.g, z = this.z, u = unit() * this.dpr, tight = TW * z < 105 * u, word = this.plain(v, tight ? 14 : o.size ?? 16, o.hot ? '#3b1d08' : '#fff1d2'), pic = o.ic && !tight ? pixicon(o.ic) : null, dab = o.ic && tight ? DAB[o.ic] : '', k = Math.max(1, Math.round((17 * u) / 18)), iw = pic ? pic.width * k : dab ? Math.round(6 * u) : 0, w = word.width + iw + Math.round((tight ? 6 : 9) * u), hgt = Math.max(word.height, Math.round((tight ? 15 : 19) * u)), e = Math.max(1, Math.round(2 * u)), X = Math.round(x * z - (o.left ? w + e : w / 2)), Y = Math.round(y * z - hgt / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = TONE.ink; g.fillRect(X - e, Y, w + e * 2, hgt); g.fillRect(X, Y - e, w, hgt + e * 2);
    g.fillStyle = o.hot ? '#ffbe3a' : '#5c3628'; g.fillRect(X, Y, w, hgt);
    g.fillStyle = o.hot ? '#ffe99c' : '#7d4c30'; g.fillRect(X, Y, w, e);
    if (dab) { g.fillStyle = dab; g.fillRect(X, Y, Math.round(4 * u), hgt); }
    if (pic) g.drawImage(pic, X + Math.round(2 * u), Math.round(Y + (hgt - pic.height * k) / 2), iw, pic.height * k);
    g.drawImage(word, X + iw + Math.round((tight ? 3 : pic ? 4 : 5) * u), Math.round(Y + (hgt - word.height) / 2 - 0.5));
    g.setTransform(z, 0, 0, z, 0, 0);
    return X / z;
  }
  private plain(v: string, size: number, color: string): HTMLCanvasElement {
    const key = `p${v}|${size}|${color}`;
    let c = this.words.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    const px = Math.round(size * unit() * this.dpr), font = `400 ${px}px 'Ward Bold', sans-serif`, m = c.getContext('2d')!;
    m.font = font; c.width = Math.ceil(m.measureText(v).width) + 1; c.height = Math.ceil(px * 1.1);
    m.font = font; m.textBaseline = 'middle'; m.fillStyle = color; m.fillText(v, 0, c.height / 2);
    this.words.set(key, c);
    return c;
  }
  private mark(k: string, x: number, y: number): void { const c = sign(k); this.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }
  /** Below the names, or it would run through them. */
  protected override chalk(n: number): [number, number] { return [this.ox + VW - 6 - n * 7, this.base + 13]; }
  protected override news(x: number, y: number, kind: News): void { this.mark(kind, x, y - 3 + Math.round(Math.sin(this.t * 5 + x) * 1.2)); }
  /** Four corners around a plot. */
  private corners(i: number, color: string, swell = 0): void {
    const g = this.g, [x, y] = this.at(i), X = Math.round(x - TW / 2 + 2 - swell), Y = y - TH + 11 - swell, w = TW - 4 + swell * 2, h = TH - 4 + swell * 2;
    for (const [c, o] of [[TONE.ink, 1], [color, 0]] as const) { g.fillStyle = c; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const cx = X + a * (w - 8), cy = Y + b * (h - 8); g.fillRect(cx - o, Y + b * (h - 2) - o, 8 + o * 2, 2 + o * 2); g.fillRect(X + a * (w - 2) - o, cy - o, 2 + o * 2, 8 + o * 2); } }
  }
  protected override overlay(s: State, st: Stats, inRow: (i: number) => boolean): void {
    const g = this.g, t = this.t, open = landCount(s), vh = this.low.height, time = (v: number): string => (v >= 3600 ? `${Math.floor(v / 3600)}h ${Math.floor((v % 3600) / 60)}m` : v >= 60 ? `${Math.floor(v / 60)}m ${v < 600 ? `${Math.floor(v % 60)}s` : ''}`.trim() : `${Math.ceil(v)}s`);
    g.fillStyle = 'rgba(255,240,190,.8)';
    for (const [x, y, v, p] of this.motes) { const X = (x + Math.sin(t * 0.5 + p) * 9 + t * v) % this.W, Y = (((y - t * v * 0.7) % vh) + vh) % vh; if (Math.sin(t * 1.6 + p * 3) > 0.1) g.fillRect(Math.round(X), Math.round(Y), 1, 1); }
    g.fillStyle = '#d8f6f0';
    this.glints.forEach(([x, y], k) => { if (Math.sin(t * 1.4 + k * 1.9) > 0.86) g.fillRect(x + Math.round(Math.sin(t + k) * 1.5), y, 3, 1); });
    for (const p of this.spots(s)) {
      const x = p.x * this.W + Math.sin(this.phase(p.who)) * roams(p.who), y = p.y * vh;
      this.stick(this.word(CALL[p.who] ?? '', 15, '#fff5e4', false), p.x * this.W, y + 6);
      if (p.news) this.news(x, y - (p.who === 'pim' ? 29 : p.who === 'journal' ? 18 : p.who === 'lantern' ? 26 : 36), p.news);
    }
    if (s.raise) {
      const q = this.homes(s).find((k) => k.who === s.raise!.who);
      if (q && homeReady(s)) this.news(q.x * this.W, q.y * vh - HOME_H - 3, 'done');
      else if (q) this.board(time(s.raise.left), q.x * this.W, q.y * vh - HOME_H - 2);
    }
    s.base.forEach((p, i) => {
      if (!p || p.lv < 1 || !inRow(i)) return;
      for (const j of neighbours(i)) {
        const q = s.base[j], v = q && q.lv > 0 ? BUILD[p.b].near[q.b] : 0;
        if (!v || (this.sel >= 0 ? this.sel !== i && this.sel !== j : this.hover >= 0 && this.hover !== i && this.hover !== j)) continue;
        const [ax, ay] = this.at(i), [bx, by] = this.at(j);
        this.mark(v > 0 ? 'plus' : 'minus', (ax + bx) / 2, (ay + by) / 2 - (ay === by ? 4 : 6));
      }
    });
    const what = this.placing ?? (this.moving >= 0 ? s.base[this.moving]?.b ?? null : null), ghost = this.moving >= 0 ? { ...s, base: s.base.map((p, i) => (i === this.moving ? null : p)) } : s, best = what ? bestTile(ghost, what) : -1;
    // On the smallest plots a number keeps two digits, so that the plates of neighbours don't cover each other.
    const slim = TW * this.z < 64 * unit() * this.dpr;
    LAND.slice(0, open).forEach((i) => {
      if (!inRow(i)) return;
      const [x, y] = this.at(i), p = s.base[i];
      if (what && !ghost.base[i]) {
        const v = nearFor(ghost, i, what);
        this.corners(i, i === best ? '#ffbe3a' : '#fff1d2', Math.sin(t * 5) > 0 ? 1 : 0);
        this.stick(this.word(v ? `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%` : 'Free', 20, v > 0 ? '#b9ea8c' : v < 0 ? '#ff9a72' : '#fff1d2'), x, y - 11);
      } else if (!p && !what) { g.fillStyle = 'rgba(42,26,46,.5)'; g.fillRect(x - 6, y - 13, 12, 4); g.fillRect(x - 2, y - 17, 4, 12); g.fillStyle = this.hover === i ? '#ffe99c' : '#fbf0d0'; g.fillRect(x - 5, y - 12, 10, 2); g.fillRect(x - 1, y - 16, 2, 10); }
      if (i === this.sel) this.corners(i, '#ffbe3a', Math.sin(t * 5) > 0.3 ? 1 : 0);
      else if (i === this.hover && !what) this.corners(i, '#fff1d2');
      if (!p) return;
      const kind = BUILD[p.b].makes, cap = kind ? bankCap(s, i, p, st) : 0;
      // One plate at the foot of the plot: what lies ready to collect, and the level.
      const end = p.lv > 0 ? this.board(String(p.lv), x + TW / 2 - 4, y + 3, { size: 15, left: true }) : x + TW / 2 - 4;
      if (p.left > 0) this.board(time(p.left), x, y - 32, { ic: 'hammer' });
      else if (kind && p.bank >= 1 && p.bank >= cap * 0.04) this.board(slim ? fmt(p.bank).replace(/^(\d\.\d)\d/, '$1').replace(/^(\d\d)\.\d/, '$1') : fmt(p.bank), end, y + 3, { ic: { essence: 'essence', timber: 'tree-pine', stone: 'mountain' }[kind], hot: p.bank >= cap * 0.98, left: true });
      if (this.ready.has(i) && !what) this.mark('raise', x - TW / 2 + 6, y - TH + 14 + (Math.sin(t * 3 + i) > 0 ? 0 : 1));
    });
    // The name of what you point at.
    const i = this.hover;
    if (i >= 0 && !what) {
      const [x, y] = this.at(i), p = s.base[i], k = LAND.indexOf(i);
      if (!landOpen(s, i)) { let h = 1; while (h < 20 && landAt(h) <= k) h++; this.board(`Opens at Hearth level ${h}`, Math.max(this.fx + 40, Math.min(this.fx + VW - 40, x)), y - 14); } else this.board(p ? BUILD[p.b].name : 'Build here', x, y - TH + 2);
    }
  }
}
