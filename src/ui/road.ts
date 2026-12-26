import { lawBox, twistBox } from './battle';
import { PRIZES, WATCH_AT, sync } from '../core/weekly';
import { letterbox, lettersOpen, post, postLine } from './letters';
import { watchSheet } from './watch';
import { bossOf, PER_REGION, RARITY, REGIONS, SP, TRAIT, type Trait, kindOf, nightOf, regionOf, stepOf } from '../core/data';
import * as A from '../core/actions';
import { rehearse, seeded, stageWaves } from '../core/fight';
import { clamp, dur, fmt } from '../core/num';
import { still } from './creatures';
import { lives } from '../core/arrive';
import { diceLine, diceSheet } from './dice';
import { big, h, icon, setText, sprite, toast, toggle } from './dom';
import { glyph, type Panel } from './panels';
import { TILE, land } from './world';
import { forkCard, helpers } from './wayside';
import { VOW_AT } from '../core/vows';
import { HARD, hardHands, TWIST, twistsOf, type TwistId } from '../core/hard';
import { LAW } from '../core/laws';
import { calmRow, hardNotes } from './hard';
import { vowRow } from './vows';
import { nextLesson } from '../core/lessons';
import { nextChapter } from '../core/course';
import { chapter } from './course';
import { chapterLine, storybook } from './story';
import { paperAt } from '../core/papers';
import { stairLine } from './below';
import { emptyBowl, gateCalls, gateOpen } from '../core/gate';
import { gateLine } from './gate';
import { reportSheet } from './report';
import type { App } from './app';

/** Where the ten stages stand on the picture, in percent. */
const SPOT: [number, number][] = [[13, 84], [33, 90], [53, 82], [73, 88], [87, 70], [68, 60], [46, 64], [25, 56], [38, 38], [70, 37]];

/** One thing beside the road: a button under the map, or a line behind More when there are many. */
interface Aside { cls: string; icon: string; name: string; title: string; sub: string; hot: boolean; act: () => void }
/** How many fit in the row under the map. */
const ROOM = 5;

