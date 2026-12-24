import { SP } from '../core/data';
import * as W from '../core/weekly';
import { movesOf } from '../core/fight';
import { h, icon, sprite, toast } from './dom';
import { frames } from './creatures';
import { glyph } from './panels';
import type { App } from './app';

/** The Long Watch: pick three of six, then hold out as long as you can. */
export function watchSheet(app: App, team: string[] = []): void {
  const s = app.s;
  W.sync(s, Date.now());
  const n = s.week.n, t = W.twistOf(n), six = W.lent(n), full = team.length === 3;
  const draw = (x: string[]): void => { app.snd.tap(); watchSheet(app, x); };
  app.openModal(app.sheet('watch', h('h2', {}, 'The Long Watch'), h('p', { class: 'note' }, 'Three borrowed creatures, wave after wave, until you fall. The same for everyone this week. Try as often as you like, your best run counts.'),
    h('div', { class: 'twist' }, icon('moon'), h('b', {}, t.name), h('span', {}, t.text)),
    h('h3', {}, full ? 'Your three' : `Choose ${3 - team.length} more`),
    h('div', { class: 'choose six' }, ...six.map((id) => { const on = team.includes(id), sp = SP[id]; return h('button', { class: on ? 'on' : '', 'aria-pressed': on ? 'true' : 'false', onclick: () => draw(on ? team.filter((q) => q !== id) : full ? [...team.slice(1), id] : [...team, id]) }, glyph(sp.el), sprite(frames(id, 2, 'own')[0]), h('b', {}, sp.name), h('small', {}, sp.role)); })),
    team.length ? h('p', { class: 'note' }, team.map((id) => `${SP[id].name}: ${movesOf(W.WATCH_LV, id, [0, 0, 0, 0]).map((m) => m.name).join(', ')}`).join('. ')) : null,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Back'), h('button', { class: `btn ${full ? '' : 'ghost'}`, 'data-go': true, onclick: () => { if (!full) { app.snd.deny(); toast('Choose three creatures'); return; } app.closeModal(); app.fightWatch(team); } }, 'Begin')),
    h('div', { class: 'prizes' }, ...W.PRIZES.map((p, i) => h('div', { class: i < s.week.got ? 'on' : '' }, icon(i < s.week.got ? 'check' : 'gift'), h('b', {}, `${p.at} waves`), h('small', {}, p.text)))),
    h('p', { class: 'note' }, `${s.week.best ? `This week: ${s.week.best} waves. ` : ''}${s.week.top ? `Best ever: ${s.week.top}. ` : ''}A new watch starts every Monday with the same prizes.`)));
}
