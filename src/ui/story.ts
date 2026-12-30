import { REGIONS } from '../core/data';
import { BELOW, CHAPTERS, NAME_MAX, QUESTIONS, VISION, answered, chapterNow, cleanName, cluesOf, missed, missedOf, landOf, partsOf } from '../core/saga';
import { papersNear, papersOf } from '../core/papers';
import { actLine, almost, chapterNo, decisions, paperPage } from './below';
import { LAMP_AT, OLD_DAYS } from '../core/olddays';
import type { State } from '../core/state';
import { awake } from './awake';
import { chapterBlocks, linesOf, onward, page, speakLine, wayBack } from './reader';
import { lampPage, oldPage } from './olddays';
import { big, h, icon, toast, toggle } from './dom';
import { entering } from './film/cards';
import { FILMS } from './film/films';
import { backdrop, known, picture } from './film/play';
import { prepare } from './film/talks';
import type { App } from './app';

/** The name of a chapter, over the road that leads into it, and then `on`. */
export function chapterCard(app: App, c: number, on = (): void => app.closeModal()): void {
  const x = CHAPTERS[c], act = actLine(c), out = app.episode;
  app.snd.surge();
  const el = h('div', { class: 'modal vision chapter', role: 'dialog', 'aria-modal': 'true', onclick: on }, backdrop(app, entering(app.s, landOf(c), c)), h('div', { class: 'title' }, act ? h('em', {}, act) : null, h('small', {}, chapterNo(c)), h('h2', {}, x.name), h('p', {}, x.open)), h('button', { class: 'more', 'data-go': true, 'aria-label': 'Continue' }, icon('chevron-right')));
  if (out) { el.append(wayBack(app, () => undefined)); app.episode = out; }
  app.openModal(el); awake();
  // On the road it stays until you walk on. In an episode it is the title.
  speakLine(app, { who: 'teller', text: x.open }, (spoken) => { if (out) onward(app, el, x.open, spoken, on); });
}

