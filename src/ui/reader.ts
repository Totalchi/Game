import { layers } from '../core/ticks';
import { WHO, type Line, type Reply } from '../core/data';
import { CHAPTERS, STORY, VISION, partsOf, reply, tellable } from '../core/saga';
import { LAST } from '../core/acts';
import { ENDING } from '../core/tale';
import { KNOWN, scorched } from '../core/olddays';
import { speakerOf } from '../core/voice';
import type { State } from '../core/state';
import { still } from './creatures';
import { h, icon, said, setText, sprite, toggle } from './dom';
import { numbered, script } from './film/scenes';
import { theatre, type Room } from './film/talks';
import { portrait } from './portraits';
import { bedOf } from './tunes';
import { awake } from './awake';
import { gear } from './gear';
import type { App } from './app';

/** Reading aloud, reading back, and reading at your own size: the same few buttons wherever there is a story. */

/** Burned words stay burned until you know whose they were. */
const burned = (s: State, l: Line): boolean => l.who === 'four' && !s.seen.includes(KNOWN);
/** Who is speaking, as a picture and a name. */
export function speaker(s: State, l: Line): { img: HTMLCanvasElement; name: string } {
  if (l.who === 'wraith') return { img: still(l.sp!, 2, 'wild'), name: l.as! };
  if (l.who === 'four') return burned(s, l) ? { img: portrait('four'), name: '▒▒▒▒' } : { img: portrait('you'), name: s.name ? `${s.name}, back then` : 'You, back then' };
  return { img: portrait(l.who), name: l.who === 'you' && s.name ? s.name : WHO[l.who] };
}
export const wording = (s: State, l: Line): string => (burned(s, l) ? scorched(l.text) : l.text);
export const speakLine = (app: App, l: Line, done?: (spoken: boolean) => void): void => (l.text.includes('▒') || l.live ? (app.snd.hush(), done?.(false)) : app.snd.say(speakerOf(l), l.text, done, burned(app.s, l)));
export const readyLine = (app: App, l: Line | undefined): void => { if (l && !l.live) app.snd.ready(speakerOf(l), l.text); };

export const SIZES = ['A', 'A+', 'A++'];
export function sizeText(app: App): void {
  document.documentElement.style.setProperty('--tale', ['1.1875rem', '1.4375rem', '1.75rem'][app.s.set.text]);
}
const tool = (ic: string, label: string, act: () => void): HTMLElement => h('button', { class: 'tool', 'aria-label': label, title: label, onclick: (e: Event) => { e.stopPropagation(); act(); } }, icon(ic));
/** Voice on or off, going on by itself or by hand, and the size of the letters. */
export function tools(app: App, back: (() => void) | null, again: () => void, film = false): HTMLElement {
  const o = app.s.opts, bar = h('div', { class: 'tools' });
  const draw = (): void => {
    bar.replaceChildren(...[back ? tool('chevron-left', 'Back', back) : null,
      tool(o.voice ? 'volume-2' : 'volume-x', o.voice ? 'Voice on' : 'Voice off', () => { o.voice = !o.voice; app.applyOpts(); if (o.voice) again(); else app.snd.hush(); draw(); }),
      o.voice || film ? tool(o.read ? 'pause' : 'play', said(o.read ? 'Going on by itself. Tap to do it by hand' : 'By hand. Tap to go on by itself'), () => { o.read = !o.read; if (o.read) again(); draw(); }) : null,
      tool('a-large-small', 'Size of the letters', () => { app.s.set.text = (app.s.set.text + 1) % SIZES.length; sizeText(app); app.snd.tap(); })].filter((x): x is HTMLElement => !!x));
  };
  draw();
  return bar;
}
/** After a spoken line: a breath, and then the next one. Only when somebody is still there to hear it. */
export const breath = (app: App, el: HTMLElement, spoken: boolean, next: () => void, ms = 520): void => {
  if (!spoken || !app.s.opts.read) return;
  window.setTimeout(() => { if (el.isConnected && app.s.opts.read && app.s.opts.voice && !document.hidden) next(); }, ms);
};