/** The road on one page: a picture per region with its ten stages, what else there is to do, and the stage you picked. */
export function roadPanel(app: App): Panel {
  const el = h('div', { class: 'pane road' });
  const cv = h('canvas', { class: 'regioncv', 'aria-hidden': 'true' }), nodes = h('div', { class: 'nodes' });
  const name = h('b', {}), sub = h('small', {}), back = h('button', { class: 'step', 'aria-label': 'Previous region', onclick: () => turn(-1) }, icon('chevron-right', 'flip')), next = h('button', { class: 'step', 'aria-label': 'Next region', onclick: () => turn(1) }, icon('chevron-right'));
  const strays = h('div', { class: 'strays' }), fork = h('div', { class: 'forkbox' }), aid = h('p', { class: 'aid' }), dock = h('div', { class: 'extras' }), card = h('div', { class: 'stagecard' });
  el.append(h('div', { class: 'region' }, cv, h('div', { class: 'rhead' }, back, h('div', {}, name, sub), next), nodes, strays, fork, aid), dock, card);
  let page = 0, sel = 1, sig = '', row = '';
  const waiting = (): boolean => A.siegeReady(app.s) || app.s.stay.length > 0 || app.s.robe === 1;
  const lead = (): number => app.s.best + 1;
  const signature = (): string => JSON.stringify([app.s.vow, app.s.calm, app.s.tries, app.s.best, app.s.seen.length, app.s.fork, app.s.bless, app.s.strays, app.s.stars.length, page, sel, app.s.team, app.s.team.map((id) => app.s.owned[id].lv), app.s.team.map((id) => app.s.owned[id].charms), app.s.run === null]);

  /** Everything there is besides the stages, always in the same order, and only what is open by now. */
  function asides(): Aside[] {
    const s = app.s, st = app.st, own = !app.practising, r = A.patrolRate(s, st), hrs = s.patrol / 3600, full = s.patrol >= st.hours * 3600 - 1, timed = A.siegeTimed(s), out: (Aside | null)[] = [];
    out.push({ cls: 'patrol adv', icon: 'gift', name: 'Chest', title: 'Patrol chest', sub: !s.best ? 'Win a fight first' : full ? 'Full!' : s.patrol < 60 ? `Fills for ${dur(st.hours * 3600)}` : `${fmt(r.essence * hrs)} essence so far`, hot: s.patrol >= 600, act: () => app.claimPatrol() });
    if (A.siegeOpen(s) && (timed || own)) out.push({ cls: 'siege', icon: 'castle', name: timed ? 'Siege' : 'Your gate', title: timed ? 'Siege' : 'Your gate', sub: s.robe === 1 ? 'Your prize!' : s.stay.length ? 'Who may stay?' : A.siegeReady(s) ? (timed ? 'At the gate!' : 'Wraiths outside!') : timed ? `In ${dur(A.SIEGE_EVERY - s.siege)}` : 'Quiet for now', hot: waiting(), act: () => app.siege() });
    if (gateOpen(s) && own) { const x = gateLine(app); out.push({ cls: 'gatebtn', icon: 'paw-print', name: 'Guest', title: x.title, sub: x.sub, hot: gateCalls(s), act: () => { app.snd.tap(); app.atGate(); } }); }
    if (lives(s, 'jory')) out.push({ cls: 'dicebtn', icon: 'dices', name: 'Dice', title: 'Jory’s dice', sub: diceLine(app), hot: s.dice.left > 0 || s.dice.on, act: () => diceSheet(app) });
    if (lettersOpen(app) && own) out.push({ cls: 'mail', icon: 'mail', name: 'Letters', title: 'Letters', sub: postLine(app), hot: post(app) > 0, act: () => { app.snd.tap(); letterbox(app); } });
    if (s.best >= WATCH_AT) { sync(s, Date.now()); out.push({ cls: 'watch', icon: 'moon', name: 'Watch', title: 'The Long Watch', sub: s.week.got >= 3 ? `Best this week: ${s.week.best} waves` : s.week.best ? `This week ${s.week.best} waves, next prize at ${PRIZES[s.week.got].at}` : 'A new weekly challenge with borrowed creatures', hot: false, act: () => { app.snd.tap(); if (app.s.run) { toast('Return from the Descent first'); return; } watchSheet(app); } }); }
    const ch = chapterLine(s), down = stairLine(s);
    if (down) out.push({ cls: 'stairbtn', icon: 'bell', name: 'Below', title: down.title, sub: down.sub, hot: !s.last, act: () => app.below() });
    out.push({ cls: 'talebtn adv', icon: 'book-open', name: 'Story', title: ch.title, sub: ch.sub, hot: false, act: () => storybook(app) });
    const les = nextLesson(s), part = nextChapter(s);
    if ((les || part) && s.best && s.best <= 14 && own) out.push({ cls: 'yardbtn', icon: 'graduation-cap', name: 'Practise', title: 'Practise with Wren', sub: les ? `${les.name}: about a minute, and nobody can fall` : `${part!.name}: a minute or two, in a practice game`, hot: false, act: () => { if (les) app.practise(les.id); else chapter(app, part!.id); } });
    if (s.log.test && s.best && own) out.push({ cls: 'tellbtn', icon: 'message-square', name: 'Tell us', title: 'Tell how it goes', sub: 'You are testing this game. Send what you found', hot: false, act: () => reportSheet(app) });
    return out.filter((x): x is Aside => !!x);
  }
  const line = (x: Aside): HTMLElement => h('button', { class: `chest ${x.cls} ${x.hot ? 'can' : ''}`, onclick: () => { app.closeModal(); x.act(); } }, icon(x.icon), h('span', {}, h('b', {}, x.title), h('small', {}, x.sub)));
  function more(from: number): void {
    app.snd.tap();
    app.openModal(app.sheet('besides', h('h2', {}, 'Beside the road'), ...asides().slice(from).map(line), h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
  }
  function docked(): void {
    const all = asides(), fits = all.length <= ROOM, k = fits ? all.length : ROOM - 1, wide = big(), now = JSON.stringify([wide, all.map((x) => [x.cls, x.title, x.sub, x.hot])]);
    if (now === row) return;
    row = now;
    toggle(dock, 'lines', wide);
    if (wide) return dock.replaceChildren(...(all.length ? [h('h3', {}, 'Beside the road')] : []), ...all.map((x) => h('button', { class: `chest ${x.cls} ${x.hot ? 'can' : ''}`, onclick: x.act }, icon(x.icon), h('span', {}, h('b', {}, x.title), h('small', {}, x.sub)))));
    const rest = all.slice(k), n = rest.filter((x) => x.hot).length, key = (cls: string, ic: string, text: string, label: string, hot: boolean, act: () => void): HTMLElement => h('button', { class: `chest ${cls} ${hot ? 'can' : ''}`, 'aria-label': label, onclick: act }, icon(ic), h('span', {}, text), hot ? h('em', {}) : null);
    dock.replaceChildren(...all.slice(0, k).map((x) => key(x.cls, x.icon, x.name, `${x.title}. ${x.sub}`, x.hot, x.act)), ...(fits ? [] : [key('morebtn', 'layers', 'More', `More beside the road${n ? `, ${n} waiting` : ''}`, n > 0, () => more(k))]));
  }

  function turn(d: number): void {
    const to = clamp(page + d, 0, Math.floor((lead() - 1) / PER_REGION));
    if (to === page) return;
    page = to;
    sel = Math.min(lead(), page * PER_REGION + (d > 0 ? 1 : PER_REGION));
    app.snd.tap();
    draw();
  }
  function show(): void {
    sel = lead();
    page = Math.floor((sel - 1) / PER_REGION);
    draw();
  }
  const pick = (st: number): void => { page = Math.floor((st - 1) / PER_REGION); sel = st; app.snd.tap(); draw(); };
  function draw(): void {
    const s = app.s, first = page * PER_REGION + 1, reg = REGIONS[regionOf(first)], night = nightOf(first);
    sig = signature();
    paint(reg.id + (night % 2 ? '2' : ''));
    setText(name, reg.name);
    const got = Array.from({ length: PER_REGION }, (_, i) => A.countStars(s.stars[first - 1 + i])).reduce((a, x) => a + x, 0);
    setText(sub, `${night ? `Night ${night + 1}, ` : ''}${got} of ${PER_REGION * 3} stars`);
    toggle(back, 'hide', page === 0);
    toggle(next, 'hide', page >= Math.floor((lead() - 1) / PER_REGION));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    SPOT.slice(1).forEach(([x, y], i) => {
      const [px, py] = SPOT[i], p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', `M${px} ${py} L${x} ${y}`);
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      if (first + i + 1 <= lead()) p.setAttribute('class', 'lit');
      svg.append(p);
    });
    nodes.replaceChildren(svg, ...SPOT.map(([x, y], i) => {
      const st = first + i, kind = kindOf(st), open = st <= lead(), c = A.countStars(s.stars[st - 1]);
      return h('button', { class: `stop ${kind} ${open ? 'open' : ''} ${st === lead() ? 'here' : ''} ${st === sel ? 'sel' : ''}`, style: `left:${x}%;top:${y}%`, 'aria-label': `Stage ${st}`, onclick: () => { if (!open) { app.snd.deny(); toast('Clear the stage before it first'); return; } pick(st); } },
        kind === 'boss' ? sprite(still(bossOf(st).species, 2, night ? 'night' : 'wild')) : h('b', {}, String(st)), c ? h('small', {}, '★'.repeat(c)) : null, A.strayAt(s, st) ? h('i', { class: 'paw' }, icon('paw-print')) : null);
    }));
    toggle(strays, 'none', !s.strays.length);
    strays.replaceChildren(...s.strays.map((x) => h('button', { class: x.st === sel ? 'on' : '', style: `--c:${RARITY[SP[x.sp].rarity].color}`, 'aria-label': `${x.shiny ? 'Gilded ' : ''}${SP[x.sp].name}, a stray at stage ${x.st}`, onclick: () => pick(x.st) }, sprite(still(x.sp, 0, x.shiny ? 'gild' : 'own')), h('small', {}, String(x.st)))));
    fork.replaceChildren(...forkCard(app, draw));
    toggle(fork, 'none', !s.fork);
    setText(aid, helpers(app));
    toggle(aid, 'none', !s.bless);
    stage();
    update();
  }
  /** What the picked stage is, short enough to take in at a glance. Everything else is one tap away. */
  function stage(): void {
    const s = app.s, x = about(app, sel), kind = kindOf(sel), have = s.stars[sel - 1] ?? 0, stray = s.strays.find((q) => q.st === sel), open = (): void => { app.snd.tap(); stageSheet(app, sel, draw); };
    const rules = [...(kind === 'boss' ? [LAW[bossOf(sel).law]] : []), ...x.twists.map((q) => TWIST[q])];
    card.replaceChildren(
      h('button', { class: 'schead', 'aria-label': `About stage ${sel}`, onclick: open }, h('span', { class: 'pals' }, ...x.foes.slice(0, 3).map((f) => sprite(still(f.sp, f.rank, f.night ? 'night' : 'wild')))), h('span', { class: 'stitle' }, h('b', {}, x.title), h('small', {}, x.wins ? `First win: ${x.wins}` : x.waves > 1 ? `${x.waves} waves` : '1 wave')), h('span', { class: `odds ${x.cls}` }, x.odds)),
      h('div', { class: 'srow' }, h('button', { class: 'rules', onclick: open }, ...(stray ? [icon('paw-print'), h('span', {}, `${SP[stray.sp].name} waits here`)] : rules.length > 2 ? [...rules.map((q) => icon(q.icon)), h('span', {}, `${rules.length} rules`)] : rules.length ? rules.flatMap((q) => [icon(q.icon), h('span', {}, q.name)]) : s.calm && sel >= HARD.from ? [icon('leaf'), h('span', {}, 'Calm')] : [h('span', {}, 'No special rule')])),
        h('div', { class: 'goals3', role: 'img', 'aria-label': `${A.countStars(have)} of 3 stars` }, ...[1, 2, 4].map((k) => h('span', { class: have & k ? 'on' : '' }, icon('star'))))),
      h('div', { class: 'sgo' }, h('button', { class: 'btn can fightbtn', onclick: () => app.fightStage(sel) }, icon('swords'), sel > s.best ? 'Fight' : 'Fight again'), h('button', { class: 'btn ghost aboutbtn', 'aria-label': 'More about this stage', onclick: open }, icon('search'))));
  }
  function paint(id: string): void {
    const l = land(id), W = 180, H = 150, g = ((cv.width = W), (cv.height = H), cv.getContext('2d')!), top = -28;
    g.imageSmoothingEnabled = false;
    g.drawImage(l.sky, 0, 0, l.sky.width, l.sky.height, -20, top, 230, l.sky.height);
    l.layers.forEach((c, k) => g.drawImage(c, -40 - k * 30, top));
    g.drawImage(l.ground, 0, 0, TILE, 60, 0, 72, TILE, 82);
  }
  function update(): void {
    if (signature() !== sig) return draw();
    docked();
  }
  return { el, show, update, badge: () => (app.s.fork || emptyBowl(app.s) || app.s.patrol >= app.st.hours * 3600 - 1 || waiting() ? 1 : 0) };
}

/** What there is to know about a stage before you fight it. */
function about(app: App, n: number): { title: string; waves: number; wins: string; odds: string; cls: string; twists: TwistId[]; foes: ReturnType<typeof stageWaves>[number] } {
  const s = app.s, kind = kindOf(n), waves = stageWaves(n), hard = A.onHard(s, n), twists = hard ? twistsOf(n) : [], [ph, gh] = hard ? hardHands(s.hand[0], s.hand[1], twists) : s.hand;
  // Fight it a few times behind the scenes with the timing this player really has, so the estimate is honest.
  let won = 0;
  for (let k = 0; k < 7; k++) { const r = seeded(n * 31 + k); if (rehearse(A.startStage(s, app.st, n, r), r, ph, gh)) won++; }
  const [odds, cls] = won >= 7 ? ['Easy', 'o0'] : won >= 4 ? ['Fair', 'o1'] : won >= 1 ? ['Tough', 'o2'] : ['Very tough', 'o3'], first: string[] = [];
  if (n > s.best) {
    const keys = stepOf(n) === 10 ? 3 : n === 2 || stepOf(n) === 3 || stepOf(n) === 6 ? 1 : 0;
    if (keys) first.push(`${keys} rift key${keys > 1 ? 's' : ''}`);
    if (kind !== 'fight') first.push('a charm');
  }
  return { title: kind === 'boss' ? bossOf(n).name : `Stage ${n}${kind === 'elite' ? ', elite' : ''}`, waves: waves.length, wins: first.join(' and '), odds, cls, twists, foes: [...new Map(waves.flat().map((f) => [`${f.sp}${f.rank}`, f])).values()].sort((a, b) => b.rank - a.rank) };
}
/** Everything about one stage: who is there, what the rule means, the stars, and how you want to fight it. */
export function stageSheet(app: App, n: number, redraw: () => void): void {
  const s = app.s, x = about(app, n), kind = kindOf(n), have = s.stars[n - 1] ?? 0, isNew = n > s.best, again = (): void => { redraw(); stageSheet(app, n, redraw); };
  const kinds = [...new Set(stageWaves(n).flat().flatMap((f): (Trait | null | undefined)[] => f.boss?.traits ?? [f.trait, f.next]))].filter((q): q is Trait => !!q), els = new Set(x.foes.map((f) => SP[f.sp].el));
  const star = (on: boolean, text: string): HTMLElement => h('span', { class: on ? 'on' : '' }, icon('star'), text), note = (ic: string, text: string, cls = ''): HTMLElement => h('p', { class: `hintline ${cls}` }, icon(ic), h('span', {}, text)), stray = s.strays.find((q) => q.st === n);
  app.openModal(app.sheet('stageinfo', h('div', { class: 'shead' }, h('div', {}, h('h2', {}, x.title), h('small', {}, `${x.waves > 1 ? `${x.waves} waves` : '1 wave'}${x.wins ? `. First win: ${x.wins}` : ''}`)), h('span', { class: `odds ${x.cls}` }, x.odds)),
    h('div', { class: 'foes' }, ...x.foes.map((f) => h('div', { class: `foepic r${f.rank}` }, sprite(still(f.sp, f.rank, f.night ? 'night' : 'wild')), glyph(SP[f.sp].el))), kind !== 'boss' && els.size > 1 ? h('small', {}, 'Mixed elements. Bring a mixed team.') : null),
    stray ? note('paw-print', `${stray.shiny ? 'A Gilded ' : ''}${SP[stray.sp].name} still has its colour. Break it, and bind it.`) : null,
    kind === 'boss' ? lawBox(bossOf(n).law) : null, ...x.twists.map(twistBox),
    kinds.length ? h('div', { class: 'traits' }, ...kinds.map((q) => h('div', {}, icon(TRAIT[q].icon), h('b', { style: `color:${TRAIT[q].color}` }, TRAIT[q].name), h('span', {}, TRAIT[q].text)))) : null,
    h('div', { class: 'goals3' }, star(!!(have & 1), 'Win'), star(!!(have & 2), 'Nobody faints'), star(!!(have & 4), `Within ${A.parRounds(n)} rounds`)),
    ...hardNotes(app, n).map(([ic, text]) => note(ic, text)),
    paperAt(s, n) && (!isNew || n % 10 === 5) ? note('scroll-text', 'Somebody left a paper here. Win to pick it up.') : null,
    x.twists.length && s.best >= VOW_AT ? vowRow(app, n, again) : null,
    n >= HARD.from ? calmRow(app, again) : null,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Close'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.fightStage(n); } }, isNew ? 'Fight' : 'Fight again'))));
}
