import { decode, encode } from '../core/state';
import { h, icon, toast } from './dom';
import type { App } from './app';

/** Keeping your game safe: Safari may clear a site that was not opened for a week, but not one on the home screen. */
const nav = navigator as Navigator & { standalone?: boolean };
type Ask = Event & { prompt(): Promise<unknown> };
let ask: Ask | null = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as Ask; });
export const installed = (): boolean => nav.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const apple = (): boolean => /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
const framed = (): boolean => { try { return window.top !== window.self; } catch { return true; } };
export const canHome = (): boolean => !installed() && !framed() && (apple() || !!ask);
/** Asks the browser not to clear the game when space runs out. Not every browser listens. */
export function hold(): void {
  try { void navigator.storage?.persist?.().catch(() => undefined); } catch { /* not here */ }
}
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
/** Asked once, at a moment when there is something to come back for. */
export function offerHome(app: App): void {
  const s = app.s;
  if (s.seen.includes('homescreen') || !canHome() || (s.log.visits.length < 2 && !s.gate.guest?.fed)) return;
  s.seen.push('homescreen');
  app.later(() => homeSheet(app));
}
export function homeSheet(app: App): void {
  const step = (n: number, ...kids: (Node | string)[]): HTMLElement => h('li', {}, h('i', {}, String(n)), h('span', {}, ...kids));
  const later = h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Not now');
  if (!apple()) {
    return app.openModal(app.sheet('safe', h('div', { class: 'bigcharm' }, icon('download')), h('h2', {}, 'Keep Wardbound at hand'), h('p', {}, 'Put it on your home screen. It opens full screen, and your game comes along.'),
      h('div', { class: 'two' }, later, h('button', { class: 'btn', onclick: () => { const q = ask; ask = null; app.closeModal(); void q?.prompt(); } }, 'Add it'))));
  }
  const copy = h('button', { class: 'btn', onclick: () => { void copyText(encode(app.s)).then((ok) => { app.snd[ok ? 'buy' : 'deny'](); copy.textContent = ok ? 'Copied. Now step 2' : 'Copy it in Settings'; }); } }, 'Copy my game');
  app.openModal(app.sheet('safe', h('div', { class: 'bigcharm' }, icon('house')), h('h2', {}, 'Keep your game safe'), h('p', {}, 'Safari can clear a game that was not opened for a week. On your home screen it stays, and it opens full screen.'),
    h('ol', { class: 'steps' }, step(1, copy), step(2, 'Tap ', icon('share'), ' in Safari, then ', h('b', {}, 'Add to Home Screen'), ' ', icon('square-plus')), step(3, 'Open it from there and tap ', h('b', {}, 'Paste my game'))),
    h('p', { class: 'note' }, 'From then on, play there. You find this again in Settings.'), later));
}
/** On the home screen the game starts empty: paste what you copied. */
export function bringSheet(app: App): void {
  const box = h('textarea', { rows: 3, spellcheck: 'false', 'aria-label': 'Save code', placeholder: 'Paste your save code here' });
  const load = (code: string): void => { const n = decode(code, Date.now()); if (n) app.replace(n); else { app.snd.deny(); toast('That is not a save code. Copy it again in Safari', 'bad'); } };
  app.openModal(app.sheet('safe', h('h2', {}, 'Bring your game along'), h('p', {}, 'Copy your game in Safari first: Settings, then Copy my code.'),
    h('button', { class: 'btn', 'data-go': true, onclick: () => { navigator.clipboard?.readText?.().then(load, () => box.focus()); } }, icon('clipboard-copy'), 'Paste my game'), box,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => app.closeModal() }, 'Start fresh'), h('button', { class: 'btn ghost', onclick: () => load(box.value) }, 'Load this code'))));
}
/** Nothing is written down here. Say so, instead of letting somebody play for an hour for nothing. */
export function unsafeSheet(app: App): void {
  app.openModal(app.sheet('safe', h('div', { class: 'bigcharm' }, icon('triangle-alert')), h('h2', {}, 'This game is not being saved'), h('p', {}, 'Your browser does not let Wardbound keep anything. That happens in a private window, inside some apps, or when the device is full.'),
    h('p', {}, 'Open the game in a normal window to keep what you earn. Already far? Copy your game and take it along.'),
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => { void copyText(encode(app.s)).then((ok) => toast(ok ? 'Save code copied' : 'Copy it in Settings')); } }, 'Copy my game'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'I understand'))));
}
