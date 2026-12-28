import { h } from '../dom';
import { big, lying } from '../gear';
import { PX } from './skin';

/** On a phone a page is a sheet of paper that lies over the lower part of the world. Swipe it up and it covers the rest.
 *  Held upright the whole page is what scrolls: the world stands still at the back of it, and the paper begins further down.
 *  (The paper itself may never be a scroller that lets taps through to the world behind it: Safari on a phone refuses to move those.)
 *  With the phone on its side the paper stands next to the world and scrolls by itself. On a big screen there is no sheet at all: what is in it stands where the page puts it. */
export interface Sheet {
  el: HTMLElement;
  /** The world and the paper, ready to be put in the page. */
  over(...world: HTMLElement[]): HTMLElement[];
  /** Fits the sheet into this window, and says how much of the world stays free: up to which right edge, and from which line down to which, in pixels. `room` is all that lies between the note and the belt. */
  rest(): { right: number; foot: number; hud: number; room: number };
  /** After turning a page: the new one begins at its beginning, whatever you had scrolled to on the last. */
  settle(): void;
  /** Slides up until this much of it is in sight, in pixels, or as far as it goes. Never slides down by itself. */
  lift(tall: number): void;
}
/** Where a board ends, wherever it has slid to meanwhile. */
const foot = (q: string): number => { const x = document.querySelector<HTMLElement>(q); return x ? x.offsetTop + x.offsetHeight : 0; };
/** Down to which line the note with what to do next comes. */
export const noteFoot = (): number => foot('.aims');
/** What moves when you swipe over this paper. */
export const roller = (paper: HTMLElement): HTMLElement => (lying() ? paper : paper.parentElement!);
/** Between which two lines you can see the paper, whatever part of it that is. */
export function sight(paper: HTMLElement): { top: number; bottom: number } {
  if (lying()) return paper.getBoundingClientRect();
  const r = paper.parentElement!.getBoundingClientRect();
  return { top: r.top + foot('.top'), bottom: r.bottom - parseFloat(getComputedStyle(paper).marginBottom) };
}

/** `share` is how much of the room between the note and the belt the sheet takes while it is down, given how much there is. */
export function sheet(share: (room: number) => number, ...kids: HTMLElement[]): Sheet {
  const el = h('div', { class: 'unfold' }, ...kids);
  let gap = 0, room = 0, stuck = 0, wired: HTMLElement | null = null;
  /** The note makes way as soon as the paper touches it. */
  const mark = (): void => { if (el.isConnected) document.body.classList.toggle('lifted', !big() && !lying() && room > 0 && el.parentElement!.scrollTop > gap - 3); };
  return {
    el,
    over: (...world) => [h('div', { class: 'back' }, ...world), el],
    rest() {
      if (big()) return { right: innerWidth, foot: innerHeight, hud: document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0, room: innerHeight };
      const pane = el.parentElement!, hud = noteFoot(), lid = foot('.top'), tall = pane.clientHeight, side = lying();
      if (pane !== wired) { wired = pane; pane.addEventListener('scroll', mark, { passive: true }); }
      for (const [k, v] of [['--hud', hud], ['--lid', lid], ['--tall', tall]] as const) pane.style.setProperty(k, `${v}px`);
      const top = Math.round(hud + PX), box = side ? el.getBoundingClientRect() : null;
      room = box ? box.height : tall - top - parseFloat(getComputedStyle(el).marginBottom);
      gap = side ? 0 : Math.round(room * (1 - share(room)));
      stuck = Math.max(0, top + gap - lid);
      el.style.setProperty('--from', `${top + gap}px`);
      mark();
      return box ? { right: box.left, foot: innerHeight, hud, room } : { right: innerWidth, foot: top + gap, hud, room };
    },
    lift(tall) { if (big() || lying()) return; const pane = el.parentElement!, to = Math.min(gap, gap + tall - room); if (to > pane.scrollTop) pane.scrollTo({ top: to, behavior: 'smooth' }); },
    settle() { if (big()) return; const at = roller(el), to = lying() ? 0 : stuck; if (at.scrollTop > to) at.scrollTop = to; },
  };
}
