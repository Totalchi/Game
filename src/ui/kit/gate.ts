import { SP, WARDS, type Ward } from '../../core/data';
import type { Grade } from '../../core/fight';
import { fmt } from '../../core/num';
import { GROW, growAt, type Note, type Run } from '../../night/core';
import { SKY, Stage, gilded, type Live, type Seat } from '../../night/stage';
import { FOOT, bodyOf, flash, frameAt, still } from '../creatures';
import { unit } from '../dom';
import { big } from '../gear';
import { flame } from '../flame';
import { hex, mix, type RGB } from '../pixel';
import { land, seeded } from '../world';
import { arena, bayer } from './arena';
import { EDGE as RIM, LETTER, letter, type Metal } from './letters';
import { css, lookOf, moonlit, thing, type Prop } from './map';
import { chip, medal, MEDAL } from './signs';
import { K, PX, SIGN, TONE } from './skin';

/**
 * The gate. The clock and the hands are in src/night (play.ts, stage.ts); this is the picture: the land of the road by night,
 * and in front of it a wall with an oak gate on which the four wards hang.
 * All of it is painted in the dots of the boards around it, and blown up in one go. Only words are written afterwards, on top.
 * A phone held upright has no room beside the gate: there the gate is as wide as the screen, and your side stands along the paths, where these grow narrow.
 */
const BOLD = '"Ward Bold", "Ward", system-ui, sans-serif';
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
/** Sizes a creature has while it comes closer, how narrow the paths are at the far end, and how much slower things fly than on a phone, where a pixel is smaller than a dot. */
const NEAR = [0.48, 0.58, 0.68, 0.78, 0.88], FAR = 0.44, SLOW = 0.4;
/** Where the groups on your side stand: how far out from the paths, and how close by. */
const SEAT: readonly (readonly [number, number])[] = [[0.27, 1], [0.76, 0.84], [0.3, 0.6], [0.8, 0.46], [0.32, 0.26]];
/** Under a title they stay low, clear of the words above them. Whoever finds no seat there is not shown. */
const FRONT: typeof SEAT = [[0.27, 1], [0.8, 0.97], [0.53, 0.8]];
/** On an upright phone: how close by the rows at the edge of the screen stand, in a night and under the title. */
const EDGES = [0.7, 0.49, 0.28, 0.08, 0.86], PEEP = [0.62, 0.16];
/** The colour of the hours: dusk, evening, midnight, before dawn, dawn, day. By night the land is blue already, so none of them may be yellow: that would only make it grey. */
const HOUR: readonly (readonly [number, string])[] = [[0, '#f6bdf0'], [0.22, '#dcbcff'], [0.5, '#b0c4ff'], [0.82, '#cbc4ff'], [1, '#ffcdee'], [1.2, '#ffffff']];
/** When the sun is only just gone, or almost there, the land still has its own colours. */
const EDGE: readonly (readonly [number, string])[] = [[0, '#a98cd0'], [0.1, '#9a86d0'], [0.92, '#a596dc'], [1, '#d3addb'], [1.2, '#ffffff']];
const LEVELS = 8;
interface Said { text: string; x: number; y: number; size: number; color: string; alpha: number; soft: boolean }

const page = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')!]; };
/** Where k lies in a row of hours, and how far on the way to the next one. */
function between<T extends readonly [number, ...string[]]>(row: readonly T[], k: number): [T, T, number] { let i = 0; while (i < row.length - 2 && k > row[i + 1][0]) i++; return [row[i], row[i + 1], clamp((k - row[i][0]) / (row[i + 1][0] - row[i][0]))]; }
/** Small drawings of whole dots. */
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], LAMP = ['..###..', '..#.#..', '.#####.', '#ooooo#', '#owwwo#', '#owwwo#', '#owwwo#', '#ooooo#', '.#####.'], ZED = ['####', '..#.', '.#..', '####'];

/** Silver by moonlight, and what a letter turns into on its beat: the metal of one of the four wards. */
const MOON: Metal = { tones: ['#ffffff', '#f1f0ff', '#d3d3fb', '#a9a8e8', '#7a75c4', '#524b98'], top: '#ffffff', left: '#ffffff', low: '#332a68', right: '#4d4596', rim: '#2b2058' };
const cast4 = (el: Ward): Metal => { const [a, b, c, d] = SIGN[el]; return { tones: ['#ffffff', a, a, b, c, d], top: '#ffffff', left: '#ffffff', low: d, right: c, rim: d }; };

export class Rampart extends Stage {
  /** The name of the game, line by line, which stands in front of the night while it plays itself. */
  name: readonly string[] = [];
  private brass: HTMLCanvasElement[][] = []; private high = 1;
  private low = document.createElement('canvas');
  private lg = this.low.getContext('2d', { alpha: false })!;
  private top: CanvasRenderingContext2D;
  /** Real pixels per dot, and dots per pixel of the page. */
  private Z = 4; private ratio = 0.25;
  private size = '';
  private words: Said[] = [];
  private run: Run | null = null;
  private beatNow = 0; private onWay = 1500;
  private glowed: HTMLCanvasElement[] = []; private darkened: HTMLCanvasElement[] = []; private lanes: HTMLCanvasElement[] = []; private mist: HTMLCanvasElement | null = null;
  private lampAt = ''; private hour = 0;
  /** Held upright, how wide one path is at the gate, and where the name begins. */
  private tall = false; private path = 38; private brow = 0;
  protected readonly jolt: number = 5;

  constructor(cv: HTMLCanvasElement) { super(cv); this.top = this.g; this.g = this.lg; }

