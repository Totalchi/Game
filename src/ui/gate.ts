import { EL_NAME, RARITY, SP } from '../core/data';
import * as A from '../core/actions';
import * as G from '../core/gate';
import { ahead } from '../core/ahead';
import { dur } from '../core/num';
import { h, icon } from './dom';
import { still } from './creatures';
import { glyph } from './panels';
import { boundSheet } from './rift';
import { offerHome } from './keep';
import { bellOffer } from './link';
import type { App } from './app';

const W = 176, H = 92, INK = '#170b22';
/** A creature that you can only just make out: a dark shape with a little moonlight on its back. */
function shape(sp: string, k: number): HTMLCanvasElement {
  const img = still(sp, 0, 'own', [0.4, 0.55, 0.75, 0.95][k]), c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d')!, tint = (col: string, x: number, y: number, a: number): void => {
    const t = document.createElement('canvas'); t.width = img.width; t.height = img.height;
    const q = t.getContext('2d')!; q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = a; q.fillStyle = col; q.fillRect(0, 0, t.width, t.height);
    g.drawImage(t, x, y);
  };
  tint('#8f9be0', 0, 0, 1);
  tint(INK, 1, 1, [1, 1, 0.94, 0.86][k]);
  return c;
}
/** The gate at night. `k` says how close it stands: -1 nobody, 0 only eyes in the hedge, 1 to 4 nearer and nearer. */
function scene(x: G.Guest | null, k: number, food: G.Food | null): HTMLCanvasElement {
  const c = h('canvas', { class: 'gatecv', width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const box = (col: string, a: number, b: number, w: number, q: number): void => { g.fillStyle = col; g.fillRect(a, b, w, q); };
  const who = x && k > 0 ? shape(x.sp, k - 1) : null;
  const draw = (t: number): void => {
    ['#141238', '#1b1a4a', '#25225a', '#322b68', '#453674'].forEach((col, i) => box(col, 0, i * 11, W, 12));
    for (let i = 0; i < 26; i++) { const q = (i * 73 + 19) % W, y = (i * 31 + 7) % 42; g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.4 + i * 2); box('#dfe6ff', q, y, 1, 1); }
    g.globalAlpha = 1;
    g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(28, 17, 8, 0, 6.3); g.fill(); g.fillStyle = '#1b1a4a'; g.beginPath(); g.arc(32, 14, 7, 0, 6.3); g.fill();
    g.fillStyle = '#231a48'; g.beginPath(); g.moveTo(0, 56); for (let i = 0; i <= W; i += 4) g.lineTo(i, 47 + Math.sin(i * 0.05) * 5 + Math.sin(i * 0.13) * 2); g.lineTo(W, 60); g.lineTo(0, 60); g.fill();
    box('#2c4a45', 0, 56, W, H - 56); box('#24403d', 0, 56, W, 3);
    for (let i = 0; i < 70; i++) box(i % 3 ? '#3a5f50' : '#1e3634', (i * 47 + 5) % W, 60 + ((i * 29) % 30), 1, 2);
    // The path out of the gate.
    g.fillStyle = '#5d5265'; g.beginPath(); g.moveTo(70, H); g.lineTo(118, H); g.lineTo(108, 57); g.lineTo(98, 57); g.fill();
    // Hedge on both sides.
    for (let i = 0; i < W; i += 7) if (i < 74 || i > 126) { g.fillStyle = INK; g.beginPath(); g.arc(i, 55, 9, 0, 6.3); g.fill(); g.fillStyle = '#25433c'; g.beginPath(); g.arc(i, 54, 7.5, 0, 6.3); g.fill(); box('#38604f', i - 3, 48 + (i % 3), 3, 1); }
    if (x && k === 0 && Math.sin(t * 0.9) > -0.93) { box('#ffe9a0', 141, 53, 2, 2); box('#ffe9a0', 147, 53, 2, 2); }
    const put = (): void => {
      if (!who) return;
      const [px, py] = [[104, 58], [103, 64], [106, 73], [110, 82]][k - 1], bob = Math.round(Math.sin(t * 2) * 0.6);
      g.fillStyle = 'rgba(10,4,20,.45)'; g.beginPath(); g.ellipse(px, py, 5 + k * 3.4, 1.4 + k * 0.6, 0, 0, 6.3); g.fill();
      g.drawImage(who, Math.round(px - who.width / 2), Math.round(py - who.height + 4 + k * 3.4 - bob));
    };
    if (k < 3) put();
    for (const q of [74, 124]) { box(INK, q - 1, 34, 8, 27); box('#6d5548', q, 35, 6, 25); box('#8d705d', q, 35, 2, 25); box(INK, q - 2, 31, 10, 4); box('#9b7f6a', q - 1, 32, 8, 2); }
    // The gate itself stands open a little.
    for (let i = 0; i < 3; i++) box('#58443c', 81 + i * 4, 41, 2, 18); box('#6d5548', 80, 44, 13, 2); box('#6d5548', 80, 53, 13, 2);
    const f = 0.5 + 0.12 * Math.sin(t * 7) + 0.08 * Math.sin(t * 11.3), d = g.createRadialGradient(127, 27, 1, 127, 27, 34);
    d.addColorStop(0, `rgba(255,205,110,${f})`); d.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = d; g.fillRect(90, 0, 80, 66);
    box(INK, 123, 22, 9, 10); box('#ffd77a', 124, 23, 7, 8); box('#fff6d8', 126, 25, 3, 5); box(INK, 125, 19, 5, 3);
    if (k >= 3) put();
    // The bowl.
    const bx = 70, by = 84;
    g.fillStyle = 'rgba(10,4,20,.4)'; g.beginPath(); g.ellipse(bx, by + 3, 13, 3, 0, 0, 6.3); g.fill();
    g.fillStyle = INK; g.beginPath(); g.ellipse(bx, by - 2, 12, 4, 0, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(bx - 12, by - 2); g.quadraticCurveTo(bx, by + 13, bx + 12, by - 2); g.fill();
    g.fillStyle = '#c9743f'; g.beginPath(); g.moveTo(bx - 11, by - 1); g.quadraticCurveTo(bx, by + 10, bx + 11, by - 1); g.fill(); box('#e8a066', bx - 8, by, 5, 1);
    g.fillStyle = '#8f4c28'; g.beginPath(); g.ellipse(bx, by - 2, 10.5, 3, 0, 0, 6.3); g.fill();
    if (food) {
      g.fillStyle = G.FOODS[food].color; g.beginPath(); g.ellipse(bx, by - 2.5, 9, 2.6, 0, 0, 6.3); g.fill();
      if (food === 'soup' || food === 'milk') for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3) % 1; g.globalAlpha = 0.5 * (1 - q); box('#fff', Math.round(bx - 4 + i * 4 + Math.sin(q * 6 + i) * 1.5), Math.round(by - 6 - q * 13), 1, 2); }
      g.globalAlpha = 1;
    }
  };
  const t0 = performance.now(), still_ = matchMedia('(prefers-reduced-motion: reduce)').matches;
  draw(0);
  const tick = (): void => { if (!c.isConnected && performance.now() - t0 > 500) return; draw((performance.now() - t0) / 1000); window.setTimeout(tick, 90); };
  if (!still_) window.setTimeout(tick, 90);
  return c;
}
/** 0 to 4: eyes in the hedge, then four places along the path. */
const place = (x: G.Guest): number => { const p = x.near / G.needOf(x.sp); return x.near === 0 ? 0 : p < 0.34 ? 1 : p < 0.67 ? 2 : p < 0.9 ? 3 : 4; };
const steps = (x: G.Guest): HTMLElement => { const n = G.needOf(x.sp); return h('div', { class: 'nearer' }, h('span', { class: 'gbar' }, h('i', { style: `transform:scaleX(${x.near / n})` })), h('small', {}, `${x.near} of ${n} steps closer`)); };

