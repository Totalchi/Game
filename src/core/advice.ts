import { FEARS, SP, bossOf, kindOf, type Ward } from './data';
import { powerOf, type Stats } from './calc';
import { stageWaves } from './fight';
import type { State } from './state';

/** Who to bring to a stage: strong, feared by what waits there, and not all the same. */
export interface Advice { team: string[]; foes: Ward[]; best: Ward }
export function advise(s: State, st: Stats, stage: number): Advice {
  const foes = stageWaves(stage).flat().map((f) => SP[f.sp].el), n = Math.max(1, foes.length);
  const boss = kindOf(stage) === 'boss' ? SP[bossOf(stage).species].el : null;
  const share = (test: (el: string) => boolean): number => foes.filter(test).length / n + (boss && test(boss) ? 1 : 0);
  const ids = Object.keys(s.owned).filter((id) => !s.trips.some((t) => t.id === id));
  const base: Record<string, number> = {};
  for (const id of ids) {
    const el = SP[id].el;
    base[id] = powerOf(s, id, st.mods) * (1 + (el === 'hollow' ? 0.15 : 0.35 * share((f) => f !== 'hollow' && FEARS[f as Ward] === el) - 0.25 * share((f) => f === el) - 0.12 * share((f) => FEARS[el as Ward] === f)));
  }
  const team: string[] = [];
  while (team.length < st.slots && team.length < ids.length) {
    const worth = (id: string): number => base[id] * (team.some((t) => SP[t].el === SP[id].el) ? 0.72 : 1) * (team.some((t) => SP[t].role === SP[id].role) ? 0.85 : 1)
      * (team.length === st.slots - 1 && ['Mender', 'Guardian'].includes(SP[id].role) && !team.some((t) => ['Mender', 'Guardian'].includes(SP[t].role)) ? 1.2 : 1);
    team.push(ids.filter((id) => !team.includes(id)).sort((a, b) => worth(b) - worth(a))[0]);
  }
  const wards: Ward[] = ['ember', 'tide', 'bloom', 'storm'], real = [...new Set(foes)].filter((f): f is Ward => f !== 'hollow');
  const best = wards.slice().sort((a, b) => share((f) => f !== 'hollow' && FEARS[f as Ward] === b) - share((f) => f !== 'hollow' && FEARS[f as Ward] === a))[0];
  return { team, foes: real, best };
}
