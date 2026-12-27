import { big, unit } from './dom';
import { wide } from './wide';

/** Finding something on the screen, and putting light on it with the words next to it. Used by the tours and the lessons. */
const look = (at: string): HTMLElement | null => { for (const q of at.split(', ')) { const el = [...document.querySelectorAll<HTMLElement>(q)].find((x) => x.offsetWidth > 0 && x.offsetHeight > 0); if (el) return el; } return null; };
export const find = (at: string): HTMLElement | null => { const el = look(at), kit = el ? null : wide(); if (!kit) return el; kit.seek(at); return look(at); };

const css = (el: HTMLElement, v: string): void => { if (el.dataset.at !== v) { el.dataset.at = v; el.style.cssText = v; } };
const sideways = (): boolean => innerWidth > innerHeight && innerHeight < 520;
/** Scrolls something into sight, with enough room next to it for the card. */
export function show(at: HTMLElement | null, card: HTMLElement): void {
  if (!at) return;
  const to = (block: ScrollLogicalPosition): void => at.scrollIntoView({ block, behavior: 'instant' as ScrollBehavior });
  to('center');
  const r = at.getBoundingClientRect(), need = card.offsetHeight + 26;
  if (!sideways() && innerHeight - r.bottom < need && r.top < need) to('start');
}
/** On a phone held sideways the words get a column of their own, and the game moves over. */
export const aside = (on: boolean): void => void document.body.classList.toggle('aside', on);

/** Lights up `at` and puts the card where there is most room. `walls` are the four sides that keep fingers off everything else. */
export function put(hole: HTMLElement, card: HTMLElement, at: HTMLElement | null, walls: HTMLElement[] = []): void {
  const W = innerWidth, H = innerHeight, pad = 5, c = card.offsetHeight, side = sideways();
  // While something is on its way, everything is dark and the words stay where they are.
  if (!at) { hole.dataset.off = String(performance.now()); return css(hole, `left:${W / 2}px;top:-40px;width:0;height:0`); }
  // Never over the bars above and below what scrolls.
  const r = at.getBoundingClientRect(), box = at.closest('.panel')?.getBoundingClientRect(), least = Math.max(4, box?.top ?? 0), most = Math.min(H - 4, box?.bottom ?? H);
  const top = Math.min(most - 4, Math.max(least, r.top - pad)), bottom = Math.max(top, Math.min(most, r.bottom + pad)), left = Math.max(4, r.left - pad), right = Math.min(W - 4, r.right + pad);
  // Something that has just appeared is lit at once, and followed while it grows. After that the light glides.
  const born = performance.now() - Number(hole.dataset.off ?? -1e4) < 900 ? 'transition:none;' : '';
  css(hole, `${born}left:${left}px;top:${top}px;width:${Math.max(0, right - left)}px;height:${bottom - top}px`);
  const below = H - bottom;
  if (big()) {
    // With room on all sides the words stand right beside what they are about, and never across the whole window.
    const w = Math.min(460 * unit(), W - 24), gap = 14, high = (v: number): number => Math.min(H - c - 10, Math.max(10, v)), wide = (v: number): number => Math.min(W - w - 10, Math.max(10, v)), tall = bottom - top > H * 0.45;
    const beside = W - right >= w + gap * 2 ? right + gap : left >= w + gap * 2 ? left - w - gap : -1;
    const [x, y] = beside >= 0 && (tall || (below < c + 24 && top < c + 24)) ? [beside, high((top + bottom - c) / 2)] : [wide((left + right - w) / 2), below >= c + 24 ? bottom + gap : top >= c + 24 ? top - c - gap : H - c - 14];
    css(card, `left:${x}px;right:auto;width:${w}px;max-width:none;top:${y}px`);
  } else {
    const y = side ? Math.max(8, (H - c) / 2) : below >= c + 20 ? bottom + 12 : top >= c + 20 ? top - c - 12 : top + bottom > H * 1.1 ? 8 : H - c - 14;
    css(card, `top:${y}px`);
  }
  if (walls.length) {
    css(walls[0], `left:0;right:0;top:0;height:${top}px`);
    css(walls[1], `left:0;right:0;top:${bottom}px;bottom:0`);
    css(walls[2], `left:0;width:${left}px;top:${top}px;height:${bottom - top}px`);
    css(walls[3], `left:${right}px;right:0;top:${top}px;height:${bottom - top}px`);
  }
}
