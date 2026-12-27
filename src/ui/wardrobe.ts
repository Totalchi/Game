import { formOf, skinOf } from '../core/calc';
import { SP } from '../core/data';
import { canWear, dress, FIRST_SETS, REGAL, REGALIA, takeSet, wearerOf, type RegaliaId } from '../core/regalia';
import type { App } from './app';
import { FOOT, frameAt, still, type Skin } from './creatures';
import { h, icon, said, sprite, toast } from './dom';
import { drawBit, drawBlow, drawCut, drift, fling, FLAIR, type Bit } from './regalfx';

const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A small stage on which a creature shows what it is wearing. It stops by itself when it leaves the page. */
function stage(id: string, form: number, look: () => RegaliaId | null, plain: Skin): { el: HTMLCanvasElement; strike: () => void } {
  const W = 200, H = 128, floor = H - 14, el = h('canvas', { class: 'robestage', width: W * 2, height: H * 2, role: 'img', 'aria-label': `${SP[id].name} on show` }), g = el.getContext('2d')!;
  g.scale(2, 2);
  let bits: Bit[] = [], last = 0, t = 0, act = 9, was: RegaliaId | null | undefined;
  const draw = (now: number): void => {
    if (last && !el.isConnected) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0), r = look(), f = r ? FLAIR[r] : null;
    last = now || 1;
    t += dt;
    act += dt;
    if (r !== was) { was = r; bits = []; act = 9; }
    const sky = g.createLinearGradient(0, 0, 0, H);
    (f ? f.sky : ['#241030', '#3b2450', '#6a4a78']).forEach((c, i) => sky.addColorStop([0, 0.62, 1][i], c));
    g.globalAlpha = 1;
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // Dark enough behind for every set to stand out.
    const dim = g.createRadialGradient(W / 2, H * 0.52, 8, W / 2, H * 0.52, 118);
    dim.addColorStop(0, 'rgba(22,10,34,.62)');
    dim.addColorStop(1, 'rgba(22,10,34,.28)');
    g.fillStyle = dim;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(12,5,20,.55)';
    g.beginPath();
    g.ellipse(W / 2, floor, 46, 7, 0, 0, 7);
    g.fill();
    const skin: Skin = r ?? plain, img = frameAt(id, form, skin, 1, Math.floor(t * 5.2)), k = [1.5, 1.3, 1.2][form], cut = act < 1.05, hop = act >= 1.05 && act < 1.3 ? Math.sin(((act - 1.05) / 0.25) * Math.PI) * 9 : 0;
    g.imageSmoothingEnabled = false;
    g.drawImage(img, Math.round(W / 2 - (img.width * k) / 2 + hop), Math.round(floor - (img.height - FOOT) * k), img.width * k, img.height * k);
    if (r) {
      if (!calm() && bits.length < 60 && Math.random() < 0.16) bits.push(drift(r, W / 2, floor, 1.5));
      if (act - dt < 1.2 && act >= 1.2) bits.push(...fling(r, W / 2 + 60, floor - 24, 26, 120));
      if (act >= 1.2 && act < 1.8) drawBlow(g, r, (act - 1.2) / 0.6, W / 2 + 60, floor - 24, floor, 1.1);
    }
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.max(0, Math.min(1, (b.life - b.t) * 3)); drawBit(g, b); }
    bits = bits.filter((b) => b.t < b.life);
    g.globalAlpha = 1;
    if (r && cut) drawCut(g, r, frameAt(id, form, r, 1, Math.floor(t * 5.2)), act / 1.05, W, H);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return { el, strike: () => { if (look()) act = calm() ? 1.1 : 0; } };
}

