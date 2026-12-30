import { SP } from '../core/data';
import * as A from '../core/actions';
import { KEEP, KNOWN, LAMPS, LAMP_NAMES, OLD, OLD_DAYS, lampsLit, namesTold, type OldDay } from '../core/olddays';
import { keepRoom } from '../core/state';
import { h, icon, sprite, toast, toggle } from './dom';
import { still } from './creatures';
import { portrait } from './portraits';
import { speakLine } from './reader';
import { DAYS } from './film/days';
import { known, picture } from './film/play';
import { storybook } from './story';
import type { App } from './app';

/** The old days: what you can live through again, and what you brought back from there. */
export function oldPage(app: App, again: () => void): (Node | null)[] {
  const s = app.s, open = OLD_DAYS.filter((x) => s.best >= x.at), next = OLD_DAYS[open.length];
  const card = (x: OldDay): HTMLElement => {
    const won = s.old.includes(x.id);
    return h('section', { class: `oldday ${won ? 'won' : ''}` }, h('div', { class: 'oldpic' }, picture(DAYS[x.id], app.shakeOn, known(app)), h('b', {}, x.name)), h('p', {}, x.rule),
      h('div', { class: 'lent' }, ...x.team.map((id) => h('span', { title: SP[id].name }, sprite(still(id, 1, 'own'))))),
      h('div', { class: 'two' }, won ? h('button', { class: 'btn ghost', onclick: () => { app.closeModal(); app.speak(x.before, () => app.speak(x.after, () => storybook(app, undefined, 'old'), true, undefined, `${x.id}1`), false, undefined, `${x.id}0`); } }, icon('book-open'), 'Hear it') : null,
        h('button', { class: `btn ${won ? 'ghost' : ''}`, onclick: () => { app.closeModal(); app.fightOld(x.id); } }, icon('swords'), won ? 'Play again' : 'Live through it')),
      won ? keepRow(app, x.keep.id, again) : h('small', { class: 'gain' }, `Leaves you a keepsake: ${x.keep.name}`));
  };
  return [h('p', { class: 'note' }, 'Memories you can play, with borrowed creatures. Everyone has the same fight, so only how you fight counts.'),
    !s.seen.includes(KNOWN) && open.length > 1 ? h('p', { class: 'note' }, 'Some words were burned out of the page. Perhaps you will be able to read them one day.') : null,
    ...open.slice().reverse().map(card), next ? h('p', { class: 'note' }, `The next memory comes back after stage ${next.at}.`) : null];
}
/** One keepsake: what it gives, what it asks, and whether it comes along. */
export function keepRow(app: App, id: string, again: () => void): HTMLElement {
  const s = app.s, k = KEEP[id], on = s.keep.includes(id);
  return h('button', { class: `keep ${on ? 'on' : ''}`, 'aria-pressed': String(on), onclick: () => {
    if (!A.carry(s, id)) { app.snd.deny(); toast('Your team is fixed until you return from the Descent'); return; }
    app.snd.buy();
    app.refresh();
    app.persist();
    again();
  } }, icon(k.icon), h('span', {}, h('b', {}, k.name), h('span', { class: 'plusline' }, k.text), h('span', { class: 'minusline' }, k.cost)), h('em', {}, on ? 'With you' : 'Take along'));
}
export const owned = (app: App): string[] => OLD_DAYS.filter((x) => app.s.old.includes(x.id)).map((x) => x.keep.id);
/** Everything you brought back, to choose from before a fight. */
export function keepSheet(app: App): void {
  const s = app.s, room = keepRoom(s);
  app.snd.tap();
  app.openModal(app.sheet('keeps', h('h2', {}, 'Keepsakes'), h('p', { class: 'note' }, `Each of them asks for another way to fight. You can carry ${room === 1 ? 'one' : 'two'}${room === 1 ? ', and two after stage 90' : ''}. Change them whenever you like.`),
    ...owned(app).map((id) => keepRow(app, id, () => keepSheet(app))), h('button', { class: 'btn ghost', onclick: () => storybook(app, undefined, 'old') }, 'The old days'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Done')));
}
/** What a memory leaves behind. */
export function keepsake(app: App, id: string): void {
  const x = OLD[id], s = app.s;
  app.snd.fanfare(true);
  const draw = (): void => app.openModal(app.sheet('keepsake', h('div', { class: 'bigcharm' }, icon(x.keep.icon)), h('h2', {}, x.keep.name), h('p', { class: 'plusline' }, x.keep.text), h('p', { class: 'minusline' }, x.keep.cost),
    h('p', { class: 'note' }, s.keep.includes(x.keep.id) ? 'It goes with your team from now on. You can change keepsakes under Creatures.' : 'You are already carrying another one. Change them under Creatures, or here.'),
    s.keep.includes(x.keep.id) ? null : h('button', { class: 'btn ghost', onclick: () => { A.carry(s, x.keep.id); app.snd.buy(); app.refresh(); app.persist(); draw(); } }, 'Carry this one instead'),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Keep it')));
  draw();
}

// ---------------------------------------------------------------- the round
const W = 176, H = 104;
/** Candlewick at night: one point of light for every star you earned. */
function street(lit: number): HTMLCanvasElement {
  const cv = h('canvas', { class: 'street', width: W, height: H, role: 'img', 'aria-label': `${lit} of ${LAMPS} lamps are lit` }), g = cv.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#150b26'); sky.addColorStop(1, '#3a1d3c');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#6f5a86' : '#cdbfe0'; g.fillRect((i * 67) % W, (i * 29) % 22, 1, 1); }
  let n = 0;
  const glow: [number, number, boolean][] = [];
  for (let row = 0; row < 7; row++) {
    const y = 34 + row * 11, k = 8 + (row % 2);
    for (let i = 0; i < k; i++) {
      const w = W / k, x = i * w, top = y - 9 - ((i * 5 + row * 3) % 5);
      g.fillStyle = ['#23142e', '#2a1834', '#301b38', '#37203c', '#3e2440', '#452845', '#4c2c49'][row];
      g.fillRect(Math.round(x), top + 4, Math.ceil(w) - 1, 14); g.beginPath(); g.moveTo(x - 1, top + 5); g.lineTo(x + w / 2, top - 2); g.lineTo(x + w, top + 5); g.fill();
      for (let q = 0; q < 7 && n < LAMPS; q++, n++) glow.push([Math.round(x + 2 + (q % 4) * ((w - 4) / 3.4)), y + (q > 3 ? 3 : -1), n < lit]);
    }
  }
  // Spread over the town, instead of street by street.
  const order = glow.map((_, i) => i).sort((a, b) => ((a * 7919) % 997) - ((b * 7919) % 997));
  order.forEach((i, k) => { const [x, y] = glow[i], on = k < Math.round((lit / LAMPS) * glow.length); if (on) { g.fillStyle = 'rgba(255,176,70,.2)'; g.fillRect(x - 1, y - 1, 3, 3); } g.fillStyle = on ? '#ffd873' : '#17091d'; g.fillRect(x, y, 1, 1); });
  return cv;
}
/** Whose lamps you have lit. There is no reward for this. */
export function lampPage(app: App): (Node | null)[] {
  const s = app.s, lit = lampsLit(A.totalStars(s)), told = namesTold(A.totalStars(s));
  const names = Array.from({ length: told }, (_, i) => told - 1 - i).map((i) => {
    const text = LAMP_NAMES[i], fresh = !s.seen.includes(`n4${i}`);
    const el = h('button', { class: 'lampname', onclick: () => { if (!s.seen.includes(`n4${i}`)) { s.seen.push(`n4${i}`); app.persist(); } toggle(el, 'dot', false); speakLine(app, { who: 'edda', text }); el.animate([{ background: '#6b4a2c' }, { background: '#35203d' }], { duration: 900 }); } }, icon('lamp'), h('span', {}, text));
    toggle(el, 'dot', fresh);
    return el;
  });
  return [street(lit), h('p', { class: 'lampcount' }, h('b', {}, String(lit)), ` of ${LAMPS} lamps are lit`), h('p', { class: 'note' }, 'Every star you earn on the road lights one. Edda tells you who it was for. There is no reward for this.'),
    h('div', { class: 'edda1' }, h('span', { class: 'pface' }, sprite(portrait('edda'))), h('p', {}, told ? `She has told you ${told} of the names.` : 'She has not told you anybody’s name yet.')), ...names];
}
