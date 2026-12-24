import { bossOf, CHARM, CHARMS, REGIONS, RARITIES, RARITY, SP, STORY, WHO, type Line, type Who } from '../core/data';
import * as A from '../core/actions';
import { BREWS, BREW_FIGHTS, ENDING, MEMORY, PEOPLE, endTalk, talkOf } from '../core/tale';
import { formOf, skinOf } from '../core/calc';
import { fmt } from '../core/num';
import { h, icon, sprite, toast } from './dom';
import { still } from './creatures';
import { portrait } from './portraits';
import { creatureSheet, face, modText } from './panels';
import { diceSheet } from './dice';
import { ledger } from './ledger';
import { wares } from './wayside';
import type { App } from './app';

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** Walk up to someone: first whatever is new, otherwise what they can do for you. */
export function visit(app: App, who: Who): void {
  const s = app.s, x = talkOf(s, who);
  if (!x) return personSheet(app, who);
  app.speak(x.lines, () => {
    if (!endTalk(s, x)) return;
    const g = [x.gift?.keys && `${x.gift.keys} rift key${x.gift.keys > 1 ? 's' : ''}`, x.gift?.insight && `${x.gift.insight} insight`].filter(Boolean);
    if (g.length) { app.snd.fanfare(); toast(`${WHO[who]} gave you ${g.join(' and ')}`, 'gold'); }
    app.refresh();
    if (x.id === 'cj6') personSheet(app, who);
  });
}
function personSheet(app: App, who: Who): void {
  const p = PEOPLE.find((x) => x.id === who)!, line = pick(p.idle);
  const close = h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close');
  const kids = who === 'jory' ? [h('button', { class: 'btn', 'data-go': true, onclick: () => diceSheet(app) }, app.s.dice.left || app.s.dice.on ? 'Play' : 'See the dice')] : who === 'rook' ? recast(app) : who === 'ilse' ? brews(app) : who === 'quill' ? wares(app, () => personSheet(app, 'quill')) : who === 'pim' ? [h('button', { class: 'btn', onclick: () => ledger(app) }, 'Open Pim’s book'), ...friend(app)] : who === 'bram' ? [h('button', { class: 'btn', onclick: () => ledger(app) }, 'See the list')] : who === 'hale' || who === 'journal' ? [...(who === 'journal' && app.s.seen.includes('cj6') ? [h('button', { class: 'btn', onclick: () => { app.closeModal(); app.fightEcho(); } }, app.s.echo ? 'Visit the torn page again' : 'Unfold the torn page')] : []), ...tales(app)] : [];
  app.snd.tap();
  app.openModal(app.sheet('person', h('div', { class: 'who' }, sprite(portrait(who)), h('div', {}, h('b', {}, WHO[who]), h('small', {}, p.job), h('p', {}, line))), ...kids, close));
}
function recast(app: App): HTMLElement[] {
  const s = app.s, able = CHARMS.filter((c) => s.charms[c.id]?.n >= 3 && RARITIES.indexOf(c.rarity) < RARITIES.length - 1 && CHARMS.some((x) => x.rarity === RARITIES[RARITIES.indexOf(c.rarity) + 1]));
  return [h('h3', {}, 'Recast charms'), h('p', { class: 'note' }, 'Three spare copies become one charm of the next rarity. New ones first. What you wear is safe.'),
    able.length ? h('div', { class: 'charms one' }, ...able.map((c) => h('button', { class: 'charm', style: `--c:${RARITY[c.rarity].color}`, onclick: () => {
      const got = A.recast(s, c.id);
      if (!got) return app.snd.deny();
      app.snd.fanfare(true);
      toast(`Rook made you a ${CHARM[got].name}`, 'gold');
      app.refresh();
      personSheet(app, 'rook');
    } }, icon(c.icon), h('b', {}, c.name), h('small', {}, `${s.charms[c.id].n} spare, uses 3`)))) : h('p', {}, 'You have no three spare copies of the same charm yet.')];
}
function brews(app: App): HTMLElement[] {
  const s = app.s, cost = A.brewCost(s), now = BREWS.find((b) => b.id === s.brew?.id);
  return [h('h3', {}, 'Something warm'), h('p', { class: 'note' }, now ? `${now.name} works for ${s.brew!.left} more fight${s.brew!.left > 1 ? 's' : ''}. A new cup replaces it.` : `Lasts ${BREW_FIGHTS} fights. One at a time.`),
    h('div', { class: 'offers' }, ...BREWS.map((b) => h('button', { class: `offer ${now === b ? 'on' : ''}`, onclick: () => {
      if (s.run) { app.snd.deny(); toast('Not during a Descent'); return; }
      if (!A.brew(s, b.id)) { app.snd.deny(); toast('Not enough timber'); return; }
      app.snd.buy();
      toast(b.text);
      app.refresh();
      personSheet(app, 'ilse');
    } }, h('b', {}, b.name), h('span', {}, modText(b.mods)), h('small', { class: s.timber < cost ? 'short' : '' }, icon('tree-pine', 'timber'), fmt(cost)))))];
}
function friend(app: App): HTMLElement[] {
  const s = app.s, ids = Object.keys(s.owned).filter((id) => s.owned[id].mem < 3).sort((a, b) => s.owned[b].bond - s.owned[a].bond);
  return [h('h3', {}, 'Who should Pim look after?'), h('p', { class: 'note' }, 'That creature grows closer to you with every fight you win, even when it stays home. Creatures on your team do this by themselves.'),
    h('div', { class: 'choose' }, ...ids.map((id) => h('button', { class: s.friend === id ? 'on' : '', onclick: () => { s.friend = s.friend === id ? null : id; app.snd.buy(); app.refresh(); personSheet(app, 'pim'); } }, face(app, id), h('b', {}, SP[id].name), h('small', {}, `${s.owned[id].bond} fights together`))))];
}
/** Read any part of the story again. */
function tales(app: App): HTMLElement[] {
  const s = app.s, order = Object.keys(STORY).filter((k) => /^[rbs]\d+$/.test(k) && s.seen.includes(k));
  const name = (k: string): string => { const n = Number(k.slice(1)); return k[0] === 's' ? `Stage ${n}` : k[0] === 'r' ? `${n >= 6 ? `Night ${Math.floor(n / 6) + 1}: into` : 'Into'} the ${REGIONS[n % REGIONS.length].name.replace(/^The /, '')}` : `After ${bossOf(n * 10 + 10).name.replace(/^The /, 'the ')}`; };
  const at = (k: string): number => { const n = Number(k.slice(1)); return k[0] === 's' ? n : k[0] === 'r' ? n * 10 + 0.5 : n * 10 + 10; };
  return [h('h3', {}, 'The story so far'), h('div', { class: 'tales' }, ...order.sort((a, b) => at(a) - at(b)).map((k) => h('button', { onclick: () => app.speak(STORY[k]) }, name(k))), s.ending ? h('button', { onclick: () => app.speak(ENDING[s.ending - 1].lines) }, ENDING[s.ending - 1].name) : null)];
}

