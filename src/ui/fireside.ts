import { listen } from './listen';
import { greeting } from '../core/morning';
import { CHARM, CHARMS, EL_NAME, RARITIES, RARITY, SP, WHO, type Line, type Who } from '../core/data';
import * as A from '../core/actions';
import { BREWS, ENDING, MEMORY, PEOPLE, endTalk, peopleHere, talkOf } from '../core/tale';
import { FOLK, HEARTS, asked, brewFights, endErrand, errandDone, errandHave, errandOf, hearts, doorOpen, newsOf, soul, takeErrand, voice, worth } from '../core/folk';
import { HOME_NAME, HOUSES, homeLv } from '../core/homes';
import { advise } from '../core/advice';
import { bountyHave } from '../core/book';
import { stock } from '../core/roadside';
import { formOf, skinOf } from '../core/calc';
import { fmt } from '../core/num';
import { h, icon, sprite, toast } from './dom';
import { storybook } from './story';
import { still } from './creatures';
import { portrait } from './portraits';
import { creatureSheet, face, glyph, modText } from './panels';
import { diceLine, diceSheet } from './dice';
import { ledger } from './ledger';
import { wares } from './wayside';
import { abode, homePic } from './village';
import type { App } from './app';

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
const goods = (g: { keys?: number; insight?: number }): string => [g.keys && plural(g.keys, 'rift key'), g.insight && `${g.insight} insight`].filter(Boolean).join(' and ');
export const NAME = (who: Who): string => (who === 'journal' ? 'Wren’s journal' : who === 'lantern' ? 'The lantern' : WHO[who].replace('Sister ', ''));
/** What someone is good for, in one line. */
/** Mid-sentence, but a name keeps its capital. */
const low = (x: string): string => (/^Quill/.test(x) ? x : x[0].toLowerCase() + x.slice(1));
export const useOf = (who: Who): string => (who === 'journal' ? 'Wren’s notes, and the story so far' : who === 'lantern' ? 'Letters from Mourne, on the road' : FOLK[soul(who)]!.use);

/** What this person does for you right now. */
export function doing(app: App, who: Who): string {
  const s = app.s, news = newsOf(s, who), x = errandOf(s, who);
  if (news === 'done') return `Done: ${low(x!.text)}. Go and tell them!`;
  if (news === 'talk') return who === 'journal' ? 'There is a page you have not read' : who === 'lantern' ? 'There is a new letter' : 'Has something to tell you';
  if (news === 'ask') return 'Would like to ask you a favour';
  if (x && asked(s, who)) return `${x.text}: ${errandHave(s, who)} of ${x.need}`;
  if (who === 'rook') { const n = CHARMS.reduce((a, c) => a + (c.rarity !== 'legendary' && c.rarity !== 'mythic' ? Math.floor((s.charms[c.id]?.n ?? 0) / 3) : 0), 0); if (n) return `Can make ${plural(n, 'better charm')} for you now`; }
  if (who === 'ilse' && s.brew) return `${BREWS.find((b) => b.id === s.brew!.id)!.name} works for ${plural(s.brew.left, 'more fight')}`;
  if (who === 'jory') return diceLine(app);
  if (who === 'bram') { const n = s.bounties.filter((b) => bountyHave(s, b) >= b.need).length; return n ? `${plural(n, 'job')} done, your pay is ready` : useOf(who); }
  if (who === 'pim' && s.friend) return `Looks after ${SP[s.friend].name}: ${s.owned[s.friend].bond} fights together`;
  if (who === 'quill') { const n = stock(s).filter((w, i) => !s.shop.got.includes(i) && s[w.pay] >= w.cost).length; if (n) return `Sells ${plural(n, 'thing')} you can pay for now`; }
  return useOf(who);
}
export const pips = (n: number): HTMLElement => h('span', { class: 'hearts', 'aria-label': `${n} of ${HEARTS} hearts` }, ...Array.from({ length: HEARTS }, (_, i) => icon('heart', i < n ? 'on' : '')));
/** Everybody by the fire, with what they do for you. */
export function folkList(app: App): HTMLElement[] {
  const s = app.s;
  return peopleHere(s).map((p) => {
    const news = newsOf(s, p.id);
    return h('button', { class: `person1 ${news ? `n-${news}` : ''}`, 'data-who': p.id, onclick: () => visit(app, p.id) }, h('span', { class: 'pface' }, sprite(portrait(p.id))),
      h('span', {}, h('b', {}, NAME(p.id), h('small', {}, p.job)), h('span', { class: 'does' }, doing(app, p.id))), FOLK[soul(p.id)]!.errands.length ? pips(hearts(s, p.id)) : null);
  });
}

