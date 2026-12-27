import { h, keyed, toggle } from './dom';

type Keys = Navigator & { keyboard?: { lock?: (codes: string[]) => Promise<void> } };
/** On a pc the game can fill the whole screen. Where the browser allows it, Escape stays a key of the game, and holding it down leaves. */
export function fullRow(): HTMLElement | null {
  if (!keyed() || !document.fullscreenEnabled) return null;
  const on = (): boolean => document.fullscreenElement !== null, b = h('button', { class: 'switch', role: 'switch', 'aria-label': 'Full screen' }, h('i', {}));
  const show = (): void => { toggle(b, 'on', on()); b.setAttribute('aria-checked', String(on())); };
  const changed = (): void => { if (b.isConnected) show(); else document.removeEventListener('fullscreenchange', changed); };
  b.addEventListener('click', () => { void (on() ? document.exitFullscreen() : document.documentElement.requestFullscreen().then(() => (navigator as Keys).keyboard?.lock?.(['Escape']))).catch(() => undefined); });
  document.addEventListener('fullscreenchange', changed);
  show();
  return h('div', { class: 'row' }, h('span', {}, 'Full screen'), b);
}
