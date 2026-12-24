import { CHARM, SP, SPECIES, WARDS } from '../core/data';
import * as K from '../core/dice';
import { diceEvery } from '../core/folk';
import { fmt } from '../core/num';
import { h, icon, toast } from './dom';
import { boundSheet, glyph } from './panels';
import type { App } from './app';

const face = (n: number): HTMLElement => (n === K.STAR ? h('span', { class: 'df star' }, icon('star')) : n === K.HOLLOW ? h('span', { class: 'df hol' }, icon('skull')) : h('span', { class: 'df' }, glyph(WARDS[n])));
const FACE_NAME = [...WARDS.map((w) => w[0].toUpperCase() + w.slice(1)), 'Star', 'Hollow'];
function prizeText(app: App, rung: number): string {
  const p = K.prizeAt(app.s, rung), out: string[] = [];
  if (rung === K.RUNGS.length) return SPECIES.some((x) => (x.rarity === 'rare' || x.rarity === 'epic') && !app.s.owned[x.id]) ? 'Someone new' : 'An Epic friend';
  if (p.keys) out.push('1 rift key');
  if (p.insight) out.push('1 insight');
  if (rung === 5) out.push('a charm');
  if (p.essence) out.push(`${fmt(p.essence)} essence`);
  if (p.goods) out.push(rung === 5 ? 'goods' : `${fmt(p.goods)} timber and stone`);
  return out.length > 1 ? `${out.slice(0, -1).join(', ')} and ${out[out.length - 1]}` : out[0];
}
const pctOf = (x: number): string => (x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`);

/** Three dice, three lanterns. Throw on, or take what you have. */
export function diceSheet(app: App): void {
  const s = app.s, d = s.dice;
  app.snd.tap();
  const cells = [0, 1, 2].map((i) => h('div', { class: 'die' }, face(d.last[i] ?? K.STAR)));
  const say = h('p', { class: 'dsay', role: 'status' }), lamps = h('div', { class: 'lamps' }), ladder = h('div', { class: 'ladder' }), foot = h('div', { class: 'two' }), odds = h('p', { class: 'note' });
  let busy = false;
  const alive = (): boolean => sheet.isConnected;
  function draw(text?: string): void {
    const rung = K.rungOf(d.pts), next = K.RUNGS[rung];
    lamps.replaceChildren(...Array.from({ length: K.LANTERNS }, (_, i) => h('span', { class: i < K.LANTERNS - d.out ? 'lit' : '' }, icon('flame'))));
    lamps.setAttribute('aria-label', `${K.LANTERNS - d.out} of ${K.LANTERNS} lanterns lit`);
    lamps.setAttribute('role', 'img');
    ladder.replaceChildren(...K.RUNGS.map((x, i) => h('div', { class: `${i < rung ? 'got' : ''} ${i === rung - 1 ? 'now' : ''}` }, h('b', {}, String(x)), h('span', {}, prizeText(app, i + 1)))).reverse());
    say.textContent = text ?? (d.on ? `${d.pts} points. ${next ? `${next - d.pts} more for the next prize.` : ''}` : d.left ? 'A sign is 1 point, a Star 2. Three the same: 5 extra and a lantern back. Three Stars: straight to the top.' : `Win fights to earn a game: ${Math.max(1, diceEvery(app.s) - d.n)} more to go.`);
    odds.textContent = d.on && d.pts < K.TOP ? `Next throw: ${pctOf(K.risk(d.out))} chance that the last lantern goes out.` : d.on ? 'You reached the top!' : 'A skull puts out a lantern. All three out? Then the pot is gone, and nothing else.';
    const roll = h('button', { class: `btn ${rung && d.on && d.pts < K.TOP ? 'ghost' : ''}`, 'data-go': true, onclick: () => go() }, d.on ? 'Throw again' : `Throw (${d.left} left)`);
    const take = h('button', { class: 'btn', onclick: stop }, `Take it: ${rung ? prizeText(app, rung) : ''}`);
    foot.replaceChildren(...(d.on ? [rung ? take : null, d.pts < K.TOP ? roll : null] : [d.left ? roll : null]).filter((x): x is HTMLButtonElement => !!x));
    close.textContent = d.on ? 'Keep this game for later' : 'Close';
  }
  function go(): void {
    if (busy) return;
    const t = K.throwDice(s);
    if (!t) { app.snd.deny(); return; }
    // The throw is saved before it is shown, so closing the game never changes it.
    app.persist();
    busy = true;
    foot.replaceChildren(h('button', { class: 'btn ghost', disabled: true }, '…'));
    say.textContent = '';
    odds.textContent = '';
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gap = calm ? 60 : 420;
    let k = 0;
    cells.forEach((c) => c.classList.add('roll'));
    const spin = window.setInterval(() => { cells.forEach((c, i) => { if (c.classList.contains('roll')) c.replaceChildren(face((k + i * 2) % K.FACES)); }); k++; }, 70);
    t.faces.forEach((f, i) => window.setTimeout(() => {
      if (!alive()) return;
      cells[i].classList.remove('roll');
      cells[i].replaceChildren(face(f));
      cells[i].setAttribute('aria-label', FACE_NAME[f]);
      cells[i].animate([{ transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 160, easing: 'ease-in' });
      if (f === K.HOLLOW) app.snd.miss(); else app.snd.tap();
    }, 380 + i * gap));
    window.setTimeout(() => {
      clearInterval(spin);
      busy = false;
      app.refresh();
      if (!alive()) return;
      sheet.classList.toggle('win', !!t.luck);
      if (t.luck) app.snd.fanfare(true);
      if (t.bust) { app.snd.shatter(); sheet.classList.add('lost'); }
      else sheet.classList.remove('lost');
      draw(t.bust ? `The last lantern went out. Jory slides you ${fmt(t.consolation)} essence anyway.` : t.luck === 'stars' ? 'Three Stars! Straight to the top!' : t.luck === 'triple' ? `Three the same! +${t.pts} points.` : `+${t.pts}. You have ${d.pts} points.`);
    }, 380 + 2 * gap + 260);
  }
  function stop(): void {
    if (busy) return;
    const rung = K.rungOf(d.pts), what = prizeText(app, rung), p = K.takePot(s);
    if (!p) return;
    app.refresh();
    app.persist();
    if (p.guest) { const g = p.guest; app.close(() => boundSheet(app, g)); return; }
    app.snd.fanfare(rung >= 4);
    toast(`Jory pays you ${p.charms.length ? what.replace('a charm', CHARM[p.charms[0]].name) : what}`, 'gold');
    draw(rung >= 4 ? '“Beautifully stopped,” says Jory.' : '“Safe is a word I should have learned sooner,” says Jory.');
  }
  const close = h('button', { class: 'link', onclick: () => { app.closeModal(); app.refresh(); } }, 'Close');
  const sheet = app.sheet('dice', h('h2', {}, 'Jory’s dice'), h('div', { class: 'table' }, h('div', { class: 'tl' }, lamps, h('div', { class: 'three' }, ...cells)), ladder), say, odds, foot, close);
  app.openModal(sheet);
  draw();
}
/** Shown on the road once Jory has moved in. */
export const diceLine = (app: App): string => { const d = app.s.dice; return d.on ? `A game is waiting at ${d.pts} points` : d.left ? `${d.left} game${d.left > 1 ? 's' : ''} earned` : `${Math.max(1, diceEvery(app.s) - d.n)} more win${Math.max(1, diceEvery(app.s) - d.n) > 1 ? 's' : ''} for the next game`; };
export const wishName = (app: App): string => (app.s.wish ? (app.s.owned[app.s.wish] ? SP[app.s.wish].name : 'someone you have not met') : '');
