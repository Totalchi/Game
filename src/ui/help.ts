import { LESSONS, LESSON_OF, TOURS, WHERE, YARD_PRIZE, learned, nextLesson, pass, type Lesson, type Stop, type TourId } from '../core/lessons';
import { BUILD, FLOW, INTENT, RARITIES, RARITY, REACTION, STAR_COST, TRAIT, type BuildId, type Reaction, type Trait } from '../core/data';
import { LAW, type Law } from '../core/laws';
import { FOLK } from '../core/folk';
import { WHO, type Who } from '../core/data';
import { h, icon, keyed, said, sprite, toast, toggle } from './dom';
import { first } from './keyboard';
import { lawBox, twistBox } from './battle';
import { LETTERS_AT } from '../core/letters';
import { HARD, MOONS_PER_KEY, TWISTS } from '../core/hard';
import { lives } from '../core/arrive';
import { portrait } from './portraits';
import { wheel } from './panels';
import { aside, find, put, show } from './spot';
import { gear } from './gear';
import { chapters, COURSE, nextChapter } from '../core/course';
import { fullSheet } from './course';
import type { App } from './app';

/** Everything that explains: a tour of the screen you are on, the exercises in Wren's yard, and a place to look things up. All of it again whenever you like. */
let stop: (() => void) | null = null;
export const touring = (): boolean => stop !== null;
/** Lights up one thing after the other and says what it is for. The game waits underneath. */
export function tour(app: App, id: TourId, done?: () => void, first = false): void {
  stop?.();
  const s = app.s, stops: Stop[] = TOURS[id].filter((x) => (!first || x.now) && find(x.at));
  if (!s.seen.includes('tour' + id)) s.seen.push('tour' + id);
  // The first time only the most important things. Whoever wants to know the rest, can ask for it.
  const rest = (): Stop[] => TOURS[id].filter((x) => !x.now && find(x.at));
  // Looking for everything has turned the pages of the book, so back to the first.
  const more = first && rest().length > 0;
  gear().seek('');
  walk(app, stops, done, first, undefined, more ? () => walk(app, rest(), done) : undefined);
}
/** Points at the question mark, once, so that everybody knows where to find the tutorial again. */
export function whereHelp(app: App, done?: () => void): void {
  app.s.seen.push('where');
  walk(app, find(WHERE.at) ? [WHERE] : [], done, false, () => howto(app));
}
function walk(app: App, stops: Stop[], done?: () => void, first = false, open?: () => void, more?: () => void): void {
  if (!stops.length) return done?.();
  const hole = h('div', { class: 'hole', 'aria-hidden': 'true' }), title = h('b', {}), text = h('p', { 'aria-live': 'polite' }), n = h('small', {});
  const back = h('button', { class: 'btn ghost', onclick: () => go(-1) }, 'Back'), next = h('button', { class: 'btn', 'data-go': true, onclick: () => go(1) }, 'Next');
  const moreBtn = h('button', { class: 'btn ghost none', onclick: () => { done = undefined; end(); more?.(); } }, 'Tell me more');
  const card = h('div', { class: 'tourcard' }, h('span', { class: 'pface' }, sprite(portrait('wren'))), h('div', {}, title, text), h('div', { class: 'tourbar' }, ...(open ? [h('span', { class: 'grow' }), h('button', { class: 'btn ghost', onclick: () => { end(); open(); } }, 'Open it'), next] : [h('button', { class: 'link', onclick: () => { end(); if (first) toast('You can find this again under the question mark'); } }, 'Skip'), n, moreBtn, back, next])));
  const el = h('div', { class: 'tour', role: 'dialog', 'aria-modal': 'true' }, hole, card);
  let i = -1, raf = 0;
  const place = (): void => {
    const at = find(stops[i].at);
    if (at) put(hole, card, at);
    raf = requestAnimationFrame(place);
  };
  const end = (): void => { window.removeEventListener('keydown', keys, true); cancelAnimationFrame(raf); app.snd.hush(); el.remove(); aside(false); stop = null; app.persist(); done?.(); };
  const go = (d: number): void => {
    if (i + d < 0) return;
    if (i + d >= stops.length) return end();
    i += d;
    const x = stops[i];
    app.snd.tap();
    title.textContent = x.title; text.textContent = x.text; n.textContent = `${i + 1} of ${stops.length}`;
    toggle(back, 'none', i === 0 || (!!more && i === stops.length - 1));
    if (more) toggle(moreBtn, 'none', i < stops.length - 1);
    next.textContent = i === stops.length - 1 ? 'Got it' : 'Next';
    show(x.at, card);
    app.snd.say('wren', x.text);
  };
  const keys = (ev: KeyboardEvent): void => {
    const at = document.activeElement, d = ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (!d && ev.key !== 'Escape') return;
    ev.stopImmediatePropagation();
    // Whoever walked to another button with Tab wants that one.
    if (d > 0 && ev.key !== 'ArrowRight' && at !== next && at?.matches('.tourbar button:focus-visible')) return;
    ev.preventDefault();
    if (ev.repeat) return;
    if (d) go(d); else (card.querySelector<HTMLElement>('.link') ?? next).click();
  };
  stop = end;
  window.addEventListener('keydown', keys, true);
  aside(true);
  document.body.append(el);
  go(1);
  place();
}

