import * as A from '../../core/actions';
import { formOf, levelOf, skinOf } from '../../core/calc';
import { REGIONS, SP } from '../../core/data';
import { DEEP_AT, DEEP_KIN } from '../../core/nightfolk';
import { FOOT, still } from '../creatures';
import { h, icon, toggle } from '../dom';
import { big, lying } from '../gear';
import { deepPanel, type Panel } from '../panels';
import { hex, mix, type RGB } from '../pixel';
import { building, seeded, tierOf } from '../world';
import type { App } from '../app';
import { bayer } from './arena';
import { field, lookOf, thing, type Prop } from './map';
import { sheet } from './sheet';
import { PX, TONE } from './skin';

/** From one floor to the next, and how thick the rock in between is. */
const STEP = 44, SLAB = 8, SMALL = 0.6;
const EARTH = ['#2f1d22', '#4e3129', '#6b4533', '#875c3f'].map(hex), ROCK = ['#231c2c', '#3a3040', '#514556', '#6b5d6c'].map(hex);
/** What can stand underground. */
const DEEP: Prop[] = ['shard', 'pillar', 'ruin', 'rock', 'cap', 'candle', 'spire', 'stump'];
/** Where a floor lies in the world: the same as in the fight there. */
const landOf = (f: number): string => REGIONS[Math.floor((f - 1) / 5 + 5) % REGIONS.length].id;
/** The ladder down stands at the right on odd floors, and at the left on even ones. */
const side = (f: number): 1 | -1 => (f % 2 ? 1 : -1);

