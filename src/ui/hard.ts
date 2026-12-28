import * as A from '../core/actions';
import { HARD, MOONS_PER_KEY, moons, TWISTS } from '../core/hard';
import { h, icon, said } from './dom';
import { REGALIA } from '../core/regalia';
import type { App } from './app';

/** The set of regalia that moons are for. */
const SET = REGALIA.find((x) => x.id === 'moonlit')!;
export const NEED = SET.earn!.need;
/** What else holds on this stage, in a line each: the moon, and how much of your team counts. */
export function hardNotes(app: App, stage: number): [icon: string, text: string][] {
  const s = app.s, n = moons(s.stars), left = NEED - n;
  if (stage < HARD.from) return [];
  if (s.calm) return [['leaf', 'You fight calmly: no rule here, wider rings, and no moon to win.']];
  if (A.hasMoon(s, stage)) return [['moon', 'You have the moon of this stage. All your strength counts, and Auto may fight here.']];
  const out: [string, string][] = [['moon', `A first win leaves a moon here${left > 0 ? `: ${n} of ${NEED} for the ${SET.name} regalia` : ''}. ${MOONS_PER_KEY} moons bring a rift key.`]];
  if (A.heldBack(s, app.st, stage)) out.push(['weight', `Until then your team counts as level ${A.limitOf(stage, A.triesAt(s, stage)).lv} at most. Every try that fails raises that a little.`]);
  return out;
}
/** For whoever wants less of a fight. It costs a moon, and nothing else. */
export function calmRow(app: App, again: () => void): HTMLElement {
  const s = app.s;
  return h('button', { class: `vowrow calmrow ${s.calm ? 'on' : ''}`, role: 'switch', 'aria-checked': String(s.calm), onclick: () => { setCalm(app, !s.calm); again(); } }, icon('leaf'),
    h('span', {}, h('b', {}, 'Calm'), h('small', {}, s.calm ? said('On, for every stage. Tap to turn it off') : 'No rules, no scratches, wider rings. Less pay, no moons')), h('i', { class: 'knob' }));
}
export function setCalm(app: App, on: boolean): void { app.s.calm = on; app.snd.tap(); app.persist(); app.refresh(); }
/** Said once: to whoever gets to the first stage with a rule, and to whoever was further than that before every stage had one. */
export function ruleSheet(app: App, old: boolean): void {
  app.openModal(app.sheet('hardsheet', h('div', { class: 'bigcharm' }, icon('swords')), h('h2', {}, old ? 'The road fights back' : 'Every stage has a rule now'),
    h('p', {}, old ? 'What was called Hard is now simply how the road is, for everybody.' : `From stage ${HARD.from} on, no two stages are quite the same.`),
    h('ul', { class: 'why' }, h('li', {}, icon(TWISTS[0].icon), h('span', {}, 'Every stage has a rule of its own. You read it before the fight.')), h('li', {}, icon('heart-pulse'), h('span', {}, 'A scratch gets past every Perfect. It never ends anybody, but it adds up: heal, shield, or take turns in front.')), h('li', {}, icon('gift'), h('span', {}, `Every win pays ${Math.round((HARD.pay - 1) * 100)}% more, and a first win leaves a moon: ${MOONS_PER_KEY} are a rift key, ${NEED} are a set of regalia.`)),
      old ? h('li', {}, icon('moon'), h('span', {}, 'Stages you won before can be won again for their moon, as if they were new. After that Auto may fight there.')) : null),
    h('p', { class: 'note' }, said('Too much for today? Tap the magnifying glass next to Fight and choose Calm. The story and every creature are there as well.')),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.go('road'); } }, 'Good to know')));
}
export function sayRules(app: App, old = false): void {
  if (app.s.seen.includes('rules') || app.s.best < HARD.from - 1 || app.practising) return;
  app.s.seen.push('rules');
  // Whoever has just been playing on Hard knows all of this, except that it is no longer a choice.
  app.later(() => ruleSheet(app, old));
}
/** On the page of a first win of a stage with a rule. */
export function moonRow(app: App, fresh: boolean): HTMLElement | null {
  const n = moons(app.s.stars), left = NEED - n;
  if (!fresh) return null;
  return h('p', { class: 'moonline' }, icon('moon'), h('span', {}, h('b', {}, n === 1 ? 'Your first moon' : `Moon ${n}`), h('small', {}, left > 0 ? `${left} more for the ${SET.name} regalia` : left === 0 ? `The ${SET.name} regalia are yours. Dress somebody on their page.` : n % MOONS_PER_KEY ? `${MOONS_PER_KEY - (n % MOONS_PER_KEY)} more for a rift key` : 'And a rift key with it')));
}
