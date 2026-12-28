import { EL_NAME, RARITIES, RARITY, ROLE, SP, STAR_COST } from '../core/data';
import * as A from '../core/actions';
import { dur } from '../core/num';
import type { App } from './app';
import { still } from './creatures';
import { h, named, said, sprite, toast } from './dom';
import { gear, type Opening } from './gear';
import { afterPull } from './panels';

/**
 * Opening the Rift. What comes out is decided and written down before the first stone lights up: this only tells it, and it never pretends.
 * The light runs around the ring once for every rarity, up to the best of them, and stops there. Ten keys give ten cards, which are turned
 * from the most common to the rarest. Whoever is Epic or better is only a shape in the light at first, and stays until you have seen enough.
 */
/** Milliseconds for each rarity: once around the ring, the dark before it opens, a card that shakes, and how long somebody is only a shape. */
const LAP = [540, 420, 620, 820, 1050], HUSH = [70, 110, 320, 430, 560], OMEN = [0, 0, 760, 1000, 1300], SHAPE = [120, 260, 950, 1350, 1900];
const DEAL = 45;
const rankOf = (p: A.Pull): number => RARITIES.indexOf(p.rarity);
const color = (p: A.Pull): string => RARITY[p.rarity].color;
const label = (p: A.Pull): string => `${p.shiny ? 'Gilded ' : ''}${RARITY[p.rarity].name}`;

/** What the copy you just got is good for. */
function copyLine(app: App, id: string): string {
  const o = app.s.owned[id], need = STAR_COST[o.star];
  return need === undefined ? 'Another copy. It has all its stars' : o.copies >= need ? `A copy! Star ${o.star + 1} is ready` : `Copy ${o.copies} of ${need} for star ${o.star + 1}`;
}

/** A window in which one thing happens after another. A tap, or Enter, makes the next one happen at once. */
interface Stage { el: HTMLElement; wait(ms: number): Promise<boolean> }
function stage(): Stage {
  let on: (() => void) | null = null;
  const el = h('div', { class: 'modal rift', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'The Rift', onclick: () => on?.() }, h('button', { class: 'hurry', 'data-go': true }, 'Go on'));
  return {
    el,
    // Tells whether somebody tapped. When the window is gone it never comes back, so nothing goes on without it.
    wait: (ms) => new Promise((ok) => {
      const end = (tapped: boolean): void => { clearTimeout(timer); on = null; if (el.isConnected) ok(tapped); };
      const timer = Number.isFinite(ms) ? window.setTimeout(() => end(false), ms) : 0;
      on = () => end(true);
    }),
  };
}
/** The buttons at the end. They do nothing for a moment, because whoever was tapping along is still tapping. */
function buttons(app: App, more: { text: string; go: () => void } | null): HTMLElement {
  let since = Infinity;
  const press = (f: () => void) => (e: Event): void => { e.stopPropagation(); if (performance.now() - since > 420) f(); };
  const el = h('div', { class: 'two' }, more && h('button', { class: 'btn ghost', onclick: press(() => { app.closeModal(); app.later(more.go); }) }, more.text), h('button', { class: 'btn', onclick: press(() => app.closeModal()) }, 'Continue'));
  el.addEventListener('ready', () => {
    since = performance.now();
    el.closest('.rift')?.querySelector('.hurry')?.remove();
    const go = el.lastElementChild as HTMLElement;
    go.setAttribute('data-go', '');
    el.classList.add('on');
    go.focus({ preventScroll: true });
  });
  return el;
}
const ready = (el: HTMLElement): void => void el.dispatchEvent(new Event('ready'));

/** One of them in full: a place to stand, and under it who it is. */
function portrait(app: App, p: A.Pull, name: string, text: string): HTMLElement {
  return h('div', { class: `pull big r${rankOf(p)}`, style: `--c:${color(p)}`, 'aria-live': 'polite' }, h('div', { class: 'spr stand' }), h('b', {}, name), h('small', {}, h('span', {}, label(p))), h('p', {}, text), h('em', { class: p.isNew ? 'new' : '' }, p.isNew ? 'New!' : copyLine(app, p.id)));
}
/** Somebody steps out of the light: from a card, or out of the ring. */
async function meet(app: App, st: Stage, kit: Opening, p: A.Pull, who: HTMLElement, from: DOMRect | null, least = 0): Promise<void> {
  const r = rankOf(p), stand = who.querySelector('.stand')!;
  kit.meet(p.id, p.shiny ? 'gild' : 'own', r, color(p), () => stand.getBoundingClientRect(), from);
  app.snd.gather(r, SHAPE[r] / 1000);
  await st.wait(SHAPE[r]);
  kit.show();
  app.snd.arrive(Math.max(least, r));
  who.classList.add('here');
  if (r > 1 && app.shakeOn && 'vibrate' in navigator) navigator.vibrate(r > 2 ? [60, 50, 120] : 60);
}

