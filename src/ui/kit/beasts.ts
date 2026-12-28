import { REGIONS, RARITIES, RARITY, SP, SPECIES, STAR_COST } from '../../core/data';
import { HOME_OF } from '../../core/bestiary';
import { formOf, skinOf } from '../../core/calc';
import * as A from '../../core/actions';
import { bodyOf, flash, footAt, frameAt, still, type Skin } from '../creatures';
import { bounds, h, icon, named, setText, toggle } from '../dom';
import { big } from '../gear';
import { creaturesPanel, creatureSheet, face, glyph, starReady, type Panel } from '../panels';
import { land } from '../world';
import type { App } from '../app';
import { arena } from './arena';
import { riftPicture } from './rift';
import { sheet } from './sheet';
import { dotOf, PX } from './skin';

/** Somebody in the dots of the boards, without the empty edges, as large as fits in w by h of them. */
export function mini(id: string, form: number, skin: Skin, w: number, hgt: number, cls = ''): HTMLCanvasElement {
  const [bw, bh] = bodyOf(id, form, skin), size = Math.floor(Math.min(w / bw, hgt / bh, 0.86) * 50) / 50, src = still(id, form, skin, size), [x, y, ww, hh] = bounds(src);
  const c = h('canvas', { class: `art ${cls}`, width: ww, height: hh, style: `width:${ww * PX}px;height:${hh * PX}px` });
  c.getContext('2d')!.drawImage(src, -x, -y);
  return c;
}

const LEAVES = [['all', 'paw-print', 'Creatures'], ['gates', 'key', 'The Rift'], ['gear', 'gem', 'Charms'], ['album', 'book-open', 'Collection']] as const;
type Leaf = (typeof LEAVES)[number][0];

