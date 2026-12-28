import { CHAPTER_OF, COURSE, COURSE_PRIZE, chapters, nextChapter, studied, study, type Chapter } from '../core/course';
import { LESSONS, learned } from '../core/lessons';
import type { State } from '../core/state';
import { h, icon, sprite, toast, toggle } from './dom';
import { howto, practiceSheet } from './help';
import { portrait } from './portraits';
import { aside, find, put, show } from './spot';
import type { App } from './app';

/** The full tutorial: Wren hands you a prepared game, lights up one thing at a time, and waits until you have done it. */
let leave: (() => void) | null = null;
export const inCourse = (): boolean => leave !== null;

const FLASH = 650, LATE = 2600, GONE = 7000;
/** Presses what is lit, the way a finger would. */
function press(at: HTMLElement): void {
  if (at.classList.contains('mark')) {
    const cv = document.querySelector('.yard')!, r = at.getBoundingClientRect(), p = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    cv.dispatchEvent(new PointerEvent('pointerdown', p));
    cv.dispatchEvent(new MouseEvent('click', p));
  } else (at.matches('button') ? at : at.querySelector<HTMLElement>('button') ?? at).click();
}
export function chapter(app: App, id: string): void {
  const x = CHAPTER_OF[id];
  if (!x || leave || app.battle.active) return;
  app.lend(x.build(app.s, Date.now()));
  let i = -1, raf = 0, was: State = app.s, start = 0, seen = 0, met = 0, told = 0, helping = 0;
  const hole = h('div', { class: 'hole', 'aria-hidden': 'true' }), walls = [0, 1, 2, 3].map(() => h('div', { class: 'wall' }));
  const title = h('b', {}), text = h('p', { 'aria-live': 'polite' }), n = h('small', {});
  const back = h('button', { class: 'btn ghost', onclick: () => go(-1) }, 'Back'), next = h('button', { class: 'btn', onclick: () => go(1) }, 'Next'), help = h('button', { class: 'btn ghost', onclick: () => doIt() }, 'Do it for me');
  const card = h('div', { class: 'tourcard', tabindex: '-1' }, h('span', { class: 'pface' }, sprite(portrait('wren'))), h('div', {}, h('small', { class: 'tag' }, 'Practice. Your own game is safe'), title, text), h('div', { class: 'tourbar' }, h('button', { class: 'link', onclick: () => end(false) }, 'Leave'), n, back, help, next));
  const el = h('div', { class: 'tour course', role: 'dialog', 'aria-label': x.name }, ...walls, hole, card);
  const isMet = (): boolean => { const d = x.steps[i].do; return typeof d === 'string' ? !!find(d) : !!d && d(app.s, was); };
  /** Opens the screen this step is about. */
  const bring = (): void => { const on = x.steps[i].on; if (on === 'sheet') { if (app.waiting) app.closeModal(); } else { app.clear(); if (app.tab !== on) app.go(on, true); } };
  const end = (all: boolean): void => {
    window.removeEventListener('keydown', keys, true);
    cancelAnimationFrame(raf);
    clearInterval(helping);
    app.snd.hush();
    el.remove();
    aside(false);
    leave = null;
    app.giveBack();
    if (all) finished(app, x); else toast('Your own game is back, just as you left it');
  };
  function go(d: number): void {
    clearInterval(helping);
    if (i + d >= x.steps.length) return end(true);
    if (i + d < 0) return;
    i += d;
    const p = x.steps[i];
    p.set?.(app.s);
    if (p.set) app.refresh();
    if (p.on !== 'sheet' || !find(p.at)) bring();
    was = JSON.parse(JSON.stringify(app.s)) as State;
    start = performance.now(); seen = met = 0;
    if (d > 0 || !p.do) app.snd.tap();
    title.textContent = p.title; text.textContent = p.text; n.textContent = `${i + 1} of ${x.steps.length}`;
    // Going back is for reading again. What you have done stays done.
    toggle(back, 'none', !!p.do || i === 0 || !!x.steps[i - 1].do || (x.steps[i - 1].on === 'sheet') !== (p.on === 'sheet'));
    toggle(help, 'none', !p.do); toggle(next, 'none', !!p.do); toggle(el, 'try', !!p.do); toggle(el, 'yes', false);
    next.textContent = i === x.steps.length - 1 ? 'Got it' : 'Next';
    show(p.at, card);
    app.snd.say('wren', p.text);
    card.focus({ preventScroll: true });
  }
  function doIt(): void {
    clearInterval(helping);
    const p = x.steps[i], once = (): void => { const at = find(p.tap ?? p.at); if (at && !met) press(at); };
    once();
    // Some things take more than one press. Never for ever.
    let k = 0;
    if (typeof p.do === 'function') helping = window.setInterval(() => { if (met) clearInterval(helping); else if (++k > 12) go(1); else once(); }, 420);
  }
  const frame = (): void => {
    raf = requestAnimationFrame(frame);
    const now = performance.now(), p = x.steps[i];
    // Done: from here on the light stays where it is and catches every tap, so that a finger that taps twice does not do the next thing before it is explained.
    if (p.do && !met && isMet()) { met = now; clearInterval(helping); toggle(el, 'yes', true); }
    const at = find(p.at);
    if (at && !seen) { seen = now; show(p.at, card); }
    if (!met || at) put(hole, card, at, walls);
    // Something is still happening, like a rift that opens: let people watch it.
    const busy = !at && !!document.querySelector('.modal.rift .hurry');
    if (busy) start = now;
    toggle(el, 'wait', !at && (!!met || now - start < LATE));
    if (now - told < 90) return;
    told = now;
    if (met && now - met > FLASH) return go(1);
    // Somebody closed the page this is about, or it never came: open it again, and in the end walk on. Nobody gets stuck.
    if (at || met) { if (at) start = now; } else if (now - start > GONE) go(1); else if (now - start > LATE && p.on !== 'sheet') bring();
  };
  // The explaining can be read on with Enter and the arrows. What you have to do yourself, you do yourself.
  const keys = (ev: KeyboardEvent): void => {
    const b = ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight' ? next : ev.key === 'ArrowLeft' ? back : null, at = document.activeElement;
    if (!b || (ev.key !== 'ArrowLeft' && at !== next && at?.matches('.tourbar button:focus-visible'))) return;
    ev.stopImmediatePropagation();
    ev.preventDefault();
    if (!ev.repeat && !b.classList.contains('none')) b.click();
  };
  window.addEventListener('keydown', keys, true);
  leave = () => end(false);
  aside(true);
  document.body.append(el);
  go(1);
  frame();
}

