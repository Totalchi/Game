import type { Who } from '../core/data';
import { WHO } from '../core/data';
import { onTheRoad } from '../core/arrive';
import { hurrySecs } from '../core/actions';
import { FOLK, HEARTS, hearts, soul, worth } from '../core/folk';
import { GARDEN_HEARTS, HOME_MAX, HOME_NAME, HOUSES, VILLAGE, canRaise, comfort, homeCost, homeLv, homeReady, moveIn, nextStep, raise, residents, type HomeWhy, type Step } from '../core/homes';
import { PAIRS, SUPPER_EVERY, TABLE, TIERS, atTable, eat, newPairs, pairOf, supperOpen, suppers } from '../core/supper';
import { MOVED } from '../core/warm';
import { dur, fmt } from '../core/num';
import { h, icon, setText, sprite, toast, toggle } from './dom';
import { homeArt, stepArt } from './homeart';
import { portrait } from './portraits';
import { modText } from './panels';
import { NAME, useOf, visit } from './fireside';
import type { App } from './app';

const NTH = ['', 'first', 'second', 'third', 'fourth'];
const plural = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;
const of = (who: Who): string => `${NAME(who)}’s`;
/** Not cut to size like other sprites: a tent has to stay small next to a house. */
const whole = (src: HTMLCanvasElement, cls: string): HTMLCanvasElement => { const c = h('canvas', { class: cls, width: src.width, height: src.height }); c.getContext('2d')!.drawImage(src, 0, 0); return c; };
export const homePic = (who: Who, lv: number, cls = ''): HTMLCanvasElement => whole(homeArt(who, lv), `hut ${cls}`);
/** What a better home changes, in one line. */
function opens(app: App, who: Who, lv: number): string {
  const f = FOLK[soul(who)]!, n = hearts(app.s, who);
  if (!f.errands.length) return 'One step closer to a village.';
  if (lv < HOME_MAX) return n >= lv ? 'One step closer to a village.' : `${NAME(who)} will have a ${NTH[lv]} favour to ask.`;
  return `The help from ${NAME(who)} counts as ${GARDEN_HEARTS} hearts more: ${f.perk(worth(app.s, who) + GARDEN_HEARTS)}.`;
}
const why = (app: App, who: Who, w: HomeWhy): string => (w === 'hearth' ? `Raise the Hearth to level ${homeCost(app.s, app.st, who).hearth} first` : w === 'busy' ? (homeReady(app.s) ? `First look at the new home of ${NAME(app.s.raise!.who)}` : `First finish the home of ${NAME(app.s.raise!.who)}`) : w === 'goods' ? 'Not enough timber or stone' : '');

