import type { App } from '../app';
import { figure } from '../keyboard';

/** With the arrow keys from button to button in a window, as in any game on a pc. The pages themselves know their own arrows. */
type Dir = [number, number];
const DIR: Record<string, Dir> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
const PRESS = 'button:not([tabindex="-1"]), a[href], summary, input, textarea';
const there = (el: HTMLElement): boolean => el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled && getComputedStyle(el).visibility !== 'hidden';
const rolls = (el: Element): boolean => el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY);

/** The nearest one in that direction, as straight ahead as possible. */
export function ahead(from: DOMRect, all: readonly [HTMLElement, DOMRect][], [dx, dy]: Dir): HTMLElement | null {
  let best: HTMLElement | null = null, low = Infinity;
  for (const [el, r] of all) {
    const ax = (r.left + r.right - from.left - from.right) / 2, ay = (r.top + r.bottom - from.top - from.bottom) / 2, along = ax * dx + ay * dy;
    if (along < 6) continue;
    // Aside is measured between the edges, because a wide button lies straight below everything above it.
    const gap = dx ? Math.max(0, r.top - from.bottom, from.top - r.bottom) : Math.max(0, r.left - from.right, from.left - r.right), v = along + gap * 4 + Math.abs(dx ? ay : ax) * 0.3;
    // To the side means on the same line.
    if (dx && gap > 0) continue;
    if (v < low) { low = v; best = el; }
  }
  return best;
}

let on = false;
export function steer(app: App): void {
  if (on) return;
  on = true;
  window.addEventListener('keydown', (ev) => {
    const m = document.querySelector<HTMLElement>('body > .modal'), d = DIR[ev.key];
    if (!m || app.practising || document.querySelector('.tour') || m.classList.contains('thegate') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const at = document.activeElement as HTMLElement, go = m.querySelector<HTMLElement>('[data-go]'), ask = [...m.querySelectorAll<HTMLElement>('.replies button')];
    const said = ask[figure(ev) - 1];
    if (said && !ev.repeat) { ev.preventDefault(); said.click(); return; }
    // In a box to type in, the arrows belong to the letters. A slider keeps left and right.
    if (!d || at.matches('textarea, input[type="text"]') || (at.matches('input') && d[0])) return;
    ev.preventDefault();
    // Somebody is telling something: on, and back.
    if (!ask.length && m.matches('.talk, .vision')) {
      if (!d[0] || ev.repeat) return;
      if (d[0] > 0) go?.click(); else m.querySelector<HTMLElement>('.tool[aria-label="Back"]')?.click();
      return;
    }
    const roll = (): void => {
      let b: HTMLElement | null = m.contains(at) ? at : null;
      while (b && b !== m && !rolls(b)) b = b.parentElement;
      (b && b !== m ? b : [...m.querySelectorAll<HTMLElement>('*')].find(rolls))?.scrollBy({ top: d[1] * innerHeight * 0.16, behavior: 'smooth' });
    };
    if (m.classList.contains('pages')) { if (d[1]) roll(); return; }
    const all = [...m.querySelectorAll<HTMLElement>(PRESS)].filter(there), mine = all.includes(at);
    const to = mine ? ahead(at.getBoundingClientRect(), all.filter((x) => x !== at).map((x) => [x, x.getBoundingClientRect()]), d) : ask[0] ?? go ?? all[0];
    if (!to) { if (d[1]) roll(); return; }
    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest' });
  });
}