  resize(): void {
    const cv = this.cv, w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight), dpr = window.devicePixelRatio || 1;
    // A slow phone gets fewer pixels per dot. The dots stay as large as they were, so nothing in the picture moves.
    const Z = Math.max(1, Math.min(K, Math.round((K * this.sharp) / dpr))), wide = Math.round((w * dpr * Z) / K), high = Math.round((h * dpr * Z) / K);
    if (cv.width !== wide || cv.height !== high) { cv.width = wide; cv.height = high; this.Z = Z; }
    // The page says in its own pixels how far the board at the top comes down, and how much it covers below.
    const dots = (v: number): number => Math.ceil((v * dpr) / K), above = dots(this.hem[0]);
    this.roof = dots(this.roof); this.floor = dots(this.floor);
    const key = `${w}|${h}|${dpr}|${K}|${this.roof}|${this.floor}|${this.hem}|${this.mute}|${this.beside(K / dpr)}`;
    if (key === this.size) return;
    this.size = key;
    this.ratio = dpr / K;
    this.w = this.low.width = Math.ceil(Math.round(w * dpr) / K); this.h = this.low.height = Math.ceil(Math.round(h * dpr) / K);
    this.z = 1; this.dpr = 1;
    const tall = (this.tall = this.h > this.w), thumbs = !this.mute && matchMedia('(pointer: coarse)').matches, all = this.name.join(''), under = this.mute && !!all;
    this.cx = Math.round(this.w / 2);
    // For thumbs the wards hang further apart: each in the middle of the part of the screen that belongs to it.
    this.col = Math.round(tall ? clamp(this.w * 0.225, 36, 84) : thumbs ? clamp(this.w * 0.19, 46, 84) : clamp(this.w * 0.092, 38, 46)); this.R = MEDAL >> 1;
    // Behind the title of a phone on its side they lie between two columns, closer together when little is free, and never under the one on the right.
    if (under && !tall && !big()) {
      const [left, right] = this.beside(K / dpr), from = (this.hem[3] + left) * this.ratio, to = (w - this.hem[1] - right) * this.ratio;
      this.col = Math.round(clamp((to - from - MEDAL - 2) / 3, 37, this.col)); this.cx = Math.round(Math.min((from + to) / 2, to - MEDAL / 2 - 1 - this.col * 1.5));
    }
    this.path = Math.min(this.col, 48);
    // The page starts below the name, wherever that ends in this window. Upright it is one line, as wide as the screen.
    if (all) {
      this.brass = []; this.brow = above;
      this.high = tall ? clamp((this.w - 14 - all.length * 2) / [...all].reduce((q, ch) => q + LETTER[ch].w, 0), 0.8, 1.6) : clamp(this.h / 190, 1, 1.4);
      const low = above + 13 + (tall ? 1 : this.name.length) * (Math.round(24 * this.high) + 4);
      this.cv.parentElement?.style.setProperty('--below', `${(low * K) / dpr}px`);
      if (under && tall) this.roof = low + 6;
    }
    this.wardY = this.h - this.floor - (!this.mute ? 43 : tall ? this.R + 5 : 30);
    this.topY = Math.round(Math.min(this.roof + (big() ? clamp(this.h * 0.24, 42, 64) : clamp(this.h * 0.18, 32, 58)), this.wardY - 70));
    this.sky = -1; this.lampAt = ''; this.mist = null;
    for (const s of this.seats) [s.x, s.y] = this.seatAt(this.seats.indexOf(s));
  }
  at(lane: number, p: number): [number, number] { return [Math.round(this.cx + (lane - 1.5) * this.col * lerp(FAR, 1, p)), lerp(this.topY, this.wardY, p)]; }
  /** Whoever touches a ward means that ward, and everything above, below and beside it belongs to it as well. */
  laneOf(x: number): number { return Math.round(clamp((x * this.ratio - this.cx) / this.col + 1.5, 0, 3)); }
  /** A low window has room for one row less under its title. */
  private get front(): typeof SEAT { return this.h < 215 ? FRONT.slice(0, 2) : FRONT; }
  /** Half the width of all four paths together, seen that far away. */
  private edge(p: number): number { return (this.col * 1.5 + this.path / 2) * lerp(FAR, 1, p); }
  protected seatAt(i: number): [number, number] {
    if (this.tall) { const row = this.name.length && this.mute ? PEEP : EDGES, b = row[(i >> 1) % row.length]; return [Math.round(this.cx + (i % 2 ? 1 : -1) * (this.w / 2 - 14)), Math.round(lerp(this.topY, this.wardY, b))]; }
    const row = this.name.length && this.mute ? this.front : SEAT, [a, b] = row[(i >> 1) % row.length], out = this.edge(b) + 7, room = this.w / 2 - out - 6;
    return [Math.round(this.cx + (i % 2 ? 1 : -1) * (out + Math.max(20, room * a))), Math.round(lerp(this.topY, this.wardY, b))];
  }
  warm(ids: string[]): void { for (const id of ids) for (const s of NEAR) still(id, 0, 'wild', s); }
  graded(n: Note, g: Grade, text: string, p: number): void { super.graded(n, g, text === 'PERFECT' ? 'Perfect!' : text, p); }

  // ------------------------------------------------------------ the place, once for every wave
  scenery(k: number, place: string): void {
    if (!this.size || (Math.abs(k - this.sky) < 0.004 && place === this.place)) return;
    this.sky = k; this.place = place;
    const day = k > 1.05, sunny = k < 0.1 || k > 0.92, base = place.replace(/2$/, ''), id = sunny ? base : `${base}2`, W = this.w, H = this.h, gy = Math.round(this.topY) - 10, a = arena(id, W, H, gy, [H, 3]), c = this.back, l = land(id), r = seeded(base.length * 31 + 7);
    c.width = W; c.height = H;
    const g = c.getContext('2d', { alpha: false })!;
    this.heaven(g, k, gy, l.theme.sun?.c ?? '#fff3c4');
    l.layers.forEach((im, n) => { for (let x = -((n * 97 + 40) % im.width); x < W; x += im.width) g.drawImage(im, x, gy - 96 + n * 2); });
    g.drawImage(a.ground, 0, gy);
    // Flowers do not shine by night.
    if (!sunny) { g.globalCompositeOperation = 'darken'; g.fillStyle = css(mix(hex(lookOf(id).look.land[2]), [255, 255, 255], 0.1)); g.fillRect(0, gy, W, H - gy); g.globalCompositeOperation = 'source-over'; }
    this.wood(g, id, gy, r);
    const [h0, h1, q] = between(sunny ? EDGE : HOUR, k), hue = mix(hex(h0[1]), hex(h1[1]), q);
    this.roads(g, id, r, hue);
    this.wall(g, sunny, r);
    // Everything takes the colour of the hour.
    if (!sunny) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.24; g.drawImage(c, 0, 0); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'multiply'; g.fillStyle = css(hue); g.fillRect(0, gy - 60, W, H); g.globalCompositeOperation = 'source-over';
    if (!day) this.last(g, k, gy);
    this.hour = k;
    this.lampAt = '';
  }
  /** Sky, stars and the moon, which crosses it while the night passes. */
  private heaven(g: CanvasRenderingContext2D, k: number, gy: number, sun: string): void {
    const W = this.w, hor = gy + 4, [a, b, q] = between(SKY, k), cols = [1, 2, 3].map((n) => mix(hex(a[n] as string), hex(b[n] as string), q)), steps = 13, im = g.createImageData(W, hor), r = seeded(9), dark = clamp(1.2 - Math.abs(k - 0.5) * 2.1), day = k > 1.05;
    const stars = new Map<number, number>(); for (let i = 0; i < W / 3; i++) { const v = r(); if (v < 0.2 + dark * 0.8) stars.set(Math.floor(r() * hor * 0.82) * W + Math.floor(r() * W), 0.3 + v * 0.6); }
    const mx = Math.round(W * (day ? 0.5 : 0.08 + 0.84 * k)), my = Math.round(day ? hor - 12 : lerp(hor * 0.62, this.roof + 12, Math.sin(k * 3.14))), mr = day ? 17 : 8, moon = hex(day ? sun : '#fbf6ea');
    for (let y = 0; y < hor; y++) for (let x = 0; x < W; x++) {
      const v = (y / hor) * steps, e = (Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)) / steps, d = Math.hypot(x - mx, y - my), s = stars.get(y * W + x);
      let col: RGB = e < 0.5 ? mix(cols[0], cols[1], e * 2) : mix(cols[1], cols[2], e * 2 - 1);
      if (d < mr) col = !day && (Math.hypot(x - mx + 3, y - my + 2) < 2 || Math.hypot(x - mx - 3, y - my - 2) < 2.5) ? hex('#d6cfe6') : moon;
      else if (d < mr * 2.5 && (d - mr) / (mr * 1.5) < bayer(x, y)) col = mix(col, moon, 0.2);
      else if (s) col = mix(col, [255, 250, 230], s * (0.3 + dark * 0.7));
      const i = (y * W + x) * 4; im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  /** What is left of the light in the sky, lying on the land below it. */
  private last(g: CanvasRenderingContext2D, k: number, gy: number): void {
    const W = this.w, H = this.h, [a, b, q] = between(SKY, k), low = mix(hex(a[3]), hex(b[3]), q), far = Math.round((H - gy) * 0.62), [c, o] = page(W, far + 26), im = o.createImageData(W, far + 26);
    for (let y = 0; y < far + 26; y++) for (let x = 0; x < W; x++) { const v = clamp(y < 26 ? 0.7 : 1 - (y - 26) / far) * 6, e = (Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)) / 6, i = (y * W + x) * 4; im.data[i] = low[0]; im.data[i + 1] = low[1]; im.data[i + 2] = low[2]; im.data[i + 3] = 150 * e; }
    o.putImageData(im, 0, 0); g.globalCompositeOperation = 'soft-light'; g.drawImage(c, 0, gy - 26); g.globalCompositeOperation = 'source-over';
  }
  /** The edge of the wood, open in the middle where they come from, and larger trees that frame the picture on both sides. */
  private wood(g: CanvasRenderingContext2D, id: string, gy: number, r: () => number): void {
    const W = this.w, H = this.h, { look, night } = lookOf(id), all = look.props.reduce((q, [, k]) => q + k, 0), dark = night ? '10,8,34' : '40,20,44';
    const pick = (skip: Prop[]): Prop => { for (let i = 0; i < 40; i++) { let q = r() * all; for (const [p, k] of look.props) if ((q -= k) <= 0) { if (skip.includes(p)) break; return p; } } return look.props[0][0]; };
    const stand = (kind: Prop, x: number, y: number, z: number): void => {
      const im = thing(id, kind, Math.floor(r() * 4), z), R = Math.round(11 * z);
      g.fillStyle = `rgba(${dark},.34)`; for (let j = -Math.round(R * 0.3); j <= R * 0.3; j++) { const e = Math.round(Math.sqrt(Math.max(0, 1 - (j / (R * 0.32)) ** 2)) * R); g.fillRect(Math.round(x) - e, Math.round(y) + j, e * 2, 1); }
      g.drawImage(im, Math.round(x - 24 * z), Math.round(y - 57 * z));
    };
    const haze = mix(hex(land(id).theme.sky[2]), hex(land(id).theme.sky[1]), 0.4);
    for (const [step, y0, z, veil] of [[9, 1, 0.42, 0.42], [14, 4, 0.58, 0.24], [21, 9, 0.8, 0.1]] as const) {
      const [c, q] = page(W, gy + 24), keep = g; g = q;
      for (let x = -10 + r() * step; x < W + 10; x += step * (0.6 + r() * 0.8)) if (Math.abs(x - this.cx) > (z > 0.7 ? this.edge(0.1) + 16 : z > 0.5 ? 26 : 0)) stand(pick(['stump', 'reed']), x, gy + y0 + r() * 3, z);
      g = keep; q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(${haze.map(Math.round).join(',')},${veil})`; q.fillRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0);
    }
    // Nothing of these stands where somebody has to stand.
    const rows: [number, number, number][] = [];
    for (const side of [-1, 1]) for (let y = gy + 18; y < this.wardY - 4; y += 11 + r() * 9) { const v = (y - gy) / (H - gy); rows.push([this.cx + side * (W / 2 - 5 + r() * 9 - v * 3), y, 0.95 + v * 0.75]); }
    for (const [x, y, z] of rows.sort((a, b) => a[1] - b[1])) stand(pick(['stump', 'reed', 'ruin']), x, y, z);
  }
  /** Four paved paths, each in the colour of the ward it leads to. They have to stay red, blue, green and gold at every hour, so most of what the hour takes away is given to them beforehand. */
  private roads(g: CanvasRenderingContext2D, id: string, r: () => number, hue: RGB): void {
    const { look, night } = lookOf(id), T = Math.round(this.topY), B = Math.round(this.wardY) + 4, dark = hex(night ? '#0c0a26' : '#3a1c30'), bed = night ? hex(look.road[1]) : mix(hex(look.road[1]), hex('#7f86a8'), 0.8), rim = mix(hex(look.road[0]), dark, 0.35), im = g.getImageData(0, 0, this.w, this.h), W = this.w;
    const put = (x: number, y: number, c: RGB): void => { if (x < 0 || x >= W || y < 0 || y >= this.h) return; const i = (y * W + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; };
    const spot = this.col > 48 ? Math.round(this.edge(0)) + 12 : 52, deep = (y: number): number => 11 / lerp(FAR, 1, (y - T) / (this.wardY - T)), noise = Array.from({ length: 997 }, () => r()), rnd = (a: number, b: number, c: number): number => noise[(a * 37 + b * 101 + c * 311 + 9970) % 997];
    // Where whoever leads them stands, all of them begin.
    for (let y = -9; y <= 6; y++) for (let x = -spot - 4; x <= spot + 4; x++) { const d = (x / spot) ** 2 + (y / 8.4) ** 2 + (rnd(x + 60, y + 20, 3) - 0.5) * 0.08; if (d > 1) continue; const o = (Math.floor((y + 9) / 3) % 2) * 4; put(this.cx + x, T + y - 1, d > 0.86 ? rim : (y + 9) % 3 === 0 || (x + 60 + o) % 8 === 0 ? mix(bed, dark, 0.58) : mix(bed, dark, 0.3 + rnd(Math.floor((x + 60 + o) / 8), Math.floor((y + 9) / 3), 5) * 0.16)); }
    for (let n = 0; n < 4; n++) {
      const tone = hex(SIGN[WARDS[n]][1]), low = hex(SIGN[WARDS[n]][3]);
      let row = -99, stones = 0;
      for (let y = T; y <= B; y++) {
        const p = (y - T) / (this.wardY - T), s = lerp(FAR, 1, p), v = deep(y), now = Math.floor(v), joint = Math.floor(deep(y + 1)) !== now || Math.floor(deep(y - 1)) !== now && s > 0.7 && false, x0 = this.cx + (n - 1.5) * this.col * s, half = this.path * s * 0.5 - (s > 0.75 ? 2 : 1);
        if (now !== row) { row = now; stones = 2 + (now & 1); }
        for (let x = -Math.round(half); x <= Math.round(half); x++) {
          const u = (x + half) / (half * 2) * stones, i = Math.floor(u), ragged = Math.abs(x) > half - 1 && rnd(now + 50, x > 0 ? 1 : 0, n) < 0.45;
          if (ragged) continue;
          const gap = joint || (u - i) * (half * 2 / stones) < 1 && i > 0, edge = Math.abs(x) >= Math.round(half) - (s > 0.75 ? 1 : 0), light = rnd(now + 40, i, n);
          let c = mix(mix(bed, tone, (night ? 0.42 : 0.6) + p * 0.24), dark, 0.48 - p * 0.12 + light * 0.14);
          if (edge) c = mix(rim, low, 0.4); else if (gap) c = mix(low, dark, 0.45);
          else if (Math.floor(deep(y - 1)) !== now) c = mix(c, [255, 240, 214], 0.13);
          put(Math.round(x0) + x, y, c.map((v, j) => Math.min(255, v * lerp(1, 255 / hue[j], 0.8))) as RGB);
        }
      }
    }
    g.putImageData(im, 0, 0);
  }
  /** What they come for: a stone wall, two towers with fire on them, and between those the gate with the four wards. */
  private wall(g: CanvasRenderingContext2D, day: boolean, r: () => number): void {
    const W = this.w, H = this.h, n = (c: string): string => (day ? c : moonlit(c, 0.4, 0.74)), [s0, s1, s2, s3] = ['#c5bcc6', '#9b92a2', '#6f667a', '#473f55'].map(n), ink = '#1c1226', top = Math.round(this.wardY) + 6, out = Math.min(Math.round(this.edge(1)) + 5, this.cx - 9), L = this.cx - out, R = this.cx + out;
    const box = (x: number, y: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    /** Blocks of stone, each lit from above. */
    const stone = (x0: number, y0: number, x1: number, y1: number, seed: number): void => {
      box(x0, y0, x1 - x0, y1 - y0, s3);
      for (let y = y0, row = 0; y < y1; y += 7, row++) for (let x = x0 - ((row * 7 + seed) % 15); x < x1; x += 15) { const a = Math.max(x0, x), b = Math.min(x1, x + 14), q = r(); if (b - a < 2) continue; const h = Math.min(6, y1 - y); box(a, y, b - a, h, q < 0.16 ? mixed(s2, s1, 0.5) : q > 0.86 ? mixed(s2, s3, 0.4) : s2); box(a, y, b - a, 1, s1); if (h > 5) box(a, y + 5, b - a, 1, mixed(s2, s3, 0.55)); if (q > 0.9) box(a + 3 + q * 4, y + 3, 2, 1, s3); }
    };
    const mixed = (a: string, b: string, k: number): string => css(mix(hex(a), hex(b), k));
    const merlon = (x: number, y: number, w: number): void => { box(x - 1, y - 7, w + 2, 9, ink); box(x, y - 6, w, 8, s2); box(x, y - 6, w, 2, s0); box(x, y - 4, 1, 6, s1); box(x + w - 1, y - 4, 1, 6, s3); };
    // The shade it throws on the grass, and the walk along the top of it.
    g.fillStyle = 'rgba(10,6,30,.35)'; g.fillRect(0, top - 5, W, 5);
    for (const [a, b] of [[0, L - 15], [R + 15, W]] as const) { for (let x = a - ((a * 7) % 17); x < b; x += 17) if (x + 11 > a - 6 && x < b - 2) merlon(x, top, 11); box(a, top - 1, b - a, 1, ink); box(a, top, b - a, 3, s0); box(a, top + 3, b - a, 1, s3); stone(a, top + 4, b, H, 3); }
    // A banner on each side, with the ring every Warden knows.
    for (const x of [L - 15 - (L - 15) * 0.5, R + 15 + (W - R - 15) * 0.5]) {
      const X = Math.round(x) - 9, Y = top + 6, h = Math.min(24, H - Y - 5), red = day ? '#dc5038' : '#b8443c', low = day ? '#9c2c30' : '#7a2838';
      if (h < 14) break;
      box(X - 2, Y - 2, 22, 3, ink); box(X - 1, Y - 1, 20, 1, TONE.oak3); box(X, Y + 1, 18, h, ink); box(X + 1, Y + 1, 16, h - 1, red); box(X + 13, Y + 1, 4, h - 1, low); box(X + 1, Y + 1, 16, 1, low);
      for (let j = 0; j < 4; j++) box(X + 5 + j, Y + h - 4 + j, 8 - j * 2, 1, s2); for (let j = 0; j < 4; j++) { box(X + 5 + j, Y + h - 4 + j, 1, 1, ink); box(X + 12 - j, Y + h - 4 + j, 1, 1, ink); }
      for (let a = 0; a < 40; a++) { const q = a / 6.37; box(X + 9 + Math.cos(q) * 4.2 - 0.5, Y + 9 + Math.sin(q) * 4.2 - 0.5, 1, 1, TONE.lamp); }
    }
    // The gate: planks with iron across them.
    const G = Math.round(this.wardY) - 8, oak = [TONE.oak4, TONE.oak3, TONE.oak2, TONE.oak1, TONE.oak0].map((c) => (day ? c : moonlit(c, 0.22, 0.8)));
    for (let x = L, i = 0; x < R; x += 9, i++) {
      const w = Math.min(9, R - x), tip = [3, 2, 1, 1, 0, 1, 1, 2, 3];
      for (let q = 0; q < w; q++) { box(x + q, G - 1 + tip[q], 1, 1, ink); box(x + q, G + tip[q], 1, H - G, q === 0 ? oak[4] : q === 1 ? oak[1] : q === w - 1 ? oak[3] : oak[2]); }
      for (let y = G + 6; y < H; y += 3 + Math.floor(r() * 9)) box(x + 2 + Math.floor(r() * 5), y, 1, 2 + Math.floor(r() * 5), r() < 0.7 ? oak[3] : oak[1]);
    }
    for (const y of [G + 9, H - 23]) { box(L, y - 1, R - L, 7, ink); box(L, y, R - L, 5, s3); box(L, y, R - L, 1, s1); box(L, y + 4, R - L, 1, mixed(s3, ink, 0.5)); for (let x = L + 4; x < R; x += 9) { box(x, y + 1, 2, 2, s0); box(x, y + 3, 2, 1, ink); } }
    // Two towers.
    for (const x of [L - 20, R]) { const y = Math.round(this.wardY) - 20; box(x - 1, y, 22, H, ink); stone(x, y, x + 20, H, x === R ? 4 : 9); box(x, y, 1, H, s1); box(x + 19, y, 1, H, s3); box(x - 3, y - 4, 26, 6, ink); box(x - 2, y - 3, 24, 4, s2); box(x - 2, y - 3, 24, 1, s0); for (const q of [-3, 7, 17]) { box(x + q - 0, y - 10, 7, 7, ink); box(x + q + 1, y - 9, 5, 6, s2); box(x + q + 1, y - 9, 5, 1, s0); } box(x + 8, y + 9, 4, 9, ink); box(x + 9, y + 8, 2, 11, ink); box(x + 9, y + 10, 2, 7, day ? '#4a3a52' : '#ffb84a'); }
  }
  /** Where the fires on the towers burn. */
  private fires(): [number, number][] { const y = Math.round(this.wardY) - 31, out = Math.min(Math.round(this.edge(1)) + 15, this.cx - 4); return [[this.cx - out, y], [this.cx + out, y]]; }

  // ------------------------------------------------------------ light
  /** The less light you have left, the closer the dark comes. One step is worked out per picture, so nobody notices. */
  private lights(): void {
    const key = `${this.tint}|${this.size}|${this.hour}`;
    if (key !== this.lampAt) { this.lampAt = key; this.glowed = []; this.darkened = []; }
    const n = this.glowed.length;
    if (n >= LEVELS) return;
    const W = this.w, H = this.h, L = LEVELS - 1 - n, [d, dg] = page(W, H), [w, wg] = page(W, H), a = dg.createImageData(W, H), b = wg.createImageData(W, H), R = Math.min(W * 0.62, H * 1.35) * (0.46 + 0.54 * (L / (LEVELS - 1))), y0 = this.wardY + 6, t = hex(this.tint), day = this.hour > 1.05, deep = day ? 0.12 : 0.56, fires = this.fires();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, u = Math.hypot(x - this.cx, (y - y0) * 1.18) / R, f = Math.min(...fires.map(([fx, fy]) => Math.hypot(x - fx, (y - fy + 5) * 1.1))) / 46, near = Math.min(u, 0.25 + f * 0.6), q = bayer(x, y), step = (v: number, m: number): number => { const e = clamp(v) * m; return Math.min(m, Math.floor(e) + (e % 1 > q ? 1 : 0)) / m; };
      a.data[i] = 9; a.data[i + 1] = 6; a.data[i + 2] = 32; a.data[i + 3] = 255 * deep * step((near - 0.42) / 0.75, 9);
      const m = Math.max(step(1 - u / 0.9, 7) * 0.5, step(1 - f, 6) * 0.62);
      b.data[i] = t[0]; b.data[i + 1] = t[1]; b.data[i + 2] = t[2]; b.data[i + 3] = 255 * (day ? 0.3 : 0.8) * m;
    }
    dg.putImageData(a, 0, 0); wg.putImageData(b, 0, 0);
    this.darkened.push(d); this.glowed.push(w);
  }
  protected lamp(g: CanvasRenderingContext2D, pulse: number): void {
    this.lights();
    const want = LEVELS - 1 - Math.round(clamp(this.glow) * (LEVELS - 1)), i = Math.min(this.glowed.length - 1, want);
    g.drawImage(this.darkened[i], 0, 0);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.82 + pulse * 0.18; g.drawImage(this.glowed[i], 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    this.fires().forEach(([x, y], k) => flame(g, x, y, 0.95, this.t + k * 0.3, false));
    if (!this.peace && !this.mute && !this.bare) this.beats(g);
    if (!this.peace) for (let n = 0; n < 4; n++) if (this.press[n] > 0.02) { g.globalAlpha = this.press[n] * 0.5; g.drawImage(this.shaft(n), 0, 0); g.globalAlpha = 1; }
  }
  /** One row of stones lights up for every beat, and reaches the wards when it sounds. */
  private beats(g: CanvasRenderingContext2D): void {
    const per = this.ms / this.onWay, first = Math.ceil(this.beatNow);
    for (let b = first; b < first + 1 / per; b++) {
      const p = 1 - (b - this.beatNow) * per; if (p < 0.02 || p > 1) continue;
      const s = lerp(FAR, 1, p), y = Math.round(lerp(this.topY, this.wardY, p)); g.fillStyle = `rgba(255,236,196,${0.1 + p * 0.16})`;
      for (let n = 0; n < 4; n++) { const half = Math.round(this.path * s * 0.5 - 2); g.fillRect(Math.round(this.cx + (n - 1.5) * this.col * s) - half, y, half * 2 + 1, p > 0.6 ? 2 : 1); }
    }
  }
  /** Light along one path, strongest at its ward. */
  private shaft(n: number): HTMLCanvasElement {
    const key = `${this.size}`, had = this.lanes[n];
    if (had && had.dataset.of === key) return had;
    const [c, g] = page(this.w, this.h), [a] = SIGN[WARDS[n]], T = Math.round(this.topY), B = Math.round(this.wardY); c.dataset.of = key; g.fillStyle = a;
    for (let y = T; y < B; y++) { const p = (y - T) / (B - T), s = lerp(FAR, 1, p), half = Math.round(this.path * s * 0.5 - 2), x0 = Math.round(this.cx + (n - 1.5) * this.col * s); for (let x = -half; x <= half; x++) if (p * p > bayer(x + 60, y)) g.fillRect(x0 + x, y, 1, 1); }
    return (this.lanes[n] = c);
  }

  // ------------------------------------------------------------ one picture
  frame(dt: number, r: Run | null, notes: readonly Live[], land_: (n: Note) => number, now: number, travel: number, fog: boolean, beat: number): void {
    this.run = r; this.beatNow = beat; this.onWay = travel;
    super.frame(dt, r, notes, land_, now, travel, fog, beat);
    if (this.mute && this.name.length) this.sign(beat);
    const o = this.top, Z = this.Z;
    o.setTransform(1, 0, 0, 1, 0, 0); o.imageSmoothingEnabled = false; o.globalAlpha = 1;
    o.drawImage(this.low, 0, 0, this.low.width * Z, this.low.height * Z);
    for (const q of this.words) this.letter(o, q);
    this.words.length = 0;
  }
  /** On every beat one letter hops, and for that moment it is of the metal of a ward. */
  private sign(beat: number): void {
    const all = this.name.join('');
    if (!this.brass.length) this.brass = [MOON, ...WARDS.map(cast4)].map((m) => [...all].map((ch) => letter(ch, this.high, m)));
    const n = ((Math.floor(beat) % all.length) + all.length) % all.length, f = beat - Math.floor(beat), up = this.shakeOn ? Math.round(Math.sin(Math.min(1, f * 1.7) * Math.PI) * 6) : 0, lit = f < 0.62;
    let i = 0, y = 10 + this.brow;
    for (const line of this.tall ? [all] : this.name) {
      let x = this.tall ? Math.round((this.w - [...line].reduce((q, _, j) => q + this.brass[0][j].width - RIM * 2 + 2, -2)) / 2) - RIM : 9 + Math.max(0, Math.ceil(this.hem[3] * this.ratio) - 4);
      for (const _ of line) { const on = i === n, im = this.brass[on && lit ? 1 + (Math.floor(beat) & 3) : 0][i++]; void _; this.lg.drawImage(im, x, y - (on ? up : 0)); x += im.width - RIM * 2 + 2; }
      y += Math.round(24 * this.high) + 4;
    }
  }
  protected put(im: HTMLCanvasElement, x: number, y: number, k = 1, sy = 1): void { const w = Math.round(im.width * k), h = Math.round(im.height * k * sy); this.g.drawImage(im, Math.round(x - w / 2), Math.round(y + FOOT * k - h), w, h); }
  /** Shadows and signs in whole dots: a round thing with soft edges would be the only soft thing here. */
  private oval(x: number, y: number, rx: number, ry: number, c: string): void { const g = this.g, X = Math.round(x), Y = Math.round(y); g.fillStyle = c; for (let j = -Math.round(ry); j <= Math.round(ry); j++) { const e = Math.round(Math.sqrt(Math.max(0, 1 - (j / (ry + 0.4)) ** 2)) * rx); if (e > 0) g.fillRect(X - e, Y + j, e * 2, 1); } }
  protected shadow(x: number, y: number, r: number): void { this.oval(x, y, r, Math.max(1.4, r * 0.28), 'rgba(12,6,30,.46)'); }
  private hoop(x: number, y: number, r: number, th: number, c: string): void {
    const g = this.g, X = Math.round(x), Y = Math.round(y), inn = r - th;
    g.fillStyle = c;
    for (let j = -Math.ceil(r); j <= Math.ceil(r); j++) {
      const a = r * r - j * j; if (a < 0) continue;
      const w = Math.round(Math.sqrt(a)), b = inn > 0 ? inn * inn - j * j : -1, v = b > 0 ? Math.round(Math.sqrt(b)) : 0;
      if (v > 0) { g.fillRect(X - w, Y + j, w - v, 1); g.fillRect(X + v, Y + j, w - v, 1); } else g.fillRect(X - w, Y + j, w * 2, 1);
    }
  }
  private bits8(rows: string[], x: number, y: number, hue: Record<string, string>): void { const g = this.g; rows.forEach((q, j) => { for (let i = 0; i < q.length; i++) if (hue[q[i]]) { g.fillStyle = hue[q[i]]; g.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } }); }

  protected drawLeader(g: CanvasRenderingContext2D, r: Run | null, pulse: number): void {
    const b = this.boss;
    void r;
    if (!b || this.bossGone >= 1) return;
    const form = b.big ? 2 : 1, [w, h] = bodyOf(b.sp, form, 'wild'), room = this.topY - this.roof - 3;
    // Behind the page before a night a low phone has no room for him, and that page would lie over him anyway.
    if (room < 12) return;
    const size = Math.round(Math.min(b.big ? 1.25 : 1, room / h, 74 / w) * 20) / 20, y = this.topY - Math.round((1 - this.bossIn) ** 2 * 34), im = frameAt(b.sp, form, 'wild', size, Math.floor(this.t * 5));
    if (this.bossGone > 0) { g.globalAlpha = 1 - this.bossGone; this.put(flash(im), this.cx, y - this.bossGone * 14, 1 + this.bossGone * 0.4); g.globalAlpha = 1; return; }
    g.globalAlpha = this.bossIn;
    this.shadow(this.cx, y, w * size * 0.42);
    this.put(this.bossHit > 0.72 ? flash(im) : im, this.cx + (this.bossHit > 0.3 && this.shakeOn ? Math.round((Math.random() - 0.5) * 3) : 0), y, 1, 1 + (pulse > 0.75 ? 0.04 : 0));
    g.globalAlpha = 1;
  }
  protected wards(g: CanvasRenderingContext2D, dt: number, notes: readonly Live[], land_: (n: Note) => number, now: number, pulse: number): void {
    const M = this.R, Y = Math.round(this.wardY);
    for (let i = 0; i < 4; i++) {
      const el = WARDS[i], p = (this.press[i] = Math.max(0, this.press[i] - dt * 7)), [x] = this.at(i, 1), held = notes.some((n) => n.held && n.el === el), down = p > 0.35 || held;
      g.drawImage(medal(el, down), x - M, Y - M);
      // It breathes with the music.
      if (pulse > 0.55 && !this.mute) { g.globalAlpha = (pulse - 0.55) * 1.3; this.hoop(x, Y, M + 1.4, 1, SIGN[el][0]); g.globalAlpha = 1; }
      if (this.keys && !this.mute) { const a = x - 5, b = Y + M - 3 + (down ? 2 : 0); g.fillStyle = TONE.ink; g.fillRect(a, b, 11, 12); g.fillStyle = TONE.paper1; g.fillRect(a + 1, b + 1, 9, 8); g.fillStyle = TONE.paper3; g.fillRect(a + 1, b + 9, 9, 2); this.words.push({ text: 'DFJK'[i], x: x + 0.5, y: b + 5.4, size: 0, color: TONE.ink, alpha: 1, soft: true }); }
      // A ring closes on the ward, for the next one who arrives there.
      let next: Live | null = null;
      for (const n of notes) if (!n.done && !n.held && n.el === el && n.kind !== 'guest' && !(n.first && !n.first.done) && (!next || land_(n) < land_(next))) next = n;
      if (!next || (this.bare && !next.hold) || this.mute) continue;
      const left = land_(next) - now;
      if (left > 620 || left < -180) continue;
      const near = Math.abs(left) < 62, r = M + 1 + Math.max(-1, (left / 620) * 27);
      g.globalAlpha = clamp((620 - left) / 260) * (left < 0 ? clamp(1 + left / 180) : 1);
      this.hoop(x, Y, r + 1, near ? 5 : 4, TONE.ink); this.hoop(x, Y, r, near ? 3 : 2, near ? '#ffffff' : '#fff1c4'); if (!near) this.hoop(x, Y, r, 1, SIGN[el][0]);
      g.globalAlpha = 1;
      if (next.hold && left <= 1 && Math.floor(this.t * 5) % 2) this.hoop(x, Y, M + 5, 2, '#ffffff');
    }
  }
  /** What a sleepwalker drags along: a band of cloth, as long as you have to keep the ward down. */
  protected trail(g: CanvasRenderingContext2D, lane: number, p0: number, p1: number, el: Ward, held: boolean): void {
    if (p1 <= p0) return;
    const [a, b, c] = SIGN[el], y0 = Math.round(lerp(this.topY, this.wardY, p0)), y1 = Math.round(lerp(this.topY, this.wardY, p1)), run = Math.floor(this.t * 14);
    for (let y = y0; y <= y1; y++) {
      const s = lerp(FAR, 1, (y - this.topY) / (this.wardY - this.topY)), x = Math.round(this.cx + (lane - 1.5) * this.col * s), half = Math.max(2, Math.round(this.path * s * 0.17));
      g.fillStyle = TONE.ink; g.fillRect(x - half - 1, y, half * 2 + 3, 1);
      g.fillStyle = y === y0 || y === y1 ? TONE.ink : (y - (held ? run : 0) + 999) % 8 < 4 ? (held ? '#ffffff' : a) : held ? a : b; g.fillRect(x - half, y, half * 2 + 1, 1);
      g.fillStyle = c; g.fillRect(x + half, y, 1, 1);
    }
  }
  protected drawNote(g: CanvasRenderingContext2D, n: Live, p: number, beat: number, land_: (n: Note) => number, now: number, travel: number): void {
    if (n.first) {
      if (!n.first.done) return;
      const from = land_(n.first), t = (now - from) / Math.max(1, land_(n) - from);
      if (t < 1) p = 1 - Math.sin(clamp(t) * Math.PI) * 0.42;
    }
    if (n.kind === 'sleep') { this.trail(g, WARDS.indexOf(n.el), clamp(1 - (land_(n) + n.long! * this.ms - now) / travel), n.held ? 1 : clamp(p), n.el, !!n.held); if (n.held) p = 1; }
    const a = WARDS.indexOf(n.from), b = WARDS.indexOf(n.el), sw = a === b ? 1 : clamp((p - 0.34) / 0.24), lane = lerp(a, b, sw * sw * (3 - 2 * sw)), [x, y0] = this.at(lane, p), y = Math.round(y0);
    const k = NEAR[Math.min(NEAR.length - 1, Math.floor(clamp(p) * NEAR.length))], im = still(n.sp, 0, 'wild', k), [bw, bh] = bodyOf(n.sp, 0, 'wild'), hop = Math.round(Math.abs(Math.sin(beat * Math.PI)) * 6 * k + (sw > 0 && sw < 1 ? Math.sin(sw * 3.14) * 7 : 0)), top = Math.round(y - hop - bh * k - 7), bob = 0;
    g.globalAlpha = clamp(p * 9);
    this.shadow(x, y, bw * k * 0.4);
    this.put(im, x, y - hop);
    if (n.kind === 'guest') {
      // A guest carries a light, and a heart instead of a ward.
      this.bits8(LAMP, x + bw * k * 0.36, y - hop - 13 * k - 4, { '#': TONE.ink, o: TONE.lamp, w: '#fff8dc' });
      this.oval(x, top, 6, 6, TONE.ink); this.oval(x, top, 5, 5, TONE.paper1); this.bits8(HEART, x - 4, top - 3, { '#': TONE.ember });
    } else {
      // Whose ward it needs is always written above it, in colour and in shape.
      g.drawImage(chip(n.el), x - 5, top - 5 + bob);
      if (n.kind === 'twice') { g.fillStyle = TONE.ink; g.fillRect(x + 5, top - 5, 15, 11); g.fillStyle = TONE.paper1; g.fillRect(x + 6, top - 4, 13, 9); this.words.push({ text: '×2', x: x + 12.5, y: top + 0.8, size: 0, color: TONE.ink, alpha: g.globalAlpha, soft: true }); }
      else if (n.kind === 'sleep') for (let i = 0; i < 2; i++) { const q = (this.t * 0.7 + i * 0.5) % 1; g.globalAlpha = 1 - q; this.bits8(ZED, x + 8 + q * 6, top - 1 - q * 9, { '#': '#fff5e4' }); }
    }
    g.globalAlpha = 1;
  }
  protected drawFog(g: CanvasRenderingContext2D): void {
    const y0 = Math.round(this.topY) - 6, y1 = Math.round(lerp(this.topY, this.wardY, 0.62));
    if (!this.mist) {
      const [c, q] = page(this.w, this.h); q.fillStyle = '#2b2050';
      for (let y = y0; y <= y1; y++) { const v = (y - y0) / (y1 - y0), strong = v < 0.1 ? v / 0.1 : v > 0.76 ? (1 - v) / 0.24 : 1, half = this.edge(clamp((y - this.topY) / (this.wardY - this.topY))) + 9; for (let x = -Math.ceil(half); x <= half; x++) if (strong * clamp((half - Math.abs(x)) / 9) > bayer(x + 400, y)) { q.fillStyle = Math.sin(x * 0.11 + y * 0.5) + Math.sin(y * 0.9 - x * 0.05) > 1.1 ? '#45377a' : '#2b2050'; q.fillRect(this.cx + x, y, 1, 1); } }
      this.mist = c;
    }
    g.drawImage(this.mist, 0, 0);
  }
  /** Everybody on your side, with how many there are and how far they are from growing. */
  protected drawSide(g: CanvasRenderingContext2D, dt: number, beat: number): void {
    const room = this.name.length && this.mute ? this.front.length * 2 : this.seats.length;
    for (const s of this.seats.slice(0, room).sort((a, b) => a.y - b.y)) {
      s.pop = Math.max(0, s.pop - dt * 3.4); s.kick = Math.max(0, s.kick - dt * 5);
      if (!s.shown) continue;
      const u = s.u, form = Math.min(2, s.lv), skin = this.skin(u), gold = (im: HTMLCanvasElement): HTMLCanvasElement => (s.lv > 2 && !u.own ? gilded(im, s.lv) : im), left = s.x < this.cx, hop = Math.round(Math.abs(Math.sin((beat + (left ? 0 : 0.5)) * Math.PI)) * 2 + s.kick * 6), k = this.sizeOf(s), [bw] = bodyOf(u.sp, form, skin);
      // Copies stand behind it: you should be able to see how many you have.
      const crowd = u.own ? 0 : this.tall ? Math.min(2, Math.floor(s.shown / 4)) : Math.min(6, Math.floor(s.shown / 2));
      for (let i = crowd - 1; i >= 0; i--) { const row = i >> 1, dx = (i % 2 ? 1 : -1) * (bw * k * 0.36 + 5 + row * 8), dy = -(4 + row * 5), im = gold(still(u.sp, Math.max(0, form - 1), skin, 0.5)); this.shadow(s.x + dx, s.y + dy, 8); this.put(im, s.x + dx, s.y + dy - Math.round(Math.abs(Math.sin((beat + i * 0.3) * Math.PI)) * 2)); }
      const im = gold(frameAt(u.sp, form, skin, k, Math.floor(this.t * 5 + (left ? 0 : 2))));
      this.shadow(s.x, s.y, bw * k * 0.4);
      if (u.rest > 0) g.globalAlpha = 0.7;
      this.put(s.kick > 0.8 ? flash(im) : im, s.x, s.y - hop, 1 + Math.min(1, s.pop) * 0.12, 1 + Math.min(1, s.pop) * 0.08);
      g.globalAlpha = 1;
    }
    // Names lie on top of everybody, or somebody's ear would be in one.
    if (!this.peace && !this.mute) for (const s of this.seats) if (s.shown) this.tag(g, s);
  }
  private sizeOf(s: Seat): number { const [w, h] = bodyOf(s.u.sp, Math.min(2, s.lv), this.skin(s.u)); return Math.round((this.tall ? Math.min(0.8, 34 / w, 34 / h) : Math.min(0.92, 50 / w, 46 / h)) * 20) / 20; }
  /** A slip of dark wood on the ground in front of a group. */
  private tag(g: CanvasRenderingContext2D, s: Seat): void {
    const u = s.u, txt = u.own ?? `×${s.shown}`, el = SP[u.sp].el, o = this.top;
    o.font = `400 ${Math.round(8.6 * this.Z)}px ${BOLD}`;
    const w = Math.ceil(o.measureText(txt).width / this.Z) + 17, x = Math.round(clamp(s.x - w / 2 + 3, 8, this.w - w - 3)), y = s.y + 5, need = growAt(this.run, u.lv), was = u.lv ? growAt(this.run, u.lv - 1) : 0, full = !!u.own || u.lv >= GROW.length;
    g.fillStyle = TONE.ink; g.fillRect(x + 1, y, w - 2, 11); g.fillRect(x, y + 1, w, 9); g.fillStyle = TONE.oak0; g.fillRect(x + 1, y + 1, w - 2, 9); g.fillStyle = TONE.oak1; g.fillRect(x + 1, y + 1, w - 2, 1);
    if (!full) { g.fillStyle = '#22131f'; g.fillRect(x + 6, y + 9, w - 8, 1); g.fillStyle = SIGN[el][0]; g.fillRect(x + 6, y + 9, Math.round((w - 8) * clamp((s.shown - was) / Math.max(1, need - was))), 1); }
    g.drawImage(chip(el), x - 5, y);
    this.words.push({ text: txt, x: x + (w + 6) / 2, y: y + 5.2, size: 0, color: s.lv > 2 && !u.own ? TONE.lamp : '#fff1d2', alpha: 1, soft: true });
  }
  protected drawRest(g: CanvasRenderingContext2D, dt: number): void {
    for (const n of this.runners) { n.t += dt; n.x += n.vx * dt * SLOW; n.y += n.vy * dt * SLOW; g.globalAlpha = clamp(1.6 - n.t * 3.2); this.put(still(n.sp, 0, n.skin, 0.88), n.x, n.y); }
    g.globalAlpha = 1;
    this.runners = this.runners.filter((n) => n.t < 0.5);
    for (const f of this.flyers) {
      f.t += dt;
      const q = clamp(f.t / f.len), x = lerp(f.x0, f.x1, q), y = lerp(f.y0, f.y1, q) - Math.sin(q * 3.14) * 34;
      this.put(still(f.sp, f.form, f.skin, 0.75), x, y);
      if (Math.random() < dt * 60) this.bits.push({ x, y: y - 12, vx: 0, vy: 20, t: 0, life: 0.34, color: SIGN[f.el as Ward][0], s: 2 });
      if (q < 1) continue;
      const s = this.seats.find((k) => k.u === f.u);
      if (s) { s.shown = Math.min(s.u.n, s.shown + f.n); s.pop = Math.max(s.pop, 1); s.lv = s.u.lv; }
    }
    this.flyers = this.flyers.filter((f) => f.t < f.len);
    for (const s of this.seats) if (!this.flyers.some((f) => f.u === s.u)) { s.shown = s.u.n; s.lv = s.u.lv; }
    for (const o of this.orbs) {
      o.t += dt;
      const q = clamp(o.t / o.len), e = q * q * (3 - 2 * q), x = Math.round(lerp(o.x0, o.x1, e) + Math.sin(q * 3.14) * o.bend * 0.45), y = Math.round(lerp(o.y0, o.y1, e)), s = o.big ? 3 : 2;
      g.fillStyle = o.color; g.fillRect(x - s, y - s + 1, s * 2 + 1, s * 2 - 1); g.fillRect(x - s + 1, y - s, s * 2 - 1, s * 2 + 1); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, s, s);
      if (Math.random() < dt * 50) this.bits.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.24, color: o.color, s: o.big ? 3 : 2 });
      if (q >= 1) { this.count(o.dmg, o.big); this.burst(o.x1, o.y1, o.color, 3, 130); }
    }
    this.orbs = this.orbs.filter((o) => o.t < o.len);
    // Sparks do not fade here, they get smaller.
    for (const b of this.bits) { b.t += dt; b.vy += 260 * dt; b.x += b.vx * dt * SLOW; b.y += b.vy * dt * SLOW; const s = Math.max(1, Math.round(Math.min(3, b.s) * (1 - b.t / b.life * 0.8))); if (b.t < b.life) { g.fillStyle = b.color; g.fillRect(Math.round(b.x - s / 2), Math.round(b.y - s / 2), s, s); } }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const q of this.rings) { q.t += dt * 2.6; if (q.t >= 1) continue; g.globalAlpha = 1 - q.t; const r = q.r * (1 + q.t * (q.big ? 1.1 : 0.7)); if (q.big) this.hoop(q.x, q.y, r + 1, 5 * (1 - q.t) + 1, TONE.lamp2); this.hoop(q.x, q.y, r, (q.big ? 3 : 2) * (1 - q.t) + 1, q.color); }
    g.globalAlpha = 1;
    this.rings = this.rings.filter((q) => q.t < 1);
    if (this.sum.n && !this.mute && !this.peace) {
      this.sum.t += dt;
      if (this.sum.t < 0.75) this.write(fmt(this.sum.n), this.cx + 34, Math.max(this.roof + 9, this.topY - 26) - this.sum.t * 9, clamp(17 + Math.log10(this.sum.n + 1) * 3.6, 17, 34) * (1 + clamp(0.12 - this.sum.t) * 2), this.sum.big ? '#ffe27a' : '#ffffff', clamp(3 - this.sum.t * 4));
    }
    for (const q of this.texts) { q.t += dt; if (q.t < q.life) this.write(q.text, q.x, q.y - (q.t / q.life) * 7, q.size * (1 + clamp(0.1 - q.t) * 3), q.color, clamp((q.life - q.t) * 4)); }
    this.texts = this.texts.filter((q) => q.t < q.life);
  }
  protected write(text: string, x: number, y: number, size: number, color: string, alpha: number): void { this.words.push({ text, x, y, size, color, alpha, soft: false }); }
  /** Words are the only thing in the pixels of the screen. The small ones sit on a slip, so they need no edge. */
  private letter(o: CanvasRenderingContext2D, q: Said): void {
    const s = Math.round(q.size ? q.size * 1.7 * unit() * (this.Z / (K || 1)) * (K / PX) : 8.6 * this.Z), X0 = q.x * this.Z, Y = Math.round(q.y * this.Z);
    o.globalAlpha = q.alpha; o.font = `400 ${s}px ${BOLD}`; o.textAlign = 'center'; o.textBaseline = 'middle';
    if (!q.soft) {
      const half = o.measureText(q.text).width / 2 + s * 0.2, X = Math.round(clamp(X0, half, this.cv.width - half)), e = Math.max(2, Math.round(s * 0.085)); o.fillStyle = TONE.ink;
      for (const [a, b] of [[-e, 0], [e, 0], [0, -e], [0, e], [-e, -e], [e, -e], [-e, e], [e, e], [0, e * 2]]) o.fillText(q.text, X + a, Y + b);
      o.fillStyle = q.color; o.fillText(q.text, X, Y);
    } else { o.fillStyle = q.color; o.fillText(q.text, Math.round(X0), Y); }
    o.globalAlpha = 1;
  }
}
