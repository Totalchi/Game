import { BUILDINGS, REGIONS, regionOf } from '../core/data';
import { formOf, type Stats } from '../core/calc';
import type { Battle, Ev } from '../core/battle';
import type { State } from '../core/state';
import { fmt } from '../core/num';
import { FOOT, flash, frames } from './creatures';
import { TILE, building, land, tierOf } from './world';
import { EL_COLOR } from './theme';

interface Num { x: number; y: number; vx: number; t: number; text: string; size: number; color: string; life: number }
interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; color: string; home: boolean; glow: boolean }
interface Ring { x: number; y: number; t: number; color: string; r: number }

const FONT = '"Baloo 2", system-ui, sans-serif';
const SLOTS: [number, number][] = [[4, 0], [-36, -9], [-15, 10], [-54, 6]];
const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/** Draws the world. Backdrops and sprites go to a small canvas that is scaled up in whole steps; light and numbers go on top at full resolution. */
export class Scene {
  private g: CanvasRenderingContext2D;
  private low: HTMLCanvasElement;
  private lg: CanvasRenderingContext2D;
  private W = 180;
  private H = 120;
  private z = 4;
  private t = 0;
  private scroll = 0;
  private walk = 0;
  private nums: Num[] = [];
  private bits: Bit[] = [];
  private rings: Ring[] = [];
  private lunge: Record<string, number> = {};
  private enemyHit = 0;
  private enemyIn = 0;
  private corpse: { img: HTMLCanvasElement; t: number; boss: boolean } | null = null;
  private shake = 0;
  private beat = 0;
  private wipe = 0;
  private hurtT = 0;
  private region = '';
  private numCool = 0;
  shakeOn = true;
  /** CSS pixels at the bottom that the interface covers. */
  inset = 0;

  constructor(private cv: HTMLCanvasElement) {
    this.g = cv.getContext('2d', { alpha: false })!;
    this.low = document.createElement('canvas');
    this.lg = this.low.getContext('2d', { alpha: false })!;
  }