/** Walk up to someone: first a favour you did, then whatever is new, then a favour to ask, otherwise what they can do for you. */
export function visit(app: App, who: Who): void {
  const s = app.s, x = talkOf(s, who);
  if (errandDone(s, who)) {
    const n = hearts(s, who);
    return app.speak(voice(who, n, 'done'), () => { const g = endErrand(s, who); if (!g) return; app.refresh(); app.persist(); heartSheet(app, who, g); });
  }
  if (!x && errandOf(s, who) && !asked(s, who)) return app.speak(voice(who, hearts(s, who), 'ask'), () => { takeErrand(s, who); app.refresh(); app.persist(); personSheet(app, who); });
  if (!x) return personSheet(app, who);
  app.speak(x.lines, () => {
    if (!endTalk(s, x)) return;
    app.persist();
    const g = [x.gift?.keys && `${x.gift.keys} rift key${x.gift.keys > 1 ? 's' : ''}`, x.gift?.insight && `${x.gift.insight} insight`].filter(Boolean);
    if (g.length) { app.snd.fanfare(); toast(`${WHO[who]} gave you ${g.join(' and ')}`, 'gold'); }
    app.refresh();
    if (x.id === 'cj6') personSheet(app, who);
  });
}
/** One heart more: what it gave you, and what it changes for good. */
function heartSheet(app: App, who: Who, g: { keys: number; insight: number }): void {
  const n = hearts(app.s, who), next = errandOf(app.s, who);
  app.snd.fanfare(true);
  app.openModal(app.sheet('heart1', sprite(portrait(who)), pips(n), h('h2', {}, n === HEARTS ? `${NAME(who)} is a friend for life` : `${NAME(who)} trusts you more`), h('p', { class: 'gain' }, `From now on: ${low(FOLK[soul(who)]!.perk(worth(app.s, who)))}.`), h('p', {}, `You also got ${goods(g)}.`),
    h('button', { class: 'btn', 'data-go': true, onclick: () => (next ? visit(app, who) : app.closeModal()) }, next ? 'What else?' : 'Good')));
}
/** The favour that is open, and what the hearts are worth. */
function favour(app: App, who: Who): HTMLElement | null {
  const s = app.s, f = FOLK[soul(who)]!, n = hearts(s, who), x = errandOf(s, who);
  if (!f.errands.length) return h('p', { class: 'gain' }, f.perk(1));
  const have = errandHave(s, who);
  return h('div', { class: 'favour' }, h('div', { class: 'bar' }, pips(n), h('small', {}, worth(s, who) ? f.perk(worth(s, who)) : 'Do a favour to earn a heart')),
    x && asked(s, who) ? h('div', { class: 'ask1' }, h('b', {}, x.text), h('small', {}, `${have} of ${x.need}`), h('span', { class: 'gbar' }, h('i', { style: `transform:scaleX(${have / x.need})` })), h('small', { class: 'gain' }, `Next heart: ${low(f.perk(worth(s, who) + 1))}`))
      : n < HEARTS ? h('small', {}, s.best < f.errands[n].at ? `Will ask you for something after stage ${f.errands[n].at}${doorOpen(s, who) ? '' : ', in a better home'}.` : 'Would ask you something, but not in a doorway. Build a better home first.') : null);
}
/** An old Warden looks at the road ahead and says who should go. */
function counsel(app: App): HTMLElement[] {
  const s = app.s, stage = s.best + 1, a = advise(s, app.st, stage), same = a.team.length === s.team.length && a.team.every((id) => s.team.includes(id));
  return [h('h3', {}, `Your next fight: stage ${stage}`), h('p', { class: 'note' }, 'What waits there fears ', glyph(a.best), ` ${EL_NAME[a.best]} most. This team would do well:`), h('div', { class: 'choose three3' }, ...a.team.map((id) => h('button', { onclick: () => creatureSheet(app, id) }, face(app, id), h('b', {}, SP[id].name), h('small', {}, `Lv ${s.owned[id].lv} ${SP[id].role}`)))),
    same ? h('p', { class: 'gain' }, 'That is the team you have. Go.') : h('button', { class: 'btn', onclick: () => {
      if (s.run) { app.snd.deny(); toast('Your team is fixed until you return from the Descent'); return; }
      a.team.forEach((id, i) => A.setTeam(s, id, i, app.st.slots));
      app.snd.fanfare(); toast('Your team is ready', 'gold'); app.refresh(); app.persist(); app.closeModal();
    } }, 'Take this team')];
}
function personSheet(app: App, who: Who): void {
  const p = PEOPLE.find((x) => x.id === who)!, line = greeting(app.s, who) ?? pick(p.idle);
  const close = h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close');
  const book = (): HTMLElement => h('button', { class: 'btn ghost', onclick: () => storybook(app) }, 'The story so far');
  const kids: (HTMLElement | null)[] = who === 'jory' ? [h('button', { class: 'btn', 'data-go': true, onclick: () => diceSheet(app) }, app.s.dice.left || app.s.dice.on ? 'Play' : 'See the dice')] : who === 'edda' ? [h('button', { class: 'btn', 'data-go': true, onclick: () => storybook(app, undefined, 'lamps') }, 'Whose lamps have I lit?')] : who === 'rook' ? recast(app) : who === 'ilse' ? brews(app) : who === 'quill' ? wares(app, () => personSheet(app, 'quill')) : who === 'pim' ? [h('button', { class: 'btn', onclick: () => ledger(app) }, 'Open Pim’s book'), ...friend(app)] : who === 'bram' ? [h('button', { class: 'btn', onclick: () => ledger(app) }, 'See the list')] : who === 'wren' || who === 'hale' ? [...counsel(app), book()] : who === 'journal' ? [...(who === 'journal' && app.s.seen.includes('cj6') ? [h('button', { class: 'btn', onclick: () => { app.closeModal(); app.fightEcho(); } }, app.s.echo ? 'Visit the torn page again' : 'Unfold the torn page')] : []), book()] : [];
  app.snd.tap();
  app.openModal(app.sheet('person', h('div', { class: 'who' }, sprite(portrait(who)), h('div', {}, h('b', {}, WHO[who]), h('small', {}, p.job), h('p', {}, line))), h('p', { class: 'use' }, `${useOf(who)}.`), favour(app, who), HOUSES.includes(who) && homeLv(app.s, who) ? h('button', { class: 'homerow', onclick: () => abode(app, who) }, homePic(who, homeLv(app.s, who)), h('span', {}, h('b', {}, `Lives in ${HOME_NAME[homeLv(app.s, who)]}`), h('small', {}, homeLv(app.s, who) < 5 ? 'Build something better' : 'And very happily')), icon('chevron-right')) : null, ...kids, close));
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
  return [h('h3', {}, 'Something warm'), h('p', { class: 'note' }, now ? `${now.name} works for ${s.brew!.left} more fight${s.brew!.left > 1 ? 's' : ''}. A new cup replaces it.` : `Lasts ${brewFights(s)} fights. One at a time.`),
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
  const id = s.friend ?? s.team[0];
  const played = s.seen.includes('echo.' + id);
  const play = SP[id] ? [h('button', { class: 'btn ghost', onclick: () => listen(app, id, () => personSheet(app, 'pim')) }, (played ? 'Play together again with ' : 'Learn the ticks of ') + SP[id].name)] : [];
  return [...play, h('h3', {}, 'Who should Pim look after?'), h('p', { class: 'note' }, 'That creature grows closer to you with every fight you win, even when it stays home. Creatures on your team do this by themselves.'),
    h('div', { class: 'choose' }, ...ids.map((id) => h('button', { class: s.friend === id ? 'on' : '', onclick: () => { s.friend = s.friend === id ? null : id; app.snd.buy(); app.refresh(); app.persist(); personSheet(app, 'pim'); } }, face(app, id), h('b', {}, SP[id].name), h('small', {}, `${s.owned[id].bond} fights together`))))];
}
/** One memory, told by the creature itself. */
export function memorySheet(app: App, id: string, k: number, fresh = false): void {
  const o = app.s.owned[id];
  if (fresh) app.snd.fanfare(true); else app.snd.tap();
  app.openModal(app.sheet('memory', h('div', { class: 'glow' }, sprite(still(id, formOf(o.lv), skinOf(o)))), h('h2', {}, `${SP[id].name} remembers`), h('p', { class: 'tale' }, MEMORY[id][k]), h('button', { class: 'tool', 'aria-label': 'Read it to me', onclick: () => { app.snd.unlock(); app.snd.say('teller', MEMORY[id][k]); } }, icon('volume-2')),
    h('small', {}, `Memory ${k + 1} of 3${fresh ? '. You got 1 insight, and it fights a little harder for you.' : ''}`), h('button', { class: 'btn', 'data-go': true, onclick: () => creatureSheet(app, id) }, k === 2 && fresh ? 'Thank you' : 'Continue')));
  app.snd.say('teller', MEMORY[id][k]);
}

/** The question at the end of the first night. */
export function askEnding(app: App): void {
  const s = app.s;
  if (s.ending) return;
  app.later(() => app.openModal(app.sheet('ending', h('h2', {}, 'The Knell is in your hands'), h('p', { class: 'note' }, 'You can only choose once.'),
    ...ENDING.map((e, i) => h('button', { class: `fate f${i}`, onclick: () => {
      s.ending = i + 1;
      app.refresh();
      app.persist();
      app.speak(e.lines, () => { app.snd.fanfare(true); toast(i ? 'The first night is over. The Knell beats by itself.' : 'The first night is over. You hold it together.', 'gold'); }, true, undefined, `end${i + 1}`);
    } }, h('b', {}, e.name), h('span', {}, e.text))))));
}
/** A face and a line, for smaller moments. */
export const quote = (l: Line): HTMLElement => h('div', { class: 'who' }, sprite(portrait(l.who)), h('div', {}, h('b', {}, WHO[l.who]), h('p', {}, l.text)));
