import { SP } from '../core/data';
import { callOf, echoOf } from '../core/ticks';
import type { App } from './app';
import { h } from './dom';
import { face } from './panels';

export function listen(app: App, id: string, done: () => void): void {
  if (!SP[id] || !app.s.owned[id]) return done();
  const call = callOf(id), taps: number[] = [];
  const status = h('p', { 'aria-live': 'polite' }), dots = h('h2', { 'aria-hidden': 'true' });
  let turn = 0;
  const show = (count: number): void => { dots.textContent = '● '.repeat(count) + '○ '.repeat(4 - count); };
  const again = (): void => {
    const mine = ++turn;
    taps.length = 0;
    show(0);
    status.textContent = 'Watch the four ticks, then tap them back.';
    tap.disabled = true;
    call.forEach((delay, i) => window.setTimeout(() => {
      if (mine !== turn || !el.isConnected) return;
      app.snd.tickVoice(1);
      show(i + 1);
      if (i === 3) { tap.disabled = false; status.textContent = 'Your turn. Start when you like.'; }
    }, delay + 340));
  };
  const tap = h('button', { class: 'btn', onclick: () => {
    if (taps.length === 4) taps.length = 0;
    taps.push(performance.now());
    show(taps.length);
    app.snd.tickVoice(1);
    if (taps.length !== 4) return;
    if (!echoOf(taps, call)) { status.textContent = 'A little closer. Try again, or just sit together.'; return; }
    status.textContent = SP[id].name + ' leans closer. The next tick comes from both of you.';
    const key = 'echo.' + id;
    if (!app.s.seen.includes(key)) { app.s.seen.push(key); app.persist(); }
    app.snd.tickVoice(0);
  } }, 'Tap');
  const el = app.sheet('listen', face(app, id), h('h2', {}, SP[id].name), dots, status, tap,
    h('button', { class: 'btn ghost', onclick: again }, 'Listen again'),
    h('button', { class: 'link', onclick: done }, 'Continue'));
  el.dataset.song = '';
  app.openModal(el);
  again();
}