/** Going down: the shaft cut open from the side, with every floor you came through, and what looks back at you from below. */
export function shaftPanel(app: App): Panel {
  const cv = h('canvas', { class: 'landcv', 'aria-hidden': 'true' }), g = cv.getContext('2d')!, marks = h('div', { class: 'depths', 'aria-hidden': 'true' }), pit = h('div', { class: 'pit' }, cv, marks), book = h('section', { class: 'book' });
  /** On a phone the note is as long as what it has to say. */
  const tall = (): number => (book.querySelector<HTMLElement>('.leaf')?.offsetHeight ?? 0) + (book.querySelector<HTMLElement>('.cash')?.offsetHeight ?? 0) + PX * 22, page = sheet((room) => Math.min(0.74, tall() / room), book);
  const cuts = new Map<number, HTMLCanvasElement>(), tags = new Map<number, HTMLElement>();
  let W = 0, H = 0, free = 0, left = 9, hud = 27, bottom = 0, sky: HTMLCanvasElement | null = null, halo: HTMLCanvasElement | null = null, cam = NaN, look = 0, t = 0, wait = 0, size = '', on = -1, walk = 1, told = '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), low = (): number => bottom, right = (): number => free - 9;
  /** On a phone there is just enough room for everybody. */
  const narrow = (): boolean => right() - left < 270;
  const ladder = (f: number): number => (f === 0 || side(f) < 0 ? left + 16 : right() - 16);
  const floorNow = (): number => app.s.run?.floor ?? 0;
  /** How far the picture has to hang down to show what matters now. */
  const aim = (): number => { const f = floorNow(), room = low() - hud; return f ? f * STEP - Math.round(hud + room * (big() ? 0.63 : 0.72)) : -Math.round(hud + room * (big() ? 0.38 : 0.5)); };

  /** One floor, with the rock around it. */
  function cut(f: number): HTMLCanvasElement {
    let c = cuts.get(f);
    if (c) return c;
    c = document.createElement('canvas'); c.width = W; c.height = STEP;
    const q = c.getContext('2d')!, im = q.createImageData(W, STEP), d = im.data, rnd = seeded(f * 97 + 13), wob = field(f * 31 + 5), soil = field(900), land = lookOf(landOf(f)), back = [land.look.land[0], land.look.land[1], land.look.land[2]].map((x) => mix(hex(x), hex('#241430'), 0.4)), lit = mix(hex(land.look.land[2]), hex('#1c1026'), 0.2), a = left, b = right(), cave = STEP - SLAB;
    const put = (x: number, y: number, v: RGB): void => { const k = (y * W + x) * 4; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255; };
    // The gallery: `y` runs from its roof to its floor, and then through the rock below it.
    const roof = (x: number): number => { const e = Math.min(x - a, b - x), arch = e < 9 ? Math.round((9 - e) * (9 - e) * 0.13) : 0; return 1 + arch + Math.round(wob(x * 0.21, 3) * 4.4 + (wob(x * 0.9, 9) > 0.8 ? 3 : 0)); };
    const wall = (y: number): number => Math.round(wob(1, y * 0.25) * 3);
    const under = (x: number, y: number): boolean => y < cave && y >= roof(x) && x >= a + wall(y) && x <= b - wall(y);
    for (let y = 0; y < STEP; y++) for (let x = 0; x < W; x++) {
      if (under(x, y)) {
        const n = wob(x * 0.05 + 7, y * 0.09) * 2.1 + (bayer(x, y) - 0.5) * 0.7 + (y / cave) * 0.7 - 0.45, col = back[Math.max(0, Math.min(2, Math.floor(n)))];
        put(x, y, y - roof(x) < 2 ? mix(col, hex('#120a1a'), 0.45) : col);
        continue;
      }
      const deepness = f + y / STEP + (soil(x * 0.04, f * 1.3 + y * 0.03) - 0.5) * 2.4, pal = deepness < 2.6 ? EARTH : ROCK, n = soil(x * 0.11 + 40, (f * STEP + y) * 0.16) * 3.3 + (bayer(x, y) - 0.5) * 0.8;
      let col = pal[Math.max(0, Math.min(3, Math.floor(n)))];
      if (y === cave && x > a - 2 && x < b + 2) col = lit; else if (y === cave + 1 && x > a - 2 && x < b + 2) col = mix(lit, hex('#1c1026'), 0.4);
      else if (under(x, y + 1) || under(x + 1, y) || under(x - 1, y)) col = hex('#160e1c');
      put(x, y, col);
    }
    q.putImageData(im, 0, 0);
    // Props of old timber hold the roof up.
    const beam = (x: number, y: number, w: number, hh: number, col: string): void => { q.fillStyle = col; q.fillRect(x, y, w, hh); }, mid = Math.round((a + b) / 2), gap = Math.round((b - a) / 5.2);
    for (const x of [mid - gap * 2, mid - gap, mid + gap, mid + gap * 2]) {
      const y = roof(x) + 1 + Math.floor(rnd() * 2);
      beam(x - 3, y, 7, cave - y, TONE.ink); beam(x - 2, y, 5, cave - y, TONE.oak2); beam(x - 2, y, 1, cave - y, TONE.oak3); beam(x + 2, y, 1, cave - y, TONE.oak1);
      beam(x - 14, y - 1, 29, 6, TONE.ink); beam(x - 13, y, 27, 4, TONE.oak3); beam(x - 13, y, 27, 1, TONE.oak4); beam(x - 13, y + 3, 27, 1, TONE.oak1); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) beam(x + s * (3 + k) - (s < 0 ? 1 : 0), y + 10 - k, 2, 2, k % 2 ? TONE.oak1 : TONE.oak2); beam(x, cave - 9 - Math.floor(rnd() * 8), 1, 4, TONE.oak1);
    }
    // What grew here or was left behind.
    const kinds = land.look.props.map(([k]) => k).filter((k) => DEEP.includes(k)), n = Math.max(2, Math.round((b - a) / 74));
    for (let i = 0; i < n; i++) {
      const kind = kinds[Math.floor(rnd() * kinds.length)] ?? 'rock', x = Math.round(a + 30 + ((i + 0.2 + rnd() * 0.6) / n) * (b - a - 60)), z = kind === 'rock' || kind === 'stump' ? 0.62 : 0.5, p = thing(landOf(f), kind, Math.floor(rnd() * 4), z);
      if (Math.abs(x - ladder(f)) < 22 || Math.abs(x - ladder(f - 1)) < 22 || [mid - gap * 2, mid - gap, mid + gap, mid + gap * 2].some((v) => Math.abs(v - x) < 8)) continue;
      q.globalAlpha = 0.86; q.drawImage(p, Math.round(x - 24 * z), Math.round(cave + 2 - 57 * z)); q.globalAlpha = 1;
    }
    cuts.set(f, c);
    return c;
  }
  const px = (x: number, y: number, w: number, hh: number, col: string): void => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, hh); };
  function rungs(x: number, y0: number, y1: number): void { px(x - 5, y0, 3, y1 - y0, TONE.ink); px(x + 3, y0, 3, y1 - y0, TONE.ink); for (let y = y0 + 2; y < y1 - 1; y += 5) { px(x - 4, y - 1, 9, 3, TONE.ink); px(x - 4, y, 9, 1, TONE.oak4); } px(x - 4, y0, 1, y1 - y0, TONE.oak4); px(x + 4, y0, 1, y1 - y0, TONE.oak3); }
  /** Everything above the ground: the loom, the winch over the shaft, the last trees. */
  function above(): HTMLCanvasElement {
    const HI = 150, c = document.createElement('canvas'), q = c.getContext('2d')!; c.width = W; c.height = HI;
    const im = q.createImageData(W, HI), d = im.data, blue = ['#7cc4e8', '#97d3ee', '#b7e3f0', '#d6f0ea', '#eef7df'].map(hex), hills = ['#6fa66a', '#5b9160'].map(hex), n1 = field(41), n2 = field(77), grass = ['#4f7a43', '#7ba653', '#a6c767'].map(hex);
    for (let y = 0; y < HI; y++) for (let x = 0; x < W; x++) {
      const far = HI - 40 - n1(x * 0.02, 1) * 26, near = HI - 24 - n2(x * 0.045, 2) * 18, v = (y / (HI - 40)) * 4.6, e = Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0);
      let col = blue[Math.max(0, Math.min(4, e))];
      if (y > far) col = mix(hills[0], blue[3], 0.42); if (y > near) col = mix(hills[1], blue[3], 0.16); if (y > HI - 7 - n1(x * 0.3, 8) * 2) col = grass[Math.max(0, Math.min(2, Math.floor(n2(x * 0.2, y * 0.3) * 3.2)))]; if (y >= HI - 1) col = grass[0];
      const k = (y * W + x) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    q.putImageData(im, 0, 0);
    const r = seeded(5); for (let x = 60; x < W; x += 24 + Math.floor(r() * 22)) { if (Math.abs(x - free * 0.8) < 46 || x < 120 || r() < 0.3) continue; const p = thing('home', r() < 0.6 ? 'tree' : 'pine', Math.floor(r() * 4), 0.86); q.drawImage(p, Math.round(x - 24 * 0.86), Math.round(HI - 3 - 57 * 0.86)); }
    const lv = levelOf(app.s, 'loom'), x = Math.round(free * 0.8);
    if (lv > 0) { const p = building('loom', tierOf(lv))[0]; q.drawImage(p, x - Math.round(p.width / 2), HI - 2 - Math.round((p.height * 66) / 72)); }
    return c;
  }
  function measure(): void {
    const rest = page.rest(), side1 = !big() && lying();
    W = Math.ceil(innerWidth / PX); H = Math.ceil(innerHeight / PX);
    if (big()) { free = Math.floor((book.getBoundingClientRect().left || innerWidth * 0.72) / PX) - 2; left = 9; hud = 27; bottom = H - 31; }
    else { free = Math.floor(rest.right / PX) + (side1 ? -2 : 4); left = side1 ? Math.ceil((document.querySelector('.nav')?.getBoundingClientRect().right ?? 0) / PX) + 5 : 5; hud = Math.ceil(rest.hud / PX) + 1; bottom = side1 ? H : Math.floor(rest.foot / PX); }
    cv.width = W; cv.height = H; cv.style.width = `${W * PX}px`; cv.style.height = `${H * PX}px`;
    cuts.clear(); marks.replaceChildren(); tags.clear(); sky = above(); if (Number.isNaN(cam) || calm.matches) cam = aim();
  }
  const imgs = (ids: string[]): [HTMLCanvasElement, number][] => ids.filter((id) => app.s.owned[id] && SP[id]).map((id) => [still(id, formOf(app.s.owned[id].lv), skinOf(app.s.owned[id]), SMALL), FOOT * SMALL]);
  function stand(img: HTMLCanvasElement, foot: number, x: number, y: number, flip: boolean, hop: number): void {
    g.fillStyle = 'rgba(16,6,20,.4)'; for (const [w, k] of [[22, 0], [16, 1]]) g.fillRect(Math.round(x - w / 2), Math.round(y) + k, w, 1);
    const X = Math.round(x - img.width / 2), Y = Math.round(y - img.height + foot + 1 - hop);
    if (!flip) return void g.drawImage(img, X, Y);
    g.save(); g.translate(X + img.width, Y); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore();
  }
  function lantern(x: number, y: number, lit: boolean, k: number): void {
    if (lit) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.72 + k * 0.28; g.drawImage(glow(), 0, 0, 101, 36, x - 50, y - 13, 101, 36); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    px(x, y - 9, 1, 5, TONE.ink); px(x - 3, y - 4, 7, 2, TONE.ink); px(x - 3, y - 2, 7, 8, TONE.ink); px(x - 2, y - 1, 5, 6, lit ? '#ffbe3a' : '#3d3040'); if (lit) px(x - 1, y, 3, 4, '#fff3c4');
  }
  /** The light of one lantern on the rock behind it, in a few steps. */
  function glow(): HTMLCanvasElement {
    if (halo) return halo;
    halo = document.createElement('canvas'); halo.width = 101; halo.height = 36;
    const q = halo.getContext('2d')!;
    for (let y = 0; y < 36; y++) for (let x = 0; x < 101; x++) { const v = (1 - Math.hypot((x - 50) * 0.72, y - 13) / 36) * 5, e = Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0); if (v <= 0 || e <= 0) continue; q.fillStyle = `rgba(255,166,72,${Math.min(5, e) * 0.058})`; q.fillRect(x, y, 1, 1); }
    return halo;
  }
  /** Somebody who lives here and whom you have never met: a shape in front of its own light. */
  const shapes = new Map<string, HTMLCanvasElement>(), home = (f: number): string | undefined => DEEP_KIN.find((k) => DEEP_AT[k] === f && !app.s.owned[k]);
  function shape(id: string): HTMLCanvasElement {
    let c = shapes.get(id);
    if (!c) { const p = still(id, 0, 'own', SMALL), q = (c = document.createElement('canvas')).getContext('2d')!; c.width = p.width; c.height = p.height; q.drawImage(p, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1a0f22'; q.fillRect(0, 0, c.width, c.height); shapes.set(id, c); }
    return c;
  }
  const shine = (x: number, y: number, k: number): void => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.8 + k * 0.2; for (let i = 0; i < 2; i++) g.drawImage(glow(), Math.round(x - 50), Math.round(y - 24)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  /** What waits in the dark: only its eyes. */
  function eyes(f: number, y: number): void {
    const big = f % 10 === 0 ? 3 : f % 5 === 0 ? 2 : 1, n = big > 1 ? 1 : f < 3 ? 2 : 3, r = seeded(f * 53), dir = side(f), x0 = dir > 0 ? right() - 52 : left + 52;
    for (let i = home(f) ? 1 : 0; i < n; i++) {
      const x = Math.round(x0 - dir * i * 26 + (r() - 0.5) * 8), up = Math.round(9 + r() * 6 + big * 3), shut = (t * 0.6 + r() * 5) % 4 < 0.16; if (shut) continue;
      const col = big > 1 ? '#ff6a4a' : ['#ffe08a', '#ff9cc0', '#9fe8ff'][Math.floor(r() * 3)], w = big + 1, gap = big * 2 + 3;
      for (const s of [0, gap]) { px(x + s, y - up, w, w, col); px(x + s + (dir > 0 ? 0 : w - 1), y - up, 1, big > 1 ? w : 1, '#fff3c4'); }
    }
  }
  function draw(): void {
    const s = app.s, now = floorNow(), top = Math.floor(cam), k = 0.5 + 0.5 * Math.sin(t * 5.3) * Math.sin(t * 2.1), hop = (i: number): number => (calm.matches ? 0 : Math.sin(t * 1.7 + i * 1.9) > 0.55 ? 1 : 0);
    if (-top > 0) g.drawImage(sky!, 0, -top - sky!.height); if (-top > sky!.height) px(0, 0, W, -top - sky!.height, '#7cc4e8');
    const f0 = Math.max(1, Math.floor(top / STEP)), f1 = Math.floor((top + H) / STEP) + 1;
    for (let f = f0; f <= f1; f++) {
      const y = (f - 1) * STEP - top, known = f <= s.deep, here = now > 0 && f <= now, feet = y + STEP - SLAB;
      g.drawImage(cut(f), 0, y);
      const veil = f === now ? 0 : here ? 0.12 : known ? 0.26 : 0.6;
      if (veil) { g.fillStyle = `rgba(14,7,20,${veil})`; g.fillRect(left, y, right() - left, STEP - SLAB); }
      // The hole in the roof where the ladder comes through.
      const x = ladder(f - 1); px(x - 8, y - SLAB, 17, SLAB + 5, '#160e1c'); rungs(x, y - SLAB - 4, feet);
      const lamp = Math.round((left + right()) / 2); lantern(lamp, y + 14, here || known, k); if (f % 5 === 0) { lantern(lamp - 26, y + 14, here || known, k); lantern(lamp + 26, y + 14, here || known, k); }
      if (!here && !known) eyes(f, feet);
      const who = f === now ? undefined : home(f); if (who) { const X = side(f) > 0 ? right() - 38 : left + 38, p = shape(who); shine(X, feet, k); g.drawImage(p, Math.round(X - p.width / 2), Math.round(feet - p.height + FOOT * SMALL + 1)); }
      if (f === s.deep) { const X = narrow() ? left + 52 : side(f) > 0 ? left + 58 : right() - 58; px(X - 1, feet - 28, 4, 28, TONE.ink); px(X, feet - 27, 2, 27, TONE.oak4); px(X + 2, feet - 26, 15 - Math.round(k * 2), 9, TONE.ink); px(X + 2, feet - 25, 13 - Math.round(k * 2), 7, '#dc5038'); px(X + 2, feet - 25, 13 - Math.round(k * 2), 2, '#ff9a72'); }
    }
    // The mouth of the shaft, with the winch above it.
    if (-top > -20) { const y = -top, x = ladder(0); px(x - 12, y - 4, 25, 5, TONE.ink); px(x - 11, y - 3, 23, 3, TONE.stone); px(x - 11, y - 3, 23, 1, TONE.stone1); px(x - 6, y - 3, 13, 5, '#160e1c'); rungs(x, y - 10, y + 6); px(x - 12, y - 32, 3, 29, TONE.ink); px(x - 11, y - 31, 1, 28, TONE.oak4); px(x + 10, y - 32, 3, 29, TONE.ink); px(x + 11, y - 31, 1, 28, TONE.oak3); px(x - 15, y - 36, 31, 6, TONE.ink); px(x - 14, y - 35, 29, 4, TONE.oak3); px(x - 14, y - 35, 29, 1, TONE.oak4); if (!A.deepOpen(s)) { px(x - 10, y - 8, 21, 4, TONE.ink); px(x - 9, y - 7, 19, 2, TONE.oak4); px(x - 10, y - 14, 21, 4, TONE.ink); px(x - 9, y - 13, 19, 2, TONE.oak3); } }
    // Your team: beside the winch, or on the floor it has reached.
    const team = imgs(s.team), foes = now && s.run && !s.run.offer.length ? A.deepFoes(s)[0] : [], tight = narrow();
    const gap = tight ? Math.max(15, Math.min(27, Math.floor((right() - left - 100) / Math.max(1, team.length + foes.length - 2)))) : 27;
    if (!now) team.forEach(([img, foot], i) => stand(img, foot, ladder(0) + 38 + i * gap, -top - 1, i > 3, hop(i)));
    else {
      const w = Math.min(1, walk), dir = side(now), base = now * STEP - SLAB - top, shaft = ladder(now - 1);
      team.forEach(([img, foot], i) => {
        const home = shaft + dir * ((tight ? 24 : 30) + (team.length - 1 - i) * gap), u = Math.max(0, Math.min(1, w * 1.5 - i * 0.16)), down = Math.min(1, u / 0.55), go = Math.max(0, (u - 0.55) / 0.45);
        stand(img, foot, shaft + (home - shaft) * go, base - (1 - down) * STEP, dir < 0, u < 1 ? (Math.sin(t * 18 + i) > 0 ? 1 : 0) : hop(i));
      });
      if (foes.length) {
        const x0 = dir > 0 ? right() - (tight ? 26 : 34) : left + (tight ? 26 : 34);
        foes.forEach((q, i) => { const z = q.rank === 2 ? 0.8 : q.rank ? 0.7 : SMALL, img = still(q.sp, q.rank ? 1 : 0, q.stray ? 'own' : 'wild', z); const X = x0 - dir * (i * (tight ? gap : 28) + (q.rank === 2 ? 14 : 0)); if (q.stray) shine(X, base, k); stand(img, FOOT * z, X, base, dir > 0, hop(i + 4)); });
      }
    }
    if (!calm.matches) for (let i = 0; i < 12; i++) { const y = H - ((t * (3 + (i % 4)) + i * 41) % H); if (y + top < 4) continue; g.fillStyle = Math.sin(t + i) > 0 ? 'rgba(255,217,138,.6)' : 'rgba(255,170,190,.4)'; g.fillRect(Math.round(left + 8 + ((i * 67) % (free - 30)) + Math.sin(t * 0.6 + i) * 4), Math.round(y), 1, 1); }
    label(f0, f1);
  }
  /** The numbers on the wall, and what lies on floors nobody has reached yet. */
  function label(f0: number, f1: number): void {
    const s = app.s; marks.style.transform = `translateY(${-Math.floor(cam) * PX}px)`;
    for (const [f, e] of tags) if (f < f0 || f > f1) { e.remove(); tags.delete(f); }
    const key = `${s.deep}|${floorNow()}|${DEEP_KIN.filter((k) => s.owned[k]).length}`; if (key !== told) { told = key; marks.replaceChildren(); tags.clear(); }
    for (let f = f0; f <= f1; f++) if (!tags.has(f)) {
      const fresh = f > s.deep, e = h('div', { class: `depth ${f % 10 === 0 ? 'ten' : f % 5 === 0 ? 'five' : ''} ${f === floorNow() ? 'here' : ''}`, style: `top:${((f - 1) * STEP + 5) * PX}px;left:${Math.round((left + right()) / 2) * PX}px` }, h('b', {}, String(f)),
        f === s.deep ? h('small', {}, h('span', {}, 'Your '), 'deepest') : null, home(f) ? h('span', { class: 'pay' }, icon('paw-print')) : null, fresh && f % 5 === 0 ? h('span', { class: 'pay' }, icon('key')) : null, fresh && f % 3 === 0 ? h('span', { class: 'pay' }, icon('sparkles')) : null);
      tags.set(f, e); marks.append(e); toggle(e, 'short', f === s.deep && e.offsetLeft + e.offsetWidth > Math.min(innerWidth, free * PX) - 4);
    }
  }
  const flat = deepPanel(app, (top, rest) => {
    const pay = rest.filter((x) => x.classList.contains('cash')), more = rest.filter((x) => !pay.includes(x));
    book.replaceChildren(h('div', { class: 'pagebox' }, h('div', { class: 'leaf' }, top, ...more), ...pay));
    return page.over(pit);
  });
  flat.el.classList.add('shaft');
  const peer = (by: number): void => { const a = aim(); look = Math.max(-Math.round(hud + (low() - hud) * 0.38) - a, Math.min((Math.max(app.s.deep, floorNow()) + 5) * STEP - low() - a, look + by)); };
  pit.addEventListener('wheel', (ev) => { ev.preventDefault(); peer(Math.sign(ev.deltaY) * 22); }, { passive: false });
  // With a finger you pull the shaft up and down.
  let held = NaN;
  pit.addEventListener('pointerdown', (ev) => { held = ev.clientY; pit.setPointerCapture(ev.pointerId); });
  pit.addEventListener('pointermove', (ev) => { if (Number.isNaN(held)) return; peer((held - ev.clientY) / PX); held = ev.clientY; });
  for (const k of ['pointerup', 'pointercancel']) pit.addEventListener(k, () => { held = NaN; });
  return {
    ...flat,
    show: () => {
      flat.show();
      const f = floorNow();
      if (f !== on) { walk = f > 1 && on === f - 1 ? 0 : f === 1 && on === 0 ? 0 : 1; on = f; look = 0; }
      toggle(flat.el, 'under', f > 0);
    },
    frame: (dt) => {
      t += calm.matches ? 0 : dt; wait -= dt; walk += dt / 1.7;
      if (wait > 0) return;
      wait = 1 / 30;
      const at = `${innerWidth}|${innerHeight}|${window.devicePixelRatio}|${PX}|${levelOf(app.s, 'loom') > 0}|${big() ? Math.round(book.getBoundingClientRect().left) : `${tall()}|${page.rest().hud}`}`;
      if (at !== size) { size = at; cam = NaN; measure(); }
      const to = aim() + look; cam = calm.matches || Math.abs(to - cam) < 0.4 ? to : cam + (to - cam) * Math.min(1, dt * 60 * 0.055 * 2);
      draw();
    },
  };
}
