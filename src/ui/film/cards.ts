import { formOf, skinOf } from '../../core/calc';
import type { State } from '../../core/state';
import type { Actor } from './puppet';
import { lerp, line, type Pt3, type Stage } from './stage';

/** Who goes along by then. Wren stays at home when it goes to the water, and after the Rotwood he stays on his hill. */
const WITH: readonly (readonly Actor[])[] = [['wren'], [], ['wren'], ['hale'], ['hale'], ['hale'], ['hale', 'pim'], ['hale'], ['hale', 'pim'], ['hale'], ['hale'], ['hale', 'pim'], ['hale', 'mourne']];
/** What is in the air of a country. */
export const AIR: Record<string, (s: Stage) => void> = {
  cinder: (s) => s.embers(26), reach: (s) => s.drift(9, ['#e9fff4', '#bff0e4'], 0.05, 14), rot: (s) => s.drift(16, ['#9cc35c', '#d9e08a', '#6f9c46'], 0.07),
  span: (s) => s.drift(26, ['#ffffff', '#dfe8ff'], 0.1), pyre: (s) => s.drift(26, ['#d8c9b8', '#b7a59a', '#fff1d2'], 0.06), hollow: (s) => s.embers(20, ['#ffd0e0', '#ff7a9c', '#8a2f5a']), below: (s) => s.embers(16, ['#fff1d2', '#c9b8ff', '#6a5aa8'], 0.6),
};
/** A chapter begins with walking into it: you, whoever goes along, and your own creatures. In the second night you carry the light. */
export const entering = (save: State, land: string, c: number) => (s: Stage): void => {
  const t = s.t, night = land.endsWith('2') || land === 'below', on = s.calm ? 0 : t * 15, at = s.calm ? 0 : lerp(-16, 2, line(t, 0, 9)), folk = WITH[c] ?? [], team = save.team.filter((id) => save.owned[id]);
  s.base = Math.round(s.h * (s.tall ? 0.79 : s.flat ? 0.88 : 0.86)); s.lens(s.tall ? 1.5 : s.flat ? 1.15 : 1.25); s.camx = on; s.set(land, { road: 6 }); if (night) s.stars(46);
  const x = (n: number): number => on + at + n, go = s.calm ? 'stand' : 'walk', back = -15 - folk.length * 14, hop = (n: number): number => (s.calm ? 0 : Math.abs(Math.sin(t * 7.4 + n * 2.1)) * 1.6), beast = (id: string, n: number, i: number): void => { const o = save.owned[id]; s.beast(id, x(n), { form: formOf(o.lv), skin: skinOf(o), z: 0.8, y: hop(i), pace: 7 }); };
  // One of them always goes ahead. The others walk behind, where it is safe.
  team.slice(1).forEach((id, i) => beast(id, back - i * 23, i + 1));
  folk.forEach((w, i) => s.who(w, x(-4 - i * 15), go, { pace: 6.4 + i * 0.3 })); s.who('you', x(14), night ? 'light' : go, { item: night ? 'lantern' : undefined, n: night && s.calm ? 0 : undefined });
  if (team[0]) beast(team[0], 40, 0);
  if (night) { const l: Pt3[] = [[x(24), 15, 48 + s.flicker() * 2]]; s.dark(0.5, l, '#090620'); s.glow(l, 0.34); s.shine(x(24), 15, 9 + s.flicker(), 0.8); }
  AIR[land.replace('2', '')]?.(s);
};
