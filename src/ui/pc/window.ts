import { h } from '../dom';
import { riftStage } from './rift';

/** Buttons that only close what you are looking at. The cross in the corner presses the one that is there, so it never does anything the window itself does not offer. */
const LEAVE = /^(Close|Done|Later|Not now|Decide later|Stay|Back|Continue|Good to know|I understand|Keep it to myself|Wave goodbye)$/;

const SHUT = /^(Close|Done|Back|Later|Not now)$/;
/** A cross of seven by seven dots. */
function cross7(): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 7;
  ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'].forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') { g.fillStyle = y < 3 ? '#fff6dc' : '#ffdcae'; g.fillRect(x, y, 1, 1); } }));
  return c;
}
/** Hangs a sheet in a frame: its title on a board across the top edge, and a cross in the corner. */
export function hang(el: HTMLElement): void {
  if (el.classList.contains('rift')) return riftStage(el);
  const card = el.querySelector<HTMLElement>(':scope > .card');
  if (!card) return;
  const board = h('header', { class: 'whead' }), cross = h('button', { class: 'wx', 'aria-label': 'Close', tabindex: -1, onclick: () => way()?.click() }, cross7()), box = h('div', { class: 'dwin' }, board, cross);
  const way = (): HTMLElement | undefined => [...card.querySelectorAll<HTMLElement>('button')].find((b) => LEAVE.test(b.textContent?.trim() ?? '') && !b.classList.contains('none'));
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
    cross.classList.toggle('none', !way());
  };
  new MutationObserver(lift).observe(card, { childList: true, subtree: true });
  lift();
  // Beside the window is the world: a click there puts the window away, if all its button does is close it.
  const since = performance.now();
  el.addEventListener('click', (e) => { const b = way(); if (e.target === el && b && performance.now() - since > 500 && SHUT.test(b.textContent!.trim())) b.click(); });
}
