import { flame } from './flame';
import { REGIONS, type Who } from '../core/data';
import { BELOW, CHAPTERS, NAME_MAX, QUESTIONS, VISION, answered, chapterNow, cleanName, cluesOf, missed, missedOf, partsOf, type Frame, type Prop } from '../core/saga';
import { papersNear, papersOf } from '../core/papers';
import { actLine, almost, chapterNo, decisions, paperPage } from './below';
import { LAMP_AT, OLD_DAYS } from '../core/olddays';
import type { State } from '../core/state';
import { breath, chapterBlocks, page, readyLine, speakLine, tools } from './reader';
import { lampPage, oldPage } from './olddays';
import { big, h, icon, setText, toast, toggle } from './dom';
import { Pix, ramp, silhouette } from './pixel';
import { figure } from './portraits';
import { gear, lying } from './gear';
import { TILE, land } from './world';
import { FILMS } from './film/films';
import { film, picture } from './film/play';
import type { App } from './app';

// ---------------------------------------------------------------- pictures of what was
const W = 176, H = 112, GY = 80;
const props = new Map<string, HTMLCanvasElement>();
type Draw = (p: Pix) => void;
const PROP: Record<Exclude<Prop, 'city' | 'pit'>, { w: number; h: number; pal: string[]; draw: Draw }> = {
  oven: { w: 64, h: 56, pal: ['#b5694a', '#e0c39a', '#3a1c28', '#ff9a3c', '#8a5a3a'], draw: (p) => {
    p.poly([[-24, 0], [-24, -10], [24, -10], [24, 0]], 1, { d: -1 }); p.ell(0, -14, 23, 21, 0); p.poly([[-24, -10], [24, -10], [24, 0], [-24, 0]], 1); p.poly([[8, -30], [8, -50], [17, -50], [17, -26]], 0, { d: -1 }); p.poly([[6, -49], [19, -49], [19, -53], [6, -53]], 1);
    p.ell(0, -13, 11, 10, 2, { t: 1 }); p.poly([[-11, -13], [11, -13], [11, -7], [-11, -7]], 2, { t: 1, soft: true }); p.ell(0, -9, 8, 5, 3, { soft: true, t: 3 }); p.ell(0, -8, 4, 3, 3, { soft: true, t: 4 });
    for (const x of [-20, 16]) p.ell(x, -13, 5, 3, 4); p.limb(-22, -13.5, -18, -13.5, 1, 1, 1, { soft: true, t: 4 });
  } },
  desk: { w: 60, h: 44, pal: ['#8a5a3a', '#efe2c2', '#ffd34f', '#3a2030'], draw: (p) => {
    p.limb(-20, 0, -20, -15, 3, 3, 0, { d: -1 }); p.limb(20, 0, 20, -15, 3, 3, 0, { d: -1 }); p.poly([[-25, -14], [-25, -18], [25, -18], [25, -14]], 0);
    p.poly([[-12, -18], [-10, -21], [2, -20], [14, -22], [16, -18]], 1); p.limb(2, -20, 2, -18, 1, 1, 3, { soft: true });
    p.limb(20, -18, 20, -26, 4, 4, 1); p.ell(20, -29.5, 1.8, 3.4, 2, { soft: true, t: 4 });
  } },
  pyre: { w: 60, h: 44, pal: ['#8d7a78', '#d8c9b8', '#5a464c'], draw: (p) => { for (const [a, b] of [[-22, 12], [-12, 22], [-18, 18]]) p.limb(a, -1, b, -13, 6, 5, 0); p.limb(-20, -2, 20, -3, 7, 7, 1); p.limb(-14, -9, 14, -10, 6, 6, 2); } },
  bell: { w: 80, h: 76, pal: ['#d9a441', '#6b4a5e', '#3a2030'], draw: (p) => {
    p.limb(-30, 0, -24, -66, 5, 4, 1); p.limb(30, 0, 24, -66, 5, 4, 1); p.limb(-29, -66, 29, -66, 6, 6, 1); p.limb(0, -66, 0, -56, 4, 4, 2);
    p.poly([[-19, -16], [-14, -24], [-12, -46], [-6, -56], [6, -56], [12, -46], [14, -24], [19, -16]], 0); p.limb(-19, -16, 19, -16, 5, 5, 0, { d: 1 }); p.limb(-12, -40, 12, -40, 1.6, 1.6, 0, { d: -1, soft: true }); p.ell(0, -12, 4, 4, 2);
  } },
  swing: { w: 76, h: 60, pal: ['#8a5a3a', '#c9c4d8', '#d0572f', '#4e8b4c'], draw: (p) => {
    for (const s of [-1, 1]) { p.limb(s * 30, 0, s * 23, -48, 4, 4, 0); p.limb(s * 17, 0, s * 23, -48, 3.4, 3.4, 0, { d: -1 }); } p.limb(-26, -49, 26, -49, 5, 5, 0);
    p.limb(-9, -47, -9, -11, 1.4, 1.4, 1, { t: 4 }); p.limb(9, -47, 9, -11, 1.4, 1.4, 1, { t: 3 }); p.poly([[-12, -11], [12, -11], [12, -7], [-12, -7]], 2);
    for (const [x, y] of [[-30, -3], [29, -4], [24, -1], [-24, 0]]) p.ell(x, y, 5, 4, 3);
  } },
  boat: { w: 92, h: 46, pal: ['#7a5238', '#a9805a', '#b9a9c8', '#2a1a28'], draw: (p) => {
    p.poly([[-38, -16], [38, -16], [30, -2], [-28, -2]], 0); p.limb(-39, -16, 39, -16, 4, 4, 1); p.poly([[-22, -17], [-22, -20], [-12, -20], [-12, -17]], 1); p.poly([[8, -17], [8, -20], [20, -20], [20, -17]], 1);
    p.limb(-12, -24, 26, 1, 2, 2.6, 1); p.poly([[-22, -18], [-19, -35], [-12, -40], [-6, -35], [-4, -18]], 2, { d: -1 }); p.ell(-12, -32, 4, 4.6, 3, { t: 0 });
  } },
  pier: { w: 128, h: 26, pal: ['#9a6b45', '#6d4632'], draw: (p) => { for (const x of [-50, -18, 18, 50]) p.limb(x, 0, x, -13, 5, 5, 1, { d: -1 }); p.poly([[-60, -10], [-60, -17], [60, -17], [60, -10]], 0); for (let x = -50; x < 60; x += 12) p.limb(x, -16, x, -11, 0.8, 0.8, 1, { soft: true, t: 1 }); } },
  ditch: { w: 72, h: 20, pal: ['#6c4a34', '#8fae58'], draw: (p) => { p.ell(0, -4, 32, 6, 0, { d: -1 }); for (const x of [-30, -22, -9, 6, 19, 28]) p.poly([[x - 4, 0], [x, -8], [x + 4, 0]], 1); } },
  window: { w: 96, h: 74, pal: ['#7a5a6a', '#ffd77a', '#4a3040', '#b0503f'], draw: (p) => {
    p.poly([[-34, 0], [-34, -44], [34, -44], [34, 0]], 0); p.poly([[-42, -42], [-22, -68], [22, -68], [42, -42]], 3); p.poly([[-14, -10], [-14, -34], [14, -34], [14, -10]], 1, { t: 4 }); p.limb(0, -34, 0, -10, 2.4, 2.4, 2); p.limb(-14, -22, 14, -22, 2.4, 2.4, 2); p.limb(-17, -9, 17, -9, 3.4, 3.4, 2);
  } },
};
function prop(k: keyof typeof PROP): HTMLCanvasElement {
  let c = props.get(k);
  if (!c) { const d = PROP[k], p = new Pix(d.w, d.h, d.pal.map(ramp)); p.view(d.w / 2, d.h - 2, 1); d.draw(p); props.set(k, (c = p.bake())); }
  return c;
}
/** How large the hands are and how far down: they fill a wide picture, and on a phone held upright they stay above the words. */
const grip = (w: number, hgt: number): [number, number] => { if (hgt < w * 1.15) return [hgt / H, 0]; const k = (w / W) * 1.2; return [k, Math.round(hgt * 0.3 - 54 * k)]; };
/** Two hands in the dark. The one from above has a burn on the thumb. */
function hands(w: number, hgt: number): HTMLCanvasElement {
  const key = `hands${w}x${hgt}`, [k, oy] = grip(w, hgt);
  let c = props.get(key);
  if (c) return c;
  const p = new Pix(w, hgt, ['#c8c3dc', '#2c1b45', '#d49a72', '#a34545', '#8d2f3a'].map(ramp));
  p.view((w - W * k) / 2, oy, k);
  if (w !== W) { p.limb(-70, 191, 20, 118, 52, 34, 1); p.limb(258, -85, 168, -6, 54, 36, 3); }
  p.limb(20, 118, 62, 84, 34, 27, 1); p.limb(56, 88, 92, 60, 17, 14, 0);
  p.ell(99, 53, 11, 10, 0); p.limb(103, 49, 119, 47, 7, 5, 0); p.limb(103, 54, 118, 55, 7, 5, 0); p.limb(98, 46, 109, 37, 7, 5, 0);
  p.limb(168, -6, 124, 32, 36, 28, 3); p.limb(130, 28, 105, 46, 19, 17, 2);
  p.ell(93, 57, 13, 12, 2); for (const [x, y] of [[74, 60], [77, 67], [83, 73]]) p.limb(88, 58, x, y, 8, 6, 2);
  p.limb(96, 48, 80, 50, 9, 7, 2); p.ell(81, 50, 3.4, 3, 4, { soft: true, t: 3 }); p.dot(80, 49, 4, 4, 2);
  props.set(key, (c = p.bake()));
  return c;
}
const ghost = (): HTMLCanvasElement => { let c = props.get('four'); if (!c) props.set('four', (c = silhouette(figure('you', 0), '#1b0c14'))); return c; };

