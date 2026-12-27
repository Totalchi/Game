import * as L from '../core/letters';
import * as P from '../core/pen';
import { cardOf, markOf, startDuel } from '../core/duel';
import { REGIONS, SP, WHO } from '../core/data';
import { TWIST, TWISTS, type TwistId } from '../core/hard';
import { NAME_MAX, cleanName } from '../core/saga';
import { debrief, type Fight } from '../core/fight';
import { h, icon, said, sprite, toast } from './dom';
import { still } from './creatures';
import { portrait } from './portraits';
import { face, glyph } from './panels';
import { twistBox } from './battle';
import { apple, copyText, installed } from './keep';
import type { App } from './app';

/** Letters: three of yours against three of a friend, without a server and without having to be there at the same time. */
const from = (name: string): string => name || 'A friend';
const EVEN = 'Bring your own three, just as they are. The others are about as strong.';
export const lettersOpen = (app: App): boolean => app.s.best >= L.LETTERS_AT && Object.keys(app.s.owned).length >= 3;
export const post = (app: App): number => (lettersOpen(app) && !app.practising ? L.waiting(app.s.post) + P.unread(app.s.post, app.s.best).length : 0);
export function postLine(app: App): string {
  const p = app.s.post, got = p.kept.find((k) => !k.mine && !k.own), pen = P.unread(p, app.s.best)[0];
  return got ? `${from(got.name)} is waiting for you` : pen ? `${WHO[pen.who]} wrote to you` : 'Send three creatures to a friend';
}
const shut = (app: App): void => { app.snd.tap(); app.closeModal(); };
const parade = (team: readonly L.Card[]): HTMLElement => h('div', { class: 'three' }, ...team.map((c) => h('div', {}, sprite(still(c.sp, 2, c.skin)), h('b', {}, SP[c.sp].name), glyph(SP[c.sp].el))));
/** Two results under each other, the better one in gold. */
function marks(a: { name: string; mark: L.Mark }, b: { name: string; mark: L.Mark } | null): HTMLElement {
  const row = (x: { name: string; mark: L.Mark }, on: boolean): HTMLElement => h('div', { class: on ? 'on' : '' }, h('b', {}, x.name), h('span', {}, h('i', {}, String(x.mark.rounds)), x.mark.rounds === 1 ? 'round' : 'rounds'), h('span', {}, h('i', {}, String(x.mark.up)), 'standing'), h('span', {}, h('i', {}, `${x.mark.hp}%`), 'health'));
  const d = b ? L.better(a.mark, b.mark) : 0;
  return h('div', { class: 'marks' }, row(a, d > 0), b ? row(b, d < 0) : null);
}

