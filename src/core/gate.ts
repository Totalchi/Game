import { SP, SPECIES, STAR_COST, type El, type Rarity, type Role, type Species } from './data';
import { BOWL_PRINT, about } from './nightfolk';
import type { State } from './state';

/**
 * The guest at the gate. Somebody stands there and goes when you look, so you leave a bowl out and do something else.
 * It never goes back a step and never leaves: staying away costs nothing, and the bowl simply waits.
 */
export const GATE_AT = 4;
export const FOODS = {
  soup: { name: 'Hot soup', color: '#e0703a', hints: ['It is shivering a little.', 'Its breath makes clouds tonight.'] },
  honey: { name: 'Honey bread', color: '#f2b632', hints: ['It has been watching the bees all day.', 'It licked the spoon that somebody left on the wall.'] },
  onion: { name: 'Pickled onion', color: '#cfe08a', hints: ['It pulls a face at anything sweet.', 'It likes things that bite back.'] },
  plum: { name: 'Cold plums', color: '#8a4bb0', hints: ['There are plum stones along the wall, in a neat row.', 'It sat under the fruit tree until dark.'] },
  fish: { name: 'Smoked fish', color: '#7fb0c8', hints: ['It has been sniffing at the smokehouse door.', 'It came up from the river, still dripping.'] },
  milk: { name: 'Warm milk', color: '#f6efe0', hints: ['It yawned. Twice.', 'It looks as if it has not slept for a long time.'] },
} as const;
export type Food = keyof typeof FOODS;
export const FOOD_IDS = Object.keys(FOODS) as Food[];

export interface Guest {
  sp: string;
  /** Steps taken towards you, out of `NEED`. */
  near: number;
  /** Bowls it has eaten, which also decides what it feels like next time. */
  fed: number;
  /** What is in the bowl, and how many seconds until somebody has eaten it. */
  out: Food | null;
  left: number;
}
export interface Gate {
  guest: Guest | null;
  /** Three sets of prints to choose from, when nobody is there. */
  tracks: string[];
  /** How many came in. */
  in: number;
  seed: number;
}
export const freshGate = (): Gate => ({ guest: null, tracks: [], in: 0, seed: 0 });

/** Steps until it comes in. Mythics are never at the gate. */
export const NEED: Partial<Record<Rarity, number>> = { rare: 5, epic: 12, legendary: 40 };
/** Steps for a bowl it likes, and for any other. */
export const LIKED = 2, EATEN = 1;
const HOUR = 3600;
/** The first guest is quick, so that there is something to find on the very first day, and again that evening. */
const FIRST = [600, HOUR, 4 * HOUR], REST = 6 * HOUR;
export const waitOf = (g: Gate): number => (g.in === 0 ? FIRST[g.guest?.fed ?? 0] : g.guest?.fed === 0 ? HOUR : undefined) ?? REST;
export const needOf = (sp: string): number => NEED[SP[sp].rarity] ?? 5;

