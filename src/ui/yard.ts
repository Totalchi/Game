import { trophyLv } from '../core/book';
import { BUILD, COLS, LAND, REGIONS, type BuildId } from '../core/data';
import { bankCap, formOf, landCount, neighbours, skinOf, type Stats } from '../core/calc';
import { bestTile, nearFor } from '../core/actions';
import type { State } from '../core/state';
import { FOODS, bowlOut, gateOpen } from '../core/gate';
import { fmt } from '../core/num';
import { FOOT, frameAt, still, type Skin } from './creatures';
import { building, seeded, tierOf } from './world';
import { peopleHere } from '../core/tale';
import { newsOf, type News } from '../core/folk';
import { HOUSES, hasStep, homeLv, homeReady, residents } from '../core/homes';
import { HOME_H, HOME_W, homeArt, stepArt } from './homeart';
import { figure, tool } from './portraits';
import type { Who } from '../core/data';
import { big } from './dom';
import { hex, mix, type RGB } from './pixel';

export const TW = 41, TH = 37, PAD = 5;
export const VW = COLS * TW + PAD * 2;
/** What people are called around the fire: short enough to fit under their boots. */
export const CALL: Partial<Record<Who, string>> = { wren: 'Wren', journal: 'Journal', rook: 'Rook', pim: 'Pim', bram: 'Bram', hale: 'Hale', ilse: 'Ilse', quill: 'Quill', tam: 'Tam', mourne: 'Mourne', lantern: 'Lantern', jory: 'Jory', edda: 'Edda', maud: 'Maud', lull: 'Lull', fray: 'Fray', ott: 'Ott', averil: 'Averil', wick: 'Wick' };
/** Four stand in front by the fire, the others in two rows behind it. */
const FRONT = [57, 117, 27, 147], BACK = [72, 102, 42, 132, 12, 162], FAR = [87, 62, 112, 37, 137, 12, 162];
const PLACES = [...FRONT.map((x) => [x, 12]), ...BACK.map((x) => [x, 49]), ...FAR.map((x) => [x, 86])] as const;
/** The street between the plots and the fire: seven homes in front, the others peeping out from behind. */
const SLOTS = [3, 2, 4, 1, 5, 0, 6, 2.5, 3.5, 1.5, 4.5, 0.5, 5.5];
export const KERB = 13;
const slotX = (k: number): number => 15 + SLOTS[k] * HOME_W;
export const street = (n: number): number => (n ? HOME_H + KERB + (n > 7 ? 15 : 0) : 0);
/** Where the things of the village stand, between the front doors. */
const STANDS: Record<string, number> = { sign: 9, line: 28, bench: 52, pump: 76, clock: 99, stall: 124, pole: 147 };
export const roams = (who: Who): number => (who === 'pim' ? 9 : who === 'bram' ? 5 : 0);
export const camp = (n: number): number => (n > FRONT.length + BACK.length ? 126 : n > FRONT.length ? 90 : 54);
const FONT = '"Baloo 2", system-ui, sans-serif';
const css = (c: RGB): string => `rgb(${c.map(Math.round).join(',')})`;

interface Pop { x: number; y: number; t: number; text: string; color: string }

/** The sanctuary seen from above: a grid of plots where creatures walk and work. */
export class Yard {
  protected g: CanvasRenderingContext2D;
  protected low = document.createElement('canvas');
  protected lg = this.low.getContext('2d', { alpha: false })!;
  protected z = 2;
  protected dpr = 1;
  protected t = 0;
  protected rows: [number, number] = [1, 3];
  /** Room above the plots: higher once there are trophies to show. */
  protected top = 32;
  /** Room below the plots for the fire and everyone around it. */
  protected bottom = 54;
  protected camp = 54;
  /** The drawing itself, in its own pixels. On a wide screen the village lies beside the plots instead of below them, with land all around. */
  protected W = VW;
  protected wide = false;
  /** Where the plots and the village start from the left, and the lowest line of the village. */
  protected fx = 0;
  protected ox = 0;
  protected base = 0;
  /** How far the plots lie below the top edge, and whether there are trophies above them. */
  protected lift = 0;
  protected shown = false;
  protected paved = false;
  protected ground: HTMLCanvasElement | null = null;
  protected key = '';
  protected pops: Pop[] = [];
  protected bits: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  /** Tile that is selected, and what the player is trying to place (shows the bonus of every free tile). */
  sel = -1;
  placing: BuildId | null = null;
  moving = -1;

