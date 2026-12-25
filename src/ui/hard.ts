import * as A from '../core/actions';
import { HARD, MOON, MOONS_PER_KEY, moons, TWISTS, type TwistId } from '../core/hard';
import { h, icon } from './dom';
import { REGALIA } from '../core/regalia';
import { twistBox } from './battle';
import type { App } from './app';

const PAY = `${Math.round((HARD.pay - 1) * 100)}%`;
/** The set of regalia that moons are for. */
const SET = REGALIA.find((x) => x.id === 'moonlit')!;
export const NEED = SET.earn!.need;
/** Normal or Hard, on top of the card of a stage. It stays where you put it. */
export function modes(app: App, again: () => void): HTMLElement {
  const s = app.s, side = (on: boolean, name: string, ic: string): HTMLElement => h('button', { class: `mode ${s.hard === on ? 'on' : ''}`, 'aria-pressed': String(s.hard === on), onclick: () => { if (s.hard === on) return; s.hard = on; app.snd[on ? 'surge' : 'tap'](); app.persist(); again(); if (on) introduce(app); } }, icon(ic), name);
  return h('div', { class: 'modes', role: 'group', 'aria-label': 'How hard' }, side(false, 'Normal', 'sunrise'), side(true, 'Hard', 'moon'));
}
/** What Hard means here: its rule, what it pays, and how far you are. */
export function hardRow(app: App, stage: number, twists: readonly TwistId[]): HTMLElement {
  const s = app.s, won = !!((s.stars[stage - 1] ?? 0) & MOON), n = moons(s.stars), top = A.limitOf(stage).lv, over = A.heldBack(s, app.st, stage);
  const key = MOONS_PER_KEY - (n % MOONS_PER_KEY);
  return h('div', { class: 'hardbox' }, ...twists.map(twistBox),
    h('p', {}, icon('timer'), h('span', {}, `Sharper timing, no Auto${over ? `, and your team counts as level ${top}` : ''}.`)),
    h('p', { class: 'pays' }, icon('moon'), h('span', {}, won ? `You have this moon. Every win still pays ${PAY} more.` : `First win: a moon${key === 1 ? ', a rift key' : ''} and the pay of a new stage.`)),
    h('small', {}, `${n < NEED ? `${n} of ${NEED} moons for the ${SET.name} regalia` : `${n} moons`}. ${key === 1 ? 'The next one brings a rift key.' : `${key} more for a rift key.`}`));
}
/** Said once, when it opens or when somebody finds it. */
export function hardSheet(app: App): void {
  app.openModal(app.sheet('hardsheet', h('div', { class: 'bigcharm' }, icon('moon')), h('h2', {}, 'Too easy? Try Hard'),
    h('p', {}, 'From now on you choose on every stage: Normal or Hard.'),
    h('ul', { class: 'why' }, h('li', {}, icon(TWISTS[0].icon), h('span', {}, 'Every stage gets a rule of its own.')), h('li', {}, icon('timer'), h('span', {}, 'The rings ask for sharper timing.')), h('li', {}, icon('gift'), h('span', {}, `A first win leaves a moon on the stage. ${MOONS_PER_KEY} moons are a rift key, ${NEED} are a set of regalia.`))),
    h('p', { class: 'note' }, 'You never need it. The road, the story and every creature are there on Normal too.'),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.go('road'); } }, 'Good to know')));
}
function introduce(app: App): void {
  if (app.s.seen.includes('hard')) return;
  app.s.seen.push('hard');
  app.later(() => hardSheet(app));
}
/** After a win, once, when there is something to choose for the first time. */
export function offerHard(app: App): void {
  if (app.s.best >= HARD.from) introduce(app);
}
/** On the page of a win on Hard. */
export function moonRow(app: App, fresh: boolean): HTMLElement | null {
  const n = moons(app.s.stars), left = NEED - n;
  if (!fresh) return null;
  return h('p', { class: 'moonline' }, icon('moon'), h('span', {}, h('b', {}, n === 1 ? 'Your first moon' : `Moon ${n}`), h('small', {}, left > 0 ? `${left} more for the ${SET.name} regalia` : left === 0 ? `The ${SET.name} regalia are yours. Dress somebody on their page.` : n % MOONS_PER_KEY ? `${MOONS_PER_KEY - (n % MOONS_PER_KEY)} more for a rift key` : 'And a rift key with it')));
}
