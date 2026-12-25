/**
 * What Wardens used to swear before a fight. You decide for yourself how hard it gets, and you are paid for it.
 * In experiments people enjoyed a fight that was not too easy, but only when they had chosen it themselves. So nothing ever asks for a vow.
 */
export type VowId = 'open' | 'long' | 'wary' | 'dry' | 'breath';
export interface Vow { id: VowId; name: string; icon: string; text: string; pay: number }
export const VOWS: readonly Vow[] = [
  { id: 'open', name: 'Open hands', icon: 'swords', text: 'Wraiths hit 25% harder.', pay: 0.15 },
  { id: 'long', name: 'The long way', icon: 'heart', text: 'Wraiths have 30% more health.', pay: 0.15 },
  { id: 'wary', name: 'Clear eyes', icon: 'shield', text: 'Wraiths have a third more guard.', pay: 0.15 },
  { id: 'dry', name: 'A dry road', icon: 'flask-round', text: 'No flasks. Healing and shields do half.', pay: 0.1 },
  { id: 'breath', name: 'Short of breath', icon: 'hourglass', text: 'You get 1 less focus each round.', pay: 0.15 },
];
export const VOW: Record<string, Vow> = Object.fromEntries(VOWS.map((x) => [x.id, x]));
export const VOW_K = { hit: 1.25, hp: 1.3, guard: 4 / 3, heal: 0.5 };
/** At most this many at once. Whoever wins with that many leaves a seal on the stage. */
export const VOW_MAX = 3, VOW_AT = 5, SEAL = 8, SEALS_PER_KEY = 5;
export const vowPay = (v: readonly VowId[]): number => 1 + v.reduce((a, id) => a + VOW[id].pay, 0);
export const seals = (stars: readonly number[]): number => stars.filter((x) => x & SEAL).length;
