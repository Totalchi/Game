import { lawBox, twistBox } from './battle';
import { PRIZES, WATCH_AT, sync } from '../core/weekly';
import { letterbox, lettersOpen, post, postLine } from './letters';
import { watchSheet } from './watch';
import { bossOf, RARITY, SP, TRAIT, type Trait, kindOf, stepOf } from '../core/data';
import * as A from '../core/actions';
import { rehearse, seeded, stageWaves } from '../core/fight';
import { dur, fmt } from '../core/num';
import { still } from './creatures';
import { lives } from '../core/arrive';
import { diceLine, diceSheet } from './dice';
import type { Stray } from '../core/state';
import { h, icon, said, sprite, toast } from './dom';
import { gear } from './gear';
import { glyph } from './panels';
import { VOW_AT } from '../core/vows';
import { HARD, hardHands, twistsOf, type TwistId } from '../core/hard';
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

/** One thing beside the road: something that stands there, or a line behind More when there are many. */
export interface Aside { cls: string; icon: string; name: string; title: string; sub: string; hot: boolean; act: () => void; /** What the red mark says, if it is more than that something waits. */ mark?: string }

/** Somebody or something at the gate wants an answer. */
const waiting = (app: App): boolean => A.siegeReady(app.s) || app.s.stay.length > 0 || app.s.robe === 1;
/** The road calls you. */
export const roadBadge = (app: App): number => (app.s.fork || emptyBowl(app.s) || app.s.patrol >= app.st.hours * 3600 - 1 || waiting(app) ? 1 : 0);
/** Everything there is besides the stages, always in the same order, and only what is open by now. */
export function asides(app: App): Aside[] {
  const s = app.s, st = app.st, own = !app.practising, r = A.patrolRate(s, st), hrs = s.patrol / 3600, full = s.patrol >= st.hours * 3600 - 1, timed = A.siegeTimed(s), out: (Aside | null)[] = [];
  out.push({ cls: 'patrol adv', icon: 'gift', name: 'Chest', title: 'Patrol chest', sub: !s.best ? 'Win a fight first' : full ? 'Full!' : s.patrol < 60 ? `Fills for ${dur(st.hours * 3600)}` : `${fmt(r.essence * hrs)} essence so far`, hot: s.patrol >= 600, act: () => app.claimPatrol() });
  if (A.siegeOpen(s) && (timed || own)) out.push({ cls: 'siege', icon: 'castle', name: timed ? 'Siege' : 'Your gate', title: timed ? 'Siege' : 'Your gate', sub: s.robe === 1 ? 'Your prize!' : s.stay.length ? 'Who may stay?' : A.siegeReady(s) ? (timed ? 'At the gate!' : 'Wraiths outside!') : timed ? `In ${dur(A.SIEGE_EVERY - s.siege)}` : 'Quiet for now', hot: waiting(app), act: () => app.siege() });
  if (s.strays.length) out.push({ cls: 'straybtn', icon: 'paw-print', name: s.strays.length > 1 ? 'Strays' : 'Stray', title: s.strays.length > 1 ? 'Strays you can bind' : 'A stray you can bind', sub: inOrder(s.strays).map((x) => `${callIt(x)} at stage ${x.st}`).join(', '), hot: true, mark: String(s.strays.length), act: () => straySheet(app) });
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

const callIt = (x: Stray): string => `${x.shiny ? 'Gilded ' : ''}${SP[x.sp].name}`;
const inOrder = (all: readonly Stray[]): Stray[] => all.slice().sort((a, b) => a.st - b.st);
/** Who still has its colour, where it waits, and how it becomes yours. A tap on one of them shows its stage on the map. */
export function straySheet(app: App): void {
  const all = inOrder(app.s.strays), step = (n: number, text: string): HTMLElement => h('li', {}, h('i', {}, String(n)), h('span', {}, said(text)));
  app.snd.tap();
  app.openModal(app.sheet('straylist', h('h2', {}, all.length > 1 ? 'Strays' : 'A stray'),
    h('p', {}, all.length > 1 ? 'Most Wraiths have lost their colour. These have not, so they can join your team.' : 'Most Wraiths have lost their colour. This one has not, so it can join your team.'),
    ...all.map((x) => h('button', { class: 'mailrow strayrow', style: `--c:${RARITY[SP[x.sp].rarity].color}`, onclick: () => { app.closeModal(); gear().visit(x.st); } },
      sprite(still(x.sp, 0, x.shiny ? 'gild' : 'own')), h('span', {}, h('b', {}, callIt(x)), h('small', {}, `${RARITY[SP[x.sp].rarity].name}. ${app.s.owned[x.sp] ? 'One more copy for you' : 'New for you'}`)), h('em', {}, `Stage ${x.st}`))),
    h('ol', { class: 'steps' }, step(1, all.length > 1 ? 'Tap one to go to its stage, and fight there again.' : 'Tap it to go to its stage, and fight there again.'), step(2, 'Hit it until it breaks. It cannot fall.'), step(3, 'Tap Bind and hit three rings. Then it is yours.')),
    h('p', { class: 'note' }, 'If it slips away, it waits at the same stage again.'),
    h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
/** On the page of the win after which it turned up. */
export const strayRow = (app: App, x: Stray): HTMLElement => h('button', { class: 'wishrow strayed', onclick: () => { app.closeModal(); app.later(() => straySheet(app)); } }, sprite(still(x.sp, 0, x.shiny ? 'gild' : 'own')), h('span', {}, h('b', {}, 'A stray turned up'), h('small', {}, `${callIt(x)} waits at stage ${x.st}. You can win it for your team`)));

/** What has no place of its own in the row on a phone. */
export function besides(app: App, rest: readonly Aside[]): void {
  app.snd.tap();
  app.openModal(app.sheet('besides', h('h2', {}, 'Beside the road'),
    ...rest.map((x) => h('button', { class: `chest ${x.cls} ${x.hot ? 'can' : ''}`, onclick: () => { app.closeModal(); x.act(); } }, icon(x.icon), h('span', {}, h('b', {}, x.title), h('small', {}, x.sub)))),
    h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}

/** What there is to know about a stage before you fight it. */
export function about(app: App, n: number): { title: string; waves: number; wins: string; odds: string; cls: string; twists: TwistId[]; foes: ReturnType<typeof stageWaves>[number] } {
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
    h('div', { class: 'col' }, h('div', { class: 'foes' }, ...x.foes.map((f) => h('div', { class: `foepic r${f.rank}` }, sprite(still(f.sp, f.rank, f.night ? 'night' : 'wild')), glyph(SP[f.sp].el))), kind !== 'boss' && els.size > 1 ? h('small', {}, 'Mixed elements. Bring a mixed team.') : null),
    stray ? note('paw-print', `${stray.shiny ? 'A Gilded ' : ''}${SP[stray.sp].name} still has its colour. Break it, and bind it.`) : null),
    h('div', { class: 'col laws' }, kind === 'boss' ? lawBox(bossOf(n).law) : null, ...x.twists.map(twistBox),
    kinds.length ? h('div', { class: 'traits' }, ...kinds.map((q) => h('div', {}, icon(TRAIT[q].icon), h('b', { class: 'tint', style: `--c:${TRAIT[q].color}` }, TRAIT[q].name), h('span', {}, TRAIT[q].text)))) : null),
    h('div', { class: 'col' }, h('div', { class: 'goals3' }, star(!!(have & 1), 'Win'), star(!!(have & 2), 'Nobody faints'), star(!!(have & 4), `Within ${A.parRounds(n)} rounds`)),
    ...hardNotes(app, n).map(([ic, text]) => note(ic, text)),
    paperAt(s, n) && (!isNew || n % 10 === 5) ? note('scroll-text', 'Somebody left a paper here. Win to pick it up.') : null,
    x.twists.length && s.best >= VOW_AT ? vowRow(app, n, again) : null,
    n >= HARD.from ? calmRow(app, again) : null),
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Close'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.fightStage(n); } }, isNew ? 'Fight' : 'Fight again'))));
}