// Match the recorded exchange. The question about the fourth beat deserves
// a breath before Wren changes the subject. IDs stay stable after a reply.
const openingPauses = [180, 140, 270, 240, 230, 340, 510, 260, 280, 130, 220];
function pauseAfter(key: string | undefined, at: string, line: Line, next?: Line): number {
  if (key === 'r0') return openingPauses[Number(at)] ?? 520;
  if (!next || key === 'b2' || line.text.includes('…')) return 520;
  const pair = (line.who === 'you' && next.who === 'wren') || (line.who === 'wren' && next.who === 'you');
  return pair ? (line.text.endsWith('?') ? 300 : 380) : 520;
}

/** How many seconds somebody needs who reads and does not listen. */
export const reading = (text: string): number => 1.5 + text.length / 14;
/** Going on by itself, also where nobody speaks: then it waits for as long as it takes to read. */
export const onward = (app: App, el: HTMLElement, text: string, spoken: boolean, next: () => void): void => {
  if (spoken) return breath(app, el, true, next);
  window.setTimeout(() => { if (el.isConnected && app.s.opts.read && !document.hidden) next(); }, reading(text) * 1000);
};
/** While a chapter is watched from the book: a cross in the corner, back to where you were. */
export const wayBack = (app: App, stop: () => void): HTMLElement => { const out = app.episode; app.episode = null; return gear().cross((ev) => { ev.stopPropagation(); stop(); app.close(out ?? undefined); }, 'Back to the book'); };