// ---------------------------------------------------------------- the box
export function letterbox(app: App): void {
  const s = app.s, p = s.post, kept = p.kept, pens = P.pensHere(s.best);
  const row = (cls: string, pic: Node, name: string, sub: string, go: () => void): HTMLElement => h('button', { class: `mailrow ${cls}`, onclick: () => { app.snd.tap(); go(); } }, pic, h('span', {}, h('b', {}, name), h('small', {}, sub)), icon('chevron-right'));
  const lead = (k: L.Kept): HTMLElement => sprite(still(k.team[0].sp, 2, k.team[0].skin));
  const line = (k: L.Kept): HTMLElement => {
    if (k.mine) { const n = k.back.length, ahead = k.back.filter((x) => L.better(k.mark, x.mark) >= 0).length; return row('mine', lead(k), `Yours: ${TWIST[k.rule].name}`, n ? `${n} answer${n === 1 ? '' : 's'}. ${ahead === n ? 'Your result still stands' : `Beaten by ${k.back.filter((x) => L.better(k.mark, x.mark) < 0).map((x) => from(x.name)).join(', ')}`}` : 'No answer yet', () => sendSheet(app, k, false)); }
    return row(k.own ? '' : 'new', lead(k), from(k.name), !k.own ? `${TWIST[k.rule].name}. Waiting for you` : L.better(k.own, k.mark) > 0 ? 'You did better' : L.better(k.own, k.mark) < 0 ? 'Won, but they did better' : 'Exactly as good', () => letterSheet(app, k));
  };
  const pen = (x: P.Pen): HTMLElement => { const m = p.folk[x.id]; return row(m ? '' : 'new', sprite(portrait(x.who)), WHO[x.who], !m ? `${TWIST[x.rule].name}. Waiting for you` : L.better(m, x.mark) > 0 ? 'You did better' : `Won. To beat: ${L.markText(x.mark)}`, () => penSheet(app, x)); };
  const fresh = [...kept.filter((k) => !k.mine && !k.own).map(line), ...P.unread(p, s.best).map(pen)], rest = [...kept.filter((k) => k.mine || k.own).map(line), ...pens.filter((x) => p.folk[x.id]).map(pen)], score = L.tally(p);
  app.openModal(app.sheet('letterbox', h('h2', {}, 'Letters'), h('p', {}, `Send three of your creatures to a friend. They fight them with three of their own, whenever it suits them, and see who does better. Whoever you fight is always about as strong as you are.`),
    h('div', { class: 'two' }, h('button', { class: 'btn', onclick: () => { app.snd.tap(); writeSheet(app); } }, icon('pen-line'), 'Write'), h('button', { class: 'btn ghost', onclick: () => { app.snd.tap(); pasteSheet(app); } }, icon('clipboard-copy'), 'Paste')),
    ...score.map((x) => h('p', { class: 'score' }, h('b', {}, 'You'), h('i', {}, `${x.won} – ${x.lost}`), h('b', {}, x.name))),
    fresh.length ? h('h3', {}, 'To open') : null, ...fresh, rest.length ? h('h3', {}, 'Kept') : null, ...rest,
    h('p', { class: 'note' }, said('A letter is a link. Got one? Open it, or copy it and tap Paste.')),
    h('button', { class: 'link', 'data-go': true, onclick: () => shut(app) }, 'Close')));
}
/** On an iPhone a link opens in Safari, where the game from the home screen does not exist. Copy and paste always work. */
function pasteSheet(app: App): void {
  const box = h('textarea', { rows: 3, spellcheck: 'false', 'aria-label': 'Letter', placeholder: 'Paste the message or the link here' });
  const load = (t: string): void => { const l = L.read(t); if (l) incoming(app, l); else { app.snd.deny(); toast('There is no whole letter in that. Copy the message again', 'bad'); } };
  app.openModal(app.sheet('safe', h('h2', {}, 'Paste a letter'), h('p', {}, 'Copy the message your friend sent, then come back here.'),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { const r = navigator.clipboard?.readText?.(); if (r) r.then(load, () => box.focus()); else box.focus(); } }, icon('clipboard-copy'), 'Paste'), box,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => letterbox(app) }, 'Back'), h('button', { class: 'btn ghost', onclick: () => load(box.value) }, 'Open it'))));
}

