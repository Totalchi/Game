import { CHARM, SP, SPECIES } from '../core/data';
import * as K from '../core/dice';
import { diceEvery } from '../core/folk';
import { fmt } from '../core/num';
import { diceTable } from './die';
import { h, icon, setText, toast, toggle } from './dom';
import { boundSheet } from './panels';
import type { App } from './app';

const FACE_NAME = ['a skull', '2', '3', '4', '5', '6'];
/** What waits on every rung of the ladder, as a picture. */
const SIGN = ['gem', 'tree-pine', 'sparkles', 'key', 'gift', 'paw-print'];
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

/** Throw three dice, add them up, and stop in time. */
export function diceSheet(app: App): void {
  const s = app.s, d = s.dice, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  app.snd.tap();
  const table = diceTable(), pops = h('div', { class: 'dpops', 'aria-hidden': 'true' }), lamps = h('div', { class: 'lamps', role: 'img' }), total = h('b', {}), sum = h('div', { class: 'dsum' }, total, h('small', {}, 'points'));
  const fill = h('i', {}), nodes = K.RUNGS.map((x, i) => h('button', { style: `left:${(x / K.TOP) * 100}%`, 'aria-label': `At ${x} points: ${prizeText(app, i + 1)}`, onclick: () => { if (busy) return; app.snd.tap(); peek = i; draw(); } }, icon(SIGN[i]), h('small', {}, String(x))));
  const say = h('p', { class: 'dsay', role: 'status' }), info = h('div', { class: 'dinfo' }), foot = h('div', { class: 'two' });
  let busy = false, peek = -1;
  const alive = (): boolean => sheet.isConnected;
  const line = (ic: string, name: string, text: string, cls = ''): HTMLElement => h('div', { class: cls }, icon(ic), h('span', {}, h('small', {}, name), h('b', {}, text)));
  function count(pts: number, out: number): void {
    setText(total, String(pts));
    fill.style.width = `${(pts / K.TOP) * 100}%`;
    nodes.forEach((n, i) => { n.classList.toggle('got', pts >= K.RUNGS[i]); n.classList.toggle('now', i === K.rungOf(pts) - 1); });
    lamps.replaceChildren(...Array.from({ length: K.LANTERNS }, (_, i) => h('span', { class: i < K.LANTERNS - out ? 'lit' : '' }, icon('flame'))));
    lamps.setAttribute('aria-label', `${K.LANTERNS - out} of ${K.LANTERNS} lanterns lit`);
  }
  function draw(text = ''): void {
    const rung = K.rungOf(d.pts), next = K.RUNGS[rung], more = Math.max(1, diceEvery(s) - d.n);
    count(d.pts, d.out);
    toggle(sum, 'none', !d.on);
    say.textContent = text || (d.on ? (rung ? 'Stop, or throw once more?' : `${next - d.pts} more points for the first prize.`) : d.left ? '' : `Win ${more} more fight${more > 1 ? 's' : ''} for a new game.`);
    toggle(say, 'none', !say.textContent);
    // Before a game the three rules, during a game what there is to choose between.
    info.replaceChildren(...(peek >= 0 ? [line(SIGN[peek], `At ${K.RUNGS[peek]} points`, prizeText(app, peek + 1))]
      : d.on ? [rung ? line(SIGN[rung - 1], 'Yours if you stop now', prizeText(app, rung), 'now') : null, next ? line(SIGN[rung], `At ${next} points, ${next - d.pts} more`, prizeText(app, rung + 1)) : null, d.pts < K.TOP ? line('skull', 'Chance to lose the pot with the next throw', pctOf(K.risk(d.out))) : null]
      : [line('dices', 'Throw three dice and add them up', 'The more points, the better the prize'), line('skull', 'A skull puts out a lantern', 'All three out? Then the pot is gone'), line('trophy', 'Three the same', 'Straight to the top prize')]).filter((x): x is HTMLElement => !!x));
    const roll = h('button', { class: `btn ${rung && d.on ? 'ghost' : ''}`, 'data-go': true, onclick: go }, d.on ? 'Throw again' : `Throw (${d.left} left)`);
    foot.replaceChildren(...(d.on ? [rung ? h('button', { class: 'btn', onclick: stop }, 'Stop and take it') : null, d.pts < K.TOP ? roll : null] : [d.left ? roll : null]).filter((x): x is HTMLButtonElement => !!x));
    setText(close, d.on ? 'Keep this game for later' : 'Close');
    peek = -1;
  }
  function go(): void {
    if (busy) return;
    const was = d.on ? d.pts : 0, dark = d.on ? d.out : 0, t = K.throwDice(s);
    if (!t) { app.snd.deny(); return; }
    // The throw is saved before it is shown, so closing the game never changes it.
    app.persist();
    busy = true;
    sheet.classList.remove('lost', 'win');
    foot.replaceChildren(h('button', { class: 'btn ghost', disabled: true }, 'Rolling…'));
    toggle(sum, 'none', false);
    count(was, dark);
    pops.replaceChildren();
    let pts = was, out = dark;
    table.el.setAttribute('aria-label', `Three dice: ${t.faces.map((f) => FACE_NAME[f]).join(', ')}`);
    table.roll(t.faces, calm, (hard) => { if (alive()) app.snd.clack(hard); }, (i) => {
      if (!alive()) return;
      // Every die is counted when it lies still.
      const f = t.faces[i], bad = f === K.SKULL;
      if (bad) { out = Math.min(K.LANTERNS, out + 1); app.snd.miss(); } else { pts = Math.min(K.TOP, pts + K.pipsOf(f)); app.snd.tap(); }
      count(pts, out);
      pops.append(h('b', { class: bad ? 'bad' : '', style: `left:${20 + i * 30}%` }, bad ? 'Lantern out' : `+${K.pipsOf(f)}`));
    }, () => {
      busy = false;
      app.refresh();
      if (!alive()) return;
      sheet.classList.toggle('win', t.luck);
      sheet.classList.toggle('lost', t.bust);
      if (t.luck) app.snd.fanfare(true);
      if (t.bust) app.snd.shatter();
      window.setTimeout(() => { if (alive() && !busy) draw(t.bust ? `The last lantern went out, and the pot is gone. Jory slides you ${fmt(t.consolation)} essence anyway.` : t.luck ? 'Three the same! Straight to the top!' : ''); }, calm ? 0 : t.bust || t.luck ? 700 : 320);
    });
  }
  function stop(): void {
    if (busy) return;
    const rung = K.rungOf(d.pts), what = prizeText(app, rung), p = K.takePot(s);
    if (!p) return;
    app.refresh();
    app.persist();
    pops.replaceChildren();
    if (p.guest) { const g = p.guest; app.close(() => boundSheet(app, g)); return; }
    app.snd.fanfare(rung >= 4);
    toast(`Jory pays you ${p.charms.length ? what.replace('a charm', CHARM[p.charms[0]].name) : what}`, 'gold');
    draw(rung >= 4 ? '“Beautifully stopped,” says Jory.' : '“Safe is a word I should have learned sooner,” says Jory.');
  }
  const close = h('button', { class: 'link', onclick: () => { app.closeModal(); app.refresh(); } }, 'Close');
  const sheet = app.sheet('dice', h('h2', {}, 'Jory’s dice'), h('div', { class: 'dtable' }, table.el, pops, lamps, sum), h('div', { class: 'dside' }, h('div', { class: 'dtrack' }, h('div', {}, fill), ...nodes), say, info, foot, close));
  app.openModal(sheet);
  table.rest(d.last.length === 3 ? d.last : [5, 3, 4]);
  draw();
}
/** Shown on the road once Jory has moved in. */
export const diceLine = (app: App): string => { const d = app.s.dice; return d.on ? `A game is waiting at ${d.pts} points` : d.left ? `${d.left} game${d.left > 1 ? 's' : ''} earned` : `${Math.max(1, diceEvery(app.s) - d.n)} more win${Math.max(1, diceEvery(app.s) - d.n) > 1 ? 's' : ''} for the next game`; };
export const wishName = (app: App): string => (app.s.wish ? (app.s.owned[app.s.wish] ? SP[app.s.wish].name : 'someone you have not met') : '');
