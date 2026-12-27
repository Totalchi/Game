import { WHYS, letter, pack, report, type Answer, type Report } from '../core/journey';
import { h, icon, said, toast, toggle } from './dom';
import { copyText, installed } from './keep';
import { online, tellMakers } from './link';
import type { App } from './app';

/** The diary, for whoever wants to give it to the makers. It goes nowhere before somebody taps a button. */
export function reportSheet(app: App): void {
  const a: Answer = { mood: 0, why: -1, text: '' }, pick = (box: HTMLElement, el: HTMLElement): void => { for (const c of box.children) { toggle(c, 'on', c === el); c.setAttribute('aria-pressed', c === el ? 'true' : 'false'); } app.snd.tap(); show(); };
  const moods = h('div', { class: 'moods' }), whys = h('div', { class: 'whys' }), text = h('textarea', { rows: 3, maxlength: 500, 'aria-label': 'In your own words', placeholder: 'In your own words. Where did you stop, and why?' }), all = h('pre', {});
  const whole = (): Report => { a.text = text.value.trim(); return report(app.s, a, `${window.innerWidth}x${window.innerHeight}${installed() ? ' home screen' : ''}`); }, make = (): string => letter(whole());
  const show = (): void => { all.textContent = make(); };
  for (let i = 1; i <= 5; i++) { const b = h('button', { 'aria-pressed': 'false', 'aria-label': `${i} of 5`, onclick: () => { a.mood = i; [...moods.children].forEach((c, k) => { toggle(c, 'on', k < i); c.setAttribute('aria-pressed', k === i - 1 ? 'true' : 'false'); }); app.snd.tap(); show(); } }, icon('star')); moods.append(b); }
  WHYS.forEach((w, i) => { const b = h('button', { 'aria-pressed': 'false', onclick: () => { a.why = i; pick(whys, b); } }, w); whys.append(b); });
  text.addEventListener('input', show);
  app.persist();
  show();
  const share = typeof navigator.share === 'function', copy = (): void => { void copyText(make()).then((ok) => toast(ok ? 'Copied. Paste it in a message' : 'Select the text below and copy it', ok ? 'gold' : 'bad')); };
  // With a server it can go straight to the makers, without it you paste it in a message.
  const send = online ? h('button', { class: 'btn' }, icon('share'), 'Send to the makers') : null;
  send?.addEventListener('click', () => {
    send.setAttribute('disabled', '');
    void tellMakers(pack(whole())).then((ok) => { if (ok) { app.snd.buy(); send.replaceWith(h('p', { class: 'good' }, 'It is with us. Thank you!')); } else { send.removeAttribute('disabled'); toast('That did not arrive. Try again, or copy it', 'bad'); } });
  });
  app.openModal(app.sheet('report', h('h2', {}, 'How did it go?'), h('p', {}, online ? 'It shows us where people get stuck. Please leave out names and addresses.' : 'Send this to whoever gave you the game. It shows where people get stuck.'), h('h3', {}, 'How much fun was it?'), moods, h('h3', {}, 'What nearly made you stop?'), whys, text, send,
    h('div', { class: 'two' }, h('button', { class: `btn ${share || online ? 'ghost' : ''}`, onclick: copy }, icon('clipboard-copy'), 'Copy'), share ? h('button', { class: `btn ${online ? 'ghost' : ''}`, onclick: () => { navigator.share({ text: make() }).catch(() => undefined); } }, icon('share'), online ? 'Share' : 'Send') : null),
    h('details', {}, h('summary', {}, 'What is in it'), h('p', { class: 'note' }, said('When you played, how far you came, where you got stuck and what you filled in here. No name. It goes nowhere until you tap a button.')), all),
    h('button', { class: 'link', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