export function gateSheet(app: App): void {
  const s = app.s, got = G.look(s);
  if (got) {
    app.snd.fanfare(got.liked);
    if (got.here) {
      const p = A.letIn(s)!, first = s.gate.in === 1;
      G.prints(s);
      app.refresh(); app.persist();
      if (first) app.tell(s.best < 30 ? 'gate3' : 'gate4');
      return app.close(() => boundSheet(app, p, 'came in'));
    }
    app.persist();
  }
  const x = s.gate.guest, draw = (): void => { app.refresh(); app.persist(); gateSheet(app); };
  if (!x) {
    const three = G.prints(s);
    return app.openModal(app.sheet('guest', h('h2', {}, 'Prints at the gate'), scene(null, -1, null), h('p', {}, s.gate.in ? 'Word gets around. Three others have been here in the night.' : 'Three of them have been here in the night. Which one would you like to meet?'),
      h('div', { class: 'tracks' }, ...three.map((id, i) => { const r = RARITY[SP[id].rarity], n = Math.round(G.needOf(id) / 1.7); return h('button', { class: 'opt', style: `--c:${r.color}`, onclick: () => { if (G.follow(s, i)) { app.snd.buy(); draw(); } } }, glyph(SP[id].el), h('div', {}, h('b', { class: 'tint', style: `--c:${r.color}` }, `${r.name}, ${EL_NAME[SP[id].el]}`), h('small', {}, G.printOf(id)), h('small', { class: 'dim' }, `About ${n} bowls, and then it is yours`))); })),
      h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Later')));
  }
  if (x.out) {
    const left = h('b', {}, dur(x.left)), rows = ahead(s, app.st).slice(0, 3);
    return app.openModal(app.sheet('guest', h('h2', {}, 'The bowl is out'), scene(x, 0, x.out), h('p', {}, 'It only comes when nobody is watching. Go and do something else.'),
      h('div', { class: 'aheads' }, h('div', { class: 'can' }, icon('paw-print'), h('span', {}, 'Somebody comes to the bowl'), left), ...rows.map((q) => h('div', {}, icon(q.icon), h('span', {}, q.text), h('b', {}, dur(q.left))))),
      h('p', { class: 'note' }, 'All of this goes on when the game is closed. The bowl waits for you, however long you stay away.'),
      bellOffer(app),
      h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); offerHome(app); } }, 'All right')));
  }
  const m = G.mood(s.gate);
  app.openModal(app.sheet('guest', h('h2', {}, got ? (got.liked ? 'It left nothing' : 'It ate around the edges') : 'Somebody at the gate'), scene(x, place(x), null),
    got ? h('p', { class: got.liked ? 'good' : '' }, got.liked ? 'That was exactly right. Two steps closer.' : `${G.FOODS[got.food].name} was not quite it. Still, one step closer.`) : null,
    steps(x), h('p', { class: 'clue' }, G.clue(x)),
    h('h3', {}, m.hint), h('p', { class: 'note' }, 'What do you put in the bowl?'),
    h('div', { class: 'foods' }, ...m.menu.map((f) => h('button', { onclick: () => { if (G.putOut(s, f)) { app.snd.buy(); draw(); } } }, h('i', { style: `--c:${G.FOODS[f].color}` }), h('b', {}, G.FOODS[f].name)))),
    h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Later')));
}
export function gateLine(app: App): { title: string; sub: string } {
  const s = app.s, x = s.gate.guest;
  return G.emptyBowl(s) ? { title: 'Somebody has been here', sub: 'The bowl at the gate is empty. Go and look' }
    : x?.out ? { title: 'The bowl is out', sub: `Go and look in ${dur(x.left)}` }
      : x ? { title: 'Somebody at the gate', sub: 'What would it like tonight?' } : { title: 'Prints at the gate', sub: 'Three of them have been here' };
}
