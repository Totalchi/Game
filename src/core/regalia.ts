import { moons } from './hard';
import type { State } from './state';

/** Regalia: a complete look, and there is one of each. One creature wears it, and it can be handed on. It never changes a number in a fight. */
export type RegaliaId = 'starborn' | 'molten' | 'winter' | 'seraph' | 'eclipse' | 'clockwork' | 'springs' | 'rose' | 'moonlit';
export interface Regalia {
  id: RegaliaId;
  name: string;
  text: string;
  /** What it adds, in a few words. */
  adds: string;
  color: string;
  /** Regalia you can earn; without this it belongs to the shop. */
  earn?: { text: string; need: number; have: (s: State) => number };
}
/** Whoever holds the gate for the first time may choose one of these to keep. The others wait for the shop. */
export const FIRST_SETS: readonly RegaliaId[] = ['molten', 'starborn', 'rose'];
export const REGALIA: readonly Regalia[] = [
  { id: 'eclipse', name: 'Black Sun', text: 'Somewhere it is always noon, and somebody is standing in front of it.', adds: 'A burning eclipse, living shadow and a rim of light', color: '#ff7a4a' },
  { id: 'starborn', name: 'Starborn', text: 'If you look closely, one of the stars looks back.', adds: 'A moving galaxy, orbiting moons and falling stars', color: '#9a86ff' },
  { id: 'seraph', name: 'Seraph', text: 'It does not know why everybody has gone quiet.', adds: 'Beating wings of light, a halo and drifting feathers', color: '#ffe08a' },
  { id: 'molten', name: 'Heart of the Forge', text: 'It was never angry. It was only ever warm.', adds: 'Obsidian skin, flowing lava and a crown of fire', color: '#ff8a2a' },
  { id: 'rose', name: 'Rose Window', text: 'The cathedral fell. The light that came through it did not.', adds: 'Living stained glass and a turning window', color: '#ff5f9a' },
  { id: 'clockwork', name: 'Grand Clockwork', text: 'Wound once, a very long time ago, by someone who meant it.', adds: 'Brass plates, turning gears and a winding key', color: '#e0a44a' },
  { id: 'springs', name: 'A Thousand Springs', text: 'Broken many times. Mended with gold, every time.', adds: 'Porcelain mended with gold, and a cherry tree in bloom', color: '#ffa9c8', earn: { text: 'Hear 25 memories', need: 25, have: (s) => Object.values(s.owned).reduce((a, o) => a + o.mem, 0) } },
  { id: 'winter', name: 'Winter Crown', text: 'The first snow asked who was king here. Nobody else answered.', adds: 'Cut ice, a crown of frost and falling snow', color: '#8fdcff', earn: { text: 'Reach the end of the second night', need: 120, have: (s) => s.best } },
  { id: 'moonlit', name: 'Moonlit Water', text: 'It was only ever a pond. But the moon came every night to look at it.', adds: 'Skin like a still lake, a great pale moon and moths that follow it', color: '#8fb4c9', earn: { text: 'Win 12 moons on the road', need: 12, have: (s) => moons(s.stars) } },
];
export const REGAL: Record<string, Regalia> = Object.fromEntries(REGALIA.map((x) => [x.id, x]));
export const isRegalia = (x: unknown): x is RegaliaId => typeof x === 'string' && Object.prototype.hasOwnProperty.call(REGAL, x);
export const canWear = (s: State, id: string): boolean => { const r = isRegalia(id) ? REGAL[id] : null; return !!r && (r.earn ? r.earn.have(s) >= r.earn.need : s.robes.includes(r.id)); };
/** Sets nobody can earn: these are bought, or chosen once at the gate. */
export const forSale = (id: unknown): id is RegaliaId => isRegalia(id) && !REGAL[id].earn;
/** The set you won at the gate. It goes on `sp` right away. */
export function takeSet(s: State, id: string, sp: string): boolean {
  if (s.robe !== 1 || !FIRST_SETS.includes(id as RegaliaId)) return false;
  s.robe = 2;
  if (!s.robes.includes(id as RegaliaId)) s.robes.push(id as RegaliaId);
  return dress(s, sp, id);
}
/** Who wears this set now. */
export const wearerOf = (s: State, look: string): string | null => Object.keys(s.owned).find((id) => s.owned[id].look === look) ?? null;
/** Dress one creature, or undress it with null. There is one of every set: whoever wore it hands it over. */
export function dress(s: State, sp: string, look: string | null): boolean {
  const o = s.owned[sp];
  if (!o || (look !== null && !canWear(s, look))) return false;
  if (look === null) { delete o.look; return true; }
  for (const x of Object.values(s.owned)) if (x.look === look) delete x.look;
  o.look = look as RegaliaId;
  return true;
}