// ---------------------------------------------------------------- the book
const said = (k: string): string => {
  const n = Number(k.slice(1));
  if (VISION[k]) return VISION[k].name;
  if (k === 'fire') return 'Everyone round the fire';
  if (k[0] === 'z') return ['Somebody is knocking', 'The hand on the bell', 'What she was called'][n];
  return k[0] === 'r' ? `Into ${REGIONS[n % REGIONS.length].name.replace(/^The /, 'the ')}` : k[0] === 's' ? `Stage ${n}` : k[0] === 'x' ? 'Afterwards' : `After stage ${n * 10 + 10}`;
};
/** How long a chapter lasts when you watch it: as long as it takes to say all of it, with a breath after every line. Within a tenth of the real voices. */
const minutes = (s: State, parts: readonly string[]): number => Math.max(1, Math.round(parts.reduce((a, k) => linesOf(s, k).reduce((q, l) => q + l.text.length / 12.8 + 0.6, a + 0.8), 0) / 60));
let open = -1;
type Leaf = 'story' | 'old' | 'lamps' | 'papers' | 'asks';
/** The book: chapters to read or to hear, the old days to live through again, whose lamps you lit, and what you still want to know. */
export function storybook(app: App, at = open, leaf: Leaf = 'story'): void {
  const s = app.s, here = chapterNow(s);
  app.episode = null;
  open = at < 0 || at > here ? here : at;
  const again = (k: string): void => { app.closeModal(); app.play(k, () => storybook(app)); };
  const read = (c: number): void => page(app, CHAPTERS[c].name, chapterNo(c), chapterBlocks(s, c, said, (k, i) => picture(FILMS[k][i], app.shakeOn, known(app, k))), () => storybook(app, c), c < here ? { text: 'Next chapter', go: () => read(c + 1) } : undefined);
  /** The whole chapter as one long film: every scene you have had, one after the other and by itself. */
  const watch = (c: number): void => {
    const parts = partsOf(s, c), back = (): void => storybook(app, c);
    const on = (i: number): void => { if (i >= parts.length) return back(); app.episode = back; app.play(parts[i], () => on(i + 1)); if (parts[i + 1]) prepare(app, parts[i + 1]); };
    app.closeModal(); on(0);
  };
  // One after the other, so that closing the game in the middle loses nothing.
  const catchUp = (c: number): void => { const k = missedOf(s, c)[0]; if (!k) return storybook(app, c); app.closeModal(); app.tell(k); app.later(() => catchUp(c)); };
  const card = (c: number): HTMLElement => {
    const parts = partsOf(s, c), over = c === BELOW ? !!s.last : s.best >= c * 10 + 10, on = c === open, rest = missedOf(s, c).length, act = actLine(c);
    return h('section', { class: `chap ${on ? 'on' : ''}` }, act ? h('h4', {}, act) : null, h('button', { class: 'chaphead', 'aria-expanded': String(on), onclick: () => { app.snd.tap(); storybook(app, on ? here : c); } }, h('small', {}, `Chapter ${c + 1}`), h('b', {}, CHAPTERS[c].name), rest ? h('i', { class: 'new' }, String(rest)) : null, icon(over ? 'check' : 'footprints')),
      on ? h('p', { class: 'sayable', role: 'button', tabindex: 0, onclick: () => speakLine(app, { who: 'teller', text: over ? CHAPTERS[c].recap : CHAPTERS[c].open }) }, icon('volume-2'), over ? CHAPTERS[c].recap : CHAPTERS[c].open) : null,
      on && rest ? h('button', { class: 'btn readit', onclick: () => catchUp(c) }, icon('sparkles'), rest === 1 ? 'A scene you walked past' : `${rest} scenes you walked past`) : null,
      on && parts.length ? h('div', { class: 'readit ways2' }, h('button', { class: `btn ${rest ? 'ghost' : ''}`, 'aria-label': `Watch the whole chapter, about ${minutes(s, parts)} minutes`, onclick: () => watch(c) }, icon('play'), 'Watch', h('small', {}, `${minutes(s, parts)} min`)), h('button', { class: 'btn ghost', 'aria-label': 'Read or listen', onclick: () => read(c) }, icon('headphones'), 'Read')) : null,
      on && parts.some((k) => VISION[k]) ? h('div', { class: 'parts films' }, ...parts.filter((k) => VISION[k]).map((k) => h('button', { class: 'pic', onclick: () => again(k) }, icon('play'), VISION[k].name))) : null,
      on && parts.length ? h('details', { class: 'scenes' }, h('summary', {}, `${parts.length} scene${parts.length > 1 ? 's' : ''}, one by one`), h('div', { class: 'parts' }, ...parts.map((k) => h('button', { class: VISION[k] ? 'pic' : '', onclick: () => again(k) }, VISION[k] ? icon('play') : null, said(k))))) : null);
  };
  const asks = QUESTIONS.map((q) => ({ q, clues: cluesOf(s, q), done: answered(s, q) })).filter((x) => x.clues.length);
  const tabs: [Leaf, string, boolean, boolean][] = [['story', 'Story', true, false], ['old', 'Past', s.best >= OLD_DAYS[0].at, OLD_DAYS.some((x) => s.best >= x.at && !s.old.includes(x.id))], ['lamps', 'Lamps', s.best >= LAMP_AT, false], ['papers', 'Papers', papersOf(s).length + papersNear(s).length > 0, false], ['asks', 'Clues', asks.length > 0, false]];
  const body: (Node | null)[] = leaf === 'old' ? oldPage(app, () => storybook(app, open, 'old')) : leaf === 'lamps' ? lampPage(app) : leaf === 'papers' ? paperPage(app)
    : leaf === 'asks' ? [...almost(s), ...asks.map((x) => h('details', { class: `quest ${x.done ? 'done' : ''}` }, h('summary', {}, icon(x.done ? 'check' : 'eye-off'), h('b', {}, x.q.q), h('small', {}, x.done ? 'Answered' : `${x.clues.length} clue${x.clues.length > 1 ? 's' : ''}`)), h('ul', {}, ...x.clues.map((c) => h('li', {}, c))), x.done ? h('p', {}, x.q.a) : null)), ...decisions(app, () => storybook(app, open, 'asks'))]
      : [missed(s) ? h('p', { class: 'note' }, 'A number behind a chapter: scenes that were written after you came by there.') : null, ...Array.from({ length: here + 1 }, (_, i) => card(here - i)), here < BELOW - 1 ? h('p', { class: 'note' }, `Chapter ${here + 2} begins after stage ${here * 10 + 10}.`) : null,
        s.best >= 120 ? h('button', { class: 'btn ghost', onclick: () => { app.closeModal(); nameSheet(app, () => storybook(app)); } }, s.name ? `Your name: ${s.name}` : 'Tell them your name') : null];
  const shown = tabs.filter((x) => x[2]);
  app.snd.tap();
  const el = app.sheet('storybook', h('h2', {}, 'The story so far'),
    shown.length > 1 ? h('div', { class: 'leaves', role: 'tablist' }, ...shown.map(([id, name, , dot]) => { const b = h('button', { role: 'tab', 'aria-selected': String(id === leaf), onclick: () => storybook(app, open, id) }, name); toggle(b, 'sel', id === leaf); toggle(b, 'dot', dot && id !== leaf); return b; })) : null, ...body,
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close'));
  app.openModal(el);
}
/** The bell has said it. Only the player knows what it said. */
export function nameSheet(app: App, done?: () => void): void {
  const box = h('input', { type: 'text', maxlength: NAME_MAX, value: app.s.name, 'aria-label': 'Your name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
  const end = (name: string): void => { app.s.name = name; app.persist(); app.close(done); };
  const say = (): void => { const n = cleanName(box.value); if (!n) { app.snd.deny(); toast('Letters and numbers, please. The bell is old.'); return; } app.snd.fanfare(true); end(n); };
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') say(); });
  app.openModal(app.sheet('naming', h('h2', {}, 'It is saying your name'), h('p', {}, 'What do you hear?'), box, h('button', { class: 'btn', onclick: say }, 'Yes. That is me.'), h('button', { class: 'link', onclick: () => end('') }, 'Keep it to myself'), app.s.name && big() ? h('button', { class: 'link', onclick: () => app.close(done) }, 'Leave it as it is') : null));
}
/** Chapter and next question, for a line on the road. */
export function chapterLine(s: State): { title: string; sub: string } {
  const c = chapterNow(s), q = QUESTIONS.filter((x) => cluesOf(s, x).length && !answered(s, x)).pop();
  return { title: `Chapter ${c + 1}: ${CHAPTERS[c].name}`, sub: q ? q.q : CHAPTERS[c].open };
}
