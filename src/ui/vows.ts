import * as A from '../core/actions';
import { OATH, OATHS, SEAL, SEALS_PER_KEY, VOW, VOWS, VOW_MAX, oathPay, seals, vowPay } from '../core/vows';
import { h, icon } from './dom';
import type { App } from './app';

const pct = (k: number): string => `+${Math.round((k - 1) * 100)}%`, more = (app: App): string => pct(vowPay(app.s.vow));
/** One vow to swear or to take back. */
const line = (x: { name: string; icon: string; text: string; pay: number }, on: boolean, full: boolean, act: () => void): HTMLElement => h('button', { class: `vow1 ${on ? 'on' : ''} ${full ? 'full' : ''}`, 'aria-pressed': String(on), onclick: act }, icon(x.icon), h('span', {}, h('b', {}, x.name), h('small', {}, x.text)), h('em', {}, pct(1 + x.pay)));
/** On the card of a stage: what you have sworn, and what it is worth. */
export function vowRow(app: App, stage: number, again: () => void): HTMLElement {
  const v = app.s.vow, sealed = !!((app.s.stars[stage - 1] ?? 0) & SEAL);
  return h('button', { class: `vowrow ${v.length ? 'on' : ''}`, onclick: () => { app.snd.tap(); vowSheet(app, again); } }, icon('scroll-text'), h('span', {}, h('b', {}, v.length ? v.map((k) => VOW[k].name).join(', ') : 'Vows'), h('small', {}, v.length ? `${more(app)} spoils${v.length < VOW_MAX ? '' : sealed ? '' : ', and a seal'}` : 'Make it harder yourself, and earn more')), sealed ? h('span', { class: 'seal', title: 'Won with three vows' }, icon('badge-check')) : icon('chevron-right'));
}
/** Which vows to take along. Nothing in the game ever asks for one. */
export function vowSheet(app: App, again: () => void = () => undefined): void {
  const s = app.s, n = seals(s.stars, s.sealed);
  app.openModal(app.sheet('vows', h('h2', {}, 'Vows'), h('p', { class: 'note' }, `Wardens used to swear something before a fight. You decide how hard it gets, up to ${VOW_MAX} vows at a time. You never need one.`),
    ...VOWS.map((x) => { const on = s.vow.includes(x.id); return line(x, on, !on && s.vow.length >= VOW_MAX, () => { if (A.swear(s, x.id)) app.snd.buy(); else app.snd.deny(); app.persist(); vowSheet(app, again); }); }),
    h('p', { class: 'vowsum' }, s.vow.length ? `${more(app)} essence, timber and stone. No Auto.` : 'No vows. Everything as usual.'),
    h('p', { class: 'note' }, `Win with ${VOW_MAX} vows and you leave a seal on that stage. Every ${SEALS_PER_KEY} seals give a rift key. You have ${n}.`),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.refresh(); again(); } }, 'Done')));
}
/** The same before you hold the gate, for whoever has held it before. */
export function oathRow(app: App, again: () => void): HTMLElement {
  const v = app.s.oath, all = v.length === OATHS.length;
  return h('button', { class: `vowrow ${v.length ? 'on' : ''}`, onclick: () => { app.snd.tap(); oathSheet(app, again); } }, icon('scroll-text'), h('span', {}, h('b', {}, all ? 'All four vows' : v.length ? v.map((k) => OATH[k].name).join(', ') : 'Vows at the gate'), h('small', {}, v.length ? `${pct(oathPay(v))} essence${all ? ', and a seal' : ''}` : 'Make it harder, and earn more')), icon('chevron-right'));
}
function oathSheet(app: App, again: () => void): void {
  const s = app.s;
  app.openModal(app.sheet('vows', h('h2', {}, 'Vows at the gate'), h('p', { class: 'note' }, 'For when the gate has become easy. You never need one.'),
    ...OATHS.map((x) => line(x, s.oath.includes(x.id), false, () => { if (A.swearGate(s, x.id)) app.snd.buy(); app.persist(); oathSheet(app, again); })),
    h('p', { class: 'vowsum' }, s.oath.length ? `${pct(oathPay(s.oath))} essence, if you hold it.` : 'No vows. Everything as usual.'),
    h('p', { class: 'note' }, `Hold it with all four and you leave a seal at the gate. Every ${SEALS_PER_KEY} seals give a rift key. You have ${seals(s.stars, s.sealed)}.`),
    h('button', { class: 'btn', 'data-go': true, onclick: () => again() }, 'Done')));
}