// ---------------------------------------------------------------- choosing
const mine = (app: App): string[] => Object.keys(app.s.owned).sort((a, b) => Number(app.s.team.includes(b)) - Number(app.s.team.includes(a)) || app.s.owned[b].lv - app.s.owned[a].lv || Number(!!app.s.owned[b].look) - Number(!!app.s.owned[a].look));
/** Everything you own, with the chosen ones in gold. A fourth one takes the place of the first. */
const grid = (app: App, team: readonly string[], draw: (t: string[]) => void): HTMLElement => h('div', { class: 'choose lots' }, ...mine(app).map((id) => { const on = team.includes(id); return h('button', { class: on ? 'on' : '', 'aria-pressed': String(on), onclick: () => { app.snd.tap(); draw(on ? team.filter((q) => q !== id) : team.length === 3 ? [...team.slice(1), id] : [...team, id]); } }, glyph(SP[id].el), face(app, id), h('b', {}, SP[id].name), h('small', {}, SP[id].role)); }));
const more = (n: number): string => (n === 3 ? 'Your three' : `Choose ${3 - n} more`);
function writeSheet(app: App, team: string[] = [], rule: TwistId = 'echo'): void {
  const full = team.length === 3;
  app.openModal(app.sheet('write', h('h2', {}, 'Write a letter'), h('p', {}, 'Who should your friend fight? They come in their own colours and regalia.'), h('h3', {}, more(team.length)), grid(app, team, (t) => writeSheet(app, t, rule)),
    h('div', { class: 'two foot' }, h('button', { class: 'btn ghost', onclick: () => { app.snd.tap(); letterbox(app); } }, 'Back'), h('button', { class: `btn ${full ? '' : 'ghost'}`, 'data-go': true, onclick: () => {
      if (!full) { app.snd.deny(); toast('Choose three creatures'); return; }
      app.snd.tap();
      ruleSheet(app, team, rule);
    } }, 'Next'))));
}
function ruleSheet(app: App, team: string[], rule: TwistId): void {
  const cards = team.map((id) => cardOf(app.s, id));
  app.openModal(app.sheet('rulesheet', h('h2', {}, 'Which rule?'), h('p', {}, 'Choose one that suits these three.'), parade(cards), h('div', { class: 'rulepick' }, ...TWISTS.map((t) => h('button', { class: t.id === rule ? 'on' : '', 'aria-pressed': String(t.id === rule), onclick: () => { app.snd.tap(); ruleSheet(app, team, t.id); } }, icon(t.icon), t.name))), twistBox(rule),
    h('div', { class: 'two foot' }, h('button', { class: 'btn ghost', onclick: () => { app.snd.tap(); writeSheet(app, team, rule); } }, 'Back'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.snd.tap(); if (!app.engaged()) own(app, cards, rule, 1 + Math.floor(Math.random() * 0x7ffffffe), () => ruleSheet(app, team, rule)); } }, 'Next'))));
}
function pickSheet(app: App, title: string, text: string, foes: readonly L.Card[], rule: TwistId, back: () => void, go: (team: string[]) => void, team: string[]): void {
  const full = team.length === 3;
  app.openModal(app.sheet('pick', h('h2', {}, title), h('p', {}, text), parade(foes), h('p', { class: 'ruleline' }, icon(TWIST[rule].icon), h('span', {}, h('b', {}, TWIST[rule].name), ` ${TWIST[rule].answer}`)), h('h3', {}, more(team.length)), grid(app, team, (t) => pickSheet(app, title, text, foes, rule, back, go, t)),
    h('div', { class: 'two foot' }, h('button', { class: 'btn ghost', onclick: () => { app.snd.tap(); back(); } }, 'Back'), h('button', { class: `btn ${full ? '' : 'ghost'}`, 'data-go': true, onclick: () => { if (!full) { app.snd.deny(); toast('Choose three creatures'); return; } app.close(() => go(team)); } }, 'Fight'))));
}
const usual = (app: App, last?: readonly L.Card[] | null): string[] => { const t = (last?.map((c) => c.sp) ?? app.s.team).filter((id) => app.s.owned[id]).slice(0, 3); return t.length === 3 ? t : [...t, ...mine(app).filter((id) => !t.includes(id))].slice(0, 3); };
const fight = (app: App, team: string[], foes: readonly L.Card[], rule: TwistId, seed: number, title: string, done: (won: boolean, f: Fight) => void): void => {
  // The rule stood on the page before this one, so nobody needs it twice.
  if (!app.s.seen.includes('w' + rule)) app.s.seen.push('w' + rule);
  app.duel(startDuel(app.s, team, foes, rule, seed), title, REGIONS[seed % REGIONS.length].id, done);
};
const fell = (app: App, f: Fight, again: () => void, other: () => void): void => app.lost(f, again, '', debrief(f).tip, { text: 'Choose another three', go: other }, 'You lost nothing, and you can try as often as you like. Nobody hears about it.');