export function rift(app: App, n: number): void {
  if (app.s.keys < n) {
    app.snd.deny();
    toast(n > 1 ? 'You need 10 keys' : `Next key in ${dur(app.st.keyEvery - app.s.keyT)}`);
    return;
  }
  const got: A.Pull[] = [];
  for (let i = 0; i < n; i++) { const p = A.openRift(app.s, app.st); if (p) got.push(p); }
  app.refresh();
  app.persist();
  const st = stage(), kit = gear().rift(st.el, true, app.shakeOn);
  app.openModal(st.el);
  void open(app, st, kit, got);
  afterPull(app, got);
}
async function open(app: App, st: Stage, kit: Opening, got: A.Pull[]): Promise<void> {
  const n = got.length, snd = app.snd, order = got.map((_, i) => i).sort((a, b) => rankOf(got[a]) - rankOf(got[b]) || a - b), best = rankOf(got[order[n - 1]]);
  let rush = false;
  for (let r = 0; r <= best && !rush; r++) {
    kit.lap(RARITY[RARITIES[r]].color, LAP[r]);
    snd.lap(r, LAP[r] / 1000);
    rush = await st.wait(LAP[r]);
  }
  // Whoever is in a hurry still sees the colour it ends in.
  if (rush) { snd.cut(); kit.lap(RARITY[RARITIES[best]].color, 0); if (best > 1) await st.wait(180); }
  kit.hush();
  await st.wait(rush ? 60 : HUSH[best]);
  const s = app.s, free = s.team.length < app.st.slots ? got.find((p) => p.isNew) : null;
  const two = buttons(app, free ? { text: 'Add to team', go: () => app.join(free.id) } : s.keys >= n ? { text: n > 1 ? 'Open 10 more' : 'Open another', go: () => rift(app, n) } : null);
  const says = (p: A.Pull): string => `${EL_NAME[SP[p.id].el]} ${SP[p.id].role}. ${rankOf(p) > 1 ? SP[p.id].lore : `${ROLE[SP[p.id].role].note}.`}`;
  if (n === 1) {
    const p = got[0], who = portrait(app, p, SP[p.id].name, says(p));
    st.el.append(h('div', { class: 'guest' }, who, two));
    await meet(app, st, kit, p, who, null);
    await st.wait(rankOf(p) > 1 ? 700 : 260);
    return ready(two);
  }

  // Ten cards come out of it, all with the same back.
  const cards = got.map((p, i) => h('div', { class: `pull sm down r${rankOf(p)}${rankOf(p) > 1 ? ' hot' : ''}`, style: `--c:${color(p)};--i:${i}` }, h('div', { class: 'cover' }, gear().seal()), sprite(still(p.id, 0, p.shiny ? 'gild' : 'own')), named('b', SP[p.id].name), h('small', {}, label(p)), h('em', { class: p.isNew ? 'new' : '' }, p.isNew ? 'New!' : 'Copy')));
  const pulls = h('div', { class: 'pulls many' }, ...cards), table = h('div', { class: 'table' }, pulls, two);
  st.el.append(table);
  const mid = [innerWidth / 2, innerHeight * 0.47], at = cards.map((c) => c.getBoundingClientRect());
  cards.forEach((c, i) => { c.style.setProperty('--dx', `${Math.round(mid[0] - at[i].left - at[i].width / 2)}px`); c.style.setProperty('--dy', `${Math.round(mid[1] - at[i].top - at[i].height / 2)}px`); });
  pulls.classList.add('deal');
  kit.burst(best);
  snd.deal(n, DEAL / 1000);
  rush = await st.wait(n * DEAL + 360);
  pulls.classList.remove('deal');
  let k = 0;
  for (const i of order) {
    const p = got[i], r = rankOf(p), card = cards[i];
    if (r < 2) {
      card.classList.replace('down', 'up');
      snd.flip(k++, r);
      if (!rush) rush = await st.wait(r ? 340 : 150);
      continue;
    }
    // Everything holds its breath, and one card begins to shake.
    await st.wait(rush ? 120 : 420);
    card.querySelector('.cover')!.replaceChildren(gear().seal(color(p)));
    card.classList.add('omen');
    st.el.classList.add('dusk');
    kit.omen(color(p));
    snd.omen(r, OMEN[r] / 1000);
    await st.wait(OMEN[r]);
    snd.cut();
    const who = portrait(app, p, SP[p.id].name, says(p)), hint = h('p', { class: 'hint' }, said('Tap to go on')), box = h('div', { class: 'guest' }, who, hint), from = card.getBoundingClientRect();
    st.el.append(box);
    st.el.classList.add('solo');
    await meet(app, st, kit, p, who, from);
    await st.wait(420);
    hint.classList.add('on');
    await st.wait(Infinity);
    box.remove();
    snd.flip(k++, 1);
    await new Promise<void>((ok) => kit.leave(card.getBoundingClientRect(), ok));
    card.classList.remove('omen', 'down');
    card.classList.add('home');
    st.el.classList.remove('solo', 'dusk');
    await st.wait(260);
  }
  await st.wait(rush ? 60 : 200);
  ready(two);
}

/** A stray that came along, or somebody who came in through the gate. */
export function boundSheet(app: App, p: A.Pull, how = 'follows you home'): void {
  const free = p.isNew && app.s.team.length < app.st.slots && !app.s.run, st = stage(), kit = gear().rift(st.el, false, app.shakeOn);
  const who = portrait(app, p, `${SP[p.id].name} ${how}`, SP[p.id].lore), two = buttons(app, free ? { text: 'Add to team', go: () => app.join(p.id) } : null);
  st.el.append(h('div', { class: 'guest' }, who, two));
  app.openModal(st.el);
  void meet(app, st, kit, p, who, null, 1).then(() => st.wait(300)).then(() => ready(two));
  afterPull(app, [p]);
}
