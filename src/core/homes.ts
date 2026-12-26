import type { Mods, Who } from './data';
import { hearthOf, type Stats } from './calc';
import { peopleHere } from './tale';
import type { State } from './state';

/**
 * Everybody by the fire begins in a tent. You build them something better, one home at a time, and people with a door of their own
 * open up: the second favour needs a hut, the third a cottage, the fourth a house. All homes together make a village.
 */
export const HOUSES: readonly Who[] = ['rook', 'pim', 'jory', 'ilse', 'hale', 'bram', 'quill', 'edda', 'mourne', 'maud', 'fray', 'lull', 'ott'];
export const HOME_MAX = 5;
export const HOME_NAME: readonly string[] = ['', 'a tent', 'a hut', 'a cottage', 'a house', 'a house with a garden'];
/** What it takes to get to a level: how far the Hearth is, timber, stone, seconds. */
const COST: readonly { hearth: number; timber: number; stone: number; secs: number }[] = [
  { hearth: 0, timber: 0, stone: 0, secs: 0 }, { hearth: 0, timber: 0, stone: 0, secs: 0 },
  { hearth: 3, timber: 1100, stone: 700, secs: 1200 }, { hearth: 5, timber: 14000, stone: 11000, secs: 4 * 3600 },
  { hearth: 7, timber: 130000, stone: 140000, secs: 12 * 3600 }, { hearth: 9, timber: 1100000, stone: 1300000, secs: 24 * 3600 },
];
/** Somebody in a house with a garden is worth two hearts more. */
export const GARDEN_HEARTS = 2;

type Plain = Pick<State, 'homes'>;
/** Without looking whether somebody is there: 0 means that nobody of that name has a home. */
export const homeOf = (s: Plain, who: Who): number => s.homes[who] ?? 0;
export const residents = (s: State): Who[] => peopleHere(s).map((p) => p.id).filter((w) => HOUSES.includes(w));
export const homeLv = (s: State, who: Who): number => (residents(s).includes(who) ? Math.max(1, homeOf(s, who)) : 0);
export const comfort = (s: State): number => residents(s).reduce((a, w) => a + Math.max(1, homeOf(s, w)), 0);
/** Every home of the same kind makes the next one a little dearer: the good timber is further away each time. */
export function homeCost(s: State, st: Stats, who: Who): { hearth: number; timber: number; stone: number; secs: number } {
  const lv = Math.min(HOME_MAX, homeLv(s, who) + 1), c = COST[lv], had = residents(s).filter((w) => homeLv(s, w) >= lv).length;
  const k = (1 + 0.15 * had) * (1 - Math.min(0.5, st.mods.build ?? 0));
  return { hearth: c.hearth, timber: Math.round(c.timber * k), stone: Math.round(c.stone * k), secs: c.secs * (1 - Math.min(0.6, st.mods.haste ?? 0)) };
}
export type HomeWhy = 'ok' | 'none' | 'max' | 'hearth' | 'busy' | 'goods';
export function canRaise(s: State, st: Stats, who: Who): HomeWhy {
  const lv = homeLv(s, who);
  if (!lv) return 'none';
  if (lv >= HOME_MAX) return 'max';
  const c = homeCost(s, st, who);
  if (hearthOf(s) < c.hearth) return 'hearth';
  if (s.raise) return 'busy';
  return s.timber < c.timber || s.stone < c.stone ? 'goods' : 'ok';
}
export function raise(s: State, st: Stats, who: Who): boolean {
  if (canRaise(s, st, who) !== 'ok') return false;
  const c = homeCost(s, st, who);
  s.timber -= c.timber; s.stone -= c.stone;
  s.homes[who] = homeLv(s, who);
  s.raise = { who, left: Math.max(1, c.secs) };
  return true;
}
/** A finished home waits until you come and look. */
export const homeReady = (s: State): boolean => !!s.raise && s.raise.left <= 0;
export function moveIn(s: State): { who: Who; lv: number; steps: Step[] } | null {
  if (!homeReady(s)) return null;
  const who = s.raise!.who, lv = Math.min(HOME_MAX, Math.max(1, homeOf(s, who)) + 1);
  s.homes[who] = lv;
  s.raise = null;
  s.stats.built++;
  return { who, lv, steps: grow(s) };
}
/** Everybody who came since the last time you looked. */
export function settle(s: State): Who[] {
  const out: Who[] = [];
  for (const p of peopleHere(s)) if (!s.homes[p.id]) { s.homes[p.id] = 1; if (p.id !== 'wren' && p.id !== 'journal') out.push(p.id); }
  return out;
}

// ---------------------------------------------------------------- the village
export interface Step { id: string; need: number; name: string; text: string; keys: number; mods: Mods }
/** What appears between the homes when there are enough of them. Every step is worth something for good. */
export const VILLAGE: readonly Step[] = [
  { id: 'line', need: 4, name: 'A clothes line', text: 'Somebody hung up one sock. The next morning it had company.', keys: 1, mods: { essence: 0.02 } },
  { id: 'bench', need: 7, name: 'A bench by the road', text: 'It faces outwards, so you can see who is coming.', keys: 1, mods: { patrol: 0.5 } },
  { id: 'lights', need: 11, name: 'Lanterns on a string', text: 'Nobody put them up. Everybody says that it was somebody else.', keys: 1, mods: { xp: 0.03 } },
  { id: 'beds', need: 16, name: 'Flower beds', text: 'Half of it is mint. It was not planted. It arrived.', keys: 2, mods: { hp: 0.02 } },
  { id: 'path', need: 21, name: 'A paved path', text: 'There is a small footprint in the ninth stone. It was left there on purpose.', keys: 2, mods: { timber: 0.05, stone: 0.05 } },
  { id: 'pump', need: 27, name: 'A pump', text: 'It takes eleven strokes before anything comes. People have started to talk while they wait.', keys: 2, mods: { heal: 0.04 } },
  { id: 'stall', need: 33, name: 'A market stall', text: 'Open on Thursdays, and whenever somebody is standing behind it.', keys: 2, mods: { trip: 0.08 } },
  { id: 'pole', need: 40, name: 'A pole with ribbons', text: 'Nobody remembers the steps. That has not stopped anybody.', keys: 3, mods: { spirit: 0.03 } },
  { id: 'clock', need: 47, name: 'A clock', text: 'It is four minutes late. It was put to a vote, and it stays that way.', keys: 3, mods: { haste: 0.05 } },
  { id: 'sign', need: 55, name: 'A name on the road', text: 'The sign says Candlewick. Underneath, in smaller letters: again.', keys: 5, mods: { atk: 0.04, hp: 0.04 } },
];
export const nextStep = (s: State): Step | null => VILLAGE[s.village] ?? null;
export const hasStep = (s: Pick<State, 'village'>, id: string): boolean => VILLAGE.findIndex((x) => x.id === id) < s.village;
function grow(s: State): Step[] {
  const c = comfort(s), out: Step[] = [];
  while (nextStep(s) && c >= nextStep(s)!.need) { const x = nextStep(s)!; s.village++; s.keys += x.keys; out.push(x); }
  return out;
}
/** Somebody who moves in counts as well, so the village can also grow without a hammer. */
export const growNow = grow;