export { flame };
/** The same picture, however large the window: what happens stays in the middle, and the land goes on to both sides. */
function paint(g: CanvasRenderingContext2D, f: Frame, t: number, RW = W, RH = H): void {
  // Upright on a phone it happens in the upper half, with the words below. On its side the words need a little more room.
  const full = RW !== W || RH !== H, tall = full && RH > RW * 1.15, side = Math.round((RW - W) / 2), down = !full ? 0 : tall ? Math.round(RH * 0.47) - H + 11 : RH - H - (lying() ? 50 : 28);
  g.imageSmoothingEnabled = false;
  if (f.close) {
    const [k, oy] = grip(RW, RH), mx = tall ? RW / 2 + 4 * k : side + 92, my = 54 * k + oy, grad = g.createRadialGradient(mx, my, 8, mx, my, 96 * k);
    grad.addColorStop(0, '#5a2348'); grad.addColorStop(0.55, '#24103a'); grad.addColorStop(1, '#0d0716');
    g.fillStyle = grad; g.fillRect(0, 0, RW, RH);
    const sway = Math.round(Math.sin(t * 1.8));
    g.drawImage(hands(RW, RH), 0, sway);
  } else {
    const l = land(f.land), pale = f.land.startsWith('pyre');
    const gy = GY + down;
    if (full) { g.fillStyle = l.theme.sky[0]; g.fillRect(0, 0, RW, RH); }
    g.drawImage(l.sky, 0, 0, l.sky.width, l.sky.height, -10, gy - 100, RW + 20, l.sky.height);
    l.layers.forEach((c, k) => { const x = -40 - k * 34 - Math.round(t * (k + 1) * 0.5) % 40; g.drawImage(c, x, gy - 100); if (full) g.drawImage(c, x + TILE, gy - 100); });
    g.drawImage(l.ground, 0, 0, TILE, 60, 0, gy, TILE, full ? RH - gy : 60);
    g.save(); g.translate(side, down);
    const at = f.prop?.[1] ?? 0, kind = f.prop?.[0], base = H - 11;
    const more = Math.ceil(side / 21);
    if (kind === 'city') for (let i = -more; i < 9 + more; i++) {
      const x = i * 21 - 4, w = 17, top = 48 + ((((i * 37) % 23) + 23) % 23);
      g.fillStyle = '#1c0d18'; g.fillRect(x, top, w, base - top); g.beginPath(); g.moveTo(x - 2, top); g.lineTo(x + w / 2, top - 11); g.lineTo(x + w + 2, top); g.fill();
      g.fillStyle = (Math.floor(t * 6) + i + more * 5) % 5 ? '#ffb03f' : '#ff7a2a'; for (const [a, b] of [[4, 6], [10, 6], [4, 15], [10, 15]]) if (top + b < base - 4) g.fillRect(x + a, top + b, 3, 4);
      if (i % 2) flame(g, x + 8, top - 5, 1.1 + (i % 3) * 0.3, t + i, false);
    } else if (kind === 'pit') {
      g.fillStyle = '#0a0410'; g.beginPath(); [[-34, 0], [-20, -7], [-6, -4], [9, -9], [24, -4], [35, -1], [26, 8], [8, 6], [-5, 11], [-22, 6]].forEach(([x, y]) => g.lineTo(at + x, base - 2 + y)); g.fill();
      g.fillStyle = '#ff7a8c'; for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; g.fillRect(at - 14 + i * 14, base - Math.round(q * 26), 1, 1); }
    }
    const put = (img: HTMLCanvasElement, x: number, y: number, flip = false): void => { g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); g.drawImage(img, -Math.round(img.width / 2), -img.height); g.restore(); };
    const p = kind && kind !== 'city' && kind !== 'pit' ? prop(kind) : null, front = kind === 'ditch';
    if (p && !front) put(p, at, base + 1 + (kind === 'boat' ? Math.round(Math.sin(t * 1.4)) : 0));
    if (kind === 'pyre') flame(g, at, base - 12, 2, t, pale);
    const mid = f.cast?.length ? f.cast.reduce((a, [, x]) => a + x, 0) / f.cast.length : 0;
    for (const [who, x, sits] of f.cast ?? []) {
      const y = kind === 'pier' ? base - 9 : base + (sits ? 7 : 0), img = who === 'four' ? ghost() : figure(who as Who, 0);
      if (kind !== 'pier' && !sits) { g.fillStyle = 'rgba(16,6,24,.35)'; g.beginPath(); g.ellipse(x, base - 1, 8, 2.4, 0, 0, 6.3); g.fill(); }
      // Everybody looks at what matters: the thing, or each other.
      put(img, x, y + (Math.sin(t * 2 + x) > 0.5 ? 1 : 0), (p && kind !== 'pier' ? at : mid) < x);
      if (who === 'four') { g.fillStyle = Math.floor(t * 7 + x) % 2 ? '#ff8a2a' : '#ffd34f'; for (let i = 0; i < 4; i++) { const q = (t * 0.5 + i / 4) % 1; g.fillRect(Math.round(x - 5 + i * 3 + Math.sin(q * 6 + i) * 2), Math.round(y - 14 - q * 20), 1, 1); } }
    }
    if (p && front) put(p, at, base + 7);
    if (kind === 'window') { g.fillStyle = 'rgba(255,215,122,.16)'; g.beginPath(); g.ellipse(at, base, 40, 10, 0, 0, 6.3); g.fill(); }
    g.restore();
  }
  if (f.fx === 'embers') for (let i = 0; i < (full ? 48 : 22); i++) { const q = (t * (0.12 + (i % 5) * 0.03) + i * 0.37) % 1; g.fillStyle = i % 3 ? '#ff9a3c' : '#ffe08a'; g.fillRect(Math.round((i * 53 + Math.sin(q * 8 + i) * 6) % RW), Math.round(RH - q * RH), 1 + (i % 4 ? 0 : 1), 1); }
  if (f.fx === 'rain') { g.fillStyle = 'rgba(200,225,255,.55)'; for (let i = 0; i < (full ? 110 : 46); i++) { const q = (t * 1.7 + i * 0.29) % 1; g.fillRect(Math.round((i * 41 - q * 14 + RW) % RW), Math.round(q * RH), 1, 4); } }
  // A land by itself is not a memory.
  if (full && !f.text) return;
  // Memory is browner than the world, and darker at the edges.
  g.fillStyle = f.fx === 'dark' ? 'rgba(18,8,32,.5)' : 'rgba(96,52,34,.2)'; g.fillRect(0, 0, RW, RH);
  const v = g.createRadialGradient(RW / 2, RH / 2, 46 * (RW / W), RW / 2, RH / 2, 112 * (RW / W));
  v.addColorStop(0, 'rgba(18,8,24,0)'); v.addColorStop(1, 'rgba(18,8,24,.85)'); g.fillStyle = v; g.fillRect(0, 0, RW, RH);
}
/** A moving picture that stops by itself when it leaves the screen. */
function reel(first: Frame, whole = false): { cv: HTMLCanvasElement; show: (f: Frame) => void } {
  // A film fills the window.
  const room = whole ? gear().film() : null, [w, hgt] = room ?? [W, H];
  const cv = h('canvas', { class: room ? 'reel whole' : 'reel', width: w, height: hgt, 'aria-hidden': 'true' }), g = cv.getContext('2d')!;
  if (room) { cv.style.width = `${w * room[2]}px`; cv.style.height = `${hgt * room[2]}px`; }
  let now = first, t = 0, last = 0, seen = false;
  const step = (ms: number): void => {
    if (!cv.isConnected) { if (!seen) requestAnimationFrame(step); return; }
    seen = true;
    if (ms - last > 80) { t += Math.min(0.2, (ms - last) / 1000); last = ms; paint(g, now, t, w, hgt); }
    requestAnimationFrame(step);
  };
  paint(g, now, 0, w, hgt);
  requestAnimationFrame(step);
  return { cv, show: (f) => { now = f; paint(g, f, t, w, hgt); cv.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 420 }); } };
}
export const reelFor = (f: Frame): HTMLCanvasElement => reel(f).cv;
/** What somebody remembers: a few pictures, one line each. */
export function vision(app: App, key: string, done?: () => void): void {
  if (FILMS[key]) return film(app, key, done);
  const v = VISION[key], text = h('p', { 'aria-live': 'polite' }), dots = h('div', { class: 'dots' }, ...v.frames.map(() => h('i', {}))), r = reel(v.frames[0], true);
  let k = -1, turn = 0;
  const end = (): void => { turn++; app.snd.hush(); app.close(done); };
  const show = (): void => {
    const mine = ++turn, l = { who: 'teller' as const, text: v.frames[k].text };
    r.show(v.frames[k]);
    setText(text, l.text);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k));
    speakLine(app, l, (spoken) => { if (mine === turn) breath(app, el, spoken, () => { if (mine === turn) next(1); }, 900); });
    if (v.frames[k + 1]) readyLine(app, { who: 'teller', text: v.frames[k + 1].text });
  };
  const next = (d: number): void => {
    if (k + d < 0) return;
    if (k + d >= v.frames.length) return end();
    app.snd.tap();
    k += d;
    show();
  };
  const el = h('div', { class: 'modal vision', role: 'dialog', 'aria-modal': 'true', onclick: () => next(1) }, h('div', { class: 'film' }, h('b', {}, v.name), r.cv, h('div', { class: 'cap' }, text)), dots,
    h('div', { class: 'under' }, tools(app, () => next(-1), show), h('button', { class: 'skip', onclick: (e: Event) => { e.stopPropagation(); end(); } }, 'Skip'), h('button', { class: 'more', 'data-go': true, 'aria-label': 'Continue' }, icon('chevron-right'))));
  if (key[0] === 'w') el.dataset.song = `last${key[1]}`;
  app.openModal(el);
  next(1);
}
export const landOf = (c: number): string => c === BELOW ? 'below' : REGIONS[c % REGIONS.length].id + (c >= REGIONS.length ? '2' : '');
export function chapterCard(app: App, c: number): void {
  const x = CHAPTERS[c], r = reel({ land: landOf(c), text: '' }, true), act = actLine(c);
  app.snd.surge();
  app.openModal(h('div', { class: 'modal vision chapter', role: 'dialog', 'aria-modal': 'true', onclick: () => app.closeModal() }, r.cv, h('div', { class: 'title' }, act ? h('em', {}, act) : null, h('small', {}, chapterNo(c)), h('h2', {}, x.name), h('p', {}, x.open)), h('button', { class: 'more', 'data-go': true, 'aria-label': 'Continue' }, icon('chevron-right'))));
  speakLine(app, { who: 'teller', text: x.open });
}