// ---------------------------------------------------------------- yours
/** Nothing goes out that you have not beaten yourself. */
function own(app: App, foes: L.Card[], rule: TwistId, seed: number, back: () => void, team = usual(app), had: L.Mark | null = null): void {
  const pick = (t = team): void => pickSheet(app, 'Now beat them yourself', 'Only then can the letter go out. Your friend tries to do better than you.', foes, rule, back, go, t);
  const go = (t: string[]): void => fight(app, t, foes, rule, seed, 'Your own letter', (won, f) => {
    if (!won) return fell(app, f, () => go(t), () => pick(t));
    const m = markOf(f), best = had && L.better(had, m) >= 0 ? had : m, k = L.post(app.s.post, seed, rule, foes, best);
    app.snd.fanfare(true);
    app.later(() => sendSheet(app, k, true, () => own(app, foes, rule, seed, () => sendSheet(app, k, false), t, best), m));
  });
  pick();
}
function message(app: App, k: L.Kept, l: L.Letter): string {
  const link = location.href.split('#')[0].split('?')[0] + L.write(l), names = k.team.map((c) => SP[c.sp].name).join(', ');
  const a = l.answer;
  if (!a) return `${app.s.post.sign ? `${app.s.post.sign} sent you a letter` : 'A letter for you'} from Wardbound: ${names}. I beat them in ${k.mark.rounds} rounds. Can you?\n${link}`;
  const d = L.better(a.mark, l.mark);
  return `Your letter from Wardbound is answered. ${d > 0 ? `I beat your three in ${a.mark.rounds} rounds, and that is better than you did.` : d < 0 ? `I beat your three in ${a.mark.rounds} rounds. You still did better.` : 'I did exactly as well as you.'}\n${link}`;
}
/** Shares it where a phone can, copies it everywhere else. True once it is out of our hands. */
async function deliver(text: string): Promise<boolean> {
  if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return true; } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return false; }
  }
  const ok = await copyText(text);
  toast(ok ? 'Copied. Paste it in a message' : 'Your browser does not let me copy. Take the text below', ok ? 'gold' : 'bad');
  return ok;
}
/** One thank-you per kind, ever: sending letters around must never be work. */
function thanks(app: App, id: string): boolean {
  if (app.s.seen.includes(id)) return false;
  app.s.seen.push(id);
  app.s.keys++;
  app.refresh();
  return true;
}
/** The signature, and the buttons to get a letter out of the door. */
function outbox(app: App, k: L.Kept, make: () => L.Letter, first: () => void): HTMLElement[] {
  const p = app.s.post, box = h('input', { type: 'text', maxlength: NAME_MAX, value: p.sign || app.s.name, 'aria-label': 'Signed', placeholder: 'Your name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' }), raw = h('textarea', { rows: 3, readonly: true, class: 'none', 'aria-label': 'The letter' });
  const text = (): string => { p.sign = cleanName(box.value); if (k.mine) k.name = p.sign; box.value = p.sign; app.persist(); const t = message(app, k, make()); raw.value = t; return t; };
  const out = (ok: boolean): void => { if (ok) first(); else raw.classList.remove('none'); };
  const share = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
  return [h('label', { class: 'sign' }, h('span', {}, 'Signed'), box), h('p', { class: 'note' }, 'Whoever gets the link sees this name. You can leave it empty.'),
    h('div', { class: share ? 'two' : 'one' }, share ? h('button', { class: 'btn ghost', onclick: () => { const t = text(); void copyText(t).then((ok) => { toast(ok ? 'Copied. Paste it in a message' : 'Take the text below', ok ? 'gold' : 'bad'); out(ok); }); } }, icon('clipboard-copy'), 'Copy') : null, h('button', { class: 'btn', 'data-go': true, onclick: () => { void deliver(text()).then(out); } }, icon('send'), 'Send')), raw];
}
function sendSheet(app: App, k: L.Kept, fresh: boolean, again: (() => void) | null = null, now: L.Mark | null = null): void {
  const rows = k.back.map((a) => marks({ name: 'You', mark: k.mark }, { name: from(a.name), mark: a.mark })), retry = again ? h('button', { class: 'link', onclick: () => app.close(again) }, 'Try for a better result first') : null;
  app.openModal(app.sheet('sendit', h('h2', {}, fresh ? 'It can go out' : 'Your letter'), fresh && now && L.better(k.mark, now) > 0 ? h('p', {}, `This time ${L.markText(now)}. Your best one stands.`) : fresh ? h('p', {}, 'You beat them yourself. This is what your friend has to do better:') : null, parade(k.team), h('p', { class: 'ruleline' }, icon(TWIST[k.rule].icon), h('span', {}, h('b', {}, TWIST[k.rule].name), ` ${TWIST[k.rule].text}`)),
    ...(rows.length ? rows : [marks({ name: 'You', mark: k.mark }, null)]),
    ...outbox(app, k, () => ({ seed: k.seed, rule: k.rule, team: k.team, name: app.s.post.sign, mark: k.mark, answer: null }), () => { retry?.remove(); if (thanks(app, 'post:sent')) { app.snd.buy(); toast('Your first letter: 1 rift key', 'gold'); } }), retry,
    h('button', { class: 'link', onclick: () => { app.snd.tap(); letterbox(app); } }, 'To your letters')));
}

