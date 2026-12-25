import { WHYS, letter, report, type Answer } from '../core/journey';
import { h, icon, toast, toggle } from './dom';
import { copyText, installed } from './keep';
import type { App } from './app';

/** The diary, for whoever wants to give it to the makers. The game sends nothing itself. */
export function reportSheet(app: App): void {
  const a: Answer = { mood: 0, why: -1, text: '' }, pick = (box: HTMLElement, el: HTMLElement): void => { for (const c of box.children) { toggle(c, 'on', c === el); c.setAttribute('aria-pressed', c === el ? 'true' : 'false'); } app.snd.tap(); show(); };
  const moods = h('div', { class: 'moods' }), whys = h('div', { class: 'whys' }), text = h('textarea', { rows: 3, maxlength: 500, 'aria-label': 'In your own words', placeholder: 'In your own words. Where did you stop, and why?' }), all = h('pre', {});
  const make = (): string => { a.text = text.value.trim(); return letter(report(app.s, a, `${window.innerWidth}x${window.innerHeight}${installed() ? ' home screen' : ''}`)); };
  const show = (): void => { all.textContent = make(); };
  for (let i = 1; i <= 5; i++) { const b = h('button', { 'aria-pressed': 'false', 'aria-label': `${i} of 5`, onclick: () => { a.mood = i; [...moods.children].forEach((c, k) => { toggle(c, 'on', k < i); c.setAttribute('aria-pressed', k === i - 1 ? 'true' : 'false'); }); app.snd.tap(); show(); } }, icon('star')); moods.append(b); }
  WHYS.forEach((w, i) => { const b = h('button', { 'aria-pressed': 'false', onclick: () => { a.why = i; pick(whys, b); } }, w); whys.append(b); });
  text.addEventListener('input', show);
  app.persist();
  show();
  const share = typeof navigator.share === 'function', copy = (): void => { void copyText(make()).then((ok) => toast(ok ? 'Copied. Paste it in a message' : 'Select the text below and copy it', ok ? 'gold' : 'bad')); };
  app.openModal(app.sheet('report', h('h2', {}, 'How did it go?'), h('p', {}, 'Send this to whoever gave you the game. It shows where people get stuck.'), h('h3', {}, 'How much fun was it?'), moods, h('h3', {}, 'What nearly made you stop?'), whys, text,
    h('div', { class: 'two' }, h('button', { class: `btn ${share ? 'ghost' : ''}`, onclick: copy }, icon('clipboard-copy'), 'Copy'), share ? h('button', { class: 'btn', onclick: () => { navigator.share({ text: make() }).catch(() => undefined); } }, icon('share'), 'Send') : null),
    h('details', {}, h('summary', {}, 'What is in it'), h('p', { class: 'note' }, 'When you played, how far you came, where you got stuck and what you filled in here. No name, and the game sends nothing by itself.'), all),
    h('button', { class: 'link', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
