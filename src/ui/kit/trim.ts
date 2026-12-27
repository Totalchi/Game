import { freeInsight } from '../../core/actions';
import { levelOf } from '../../core/calc';
import { fmt } from '../../core/num';
import { h, setText, sprite, toggle } from '../dom';
import { portrait } from '../portraits';
import type { App } from '../app';
import type { Parts, Trim } from '../gear';

/** What hangs around the world on a big screen: who you are and what you have at the left, what to do next at the right. */
export function trim(app: App, { top, aims, nav }: Parts): Trim {
  const lvl = h('b', {}), xp = h('i', {}), pay = h('small', {});
  const you = h('button', { class: 'warden', 'aria-label': 'You, the Warden', onclick: () => app.go('skills') }, h('span', { class: 'mug' }, sprite(portrait('you'))), h('span', {}, lvl, h('span', { class: 'gbar' }, xp), pay));
  // What you own stays together. What helps you goes to the other side.
  top.prepend(you);
  aims.append(...top.querySelectorAll('.chip.sq'));
  nav.setAttribute('aria-label', 'Where to');
  let had = '';
  return {
    update: () => {
      const s = app.s, need = app.xpNeed(), free = freeInsight(s), now = `${s.lvl}|${Math.floor(s.xp)}|${free}`;
      if (now === had) return;
      had = now;
      setText(lvl, `Warden ${s.lvl}`);
      xp.style.transform = `scaleX(${Math.min(1, s.xp / need)})`;
      setText(pay, free > 0 && app.open('skills') ? `${free} insight to spend` : `${fmt(Math.max(0, need - s.xp))} xp to go`);
      toggle(you, 'can', free > 0 && app.open('skills'));
      toggle(document.body, 'loom', levelOf(s, 'loom') > 0);
    },
  };
}
