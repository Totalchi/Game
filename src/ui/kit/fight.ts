import { INTENT, TRAIT, WARDS, type El, type Ward } from '../../core/data';
import { RULES, type Unit } from '../../core/fight';
import { fmt } from '../../core/num';
import { big, lying, type Ends } from '../gear';
import { Scene, type Actor } from '../scene';
import { Timing } from '../timing';
import { land } from '../world';
import { arena, type Arena } from './arena';
import { chip, guardGem, mark, MEDAL, medal } from './signs';
import { dotOf, K, PX, SIGN, TONE } from './skin';

const BOLD = '"Ward Bold", "Ward", system-ui, sans-serif';
const PLAIN = '"Ward", system-ui, sans-serif';

/** The fight over the whole window. Everything that glows or flies is part of the picture itself, and the bars have the dots of the boards. */
export class Field extends Scene {
  /** Lowest part of the picture that lies behind the boards, how much more of it on your side, and what a notch takes from both sides. */
  private under = 30;
  private lift = 0;
  private rim = 0;
  private place: Arena | null = null;
  private ox = 0;
  private oy = 0;
  constructor(cv: HTMLCanvasElement, top: () => number, private ends: () => Ends) { super(cv, top); }
  /** A phone held upright has no width for a row of three: there they stand in two columns on each side, one behind the other. */
  private slim = false;
  /** On its side it is as wide as a big screen and has hardly any height: everybody stands as high or as low as leaves them their full size. */
  private flat = false;
  /** A boss without company has its whole half to itself there: its slip and its trait hang beside it, and it grows into the room. */
  private lone(u: Unit): boolean { return this.flat && u.rank === 2 && this.f!.foes.length === 1; }
  private crowd = 0;
  /** Where the boards end, in dots from the top. */
  private get edge(): number { return this.H - this.under; }
  protected zoom(w: number, h: number): number {
    const k = dotOf(w, h), under = this.ends()[1] * this.dpr;
    this.flat = lying();
    this.slim = !big() && !this.flat;
    // The bars and slips keep their size on a low screen, so the dots of the picture give way: whoever stands there is drawn small, but whole.
    const most = this.slim ? (h - under) / 118 : this.flat ? (h - under - this.top() * this.dpr - 44 * K) / 46 : k;
    return Math.max(1, Math.min(k, Math.floor(most)));
  }
  private stood = '';
  resize(): void {
    // On a small screen the boards above and below decide how much is left to look at.
    const ends = this.ends(), now = [...ends, this.top()].map(Math.round).join();
    if (now !== this.stood) { this.stood = now; if (!big()) this.cv.width = 0; }
    super.resize();
    const d = (v: number): number => Math.round((v * this.dpr) / this.z), b = Math.max(6, d(ends[1])), lift = Math.max(0, d(ends[0] - ends[1])), rim = d(ends[2]);
    if (b === this.under && lift === this.lift && rim === this.rim && this.place) return;
    this.under = b;
    this.lift = lift;
    this.rim = rim;
    for (const a of this.actors) { this.fit(a); [a.x, a.y] = this.spot(a.u); }
  }
  protected get horizon(): number { return Math.round(this.edge * (this.slim ? 0.36 : 0.41)); }
  /** Whoever stands in front still has room under its feet for its health, its guard and the name of its trait. */
  protected get floor(): [number, number] { return [this.horizon + 23, this.H - this.under - Math.max(19, Math.ceil((34 * K) / this.z))]; }
  /** Side by side in the order of the cards, the last one of yours in front. A boss stands at the back, in the middle of its own. */
  private seat(u: Unit): [out: number, down: number, gap: number] {
    const f = this.f!, all = u.hero ? f.heroes : f.foes, half = this.W / 2 - this.rim, boss = all.find((x) => x.rank === 2);
    // On a phone the bars are wide for the picture: there they decide how close together everybody can stand.
    const bar = Math.ceil((54 * K) / this.z), far = this.flat ? half - Math.ceil(((u.hero ? 33 : 29) * K) / this.z) : half - Math.round(this.W * 0.088), near = this.flat ? Math.max(Math.ceil(bar / 2) + 2, Math.min(Math.round(this.W * 0.115), far - bar * (all.length - 1))) : Math.round(this.W * 0.115);
    if (boss && all.length > 1) {
      if (u === boss) return [half * 0.55, 0.42, half * 0.95];
      const rest = all.filter((x) => x !== boss), i = rest.indexOf(u);
      return [[this.flat ? near : near - 8, this.flat ? far : far + 6, half * 0.36, half * 0.78][i % 4], [1, 0.96, 1.08, 1.04][i % 4], half * 0.42];
    }
    const n = all.length, i = Math.max(0, all.indexOf(u)), k = u.hero ? n - 1 - i : i;
    if (n === 1) return [half * (this.lone(u) ? 0.6 : 0.5), 0.72, half * 1.1];
    const gap = (far - near) / (n - 1);
    return [near + gap * k, n === 2 ? [0.95, 0.4][k] : k % 2 ? 1 : k ? 0.28 : 0.5, gap * (n === 2 ? 1 : 1.42) + 6];
  }
  /** What hangs under somebody's feet: health, and for a Wraith its guard and the name of its trait. */
  private hem(u: Unit): number { return Math.ceil(((u.hero ? 16 : (u.trait || u.stray) && !this.lone(u) ? 33 : 23) - (this.flat ? 4 : 0) + (this.flat && u.rank === 2 ? 2 : 0)) * K / this.z); }
  /** What stands above its head: the slip of paper of a Wraith, or the sign of a blow that is coming. */
  private brow(u: Unit): number { return Math.ceil(((this.lone(u) ? 6 : u.hero ? 15 : 19) * K) / this.z); }
  /** The lowest its feet can stand on a phone on its side. */
  private sole(u: Unit): number { return this.edge - (u.hero ? this.lift : 0) - this.hem(u); }
  private line(u: Unit): number { const [lo, hi] = this.floor; return Math.round(lo + (hi - lo) * this.seat(u)[1]); }
  protected spot(u: Unit): [number, number] {
    if (this.slim) {
      const all = u.hero ? this.f!.heroes : this.f!.foes, n = all.length, i = Math.max(0, all.indexOf(u)), [front, back] = this.rows, lo = this.horizon + 12, hi = this.edge - this.hem(u);
      const q = n === 1 ? 0.75 : n === 2 ? [0.1, 1][i] : i / (n - 1), out = n === 1 ? (front + back) / 2 + 4 : n === 2 ? [back - 4, front + 8][i] : i % 2 ? front : back, [, tall, wide] = this.span(u);
      return [Math.round(this.W / 2 + (u.hero ? -1 : 1) * Math.min(out, this.W / 2 - wide / 2 - 2)), Math.round(Math.min(hi, Math.max(lo + (hi - lo) * q, this.roof - 4 + this.brow(u) + tall)))];
    }
    // Somebody was called to its side: now everybody has to share.
    if (this.flat && this.crowd !== this.f!.foes.length) { this.crowd = this.f!.foes.length; for (const a of this.actors) this.fit(a); }
    // However large it has grown, it stays inside the picture.
    const half = this.W / 2, [, tall, wide] = this.span(u), [seat, down] = this.seat(u), out = Math.min(seat, half - this.rim - wide / 2 - 5), x = Math.round(half + (u.hero ? -out : out));
    if (!this.flat) return [x, this.line(u)];
    const hi = this.sole(u), lo = Math.min(hi, this.horizon + 10);
    return [x, Math.round(Math.min(hi, Math.max(lo + (hi - lo) * down, this.roof - 4 + this.brow(u) + tall)))];
  }
  protected span(u: Unit): [number, number, number] {
    if (this.slim) {
      const n = (u.hero ? this.f!.heroes : this.f!.foes).length, [w, h] = this.body(u), [front, back] = this.rows, room = this.edge - this.hem(u) - this.roof - this.brow(u);
      const wide = n > 1 ? back - front + 10 : this.W * 0.42, high = n > 2 ? room * 0.5 : n > 1 ? room * 0.62 : room * 0.9, want = u.hero ? (n > 2 ? 0.88 : 1) : [1, 1.18, 1.5][u.rank];
      const size = Math.round(Math.min(want, (wide * (0.94 + 0.05 * u.form)) / w, (high * (0.92 + 0.05 * u.form)) / h) * 50) / 50;
      return [size, h * size, w * size];
    }
    const gap = this.seat(u)[2], [w, h] = this.body(u), want = u.hero ? 1.06 : [1, 1.3, 2.1][u.rank], high = this.flat ? this.sole(u) - this.roof + 4 - this.brow(u) : this.line(u) - this.roof - 9;
    const size = Math.round(Math.min(want, (gap * (0.94 + 0.05 * u.form)) / w, (high * (0.92 + 0.05 * u.form)) / h) * 50) / 50;
    return [size, h * size, w * size];
  }
  protected backdrop(): void {
    const g = this.lg, { W, H } = this, gy = this.horizon, [lo, hi] = this.floor, [top] = [gy - 100];
    const a = this.place = arena(this.id, W, H, gy, [Math.round((lo + hi) / 2) - gy + 4, Math.max(12, Math.round((hi - lo) * 0.62))]);
    const roll = (c: HTMLCanvasElement, k: number, y: number, tw = a.tw): void => { for (let x = -(Math.floor(this.scroll * k) % tw); x < W; x += tw) g.drawImage(c, x, y); };
    g.drawImage(a.sky, 0, 0);
    land(this.id).layers.forEach((c, i) => roll(c, [0.05, 0.1, 0.16][i], top, c.width));
    roll(a.far, 0.3, 0); roll(a.ground, 1, gy); roll(a.woods, 0.82, 0);
  }
  protected close(): void {
    const a = this.place!, g = this.lg;
    for (let x = -(Math.floor(this.scroll * 1.3) % a.tw); x < this.W; x += a.tw) g.drawImage(a.near, x, this.H - Math.min(56, this.under + 13));
  }
  /** On the ground under somebody: whom you aim at, and who is about to act. */
  protected feet(a: Actor, x: number, y: number): void {
    const u = a.u, g = this.lg, plan = this.f!.phase === 'player';
    if (u.hp <= 0 || !plan || u.uid !== this.target && u.uid !== this.chosen && u.uid !== this.hover) return;
    const rx = Math.round(Math.max(15, a.wide * 0.52)), ry = Math.max(4, Math.round(rx * 0.3)), n = Math.round(rx * 5), step = Math.floor(this.t * 7), aim = u.uid === this.target;
    for (let i = 0; i < n; i++) {
      if (aim && (Math.floor((i / n) * 24) + step) % 3 === 0) continue;
      const q = (i / n) * 6.2832, X = Math.round(x + Math.cos(q) * rx), Y = Math.round(y + Math.sin(q) * ry);
      g.fillStyle = TONE.ink; g.fillRect(X, Y + 1, 2, 1); g.fillStyle = aim ? '#fff6dc' : u.uid === this.chosen ? TONE.lamp : '#cfe6ff'; g.fillRect(X, Y, 2, 1);
    }
  }
  protected show(dt: number, ox: number, oy: number): void {
    // Light and sparks become part of the small picture, so that they have its dots as well.
    const g = this.g, z = this.z, l = this.lg;
    this.g = l;
    l.setTransform(1, 0, 0, 1, 0, 0);
    this.light(); this.lawLines(); this.flashes(dt);
    const cut = this.cut !== null;
    this.cutIn(dt);
    if (this.white > 0 && this.shakeOn) { l.globalAlpha = Math.min(0.6, this.white); l.fillStyle = '#fff'; l.fillRect(0, 0, this.W, this.H); }
    l.globalAlpha = 1;
    this.g = g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    if (ox || oy) g.drawImage(this.low, 0, 0, this.W * z, this.H * z);
    g.drawImage(this.low, ox, oy, this.W * z, this.H * z);
    this.ox = ox; this.oy = oy;
    if (!cut) { this.plates(); this.numbers(dt); }
  }
  /** What a notch takes from both sides, in dots of the boards. */
  private get safe(): number { return Math.ceil((this.rim * this.z) / K); }
  /** Where the bar of somebody hangs: left, top and width. */
  private rack(a: Actor): [number, number, number] {
    const u = a.u, q = this.z / K, wideMax = Math.floor(this.cv.width / K), w = this.slim ? (u.hero ? 38 : u.rank === 2 ? 84 : 44) : u.hero ? 46 : u.rank === 2 ? (this.flat ? 84 : 104) : 50, [l, r] = this.slim ? [6, 3] : this.flat ? [this.safe + 8, this.safe + 3] : [8, 8];
    return [Math.max(l, Math.min(wideMax - w - r, Math.round(a.x * q) - w / 2)) | 0, Math.round(a.y * q) + (this.flat ? 3 : 7), w];
  }
  /** Everything here is measured in dots of the boards. */
  protected plates(): void {
    const g = this.g, f = this.f!, k = K, q = this.z / k, planning = f.phase === 'player', wideMax = Math.floor(this.cv.width / k);
    g.setTransform(k, 0, 0, k, this.ox, this.oy);
    g.textBaseline = 'middle';
    const box = (x: number, y: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const plate = (x: number, y: number, w: number, h: number, c: string): void => { box(x + 1, y, w - 2, h, TONE.ink); box(x, y + 1, w, h - 2, TONE.ink); box(x + 1, y + 1, w - 2, h - 2, c); };
    const incoming = new Map<number, Ward[]>();
    if (planning) for (const w of f.up) {
      if (!w.intent || w.broken === 2) continue;
      const d = INTENT[w.intent], one = f.aimOf(w);
      for (const h of d.all && d.hits ? f.live : one ? [one] : []) incoming.set(h.uid, [...(incoming.get(h.uid) ?? []), w.wards[0]]);
    }
    for (const a of this.actors) {
      const u = a.u;
      if (a.dead || u.hp <= 0) continue;
      const [x, y, w] = this.rack(a), X = Math.round(a.x * q), inner = w - 2, part = (v: number): number => Math.max(1, Math.round((inner * Math.max(0, v)) / u.max));
      plate(x, y, w, u.rank === 2 ? 9 : 7, '#4a2b34');
      const bh = u.rank === 2 ? 7 : 5, bar = (from: number, len: number, c: [string, string, string]): void => { if (len < 1) return; box(x + 1 + from, y + 1, len, 1, c[0]); box(x + 1 + from, y + 2, len, bh - 2, c[1]); box(x + 1 + from, y + bh, len, 1, c[2]); };
      if (a.trail > a.hp) bar(0, part(Math.min(u.max, a.trail)), ['#ffffff', '#ffeec2', '#e0b878']);
      bar(0, part(a.hp), u.hero ? [TONE.leaf1, TONE.leaf, TONE.leaf2] : [TONE.ember1, TONE.ember, TONE.ember2]);
      if (u.hero && planning) {
        // The part of its health that is at stake if every coming ward is missed.
        const cost = Math.min(a.hp, f.forecast(u)), n = Math.round((inner * cost) / u.max), at = part(a.hp);
        const [c0, c1] = cost >= a.hp ? ['#ff6a58', '#c22a34'] : ['#ffd257', '#d98a1c'], run = Math.floor(this.t * 6);
        // Stripes that move, so you still see how much it has now.
        for (let i = Math.max(0, at - n); i < at; i++) for (let j = 0; j < bh; j++) if ((i + j + run) % 6 < 3) box(x + 1 + i, y + 1 + j, 1, 1, j < 2 ? c0 : c1);
      }
      if (u.shield > 0) box(x + 1, y + 1, part(Math.min(u.max, u.shield)), 2, '#aee3ff');
      if (u.hero) g.drawImage(chip(u.el), x - 6, y - 2);
      else {
        const signs = u.fears.length * 10, room = w - signs - 4, step = Math.min(6, room / Math.max(1, u.guardMax)), y2 = y + (u.rank === 2 ? 8 : 6);
        for (let i = 0; i < u.guardMax; i++) g.drawImage(guardGem(u.broken === 2 ? 'dead' : i < u.guard ? 'on' : 'off'), Math.round(x + i * step), y2);
        u.fears.forEach((el, i) => g.drawImage(chip(el), x + w - 10 - i * 10, y2 - 1));
        if (u.stray || u.trait) {
          const t = u.trait ? TRAIT[u.trait] : { name: 'Stray', color: '#9ff0d8' }, off = !!u.trait && (u.broken > 0 || u.bare > 0);
          g.font = `400 7px ${PLAIN}`; g.textAlign = 'left';
          const tw = Math.ceil(g.measureText(t.name).width) + 6, [tx, ty] = this.lone(u) ? [Math.min(x + w + 2, wideMax - this.safe - tw - 2), y - 1] : [x, y2 + 9];
          plate(tx, ty, tw, 10, TONE.oak0); g.fillStyle = off ? '#8d7d98' : t.color; g.fillText(t.name, tx + 3, ty + 5.2);
          if (off) box(tx + 2, ty + 5, tw - 4, 1, '#8d7d98');
        }
      }
      // What it suffers or enjoys, one above the other at its side.
      let sy = y - 12; const sx = u.hero ? Math.min(wideMax - 10, x + w + 2) : Math.max(1, x - 11);
      for (const s of ['burn', 'weak', 'expose', 'regen', 'taunt'] as const) if (u.st[s] > 0) { g.drawImage(mark(s), sx, sy); sy -= 9; }
      const head = Math.round((a.y - a.tall) * q), bob = Math.floor(this.t * 2.2) % 2;
      if (u.mark) g.drawImage(chip(u.mark), Math.round(X - a.wide * q * 0.5 - 6), Math.round((a.y - a.tall * 0.4) * q) + bob);
      if (u.hero) {
        const inc = incoming.get(u.uid) ?? [], low = this.slim && f.heroes.length > 2 && u === f.heroes[2], next = low ? this.actors.find((b) => b.u === f.heroes[1] && !b.dead && b.u.hp > 0) : undefined;
        inc.forEach((el, i) => {
          // On a phone the third stands right under the first: its signs go beside it, below the bar of the second.
          const ix = low ? Math.round(x + w + 3 + i * 15) : Math.round(X + (i - (inc.length - 1) / 2) * 15) - 5, iy = low ? Math.max(Math.round(a.y * q) - 13, next ? this.rack(next)[1] + 11 : 0) - bob : Math.max(Math.round(this.roof * q), head - 17) - bob, v = f.brace(u, el) / (u.acted ? 1 : RULES.hold), c = v < 1 ? '#7fd35c' : v > 1 ? '#ff4a3c' : TONE.lamp;
          plate(ix - 2, iy - 2, 15, 15, c); box(ix + 3, iy + 13, 5, 1, TONE.ink); box(ix + 3, iy + 12, 5, 1, c); box(ix + 4, iy + 13, 3, 1, c); box(ix + 4, iy + 14, 3, 1, TONE.ink); g.drawImage(chip(el), ix, iy);
        });
      } else if (planning) this.bubble(a, X, head, f.up.length < (this.slim ? 2 : 3) || u.uid === this.target);
    }
  }
  /** What a Wraith is about to do, on a slip of paper above its head. */
  private bubble(a: Actor, X: number, head: number, full: boolean): void {
    const g = this.g, u = a.u, it = u.intent, danger = it === 'nova' || it === 'charge', wideMax = Math.floor(this.cv.width / K);
    if (!it && u.broken !== 2 && this.f?.yard === 'calm') return;
    const lone = this.lone(u), wide = (a.wide * this.z) / K / 2;
    // While a number flies up here, it has the place to itself.
    if (!lone && this.nums.some((n) => n.t < 0.5 && Math.abs(n.x - a.x) < a.wide * 0.6)) return;
    const wards = !it || !INTENT[it].hits ? [] : u.wards.every((q) => q === u.wards[0]) ? u.wards.slice(0, 1) : u.wards;
    const say = (name: boolean): string => (u.broken === 2 ? 'Broken' : !it ? 'Staggered' : INTENT[it].hits ? `${name ? `${INTENT[it].name} ` : danger ? '! ' : ''}${fmt(Math.max(1, this.f!.might(u) * INTENT[it].pow * (u.st.weak ? 0.7 : 1)))}${INTENT[it].hits > 1 ? `×${INTENT[it].hits}` : ''}` : it === 'charge' ? 'Charging!' : INTENT[it].name);
    g.font = `400 9px ${BOLD}`; g.textAlign = 'left';
    const long = (q: string): number => Math.ceil(g.measureText(q).width) + 9 + wards.length * 11;
    // Beside a boss that stands alone it ends before your team: if the name does not fit there, the number says enough.
    const team = lone ? this.actors.reduce((m, q) => (q.u.hero && q.u.hp > 0 ? Math.max(m, ((q.x + q.wide / 2) * this.z) / K) : m), 0) + 3 : 0, text = say(full && (!lone || long(say(true)) < X - wide - 2 - team));
    const w = long(text), h = 15, bob = danger ? Math.floor(this.t * 6) % 2 : 0, y = Math.max(Math.round(this.roof * (this.z / K)) - 4, lone ? head : head - h - 5) - bob;
    // On a phone it makes way for the bar of whoever stands behind, and for the name of its trait.
    const wall = this.slim ? this.actors.reduce((m, b) => { if (b === a || b.u.hero || b.dead || b.u.hp <= 0 || b.x < a.x) return m; const [bx, by] = this.rack(b); return by < y + h + 1 && by + (b.u.trait || b.u.stray ? 26 : 14) > y ? Math.min(m, bx - 1) : m; }, 1e4) : 1e4;
    const x = Math.max(this.safe + 3, Math.min(wideMax - this.safe - w - 3, wall - w, Math.round(lone ? Math.max(team, X - wide - 2 - w) : X - w / 2))), tip = Math.max(x + 5, Math.min(x + w - 10, X - 2));
    const c = danger ? TONE.ember : it === null ? '#8d7d98' : TONE.paper, d = danger ? TONE.ember2 : it === null ? '#6d5a78' : TONE.paper3, up = danger ? TONE.ember1 : it === null ? '#b3a4bd' : TONE.paper1;
    const box = (a1: number, b: number, w1: number, h1: number, q: string): void => { g.fillStyle = q; g.fillRect(a1, b, w1, h1); };
    box(x + 1, y, w - 2, h, TONE.ink); box(x, y + 1, w, h - 2, TONE.ink); box(x + 1, y + 1, w - 2, h - 2, c); box(x + 2, y + 1, w - 4, 1, up); box(x + 2, y + h - 2, w - 4, 1, d);
    box(tip, y + h - 1, 5, 1, c); box(tip - 1, y + h - 1, 1, 2, TONE.ink); box(tip + 5, y + h - 1, 1, 2, TONE.ink); box(tip + 1, y + h, 3, 1, c); box(tip, y + h, 1, 2, TONE.ink); box(tip + 4, y + h, 1, 2, TONE.ink); box(tip + 1, y + h + 1, 3, 1, TONE.ink);
    wards.forEach((el, i) => g.drawImage(chip(el), x + 2 + i * 11, y + 2));
    g.fillStyle = danger || !it ? '#fff' : TONE.ink; g.fillText(text, x + 5 + wards.length * 11, y + h / 2 + 0.6);
  }
  protected numbers(dt: number): void {
    const g = this.g, z = this.z;
    g.setTransform(1, 0, 0, 1, this.ox, this.oy);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const n of this.nums) {
      n.t += dt;
      const q = n.t / n.life;
      if (q >= 1) continue;
      const pop = q < 0.12 ? 0.5 + (q / 0.12) * 0.95 : q < 0.26 ? 1.45 - ((q - 0.12) / 0.14) * 0.45 : 1, s = Math.round(n.size * pop * z * 0.94), o = Math.max(2, Math.round(s * 0.085));
      g.font = `400 ${s}px ${BOLD}`;
      const half = g.measureText(n.text).width / 2, x = Math.round(Math.max(half + 12, Math.min(this.cv.width - half - 12, (n.x + n.vx * n.t) * z))), y = Math.round(Math.max(this.roof * z + s * 0.4, (n.y - (1 - (1 - q) ** 3) * 15) * z));
      g.globalAlpha = q > 0.76 ? (1 - q) / 0.24 : 1;
      g.fillStyle = TONE.ink;
      for (const [a, b] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o], [0, o * 2]]) g.fillText(n.text, x + a, y + b);
      g.fillStyle = n.color; g.fillText(n.text, x, y);
    }
    this.nums = this.nums.filter((n) => n.t < n.life);
    g.globalAlpha = 1;
  }
}

