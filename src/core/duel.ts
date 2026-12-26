import type { TwistId } from './hard';
import { Fight, heroUnits, seeded } from './fight';
import { fresh, own, type State } from './state';
import { skinOf } from './calc';
import type { Card, Mark } from './letters';

/** Everybody counts as this level, without stars, skills, charms or memories. */
export const DUEL_LV = 50;
/** The three on the other side are all elites: more health than an ordinary Wraith, so there is time to think. */
export const DUEL = { lv: 55, flasks: 1 };
/** Your three as they are here: the moves you chose, and nothing else that differs between players. Gilded ones are stronger elsewhere, not here. */
export function level(s: State, team: readonly string[]): State {
  const x = fresh(0);
  x.owned = Object.fromEntries(team.map((id) => { const o = s.owned[id]; return [id, { ...own(DUEL_LV), kit: o?.kit.slice() ?? [0, 0, 0, 0] }]; }));
  x.team = team.slice();
  return x;
}
export const cardOf = (s: State, id: string): Card => ({ sp: id, skin: skinOf(s.owned[id]) });
/** The same letter begins the same way for everybody. */
export function startDuel(s: State, team: readonly string[], foes: readonly Card[], rule: TwistId, seed: number, rnd: () => number = seeded(seed)): Fight {
  const heroes = heroUnits(level(s, team), {});
  for (const u of heroes) u.skin = cardOf(s, u.sp).skin;
  return new Fight({ heroes, waves: [foes.map((c) => ({ sp: c.sp, lv: DUEL.lv, rank: 1, guise: c.skin }))], flasks: DUEL.flasks, twists: [rule], rnd });
}
export function markOf(f: Fight): Mark {
  const hp = f.heroes.reduce((a, h) => a + Math.max(0, h.hp), 0) / f.heroes.reduce((a, h) => a + h.max, 0);
  return { rounds: Math.max(1, Math.min(99, f.round)), up: Math.max(1, f.live.length), hp: Math.max(0, Math.min(100, Math.round(hp * 100))) };
}