/** Everybody you have. The one you pick stands in the country it comes from, and the book with all the others lies beside it, or below it on a phone. */
export interface Roost extends Panel { seek(at: string): void }
export function beastsPanel(app: App): Roost {
  const cv = h('canvas', { class: 'landcv', 'aria-hidden': 'true' }), g = cv.getContext('2d')!, tiles = h('div', { class: 'tiles' }), missing = h('div', { class: 'missing' }), out = h('h3', {}), plaque = h('div', { class: 'plaque' }), book = h('section', { class: 'book' }), party = h('div', { class: 'party' });
  const page = sheet((room) => Math.min(0.68, Math.max(0.6, 290 / room)), plaque, book);
  const tab = {} as Record<Leaf, HTMLElement>, count = {} as Record<Leaf, HTMLElement>, leaf = {} as Record<Leaf, HTMLElement>;
  let pic = riftPicture(104, 102), shape = '';
  let sel = '', on: Leaf = 'all', sig = '', levels: (() => void)[] = [];
  let W = 0, H = 0, foot = 0, gy = 0, box = [0, 0, 1, 1], t = 0, wait = 0, size = '';
  /** Who stood there before, and how far the new one has come. */
  let was = '', came = 1, dir = 1, glad = 0;
  const bits: { x: number; y: number; v: number; w: number; a: number }[] = [];

  function turn(to: Leaf, loud = false): void {
    if (loud) app.snd.tap();
    on = to;
    for (const [k] of LEAVES) { toggle(leaf[k], 'none', k !== to); toggle(tab[k], 'sel', k === to); tab[k].setAttribute('aria-selected', String(k === to)); }
    book.parentElement!.dataset.on = to;
    if (loud) page.settle();
  }
  function pick(id: string): void {
    if (id === sel) return creatureSheet(app, id);
    const all = [...tiles.children].map((x) => (x as HTMLElement).dataset.id), d = all.indexOf(id) - all.indexOf(sel);
    was = sel; dir = d < 0 ? -1 : 1; sel = id; came = app.s.opts.shake ? 0 : 1; glad = 0;
    app.snd.tap();
    p.show();
  }
  const tile = (id: string): HTMLElement => {
    const s = app.s, sp = SP[id], o = s.owned[id], busy = A.busyWith(s, id), lv = h('small', {}), star = starReady(app, id), path = A.needsPath(s, id), mem = A.memoryReady(s, id);
    levels.push(() => setText(lv, `Lv ${o.lv}`));
    return h('button', { class: `tile ${busy === 'team' ? 'on' : busy ? 'away' : ''}`, 'data-id': id, style: `--c:${RARITY[sp.rarity].color}`, 'aria-label': `${sp.name}, ${RARITY[sp.rarity].name}, level ${o.lv}${busy === 'team' ? ', on the team' : ''}`, onclick: () => pick(id) },
      h('span', { class: 'stand' }, mini(id, formOf(o.lv), skinOf(o), 30, 25)), h('span', { class: 'who1' }, named('b', sp.name), lv), glyph(sp.el), o.star ? h('span', { class: 'pips', 'aria-hidden': 'true' }, ...STAR_COST.slice(0, o.star).map(() => h('i', {}))) : null,
      star || path || mem ? h('em', { title: star ? 'A star is ready' : path ? 'It can choose a path' : 'It remembers something' }, icon(star ? 'star' : path ? 'signpost' : 'heart')) : busy === 'work' || busy === 'trip' ? h('em', { class: 'busy', title: busy === 'work' ? 'Working in the sanctuary' : 'On an expedition' }, icon(busy === 'work' ? 'hammer' : 'map')) : null);
  };
  /** Kinds that could come out of the Rift today, and never have. */
  function still2come(): void {
    const s = app.s, ids = SPECIES.filter((x) => !s.owned[x.id] && A.canCome(s, x.id)).sort((a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity)).map((x) => x.id);
    setText(out, ids.length ? `Still out there: ${ids.length}` : 'Everybody who can come has been here');
    missing.replaceChildren(...ids.map((id) => h('button', { class: `cell unk ${s.wish === id ? 'on' : ''}`, style: `--c:${RARITY[SP[id].rarity].color}`, 'aria-label': `Undiscovered ${RARITY[SP[id].rarity].name} creature`, onclick: () => creatureSheet(app, id) }, face(app, id), h('small', {}, RARITY[SP[id].rarity].name))));
  }

  const p = creaturesPanel(app, {
    chosen: (ids) => { if (!sel || !app.s.owned[sel]) sel = app.s.team[0] ?? ids[0]; return sel; },
    pick,
    cheer: () => { glad = 0.7; for (let i = 0; i < 14; i++) bits.push({ x: (Math.random() - 0.5) * 34, y: -Math.random() * 12, v: 16 + Math.random() * 30, w: Math.random() * 6, a: 0.5 + Math.random() * 0.6 }); },
    grid: (ids, card) => {
      const s = app.s, o = s.owned[sel], now = JSON.stringify([PX, ids.map((id) => { const q = s.owned[id]; return [id, formOf(q.lv), q.star, skinOf(q), A.busyWith(s, id), starReady(app, id), A.needsPath(s, id), A.memoryReady(s, id)]; }), s.wish]);
      card.querySelector('.stars')?.replaceChildren(...STAR_COST.map((_, i) => icon('star', i < o.star ? 'lit' : '')));
      [...card.querySelectorAll('.sub')].pop()?.append(h('small', {}, `From ${REGIONS.find((r) => r.id === HOME_OF[sel])!.name.replace(/^The /, 'the ')}`));
      if (now !== sig) { sig = now; levels = []; const had = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : ''; tiles.replaceChildren(...ids.map(tile)); still2come(); if (had) tiles.querySelector<HTMLElement>(`[data-id="${had}"]`)?.focus(); }
      for (const x of [...tiles.children, ...party.querySelectorAll('.slot')] as HTMLElement[]) toggle(x, 'sel', x.dataset.id === sel);
    },
    lay: (q) => {
      q.gate.querySelector('.portal')!.replaceChildren(pic.cv);
      leaf.all = h('div', { class: 'leaf crowd' }, h('div', { class: 'bar' }, q.chips, q.help), tiles);
      leaf.gates = h('div', { class: 'leaf gates' }, q.gate, h('div', { class: 'bar adv' }, out), h('div', { class: 'adv' }, missing));
      leaf.gear = h('div', { class: 'leaf gear' }, h('div', { class: 'twins' }, q.keep, q.dress), q.charmTitle, q.charmNote, q.charms);
      leaf.album = h('div', { class: 'leaf album1' }, h('div', { class: 'bar' }, q.dexTitle, q.pim), q.bond, q.pages, q.dex, q.prize);
      const tabs = LEAVES.map(([k, ic, name]) => (tab[k] = h('button', { class: k === 'gear' || k === 'album' ? 'adv' : '', role: 'tab', onclick: () => turn(k, true) }, icon(ic), h('span', {}, name), (count[k] = h('em', {})))));
      party.append(q.team);
      plaque.append(q.list, q.amount, q.cap);
      book.append(h('div', { class: 'tabs', role: 'tablist' }, ...tabs), h('div', { class: 'pagebox' }, ...LEAVES.map(([k]) => leaf[k])));
      return page.over(cv, party);
    },
  });
  p.el.classList.add('roost');
  turn('all');

  /** Works out where the free country is: under the boards, beside the team, left of the book and above the card. */
  function place(): void {
    const now = `${innerWidth}|${innerHeight}|${window.devicePixelRatio}|${plaque.offsetHeight}`;
    if (now === size || !p.el.offsetWidth) return;
    size = now;
    const q = Math.min(3, window.devicePixelRatio || 1), z = dotOf(Math.round(innerWidth * q), Math.round(innerHeight * q)) / q, r = (x: Element | null): DOMRect => x!.getBoundingClientRect();
    W = Math.ceil(innerWidth / z); H = Math.ceil(innerHeight / z);
    cv.width = W; cv.height = H; cv.style.width = `${W * z}px`; cv.style.height = `${H * z}px`;
    const free = page.rest(), small = !big();
    box = small ? [r(party).right / z, free.hud / z, free.right / z, free.foot / z] : [r(party).right / z, free.hud / z, r(book).left / z, r(plaque).top / z];
    foot = Math.round(box[3]) - 8; gy = Math.max(30, foot - Math.round(H * (small ? 0.1 : 0.17)));
    // The picture of the Rift: beside the words, or above them where the book is narrow.
    const wide = Math.floor(r(leaf[on].parentElement).width / PX) - 14, slim = !small && wide < 184, is = `${PX}|${small}|${slim ? wide : 0}`;
    if (is !== shape) { shape = is; pic = small ? riftPicture(74, 80) : riftPicture(slim ? wide - 12 : 104, slim ? 70 : 102); toggle(book, 'slim', slim); leaf.gates.querySelector('.portal')!.replaceChildren(pic.cv); }
  }
  const spot = (id: string): number => { let k = 7; for (const c of id) k = (k * 31 + c.charCodeAt(0)) % 997; return k / 997; };
  /** One creature in its own country, moved dx dots to the side. */
  function scene(id: string, dx: number): void {
    const o = app.s.owned[id]; if (!o) return;
    const reg = HOME_OF[id], a = arena(reg, W, H, gy, [foot - gy, 13]), at = spot(id) * a.tw, form = formOf(o.lv), skin = skinOf(o);
    const roll = (c: HTMLCanvasElement, k: number, y: number, tw = a.tw): void => { for (let x = -(Math.floor(at * k) % tw); x < W; x += tw) g.drawImage(c, x, y); };
    g.save(); g.translate(Math.round(dx), 0); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.drawImage(a.sky, 0, 0);
    land(reg).layers.forEach((c, i) => roll(c, [0.05, 0.1, 0.16][i], gy - 100, c.width));
    roll(a.far, 0.3, 0); roll(a.ground, 1, gy); roll(a.woods, 0.82, 0);
    const [bw, bh] = bodyOf(id, form, skin), most = Math.min(((box[2] - box[0]) * 0.78) / bw, ((foot - box[1]) * 0.96) / bh, 2.1), big = Math.max(0.5, Math.floor(most * [0.78, 0.89, 1][form] * 20) / 20), n = Math.floor(t * 3) % 4, img = frameAt(id, form, skin, big, n), x = Math.round((box[0] + box[2]) / 2);
    g.fillStyle = 'rgba(30,12,40,.36)'; g.beginPath(); g.ellipse(x, foot, bw * big * 0.52, Math.max(3, bw * big * 0.11), 0, 0, 6.3); g.fill();
    const hop = glad > 0.35 ? Math.round(Math.sin(((0.7 - glad) / 0.35) * Math.PI) * 5) : 0, put = (c: HTMLCanvasElement): void => g.drawImage(c, Math.round(x - c.width / 2), foot + footAt(big) - c.height - hop);
    put(img); if (glad > 0.6) { g.globalAlpha = 0.75; put(flash(img)); g.globalAlpha = 1; }
    for (const b of bits) { g.fillStyle = b.a > 0.4 ? '#fff6c8' : '#ffbe3a'; g.fillRect(Math.round(x + b.x + Math.sin(b.a * 9 + b.w) * 2), Math.round(foot + b.y), b.a > 0.6 ? 2 : 1, 2); }
    // What floats here, and the leaves close by.
    g.fillStyle = 'rgba(255,246,214,.75)'; for (let i = 0; i < 16; i++) { const v = 2 + (i % 5), X = (i * 53 + Math.sin(t * 0.6 + i) * 8 + t * v) % W, Y = (i * 37 - t * v + H * 400) % H; if (Math.sin(t * 1.7 + i * 2.1) > -0.2) g.fillRect(Math.round(X), Math.round(Y), i % 6 ? 1 : 2, 1); }
    roll(a.near, 1.3, H - 34);
    g.restore();
  }
  function paint(): void {
    if (!W || !sel) return;
    g.imageSmoothingEnabled = false;
    const k = 1 - (1 - came) ** 3;
    if (came < 1 && was) scene(was, -dir * k * W);
    scene(sel, came < 1 ? dir * (1 - k) * W : 0);
  }
  function frame(dt: number): void {
    t += dt; came = Math.min(1, came + dt / 0.34); glad = Math.max(0, glad - dt);
    for (const b of bits) { b.y -= b.v * dt; b.a -= dt; }
    while (bits.length && bits[0].a <= 0) bits.shift();
    if ((wait += dt) < (came < 1 ? 0.012 : 0.03)) return;
    wait = 0;
    place(); paint();
    if (on === 'gates') pic.frame(t);
  }
  const update = (): void => {
    p.update();
    for (const f of levels) f();
    const s = app.s, ready = Object.keys(s.owned).filter((id) => starReady(app, id) || A.needsPath(s, id) || A.memoryReady(s, id)).length, sets = REGIONS.filter((r) => A.setReady(s, r.id)).length;
    for (const [k, n] of [['all', ready], ['gates', s.keys], ['gear', 0], ['album', sets]] as const) { setText(count[k], n ? String(n) : ''); toggle(count[k], 'none', !n); }
  };
  window.addEventListener('keydown', (ev) => {
    if (!p.el.isConnected || on !== 'all' || app.blocked || app.battle.active || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const all = [...tiles.children] as HTMLElement[], i = all.findIndex((x) => x.dataset.id === sel), top = all[0]?.offsetTop, wide = Math.max(1, all.filter((x) => x.offsetTop === top).length), d = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: wide, ArrowUp: -wide } as Record<string, number>)[ev.key], to = all[i + d];
    if (!d) return;
    ev.preventDefault();
    if (to) { pick(to.dataset.id!); const now = tiles.querySelector<HTMLElement>(`[data-id="${sel}"]`); now?.focus({ preventScroll: true }); now?.scrollIntoView({ block: 'nearest' }); }
  });
  return {
    ...p,
    show: () => { size = ''; p.show(); update(); },
    update, frame,
    reset: () => { sel = ''; was = ''; came = 1; sig = ''; turn('all'); p.reset?.(); },
    seek: (at) => {
      if (!p.el.isConnected || at.startsWith('.modal')) return;
      if (!at) return turn('all');
      const id = /data-id="(\w+)"/.exec(at)?.[1], s = app.s, want = id ?? (/\.can\b/.test(at) && /\.cop|\.star/.test(at) ? Object.keys(s.owned).find((q) => starReady(app, q)) : undefined);
      if (want && s.owned[want] && want !== sel) { was = ''; sel = want; came = 1; p.show(); }
      const to: Leaf | null = /\.gate|\.portal/.test(at) ? 'gates' : /\.dex|\.setprize|\.album/.test(at) ? 'album' : /\.charm|\.keeprow/.test(at) ? 'gear' : !big() && /\.row|\.capnote/.test(at) ? 'all' : null;
      if (to && to !== on) turn(to);
    },
  };
}