  resize(): void {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.cv.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.cv.clientHeight * dpr));
    if (this.cv.width === w && this.cv.height === h) return;
    this.cv.width = w;
    this.cv.height = h;
    this.z = Math.max(1, Math.round(Math.max(w / 205, Math.min(w / 165, h / 96))));
    this.W = Math.ceil(w / this.z);
    this.H = Math.ceil(h / this.z);
    this.low.width = this.W;
    this.low.height = this.H;
  }

  private groundY(): number {
    const under = (this.inset * Math.min(3, window.devicePixelRatio || 1)) / this.z;
    return Math.round(this.H - Math.max(16, this.H * 0.1 + 6) - under);
  }
  private hero(i: number): [number, number] {
    const [dx, dy] = SLOTS[i];
    return [Math.round(this.W * 0.34) + dx, this.groundY() + 9 + dy];
  }
  private foe(): [number, number] {
    return [Math.round(this.W * 0.76), this.groundY() + 9];
  }

  react(events: Ev[], s: State, b: Battle): void {
    const [fx, fy] = this.foe();
    for (const e of events) {
      switch (e.k) {
        case 'strike':
          this.lunge[e.id] = 1;
          this.enemyHit = 0.1;
          if (this.numCool <= 0 || e.crit) {
            this.num(fx + (Math.random() - 0.5) * 22, fy - 40 - Math.random() * 12, fmt(e.dmg), e.crit ? 9 : 6.4, e.crit ? '#ffe14f' : '#ffffff');
            this.numCool = 0.07;
          }
          break;
        case 'counter':
          this.enemyHit = 0.16;
          this.num(fx, fy - 52, fmt(e.dmg), 11, '#7df0ff');
          this.burst(fx, fy - 24, 12, '#bff6ff', 70);
          this.shake = Math.max(this.shake, 2.2);
          break;
        case 'mark': {
          const [hx, hy] = this.hero(0);
          if (e.mark === 'perfect') { this.rings.push({ x: hx, y: hy - 18, t: 0, color: '#fff3b0', r: 26 }); this.burst(hx + 8, hy - 18, 10, EL_COLOR[e.el], 60); }
          else if (e.mark === 'good' || e.mark === 'auto') this.rings.push({ x: hx, y: hy - 18, t: 0, color: EL_COLOR[e.el], r: 18 });
          else if (b.idle < 6) { this.hurtT = 0.2; { this.shake = Math.max(this.shake, 3); this.burst(hx, hy - 16, 6, '#ff5a5a', 40); } }
          break;
        }
        case 'spawn':
          this.enemyIn = 0;
          break;
        case 'kill': {
          this.corpse = { img: this.lastFoe ?? frames('ashling', 0, 'wild')[0], t: 0, boss: e.boss };
          this.num(fx, fy - 30, '+' + fmt(e.essence), 7.5, '#ffd257');
          const n = e.boss ? 26 : 7;
          for (let i = 0; i < n; i++) this.bits.push({ x: fx + (Math.random() - 0.5) * 20, y: fy - 16, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, t: -Math.random() * 0.15, life: 0.95, size: 2.4, color: i % 3 ? '#ffd257' : '#fff4c4', home: true, glow: true });
          this.burst(fx, fy - 20, e.boss ? 34 : 10, '#c9b2ff', e.boss ? 130 : 70);
          if (e.boss) { this.shake = 6; this.rings.push({ x: fx, y: fy - 24, t: 0, color: '#ffffff', r: 90 }); }
          break;
        }
        case 'clear':
          if (regionOf(e.stage) !== regionOf(e.stage + 1)) this.wipe = 1;
          break;
        case 'bossFail':
          this.wipe = 0.7;
          break;
        case 'surge':
          if (e.on) { this.shake = 5; const [hx, hy] = this.hero(0); this.rings.push({ x: hx, y: hy - 20, t: 0, color: '#ffe14f', r: 120 }); }
          break;
        case 'beat':
          this.beat = 1;
          break;
      }
    }
    void s;
  }
  private lastFoe: HTMLCanvasElement | null = null;

  private num(x: number, y: number, text: string, size: number, color: string): void {
    if (this.nums.length > 22) this.nums.shift();
    this.nums.push({ x, y, vx: (Math.random() - 0.5) * 14, t: 0, text, size, color, life: size > 8 ? 0.95 : 0.7 });
  }
  burst(x: number, y: number, n: number, color: string, speed: number): void {
    if (this.bits.length > 220) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (0.3 + Math.random() * 0.7);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, life: 0.3 + Math.random() * 0.35, size: 1 + Math.random() * 1.8, color, home: false, glow: false });
    }
  }
  /** Celebrate something in the sanctuary view (a purchase, a milestone). */
  cheer(i: number, big: boolean): void {
    const [x, y] = this.plot(i);
    this.burst(x, y - 20, big ? 40 : 10, big ? '#ffe14f' : '#fff4c4', big ? 110 : 55);
    if (big) this.rings.push({ x, y: y - 18, t: 0, color: '#ffe14f', r: 46 });
  }

  frame(dt: number, s: State, st: Stats, b: Battle, mode: 'fight' | 'home'): void {
    this.t += dt;
    this.beat = Math.max(0, this.beat - dt * 3.2);
    this.numCool -= dt;
    this.enemyHit = Math.max(0, this.enemyHit - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.shake = Math.max(0, this.shake - dt * 16);
    this.wipe = Math.max(0, this.wipe - dt * 1.6);
    for (const k of Object.keys(this.lunge)) this.lunge[k] = Math.max(0, this.lunge[k] - dt * 5);
    const g = this.g, z = this.z;
    if (mode === 'home') this.drawHome(s);
    else this.drawFight(dt, s, b);

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    const sh = this.shakeOn ? this.shake : 0;
    const ox = Math.round((Math.random() - 0.5) * sh * z * 0.6), oy = Math.round((Math.random() - 0.5) * sh * z * 0.6);
    g.drawImage(this.low, ox, oy, this.W * z, this.H * z);
    g.setTransform(z, 0, 0, z, ox, oy);
    this.light(s, b, mode);
    this.effects(dt);
    if (this.wipe > 0) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = Math.min(1, this.wipe * 1.6);
      g.fillStyle = '#1b0f22';
      g.fillRect(0, 0, this.cv.width, this.cv.height);
      g.globalAlpha = 1;
    }
    void st;
  }

  private backdrop(id: string, scroll: number, gy: number): void {
    const l = land(id), g = this.lg, W = this.W;
    g.imageSmoothingEnabled = false;
    const top = gy - 100;
    g.fillStyle = l.theme.sky[0];
    g.fillRect(0, 0, W, Math.max(0, top) + 1);
    g.drawImage(l.sky, 0, 0, l.sky.width, l.sky.height, Math.round((W - Math.max(W, 230)) / 2), top, Math.max(W, 230), l.sky.height);
    l.layers.forEach((c, k) => {
      const x = -((scroll * [0.12, 0.28, 0.55][k]) % TILE);
      for (let q = Math.floor(x); q < W; q += TILE) g.drawImage(c, q, top);
    });
    for (let q = -Math.floor(scroll % TILE); q < W; q += TILE) g.drawImage(l.ground, q, gy);
    if (gy + 60 < this.H) { g.fillStyle = l.theme.ground[2]; g.fillRect(0, gy + 60, W, this.H); }
  }
  private shadow(x: number, y: number, w: number): void {
    const g = this.lg;
    g.fillStyle = 'rgba(20,8,30,0.32)';
    g.beginPath();
    g.ellipse(x, y, w, w * 0.22, 0, 0, 6.3);
    g.fill();
  }

  private drawFight(dt: number, s: State, b: Battle): void {
    const gy = this.groundY(), g = this.lg;
    const id = REGIONS[regionOf(s.stage)].id;
    if (id !== this.region) this.region = id;
    const marching = !b.enemy && !b.frozen;
    this.walk += ((marching ? 1 : 0) - this.walk) * Math.min(1, dt * 9);
    this.scroll += this.walk * dt * 86;
    this.backdrop(id, this.scroll, gy);

    const fr = Math.floor(this.t * 5.2);
    const order = s.team.map((_, i) => i).sort((p, q) => SLOTS[p][1] - SLOTS[q][1]);
    for (const i of order) {
      const cid = s.team[i], o = s.owned[cid];
      const [x, y] = this.hero(i);
      const lu = this.lunge[cid] ?? 0;
      const f = frames(cid, formOf(o.lv), o.shiny ? 'gild' : 'own');
      let img = f[(fr + i) % 4];
      if (i === 0 && this.hurtT > 0.12) img = flash(img);
      const hop = this.walk * Math.abs(Math.sin(this.t * 11 + i)) * 4;
      const dx = Math.sin(lu * Math.PI) * 13;
      this.shadow(x + dx, y, 12);
      g.drawImage(img, Math.round(x + dx - img.width / 2), Math.round(y - hop - img.height + FOOT));
    }

    const e = b.enemy;
    const [fx, fy] = this.foe();
    if (e) {
      this.enemyIn = Math.min(1, this.enemyIn + dt * 3.4);
      const size = e.lord ? 1.6 : e.boss ? 1.32 : 1;
      const f = frames(e.species, e.form, 'wild', Math.min(size, this.H < 110 ? 1.15 : 2));
      let img = f[(fr + 2) % 4];
      this.lastFoe = img;
      if (this.enemyHit > 0.055) img = flash(img);
      const inX = (1 - easeOut(this.enemyIn)) * 90;
      const kb = this.enemyHit > 0 ? 3 : 0;
      this.shadow(fx + inX, fy, 13 * size);
      g.save();
      g.translate(Math.round(fx + inX + kb), Math.round(fy + FOOT));
      g.scale(-1, 1);
      g.drawImage(img, -Math.round(img.width / 2), -img.height);
      g.restore();
    }
    const c = this.corpse;
    if (c) {
      c.t += dt * 2.6;
      if (c.t >= 1) this.corpse = null;
      else {
        // Dissolve in horizontal slices that drift apart.
        const img = c.img, x0 = Math.round(fx - img.width / 2), y0 = Math.round(fy + FOOT - img.height);
        g.globalAlpha = 1 - c.t;
        for (let q = 0; q < img.height; q += 2) {
          const d = Math.sin(q * 2.3) * c.t * 26;
          g.save();
          g.translate(x0 + img.width + d, 0);
          g.scale(-1, 1);
          g.drawImage(img, 0, q, img.width, 2, 0, y0 + q - c.t * 14, img.width, 2);
          g.restore();
        }
        g.globalAlpha = 1;
      }
    }
  }

  /** Where building i stands. */
  private plot(i: number): [number, number] {
    const gy = this.groundY();
    const x = [0.5, 0.17, 0.83, 0.33, 0.67, 0.09, 0.92, 0.5][i] * this.W;
    const y = gy + [14, 12, 12, 3, 3, 0, 0, -4][i];
    return [Math.round(x), y];
  }
  private drawHome(s: State): void {
    const g = this.lg;
    this.backdrop('home', 40 + Math.sin(this.t * 0.05) * 8, this.groundY());
    const fr = Math.floor(this.t * 5);
    const order = BUILDINGS.map((_, i) => i).sort((a, b) => this.plot(a)[1] - this.plot(b)[1]);
    for (const i of order) {
      const [x, y] = this.plot(i);
      if (s.build[i] > 0) {
        const img = building(BUILDINGS[i].id, tierOf(s.build[i]))[fr % 4];
        this.shadow(x, y, 17);
        g.drawImage(img, x - 36, y - 66);
      } else if (i === 0 || s.build[i - 1] > 0) {
        g.fillStyle = 'rgba(30,16,40,0.4)';
        g.fillRect(x - 10, y - 2, 20, 2);
        g.fillStyle = '#d8b98a';
        for (const q of [-9, 8]) g.fillRect(x + q, y - 8, 1, 7);
        g.fillRect(x - 9, y - 7, 18, 1);
      }
    }
    s.team.forEach((id, i) => {
      const o = s.owned[id];
      const ph = this.t * (0.12 + i * 0.03) + i * 1.9;
      const x = Math.round(this.W * (0.5 + 0.38 * Math.sin(ph))), y = this.groundY() + 17 + (i % 2) * 4;
      const right = Math.cos(ph) > 0;
      const img = frames(id, Math.min(1, formOf(o.lv)), o.shiny ? 'gild' : 'own', 0.6)[(fr + i) % 4];
      this.shadow(x, y, 8);
      g.save();
      g.translate(x, y + FOOT - Math.abs(Math.sin(this.t * 7 + i)) * 2);
      g.scale(right ? 1 : -1, 1);
      g.drawImage(img, -Math.round(img.width / 2), -img.height);
      g.restore();
    });
  }

  /** Soft light on top of the pixels: the sun, hearth glow, surge aura, drifting motes. */
  private light(s: State, b: Battle, mode: 'fight' | 'home'): void {
    const g = this.g, W = this.W, H = this.H;
    const th = land(mode === 'home' ? 'home' : this.region || 'cinder').theme;
    g.globalCompositeOperation = 'lighter';
    if (th.sun) {
      const gy = this.groundY();
      const x = th.sun.x * W, y = gy - 100 + th.sun.y;
      this.glow(x, y, 74 + this.beat * 7, th.sky[3], 0.26 + this.beat * 0.07);
    }
    if (mode === 'fight') {
      const [hx, hy] = this.hero(0);
      if (b.surgeT > 0) {
        this.glow(hx - 10, hy - 18, 62 + Math.sin(this.t * 14) * 5, '#ffd23c', 0.55);
        if (Math.random() < 0.6) this.bits.push({ x: hx - 40 + Math.random() * 60, y: hy, vx: 0, vy: -70 - Math.random() * 50, t: 0, life: 0.6, size: 1.6, color: '#ffe98a', home: false, glow: true });
      }
      const e = b.enemy;
      if (e) {
        const [fx, fy] = this.foe();
        this.glow(fx, fy - 20, e.boss ? 58 : 36, EL_COLOR[e.el], (e.boss ? 0.34 : 0.2) + this.beat * 0.08);
      }
    } else {
      for (let i = 0; i < 8; i++) if (s.build[i] > 0) { const [x, y] = this.plot(i); this.glow(x, y - 8, 22, ['#ff9a3c', '#8fdcff', '#d59bff', '#ffe14f', '#ff8b2e', '#ffd86b', '#ffbf45', '#ff7f90'][i], 0.26 + 0.08 * Math.sin(this.t * 3 + i)); }
    }
    g.fillStyle = th.mote;
    for (let i = 0; i < 16; i++) {
      const x = (i * 47.3 + this.t * (5 + (i % 4) * 3) - this.scroll * 0.3 * (0.5 + (i % 3) * 0.3)) % W;
      const y = (i * 31.7 - this.t * (4 + (i % 5) * 2.2)) % H;
      g.globalAlpha = 0.28 + 0.24 * Math.sin(this.t * 2 + i * 1.7);
      const q = 0.8 + (i % 3) * 0.45;
      g.fillRect(x < 0 ? x + W : x, y < 0 ? y + H : y, q, q);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  private glow(x: number, y: number, r: number, color: string, a: number): void {
    const g = this.g;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a;
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.globalAlpha = 1;
  }

  private effects(dt: number): void {
    const g = this.g;
    for (const r of this.rings) {
      r.t += dt * 2.4;
      if (r.t >= 1) continue;
      g.globalAlpha = 1 - r.t;
      g.strokeStyle = r.color;
      g.lineWidth = 3.4 * (1 - r.t) + 0.4;
      g.beginPath();
      g.arc(r.x, r.y, 6 + easeOut(r.t) * r.r, 0, 6.3);
      g.stroke();
    }
    this.rings = this.rings.filter((r) => r.t < 1);
    for (const p of this.bits) {
      p.t += dt;
      if (p.t < 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.home ? 190 : 150) * dt;
      if (p.home && p.t > 0.42) {
        // Loot flies up to the wallet.
        const k = Math.min(1, (p.t - 0.42) * 7 * dt * 6);
        p.x += (this.W * 0.16 - p.x) * k;
        p.y += (-6 - p.y) * k;
        p.vx *= 0.8;
        p.vy *= 0.6;
      }
      g.globalAlpha = Math.max(0, 1 - Math.max(0, p.t / p.life - 0.6) / 0.4);
      g.fillStyle = p.color;
      const q = p.size;
      g.fillRect(p.x - q / 2, p.y - q / 2, q, q);
    }
    this.bits = this.bits.filter((p) => p.t < p.life);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (const n of this.nums) {
      n.t += dt;
      const q = n.t / n.life;
      if (q >= 1) continue;
      const pop = q < 0.14 ? 0.5 + (q / 0.14) * 0.75 : q < 0.26 ? 1.25 - ((q - 0.14) / 0.12) * 0.25 : 1;
      const x = Math.max(16, Math.min(this.W - 16, n.x + n.vx * n.t)), y = Math.max(9, n.y - easeOut(q) * 17);
      g.globalAlpha = q > 0.65 ? (1 - q) / 0.35 : 1;
      g.font = `800 ${n.size * pop}px ${FONT}`;
      g.lineWidth = n.size * 0.26;
      g.strokeStyle = '#2a1230';
      g.strokeText(n.text, x, y);
      g.fillStyle = n.color;
      g.fillText(n.text, x, y);
    }
    this.nums = this.nums.filter((n) => n.t < n.life);
    g.globalAlpha = 1;
  }
}
