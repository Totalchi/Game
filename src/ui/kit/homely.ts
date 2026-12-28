import * as A from '../../core/actions';
import { trophyLv, TROPHIES } from '../../core/book';
import { BUILD, LAND, REGIONS, WHO } from '../../core/data';
import { hearthOf, landCount, levelOf } from '../../core/calc';
import { newsOf, waiting } from '../../core/folk';
import { big, lying } from '../gear';
import { canRaise, HOME_NAME, homeLv, homeReady, residents } from '../../core/homes';
import { newPairs, suppers } from '../../core/supper';
import { FOOT, still } from '../creatures';
import { h, icon, setText, sprite, toggle } from '../dom';
import { peopleHere } from '../../core/tale';
import { doing, NAME } from '../fireside';
import { figure } from '../portraits';
import { homePanel } from '../home';
import { trophySheet } from '../ledger';
import type { Panel } from '../panels';
import { building, tierOf } from '../world';
import type { App } from '../app';
import { art } from './road';
import { sheet, sight } from './sheet';
import { TONE } from './skin';
import { Homestead } from './stead';

const LEAVES = [['plot', 'hammer', 'Build'], ['folk', 'users', 'People'], ['homes', 'house', 'Homes'], ['trips', 'map', 'Trips']] as const;
type Leaf = (typeof LEAVES)[number][0];
export interface Haven extends Panel { seek(at: string): void }

/** One of six plinths, with what is left of a boss on it, or nothing yet. */
function plinth(i: number, n: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, gold = n > 1; c.width = 34; c.height = 40;
  g.fillStyle = TONE.ink; g.fillRect(5, 28, 24, 12); g.fillStyle = gold ? '#e0a22e' : '#8f8794'; g.fillRect(6, 29, 22, 10); g.fillStyle = gold ? '#ffe99c' : '#bdb5bd'; g.fillRect(6, 29, 22, 2); g.fillStyle = gold ? '#a2670f' : '#655c6e'; g.fillRect(6, 37, 22, 2); g.fillRect(9, 33, 16, 1);
  if (!n) return c;
  const img = still(REGIONS[i].boss.species, 2, gold ? 'gild' : 'wild', 0.42);
  g.drawImage(img, Math.round(17 - img.width / 2), 30 - img.height + Math.round(FOOT * 0.42));
  return c;
}

