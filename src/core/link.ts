import { pack, report, type Report } from './journey';
import { bowlOut } from './gate';
import type { State } from './state';

/**
 * What a player said about talking to the server. It lives next to the save and never in it: a save code can be given away, this can not.
 * Nothing is sent before somebody said yes, and there is a yes for each of the two things.
 */
export interface Link {
  /** May we count how far you get? '' means nobody asked yet. */
  count: 'yes' | 'no' | '';
  /** A number made up on this device, so that a second diary takes the place of the first. */
  id: string;
  /** May we ring when the bowl is empty? */
  bell: boolean;
}
export const freshLink = (): Link => ({ count: '', id: '', bell: false });
export function readLink(raw: string | null): Link {
  try {
    const r = JSON.parse(raw ?? '') as Record<string, unknown>, id = typeof r.id === 'string' && /^[0-9a-f]{32}$/.test(r.id) ? r.id : '';
    return { count: r.count === 'yes' && id ? 'yes' : r.count === 'no' ? 'no' : '', id, bell: r.bell === true };
  } catch { return freshLink(); }
}
export const newId = (): string => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Only what kind of screen it is. The exact size would say more about you than we need to know. */
export const device = (w: number, h: number, touch: boolean, home: boolean): string => `${!touch ? 'computer' : Math.min(w, h) < 600 ? 'phone' : 'tablet'}${home ? ', home screen' : ''}`;
/** The diary as it goes to the makers: how far and how long, without a word that somebody wrote. */
export const diary = (s: State, screen: string): Report => report(s, { mood: 0, why: -1, text: '' }, screen);
export const diaryCode = (s: State, screen: string): string => pack(diary(s, screen));
/** After the first two stages there is something to tell, and it is still early enough to learn where people stop. */
export const mayAsk = (s: State, l: Link): boolean => l.count === '' && s.best >= 2;
/** Seconds until the bell should ring, or null when there is nothing to ring for. */
export const bellIn = (s: State): number | null => (bowlOut(s) ? Math.ceil(s.gate.guest!.left) : null);