// ---------------------------------------------------------------- the book
const said = (k: string): string => {
  const n = Number(k.slice(1));
  if (VISION[k]) return VISION[k].name;
  if (k === 'fire') return 'Everyone round the fire';
  if (k[0] === 'z') return ['Somebody is knocking', 'The hand on the bell', 'What she was called'][n];
  return k[0] === 'r' ? `Into ${REGIONS[n % REGIONS.length].name.replace(/^The /, 'the ')}` : k[0] === 's' ? `Stage ${n}` : k[0] === 'x' ? 'Afterwards' : `After stage ${n * 10 + 10}`;
};
let open = -1;
type Leaf = 'story' | 'old' | 'lamps' | 'papers' | 'asks';
/** The book: chapters to read or to hear, the old days to live through again, whose lamps you lit, and what you still want to know. */
export function storybook(app: App, at = open, leaf: Leaf = 'story'): void {
  const s = app.s, here = chapterNow(s);
  open = at < 0 || at > here ? here : at;
  const again = (k: string): void => { app.closeModal(); app.play(k, () => storybook(app)); };
  const read = (c: number): void => page(app, CHAPTERS[c].name, chapterNo(c), chapterBlocks(s, c, said, (k, i) => (FILMS[k] ? picture(FILMS[k][i], app.shakeOn) : reelFor(VISION[k].frames[i]))), () => storybook(app, c), c < here ? { text: 'Next chapter', go: () => read(c + 1) } : undefined);
  // One after the other, so that closing the game in the middle loses nothing.
  const catchUp = (c: number): void => { const k = missedOf(s, c)[0]; if (!k) return storybook(app, c); app.closeModal(); app.tell(k); app.later(() => catchUp(c)); };
  const card = (c: number): HTMLElement => {
    const parts = partsOf(s, c), over = c === BELOW ? !!s.last : s.best >= c * 10 + 10, on = c === open, rest = missedOf(s, c).length, act = actLine(c);
    return h('section', { class: `chap ${on ? 'on' : ''}` }, act ? h('h4', {}, act) : null, h('button', { class: 'chaphead', 'aria-expanded': String(on), onclick: () => { app.snd.tap(); storybook(app, on ? here : c); } }, h('small', {}, `Chapter ${c + 1}`), h('b', {}, CHAPTERS[c].name), rest ? h('i', { class: 'new' }, String(rest)) : null, icon(over ? 'check' : 'footprints')),
      on ? h('p', { class: 'sayable', role: 'button', tabindex: 0, onclick: () => speakLine(app, { who: 'teller', text: over ? CHAPTERS[c].recap : CHAPTERS[c].open }) }, icon('volume-2'), over ? CHAPTERS[c].recap : CHAPTERS[c].open) : null,
      on && rest ? h('button', { class: 'btn readit', onclick: () => catchUp(c) }, icon('sparkles'), rest === 1 ? 'A scene you walked past' : `${rest} scenes you walked past`) : null,
      on ? h('button', { class: `btn readit ${rest ? 'ghost' : ''}`, onclick: () => read(c) }, icon('headphones'), 'Read or listen') : null,
      on && parts.length ? h('details', { class: 'scenes' }, h('summary', {}, `${parts.length} scene${parts.length > 1 ? 's' : ''}, one by one`), h('div', { class: 'parts' }, ...parts.map((k) => h('button', { class: VISION[k] ? 'pic' : '', onclick: () => again(k) }, VISION[k] ? icon('sparkles') : null, said(k))))) : null);
  };
  const asks = QUESTIONS.map((q) => ({ q, clues: cluesOf(s, q), done: answered(s, q) })).filter((x) => x.clues.length);
  const tabs: [Leaf, string, boolean, boolean][] = [['story', 'Story', true, false], ['old', 'Past', s.best >= OLD_DAYS[0].at, OLD_DAYS.some((x) => s.best >= x.at && !s.old.includes(x.id))], ['lamps', 'Lamps', s.best >= LAMP_AT, false], ['papers', 'Papers', papersOf(s).length + papersNear(s).length > 0, false], ['asks', 'Clues', asks.length > 0, false]];
  const body: (Node | null)[] = leaf === 'old' ? oldPage(app, () => storybook(app, open, 'old')) : leaf === 'lamps' ? lampPage(app) : leaf === 'papers' ? paperPage(app)
    : leaf === 'asks' ? [...almost(s), ...asks.map((x) => h('details', { class: `quest ${x.done ? 'done' : ''}` }, h('summary', {}, icon(x.done ? 'check' : 'eye-off'), h('b', {}, x.q.q), h('small', {}, x.done ? 'Answered' : `${x.clues.length} clue${x.clues.length > 1 ? 's' : ''}`)), h('ul', {}, ...x.clues.map((c) => h('li', {}, c))), x.done ? h('p', {}, x.q.a) : null)), ...decisions(app, () => storybook(app, open, 'asks'))]
      : [missed(s) ? h('p', { class: 'note' }, 'A number behind a chapter: scenes that were written after you came by there.') : null, ...Array.from({ length: here + 1 }, (_, i) => card(here - i)), here < BELOW - 1 ? h('p', { class: 'note' }, `Chapter ${here + 2} begins after stage ${here * 10 + 10}.`) : null,
        s.best >= 120 ? h('button', { class: 'btn ghost', onclick: () => { app.closeModal(); nameSheet(app, () => storybook(app)); } }, s.name ? `Your name: ${s.name}` : 'Tell them your name') : null];
  const shown = tabs.filter((x) => x[2]);
  app.snd.tap();
  const el = app.sheet('storybook', h('h2', {}, 'The story so far'),
    shown.length > 1 ? h('div', { class: 'leaves', role: 'tablist' }, ...shown.map(([id, name, , dot]) => { const b = h('button', { role: 'tab', 'aria-selected': String(id === leaf), onclick: () => storybook(app, open, id) }, name); toggle(b, 'sel', id === leaf); toggle(b, 'dot', dot && id !== leaf); return b; })) : null, ...body,
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close'));
  app.openModal(el);
}
/** The bell has said it. Only the player knows what it said. */
export function nameSheet(app: App, done?: () => void): void {
  const box = h('input', { type: 'text', maxlength: NAME_MAX, value: app.s.name, 'aria-label': 'Your name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
  const end = (name: string): void => { app.s.name = name; app.persist(); app.close(done); };
  const say = (): void => { const n = cleanName(box.value); if (!n) { app.snd.deny(); toast('Letters and numbers, please. The bell is old.'); return; } app.snd.fanfare(true); end(n); };
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') say(); });
  app.openModal(app.sheet('naming', h('h2', {}, 'It is saying your name'), h('p', {}, 'What do you hear?'), box, h('button', { class: 'btn', onclick: say }, 'Yes. That is me.'), h('button', { class: 'link', onclick: () => end('') }, 'Keep it to myself'), app.s.name && big() ? h('button', { class: 'link', onclick: () => app.close(done) }, 'Leave it as it is') : null));
}
/** Chapter and next question, for a line on the road. */
export function chapterLine(s: State): { title: string; sub: string } {
  const c = chapterNow(s), q = QUESTIONS.filter((x) => cluesOf(s, x).length && !answered(s, x)).pop();
  return { title: `Chapter ${c + 1}: ${CHAPTERS[c].name}`, sub: q ? q.q : CHAPTERS[c].open };
}
