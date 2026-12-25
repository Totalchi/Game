import { BUILD, SP } from './data';
import type { Stats } from './calc';
import { SIEGE_EVERY, siegeTimed } from './actions';
import type { State } from './state';

/** What goes on by itself while the game is closed, soonest first. */
export function ahead(s: State, st: Stats): { icon: string; text: string; left: number }[] {
  const out: { icon: string; text: string; left: number }[] = [];
  for (const p of s.base) if (p && p.left > 0) out.push({ icon: 'house', text: p.lv ? `${BUILD[p.b].name} reaches level ${p.lv + 1}` : `${BUILD[p.b].name} is built`, left: p.left });
  for (const t of s.trips) if (t.left > 0) out.push({ icon: 'footprints', text: `${SP[t.id].name} comes home`, left: t.left });
  const full = st.hours * 3600 - s.patrol;
  if (s.best && full > 0) out.push({ icon: 'gift', text: 'The patrol chest is full', left: full });
  if (siegeTimed(s) && s.siege < SIEGE_EVERY) out.push({ icon: 'castle', text: 'Wraiths come to the gate', left: SIEGE_EVERY - s.siege });
  out.push({ icon: 'key', text: 'A rift key turns up', left: Math.max(0, st.keyEvery - s.keyT) });
  return out.sort((a, b) => a.left - b.left);
}