/** One exercise as a button. */
const row = (app: App, x: Lesson): HTMLElement => {
  const done = app.s.seen.includes('y' + x.id);
  return h('button', { class: `lesson1 ${done ? 'done' : ''}`, onclick: () => { app.closeModal(); app.practise(x.id); } }, icon(x.icon), h('span', {}, h('b', {}, x.name), h('small', {}, x.text)), icon(done ? 'check' : 'play'));
};
export function practiceSheet(app: App): void {
  const s = app.s, n = learned(s);
  app.snd.tap();
  app.openModal(app.sheet('practice', h('h2', {}, 'Wren’s yard'), h('p', { class: 'note' }, 'Ten exercises of about a minute. Nobody can fall here, and you can do them as often as you like.'),
    h('div', { class: 'gbar big' }, h('i', { style: `transform:scaleX(${n / LESSONS.length})` })), h('p', { class: 'note' }, n < LESSONS.length ? `${n} of ${LESSONS.length} done. All ten: ${YARD_PRIZE.keys} rift key and ${YARD_PRIZE.insight} insight.` : 'All ten done. Come back whenever you want to practise.'),
    ...LESSONS.map((x) => row(app, x)), h('button', { class: 'btn ghost', onclick: () => howto(app) }, 'Back'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
/** After an exercise: what it was about, and what comes next. */
export function lessonDone(app: App, id: string): void {
  const x = LESSON_OF[id], all = pass(app.s, id), next = LESSONS[LESSONS.indexOf(x) + 1];
  app.refresh();
  app.persist();
  app.snd.fanfare(all);
  app.openModal(app.sheet('lessondone', h('div', { class: 'bigcharm' }, icon(x.icon)), h('h2', {}, all ? 'That was all ten' : 'You’ve got it'), h('p', {}, x.learned), all ? h('p', { class: 'keyline' }, icon('key'), `${YARD_PRIZE.keys} rift key and ${YARD_PRIZE.insight} insight`) : null,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': !next, onclick: () => app.closeModal() }, 'Back to the road'), next ? h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.practise(next.id); } }, 'Next exercise') : null), h('button', { class: 'link', onclick: () => { app.closeModal(); app.practise(id); } }, 'Once more')));
  app.snd.say('wren', x.learned);
}
/** The question mark: what would you like to know? */
export function howto(app: App): void {
  const t: TourId = app.tab, next = nextLesson(app.s), ch = nextChapter(app.s), NAMES: Record<TourId, string> = { road: 'the Road', creatures: 'Creatures', home: 'your Sanctuary', skills: 'Skills', deep: 'the Descent', battle: 'a fight', beast: 'a creature’s page' };
  const big = (ic: string, name: string, text: string, act: () => void): HTMLElement => h('button', { class: 'bigrow', onclick: act }, icon(ic), h('span', {}, h('b', {}, name), h('small', {}, text)), icon('chevron-right'));
  app.snd.tap();
  app.openModal(app.sheet('howto', h('h2', {}, 'How to play'), h('p', { class: 'note' }, 'You can come back here at any time.'),
    big('book-open', 'The full tutorial', ch ? `${chapters(app.s)} of ${COURSE.length} chapters done. Next: ${ch.name}` : 'All chapters done. Do them again whenever you like', () => fullSheet(app)),
    big('map', 'Show me this screen', `Wren walks you through ${NAMES[t]}`, () => { app.closeModal(); tour(app, t); }),
    big('swords', 'Explain a fight', 'What everything in a battle means', () => { app.closeModal(); app.showFight(); }),
    big('graduation-cap', 'Practise in Wren’s yard', next ? `${learned(app.s)} of ${LESSONS.length} done. Next: ${next.name}` : `${learned(app.s)} of ${LESSONS.length} done`, () => practiceSheet(app)),
    big('search', 'Look something up', 'Every word, sign and building in the game', () => handbook(app)),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
const entry = (name: string, text: string, ic?: string, color = ''): HTMLElement => h('div', { class: 'entry' }, ic ? icon(ic) : h('i', { style: `background:${color || 'var(--line)'}` }), h('b', {}, name), h('span', {}, said(text)));
/** Built from the same tables as the game itself, so it is always right. */
export function handbook(app: App): void {
  const s = app.s, folk = (Object.keys(FOLK) as Who[]).filter((k) => k !== 'mourne' || s.best >= 60);
  const sections: [string, HTMLElement[]][] = [
    // Only where there is a keyboard to do it with.
    ['On the keyboard', !keyed() ? [] : [entry('Space', 'Press it at the moment the ring lands.'), entry(`${first()}, S, D and F`, 'Your moves from left to right, and on their turn the four signs. The figures 1 to 4 do the same.'), entry('Arrows', 'Up and down for which of your creatures, left and right for which Wraith.'), entry('E, H and B', 'End your turn, drink from the flask, bind a stray.'), entry('R and T', 'Read the law of a boss, and the rules of a stage.'), entry('1 to 5', 'The five places on the belt.'), entry('Enter', 'Presses the golden button.'), entry('Escape', 'Puts a window away, or asks whether you want to leave a fight. With nothing open it brings the settings.')]],
    ['What you collect', [entry('Essence', 'Raises the level of your creatures. Every fight gives some, and so do the patrol and the Moonwell.'), entry('Timber and stone', 'For buildings in your sanctuary. From fights, the Sawmill and the Quarry.', 'tree-pine'), entry('Rift key', 'Opens the Rift for one creature. From goals, bosses, sieges, dice and time. Never for sale.', 'key'), entry('Regalia', 'A new look for a creature, and never more than that: nobody gets stronger from clothes. Tap a creature and then the shirt to dress it. The first set is a prize at your gate.', 'shirt'), entry('A siege', 'From stage 2 a few Wraiths follow you home after every new stage. From stage 10 on they lay siege, every six hours. Hold it in time with the music or fight them turn by turn: both pay the same. A fight may turn up a charm. After a night at the gate, one of those you warded perfectly at least five times may stay.', 'castle'), entry('The bowl at the gate', 'Leave it out and somebody comes a step closer while you do something else, also when the game is closed. What it likes is worth two steps. It never goes back, and in the end it comes in for good.', 'paw-print'), entry('Insight', 'Buys skills. Every Warden level gives some, and so do favours and memories.', 'sparkles'), entry('Copies', `A creature you already have becomes a copy. Copies buy stars: ${STAR_COST.join(', ')} for the first to the last.`, 'layers'), entry('Charms', 'Things a creature can wear, two each. From elites and bosses.', 'tag'), entry('Keepsakes', 'From memories of the old days. They change how you fight, for a price.', 'gift')]],
    ['In a fight', [entry('Focus', 'The blue dots. One for every creature, every round. A light move costs one, a heavy move two.'), entry('Spirit', 'The yellow bar. When it is full, the ultimate costs nothing.', 'zap'), entry('Guard', 'The diamonds under a Wraith. Hits it fears and reactions take one away.', 'shield'), entry('Broken', 'No guard left: it loses its turn and takes double damage.', 'crosshair'), entry('Standing in front', 'Whoever did not act this round catches the blow for the others, and takes less than half.', 'users'), entry('A scratch', `From stage ${HARD.from} on ${Math.round(HARD.graze * 100)}% of a blow gets past a Perfect. It never ends anybody, but it adds up. Heal it, shield against it, or take turns in front.`, 'heart-pulse'), entry('Resonance', 'Perfects, reactions and breaks fill the bar. A high bar pays up to double when you win.', 'audio-waveform')]],
    ['What a Wraith is planning', Object.values(INTENT).map((x) => entry(x.name, `${x.text}.`, x.hits ? 'swords' : 'hourglass'))],
    ['Reactions', (Object.keys(REACTION) as Reaction[]).map((k) => entry(REACTION[k].name, `${REACTION[k].pair[0] === 'hollow' ? 'Hollow on any mark' : REACTION[k].pair.map((e) => e[0].toUpperCase() + e.slice(1)).join(' and ')}. ${REACTION[k].text}.`, undefined, REACTION[k].color))],
    ['Traits of Wraiths', (Object.keys(TRAIT) as Trait[]).map((k) => entry(TRAIT[k].name, TRAIT[k].text, TRAIT[k].icon))],
    ['What roles build up', (Object.keys(FLOW) as (keyof typeof FLOW)[]).map((k) => entry(`${k}: ${FLOW[k].name}`, FLOW[k].text, 'zap'))],
    ['Laws of bosses you have met', (Object.keys(LAW) as Law[]).filter((k) => s.seen.includes('l' + k)).map(lawBox)],
    ['Rules of the road', s.best < HARD.from - 1 ? [] : [entry('A rule for every stage', `From stage ${HARD.from} on every stage has a rule of its own. The first time, only as much of your strength counts as fits the place. Once you have won, all of it does, and Auto may fight there.`, 'swords'), entry('Moons', `The first win leaves a moon on that stage. Every ${MOONS_PER_KEY} moons bring a rift key, and 12 a set of regalia.`, 'moon'), entry('Calm', 'No rules, no scratches and wider rings, for whoever wants a quiet day. It pays less and leaves no moons. You find it with the magnifying glass next to Fight.', 'leaf'), ...TWISTS.filter((x) => s.seen.includes('w' + x.id)).map((x) => twistBox(x.id))]],
    ['Jory’s dice', !lives(s, 'jory') ? [] : [entry('A game', `Winning fights earns one. Throw three dice and add up the points. Stop whenever you like and take the prize you have reached.`, 'dices'), entry('A skull', 'It gives no points and puts out one of three lanterns. When the last one goes out, the pot is gone. That is all you can ever lose.', 'skull'), entry('Three the same', 'Straight to the top prize.', 'trophy')]],
    ['Letters', s.best < LETTERS_AT ? [] : [entry('A letter', `Three of your creatures and a rule, as a link. A friend fights them with three of their own, whenever it suits them. You have to beat them yourself before the letter can go out.`, 'mail'), entry('An even fight', 'You bring your own three, just as they are. The other three are made about as strong as yours, for you and for your friend alike. So a level or a charm more wins nothing here.', 'swords'), entry('Who did better', 'Fewer rounds comes first, then how many are still standing, then health. Only your best try counts, and losing costs nothing.', 'trophy')]],
    ['Buildings', (Object.keys(BUILD) as BuildId[]).map((k) => entry(BUILD[k].name, BUILD[k].text, 'house'))],
    ['People by the fire', folk.map((k) => entry(WHO[k], `${FOLK[k]!.use}.`, 'heart'))],
    ['Homes and supper', !lives(s, 'rook') ? [] : [entry('A home', 'Everybody starts in a tent. A hut opens their second favour, a cottage the third and a house the fourth. A garden makes their help count as two hearts more.', 'house'), entry('The village', 'Every home counts for its level. Together they bring a clothes line, a bench, lanterns and more, and each of those helps you for good.', 'users'), entry('Supper', 'Ready after ten wins. Choose two people to sit together. Every new pair gives 1 insight, and more pairs make your team stronger.', 'soup')]],
    ['Rarity', RARITIES.map((r) => entry(RARITY[r].name, r === 'common' || r === 'rare' ? 'From places you have reached.' : 'From anywhere, if you are lucky.', undefined, RARITY[r].color))],
  ];
  const box = h('input', { type: 'search', placeholder: 'Search, for example: guard', 'aria-label': 'Search', autocomplete: 'off', spellcheck: 'false' });
  const list = sections.filter(([, x]) => x.length).map(([name, x]) => ({ el: h('details', { class: 'hsec' }, h('summary', {}, name), ...x), x }));
  box.addEventListener('input', () => {
    const q = box.value.trim().toLowerCase();
    for (const { el, x } of list) { let any = false; for (const e of x) { const on = !q || (e.textContent ?? '').toLowerCase().includes(q); toggle(e, 'none', !on); any ||= on; } toggle(el, 'none', !any); el.open = !!q && any; }
  });
  app.snd.tap();
  app.openModal(app.sheet('handbook', h('h2', {}, 'Look something up'), box, ...list.map((x) => x.el), h('button', { class: 'link', onclick: () => wheel(app) }, 'The elements in one picture'), h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => howto(app) }, 'Back'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close'))));
}
