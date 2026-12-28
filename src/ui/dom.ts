import { clicks } from '../core/click';
import { basic, big } from './gear';

export { big };

/** A mouse and keys, so it helps to say which key does what. */
export const keyed = (): boolean => matchMedia('(hover: hover) and (pointer: fine)').matches;
/** With a finger you tap, with a mouse you click. Only for words nobody reads out loud. */
export const said = (text: string): string => (keyed() ? clicks(text) : text);
/** The button of a window that puts it away without doing anything else, the plainest one first. */
const AWAY = [/^(Close|Done)$/, /^(Later|Not now|Not yet|Decide later|Stay|Cancel|No|Map|Skip|Back)$/, /^(Back to .+|Leave it as it is|Keep it|Continue|Good to know|I understand|Wave goodbye)$/];
export function leaving(el: HTMLElement): HTMLElement | undefined {
  const all = [...el.querySelectorAll<HTMLElement>('button')].filter((b) => !b.classList.contains('none') && b.getClientRects().length > 0);
  for (const r of AWAY) { const b = all.find((x) => r.test(x.textContent?.trim() ?? '')); if (b) return b; }
  return undefined;
}
/** How much bigger everything is drawn than on a phone. */
export const unit = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;

type Child = Node | string | null | false;
type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const k of Object.keys(props)) {
    const v = props[k];
    if (k === 'class') el.className = String(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v !== undefined && v !== null) el.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}
const widths = new Map<string, string>();
let ruler: CanvasRenderingContext2D | null = null;
/** The name of a creature in a narrow frame. `--w` says how wide it is, counted in its own letter size, so that phone.css can make the few long ones a little smaller. */
export function named(tag: 'b' | 'small' | 'span', name: string): HTMLElement {
  let w = widths.get(name);
  // Measured once, unless the letters are still on their way.
  if (!w) { ruler ??= document.createElement('canvas').getContext('2d')!; ruler.font = "100px 'Ward'"; w = (ruler.measureText(name).width / 100).toFixed(2); if (document.fonts.check(ruler.font)) widths.set(name, w); }
  return h(tag, { style: `--w:${w}` }, name);
}
/** A small drawing out of kit/icons.ts, on a canvas of its own. */
export function icon(name: string, cls = ''): HTMLElement {
  const s = h('span', { class: `ic drawn ${cls}`, 'aria-hidden': 'true' }), pic = basic().picture(name);
  if (pic) { const c = h('canvas', { width: pic.width, height: pic.height }); c.getContext('2d')!.drawImage(pic, 0, 0); s.append(c); }
  return s;
}
export function setText(el: Element, v: string): void {
  if (el.textContent !== v) el.textContent = v;
}
export function toggle(el: Element, cls: string, on: boolean): void {
  if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on);
}

/** Tap once to act once; keep holding to repeat, faster and faster. Scrolling cancels it. */
export function hold(el: HTMLElement, act: () => boolean): void {
  let timer = 0;
  let sx = 0, sy = 0;
  let held = false;
  const stop = (): void => {
    clearTimeout(timer);
    timer = 0;
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    sx = e.clientX;
    sy = e.clientY;
    held = false;
    let wait = 170;
    const go = (): void => {
      held = true;
      if (!act()) return stop();
      wait = Math.max(38, wait * 0.86);
      timer = window.setTimeout(go, wait);
    };
    stop();
    timer = window.setTimeout(go, 380);
  });
  el.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) stop();
  });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(k, stop);
  el.addEventListener('click', () => {
    if (!held) act();
    held = false;
  });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

const trims = new WeakMap<HTMLCanvasElement, [number, number, number, number]>();
/** The box around the drawn pixels, so a small creature fills its frame as well as a large one. */
export function bounds(c: HTMLCanvasElement): [number, number, number, number] {
  let r = trims.get(c);
  if (!r) {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    r = x1 < x0 ? [0, 0, c.width, c.height] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
    trims.set(c, r);
  }
  return r;
}
export function sprite(src: HTMLCanvasElement, cls = ''): HTMLCanvasElement {
  // Three times as many dots, so that it stays sharp at every size the page gives it.
  const [x, y, w, hh] = bounds(src), k = 3;
  const c = h('canvas', { class: `spr ${cls}`, width: w * k, height: hh * k }), g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, x, y, w, hh, 0, 0, w * k, hh * k);
  return c;
}

let toastBox: HTMLElement | null = null;
export function toast(text: string, kind = ''): void {
  toastBox ??= document.body.appendChild(h('div', { class: 'toasts', role: 'status' }));
  while (toastBox.children.length > 2) toastBox.firstChild?.remove();
  const t = h('div', { class: `toast ${kind}` }, text);
  toastBox.append(t);
  setTimeout(() => t.classList.add('out'), 1900);
  setTimeout(() => t.remove(), 2300);
}
/** A fight starts with a clear view. */
export const clearToasts = (): void => toastBox?.replaceChildren();
