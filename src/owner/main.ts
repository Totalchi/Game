import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import './style.css';
import { readReport, type Report } from '../core/journey';
import { drop, mins, stats } from '../core/stats';

/** The page for the makers: where do people stop? It shows nothing without the password, and keeps neither of the two. */
declare const __SERVER__: string;
const root = document.getElementById('owner')!, DAY = 864e5;
type Kid = Node | string | null;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, v);
  e.append(...kids.filter((x): x is Node | string => x !== null));
  return e;
}
interface Row { first: number; seen: number; code: Report }
interface Book { players: Row[]; words: Row[]; total: number; bells: number; rung: number; back: number }
const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.map((x) => ({ first: n(x?.first), seen: n(x?.seen), code: readReport(x?.code) })) : []);

const bars = (list: { name: string; n: number; more?: string }[], of: number): HTMLElement => el('div', { class: 'bars' }, ...list.map((x) => el('div', {}, el('span', {}, x.name), el('b', {}, `${x.n} (${Math.round((x.n / Math.max(1, of)) * 100)}%)`), el('i', { style: `--w:${(x.n / Math.max(1, of)) * 100}%`, 'aria-hidden': 'true' }), x.more ? el('small', {}, x.more) : null)));
const tile = (v: string, name: string): HTMLElement => el('div', {}, el('b', {}, v), el('span', {}, name));

const PICKS = [
  { id: 'gone', name: 'Not seen for a week', is: (r: Row, now: number) => now - r.seen >= 7 * DAY },
  { id: 'here', name: 'Seen this week', is: (r: Row, now: number) => now - r.seen < 7 * DAY },
  { id: 'all', name: 'Everybody', is: () => true },
] as const;
function show(b: Book, pick: (typeof PICKS)[number]['id']): void {
  const now = Date.now(), who = b.players.filter((r) => PICKS.find((p) => p.id === pick)!.is(r, now)), s = stats(who.map((r) => r.code)), fall = drop(s), said = stats(b.words.map((r) => r.code));
  const top = s.stops[0];
  root.replaceChildren(...([el('h1', {}, 'Where players stop'),
    el('div', { class: 'pick', role: 'group', 'aria-label': 'Which players' }, ...PICKS.map((p) => { const x = el('button', { type: 'button', 'aria-pressed': String(p.id === pick) }, `${p.name}: ${b.players.filter((r) => p.is(r, now)).length}`); x.addEventListener('click', () => show(b, p.id)); return x; })),
    s.n ? el('section', { class: 'say' }, el('h2', {}, 'In short'), el('p', {}, fall ? `The biggest loss is between “${fall.from}” and “${fall.to}”: ${fall.lost} of ${fall.of} did not get there.` : 'Nobody dropped out at one clear point yet.'), top && s.n >= 5 ? el('p', {}, `The largest group is at stage ${top.stage}: ${top.n} of ${s.n}.`) : null, s.n < 5 ? el('p', { class: 'soft' }, 'Fewer than five players: read this as stories, not as numbers.') : s.n < 30 ? el('p', { class: 'soft' }, 'Fewer than thirty players: a few people can still change this picture.') : null)
      : el('section', {}, el('p', {}, b.total ? 'Nobody in this group.' : 'Nobody has said yes yet. As soon as somebody does, their diary shows up here.')),
    s.n ? el('div', { class: 'tiles' }, tile(String(s.best), 'stage, in the middle'), tile(mins(s.play), 'played, in the middle'), tile(mins(s.first.mid), 'first visit, in the middle'), tile(`${Math.round((s.again / s.n) * 100)}%`, 'came back on another day')) : null,
    s.n ? el('section', {}, el('h2', {}, 'How far they came'), el('p', { class: 'soft' }, 'The time is how long they had played by then.'), bars(s.steps.map((x) => ({ name: x.name, n: x.hit, more: x.after === null ? '' : `after ${mins(x.after)}` })), s.n)) : null,
    s.n ? el('section', {}, el('h2', {}, 'Where they are now'), bars(s.stops.map((x) => ({ name: `Stage ${x.stage}`, n: x.n, more: `Last seen: ${x.places.slice(0, 3).join('; ')}${x.places.length > 3 ? ' and elsewhere' : ''}. Lost there: ${mids(x.lost)}` })), s.n)) : null,
    s.slow.length ? el('section', {}, el('h2', {}, 'Slowest stages'), el('p', { class: 'soft' }, 'Playing time since the stage before.'), el('div', { class: 'bars' }, ...s.slow.map((x) => el('div', {}, el('span', {}, `Stage ${x.stage}`), el('b', {}, mins(x.secs)))))) : null,
    el('section', {}, el('h2', {}, 'Letters'), said.n ? el('p', { class: 'soft' }, `${said.n} letter${said.n === 1 ? '' : 's'}${said.fun ? `. Fun: ${said.fun.mean.toFixed(1)} of 5` : ''}.`) : el('p', { class: 'soft' }, 'Nobody has written yet.'), said.whys.length ? bars(said.whys, said.n) : null, ...said.words.map((x) => el('blockquote', {}, x.text, el('small', {}, `Stage ${x.stage}`)))),
    el('section', {}, el('h2', {}, 'The bell'), el('p', {}, b.bells ? `${b.bells} player${b.bells === 1 ? ' lets' : 's let'} us ring. We rang ${b.rung} time${b.rung === 1 ? '' : 's'}, and ${b.back} time${b.back === 1 ? '' : 's'} somebody came back within a day.` : 'Nobody has asked for the bell yet.')),
    el('p', { class: 'soft' }, `${b.total} player${b.total === 1 ? '' : 's'} said yes to counting. Everybody who said no, or left before stage 2, is missing here, so the real loss at the start is bigger.${b.total > b.players.length ? ` This page shows the latest ${b.players.length}.` : ''}`)] as Kid[]).filter((x): x is Node => x !== null));
}
const mids = (v: number[]): string => { const s = v.slice().sort((a, b) => a - b), m = s[Math.floor((s.length - 1) / 2)] ?? 0; return `${m} time${m === 1 ? '' : 's'}, in the middle`; };

