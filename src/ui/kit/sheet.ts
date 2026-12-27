import { h } from '../dom';
import { big, lying } from '../gear';

/** On a phone a page is a sheet of paper that lies over the lower part of the world. Swipe it up and it covers the rest.
 *  With the phone on its side it stands next to the world. On a big screen it is nothing at all: what is in it stands where the page puts it. */
export interface Sheet {
  el: HTMLElement;
  /** Fits the sheet into this window, and says how much of the world stays free: up to which right edge and down to which line, in pixels. */
  rest(): { right: number; foot: number; hud: number };
  /** After turning a page: the new one begins at its beginning, whatever you had scrolled to on the last. */
  settle(): void;
  /** Slides up until this much of it is in sight, in pixels, or as far as it goes. Never slides down by itself. */
  lift(tall: number): void;
}
/** `share` is how much of the room between the note and the belt the sheet takes while it is down, given how much there is. */
export function sheet(share: (room: number) => number, ...kids: HTMLElement[]): Sheet {
  const el = h('div', { class: 'unfold' }, ...kids);
  let gap = 0;
  return {
    el,
    rest() {
      const at = (q: string): DOMRect | undefined => document.querySelector(q)?.getBoundingClientRect();
      if (big()) return { right: innerWidth, foot: innerHeight, hud: at('.top')?.bottom ?? 0 };
      const pane = el.parentElement!, hud = Math.round((at('.aims')?.bottom ?? 0) - pane.getBoundingClientRect().top);
      pane.style.setProperty('--hud', `${hud}px`);
      const f = el.getBoundingClientRect();
      gap = lying() ? 0 : Math.round(f.height * (1 - share(f.height)));
      el.style.setProperty('--gap', `${gap}px`);
      return lying() ? { right: f.left, foot: innerHeight, hud } : { right: innerWidth, foot: f.top + gap, hud };
    },
    lift(tall) { if (!big() && !lying()) { const to = Math.min(gap, gap + tall - el.clientHeight); if (to > el.scrollTop) el.scrollTo({ top: to, behavior: 'smooth' }); } },
    settle() { if (!big() && el.scrollTop > gap) el.scrollTop = gap; },
  };
}
