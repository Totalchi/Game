import { big, unit } from './dom';
import { gear, lying } from './gear';
import { noteFoot, roller, sight } from './kit/sheet';

/** Finding something on the screen, and putting light on it with the words next to it. Used by the tours and the lessons. */
const look = (at: string): HTMLElement | null => { for (const q of at.split(', ')) { const el = [...document.querySelectorAll<HTMLElement>(q)].find((x) => x.offsetWidth > 0 && x.offsetHeight > 0); if (el) return el; } return null; };
/** The first of these that can be seen. If the first one is on another page of the book, that page is opened for it. */
export const find = (at: string): HTMLElement | null => { const cut = at.indexOf(', '), top = cut < 0 ? at : at.slice(0, cut), el = look(top); if (el) return el; gear().seek(top); return look(top) ?? (cut < 0 ? null : find(at.slice(cut + 2))); };

const css = (el: HTMLElement, v: string): void => { if (el.dataset.at !== v) { el.dataset.at = v; el.style.cssText = v; } };
/** On a phone the world lies behind the bars and the page. This is whether something is part of it, */
const world = (el: HTMLElement): boolean => !big() && (el.matches('.bscene') || (!!el.closest('.panel') && !el.closest('.unfold, .stagecard')));
/** and this is what you can see of it: left, top, right and bottom. */
function open(): [number, number, number, number] {
  const edge = (q: string): DOMRect | undefined => look(q)?.getBoundingClientRect(), fight = look('.bscene');
  // In a fight that is the half where the Wraiths stand, without what Wren says in the yard.
  if (fight) {
    const says = edge('.drill'), side = lying();
    return [innerWidth / 2, Math.max(edge('.btop')?.bottom ?? 0, side ? says?.bottom ?? 0 : 0), innerWidth, Math.min(edge(side ? '.bhint, .moves' : '.bpanel')?.top ?? innerHeight, side ? innerHeight : says?.top ?? innerHeight)];
  }
  const page = look('.stagecard, .unfold'), r = page?.getBoundingClientRect();
  if (lying()) return [edge('.nav')?.right ?? 0, edge('.top')?.bottom ?? 0, r?.left ?? innerWidth, innerHeight];
  return [0, noteFoot(), innerWidth, r?.top ?? innerHeight];
}
/** Brings into sight what this is about, with enough room next to it for the card. */
export function show(q: string, card: HTMLElement): void {
  const at = find(q);
  if (!at) return;
  const down = (): void => { const page = big() ? null : look('.unfold'); if (page) roller(page).scrollTop = 0; };
  // The note with what to do next is only there while the page is down.
  if (at.closest('.aims')) down();
  if (world(at)) {
    // The page slides down, and what lies behind it moves to the middle of what you can see.
    gear().seek(q);
    const land = at.parentElement?.closest<HTMLElement>('.yardbox');
    down();
    if (land) { const r = at.getBoundingClientRect(), [, top, , foot] = open(); land.scrollTop += (r.top + r.bottom - top - foot) / 2; }
    return;
  }
  const to = (block: ScrollLogicalPosition): void => at.scrollIntoView({ block, behavior: 'instant' as ScrollBehavior });
  to('center');
  const r = at.getBoundingClientRect(), need = card.offsetHeight + 26;
  if (!lying() && innerHeight - r.bottom < need && r.top < need) to('start');
}
/** While something is being explained. With a phone on its side, windows move over for the words. */
export const aside = (on: boolean): void => { document.body.classList.toggle('aside', on); document.body.classList.remove('newslow'); };

/** Lights up `at` and puts the card where there is most room. `walls` are the four sides that keep fingers off everything else. */
export function put(hole: HTMLElement, card: HTMLElement, at: HTMLElement | null, walls: HTMLElement[] = []): void {
  const W = innerWidth, H = innerHeight, pad = 5, c = card.offsetHeight;
  // While something is on its way, everything is dark, nothing can be tapped, and the words stay where they are.
  if (!at) { hole.dataset.off = String(performance.now()); if (walls.length) css(walls[0], 'left:0;right:0;top:0;height:100%'); return css(hole, `left:${W / 2}px;top:-40px;width:0;height:0`); }
  // Never over the bars above and below what scrolls, and of the world only what sticks out from behind the page.
  const r = at.getBoundingClientRect(), page = at.closest<HTMLElement>(big() ? '.leaf' : '.unfold'), box = page && !big() ? sight(page) : (page ?? at.closest('.panel'))?.getBoundingClientRect(), free = world(at) ? open() : null, rim = page && big() ? pad : 0;
  const least = Math.max(4, (box?.top ?? 0) - rim, free?.[1] ?? 0), most = Math.min(H - 4, (box?.bottom ?? H) + rim, free?.[3] ?? H);
  const top = Math.min(most - 4, Math.max(least, r.top - pad)), bottom = Math.max(top, Math.min(most, r.bottom + pad)), left = Math.max(4, free?.[0] ?? 0, r.left - pad), right = Math.max(left, Math.min(W - 4, free?.[2] ?? W, r.right + pad));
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
  } else if (lying()) {
    // On its side there is no room above it or below it, so the words stand on the half where nothing is lit. A window has moved over for them.
    const far = !at.closest('.modal') && (left + right) / 2 < W / 2;
    css(card, `${far ? 'left:auto;right:calc(env(safe-area-inset-right, 0px) + 8px)' : 'left:calc(env(safe-area-inset-left, 0px) + 8px);right:auto'};top:${Math.max(6, (H - c) / 2)}px`);
  } else {
    // Without room on either side it covers as little as it can.
    const y = below >= c + 20 ? bottom + 12 : top >= c + 20 ? top - c - 12 : 8 + c - top < bottom - (H - c - 14) ? 8 : H - c - 14;
    css(card, `top:${y}px`);
    // News comes in along the edge where neither the words nor the light are.
    document.body.classList.toggle('newslow', Math.min(y, top) < 64 && Math.max(y + c, bottom) < H - 64);
  }
  if (walls.length) {
    css(walls[0], `left:0;right:0;top:0;height:${top}px`);
    css(walls[1], `left:0;right:0;top:${bottom}px;bottom:0`);
    css(walls[2], `left:0;width:${left}px;top:${top}px;height:${bottom - top}px`);
    css(walls[3], `left:${right}px;right:0;top:${top}px;height:${bottom - top}px`);
  }
}
