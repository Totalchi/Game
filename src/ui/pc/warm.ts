import { canCome } from '../../core/actions';
import { formOf, skinOf } from '../../core/calc';
import { SPECIES } from '../../core/data';
import type { App } from '../app';
import { still } from '../creatures';
import { building, tierOf } from '../world';
import { mini } from './beasts';
import { thing } from './map';

const later = (f: () => void): void => { if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(f, { timeout: 1500 }); else window.setTimeout(f, 80); };

/** Draws what the other pages will need while nothing is going on, one picture at a time, so that they open just as fast the first time. */
export function warm(app: App): void {
  const s = app.s, todo: (() => void)[] = [
    ...Object.keys(s.owned).map((id) => () => { const o = s.owned[id]; if (o) mini(id, formOf(o.lv), skinOf(o), 30, 25); }),
    ...SPECIES.filter((x) => !s.owned[x.id] && canCome(s, x.id)).map((x) => () => { still(x.id, 0); }),
    ...s.base.flatMap((p) => (p ? [() => { building(p.b, tierOf(p.lv)); }] : [])),
    ...(['tree', 'pine', 'bush', 'rock', 'stump', 'reed'] as const).flatMap((k) => [0, 1, 2, 3].map((v) => () => { thing('home', k, v); })),
  ];
  const next = (): void => {
    if (!app.battle.active && !document.hidden) todo.shift()?.();
    if (todo.length) later(next);
  };
  later(next);
}