/** Everything a creature can wear, on the creature itself. */
export function wardrobe(app: App, id: string, back?: () => void): void {
  const s = app.s, o = s.owned[id];
  if (!o) return;
  const form = formOf(o.lv), plain = skinOf({ ...o, look: undefined });
  let at: RegaliaId | null = o.look ?? (REGALIA.find((r) => canWear(s, r.id)) ?? REGALIA[0]).id;
  const show = stage(id, form, () => at, plain), name = h('h2', {}), text = h('p', { class: 'robetext' }), adds = h('p', { class: 'note' }), how = h('p', { class: 'robehow' });
  const wear = h('button', { class: 'btn', onclick: () => {
    const from = at && at !== o.look ? wearerOf(s, at) : null;
    if (o.look === (at ?? undefined)) { dress(s, id, null); app.snd.tap(); } else if (dress(s, id, at)) { app.snd.fanfare(true); show.strike(); if (from) toast(`${SP[from].name} hands it to ${SP[id].name}`); } else { app.snd.deny(); if (at) toast(way(at)); return; }
    app.persist();
    app.refresh();
    paint();
  } });
  /** How you get a set you do not have. */
  const way = (r: RegaliaId): string => { const e = REGAL[r].earn; return e ? `${e.text}: ${Math.min(e.need, e.have(s))}/${e.need}` : !s.robe && FIRST_SETS.includes(r) ? 'One of three you can win at your gate' : 'Comes with the shop, later on'; };
  const blow = h('button', { class: 'btn ghost', onclick: () => { app.snd.regal(); show.strike(); } }, 'See ultimate');
  const tile = (r: RegaliaId | null): HTMLElement => h('button', { class: 'robetile', 'data-r': r ?? '', style: `--c:${r ? REGAL[r].color : '#a58cb0'}`, 'aria-label': r ? REGAL[r].name : 'Its own look', onclick: () => { at = r; app.snd.tap(); paint(); } }, sprite(still(id, form, r ?? plain, 1)), r && !canWear(s, r) ? icon('lock') : null);
  const tiles = h('div', { class: 'robes few' }, ...[...REGALIA.map((r) => r.id), null].map(tile));
  const paint = (): void => {
    const r = at ? REGAL[at] : null, on = (o.look ?? null) === at, ok = !at || canWear(s, at), by = at && !on ? wearerOf(s, at) : null;
    for (const b of tiles.children as unknown as HTMLElement[]) { const k = b.dataset.r || null; b.classList.toggle('sel', k === at); b.setAttribute('aria-pressed', String(k === at)); b.classList.toggle('worn', k === (o.look ?? null)); }
    name.textContent = r ? r.name : 'Its own look';
    text.textContent = r ? r.text : 'Just as you met it.';
    adds.textContent = r ? r.adds : 'No regalia';
    how.textContent = !r ? '' : !ok ? way(r.id) : by ? `${SP[by].name} is wearing it now` : r.earn ? 'You earned this' : 'Yours for good';
    wear.textContent = on ? (at ? 'Take off' : 'Worn') : ok ? (by ? 'Hand it over' : 'Wear it') : 'Not yours yet';
    wear.classList.toggle('ghost', on || !ok);
    (wear as HTMLButtonElement).disabled = on && !at;
    blow.style.visibility = at ? '' : 'hidden';
  };
  paint();
  app.openModal(app.sheet('robing', show.el, name, text, adds, how, tiles, h('div', { class: 'two' }, blow, wear), h('button', { class: 'btn ghost', onclick: () => (back ? back() : app.closeModal()) }, back ? 'Back' : 'Close')));
}
/** Pick who gets dressed. */
export function dressing(app: App): void {
  const s = app.s, ids = Object.keys(s.owned).sort((a, b) => Number(s.team.includes(b)) - Number(s.team.includes(a)) || s.owned[b].lv - s.owned[a].lv);
  app.snd.tap();
  app.openModal(app.sheet('dressing', h('h2', {}, 'Wardrobe'), h('p', {}, 'There is one of every set, so one creature wears it at a time. It changes how they look and strike, never how strong they are.'),
    h('div', { class: 'robes' }, ...ids.map((id) => h('button', { class: `robetile ${s.owned[id].look ? 'worn' : ''}`, style: `--c:${s.owned[id].look ? REGAL[s.owned[id].look!].color : '#a58cb0'}`, onclick: () => { app.snd.tap(); wardrobe(app, id, () => dressing(app)); } }, sprite(still(id, formOf(s.owned[id].lv), skinOf(s.owned[id]))), h('small', {}, SP[id].name)))),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
/** The one you may choose after your first night at the gate. You see it on your own creatures before you decide. */
export function robeSheet(app: App): void {
  const s = app.s, team = s.team.filter((id) => s.owned[id]);
  let who = team[0], at: RegaliaId = FIRST_SETS[0];
  const box = h('div', { class: 'robebox' }), name = h('h3', {}), adds = h('p', { class: 'note' }), sets = h('div', { class: 'robes few' }), wearers = h('div', { class: 'robes few' });
  let show: ReturnType<typeof stage>;
  const bare = (id: string): Skin => skinOf({ ...s.owned[id], look: undefined }), form = (id: string): number => formOf(s.owned[id].lv);
  const pick = (el: HTMLElement, on: boolean): HTMLElement => { el.classList.toggle('sel', on); el.setAttribute('aria-pressed', String(on)); return el; };
  const paint = (whole = false): void => {
    if (whole) { show = stage(who, form(who), () => at, bare(who)); box.replaceChildren(show.el); }
    name.textContent = REGAL[at].name;
    adds.textContent = REGAL[at].adds;
    sets.replaceChildren(...FIRST_SETS.map((r) => pick(h('button', { class: 'robetile', 'data-r': r, style: `--c:${REGAL[r].color}`, 'aria-label': REGAL[r].name, onclick: () => { at = r; app.snd.tap(); paint(); show.strike(); } }, sprite(still(who, form(who), r, 1))), r === at)));
    wearers.replaceChildren(...team.map((id) => pick(h('button', { class: 'robetile', 'data-w': id, style: '--c:#a58cb0', 'aria-label': SP[id].name, onclick: () => { who = id; app.snd.tap(); paint(true); } }, sprite(still(id, form(id), bare(id)))), id === who)));
  };
  paint(true);
  app.openModal(app.sheet('robing gifted', box, h('h2', {}, 'Choose one to keep'), name, adds, sets, h('small', { class: 'robehow' }, 'Who shall wear it?'), wearers,
    h('button', { class: 'btn', 'data-go': true, onclick: () => {
      if (!takeSet(s, at, who)) return;
      app.snd.fanfare(true);
      app.refresh();
      app.persist();
      app.close(() => wornSheet(app, who, at));
    } }, 'This one')));
}
/** Yours, and where to find it again. */
function wornSheet(app: App, id: string, r: RegaliaId): void {
  const o = app.s.owned[id], show = stage(id, formOf(o.lv), () => r, skinOf({ ...o, look: undefined }));
  app.openModal(app.sheet('robing', show.el, h('h2', {}, `${REGAL[r].name} is yours`), h('p', {}, `${SP[id].name} is wearing it now.`), h('p', { class: 'keyline' }, icon('shirt'), said('To hand it to somebody else, tap them and then the shirt.')), h('p', { class: 'note' }, 'There is one of it, so one creature wears it at a time. It never makes anybody stronger.'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Beautiful')));
  show.strike();
}