const mix = (seed: number, n: number): number => { let x = Math.imul(seed ^ (n + 1) * 0x9e3779b1, 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; };
/** Tonight's mood: three things to choose from, one of which it would love, and a sign of which. The same until the bowl is empty. */
export function mood(g: Gate): { want: Food; menu: Food[]; hint: string } {
  const at = mix(g.seed, g.in * 1000 + (g.guest?.fed ?? 0)), all = FOOD_IDS.slice(), take = (n: number): Food => all.splice(n % all.length, 1)[0];
  const want = take(at), menu = [take(at >>> 5), take(at >>> 9)];
  menu.splice((at >>> 14) % 3, 0, want);
  return { want, menu, hint: FOODS[want].hints[(at >>> 18) % 2] };
}
/** Four creatures live nowhere on the road. A bowl is the only thing they come for, and now and then it is one of them. */
const isGuest = (id: string): boolean => BOWL_PRINT[id] !== undefined;
export const STRANGE = 0.3;
/** Who could be out there: someone you have never met, as long as there is one. Of the strange ones never more than one at a time. */
function someone(s: State, r: Rarity, not: string[], rnd: () => number): string {
  const odd = s.gate.in > 0 && !not.some(isGuest), alike = (x: Species): boolean => not.some((id) => SP[id].el === x.el), shy = odd ? SPECIES.filter((x) => x.rarity === r && isGuest(x.id) && !s.owned[x.id] && !alike(x)) : [];
  if (shy.length && rnd() < STRANGE) return shy[Math.floor(rnd() * shy.length)].id;
  const all = SPECIES.filter((x) => x.rarity === r && !not.includes(x.id) && (isGuest(x.id) ? odd : about(s, x.id))), unmet = all.filter((x) => !s.owned[x.id]), growing = all.filter((x) => (s.owned[x.id]?.star ?? 0) < STAR_COST.length);
  const some = unmet.length ? unmet : growing.length ? growing : all;
  // Three different kinds of prints, so that there is something to choose.
  const other = some.filter((x) => !alike(x)), from = other.length ? other : some;
  return from[Math.floor(rnd() * from.length)].id;
}
/** Makes sure there is something to choose. The first time all three are quick ones. */
export function prints(s: State, rnd: () => number = Math.random): string[] {
  const g = s.gate;
  if (!g.guest && g.tracks.length < 3) {
    g.seed ||= 1 + Math.floor(rnd() * 1e9);
    const want: Rarity[] = !g.in ? ['rare', 'rare', 'rare'] : s.best < 20 ? ['rare', 'epic', 'epic'] : ['rare', 'epic', 'legendary'];
    g.tracks = [];
    for (const r of want) g.tracks.push(someone(s, r, g.tracks, rnd));
  }
  return g.tracks;
}
export function follow(s: State, i: number): boolean {
  const g = s.gate, sp = g.tracks[i];
  if (s.best < GATE_AT || g.guest || !sp) return false;
  g.guest = { sp, near: 0, fed: 0, out: null, left: 0 };
  g.tracks = [];
  return true;
}
export function putOut(s: State, f: Food): boolean {
  const g = s.gate;
  if (!g.guest || g.guest.out || !mood(g).menu.includes(f)) return false;
  g.guest.out = f;
  g.guest.left = waitOf(g);
  return true;
}
/** Somebody has been, and you have not looked yet. */
export const emptyBowl = (s: State): boolean => !!s.gate.guest?.out && s.gate.guest.left <= 0;
export const bowlOut = (s: State): boolean => !!s.gate.guest?.out && s.gate.guest.left > 0;
/** There is something for you to do at the gate. */
export const gateOpen = (s: State): boolean => s.best >= GATE_AT;
export const gateCalls = (s: State): boolean => gateOpen(s) && !bowlOut(s);
/** Look into the empty bowl: did it like it, and how close did it come? */
export function look(s: State): { liked: boolean; food: Food; steps: number; here: boolean } | null {
  const g = s.gate, x = g.guest;
  if (!x || !emptyBowl(s)) return null;
  const food = x.out!, liked = mood(g).want === food, steps = liked ? LIKED : EATEN;
  x.near = Math.min(needOf(x.sp), x.near + steps);
  x.fed++;
  x.out = null;
  x.left = 0;
  return { liked, food, steps, here: x.near >= needOf(x.sp) };
}

const PRINT: Record<El, string> = { ember: 'The grass is scorched in little circles.', tide: 'Wet prints, although it has not rained.', bloom: 'Where it stood, the grass is higher.', storm: 'The hinges of the gate hum when you touch them.', hollow: 'The prints come here. None of them go away again.' };
const SIGN: Record<Role, string> = { Striker: 'The gate creaked and it was gone. You only heard how fast.', Guardian: 'It must be heavy. The gatepost leans a little now.', Caster: 'While it was here, the lantern burned in another colour.', Mender: 'There was a crack in the bowl. It has healed.' };
export const printOf = (sp: string): string => BOWL_PRINT[sp] ?? PRINT[SP[sp].el];
/** What you know by now. It tells you more the closer it comes, but its name comes last. */
export function clue(x: Guest): string {
  const p = x.near / needOf(x.sp);
  return p < 0.34 ? printOf(x.sp) : p < 0.67 ? SIGN[SP[x.sp].role] : `Somebody on the road has seen it. “${SP[x.sp].lore}”`;
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {});
const int = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(Math.max(0, Math.min(max, v))) : 0);
const comes = (id: unknown): id is string => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SP, id) && SPECIES.some((x) => x.id === id) && !!NEED[SP[id].rarity];
/** A save can contain anything. */
export function readGate(v: unknown, best: number): Gate {
  const r = rec(v), g = freshGate(), x = rec(r.guest);
  if (best < GATE_AT) return g;
  g.in = int(r.in, 1e6);
  g.seed = int(r.seed, 1e9);
  if (comes(x.sp)) {
    g.guest = { sp: x.sp, near: int(x.near, needOf(x.sp) - 1), fed: int(x.fed, 1e4), out: null, left: 0 };
    if (FOOD_IDS.includes(x.out as Food)) { g.guest.out = x.out as Food; g.guest.left = Math.min(waitOf(g), Math.max(0, typeof x.left === 'number' && Number.isFinite(x.left) ? x.left : 0)); }
  } else if (Array.isArray(r.tracks) && r.tracks.length === 3 && new Set(r.tracks).size === 3 && r.tracks.every(comes)) g.tracks = r.tracks.slice();
  return g;
}
