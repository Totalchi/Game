import { h, leaving } from '../dom';

/** A click beside the window does the same as these, and only as these. */
const SHUT = /^(Close|Done|Back|Later|Not now)$/;
/** A cross of seven by seven dots. */
function cross7(): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 7;
  ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'].forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') { g.fillStyle = y < 3 ? '#fff6dc' : '#ffdcae'; g.fillRect(x, y, 1, 1); } }));
  return c;
}
/** The red cross in the corner. The keyboard has Escape for it. */
export const cross = (away: (ev: Event) => void, name = 'Close'): HTMLElement => h('button', { class: 'wx', 'aria-label': name, tabindex: -1, onclick: away }, cross7());
/** Hangs a sheet in a frame: its title on a board across the top edge, and a cross in the corner. */
export function hang(el: HTMLElement): void {
  const card = el.querySelector<HTMLElement>(':scope > .card');
  if (!card) return;
  const board = h('header', { class: 'whead' }), shut = cross(() => way()?.click()), box = h('div', { class: 'dwin' }, board, shut);
  // The cross presses the button that is there, so it never does anything the window itself does not offer.
  const way = (): HTMLElement | undefined => leaving(card);
  // A picture goes on the left page, and what belongs to it on the right.
  const pic = card.querySelector(':scope > :is(.wpic, .gatecv, .robestage, .robebox, .paper)');
  if (pic) { card.classList.add('spread'); pic.after(h('div', { class: 'col' }, ...[...card.children].filter((x) => x !== pic))); card.prepend(pic); }
  card.replaceWith(box);
  box.append(card);
  // Whatever is drawn again later keeps its title up here as well.
  const lift = (): void => {
    // Only the first heading is the title. The others stay where they are.
    const all = card.querySelectorAll('h2'), t = all[0];
    if (t && !('kept' in t.dataset)) { for (const x of all) x.dataset.kept = ''; board.replaceChildren(t); board.classList.toggle('long', (t.textContent?.length ?? 0) > 21); }
    board.classList.toggle('none', !board.firstChild);
    shut.classList.toggle('none', !way());
  };
  new MutationObserver(lift).observe(card, { childList: true, subtree: true });
  lift();
  // Beside the window is the world: a click there puts the window away, if all its button does is close it.
  const since = performance.now();
  el.addEventListener('click', (e) => { const b = way(); if (e.target === el && b && performance.now() - since > 500 && SHUT.test(b.textContent!.trim())) b.click(); });
}