function finished(app: App, x: Chapter): void {
  const all = study(app.s, x.id), next = nextChapter(app.s);
  app.refresh();
  app.persist();
  app.snd.fanfare(all);
  app.openModal(app.sheet('lessondone', h('div', { class: 'bigcharm' }, icon(x.icon)), h('h2', {}, all ? 'Now you know it all' : x.name), h('p', {}, x.learned), all ? h('p', { class: 'keyline' }, icon('key'), `${COURSE_PRIZE.keys} rift key and ${COURSE_PRIZE.insight} insight`) : null,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': !next, onclick: () => app.closeModal() }, 'Back to my game'), next ? h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); chapter(app, next.id); } }, `Next: ${next.name}`) : null),
    h('button', { class: 'link', onclick: () => fullSheet(app) }, 'All chapters')));
  app.snd.say('wren', x.learned);
}
/** The table of contents. Everything can be done again, in any order. */
export function fullSheet(app: App): void {
  const s = app.s, n = chapters(s), next = nextChapter(s), y = learned(s);
  if (!s.seen.includes('full')) { s.seen.push('full'); app.persist(); }
  app.snd.tap();
  const row = (ic: string, name: string, text: string, done: boolean, act: () => void): HTMLElement => h('button', { class: `lesson1 ${done ? 'done' : ''}`, onclick: act }, icon(ic), h('span', {}, h('b', {}, name), h('small', {}, text)), icon(done ? 'check' : 'play'));
  const begin = (id: string): void => { app.closeModal(); chapter(app, id); };
  app.openModal(app.sheet('practice full', h('h2', {}, 'The full tutorial'), h('p', { class: 'note' }, 'Everything in the game, in small chapters of a minute or two. You do it all yourself, in a practice game from Wren. Your own game waits and nothing in it changes.'),
    h('div', { class: 'gbar big' }, h('i', { style: `transform:scaleX(${n / COURSE.length})` })), h('p', { class: 'note' }, next ? `${n} of ${COURSE.length} chapters done. All of them: ${COURSE_PRIZE.keys} rift key and ${COURSE_PRIZE.insight} insight.` : 'All chapters done. Come back whenever you like.'),
    next ? h('button', { class: 'btn wide', 'data-go': true, onclick: () => begin(next.id) }, n ? `Go on: ${next.name}` : 'Start at the beginning') : null,
    ...COURSE.map((x) => row(x.icon, x.name, x.text, studied(s, x.id), () => begin(x.id))),
    row('swords', 'Fighting', `Wren’s yard: ${y} of ${LESSONS.length} exercises done`, y === LESSONS.length, () => practiceSheet(app)),
    h('button', { class: 'btn ghost', onclick: () => howto(app) }, 'Back'), h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Close')));
}
