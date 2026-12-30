import { MORNINGS, rememberMorning } from '../core/morning';
import { ACTS, LAST, NEEDS, actOf, beforeStair, decided, fifthOpen, stairOpen, undecided } from '../core/acts';
import * as A from '../core/actions';
import { PAPERS, papersNear, papersOf, type Paper } from '../core/papers';
import { BELOW, CHAPTERS, STORY, tellable } from '../core/saga';
import type { State } from '../core/state';
import { h, icon, sprite, toast } from './dom';
import { portrait } from './portraits';
import { page } from './reader';
import { chapterCard, storybook } from './story';
import type { App } from './app';

/** Under the First Bell: the stair, the last question, and what comes after it. And the papers people left lying about. */

// ---------------------------------------------------------------- the stair
/** The line on the button under the map, or nothing while there is no stair. */
export function stairLine(s: State): { title: string; sub: string } | null {
  if (!stairOpen(s)) return null;
  if (!s.seen.includes('z0')) return { title: 'Somebody is knocking', sub: 'Low down. It comes from under the First Bell' };
  if (!s.last) return { title: 'Under the First Bell', sub: 'Somebody has a hand on it' };
  return { title: 'Under the First Bell', sub: `${LAST[s.last - 1].name}. The stair is still there` };
}
/** The stair turns up by itself, the first time you are home and have heard everything that leads to it. */
export function knock(app: App): void {
  const s = app.s;
  if (stairOpen(s) && !s.seen.includes('z0') && !beforeStair(s).length) arrive(app);
}
function arrive(app: App, then?: () => void): void {
  app.later(() => chapterCard(app, BELOW));
  app.tell('z0');
  if (then) app.later(then);
}
export function goBelow(app: App): void {
  const s = app.s, need = beforeStair(s);
  if (app.battle.active || !stairOpen(s)) return;
  if (s.run) { app.snd.deny(); toast('Return from the Descent first'); return; }
  app.snd.tap();
  if (need.length) {
    app.openModal(app.sheet('', h('div', { class: 'bigcharm' }, icon('book-open')), h('h2', {}, 'Before you go down'), h('p', {}, `The story has grown since you came by here. ${need.length === 1 ? 'One scene' : `${need.length} scenes`} will tell you who is knocking.`),
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); need.forEach((k) => app.tell(k)); app.later(() => goBelow(app)); } }, 'Listen'))));
    return;
  }
  if (!s.seen.includes('z0')) return arrive(app, () => goBelow(app));
  // Won, but the game was closed before the answer.
  if (!s.last && s.seen.includes('z2')) return asked(app);
  if (!s.last) return app.fightFirst();
  app.openModal(app.sheet('', sprite(portrait('averil')), h('h2', {}, 'The stair is still there'), h('p', {}, `Now it is this: ${LAST[s.last - 1].name}. Nothing that is decided down there has to be decided only once.`),
    h('button', { class: 'btn ghost', onclick: () => morning(app, () => app.closeModal()) }, MORNINGS[s.last - 1].title),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); lastQuestion(app); } }, 'Decide again'), h('button', { class: 'btn ghost', onclick: () => { app.closeModal(); app.fightFirst(); } }, 'Live through it again'), h('button', { class: 'link', onclick: () => app.closeModal() }, 'Leave it as it is')));
}
/** She has stopped singing. Now there is only the bell, and it waits. */
export function asked(app: App): void {
  if (!app.s.seen.includes('z2')) app.s.seen.push('z2');
  app.persist();
  app.speak(() => tellable(app.s, STORY.z2), () => lastQuestion(app), false, '', 'z2');
}
export function lastQuestion(app: App): void {
  const s = app.s, five = fifthOpen(s);
  const card = (i: number): HTMLElement => h('button', { class: `fate l${i}`, onclick: () => choose(app, i + 1) }, h('b', {}, LAST[i].act), h('span', {}, LAST[i].text), h('small', {}, LAST[i].name));
  app.later(() => {
    const el = app.sheet('ending last', h('h2', {}, 'It wants to know how it goes on'), h('p', { class: 'note' }, 'The stair will still be here if you change your mind.'), ...LAST.map((_, i) => (i < 3 || five ? card(i) : null)),
      five ? null : h('p', { class: 'almost' }, 'There is something else you could do. You can almost hear it.'));
    el.dataset.song = '';
    app.openModal(el);
  });
}
function choose(app: App, n: number): void {
  const s = app.s, x = LAST[n - 1], song = `last${n}`, fresh = A.decide(s, n);
  if (!s.seen.includes(x.id)) s.seen.push(x.id);
  app.refresh();
  app.persist();
  app.speak(tellable(s, x.lines), () => app.play(x.id, () => morning(app, () => {
    app.snd.fanfare(true);
    toast(`${x.name}. ${x.perk}.${fresh ? ' And 10 rift keys and 15 insight.' : ''}`, 'gold');
    app.close(() => app.go('home', true));
  })), true, song, song);
}
/** For the book: what is still missing for the thing you can almost hear. */
export function almost(s: State): (Node | null)[] {
  if (!s.seen.includes('z2')) return [];
  if (fifthOpen(s)) return [h('p', { class: 'note' }, s.last === 4 ? 'Every evening at six, somebody asks.' : 'You know now what else you could do down there.')];
  return [h('h3', {}, 'Something else you could do'), h('ul', { class: 'needs' }, ...NEEDS.map((x) => h('li', { class: x.ok(s) ? 'on' : '' }, icon(x.ok(s) ? 'check' : 'eye-off'), h('span', {}, x.ok(s) ? x.text : x.hint))))];
}
/** What you decided for other people, in plain words. */
export function decisions(app: App, back: () => void): (Node | null)[] {
  const s = app.s, open = undecided(s), had = decided(s);
  if (s.seen.includes('ovenGate') || s.seen.includes('ovenYard')) {
    had.push({ name: 'Wren’s bakery', text: s.seen.includes('ovenGate') ? 'You put the oven by the gate for hungry travellers.' : 'You put the oven where Wren watched you train.' });
  }
  if (!open.length && !had.length) return [];
  return [h('h3', {}, 'What you decided'), h('p', { class: 'note' }, 'None of it makes you stronger or weaker. It changes who remembers what.'),
    ...open.map((d) => h('button', { class: 'chest', onclick: () => { app.closeModal(); app.play(d.at, back); } }, icon('circle-help'), h('span', {}, h('b', {}, d.name), h('small', {}, 'You have not answered yet')))),
    ...had.map((d) => h('div', { class: 'decided' }, h('b', {}, d.name), h('span', {}, d.text)))];
}
/** The name of the act, above its first chapter. */
export const actLine = (c: number): string | null => { const i = actOf(c); return ACTS[i].from === c ? `Act ${['I', 'II', 'III', 'IV', 'V'][i]}: ${ACTS[i].name}` : null; };
export const chapterNo = (c: number): string => `Chapter ${c + 1} of ${CHAPTERS.length}`;