// ---------------------------------------------------------------- theirs
/** On an iPhone the game on the home screen cannot see what Safari opened. */
const carry = (l: L.Letter): HTMLElement | null => (apple() && !installed() ? h('div', { class: 'carry' }, h('p', {}, 'Do you play from your home screen? Copy the letter, and tap Letters, then Paste over there.'), h('button', { class: 'btn ghost', onclick: () => { void copyText(location.href.split('#')[0].split('?')[0] + L.write(l)).then((ok) => toast(ok ? 'Copied' : 'Copy the message itself', ok ? 'gold' : 'bad')); } }, icon('clipboard-copy'), 'Copy the letter')) : null);
const plain = (k: L.Kept): L.Letter => ({ seed: k.seed, rule: k.rule, team: k.team, name: k.name, mark: k.mark, answer: null });
function letterSheet(app: App, k: L.Kept, note = false): void {
  const open = lettersOpen(app), name = from(k.name);
  app.openModal(app.sheet('letter', h('div', { class: 'bigcharm' }, icon(k.own ? 'mail-open' : 'mail')), h('h2', {}, k.own ? `The letter from ${name}` : `${name} wrote to you`), h('p', {}, open ? 'Beat these three with three of your own.' : 'Beat these three, with three creatures of your own.'), parade(k.team), open ? twistBox(k.rule) : null,
    marks({ name, mark: k.mark }, k.own ? { name: 'You', mark: k.own } : null),
    open ? null : h('p', { class: 'ruleline' }, icon('hourglass'), h('span', {}, app.s.best ? `It waits for you. From stage ${L.LETTERS_AT} on, with three creatures, you can answer it.` : 'It waits for you. First you need three creatures, and that takes a few minutes.')), note ? carry(plain(k)) : null,
    k.own ? h('button', { class: 'link', onclick: () => { app.snd.tap(); wonSheet(app, k, null, false); } }, 'Send your answer') : null,
    open ? h('div', { class: 'two foot' }, h('button', { class: 'btn ghost', onclick: () => shut(app) }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.snd.tap(); answer(app, k); } }, k.own ? 'Try again' : 'Choose three')) : h('div', { class: 'one foot' }, h('button', { class: 'btn', 'data-go': true, onclick: () => shut(app) }, app.s.best ? 'Good' : 'Let’s go'))));
}
function answer(app: App, k: L.Kept, team = usual(app, k.with)): void {
  if (app.engaged()) return;
  const name = from(k.name), pick = (t = team): void => pickSheet(app, `Against ${name}`, `${EVEN} To beat: ${L.markText(k.mark)}.`, k.team, k.rule, () => letterSheet(app, k), go, t);
  const go = (t: string[]): void => fight(app, t, k.team, k.rule, k.seed, `Letter from ${name}`, (won, f) => {
    if (!won) return fell(app, f, () => go(t), () => pick(t));
    const m = markOf(f), up = L.tried(k, m, t.map((id) => cardOf(app.s, id)));
    app.snd.fanfare(true);
    const key = thanks(app, 'post:won');
    app.later(() => wonSheet(app, k, m, up, () => go(t), key));
  });
  pick();
}
function wonSheet(app: App, k: L.Kept, m: L.Mark | null, up: boolean, again: (() => void) | null = null, key = false): void {
  const d = L.better(k.own!, k.mark), name = from(k.name);
  app.openModal(app.sheet('sendit', h('h2', {}, d > 0 ? `Better than ${name}` : d < 0 ? 'You beat them' : 'Exactly as good'), m && !up ? h('p', {}, `This time ${L.markText(m)}. Your best one stands.`) : h('p', {}, d > 0 ? 'Time to let them know.' : d < 0 ? `${name} needed less. Your answer still counts, and so does another try.` : 'Nobody will believe this.'),
    marks({ name: 'You', mark: k.own! }, { name, mark: k.mark }), key ? h('p', { class: 'keyline' }, icon('gift'), 'For your first answer: 1 rift key') : null, h('h3', {}, 'Your answer'), h('p', { class: 'note' }, `It takes both results back to ${name}.`), ...outbox(app, k, () => L.answerOf(app.s.post, k)!, () => undefined),
    again ? h('button', { class: 'link', onclick: () => app.close(again) }, 'Try again') : null, h('button', { class: 'link', onclick: () => { app.snd.tap(); writeSheet(app); } }, 'Write one of your own')));
}
/** Somebody answered. The link holds both results, so it says something even where the letter itself is unknown. */
function answerSheet(app: App, l: L.Letter, k: L.Kept | null): void {
  const a = l.answer!, name = from(a.name), d = L.better(l.mark, a.mark), me = k ? 'You' : from(l.name);
  app.openModal(app.sheet('letter', h('div', { class: 'bigcharm' }, icon('mail-open')), h('h2', {}, `${name} answered`), h('p', {}, d > 0 ? `They won, but ${k ? 'your' : 'the'} result still stands.` : d < 0 ? 'And did better.' : 'Exactly as good. What are the odds?'), marks({ name: me, mark: l.mark }, { name, mark: a.mark }), h('h3', {}, `The three of ${name}`), parade(a.team), carry(l),
    lettersOpen(app) ? h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => shut(app) }, 'Close'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.snd.tap(); writeSheet(app); } }, 'Write again')) : h('button', { class: 'btn', 'data-go': true, onclick: () => shut(app) }, 'Close')));
}
function incoming(app: App, l: L.Letter): void {
  const got = L.receive(app.s.post, l);
  app.persist();
  app.snd.good();
  if (got.kind === 'answer') answerSheet(app, l, got.k);
  else if (got.kind === 'mine') { sendSheet(app, got.k, false); toast('This is your own letter. Send it to somebody'); }
  else letterSheet(app, got.k, true);
}
/** A link with a letter in it. The address is cleaned at once, so that a reload does not open it again. */
export function openLink(app: App): void {
  if (!location.hash.startsWith('#letter=')) return;
  const l = L.read(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  app.later(() => { if (l) incoming(app, l); else toast('This letter did not arrive whole. Ask for it again', 'bad'); });
}
/** The first moment you can answer: whatever was waiting opens by itself. */
export function postman(app: App): void {
  if (app.s.seen.includes('post:open') || !lettersOpen(app)) return;
  app.s.seen.push('post:open');
  const k = app.s.post.kept.find((x) => !x.mine && !x.own);
  if (k) app.later(() => letterSheet(app, k));
}

// ---------------------------------------------------------------- from people at home
function penSheet(app: App, x: P.Pen): void {
  const s = app.s, m = s.post.folk[x.id] ?? null, foes = P.cardsOf(x), name = WHO[x.who];
  const pick = (t: string[]): void => pickSheet(app, `Against ${name}`, `${EVEN} To beat: ${L.markText(x.mark)}.`, foes, x.rule, () => penSheet(app, x), go, t);
  const go = (t: string[]): void => fight(app, t, foes, x.rule, x.seed, `Letter from ${name}`, (won, f) => {
    if (!won) return fell(app, f, () => go(t), () => pick(t));
    const now = markOf(f), got = P.answerPen(s, x, now), d = L.better(now, x.mark);
    app.snd.fanfare(true);
    app.later(() => app.openModal(app.sheet('letter', h('h2', {}, d > 0 ? `Better than ${name}` : 'You beat them'), h('div', { class: 'paper' }, sprite(portrait(x.who)), h('p', {}, x.after)), marks({ name: 'You', mark: now }, { name, mark: x.mark }),
      got.keys ? h('p', { class: 'keyline' }, icon('gift'), 'In the envelope: 1 rift key') : null, got.insight ? h('p', { class: 'keyline' }, icon('gift'), `For doing better: ${got.insight} insight`) : d <= 0 ? h('p', { class: 'note' }, `Do better than ${name} for ${P.PEN_PAY.insight} insight.`) : null,
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.close(() => go(t)) }, 'Again'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.snd.tap(); letterbox(app); } }, 'Good')))));
  });
  app.openModal(app.sheet('letter', h('h2', {}, `A letter from ${name}`), h('div', { class: 'paper' }, sprite(portrait(x.who)), ...x.lines.map((t) => h('p', {}, t))), h('p', { class: 'why1' }, icon('swords'), h('span', {}, h('b', {}, 'A friendly fight, by letter'), h('small', {}, m ? 'For fun, or for a better result.' : `Beat the three of ${name} with three of yours, for a rift key. Losing costs nothing.`))), parade(foes), twistBox(x.rule), marks({ name, mark: x.mark }, m ? { name: 'You', mark: m } : null),
    h('div', { class: 'two foot' }, h('button', { class: 'btn ghost', onclick: () => { app.snd.tap(); letterbox(app); } }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.snd.tap(); if (!app.engaged()) pick(usual(app)); } }, m ? 'Try again' : 'Choose three'))));
}
