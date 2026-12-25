import * as A from '../core/actions';
import { SEAL, SEALS_PER_KEY, VOW, VOWS, VOW_MAX, seals, vowPay } from '../core/vows';
import { h, icon } from './dom';
import type { App } from './app';

const more = (app: App): string => `+${Math.round((vowPay(app.s.vow) - 1) * 100)}%`;
/** On the card of a stage: what you have sworn, and what it is worth. */
export function vowRow(app: App, stage: number, again: () => void): HTMLElement {
  const v = app.s.vow, sealed = !!((app.s.stars[stage - 1] ?? 0) & SEAL);
  return h('button', { class: `vowrow ${v.length ? 'on' : ''}`, onclick: () => { app.snd.tap(); vowSheet(app, again); } }, icon('scroll-text'), h('span', {}, h('b', {}, v.length ? v.map((k) => VOW[k].name).join(', ') : 'Vows'), h('small', {}, v.length ? `${more(app)} spoils${v.length < VOW_MAX ? '' : sealed ? '' : ', and a seal'}` : 'Make it harder yourself, and earn more')), sealed ? h('span', { class: 'seal', title: 'Won with three vows' }, icon('badge-check')) : icon('chevron-right'));
}
/** Which vows to take along. Nothing in the game ever asks for one. */
export function vowSheet(app: App, again: () => void = () => undefined): void {
  const s = app.s, n = seals(s.stars);
  app.openModal(app.sheet('vows', h('h2', {}, 'Vows'), h('p', { class: 'note' }, `Wardens used to swear something before a fight. You decide how hard it gets, up to ${VOW_MAX} vows at a time. You never need one.`),
    ...VOWS.map((x) => { const on = s.vow.includes(x.id), full = !on && s.vow.length >= VOW_MAX; return h('button', { class: `vow1 ${on ? 'on' : ''} ${full ? 'full' : ''}`, 'aria-pressed': String(on), onclick: () => { if (A.swear(s, x.id)) app.snd.buy(); else app.snd.deny(); app.persist(); vowSheet(app, again); } }, icon(x.icon), h('span', {}, h('b', {}, x.name), h('small', {}, x.text)), h('em', {}, `+${Math.round(x.pay * 100)}%`)); }),
    h('p', { class: 'vowsum' }, s.vow.length ? `${more(app)} essence, timber and stone. No Auto.` : 'No vows. Everything as usual.'),
    h('p', { class: 'note' }, `Win with ${VOW_MAX} vows and you leave a seal on that stage. Every ${SEALS_PER_KEY} seals give a rift key. You have ${n}.`),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.refresh(); again(); } }, 'Done')));
}