// ---------------------------------------------------------------- papers
export function readPaper(app: App, x: Paper, back: () => void): void {
  page(app, x.name, x.what, x.lines.map((line) => ({ line })), back);
}
/** Something lies by the side of the road. */
export function found(app: App, x: Paper): void {
  const s = app.s;
  if (!s.seen.includes(x.id)) s.seen.push(x.id);
  app.persist();
  app.snd.fanfare();
  app.openModal(app.sheet('found', sprite(portrait('paper')), h('h2', {}, x.name), h('p', {}, x.what), h('p', { class: 'note' }, `Paper ${papersOf(s).length} of ${PAPERS.length}. It stays in your book.`),
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); readPaper(app, x, () => undefined); } }, 'Read it'))));
}
export function paperPage(app: App): (Node | null)[] {
  const s = app.s, had = papersOf(s), near = papersNear(s);
  return [h('p', { class: 'note' }, 'Things people left lying about. Nobody wrote them for you, and not all of them are true. Win a fight in the right place to pick one up.'),
    ...had.map((x) => h('button', { class: 'chest paperbtn', onclick: () => { app.closeModal(); readPaper(app, x, () => storybook(app, undefined, 'papers')); } }, icon('scroll-text'), h('span', {}, h('b', {}, x.name), h('small', {}, x.what)))),
    ...near.map((x) => h('p', { class: 'hintline' }, icon('eye-off'), h('span', {}, x.hint))),
    had.length + near.length < PAPERS.length ? h('p', { class: 'note' }, `${PAPERS.length - had.length - near.length} more, for later.`) : null];
}

function morning(app: App, done: () => void): void {
  const m = MORNINGS[app.s.last - 1];
  const show = (body: string, ...actions: HTMLElement[]): void => {
    const el = app.sheet('morning', sprite(portrait(m.who)), h('h2', {}, m.title), h('p', {}, body), ...actions);
    el.dataset.song = app.s.last === 2 ? '' : 'last' + app.s.last;
    app.openModal(el);
  };
  show(m.place, ...m.actions.map((a, i) => h('button', { class: 'btn ghost', onclick: () => {
    rememberMorning(app.s, i);
    app.persist();
    show(a.result, h('button', { class: 'btn', 'data-go': true, onclick: done }, 'Back to the village'));
  } }, a.do)));
}