/** The rings. When you strike they close on whoever you strike; when you ward, on the four signs in front of you. */
export class Rings extends Timing {
  private at: [number, number][] = [];
  private low = document.createElement('canvas');
  private lg = this.low.getContext('2d')!;
  private clean = true;
  settle(): void { const r = this.cv.getBoundingClientRect(); this.at = this.seats().map(([x, y]) => [x - r.left, y - r.top]); }
  resize(): void { super.resize(); this.low.width = Math.ceil(this.w / PX) + 1; this.low.height = Math.ceil(this.h / PX) + 1; this.settle(); }
  protected wardAt(x: number, y: number): Ward { let best = 0, d = 1e9; this.at.forEach(([a, b], i) => { const q = Math.hypot(a - x, b - y); if (q < d) { d = q; best = i; } }); return WARDS[best]; }
  protected place(el: El): [number, number, number] {
    if (this.mode === 'ward') { const [x, y] = this.at[Math.max(0, WARDS.indexOf(el as Ward))] ?? [this.w / 2, this.h * 0.8]; return [x, y, 18 * PX]; }
    return [this.strikeAt[0], this.strikeAt[1], 18 * PX];
  }
  /** A circle of whole dots. */
  private hoopAt(x: number, y: number, r: number, th: number, c: string): void {
    const g = this.lg, X = Math.round(x / PX), Y = Math.round(y / PX), out = r, inn = r - th;
    g.fillStyle = c;
    for (let j = -Math.ceil(out); j <= Math.ceil(out); j++) {
      const a = out * out - j * j; if (a < 0) continue;
      const w = Math.round(Math.sqrt(a)), b = inn > 0 ? inn * inn - j * j : -1, v = b > 0 ? Math.round(Math.sqrt(b)) : 0;
      if (v > 0) { g.fillRect(X - w, Y + j, w - v, 1); g.fillRect(X + v, Y + j, w - v, 1); } else g.fillRect(X - w, Y + j, w * 2, 1);
    }
  }
  protected paint(dt: number, now: number): void {
    const g = this.g, l = this.lg, c = this.cue, alive = this.mode === 'ward' || !!c || this.marks.length > 0;
    if (!alive && this.clean) return;
    this.clean = !alive;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    if (!alive) return;
    l.clearRect(0, 0, this.low.width, this.low.height);
    const keys: [string, number, number][] = [];
    if (this.mode === 'ward') WARDS.forEach((el, i) => {
      const [x, y] = this.place(el), down = this.pressed === el && this.press > 0.35;
      l.drawImage(medal(el, down), Math.round(x / PX) - (MEDAL >> 1), Math.round(y / PX) - (MEDAL >> 1));
      if (this.keys) keys.push([this.keys[i], x, y]);
    });
    else if (c) {
      // Not a disc but an eye to look through, so you see whom you hit.
      const [x, y, R] = this.place(c.el), r = R / PX - (this.press > 0.3 ? 1 : 0), [a, b, d] = SIGN[c.el];
      l.globalAlpha = 0.28; this.hoopAt(x, y, r - 1, r, TONE.ink); l.globalAlpha = 1;
      this.hoopAt(x, y, r + 1, 5, TONE.ink); this.hoopAt(x, y, r, 3, b); this.hoopAt(x, y - PX, r - 0.4, 1, a); void d;
    }
    if (c) {
      if (c.decoy && now < c.decoy.out + 120) this.close(c.decoy.el, now, 1 - Math.max(0, now - c.decoy.out) / 120);
      this.close(c.el, now, 1);
    }
    for (const m of this.marks) if (m.g === 'perfect' && m.t < 0.8) { const r = m.r / PX + m.t * 26; l.globalAlpha = 1 - m.t; this.hoopAt(m.x, m.y, r + 1, 5 * (1 - m.t) + 1, TONE.lamp2); this.hoopAt(m.x, m.y, r, 3 * (1 - m.t) + 1, TONE.lamp1); l.globalAlpha = 1; }
    g.imageSmoothingEnabled = false;
    g.drawImage(this.low, 0, 0, this.low.width * K, this.low.height * K);
    const s = this.dpr, u = this.u, say = (t: string, x: number, y: number, size: number, color: string): void => { const o = Math.max(2, Math.round(size * s * 0.09)); g.font = `400 ${Math.round(size * s)}px ${BOLD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const X = Math.round(x * s), Y = Math.round(y * s); g.fillStyle = TONE.ink; for (const [a, b] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]]) g.fillText(t, X + a, Y + b); g.fillStyle = color; g.fillText(t, X, Y); };
    for (const [t, x, y] of keys) say(t, x - 15 * PX, y - 14 * PX, 22 * u, '#fff1d2');
    for (const m of this.marks) {
      m.t += dt * 1.9;
      if (m.t >= 1) continue;
      const p = m.g === 'perfect', pop = m.t < 0.1 ? 0.7 + m.t * 6 : m.t < 0.2 ? 1.3 - (m.t - 0.1) * 3 : 1;
      g.globalAlpha = 1 - Math.max(0, m.t - 0.55) / 0.45;
      const half = 90 * u; say(p ? 'Perfect!' : m.text, Math.max(half, Math.min(this.w - half, m.x)), Math.max(34 * u, m.y - m.r - (16 + m.t * 20) * u), (p ? 42 : 28) * u * pop, p ? '#ffe45e' : m.g === 'good' ? '#fff6e2' : '#ff9a8a');
      g.globalAlpha = 1;
    }
    this.marks = this.marks.filter((m) => m.t < 1);
  }
  private close(el: El, now: number, show: number): void {
    const c = this.cue!, total = c.land - c.born, left = c.land - now, q = 1 - left / total, [x, y, R] = this.place(el), near = Math.abs(left + this.lag) < this.span[0] * this.ease * c.keen, hard = c.keen < 1;
    const r = (R + Math.max(-2 * PX, (left / 900) * 38 * PX)) / PX, l = this.lg;
    l.globalAlpha = Math.min(1, q * 5) * (left < 0 ? Math.max(0, 1 + left / (260 * this.ease)) : 1) * show;
    // The hardest blows come as a double ring of fire: from far off you see that this one asks for more.
    if (hard) { this.hoopAt(x, y, r + 7, 4, TONE.ink); this.hoopAt(x, y, r + 6, 2, near ? '#ffffff' : '#ff7a3c'); }
    this.hoopAt(x, y, r + 2, near ? 6 : 5, TONE.ink); this.hoopAt(x, y, r + 1, near ? 4 : 3, near ? '#ffffff' : hard ? '#ffd25a' : '#fff1c4'); if (!near) this.hoopAt(x, y, r + 1, 1, hard ? '#ff7a3c' : SIGN[el][1]);
    if (this.held && Math.floor(now / 220) % 2) { this.hoopAt(x, y, r + 6, 2, '#ffffff'); }
    l.globalAlpha = 1;
  }
}