  constructor(readonly cv: HTMLCanvasElement, onTile: (i: number) => void) {
    this.g = cv.getContext('2d', { alpha: false })!;
    let sx = 0, sy = 0;
    cv.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    cv.addEventListener('click', (e) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) return;
      const r = cv.getBoundingClientRect(), k = this.dpr / this.z;
      const c = Math.floor(((e.clientX - r.left) * k - PAD - this.fx) / TW), q = Math.floor(((e.clientY - r.top) * k - this.top) / TH) + this.rows[0];
      if (c >= 0 && c < COLS && q >= this.rows[0] && q <= this.rows[1]) onTile(q * COLS + c);
    });
  }
  /** Where everyone stands around the fire, in shares of the drawing. */
  spots(s: State): { who: Who; x: number; y: number; news: News | null }[] {
    const vh = this.low.height;
    return peopleHere(s).slice(0, PLACES.length).map((p, i) => ({ who: p.id, x: (this.ox + PLACES[i][0]) / this.W, y: (this.base - PLACES[i][1]) / vh, news: newsOf(s, p.id) }));
  }
  /** Every home on the street: where its door is, in shares of the drawing. */
  homes(s: State): { who: Who; lv: number; x: number; y: number; back: boolean }[] {
    const vh = this.low.height, who = residents(s).sort((a, b) => HOUSES.indexOf(a) - HOUSES.indexOf(b));
    return who.map((w, k) => ({ who: w, lv: homeLv(s, w), x: (this.ox + slotX(k)) / this.W, y: (this.base - this.camp - KERB - (k > 6 ? 15 : 0)) / vh, back: k > 6 }));
  }
  /** Only show rows that hold open land or land that opens next. */
  layout(s: State): void {
    this.shown = s.best >= 10;
    this.top = this.shown ? 64 : 32;
    this.lift = 0;
    this.camp = camp(peopleHere(s).length);
    this.bottom = this.camp + street(residents(s).length);
    this.paved = hasStep(s, 'path');
    const n = Math.min(LAND.length, landCount(s) + 2), rows = LAND.slice(0, n).map((i) => Math.floor(i / COLS));
    this.rows = [Math.min(...rows), Math.max(...rows)];
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    const room = this.cv.closest<HTMLElement>('.yardbox'), field = this.top + (this.rows[1] - this.rows[0] + 1) * TH, tall = field + this.bottom;
    let vh = tall;
    this.W = VW;
    this.fx = this.ox = 0;
    this.wide = false;
    if (big() && room) {
      // Whatever shows the land biggest: the village beside the plots, or below them. The picture fills all the room there is.
      const bw = room.clientWidth * this.dpr, bh = room.clientHeight * this.dpr, flat = Math.max(field + 12, this.bottom + 30);
      const low = Math.floor(Math.min(bw / VW, bh / tall)), beside = Math.floor(Math.min(bw / (VW * 2 + 6), bh / flat));
      this.wide = beside > low || (beside === low && bw > bh * 1.3);
      this.z = Math.max(1, this.wide ? beside : low);
      this.W = Math.max(VW, Math.ceil(bw / this.z));
      vh = Math.max(this.wide ? flat : tall, Math.ceil(bh / this.z));
      const free = this.W - VW * (this.wide ? 2 : 1);
      this.lift = Math.floor((vh - (this.wide ? flat : tall)) / 2);
      this.fx = Math.floor(free / (this.wide ? 3 : 2));
      this.ox = this.wide ? this.W - VW - this.fx : this.fx;
      this.top += this.lift;
      this.base = this.lift + (this.wide ? flat - 4 : tall);
    } else {
      const box = this.cv.parentElement?.clientWidth ?? 360;
      this.z = Math.max(1, Math.floor(Math.min(box * this.dpr / VW, (window.innerHeight * (window.innerHeight < 521 ? 1 : window.innerWidth < window.innerHeight ? 1.3 : 0.95) * this.dpr) / vh)));
      this.base = vh;
    }
    const W = this.W * this.z, H = vh * this.z;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.cv.style.width = `${W / this.dpr}px`;
    this.cv.style.height = `${H / this.dpr}px`;
    this.cv.parentElement?.style.setProperty('--m', `${this.z / this.dpr}px`);
    // Beside the list there is less height: let the picture scroll along until the fire is in view.
    const panel = this.cv.closest<HTMLElement>('.panel');
    if (panel) this.cv.closest<HTMLElement>('.yardbox')?.style.setProperty('--yt', `${Math.min(0, panel.clientHeight - H / this.dpr)}px`);
    this.low.width = this.W;
    this.low.height = vh;
    const key = `${landCount(s)}|${this.rows}|${this.top}|${this.bottom}|${this.W}|${vh}|${this.ox}|${this.paved}|${hasStep(s, 'beds')}`;
    if (key !== this.key) { this.key = key; this.paint(s, vh); }
  }
  /** Where a plot is, in shares of the drawing: left, top, width, height. */
  plot(i: number): [number, number, number, number] {
    const vh = this.low.height;
    return [(this.fx + PAD + (i % COLS) * TW) / this.W, (this.top + (Math.floor(i / COLS) - this.rows[0]) * TH) / vh, TW / this.W, TH / vh];
  }
  protected at(i: number): [number, number] {
    return [this.fx + PAD + (i % COLS) * TW + TW / 2, this.top + (Math.floor(i / COLS) - this.rows[0]) * TH + TH - 7];
  }
  protected paint(s: State, vh: number): void {
    const c = document.createElement('canvas');
    c.width = this.W;
    c.height = vh;
    const { W, fx, ox, base } = this, g = c.getContext('2d')!, r = seeded(77), grass = hex('#6fa152'), deep = hex('#47763f'), pale = hex('#9cc566');
    for (let y = 0; y < vh; y++) for (let x = 0; x < W; x++) {
      const n = Math.sin(x * 0.09 + y * 0.05) + Math.sin(y * 0.13 - x * 0.04) + r() * 0.9;
      g.fillStyle = css(n > 1.55 ? mix(grass, pale, 0.4) : n < -0.9 ? mix(grass, deep, 0.45) : grass);
      g.fillRect(x, y, 1, 1);
    }
    for (let i = 0, n = Math.round(60 * (W / VW)); i < n; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * vh); g.fillStyle = css(deep); g.fillRect(x, y, 1, 3); g.fillRect(x + 2, y + 1, 1, 2); if (i % 6 === 0) { g.fillStyle = ['#ffe58a', '#ff9fc0', '#ffffff'][i % 3]; g.fillRect(x + 1, y - 1, 2, 2); } }
    const open = landCount(s);
    LAND.forEach((i, k) => {
      const row = Math.floor(i / COLS);
      if (row < this.rows[0] || row > this.rows[1]) return;
      const x = fx + PAD + (i % COLS) * TW, y = this.top + (row - this.rows[0]) * TH;
      if (k < open) {
        g.fillStyle = '#8d6a46'; g.beginPath(); g.roundRect(x + 2, y + 5, TW - 4, TH - 5, 5); g.fill();
        g.fillStyle = '#b8925f'; g.beginPath(); g.roundRect(x + 2, y + 4, TW - 4, TH - 6, 5); g.fill();
        for (let q = 0; q < 14; q++) { g.fillStyle = r() < 0.5 ? '#a37f50' : '#c8a470'; g.fillRect(x + 5 + Math.floor(r() * (TW - 11)), y + 7 + Math.floor(r() * (TH - 12)), 2, 1); }
      } else {
        // Wild land: bushes and boulders.
        for (let q = 0; q < 5; q++) {
          const bx = x + 8 + r() * (TW - 16), by = y + 12 + r() * (TH - 14), rock = r() < 0.3;
          for (const [c2, d, k2] of [['#24132b', 1.4, 0], [rock ? '#7d7788' : '#3a6a3c', 0, 0], [rock ? '#a9a3b4' : '#5b9150', -2, -2]] as const) { g.fillStyle = c2; g.beginPath(); g.ellipse(bx + k2 * 0.5, by + k2, 7 + d, 5.4 + d, 0, 0, 6.3); g.fill(); }
        }
      }
    });
    if (this.shown) for (let x = fx + 6; x < fx + VW - 6; x++) for (let y = this.lift + 31; y < this.lift + 39; y++) { const e = y < this.lift + 32 || y > this.lift + 37; if (r() < (e ? 0.5 : 0.95)) { g.fillStyle = r() < 0.3 ? '#c8a470' : '#b8925f'; g.fillRect(x, y, 1, 1); } }
    // The place around the fire.
    this.pave(g, s, r);
    const by = base - this.camp + 4, tall = this.camp * 0.62;
    for (let y = by; y < vh; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - ox - VW / 2) / (VW * 0.56), (y - (base - this.camp * 0.4)) / tall) + (r() - 0.5) * 0.09;
      if (d > 1) continue;
      g.fillStyle = css(mix(hex('#8b6a48'), hex('#d8a55a'), Math.max(0, 0.85 - d * 1.25) + (r() < 0.12 ? 0.12 : 0)));
      g.fillRect(x, y, 1, 1);
    }
    if (big()) this.woods(g, vh, r);
    this.ground = c;
  }
  /** On a wide screen the land goes on around the sanctuary: trees and bushes wherever nothing else is. */
  protected woods(g: CanvasRenderingContext2D, vh: number, r: () => number): void {
    const { W, fx, ox, base } = this, kerb = base - this.camp - KERB, bottom = this.top + (this.rows[1] - this.rows[0] + 1) * TH;
    const busy = [[fx - 2, this.lift - 6, fx + VW + 2, bottom + 6], [ox - 4, base - this.bottom - 12, ox + VW + 4, base + 8], ...(this.wide && this.bottom > this.camp ? [[fx + VW, kerb - 2, W, kerb + 14]] : [])];
    const spots: [number, number, number][] = [], free = (x: number, y: number, hw: number, up: number, low = 3): boolean => !busy.some(([a, b, c, d]) => x + hw > a && x - hw < c && y + low > b && y - up < d);
    // Water where there is room for it, with stones around the edge and a few leaves on it.
    for (let k = 0; k < 60; k++) {
      const x = 36 + r() * (W - 72), y = 24 + r() * (vh - 44);
      if (!free(x, y, 38, 20, 22)) continue;
      const oval = (rx: number, ry: number, c: string, up = 0): void => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y - up, rx, ry, 0, 0, 6.3); g.ellipse(x + rx * 0.5, y + ry * 0.3 - up, rx * 0.7, ry * 0.75, 0, 0, 6.3); g.fill(); };
      oval(24, 13, '#24132b'); oval(23, 12, '#b8925f'); oval(20.5, 10, '#2b6f86'); oval(18, 8, '#3d93a6', 0.5);
      g.fillStyle = '#9fe3ea'; for (const [q, w, l] of [[-10, -4, 7], [4, -2, 9], [-2, 3, 6], [12, 4, 6]]) g.fillRect(Math.round(x + q), Math.round(y + w), l, 1);
      for (const [q, w] of [[-13, 2], [18, 0], [1, 6]]) { g.fillStyle = '#5b9150'; g.fillRect(Math.round(x + q), Math.round(y + w), 5, 2); g.fillRect(Math.round(x + q) + 1, Math.round(y + w) - 1, 3, 1); g.fillStyle = '#ff9fc0'; g.fillRect(Math.round(x + q) + 2, Math.round(y + w) - 2, 1, 1); }
      busy.push([x - 26, y - 12, x + 32, y + 16]);
      break;
    }
    // Trees stand together, with open meadow between the groups. Dense along the edges, so the land seems to go on.
    for (let k = 0; k < 1100; k++) {
      const x = r() * W, y = r() * (vh + 16), rim = Math.min(x, W - x, y, vh - y) < 20, wood = Math.sin(x * 0.045 + 1.3) + Math.sin(y * 0.052 + x * 0.02 + 0.6);
      if (!rim && wood < 0.35 && r() < 0.992) continue;
      const tree = r() < 0.62 ? 1 : 0, hw = tree ? 12 : 8, up = tree ? 34 : 11;
      if (!free(x, y, hw, up) || spots.some(([a, b, c]) => Math.abs(a - x) < (c || tree ? 19 : 14) && Math.abs(b - y) < 13)) continue;
      spots.push([x, y, tree]);
    }
    for (const [x0, y0, tree] of spots.sort((a, b) => a[1] - b[1])) {
      const x = Math.round(x0), y = Math.round(y0), blob = (dx: number, dy: number, rx: number, ry: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, 0, 0, 6.3); g.fill(); };
      blob(0, 0, tree ? 10 : 8, 3, 'rgba(20,8,30,.28)');
      if (!tree) { blob(0, -5, 8.4, 6.4, '#24132b'); blob(0, -5, 7, 5, '#3a6a3c'); blob(-2, -7, 5, 3, '#5b9150'); if (r() < 0.4) { g.fillStyle = '#ff9fc0'; for (const [q, w] of [[-3, -6], [2, -8], [3, -4]]) g.fillRect(x + q, y + w, 1, 1); } continue; }
      g.fillStyle = '#24132b'; g.fillRect(x - 3, y - 11, 6, 12); g.fillStyle = '#7a4a2c'; g.fillRect(x - 2, y - 11, 4, 11); g.fillStyle = '#a5683c'; g.fillRect(x - 2, y - 11, 1, 11);
      const [d, m, l] = r() < 0.8 ? ['#2f5a38', '#47803f', '#74ab54'] : ['#8a4a2a', '#c4743a', '#eba552'];
      blob(0, -19, 12.4, 11.4, '#24132b'); blob(0, -26, 8.4, 7.4, '#24132b'); blob(0, -19, 11, 10, d); blob(0, -26, 7, 6, m); blob(-1.5, -21, 8.5, 7.5, m); blob(-3, -25, 4.5, 3.4, l);
      g.fillStyle = l; for (const [q, w] of [[-7, -19], [2, -21], [-3, -16], [5, -26], [6, -17]]) g.fillRect(x + q, y + w, 2, 1);
    }
  }
  /** The way past the front doors: trodden at first, then paved. */
  protected pave(g: CanvasRenderingContext2D, s: State, r: () => number): void {
    if (this.bottom === this.camp) return;
    const y0 = this.base - this.camp - KERB + 2, y1 = y0 + 9, from = this.wide ? this.fx + VW - 3 : 0, till = big() ? this.W : VW, ox = this.ox;
    for (let x = from; x < till; x++) for (let y = y0; y < y1; y++) { const e = y === y0 || y === y1 - 1; if (r() < (e ? 0.55 : 0.97)) { g.fillStyle = r() < 0.3 ? '#c8a470' : '#b8925f'; g.fillRect(x, y, 1, 1); } }
    if (this.paved) for (let k = 0; from + k * 10 < till; k++) { const x = from + 1 + k * 10 - (k % 2), y = y0 + 1 + (k % 2) * 3; g.fillStyle = '#6f6878'; g.fillRect(x, y + 1, 8, 4); g.fillStyle = k % 3 ? '#a9a3b4' : '#bdb7c8'; g.fillRect(x, y, 8, 4); }
    if (hasStep(s, 'beds')) for (let k = 0; k < 7; k++) for (const q of [-9, -7, 7, 9]) { const x = ox + 15 + k * HOME_W + q; g.fillStyle = '#3f8a44'; g.fillRect(x, y0 - 2, 1, 3); g.fillStyle = ['#ff7f8e', '#ffd34f', '#fff5e4', '#c79bff'][(k + q + 9) % 4]; g.fillRect(x - 1, y0 - 4, 2, 2); }
  }
  /** Everybody's home, what is being built on it, and what the village has got so far. */
  protected town(s: State, vh: number, things: { y: number; draw: () => void }[]): void {
    const lg = this.lg, t = this.t, homes = this.homes(s);
    for (const q of homes) {
      const x = Math.round(q.x * this.W), y = Math.round(q.y * vh), site = s.raise?.who === q.who;
      things.push({ y: y - 1, draw: () => {
        lg.fillStyle = 'rgba(20,8,30,.28)'; lg.beginPath(); lg.ellipse(x, y, 11, 2.4, 0, 0, 6.3); lg.fill();
        lg.drawImage(homeArt(q.who, q.lv), x - HOME_W / 2, y - HOME_H + 2);
        if (q.lv > 2) for (let k = 0; k < 3; k++) { const a = (t * 0.32 + k / 3 + x * 0.013) % 1; lg.globalAlpha = 0.6 * (1 - a); lg.fillStyle = '#fff5e4'; lg.fillRect(Math.round(x + 5 + Math.sin(a * 5 + x) * 2), Math.round(y - (q.lv > 3 ? 27 : 21) - a * 11), a < 0.5 ? 2 : 3, 2); }
        lg.globalAlpha = 1;
        if (site && !homeReady(s)) { lg.fillStyle = '#5a3a26'; for (const k of [-11, 10]) lg.fillRect(x + k, y - 24, 2, 25); lg.fillStyle = '#c69a5c'; for (const k of [-21, -11]) lg.fillRect(x - 12, y + k, 25, 2); }
      } });
    }
    if (!homes.length) return;
    const kerb = this.base - this.camp - KERB, ox = this.ox;
    for (const id of Object.keys(STANDS)) if (hasStep(s, id)) things.push({ y: kerb + 6, draw: () => stepArt(lg, id, ox + STANDS[id], kerb + 7, t) });
    if (hasStep(s, 'lights')) things.push({ y: kerb + 1, draw: () => {
      for (let x = 0; x < VW; x++) { const sag = Math.sin(((x % 48) / 48) * Math.PI) * 5; lg.fillStyle = '#24132b'; lg.fillRect(ox + x, Math.round(kerb - HOME_H - 1 + sag), 1, 1); if (x % 12 === 6) { const on = Math.sin(t * 2 + x) > -0.6; lg.fillStyle = on ? ['#ffd34f', '#ff9a5c', '#ff7f8e'][(x / 6) % 3 | 0] : '#8a6a4a'; lg.fillRect(x - 1, Math.round(kerb - HOME_H + sag), 3, 3); if (on) { lg.globalAlpha = 0.18; lg.beginPath(); lg.arc(x, kerb - HOME_H + 2 + sag, 5, 0, 6.3); lg.fill(); lg.globalAlpha = 1; } } }
    } });
  }
  pop(i: number, text: string, color: string): void {
    const [x, y] = this.at(i);
    this.pops.push({ x, y: y - 30, t: 0, text, color });
    for (let k = 0; k < 12; k++) this.bits.push({ x, y: y - 14, vx: (Math.random() - 0.5) * 80, vy: -30 - Math.random() * 60, t: 0, c: color });
  }

  frame(dt: number, s: State, st: Stats): void {
    this.t += dt;
    if (!this.ground) return;
    const lg = this.lg, g = this.g, z = this.z, t = this.t;
    lg.imageSmoothingEnabled = false;
    lg.drawImage(this.ground, 0, 0);
    const inRow = (i: number): boolean => { const q = Math.floor(i / COLS); return q >= this.rows[0] && q <= this.rows[1]; };
    const things: { y: number; draw: () => void }[] = [];
    const fr = Math.floor(t * 5);
    s.base.forEach((p, i) => {
      if (!p || !inRow(i)) return;
      const [x, y] = this.at(i);
      things.push({ y, draw: () => {
        lg.fillStyle = 'rgba(20,8,30,.28)';
        lg.beginPath(); lg.ellipse(x, y, 16, 4, 0, 0, 6.3); lg.fill();
        lg.save();
        if (p.lv === 0) lg.globalAlpha = 0.45;
        if (i === this.moving) lg.globalAlpha = 0.5;
        const img = building(p.b, tierOf(p.lv), 0.74)[fr % 4];
        lg.drawImage(img, Math.round(x - 36), Math.round(y - 66));
        lg.restore();
        if (p.left > 0) {
          lg.fillStyle = '#5a3a26';
          for (const q of [-15, 14]) lg.fillRect(x + q, y - 27, 2, 28);
          lg.fillStyle = '#c69a5c';
          for (const q of [-24, -13, -2]) lg.fillRect(x - 16, y + q, 33, 2);
        }
      } });
      if (p.worker && s.owned[p.worker]) {
        const id = p.worker, o = s.owned[id], a = t * 0.8 + i * 1.7, wx = x + Math.sin(a) * 12, wy = y + 4 + Math.sin(a * 0.7) * 1.5;
        things.push({ y: wy, draw: () => this.walker(id, formOf(o.lv), skinOf(o), wx, wy, Math.cos(a) > 0, 0.42, i) });
      }
    });
    const [h0, h1] = [this.top + 8, this.top + (this.rows[1] - this.rows[0] + 1) * TH];
    s.team.forEach((id, k) => {
      const o = s.owned[id], a = t * (0.17 + k * 0.04) + k * 2.1;
      const x = this.fx + VW / 2 + Math.sin(a) * VW * 0.4, y = (h0 + h1) / 2 + Math.sin(a * 1.7 + k) * (h1 - h0) * 0.36;
      things.push({ y, draw: () => this.walker(id, formOf(o.lv), skinOf(o), x, y, Math.cos(a) > 0, 0.48, k) });
    });
    const vh = this.low.height;
    this.town(s, vh, things);
    for (const p of this.spots(s)) {
      const y = p.y * vh, at = p.x * this.W, right = at - this.ox > VW / 2;
      // Pim never stands still, and Bram walks his round.
      const roam = roams(p.who), a = this.phase(p.who), x = at + Math.sin(a) * roam, going = roam > 0 && Math.abs(Math.cos(a)) > 0.25;
      const img = figure(p.who, going ? Math.floor(t * 7) % 2 : 0), hop = !going && p.news ? Math.abs(Math.sin(t * 4 + at)) * 1.6 : 0;
      things.push({ y, draw: () => {
        lg.fillStyle = 'rgba(20,8,30,.3)'; lg.beginPath(); lg.ellipse(x, y, 7, 2, 0, 0, 6.3); lg.fill();
        lg.save(); lg.translate(Math.round(x), Math.round(y - hop)); if (roam ? Math.cos(a) < 0 : right) lg.scale(-1, 1);
        lg.drawImage(img, -Math.round(img.width / 2), -img.height + 2, img.width, img.height + (Math.sin(t * 2 + at) > 0.4 ? 1 : 0)); lg.restore();
        this.work(p.who, Math.round(at), Math.round(y), right ? -1 : 1);
        const pet = p.who === 'pim' ? s.friend : null;
        if (pet) this.walker(pet, formOf(s.owned[pet].lv), skinOf(s.owned[pet]), at + Math.sin(a - 0.9) * 13, y + 1, Math.cos(a - 0.9) > 0, 0.3, 3);
      } });
    }
    if (this.shown) for (let i = 0; i < 6; i++) things.push({ y: 0, draw: () => this.trophy(i, trophyLv(s, i)) });
    if (s.best) things.push({ y: this.base - 14, draw: () => this.fire(this.ox + VW / 2, this.base - 14) });
    this.traces(s);
    things.sort((a, b) => a.y - b.y).forEach((q) => q.draw());

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.low, 0, 0, this.W * z, this.low.height * z);
    g.setTransform(z, 0, 0, z, 0, 0);
    this.overlay(s, st, inRow);
    for (const b of this.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 160 * dt; g.globalAlpha = Math.max(0, 1 - b.t * 1.7); g.fillStyle = b.c; g.fillRect(b.x, b.y, 2, 2); }
    this.bits = this.bits.filter((b) => b.t < 0.6);
    g.globalAlpha = 1;
    for (const p of this.pops) { p.t += dt; g.globalAlpha = Math.max(0, Math.min(1, (1.1 - p.t) * 3)); this.text(p.text, p.x, p.y - p.t * 12, 9, p.color); }
    this.pops = this.pops.filter((p) => p.t < 1.1);
    g.globalAlpha = 1;
  }
  /** Where the hopscotch begins, when it has this many squares. */
  protected chalk(n: number): [number, number] { return [this.ox + VW - 11 - n * 7, this.base - 5]; }
  /** Small things nobody explains: how far the hopscotch goes, and whether there is a kite in the tree. */
  protected traces(s: State): void {
    const g = this.lg, n = s.last === 4 ? 5 : s.ending ? 4 : s.best >= 13 ? 3 : 0, [x0, y] = this.chalk(n);
    for (let k = 0; k < n; k++) {
      // Harmony keeps its lines dead straight. After the silence the last one is only just there.
      const up = s.last === 1 ? 0 : [0, -1, 1, 0, -1][k], x = x0 + k * 7;
      g.globalAlpha = s.last === 2 && k === 3 ? 0.25 : 0.7; g.strokeStyle = '#fff5e4'; g.lineWidth = 1; g.strokeRect(x + 0.5, y - 5.5 + up, 6, 6);
      g.fillStyle = '#fff5e4'; g.fillRect(x + 3, y - 3 + up, 1, 1); if (k > 0) g.fillRect(x + 2, y - 4 + up, 1, 1); if (k > 1) g.fillRect(x + 4, y - 2 + up, 1, 1); if (k > 2) g.fillRect(x + 4, y - 4 + up, 1, 1); if (k > 3) g.fillRect(x + 2, y - 2 + up, 1, 1);
    }
    g.globalAlpha = 1;
    if (gateOpen(s)) {
      // The bowl stands at the edge of the light. Prints say that somebody has been.
      const bx = this.ox + 10, by = this.base - 5, x = s.gate.guest, full = bowlOut(s);
      g.fillStyle = 'rgba(20,8,30,.28)'; g.beginPath(); g.ellipse(bx, by + 2, 8, 2, 0, 0, 6.3); g.fill();
      g.fillStyle = '#24132b'; g.fillRect(bx - 7, by - 5, 14, 3); g.fillRect(bx - 6, by - 2, 12, 2); g.fillRect(bx - 4, by, 8, 2);
      g.fillStyle = full ? FOODS[x!.out!].color : '#7a4224'; g.fillRect(bx - 6, by - 4, 12, 1); g.fillStyle = '#c9743f'; g.fillRect(bx - 6, by - 3, 12, 1); g.fillRect(bx - 5, by - 2, 10, 1); g.fillRect(bx - 3, by - 1, 6, 2);
      if (!full) { g.fillStyle = '#24132b'; for (const [q, w] of [[-3, -9], [1, -13], [-4, -18], [0, -23]]) { g.fillRect(bx + q, by + w, 2, 1); g.fillRect(bx + q - 1, by + w - 2, 1, 1); g.fillRect(bx + q + 2, by + w - 2, 1, 1); } }
    }
    if (s.seen.includes('s114')) {
      const kx = this.ox + 9 + Math.sin(this.t * 1.1) * 1.4, ky = this.base - this.camp + 10 + Math.sin(this.t * 1.7);
      g.fillStyle = '#24132b'; g.beginPath(); g.moveTo(kx, ky - 7); g.lineTo(kx + 6, ky); g.lineTo(kx, ky + 8); g.lineTo(kx - 6, ky); g.fill(); g.fillStyle = '#e0533d'; g.beginPath(); g.moveTo(kx, ky - 5); g.lineTo(kx + 4, ky); g.lineTo(kx, ky + 6); g.lineTo(kx - 4, ky); g.fill(); g.fillStyle = '#ffd34f'; g.fillRect(kx - 0.5, ky - 4, 1, 9);
      for (let k = 1; k < 5; k++) g.fillRect(kx + Math.sin(this.t * 2 + k) * 1.6, ky + 7 + k * 3, 1, 1);
    }
  }
  protected phase = (who: Who): number => this.t * (who === 'pim' ? 1.9 : 0.7);
  /** What everyone is busy with, right beside them. */
  protected work(who: Who, x: number, y: number, dir: number): void {
    const g = this.lg, t = this.t, img = tool(who);
    if (!img) return;
    const px = x + dir * 11, hit = (t * 0.9) % 1;
    g.fillStyle = 'rgba(20,8,30,.25)'; g.beginPath(); g.ellipse(px, y + 1, 6, 1.6, 0, 0, 6.3); g.fill();
    g.drawImage(img, px - Math.round(img.width / 2), y - img.height + 3 - (who === 'jory' && hit < 0.18 ? 1 : 0));
    const puff = (c: string, n: number, top: number, rise: number): void => { g.fillStyle = c; for (let k = 0; k < n; k++) { const q = (t * 0.5 + k / n) % 1; g.fillRect(Math.round(px + Math.sin(q * 6 + k * 2) * 2.5), Math.round(y - top - q * rise), q < 0.5 ? 2 : 1, 1); } };
    if (who === 'rook' && hit < 0.3) { g.fillStyle = hit < 0.15 ? '#fff3c4' : '#ff9a3c'; for (let k = 0; k < 5; k++) g.fillRect(Math.round(px + (k - 2) * (2 + hit * 14)), Math.round(y - 9 - Math.sin((hit / 0.3) * 3.1) * (3 + (k % 3) * 2)), 1, 1); }
    if (who === 'ilse') puff('rgba(220,255,200,.75)', 4, 9, 12);
    if (who === 'hale') puff('rgba(255,255,255,.6)', 2, 9, 7);
    if (who === 'tam' || who === 'mourne' || who === 'quill') { g.globalAlpha = 0.2 + 0.06 * Math.sin(t * 5 + x); g.fillStyle = '#ffd77a'; g.beginPath(); g.arc(px, y - 9, 8, 0, 6.3); g.fill(); g.globalAlpha = 1; }
  }
  /** Six plinths for six bosses. Empty ones wait. */
  trophyX = (i: number): number => (this.fx + 18 + i * ((VW - 36) / 5)) / this.W;
  /** The line the trophies stand on, and the bowl at the gate, in shares of the drawing. */
  get trophyY(): number { return (this.lift + 38) / this.low.height; }
  get bowl(): [number, number] { return [(this.ox + 10) / this.W, (this.base - 5) / this.low.height]; }
  protected trophy(i: number, n: number): void {
    const g = this.lg, x = Math.round(this.trophyX(i) * this.W), y = this.lift + 37, gold = n > 1;
    g.fillStyle = 'rgba(20,8,30,.3)'; g.beginPath(); g.ellipse(x, y + 1, 10, 2.5, 0, 0, 6.3); g.fill();
    g.fillStyle = '#24132b'; g.fillRect(x - 9, y - 8, 18, 9); g.fillStyle = gold ? '#e0a22e' : '#8e879c'; g.fillRect(x - 8, y - 7, 16, 7); g.fillStyle = gold ? '#ffe08a' : '#c4bfd0'; g.fillRect(x - 8, y - 7, 16, 2);
    if (!n) return;
    const img = still(REGIONS[i].boss.species, 2, gold ? 'gild' : 'wild', 0.3);
    g.drawImage(img, x - Math.round(img.width / 2), y - 7 - img.height + Math.round(FOOT * 0.3));
  }
  protected fire(x: number, y: number): void {
    const g = this.lg, f = Math.floor(this.t * 9), wob = [0, 1, 0, -1][f % 4];
    g.globalAlpha = 0.16 + 0.05 * Math.sin(this.t * 6); g.fillStyle = '#ffc25a'; g.beginPath(); g.ellipse(x, y - 4, 30, 15, 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#24132b'; g.fillRect(x - 9, y - 3, 18, 5); g.fillStyle = '#7a4a2c'; g.fillRect(x - 8, y - 2, 16, 3); g.fillStyle = '#a5683c'; g.fillRect(x - 8, y - 2, 6, 1); g.fillRect(x + 2, y - 2, 5, 1);
    for (const [c, w, hgt] of [['#d8401f', 11, 15], ['#ff8a2a', 8, 11], ['#ffd34f', 5, 7], ['#fff3c4', 2, 3]] as const) {
      g.fillStyle = c;
      for (let k = 0; k < hgt; k++) { const q = Math.max(1, Math.round(w * (1 - (k / hgt) ** 1.6))), sx = Math.round(x - q / 2 + (k > hgt * 0.45 ? wob * (k / hgt) * 1.6 : 0)); g.fillRect(sx, y - 3 - k, q, 1); }
    }
    for (let k = 0; k < 3; k++) { const a = (this.t * 0.7 + k / 3) % 1; g.fillStyle = a < 0.6 ? '#ffd34f' : '#ff8a2a'; g.fillRect(Math.round(x + Math.sin(a * 7 + k * 2) * 4), Math.round(y - 16 - a * 16), 1, 1); }
  }
  protected walker(id: string, form: number, skin: Skin, x: number, y: number, right: boolean, size: number, k: number): void {
    const g = this.lg, img = frameAt(id, Math.min(1, form), skin, size, Math.floor(this.t * 5) + k);
    g.fillStyle = 'rgba(20,8,30,.3)';
    g.beginPath(); g.ellipse(x, y, 6, 1.8, 0, 0, 6.3); g.fill();
    g.save();
    g.translate(Math.round(x), Math.round(y + FOOT - Math.abs(Math.sin(this.t * 7 + k)) * 2));
    g.scale(right ? 1 : -1, 1);
    g.drawImage(img, -Math.round(img.width / 2), -img.height);
    g.restore();
  }
  protected text(v: string, x: number, y: number, size: number, color: string): void {
    const g = this.g;
    g.font = `800 ${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = size * 0.32;
    g.strokeStyle = '#24132b';
    g.strokeText(v, x, y);
    g.fillStyle = color;
    g.fillText(v, x, y);
  }
  protected overlay(s: State, st: Stats, inRow: (i: number) => boolean): void {
    const g = this.g, open = landCount(s), t = this.t;
    for (const p of this.spots(s)) {
      const x = p.x * this.W + Math.sin(this.phase(p.who)) * roams(p.who), y = p.y * this.low.height;
      this.text(CALL[p.who] ?? '', p.x * this.W, y + 6.5, 7, '#fff5e4');
      if (p.news) this.news(x, y - (p.who === 'pim' ? 29 : p.who === 'journal' ? 18 : p.who === 'lantern' ? 26 : 36), p.news);
    }
    if (s.raise) {
      const q = this.homes(s).find((k) => k.who === s.raise!.who), left = s.raise.left;
      if (q && left <= 0) this.news(q.x * this.W, q.y * this.low.height - HOME_H - 3, 'done');
      else if (q) this.text(left >= 3600 ? `${Math.floor(left / 3600)}h ${Math.floor((left % 3600) / 60)}m` : left >= 60 ? `${Math.floor(left / 60)}m` : `${Math.ceil(left)}s`, q.x * this.W, q.y * this.low.height - HOME_H - 1, 6.6, '#ffe39a');
    }
    // Bonds between neighbours: green helps, red hurts.
    s.base.forEach((p, i) => {
      if (!p || p.lv < 1 || !inRow(i)) return;
      for (const j of neighbours(i)) {
        const q = s.base[j], v = q && q.lv > 0 ? BUILD[p.b].near[q.b] : 0;
        if (!v || (this.sel >= 0 && this.sel !== i && this.sel !== j)) continue;
        const [ax, ay] = this.at(i), [bx, by] = this.at(j), mx = (ax + bx) / 2, my = (ay + by) / 2 - (ay === by ? 4 : 6);
        g.fillStyle = '#24132b'; g.beginPath(); g.arc(mx, my, 4.2, 0, 6.3); g.fill();
        g.fillStyle = v > 0 ? '#5fd07a' : '#ff7b72'; g.beginPath(); g.arc(mx, my, 3.3, 0, 6.3); g.fill();
        g.fillStyle = '#fff'; g.fillRect(mx - 1.9, my - 0.6, 3.8, 1.2); if (v > 0) g.fillRect(mx - 0.6, my - 1.9, 1.2, 3.8);
      }
    });
    const what = this.placing ?? (this.moving >= 0 ? s.base[this.moving]?.b ?? null : null);
    const ghost = this.moving >= 0 ? { ...s, base: s.base.map((p, i) => (i === this.moving ? null : p)) } : s;
    const best = what ? bestTile(ghost, what) : -1;
    LAND.slice(0, open).forEach((i) => {
      if (!inRow(i)) return;
      const [x, y] = this.at(i), p = s.base[i];
      if (what && !ghost.base[i]) {
        const v = nearFor(ghost, i, what);
        g.strokeStyle = i === best ? '#ffe14f' : '#fff'; g.lineWidth = 1.6; g.globalAlpha = 0.65 + 0.3 * Math.sin(t * 5);
        g.beginPath(); g.roundRect(x - TW / 2 + 3, y - TH + 11, TW - 6, TH - 6, 5); g.stroke(); g.globalAlpha = 1;
        this.text(v ? `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%` : '·', x, y - 11, 9, v > 0 ? '#9ff0a0' : v < 0 ? '#ff9d9d' : '#fff');
      } else if (!p && !what) this.text('+', x, y - 11, 15, 'rgba(255,245,228,.75)');
      if (i === this.sel) { g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.roundRect(x - TW / 2 + 2, y - TH + 10, TW - 4, TH - 4, 5); g.stroke(); }
      if (!p) return;
      if (p.lv > 0) { this.tag(String(p.lv), x + 12, y + 3); }
      const kind = BUILD[p.b].makes;
      if (p.left > 0) {
        const w = 28;
        g.fillStyle = '#24132b'; g.beginPath(); g.roundRect(x - w / 2 - 1, y - 38, w + 2, 9, 3); g.fill();
        this.text(p.left >= 3600 ? `${Math.floor(p.left / 3600)}h ${Math.floor((p.left % 3600) / 60)}m` : p.left >= 60 ? `${Math.floor(p.left / 60)}m ${Math.floor(p.left % 60)}s` : `${Math.ceil(p.left)}s`, x, y - 33, 6.6, '#ffe39a');
      } else if (kind && p.bank >= 1 && p.bank >= bankCap(s, i, p, st) * 0.04) {
        const bob = Math.sin(t * 4 + i) * 1.5, full = p.bank >= bankCap(s, i, p, st) * 0.98;
        g.font = `800 6.6px ${FONT}`;
        const w = g.measureText(fmt(p.bank)).width + 12, l = x - w / 2, top = y - 34 + bob;
        g.fillStyle = '#24132b'; g.beginPath(); g.roundRect(l - 1, top - 1, w + 2, 11, 5.5); g.fill();
        g.fillStyle = full ? '#ffc23d' : '#fff5e4'; g.beginPath(); g.roundRect(l, top, w, 9, 4.5); g.fill();
        g.fillStyle = { essence: '#e58a14', timber: '#8a5b3a', stone: '#7d7788' }[kind]; g.fillRect(l + 3, top + 2.3, 4.4, 4.4);
        g.fillStyle = '#24132b'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(fmt(p.bank), l + 9, top + 5);
      }
    });
  }
  /** Yellow: something to hear. White: someone wants to ask you. Green: a favour is done. */
  protected news(x: number, y: number, kind: News): void {
    const g = this.g, b = Math.sin(this.t * 5 + x) * 1.2;
    g.fillStyle = '#24132b'; g.beginPath(); g.arc(x, y + b, 6, 0, 6.3); g.fill();
    g.fillStyle = { talk: '#ffe14f', ask: '#fff5e4', done: '#6fdc82' }[kind]; g.beginPath(); g.arc(x, y + b, 5, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(x - 2, y + b + 4); g.lineTo(x + 2, y + b + 4); g.lineTo(x, y + b + 7.5); g.fill();
    g.fillStyle = '#24132b';
    if (kind === 'talk') { g.fillRect(x - 0.9, y + b - 3, 1.8, 3.6); g.fillRect(x - 0.9, y + b + 1.5, 1.8, 1.6); }
    else if (kind === 'ask') { g.font = `800 8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + b + 0.6); }
    else { g.strokeStyle = '#24132b'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 2.3, y + b + 0.2); g.lineTo(x - 0.6, y + b + 2); g.lineTo(x + 2.5, y + b - 1.8); g.stroke(); }
  }
  protected tag(v: string, x: number, y: number): void {
    const g = this.g;
    g.fillStyle = '#24132b'; g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill();
    g.fillStyle = '#fff5e4'; g.font = `800 6.6px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, x, y + 0.4);
  }
}