function door(note = ''): void {
  if (!__SERVER__) return root.replaceChildren(el('h1', {}, 'Where players stop'), el('section', {}, el('p', {}, 'The server is not online yet. How to switch it on is in server/README.md.')));
  // A name field lets the phone remember the password in its own safe.
  const key = el('input', { type: 'password', name: 'password', autocomplete: 'current-password', 'aria-label': 'Password', placeholder: 'Password', required: '' }), say = el('p', { class: 'soft', role: 'status' }, note || 'This page is for the makers of the game.'), go = el('button', { class: 'go' }, 'Open');
  const form = el('form', {}, say, el('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'wardbound', hidden: '' }), key, go);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    go.disabled = true;
    void open(key.value).then((r) => { if (typeof r === 'string') { go.disabled = false; say.textContent = r; key.select(); } else show(r, r.players.some((x) => PICKS[0].is(x, Date.now())) ? 'gone' : 'all'); });
  });
  root.replaceChildren(el('h1', {}, 'Where players stop'), form);
}
async function open(key: string): Promise<Book | string> {
  try {
    const r = await fetch(`${__SERVER__}/see`, { method: 'POST', body: JSON.stringify({ key }), credentials: 'omit', headers: { 'content-type': 'text/plain' } });
    if (r.status === 401) return 'That is not the password.';
    if (r.status === 429) return 'Too many tries. Wait ten minutes.';
    if (r.status === 404) return 'There is no password on the server yet, or it is shorter than 12 characters. See server/README.md.';
    if (!r.ok) return 'The server did not answer well. Try again in a minute.';
    const b = (await r.json()) as Record<string, unknown>;
    return { players: rows(b.players), words: rows(b.words), total: n(b.total), bells: n(b.bells), rung: n(b.rung), back: n(b.back) };
  } catch { return 'The server cannot be reached. Are you online?'; }
}
door();