/** One home: what it is now, what it could be, and what that would open. */
export function abode(app: App, who: Who): void {
  const s = app.s, lv = homeLv(s, who), redo = (): void => { app.refresh(); app.persist(); abode(app, who); };
  if (!lv) return;
  if (s.raise?.who === who && homeReady(s)) return movesIn(app);
  app.snd.tap();
  const close = h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close');
  if (lv >= HOME_MAX) return app.openModal(app.sheet('abode', homePic(who, lv, 'big'), h('h2', {}, `${of(who)} house`), h('p', {}, `${NAME(who)} lives in ${HOME_NAME[lv]}. It does not get any better than this.`), FOLK[soul(who)]!.errands.length ? h('p', { class: 'gain' }, `${FOLK[soul(who)]!.perk(worth(s, who))}.`) : null, close));
  const c = homeCost(s, app.st, who), w = canRaise(s, app.st, who), site = s.raise?.who === who;
  app.openModal(app.sheet('abode', h('div', { class: 'grow2' }, h('div', {}, homePic(who, lv, 'big'), h('small', {}, HOME_NAME[lv])), icon('chevron-right'), h('div', {}, homePic(who, lv + 1, 'big'), h('small', {}, HOME_NAME[lv + 1]))),
    h('h2', {}, site ? `${of(who)} home is being built` : `Build ${NAME(who)} ${HOME_NAME[lv + 1]}?`), h('p', { class: 'gain' }, opens(app, who, lv + 1)),
    site ? h('p', {}, `Ready in ${dur(s.raise!.left)}. Every fight you win saves ${dur(hurrySecs(s))}.`)
      : h('div', { class: 'costs' }, h('span', { class: s.timber < c.timber ? 'short' : '' }, icon('tree-pine', 'timber'), fmt(c.timber)), h('span', { class: s.stone < c.stone ? 'short' : '' }, icon('mountain', 'stone'), fmt(c.stone)), h('span', {}, icon('clock'), dur(c.secs))),
    site ? null : h('p', { class: 'note' }, w === 'ok' ? 'Neighbours do this one. Your own builders stay free.' : `${why(app, who, w)}.`),
    h('div', { class: 'two' }, close, site ? h('button', { class: 'btn', onclick: () => visit(app, who) }, 'Say hello') : h('button', { class: `btn ${w === 'ok' ? '' : 'off'}`, onclick: () => {
      if (!raise(s, app.st, who)) { app.snd.deny(); toast(why(app, who, canRaise(s, app.st, who))); return; }
      app.snd.fanfare(); redo();
    } }, 'Build it')))); 
}
/** The first evening in a new home. */
function movesIn(app: App): void {
  const m = moveIn(app.s);
  if (!m) return;
  const line = MOVED[m.who]?.[m.lv - 2] ?? '', n = NAME(m.who), more = FOLK[soul(m.who)]!.errands.length && m.lv < HOME_MAX && hearts(app.s, m.who) < Math.min(HEARTS, m.lv);
  app.refresh(); app.persist(); app.snd.fanfare(true);
  app.openModal(app.sheet('abode', homePic(m.who, m.lv, 'big'), h('h2', {}, `${n} moves into ${HOME_NAME[m.lv]}`), h('div', { class: 'who' }, sprite(portrait(m.who)), h('div', {}, h('b', {}, WHO[m.who]), h('p', {}, line))), h('p', { class: 'gain' }, m.lv >= HOME_MAX ? opens(app, m.who, m.lv).replace(/counts as.*$/, `counts as ${GARDEN_HEARTS} hearts more from now on.`) : more ? `${n} will have a ${NTH[m.lv]} favour to ask.` : 'The village grows.'),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.close() }, 'Welcome home')));
  app.snd.say(m.who, line);
  for (const x of m.steps) app.later(() => stepSheet(app, x));
}
const stepPic = (id: string): HTMLCanvasElement => {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 30; c.height = 30;
  if (id === 'lights') { for (let x = 0; x < 30; x++) { g.fillStyle = '#24132b'; g.fillRect(x, 10 + Math.round(Math.sin((x / 30) * Math.PI) * 7), 1, 1); } [[5, 13, '#ffd34f'], [13, 17, '#ff9a5c'], [22, 14, '#ff7f8e']].forEach(([x, y, f]) => { g.fillStyle = '#24132b'; g.fillRect((x as number) - 1, (y as number) - 1, 6, 6); g.fillStyle = f as string; g.fillRect(x as number, y as number, 4, 4); }); }
  else if (id === 'beds') for (let k = 0; k < 6; k++) { g.fillStyle = '#3f8a44'; g.fillRect(3 + k * 5, 16 - (k % 2) * 3, 1, 10 + (k % 2) * 3); g.fillStyle = ['#ff7f8e', '#ffd34f', '#c79bff'][k % 3]; g.fillRect(1 + k * 5, 13 - (k % 2) * 3, 4, 4); g.fillStyle = '#fff5e4'; g.fillRect(2 + k * 5, 14 - (k % 2) * 3, 2, 2); }
  else if (id === 'path') for (let k = 0; k < 8; k++) { const x = 1 + (k % 3) * 10 - (Math.floor(k / 3) % 2) * 4, y = 7 + Math.floor(k / 3) * 7; g.fillStyle = '#6f6878'; g.fillRect(x, y + 1, 9, 5); g.fillStyle = k % 3 ? '#a9a3b4' : '#bdb7c8'; g.fillRect(x, y, 9, 5); }
  else stepArt(g, id, 15, 27, 0.4);
  return whole(c, 'hut');
};
function stepSheet(app: App, x: Step): void {
  app.snd.fanfare(true);
  app.openModal(app.sheet('abode', h('div', { class: 'stepbig' }, stepPic(x.id)), h('h2', {}, x.name), h('p', {}, x.text), h('p', { class: 'gain' }, `From now on: ${modText(x.mods)}. You also got ${plural(x.keys, 'rift key')}.`), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Lovely')));
}
/** The whole village: what is there, and what comes next. */
function townSheet(app: App): void {
  const s = app.s, c = comfort(s);
  app.snd.tap();
  app.openModal(app.sheet('town', h('h2', {}, 'The village'), h('p', { class: 'note' }, `Every home counts for its level, from 1 for a tent to ${HOME_MAX} for a house with a garden. Together you have ${c}.`),
    h('div', { class: 'stepsl' }, ...VILLAGE.map((x, i) => { const have = i < s.village, near = i === s.village; return h('div', { class: `vstep ${have ? 'have' : ''} ${near ? 'near' : ''}` }, stepPic(x.id), h('span', {}, h('b', {}, have || near ? x.name : 'Not yet'), h('small', {}, have ? modText(x.mods) : near ? `At ${x.need}: ${modText(x.mods)}, ${plural(x.keys, 'key')}` : `At ${x.need}`)), have ? icon('check') : null); })),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}

/** Somebody new. Everybody who comes gets a moment of their own. */
export function newcomer(app: App, who: Who): void {
  const n = NAME(who), stays = who !== 'fray';
  app.snd.fanfare(true);
  app.openModal(app.sheet('heart1 comes', sprite(portrait(who)), h('h2', {}, stays ? `${n} has come to stay` : 'Fray is not staying'), h('p', { class: 'gain' }, `${useOf(who)}.`), h('p', {}, HOUSES.includes(who) ? (stays ? 'There is a new tent in your sanctuary. You could build something better.' : 'They would like that to be clear. They have put up a tent.') : 'There is one more at your fire.'),
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.close(() => { app.go('home', true); visit(app, who); }) }, 'Say hello'))));
}

/** Supper: choose two people, and listen. */
export function supper(app: App, first?: Who): void {
  const s = app.s, here = atTable(s), fresh = newPairs(s), ready = suppers(s);
  let sel: Who[] = first ? [first] : [];
  if (!sel.length && fresh.length) sel = fresh[0].split('+') as Who[];
  const box = h('div', { class: 'choose table8' }), say = h('p', { class: 'gain' }), go = h('button', { class: 'btn', onclick: () => sit() });
  const pair = (): string => (sel.length === 2 ? pairOf(sel[0], sel[1]) : '');
  const known = (): boolean => s.supper.got.includes(pair());
  const draw = (): void => {
    box.replaceChildren(...here.map((w) => { const on = sel.includes(w), news = sel.length === 1 && !on && !s.supper.got.includes(pairOf(sel[0], w)); return h('button', { class: `${on ? 'on' : ''} ${news ? 'news' : ''}`, 'aria-pressed': String(on), onclick: () => { sel = on ? sel.filter((x) => x !== w) : [...sel.slice(-1), w]; app.snd.tap(); draw(); } }, sprite(portrait(w)), h('b', {}, NAME(w))); }));
    setText(say, sel.length < 2 ? 'Choose two people.' : known() ? 'These two have talked before.' : 'These two have never sat together.');
    setText(go, sel.length < 2 ? 'Choose two' : known() && !ready ? 'Hear it again' : ready ? 'Sit down' : `Ready in ${SUPPER_EVERY - (s.supper.n % SUPPER_EVERY)} wins`);
    toggle(go, 'off', sel.length < 2 || (!ready && !known()));
  };
  const sit = (): void => {
    const p = pair();
    if (!p) return app.snd.deny();
    if (!ready) { if (known()) return app.speak(TABLE[p], () => supper(app)); app.snd.deny(); toast(`Supper is ready after ${plural(SUPPER_EVERY - (s.supper.n % SUPPER_EVERY), 'more win')}`); return; }
    const [a, b] = sel, m = eat(s, a, b);
    if (!m) return app.snd.deny();
    app.refresh(); app.persist();
    if (!m.fresh) return app.speak(TABLE[p], () => { app.snd.buy(); toast(`A quiet evening. You got ${fmt(m.essence)} essence`, 'gold'); });
    app.speak(TABLE[p], () => {
      app.snd.fanfare(!!m.tier);
      toast(`You got 1 insight${m.keys ? ` and ${plural(m.keys, 'rift key')}` : ''}`, 'gold');
      if (m.tier) app.openModal(app.sheet('abode', h('div', { class: 'stepbig' }, icon('users')), h('h2', {}, 'A longer table'), h('p', {}, m.tier === TIERS.length ? 'Everybody has sat next to everybody. Nobody knows any more whose spoon is whose.' : `${s.supper.got.length} times now, two people got to know each other at your fire.`), h('p', { class: 'gain' }, `From now on: ${modText(TIERS[m.tier - 1].mods)}.`), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Good')));
    });
  };
  const t = TIERS.find((x) => x.need > s.supper.got.length);
  draw();
  app.snd.tap();
  app.openModal(app.sheet('supper', h('h2', {}, 'Who sits next to whom?'), h('p', { class: 'note' }, ready ? `Two people who have never talked always find something to say. The first time gives you 1 insight.${ready > 1 ? ` There is food for ${ready} evenings.` : ''}` : `Supper is ready after every ${SUPPER_EVERY} fights you win.`), box, say,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close'), go),
    h('small', { class: 'note' }, `${s.supper.got.length} of ${PAIRS.length} pairs have met.${t ? ` At ${t.need}: ${modText(t.mods)} for good.` : ''}`)));
}

/** The part of the sanctuary screen below the people: supper, everybody's home, and who is on the way. On a big screen the homes have a page of their own. */
export function villagePane(app: App, street?: HTMLElement): { el: HTMLElement; sig(): unknown; draw(): void; tick(): void } {
  const el = h('div', { class: 'village' });
  let live: (() => void)[] = [];
  return {
    el,
    sig: () => { const s = app.s; return [s.homes, s.raise && [s.raise.who, homeReady(s)], s.village, suppers(s), s.supper.got.length, residents(s).map((w) => canRaise(s, app.st, w))]; },
    draw: () => {
      const s = app.s, who = residents(s).sort((a, b) => HOUSES.indexOf(a) - HOUSES.indexOf(b)), c = comfort(s), next = nextStep(s), from = s.village ? VILLAGE[s.village - 1].need : 0, n = suppers(s), news = newPairs(s).length, coming = onTheRoad(s);
      live = [];
      toggle(el, 'none', !who.length && s.best < 4);
      if (street) toggle(street, 'none', !who.length);
      const pot = h('small', {});
      if (supperOpen(s)) live.push(() => setText(pot, suppers(s) ? (news ? 'Choose who sits next to whom' : 'Everybody here knows each other by now') : `Ready in ${plural(SUPPER_EVERY - (s.supper.n % SUPPER_EVERY), 'win')}`));
      const parts: (HTMLElement | null)[] = [
        coming ? h('div', { class: 'coming' }, icon('footprints'), h('span', {}, h('b', {}, `${coming.text} is on the way`), h('small', {}, `Arrives when you clear stage ${coming.at}`))) : null,
        supperOpen(s) ? h('button', { class: `suppercard ${n && news ? 'hot' : ''}`, onclick: () => supper(app) }, icon('soup'), h('span', {}, h('b', {}, n ? 'Supper is ready' : 'Supper'), pot), h('span', { class: 'gbar' }, h('i', { style: `transform:scaleX(${n ? 1 : s.supper.n / SUPPER_EVERY})` })), icon('chevron-right')) : null,
        who.length ? h('div', { class: 'homes' }, h('button', { class: 'bar townbar', onclick: () => townSheet(app) }, h('h2', {}, 'Homes'), next ? h('span', {}, h('small', {}, `${next.name} at ${next.need}`), h('span', { class: 'gbar' }, h('i', { style: `transform:scaleX(${Math.min(1, (c - from) / (next.need - from))})` }))) : h('small', {}, 'The village is complete'), h('b', {}, String(c)), icon('chevron-right')),
          h('div', { class: 'abodes' }, ...who.map((w) => {
            const lv = homeLv(s, w), site = s.raise?.who === w, ok = canRaise(s, app.st, w) === 'ok', note = h('small', {}, site ? '' : ok ? 'Can be better' : HOME_NAME[lv]);
            if (site) live.push(() => setText(note, homeReady(s) ? 'Come and look!' : dur(s.raise!.left)));
            return h('button', { class: `${site ? (homeReady(s) ? 'ready' : 'site') : ok ? 'can' : ''}`, 'data-home': w, onclick: () => abode(app, w) }, homePic(w, lv), h('b', {}, NAME(w)), note);
          }))) : null,
      ];
      const all = parts.filter((k): k is HTMLElement => !!k), row = street ? all.filter((k) => k.classList.contains('homes')) : [];
      street?.replaceChildren(...row);
      el.replaceChildren(...all.filter((k) => !row.includes(k)));
      for (const f of live) f();
    },
    tick: () => { for (const f of live) f(); },
  };
}
/** Something here is waiting for you. */
export const callsYou = (app: App): number => (homeReady(app.s) ? 1 : 0) + (suppers(app.s) && newPairs(app.s).length ? 1 : 0);