/** Each of the four who come from outside brings a sound of their own. Two at once do not. */
const SOUND: Partial<Record<Line['who'], string>> = { maud: 'keepers', lull: 'choir', fray: 'unbound', ott: 'archive' };
const soundOf = (list: readonly Line[]): string | undefined => { const all = new Set(list.map((x) => SOUND[x.who]).filter(Boolean)); return all.size === 1 ? [...all][0] : undefined; };
/** What there is to hear, written down. */
const caption = (l: Line): HTMLElement | null => (l.note ? h('em', { class: 'note1' }, icon('music'), l.note) : null);
/** A conversation, one line per tap. Skipping counts as having heard it, but a question to you is never skipped over. A part of the story has a `key`, and then the people themselves stand behind their words. */
export function talk(app: App, said: readonly Line[], done: () => void, song: string | undefined = soundOf(said) ?? bedOf(said), key?: string): void {
  const s = app.s, list = said.slice(), ids = key ? numbered(script(key), said) : [], out = !!app.episode;
  const pic = h('div', { class: 'face' }), who = h('b', {}), text = h('p', { 'aria-live': 'polite' }), more = h('button', { class: 'more', 'data-go': true, 'aria-label': 'Continue' }, icon('chevron-right'));
  let i = -1, asking = false, turn = 0;
  const hear = h('div', { class: 'hear' });
  const say = h('div', { class: 'say' }), el = h('div', { class: 'modal talk', role: 'dialog', 'aria-modal': 'true', onclick: () => step(1) }, say);
  const answer = (all: Reply[], x: Reply): void => { asking = false; reply(s, all, x.id); app.persist(); say.querySelector('.replies')?.remove(); say.classList.remove('ask'); put(x); step(1); };
  /** What you said the first time is what you said. */
  const put = (x: Reply): void => { list[i] = { ...list[i], ask: undefined }; list.splice(i + 1, 0, { who: 'you', text: x.say }, ...x.then); ids.splice(i + 1, 0, x.id, ...x.then.map((_, j) => `${x.id}.${j}`)); };
  const show = (): void => {
    const l = list[i], mine = ++turn, it = speaker(s, l), img = sprite(it.img);
    awake();
    img.animate([{ transform: 'translateY(8px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 180 });
    pic.replaceChildren(img);
    setText(who, it.name);
    setText(text, wording(s, l));
    hear.replaceChildren(...[caption(l)].filter((x): x is HTMLElement => !!x));
    toggle(say, 'told', l.who === 'teller' || l.who === 'paper');
    toggle(say, 'first', i === 0);
    if (l.ask) {
      const all = l.ask, had = all.find((x) => s.seen.includes(x.id));
      if (had) put(had);
      else {
        asking = true;
        say.classList.add('ask');
        say.append(h('div', { class: 'replies' }, ...all.map((x, q) => h('button', { onclick: (ev: Event) => { ev.stopPropagation(); answer(all, x); } }, h('kbd', { 'aria-hidden': 'true' }, String(q + 1)), x.say))));
      }
    }
    const voices = layers(key, ids[i]);
    if (voices.length) {
      hear.append(h('em', { class: 'note1' }, voices.length === 1 ? voices[0].length + ' heartbeats' : voices.length + ' pulses overlap'));
      voices.forEach((times, layer) => times.forEach(ms => window.setTimeout(() => {
        if (mine === turn && el.isConnected) app.snd.tickVoice(layer);
      }, ms)));
    }
    if (l.cue) app.snd.cue(l.cue);
    play?.say(ids, list, i);
    speakLine(app, l, (spoken) => {
      if (mine !== turn) return;
      play?.quiet(spoken);
      const on = (): void => { if (mine === turn) step(1); };
      if (asking) return;
      if (out && !spoken) onward(app, el, l.text, false, on);
      else breath(app, el, spoken, on, pauseAfter(key, ids[i], l, list[i + 1]));
    });
    readyLine(app, list[i + 1]);
  };
  const step = (d: number): void => {
    if (asking && d > 0) return;
    if (i + d < 0) return;
    if (i + d >= list.length) { turn++; app.snd.hush(); play?.end(); return done(); }
    if (asking) { asking = false; say.querySelector('.replies')?.remove(); say.classList.remove('ask'); }
    app.snd.tap();
    i += d;
    show();
  };
  const skip = (): void => { if (asking) return; let k = i + 1; while (k < list.length && !list[k].ask) k++; i = k - 1; step(1); };
  say.append(pic, h('div', { class: 'words' }, who, text, hear), h('div', { class: 'under' }, tools(app, () => step(-1), show, out), h('button', { class: 'skip', onclick: (ev: Event) => { ev.stopPropagation(); skip(); } }, 'Skip'), more));
  if (key === 's36' || key === 'z2' || key === 'b2') el.dataset.song = '';
  else if (song !== undefined) el.dataset.song = song;
  if (out) el.append(wayBack(app, () => { turn++; app.snd.hush(); play?.end(); }));
  /** What is left over by the board and the portrait when they are at their largest: with the longest thing that will be said here. */
  const measure = (): Room => {
    const cv = play!.cv, q = cv.height / Math.max(1, cv.offsetHeight), was = text.textContent ?? '', told = say.classList.contains('told'), ask = say.querySelector<HTMLElement>('.replies'), up = cv.height > cv.width * 1.15;
    const at: Room['ask'] = ask ? [(say.offsetLeft + ask.offsetLeft) * q, (say.offsetTop + ask.offsetTop) * q - 4] : null;
    say.classList.remove('told'); text.textContent = list.flatMap((l) => [l, ...(l.ask ?? []).flatMap((x) => x.then)]).reduce((a, l) => (l.text.length > a.length ? l.text : a), was);
    const feet = (say.offsetTop + (up ? pic.offsetTop : 0)) * q - 4, right = (say.offsetLeft + pic.offsetLeft + pic.offsetWidth) * q;
    text.textContent = was; toggle(say, 'told', told);
    return { feet, ask: at, right };
  };
  const play = theatre(app, key, measure);
  if (play) { el.classList.add('staged'); toggle(el, 'cut', play.follows); el.prepend(play.cv); }
  app.openModal(el);
  step(1);
}

// ---------------------------------------------------------------- a whole chapter on one page
/** Lines as they were really said: with your own answers in place. */
function flat(s: State, lines: readonly Line[]): Line[] {
  return tellable(s, lines).flatMap((l) => { const had = l.ask?.find((x) => s.seen.includes(x.id)); return had ? [{ ...l, ask: undefined }, { who: 'you' as const, text: had.say }, ...flat(s, had.then)] : [l]; });
}
/** One part as a page: a picture for a memory, speech for a conversation. */
export type Block = { head: string } | { line: Line; pic?: HTMLElement };
/** A page to read and to listen to. Tap a line to hear the story from there. */
export function page(app: App, title: string, sub: string, blocks: Block[], back: () => void, on?: { text: string; go: () => void }): void {
  const s = app.s, rows: { el: HTMLElement; l: Line }[] = [];
  let last = '', now = -1;
  const play = (i: number): void => {
    rows[now]?.el.classList.remove('now');
    now = i;
    const r = rows[i];
    toggle(listen, 'on', !!r);
    listen.replaceChildren(icon(r ? 'pause' : 'headphones'), r ? 'Stop' : now < 0 ? 'Read it to me' : 'Again');
    if (!r) { app.snd.hush(); return; }
    r.el.classList.add('now');
    r.el.querySelector('.reel')?.dispatchEvent(new Event('again'));
    r.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    readyLine(app, rows[i + 1]?.l);
    awake();
    speakLine(app, r.l, () => window.setTimeout(() => { if (now === i && r.el.isConnected && !document.hidden) play(i + 1); }, 420));
  };
  const listen = h('button', { class: 'btn listen', onclick: () => {
    if (now >= 0 && rows[now]) return play(-1);
    if (!s.opts.voice) { s.opts.voice = true; app.applyOpts(); }
    app.snd.unlock();
    play(0);
  } }, icon('headphones'), 'Read it to me');
  const body = h('div', { class: 'pagebody' }, ...blocks.map((b) => {
    if ('head' in b) { last = ''; return h('h3', {}, b.head); }
    const l = b.line, it = speaker(s, l), told = l.who === 'teller' || l.who === 'paper', same = last === it.name;
    last = it.name;
    const el = h('div', { class: `pline ${told ? 'told' : ''} ${same ? 'same' : ''} ${l.who === 'you' ? 'mine' : ''}`, role: 'button', tabindex: 0, onclick: () => { if (!s.opts.voice) return; play(rows.findIndex((x) => x.el === el)); } }, b.pic ?? null, told || same ? null : h('span', { class: 'pface' }, sprite(it.img)), h('div', {}, told || same ? null : h('b', {}, it.name), h('p', {}, wording(s, l)), caption(l)));
    rows.push({ el, l });
    return el;
  }));
  const close = (): void => { now = -1; app.snd.hush(); app.closeModal(); back(); };
  app.snd.tap();
  app.openModal(h('div', { class: 'modal pages', role: 'dialog', 'aria-modal': 'true' }, h('header', { class: 'phead' }, h('button', { class: 'tool', 'aria-label': 'Back', onclick: close }, icon('chevron-left')), h('div', {}, h('small', {}, sub), h('b', {}, title)), h('button', { class: 'tool', 'aria-label': 'Size of the letters', onclick: () => { s.set.text = (s.set.text + 1) % SIZES.length; sizeText(app); } }, icon('a-large-small'))),
    h('div', { class: 'pscroll' }, body, h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: close }, 'Back'), on ? h('button', { class: 'btn', onclick: () => { now = -1; app.closeModal(); on.go(); } }, on.text) : null)), listen));
}
export const linesOf = (s: State, k: string): Line[] => (VISION[k] ? VISION[k].frames.map((f) => ({ who: 'teller' as const, text: f.text })) : flat(s, STORY[k] ?? []));
/** Every part of a chapter you have lived through, one after the other. */
export function chapterBlocks(s: State, c: number, said: (k: string) => string, still: (k: string, i: number) => HTMLElement): Block[] {
  const out: Block[] = [{ line: { who: 'teller', text: CHAPTERS[c].open } }];
  for (const k of partsOf(s, c)) {
    out.push({ head: said(k) }, ...linesOf(s, k).map((line, i) => (VISION[k] ? { line, pic: still(k, i) } : { line })));
    if (k === 'x5' && s.ending) out.push({ head: ENDING[s.ending - 1].name }, ...flat(s, ENDING[s.ending - 1].lines).map((line) => ({ line })));
    if (k === 'z2' && s.last) out.push({ head: LAST[s.last - 1].name }, ...flat(s, LAST[s.last - 1].lines).map((line) => ({ line })));
  }
  return out;
}
