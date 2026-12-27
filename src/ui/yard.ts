import { COLS, type BuildId, type Who } from '../core/data';
import { formOf, skinOf, type Stats } from '../core/calc';
import type { State } from '../core/state';
import { FOODS, bowlOut, gateOpen } from '../core/gate';
import { FOOT, frameAt, type Skin } from './creatures';
import { building, tierOf } from './world';
import { peopleHere } from '../core/tale';
import { newsOf, type News } from '../core/folk';
import { HOUSES, hasStep, homeLv, homeReady, residents } from '../core/homes';
import { HOME_H, HOME_W, homeArt, stepArt } from './homeart';
import { figure, tool } from './portraits';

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

interface Pop { x: number; y: number; t: number; text: string; color: string }

/** The sanctuary seen from above: a grid of plots where creatures walk and work, and the village around the fire. The land under it, and everything that is written on it, is in kit/stead.ts. */
export abstract class Yard {
  protected g: CanvasRenderingContext2D;
  protected low = document.createElement('canvas');
  protected lg = this.low.getContext('2d', { alpha: false })!;
  protected z = 2;
  protected dpr = 1;
  protected t = 0;
  protected rows: [number, number] = [1, 3];
  /** Room above the plots. */
  protected top = 32;
  /** Room below the plots for the fire and everyone around it. */
  protected bottom = 54;
  protected camp = 54;
  /** The drawing itself, in its own pixels. */
  protected W = VW;
  /** Where the plots and the village start from the left, and the lowest line of the village. */
  protected fx = 0;
  protected ox = 0;
  protected base = 0;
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
  abstract layout(s: State): void;
  /** Where a plot is, in shares of the drawing: left, top, width, height. */
  plot(i: number): [number, number, number, number] {
    const vh = this.low.height;
    return [(this.fx + PAD + (i % COLS) * TW) / this.W, (this.top + (Math.floor(i / COLS) - this.rows[0]) * TH) / vh, TW / this.W, TH / vh];
  }
  protected at(i: number): [number, number] {
    return [this.fx + PAD + (i % COLS) * TW + TW / 2, this.top + (Math.floor(i / COLS) - this.rows[0]) * TH + TH - 7];
  }
  protected abstract paint(s: State, vh: number): void;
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
  protected abstract chalk(n: number): [number, number];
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
  /** The bowl at the gate, in shares of the drawing. */
  get bowl(): [number, number] { return [(this.ox + 10) / this.W, (this.base - 5) / this.low.height]; }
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
  protected abstract text(v: string, x: number, y: number, size: number, color: string): void;
  protected abstract overlay(s: State, st: Stats, inRow: (i: number) => boolean): void;
  /** Yellow: something to hear. White: someone wants to ask you. Green: a favour is done. */
  protected abstract news(x: number, y: number, kind: News): void;
}