/** The sanctuary: the land itself, and a book for what you build, who lives here, and who is away. */
export function homelyPanel(app: App): Haven {
  const tab = {} as Record<Leaf, HTMLElement>, count = {} as Record<Leaf, HTMLElement>, leaf = {} as Record<Leaf, HTMLElement>, shelf = h('div', { class: 'shelf' }), won = h('div', { class: 'won' }, h('h3', {}, 'Trophies'), shelf), book = h('section', { class: 'book' }), page = sheet((room) => Math.min(0.52, Math.max(0.36, 212 / room)), book);
  /** Whoever lives here looks over the edge of the board, above the page about them, for as long as the village itself is out of sight. */
  const peek = h('span', { class: 'peek', 'aria-hidden': 'true' });
  let yard!: Homestead, land!: HTMLElement, on: Leaf = 'plot', ground: HTMLElement | null = null, sig = '', size = '', edgeOf = 0, faces = '';
  const edge = (q: string, k: 'bottom' | 'top' | 'left' | 'right'): number => document.querySelector(q)?.getBoundingClientRect()[k] ?? 0;
  /** The plots stand on the right of the land and the village on the left. In a narrow window it slides to what the book is about. */
  const slide = (): void => { if (!big()) land.scrollTo({ top: on === 'plot' || on === 'trips' ? 0 : yard.village - page.rest().hud, behavior: app.s.opts.shake ? 'smooth' : 'auto' }); else if (ground) ground.style.transform = yard.over ? `translateX(${on === 'plot' || on === 'trips' ? -yard.over : 0}px)` : ''; };
  const look = (): void => { toggle(peek, 'none', !edgeOf || land.scrollTop + edgeOf >= yard.faces); };
  /** The three to look over the edge: whoever has something to say comes first. */
  function heads(): void {
    const s = app.s, who = peopleHere(s).map((p) => p.id).filter((w) => w !== 'journal' && w !== 'lantern').sort((a, b) => Number(!!newsOf(s, b)) - Number(!!newsOf(s, a))).slice(0, 3), now = who.join();
    if (now === faces) return;
    faces = now;
    peek.replaceChildren(...who.map((w, i) => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 18; c.height = 15; g.drawImage(figure(w, 0), -4, w === 'pim' ? -8 : -3); return h('i', { style: `--i:${i}` }, c); }));
  }
  function turn(to: Leaf, loud = false): void {
    if (loud) app.snd.tap();
    const same = on === to;
    on = to;
    for (const [k] of LEAVES) { toggle(leaf[k], 'none', k !== to); toggle(tab[k], 'sel', k === to); tab[k].setAttribute('aria-selected', String(k === to)); }
    if (big() || !same) slide();
    if (loud) page.settle();
  }
  /** On a phone: slides the card up as far as it needs, and the land along with it, so you still see the plot it is about. */
  function show1(): void {
    if (big() || yard.sel < 0) return;
    requestAnimationFrame(() => {
      const { room, hud, foot } = page.rest(), low = lying() ? foot : sight(page.el).bottom, tall = Math.min(room * 0.72, leaf.plot.getBoundingClientRect().bottom - book.querySelector('.tabs')!.getBoundingClientRect().top + 12);
      page.lift(tall);
      if (!lying()) land.scrollTo({ top: yard.row(yard.sel) - (hud + (low - tall - hud) / 2), behavior: app.s.opts.shake ? 'smooth' : 'auto' });
    });
  }
  const p = homePanel(app, {
    yard: (cv, tap) => (yard = new Homestead(cv, tap, () => { const free = page.rest(); edgeOf = big() || lying() ? 0 : free.foot; return !big() ? { right: free.right, foot: free.foot, hud: [0, free.hud], belt: lying() ? edge('.nav', 'right') : 0, tall: true } : { right: edge('.homely .book', 'left') || innerWidth, foot: edge('.nav', 'top') || innerHeight, hud: [edge('.top', 'right'), edge('.top', 'bottom')], belt: edge('.nav', 'left') }; })),
    picked: () => { if (on !== 'plot') turn('plot'); show1(); },
    tip: (who, home) => {
      const s = app.s, lv = home ? homeLv(s, who) : 0, better = home && canRaise(s, app.st, who) === 'ok';
      return h('span', { class: 'tip' }, h('b', {}, home ? `${WHO[who]}: ${HOME_NAME[lv]}` : NAME(who)), h('small', {}, home ? (s.raise?.who === who ? (homeReady(s) ? 'Come and look!' : 'Being built') : better ? 'You can build something better' : 'Click to have a look') : doing(app, who)));
    },
    idle: (live, pick) => {
      const s = app.s, free = LAND.slice(0, landCount(s)).filter((i) => !s.base[i]), rows = s.base.flatMap((q, i) => (q && !q.left ? [{ i, q, w: A.canUpgrade(s, app.st, i) }] : [])).sort((a, b) => Number(b.w === 'ok') - Number(a.w === 'ok') || Number(a.w === 'max') - Number(b.w === 'max') || a.q.lv - b.q.lv);
      return [h('div', { class: 'estate' },
        free.length ? h('button', { class: 'opt can', onclick: () => pick(free[0]) }, h('span', { class: 'bpic' }, icon('plus')), h('span', {}, h('b', {}, free.length === 1 ? 'One empty plot' : `${free.length} empty plots`), h('small', {}, 'Choose what to build'))) : null,
        ...rows.map(({ i, q }) => {
          const note = h('small', {}), row = h('button', { class: 'opt', onclick: () => pick(i) }, h('span', { class: 'bpic' }, sprite(building(q.b, tierOf(q.lv))[0])), h('span', {}, h('b', {}, BUILD[q.b].name), note), h('em', {}, String(q.lv)));
          live.push(() => { const w = A.canUpgrade(app.s, app.st, i); setText(note, { ok: 'Can be raised now', max: 'Fully built', hearth: `Wants a Hearth above level ${hearthOf(app.s)}`, goods: 'Needs more timber or stone', builder: 'Your builders are busy', busy: 'Still being built', land: '', count: '' }[w]); toggle(row, 'can', w === 'ok'); });
          return row;
        }))];
    },
    lay: (q) => {
      leaf.plot = h('div', { class: 'leaf plots' }, q.card);
      leaf.folk = h('div', { class: 'leaf folks' }, q.town, q.fire);
      leaf.homes = h('div', { class: 'leaf street1' }, q.homes, won);
      leaf.trips = h('div', { class: 'leaf away1' }, q.trips);
      const tabs = LEAVES.map(([k, ic, name]) => (tab[k] = h('button', { role: 'tab', onclick: () => turn(k, true) }, icon(ic), h('span', {}, name), (count[k] = h('em', {})))));
      book.append(h('div', { class: 'tabs', role: 'tablist' }, ...tabs), h('div', { class: 'pagebox' }, ...LEAVES.map(([k]) => leaf[k]), h('div', { class: 'bar purse' }, q.builders, q.all)));
      tab.folk.append(peek);
      ground = q.land.querySelector('.ground');
      land = q.land;
      land.addEventListener('scroll', look, { passive: true });
      return page.over(q.land);
    },
  });
  p.el.classList.add('homely');
  turn('plot');

  function trophies(): void {
    const s = app.s, now = JSON.stringify([s.best >= 10, REGIONS.map((_, i) => trophyLv(s, i))]);
    toggle(won, 'none', s.best < 10);
    if (now === sig) return;
    sig = now;
    shelf.replaceChildren(...TROPHIES.map((x, i) => { const n = trophyLv(s, i); return h('button', { class: `tro ${n ? 'on' : ''}`, 'aria-label': n ? `Trophy: ${x.name}` : 'An empty plinth', onclick: () => trophySheet(app, i) }, art(plinth(i, n)), h('small', {}, n ? REGIONS[i].boss.name.replace(/^The /, '') : 'Empty')); }));
  }
  const update = (): void => {
    const now = `${innerWidth}|${innerHeight}|${window.devicePixelRatio}`;
    if (p.el.isConnected && now !== size) { size = now; p.show(); slide(); }
    if (!big() && p.el.isConnected) { heads(); look(); }
    p.update();
    const s = app.s, st = app.st, free = A.busyBuilders(s) < st.builders, n: Record<Leaf, number> = {
      plot: free ? s.base.filter((q, i) => q && A.canUpgrade(s, st, i) === 'ok').length : 0,
      folk: waiting(s) + (suppers(s) && newPairs(s).length ? 1 : 0),
      homes: homeReady(s) ? 1 : 0,
      trips: s.trips.filter((x) => x.left <= 0).length,
    };
    toggle(tab.folk, 'none', s.best < 4); toggle(tab.homes, 'none', !residents(s).length && s.best < 10); toggle(tab.trips, 'none', levelOf(s, 'tower') < 1);
    if (tab[on].classList.contains('none')) turn('plot');
    for (const [k] of LEAVES) { setText(count[k], n[k] ? String(n[k]) : ''); toggle(count[k], 'none', !n[k]); }
    trophies();
  };
  // Escape puts a building you were moving back where it was.
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && yard.moving >= 0 && p.el.isConnected && !app.blocked && !app.battle.active) { ev.preventDefault(); yard.moving = -1; p.show(); } }, true);
  window.addEventListener('keydown', (ev) => {
    if (!p.el.isConnected || on !== 'plot' || app.blocked || app.battle.active || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const d = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 } as Record<string, number>)[ev.key];
    if (!d) return;
    ev.preventDefault();
    const i = yard.sel < 0 ? LAND[0] : yard.sel + d;
    if (i < 0 || i >= LAND.length || (Math.abs(d) === 1 && yard.sel >= 0 && Math.floor(i / 4) !== Math.floor(yard.sel / 4)) || !A.landOpen(app.s, i)) return;
    app.snd.tap(); yard.sel = i; p.show();
  });
  return {
    ...p,
    show: () => { p.show(); if (big()) slide(); update(); },
    update,
    reset: () => { turn('plot'); p.reset?.(); },
    seek: (at) => {
      if (!p.el.isConnected || at.startsWith('.modal')) return;
      if (!at) return turn('plot');
      // On a phone the land itself lies behind the book.
      if (at === '.yardbox') { if (!big()) { turn('plot'); slide(); } return; }
      const who = /data-who="(\w+)"/.exec(at)?.[1], to: Leaf | null = /\.byfire|\.person1|\.supper|\.coming|\.village/.test(at) || who ? 'folk' : /\.homes|\.abodes|data-home/.test(at) ? 'homes' : /\.tripbox/.test(at) ? 'trips' : /\.plotcard|\.opt|\.worker/.test(at) ? 'plot' : null;
      if (to && to !== on && !tab[to].classList.contains('none')) turn(to);
    },
  };
}
