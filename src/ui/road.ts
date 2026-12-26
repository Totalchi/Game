import { lawBox } from './battle';
import { PRIZES, WATCH_AT, sync } from '../core/weekly';
import { letterbox, lettersOpen, post, postLine } from './letters';
import { watchSheet } from './watch';
import { bossOf, PER_REGION, RARITY, REGIONS, SP, TRAIT, type Trait, kindOf, nightOf, regionOf, stepOf } from '../core/data';
import * as A from '../core/actions';
import { rehearse, seeded, stageWaves } from '../core/fight';
import { clamp, dur, fmt } from '../core/num';
import { still } from './creatures';
import { DICE_AT } from '../core/dice';
import { diceLine, diceSheet } from './dice';
import { h, icon, setText, sprite, toast, toggle } from './dom';
import { glyph, type Panel } from './panels';
import { TILE, land } from './world';
import { forkCard, helpers } from './wayside';
import { VOW_AT } from '../core/vows';
import { HARD, hardHands, MOON, twistsOf } from '../core/hard';
import { hardRow, modes } from './hard';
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

/** The road: one picture per region with its ten stages, and a card for the stage you picked. */
export function roadPanel(app: App): Panel {
  const el = h('div', { class: 'pane road' });
  const cv = h('canvas', { class: 'regioncv', 'aria-hidden': 'true' }), nodes = h('div', { class: 'nodes' });
  const name = h('b', {}), sub = h('small', {}), back = h('button', { class: 'step', 'aria-label': 'Previous region', onclick: () => turn(-1) }, icon('chevron-right', 'flip')), next = h('button', { class: 'step', 'aria-label': 'Next region', onclick: () => turn(1) }, icon('chevron-right'));
  const chestText = h('b', {}), chestSub = h('small', {}), chest = h('button', { class: 'chest adv', onclick: () => app.claimPatrol() }, icon('gift'), h('span', {}, chestText, chestSub));
  const siegeName = h('b', {}, 'Siege'), siegeText = h('small', {}), siege = h('button', { class: 'chest siege', onclick: () => app.siege() }, icon('castle'), h('span', {}, siegeName, siegeText));
  const watchText = h('small', {}), watch = h('button', { class: 'chest watch', onclick: () => { app.snd.tap(); if (app.s.run) { toast('Return from the Descent first'); return; } watchSheet(app); } }, icon('moon'), h('span', {}, h('b', {}, 'The Long Watch'), watchText));
  const postText = h('small', {}), mail = h('button', { class: 'chest mail', onclick: () => { app.snd.tap(); letterbox(app); } }, icon('mail'), h('span', {}, h('b', {}, 'Letters'), postText));
  const diceText = h('small', {}), dice = h('button', { class: 'chest dicebtn', onclick: () => diceSheet(app) }, icon('dices'), h('span', {}, h('b', {}, 'Jory’s dice'), diceText));
  const taleName = h('b', {}), taleSub = h('small', {}), tale = h('button', { class: 'chest talebtn adv', onclick: () => storybook(app) }, icon('book-open'), h('span', {}, taleName, taleSub));
  const yardText = h('small', {}), yard = h('button', { class: 'chest yardbtn', onclick: () => { const x = nextLesson(app.s), c = nextChapter(app.s); if (x) app.practise(x.id); else if (c) chapter(app, c.id); } }, icon('graduation-cap'), h('span', {}, h('b', {}, 'Practise with Wren'), yardText));
  const stairName = h('b', {}), stairSub = h('small', {}), stair = h('button', { class: 'chest stairbtn', onclick: () => app.below() }, icon('bell'), h('span', {}, stairName, stairSub));
  const gateName = h('b', {}), gateSub = h('small', {}), gate = h('button', { class: 'chest gatebtn', onclick: () => { app.snd.tap(); app.atGate(); } }, icon('paw-print'), h('span', {}, gateName, gateSub));
  const tell = h('button', { class: 'chest tellbtn', onclick: () => reportSheet(app) }, icon('message-square'), h('span', {}, h('b', {}, 'Tell how it goes'), h('small', {}, 'You are testing this game. Send what you found')));
  const card = h('div', { class: 'stagecard' }), strays = h('div', { class: 'strays' }), fork = h('div', { class: 'forkbox' }), aid = h('p', { class: 'aid' });
  el.append(h('div', { class: 'region' }, cv, h('div', { class: 'rhead' }, back, h('div', {}, name, sub), next), nodes), stair, gate, fork, strays, aid, card, yard, tale, h('div', { class: 'two extras' }, chest, siege), mail, dice, watch, tell);
  let page = 0, sel = 1, sig = '';
  const waiting = (): boolean => A.siegeReady(app.s) || app.s.stay.length > 0 || app.s.robe === 1;
  const lead = (): number => app.s.best + 1;
  const signature = (): string => JSON.stringify([app.s.vow, app.s.hard, app.s.best, app.s.seen.length, app.s.fork, app.s.bless, app.s.strays, app.s.stars.length, page, sel, app.s.team, app.s.team.map((id) => app.s.owned[id].lv), app.s.team.map((id) => app.s.owned[id].charms), app.s.run === null]);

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
      return h('button', { class: `stop ${kind} ${open ? 'open' : ''} ${st === lead() ? 'here' : ''} ${st === sel ? 'sel' : ''}`, style: `left:${x}%;top:${y}%`, 'aria-label': `Stage ${st}`, onclick: () => { if (!open) { app.snd.deny(); toast('Clear the stage before it first'); return; } sel = st; app.snd.tap(); draw(); } },
        kind === 'boss' ? sprite(still(bossOf(st).species, 2, night ? 'night' : 'wild')) : h('b', {}, String(st)), c ? h('small', {}, '★'.repeat(c)) : null, (s.stars[st - 1] ?? 0) & MOON ? h('i', { class: 'mooned', title: 'Won on Hard' }, icon('moon')) : null, A.strayAt(s, st) ? h('i', { class: 'paw' }, icon('paw-print')) : null);
    }));
    toggle(strays, 'none', !s.strays.length);
    strays.replaceChildren(...s.strays.map((x) => h('button', { class: x.st === sel ? 'on' : '', style: `--c:${RARITY[SP[x.sp].rarity].color}`, onclick: () => { page = Math.floor((x.st - 1) / PER_REGION); sel = x.st; app.snd.tap(); draw(); } }, sprite(still(x.sp, 0, x.shiny ? 'gild' : 'own')), h('span', {}, h('b', {}, `${x.shiny ? 'Gilded ' : ''}${SP[x.sp].name}`), h('small', {}, `Stray at stage ${x.st}`)))));
    fork.replaceChildren(...forkCard(app, draw));
    toggle(fork, 'none', !s.fork);
    setText(aid, helpers(app));
    toggle(aid, 'none', !s.bless);
    stage();
    update();
  }
  function stage(): void {
    const s = app.s, kind = kindOf(sel), waves = stageWaves(sel), have = s.stars[sel - 1] ?? 0, isNew = sel > s.best;
    const hard = A.onHard(s, sel), twists = hard ? twistsOf(sel) : [], [ph, gh] = hard ? hardHands(s.hand[0], s.hand[1], twists) : s.hand;
    const foes = [...new Map(waves.flat().map((f) => [`${f.sp}${f.rank}`, f])).values()];
    const el2 = [...new Set(waves.flat().map((f) => SP[f.sp].el))];
    const kinds = [...new Set(waves.flat().flatMap((f): (Trait | null | undefined)[] => f.boss?.traits ?? [f.trait, f.next]))].filter((q): q is Trait => !!q);
    // Fight it a few times behind the scenes with the timing this player really has, so the estimate is honest.
    let wins = 0;
    for (let k = 0; k < 7; k++) { const r = seeded(sel * 31 + k); if (rehearse(A.startStage(s, app.st, sel, r), r, ph, gh)) wins++; }
    const [odds, cls] = wins >= 7 ? ['Easy', 'o0'] : wins >= 4 ? ['Fair', 'o1'] : wins >= 1 ? ['Tough', 'o2'] : ['Very tough', 'o3'];
    const star = (on: boolean, text: string): HTMLElement => h('span', { class: on ? 'on' : '' }, icon('star'), text);
    const firstWin: string[] = [];
    if (isNew) {
      const keys = stepOf(sel) === 10 ? 3 : sel === 2 || stepOf(sel) === 3 || stepOf(sel) === 6 ? 1 : 0;
      if (keys) firstWin.push(`${keys} rift key${keys > 1 ? 's' : ''}`);
      if (kind !== 'fight') firstWin.push('a charm');
    }
    toggle(card, 'moonlit', hard);
    card.replaceChildren(...[sel >= HARD.from ? modes(app, draw) : null, h('div', { class: 'schead' }, h('div', {}, h('h2', {}, kind === 'boss' ? bossOf(sel).name : `Stage ${sel}${kind === 'elite' ? ', elite' : ''}`), h('small', {}, `${waves.length > 1 ? `${waves.length} waves` : '1 wave'}${firstWin.length ? `. First win: ${firstWin.join(' and ')}` : ''}`)), h('span', { class: `odds ${cls}` }, odds)),
      h('div', { class: 'foes' }, ...foes.map((f) => h('div', { class: `foepic r${f.rank}` }, sprite(still(f.sp, f.rank, f.night || hard ? 'night' : 'wild')), glyph(SP[f.sp].el))), h('small', {}, kind === 'boss' ? '' : el2.length > 1 ? 'Mixed elements. Bring a mixed team.' : '')),
      kind === 'boss' ? lawBox(bossOf(sel).law) : null,
      hard ? hardRow(app, sel, twists) : null,
      kinds.length ? h('div', { class: 'traits' }, ...kinds.map((q) => h('div', {}, icon(TRAIT[q].icon), h('b', { style: `color:${TRAIT[q].color}` }, TRAIT[q].name), h('span', {}, TRAIT[q].text)))) : null,
      paperAt(s, sel) && (!isNew || sel % 10 === 5) ? h('p', { class: 'hintline' }, icon('scroll-text'), h('span', {}, 'Somebody left a paper here. Win to pick it up.')) : null,
      h('div', { class: 'goals3' }, star(!!(have & 1), 'Win'), star(!!(have & 2), 'Nobody faints'), star(!!(have & 4), `Within ${A.parRounds(sel)} rounds`)),
      hard && s.best >= VOW_AT ? vowRow(app, sel, draw) : null,
      h('button', { class: 'btn wide can fightbtn', onclick: () => app.fightStage(sel) }, icon(hard ? 'moon' : 'swords'), hard ? 'Fight on Hard' : isNew ? 'Fight' : 'Fight again')].flatMap((x) => (x ? [x] : [])));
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
    const s = app.s, st = app.st, r = A.patrolRate(s, st), hrs = s.patrol / 3600, full = s.patrol >= st.hours * 3600 - 1;
    const ch = chapterLine(s), down = stairLine(s), here = gateOpen(s) && !app.practising;
    toggle(gate, 'none', !here);
    toggle(gate, 'can', here && gateCalls(s));
    toggle(gate, 'later', here && !gateCalls(s));
    if (here) { const x = gateLine(app); setText(gateName, x.title); setText(gateSub, x.sub); }
    toggle(tell, 'none', !s.log.test || !s.best || app.practising);
    toggle(stair, 'none', !down);
    toggle(stair, 'can', !!down && !s.last);
    if (down) { setText(stairName, down.title); setText(stairSub, down.sub); }
    setText(taleName, ch.title);
    setText(taleSub, ch.sub);
    setText(chestText, s.best ? `Patrol chest` : 'Patrol chest');
    setText(chestSub, !s.best ? 'Win a fight first' : full ? 'Full!' : s.patrol < 60 ? `Fills for ${dur(st.hours * 3600)}` : `${fmt(r.essence * hrs)} essence`);
    toggle(chest, 'can', s.patrol >= 600);
    const les = nextLesson(s), part = nextChapter(s);
    toggle(yard, 'none', !(les || part) || !s.best || s.best > 14 || app.practising);
    setText(yardText, les ? `${les.name}: about a minute, and nobody can fall` : part ? `${part.name}: a minute or two, in a practice game` : '');
    toggle(mail, 'none', !lettersOpen(app) || app.practising);
    toggle(mail, 'can', post(app) > 0);
    setText(postText, postLine(app));
    toggle(dice, 'none', s.best < DICE_AT);
    toggle(dice, 'can', s.dice.left > 0 || s.dice.on);
    setText(diceText, diceLine(app));
    toggle(watch, 'none', s.best < WATCH_AT);
    sync(s, Date.now());
    setText(watchText, s.week.got >= 3 ? `Best this week: ${s.week.best} waves` : s.week.best ? `This week ${s.week.best} waves, next prize at ${PRIZES[s.week.got].at}` : 'A new weekly challenge with borrowed creatures');
    const timed = A.siegeTimed(s);
    toggle(siege, 'none', !A.siegeOpen(s) || (!timed && app.practising));
    toggle(siege, 'can', waiting());
    setText(siegeName, timed ? 'Siege' : 'Your gate');
    setText(siegeText, s.robe === 1 ? 'Your prize!' : s.stay.length ? 'Who may stay?' : A.siegeReady(s) ? (timed ? 'At the gate!' : 'Wraiths outside!') : timed ? `In ${dur(A.SIEGE_EVERY - s.siege)}` : 'Quiet for now');
  }
  return { el, show, update, badge: () => (app.s.fork || emptyBowl(app.s) || app.s.patrol >= app.st.hours * 3600 - 1 || waiting() ? 1 : 0) };
}
