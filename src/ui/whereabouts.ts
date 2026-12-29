import { REGIONS } from '../core/data';
import { BOWL_KIN, DARK_FROM, DEEP_AT, DEEP_KIN, HOME_OF, OFF, PAGE, about, isDark } from '../core/nightfolk';
import type { State } from '../core/state';

const place = (id: string): string => REGIONS.find((r) => r.id === HOME_OF[id])!.name, small = (x: string): string => x.replace(/^The /, 'the ');
/** Where somebody comes from, in a few words, for on its own card. */
export const from = (id: string): string => (DEEP_AT[id] ? `From floor ${DEEP_AT[id]} of the Descent` : HOME_OF[id] ? `From ${small(place(id))}${isDark(id) ? ', after dark' : ''}` : 'From nobody knows where');
/** Where to look for somebody you have never met. */
export function seek(s: State, id: string): string {
  if (DEEP_AT[id]) return `It has never been up here. It lives on floor ${DEEP_AT[id]} of the Descent, and it wants to be bound by hand.`;
  if (!HOME_OF[id]) return 'You will not find it on the road. It only comes to the bowl at your gate, now and then. Look out for prints that make no sense.';
  if (!isDark(id)) return `It comes from ${small(place(id))}. Open rifts to meet it, or look for strays on the road.`;
  return about(s, id) ? `It comes from ${small(place(id))}, but only after dark: from stage ${DARK_FROM[id]} on. Open rifts to meet it, or look for strays there.` : `It comes from ${small(place(id))}, but only when it is very late. From stage ${DARK_FROM[id]} on it is dark enough.`;
}
/** Why the Rift cannot bring it yet. */
export const notYet = (id: string): string => (isDark(id) ? `Rifts can bring this one from stage ${DARK_FROM[id]} on.` : HOME_OF[id] ? `Rifts can bring this one once you reach ${small(place(id))}.` : 'Once you have met, rifts can bring it as well.');
/** Under a shadow in the album, for those who are not a matter of luck. */
export const hint = (id: string): string => (DEEP_AT[id] ? `Floor ${DEEP_AT[id]}` : BOWL_KIN.includes(id) ? 'Your gate' : '');

/** One part of a page: who is in it, what stands above it, and which prize it counts for. */
export interface Part { ids: string[]; title: string; text: (s: State) => string; /** It is dark where they are. */ late?: boolean }
export interface Tab { name: string; sets: { page: string; what: string }[]; parts: Part[] }
/** The album: every place with the ten who live there and the five who come out after dark, and then everybody who lives nowhere on the road. */
export const ALBUM: Tab[] = [
  ...REGIONS.map((r, i): Tab => ({ name: r.name.replace(/^The /, ''), sets: [{ page: r.id, what: 'all ten who live here' }, { page: `${r.id}2`, what: 'all five after dark' }], parts: [
    { ids: PAGE[r.id], title: '', text: () => '' },
    { ids: PAGE[`${r.id}2`], late: true, title: 'After dark', text: (s) => `They only come out when it is very late${s.best + 1 >= 61 + i * 10 ? '' : `, from stage ${61 + i * 10} on`}.` },
  ] })),
  { name: 'Off the road', sets: [{ page: OFF, what: 'all ten' }], parts: [
    { ids: DEEP_KIN, late: true, title: 'Deep down', text: () => 'Each has a floor of its own in the Descent.' },
    { ids: BOWL_KIN, title: 'Only at your gate', text: () => 'Now and then one comes to the bowl.' },
  ] },
];
/** The country it stands in on its own page: at night for whoever comes out at night, underground for whoever lives there, and at your own gate for whoever only comes to the bowl. */
export const landFor = (id: string): string => (DEEP_AT[id] ? 'below' : HOME_OF[id] ? `${HOME_OF[id]}${isDark(id) ? '2' : ''}` : 'home2');
