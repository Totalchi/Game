import { bossOf, PER_REGION, RARITIES, REGIONS, SP, kindOf, nightOf, regionOf } from '../../core/data';
import * as A from '../../core/actions';
import { formOf, skinOf } from '../../core/calc';
import { HARD, TWIST } from '../../core/hard';
import { LAW } from '../../core/laws';
import { clamp } from '../../core/num';
import { bodyOf, frameAt, still, FOOT } from '../creatures';
import { h, icon, setText, toast, toggle } from '../dom';
import { big, lying } from '../gear';
import type { Panel } from '../panels';
import { silhouette } from '../pixel';
import { about, asides, besides, roadBadge, stageSheet, type Aside } from '../road';
import { forkCard, helpers } from '../wayside';
import { TILE, land, seeded } from '../world';
import type { App } from '../app';
import { CAMP_H, CAMP_W, campArt, grassArt } from './camp';
import { overworld, type Field, type Map1 } from './map';
import { PX, RIB } from './skin';

/** How large somebody is on the map, against how large they are in a fight. */
const SMALL = 0.52, LAIR = 0.86;
/** How many things beside the road stand in one row on a phone. */
const ROW = 5;
/** The first of its names says what it is. */
const kin = (x: { cls: string }): string => x.cls.split(' ')[0];
/** A picture whose dots are as large as all the others: made as large as it is, and shown that many times larger. */
export function art(src: HTMLCanvasElement, cls = ''): HTMLCanvasElement {
  const c = h('canvas', { class: `art ${cls}`, width: src.width, height: src.height, style: `width:${src.width * PX}px;height:${src.height * PX}px` });
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}
const shade = new Map<HTMLCanvasElement, HTMLCanvasElement>();
const dark = (src: HTMLCanvasElement): HTMLCanvasElement => { let c = shade.get(src); if (!c) shade.set(src, (c = silhouette(src, '#2a1430'))); return c; };