/** One memory, told by the creature itself. */
export function memorySheet(app: App, id: string, k: number, fresh = false): void {
  const o = app.s.owned[id];
  if (fresh) app.snd.fanfare(true); else app.snd.tap();
  app.openModal(app.sheet('memory', h('div', { class: 'glow' }, sprite(still(id, formOf(o.lv), skinOf(o)))), h('h2', {}, `${SP[id].name} remembers`), h('p', { class: 'tale' }, MEMORY[id][k]),
    h('small', {}, `Memory ${k + 1} of 3${fresh ? '. You got 1 insight, and it fights a little harder for you.' : ''}`), h('button', { class: 'btn', 'data-go': true, onclick: () => creatureSheet(app, id) }, k === 2 && fresh ? 'Thank you' : 'Continue')));
}

/** The question at the end of the first night. */
export function askEnding(app: App): void {
  const s = app.s;
  if (s.ending) return;
  app.later(() => app.openModal(app.sheet('ending', h('h2', {}, 'The Knell is in your hands'), h('p', { class: 'note' }, 'Both are right. You can only choose once.'),
    ...ENDING.map((e, i) => h('button', { class: `fate f${i}`, onclick: () => {
      s.ending = i + 1;
      app.refresh();
      app.persist();
      app.closeModal();
      app.speak(e.lines, () => { app.snd.fanfare(true); toast(i ? 'The first night is over. The Knell beats by itself.' : 'The first night is over. You hold it together.', 'gold'); });
    } }, h('b', {}, e.name), h('span', {}, e.text), h('small', {}, e.perk))))));
}
/** A face and a line, for smaller moments. */
export const quote = (l: Line): HTMLElement => h('div', { class: 'who' }, sprite(portrait(l.who)), h('div', {}, h('b', {}, WHO[l.who]), h('p', {}, l.text)));