/** The road: the land itself, with everything on it where it stands. `seek` brings something forward that stands behind More on a phone. */
export interface Trail extends Panel { seek(at: string): void; /** Shows a stage on the map. */ visit(stage: number): void }
export function roadPanel(app: App): Trail {
  const cv = h('canvas', { class: 'regioncv', 'aria-hidden': 'true' }), g = cv.getContext('2d')!, nodes = h('div', { class: 'nodes' }), camp = h('div', { class: 'extras camp' }), aid = h('p', { class: 'aid' }), signs = h('div', { class: 'extras signs' }), card = h('div', { class: 'stagecard' });
  const name = h('b', {}), sub = h('small', {}), back = h('button', { class: 'step', 'aria-label': 'Previous region', onclick: () => turn(-1) }, icon('chevron-right', 'flip')), next = h('button', { class: 'step', 'aria-label': 'Next region', onclick: () => turn(1) }, icon('chevron-right'));
  const head = h('div', { class: 'rhead' }, back, h('div', { class: 'ribbon' }, name, sub), next);
  const el = h('div', { class: 'pane road' }, h('div', { class: 'region' }, cv, nodes, camp, head, h('div', { class: 'under' }, aid, signs)), card);
  let page = 0, sel = 1, sig = '', row = '', want = '', m: Map1 | null = null, W = 0, H = 0, t = 0, wait = 0;
  /** Where the team is on the road, counted in points of its line, and where it is going. */
  let pos = 0, goal = 0, flip = false, first = 1;
  let near: number[] = [], motes: { x: number; y: number; v: number; p: number }[] = [];
  const lead = (): number => app.s.best + 1, last = (): number => Math.floor((lead() - 1) / PER_REGION);
  const signature = (): string => JSON.stringify([app.s.vow, app.s.calm, app.s.tries, app.s.best, app.s.seen.length, app.s.fork, app.s.bless, app.s.strays, app.s.stars.length, page, sel, app.s.team, app.s.team.map((id) => app.s.owned[id].lv), app.s.team.map((id) => app.s.owned[id].charms), app.s.run === null, innerWidth, innerHeight]);

  function turn(d: number): void {
    const to = clamp(page + d, 0, last());
    if (to === page) return;
    page = to;
    sel = Math.min(lead(), page * PER_REGION + (d > 0 ? 1 : PER_REGION));
    app.snd.tap();
    draw(true);
  }
  const pick = (st: number): void => { const p = Math.floor((st - 1) / PER_REGION), far = p !== page; page = p; sel = st; app.snd.tap(); draw(far); };
  /** To the next stop with the arrow keys, over the border of a region if need be. */
  const step = (d: number): void => { const to = clamp(sel + d, 1, lead()); if (to !== sel) pick(to); };
  window.addEventListener('keydown', (ev) => {
    if (!el.isConnected || app.blocked || app.battle.active || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') step(1); else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') step(-1); else return;
    ev.preventDefault();
  });

  /** Fits the land into this window: the free part is what the boards, the belt and the notice leave over. */
  function lay(): void {
    if (!big()) return fold();
    const box = el.getBoundingClientRect(), edge = (q: string, k: 'bottom' | 'top' | 'left' | 'right'): number => document.querySelector(q)?.getBoundingClientRect()[k] ?? 0;
    W = Math.max(200, Math.ceil(box.width / PX)); H = Math.max(140, Math.ceil(box.height / PX));
    const hud = Math.round(edge('.top', 'bottom') / PX), belt = H - Math.round((edge('.nav', 'top') || box.height) / PX), right = Math.round((edge('.stagecard', 'left') || box.width) / PX) - 24, left = 22, bottom = H - belt - 15;
    // The ribbon hangs between the boards when there is room for it, and just below them when there is not.
    const gap = [edge('.top', 'right'), edge('.aims', 'left')], wide = head.offsetWidth, fits = gap[1] - gap[0] > wide + 12, top = hud + (fits ? 32 : 40);
    head.style.left = `${fits ? (gap[0] + gap[1]) / 2 : (left + (right - left) * 0.68 + 21) * PX}px`; head.style.top = fits ? '' : `${(hud + 3) * PX}px`;
    const lair = left + (right - left) * 0.36, f: Field = { w: W, h: H, left, right, top, bottom, camp: [Math.round(lair + 28), hud + (fits ? 10 : 24), right + 14, Math.round(top + (bottom - top) * 0.56 - 25)] };
    const reg = REGIONS[regionOf(first)], night = nightOf(first);
    spread(f, reg.id + (night % 2 ? '2' : ''));
    el.style.setProperty('--hud', `${edge('.top', 'bottom')}px`);
  }
  /** On a phone: the ribbon under the note, the road below it, then what stands beside it, and the notice at the bottom. On its side the notice moves to the right. */
  function fold(): void {
    const box = el.getBoundingClientRect(), at = (q: string): DOMRect => (document.querySelector(q) ?? el).getBoundingClientRect(), d = (v: number): number => Math.round(v / PX), flat = lying(), note = at('.aims'), post = at('.stagecard'), belt = at('.nav');
    W = Math.ceil(box.width / PX); H = Math.ceil(box.height / PX);
    const hud = d(note.bottom - box.top), x0 = flat ? d(belt.right) : 0, x1 = flat ? d(post.left) : W, foot = flat ? H : d(post.top - box.top);
    // Under each thing beside the road stands its name, 21 px high.
    const row = CAMP_H + 2 + Math.ceil((21 * parseFloat(getComputedStyle(document.documentElement).fontSize)) / 16 / PX);
    // The name of the region hangs at the left, so the lair has the right-hand corner to itself.
    head.style.left = `${(x0 + 2) * PX}px`; head.style.top = `${(hud + 2) * PX}px`;
    const f: Field = { w: W, h: H, left: x0 + 15, right: x1 - 15, top: hud + RIB + (flat ? 12 : 23), bottom: foot - row - 13, camp: [x0 + 3, foot - row, x1 - 3, foot], tall: true }, reg = REGIONS[regionOf(first)];
    spread(f, reg.id + (nightOf(first) % 2 ? '2' : ''));
    el.style.setProperty('--hud', `${note.bottom - box.top}px`);
  }
  function spread(f: Field, id: string): void {
    m = overworld(id, f);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cv.style.width = `${W * PX}px`; cv.style.height = `${H * PX}px`;
    near = m.stops.map(([x, y]) => { let k = 0, best = 1e9; m!.line.forEach(([a, b], i) => { const d = (a - x) ** 2 + (b - y) ** 2; if (d < best) { best = d; k = i; } }); return k; });
    const r = seeded(first * 17 + 3);
    motes = Array.from({ length: Math.round((W * H) / 2600) }, () => ({ x: r() * W, y: r() * H, v: 2 + r() * 5, p: r() * 6.3 }));
  }
  function show(): void {
    sel = lead();
    page = Math.floor((sel - 1) / PER_REGION);
    row = '';
    draw(!m);
  }
  function draw(fresh = false): void {
    const s = app.s;
    first = page * PER_REGION + 1;
    const reg = REGIONS[regionOf(first)], night = nightOf(first);
    setText(name, reg.name);
    const got = Array.from({ length: PER_REGION }, (_, i) => A.countStars(s.stars[first - 1 + i])).reduce((a, x) => a + x, 0);
    setText(sub, `${night ? `Night ${night + 1}, ` : ''}${got} of ${PER_REGION * 3} stars`);
    stage();
    lay();
    const stops = m!.stops;
    sig = signature();
    goal = Math.max(0, near[sel - first] - 8);
    if (fresh) pos = Math.max(0, goal - 60);
    toggle(back, 'hide', page === 0);
    toggle(next, 'hide', page >= last());
    nodes.replaceChildren(...stops.map(([x, y], i) => {
      const st = first + i, kind = kindOf(st), open = st <= lead(), c = A.countStars(s.stars[st - 1]), stray = A.strayAt(s, st);
      return h('button', { class: `stop ${kind} ${open ? 'open' : ''} ${st === lead() ? 'here' : ''} ${st === sel ? 'sel' : ''}`, style: `left:${x * PX}px;top:${y * PX}px`, 'aria-label': `Stage ${st}${stray ? `, ${SP[stray.sp].name} waits here` : ''}`, onclick: () => { if (!open) { app.snd.deny(); toast('Clear the stage before it first'); return; } if (st === sel && st === lead()) { app.fightStage(st); return; } pick(st); } },
        h('b', {}, String(st)), c ? h('i', { class: `st${c}` }) : null, stray ? h('i', { class: 'paw' }, icon('paw-print')) : null);
    }));
    setText(aid, helpers(app));
    toggle(aid, 'none', !s.bless);
    row = '';
    update();
    paint();
  }

  /** The notice beside the road: who waits there, what the rule is, and what there is to win. */
  function stage(): void {
    const s = app.s, x = about(app, sel), kind = kindOf(sel), have = s.stars[sel - 1] ?? 0, stray = s.strays.find((q) => q.st === sel), open = (): void => { app.snd.tap(); stageSheet(app, sel, () => draw()); };
    const rules = [...(kind === 'boss' ? [LAW[bossOf(sel).law]] : []), ...x.twists.map((q) => TWIST[q])], star = (k: number, text: string): HTMLElement => h('span', { class: have & k ? 'on' : '' }, icon('star'), text);
    // On a phone it says no more than you can take in at a glance. The rest is one tap away.
    if (!big()) return card.replaceChildren(
      h('button', { class: 'schead', 'aria-label': `About stage ${sel}`, onclick: open }, scenery(sel, x.foes.slice(0, 3)), h('span', { class: 'stitle' }, h('b', {}, x.title), h('small', {}, x.wins ? `First win: ${x.wins}` : x.waves > 1 ? `${x.waves} waves` : '1 wave')), h('span', { class: `odds ${x.cls}` }, x.odds)),
      h('div', { class: 'srow' }, h('button', { class: 'rules', onclick: open }, ...(stray ? [icon('paw-print'), h('span', {}, `Bind ${SP[stray.sp].name} here`)] : rules.length > 2 ? [...rules.map((q) => icon(q.icon)), h('span', {}, `${rules.length} rules`)] : rules.length ? rules.flatMap((q) => [icon(q.icon), h('span', {}, q.name)]) : s.calm && sel >= HARD.from ? [icon('leaf'), h('span', {}, 'Calm')] : [h('span', {}, 'No special rule')])),
        h('div', { class: 'goals3', role: 'img', 'aria-label': `${A.countStars(have)} of 3 stars` }, ...[1, 2, 4].map((k) => h('span', { class: have & k ? 'on' : '' }, icon('star'))))),
      h('div', { class: 'sgo' }, h('button', { class: 'btn can fightbtn', onclick: () => app.fightStage(sel) }, icon('swords'), sel > s.best ? 'Fight' : 'Fight again'), h('button', { class: 'btn ghost aboutbtn', 'aria-label': 'More about this stage', onclick: open }, icon('search'))));
    card.replaceChildren(
      h('button', { class: 'schead', 'aria-label': `About stage ${sel}`, onclick: open }, scenery(sel, x.foes.slice(0, 3)), h('span', { class: `odds ${x.cls}` }, x.odds), h('span', { class: 'stitle' }, h('b', {}, x.title), h('small', {}, [x.waves > 1 ? `${x.waves} waves` : '1 wave', x.wins ? `first win: ${x.wins}` : ''].filter(Boolean).join(', ')))),
      h('div', { class: 'sbody' }, ...(stray ? [h('p', { class: 'srule' }, icon('paw-print'), h('span', {}, h('b', {}, `${stray.shiny ? 'A Gilded ' : ''}${SP[stray.sp].name}`), h('small', {}, 'It still has its colour. Break it, and bind it.')))] : []),
      ...rules.map((q) => h('p', { class: 'srule' }, icon(q.icon), h('span', {}, h('b', {}, q.name), h('small', {}, q.text)))),
      ...(!rules.length && s.calm && sel >= HARD.from ? [h('p', { class: 'srule' }, icon('leaf'), h('span', {}, h('b', {}, 'Calm'), h('small', {}, 'No rule here, wider rings, and no moon to win.')))] : [])),
      h('div', { class: 'goals3' }, star(1, 'Win'), star(2, 'Nobody faints'), star(4, `Within ${A.parRounds(sel)} rounds`)),
      h('div', { class: 'sgo' }, h('button', { class: 'btn can fightbtn', onclick: () => app.fightStage(sel) }, icon('swords'), sel > s.best ? 'Fight' : 'Fight again'), h('button', { class: 'btn ghost aboutbtn', 'aria-label': 'More about this stage', title: 'More about this stage', onclick: open }, icon('search'))));
  }
  /** Who waits there, in the light of the place. */
  function scenery(n: number, foes: ReturnType<typeof about>['foes']): HTMLCanvasElement {
    const small = !big(), high = small ? 25 : innerHeight < PX * 205 ? 33 : 44, wide = small ? 50 : 88, up = 44 - high, c = h('canvas', { class: 'art spic', width: wide, height: high, style: `width:${wide * PX}px;height:${high * PX}px` }), q = c.getContext('2d')!, l = land(REGIONS[regionOf(n)].id + (nightOf(n) % 2 ? '2' : ''));
    q.imageSmoothingEnabled = false;
    q.translate((wide - 88) / 2, -up);
    q.drawImage(l.sky, 0, 0, l.sky.width, l.sky.height, -40, -78, 200, l.sky.height);
    l.layers.forEach((x, k) => q.drawImage(x, -60 - ((n * 23) % 90) - k * 26, -84));
    q.drawImage(l.ground, (n * 13) % (TILE - 88), 0, 88, 44, 0, 30, 88, 44);
    const at = foes.length === 1 ? [44] : foes.length === 2 ? (small ? [34, 55] : [28, 60]) : small ? [44, 30, 58] : [44, 20, 68];
    foes.map((f, i) => ({ img: still(f.sp, f.rank, f.night ? 'night' : 'wild', (f.rank === 2 ? 0.74 : 0.56) * (small ? 0.74 : 1)), x: at[i], y: i ? 39 : 41 })).reverse().forEach(({ img, x, y }) => { q.fillStyle = 'rgba(20,8,30,.34)'; q.beginPath(); q.ellipse(x, y, 11, 2.6, 0, 0, 6.3); q.fill(); q.save(); q.translate(x, y + FOOT); q.scale(-1, 1); q.drawImage(img, -Math.round(img.width / 2), -img.height); q.restore(); });
    return c;
  }

  /** How something beside the road looks. For the strays the rarest one looks out of the grass, and the mark says how many there are. */
  const looks = (x: { cls: string; hot: boolean }): HTMLCanvasElement => {
    const q = kin(x) === 'straybtn' ? app.s.strays.reduce((a, b) => (RARITIES.indexOf(SP[b.sp].rarity) > RARITIES.indexOf(SP[a.sp].rarity) ? b : a)) : null, skin = q?.shiny ? 'gild' : 'own';
    if (!q) return art(campArt(kin(x), x.hot));
    return art(grassArt(q.sp + skin, () => { const [w, high] = bodyOf(q.sp, 0, skin); return still(q.sp, 0, skin, Math.min(0.7, (CAMP_W - 1) / w, (CAMP_H - 3) / high)); }, FOOT));
  };
  const mark = (x: Pick<Aside, 'hot' | 'mark'>): HTMLElement | null => (x.hot ? h('em', {}, x.mark ?? '!') : null);
  /** What stands beside the road, two rows deep in its own clearing. */
  function beside(): void {
    const post = forkCard(app, () => draw())[0], all: Aside[] = [...(post ? [{ cls: 'post', icon: 'signpost', name: post.textContent ?? '', title: post.textContent ?? '', sub: 'You can take one of the two', hot: true, act: () => post.click() }] : []), ...asides(app)], now = JSON.stringify(all.map((x) => [x.cls, x.title, x.sub, x.hot]));
    if (now === row || !m) return;
    row = now;
    if (!big()) return beneath(all);
    const [x0, y0, x1, y1] = m.camp, most = Math.max(1, Math.floor((x1 - x0) / CAMP_W)), deep = Math.max(1, Math.floor((y1 - y0 + 22) / (CAMP_H + 10))), shown = all.slice(0, most * deep), rows = Math.min(deep, Math.max(shown.length > 4 ? 2 : 1, Math.ceil(shown.length / most)));
    const cols = Math.min(most, Math.ceil(shown.length / rows)), dx = Math.min(CAMP_W + 13, (x1 - x0) / cols), dy = Math.min(CAMP_H + 11, (y1 - y0 - CAMP_H - 4) / Math.max(1, rows - 1)), r = seeded(first), from = x0 + (x1 - x0 - dx * cols) / 2, low = y0 + CAMP_H + (y1 - y0 - (rows - 1) * dy - CAMP_H - 6) / 2;
    const tip = (x: Aside): HTMLElement => h('span', { class: 'tip' }, h('b', {}, x.title), h('small', {}, x.sub)), base = (x: Aside): Record<string, unknown> => ({ class: `chest ${x.cls} ${x.hot ? 'can' : ''}`, 'aria-label': `${x.title}. ${x.sub}`, onclick: x.act });
    camp.replaceChildren(...shown.map((x, i) => {
      const k = Math.floor(i / cols), on = Math.min(cols, shown.length - k * cols), X = Math.round(from + (cols - on) * dx / 2 + dx * (i % cols + 0.5) + (r() - 0.5) * 3), Y = Math.round(low + k * dy + (r() - 0.5) * 3);
      return h('button', { ...base(x), style: `left:${X * PX}px;top:${Y * PX}px` }, looks(x), h('span', { class: 'tag' }, x.name), mark(x), tip(x));
    }));
    // In a low window not everything has a place of its own: the rest becomes signs at the side.
    signs.replaceChildren(...all.slice(most * deep).map((x) => h('button', base(x), icon(x.icon), h('span', { class: 'tag' }, x.name), mark(x), tip(x))));
  }
  /** On a phone they stand in one row along the bottom of the land, and the last one is for whatever is left. */
  function beneath(all: Aside[]): void {
    const fits = all.length <= ROW, wild = all.find((x) => kin(x) === 'straybtn'), four = all.filter((x) => x !== wild).slice(0, ROW - 1);
    // Strays come and go. While there are any, they stand in for whatever is quiet, so everything else keeps its place.
    const out = wild && (four.slice().reverse().find((x) => !x.hot && kin(x) !== 'patrol') ?? four[ROW - 2]), on = fits ? all : all.filter((x) => x === wild || (four.includes(x) && x !== out));
    // The way to the last pages of the story is never hidden behind it, and neither is what somebody explains right now.
    for (const x of [all.find((q) => kin(q) === 'stairbtn' && q.hot), all.find((q) => kin(q) === want)]) if (x && !on.includes(x)) on[on.length - 1] = x;
    const [x0, y0, x1] = m!.camp, rest = all.filter((x) => !on.includes(x)), n = rest.filter((x) => x.hot).length, dx = Math.min(CAMP_W + 8, (x1 - x0) / (on.length + (fits ? 0 : 1))), from = (x0 + x1 - dx * (on.length + (fits ? 0 : 1))) / 2;
    const put = (i: number, x: Pick<Aside, 'cls' | 'name' | 'hot' | 'mark' | 'act'>, label: string): HTMLElement => h('button', { class: `chest ${x.cls} ${x.hot ? 'can' : ''}`, 'aria-label': label, onclick: x.act, style: `left:${Math.round(from + dx * (i + 0.5)) * PX}px;top:${(y0 + CAMP_H) * PX}px;width:${Math.round(dx) * PX}px` }, looks(x), h('span', { class: 'tag' }, x.name), mark(x));
    camp.replaceChildren(...on.map((x, i) => put(i, x.cls === 'post' ? { ...x, name: 'Choose' } : x, `${x.title}. ${x.sub}`)), ...(fits ? [] : [put(on.length, { cls: 'morebtn', name: 'More', hot: n > 0, act: () => besides(app, rest) }, `More beside the road${n ? `, ${n} waiting` : ''}`)]));
    signs.replaceChildren();
  }
  function update(): void {
    if (want && !document.querySelector('.tour')) { want = ''; row = ''; }
    if (signature() !== sig) return draw();
    beside();
  }
  /** Somebody explains this. If it stands behind More, it comes forward for as long as that takes. */
  function seek(at: string): void {
    const x = big() || !el.isConnected ? undefined : asides(app).find((q) => at.includes(`.${kin(q)}`));
    if (x && kin(x) !== want) { want = kin(x); row = ''; beside(); }
  }

  /** One picture of the living map. */
  function paint(): void {
    if (!m) return;
    g.imageSmoothingEnabled = false;
    g.drawImage(m.cv, 0, 0);
    for (let i = 0; i < m.low.length; i += 11) { const [x, y] = m.low[(i + Math.floor(t * 1.4 + i * 0.7) * 5) % m.low.length], q = (t * 0.8 + i * 0.37) % 1; if (q < 0.3) { g.fillStyle = m.glint; g.fillRect(x, y, q < 0.1 || q > 0.2 ? 2 : 4, 1); } }
    const s = app.s, small = !big(), night = nightOf(first), all: { x: number; y: number; img: HTMLCanvasElement; flip: boolean; w: number }[] = [], add = (x: number, y: number, img: HTMLCanvasElement, f: boolean, w: number): void => { all.push({ x: Math.round(x), y: Math.round(y), img, flip: f, w }); };
    m.stops.forEach(([x, y], i) => {
      const st = first + i, kind = kindOf(st), n = Math.floor(t * 3 + i) % 4, stray = s.strays.find((q) => q.st === st);
      if (kind === 'boss') { const b = bossOf(st), img = frameAt(b.species, 2, night ? 'night' : 'wild', LAIR, st <= lead() ? n : 0); add(x, y - 8, st <= lead() ? img : dark(still(b.species, 2, night ? 'night' : 'wild', LAIR)), false, 17); }
      else if (st === lead()) { const f = foe(st); if (f) add(x + 3, y - 9, frameAt(f.sp, Math.min(1, f.rank), f.night ? 'night' : 'wild', SMALL, n), true, 10); }
      if (stray) add(Math.min(x + 20, m!.right), y + 4, frameAt(stray.sp, 0, stray.shiny ? 'gild' : 'own', SMALL, n), true, 9);
    });
    const go = Math.abs(goal - pos) > 0.5;
    s.team.forEach((id, k) => {
      // At the start of a region they close up, so that nobody waits outside the picture.
      const o = s.owned[id], at = clamp(Math.max(pos - k * (small ? 7 : 10), m!.from + (s.team.length - 1 - k) * 4), 0, m!.line.length - 1), [x, y] = m!.line[Math.floor(at)], img = frameAt(id, formOf(o.lv), skinOf(o), SMALL, Math.floor(t * (go ? 8 : 3) + k) % 4);
      add(x, y + 3 + (k % 2 ? 2 : -1) - (go ? Math.abs(Math.sin(t * 11 + k)) * 2.4 : 0), img, flip, 9);
    });
    all.sort((a, b) => a.y - b.y);
    for (const q of all) { g.fillStyle = 'rgba(30,12,40,.34)'; g.beginPath(); g.ellipse(q.x, q.y, q.w, q.w * 0.28, 0, 0, 6.3); g.fill(); }
    for (const q of all) { g.save(); g.translate(q.x, q.y + FOOT); if (q.flip) g.scale(-1, 1); g.drawImage(q.img, -Math.round(q.img.width / 2), -q.img.height); g.restore(); }
    // Shadows of clouds, and whatever floats here.
    g.fillStyle = m.night ? 'rgba(8,8,34,.16)' : 'rgba(40,16,60,.09)';
    for (let i = 0; i < 3; i++) { const x = ((t * 5 + i * W * 0.52) % (W * 1.5)) - W * 0.24, y = H * (0.2 + i * 0.29); for (const [a, b, c] of [[0, 0, 34], [26, -6, 26], [-28, 4, 22], [50, 3, 17]]) { g.beginPath(); g.ellipse(Math.round(x + a), Math.round(y + b), c, c * 0.42, 0, 0, 6.3); g.fill(); } }
    g.fillStyle = m.mote;
    for (const q of motes) { const x = (q.x + Math.sin(t * 0.7 + q.p) * 7 + t * q.v * 0.6) % W, y = (q.y - t * q.v + H * 400) % H; if (Math.sin(t * 1.9 + q.p * 3) > -0.35) g.fillRect(Math.round(x), Math.round(y), q.v > 5.6 ? 2 : 1, 1); }
  }
  const foes = new Map<number, ReturnType<typeof about>['foes'][number] | undefined>();
  const foe = (n: number): ReturnType<typeof about>['foes'][number] | undefined => { if (!foes.has(n)) foes.set(n, about(app, n).foes[0]); return foes.get(n); };
  function frame(dt: number): void {
    t += dt;
    const d = goal - pos;
    if (Math.abs(d) > 0.5) { const v = Math.min(Math.abs(d), dt * (34 + Math.abs(d) * 1.1)) * Math.sign(d), a = m?.line[Math.floor(clamp(pos, 0, (m?.line.length ?? 1) - 1))], b = m?.line[Math.floor(clamp(pos + Math.sign(d) * 4, 0, (m?.line.length ?? 1) - 1))]; if (a && b && Math.abs(b[0] - a[0]) > 1) flip = b[0] < a[0]; pos += v; }
    // Thirty pictures a second are plenty for a map.
    if ((wait += dt) < 0.03) return;
    wait = 0;
    paint();
  }
  return { el, show, update, frame, seek, visit: (stage) => { if (stage <= lead()) pick(stage); }, reset: () => { m = null; foes.clear(); }, badge: () => roadBadge(app) };
}
