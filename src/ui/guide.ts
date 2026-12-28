import { goalAt, guided, type Goal } from '../core/goals';
import * as A from '../core/actions';
import type { App } from './app';
import { big } from './dom';
import { sight } from './kit/sheet';

/** Points at the one thing to tap next, during the first goals only. */
const first = (sel: string): HTMLElement | null => document.querySelector<HTMLElement>(`.panel ${sel}`);
const bar = (): HTMLElement | null => document.querySelector('.goal');

/** Something that has to come first: more goods, or one more creature. */
export function lacking(app: App): { text: string; tab: 'road' | 'creatures' } | null {
  const s = app.s, g = goalAt(s.goal);
  if (!guided(s) || g.have(s) >= g.need) return null;
  const fights = (what: string): { text: string; tab: 'road' } => ({ text: `You need more ${what}. Every fight gives some.`, tab: 'road' });
  if (g.do === 'level') return s.essence < A.levelPlan(s, s.team[0], 1).cost ? fights('essence') : null;
  if (g.do === 'worker' || g.do === 'team') {
    if (Object.keys(s.owned).some((id) => !A.busyWith(s, id))) return null;
    return s.keys ? { text: 'You need one more creature. Open a rift.', tab: 'creatures' } : { text: 'You need one more creature. New stages give rift keys.', tab: 'road' };
  }
  const at = g.do === 'build' ? A.bestTile(s, g.b!) : s.base.findIndex((p) => p?.b === g.b);
  if (at < 0) return null;
  const why = g.do === 'build' ? A.canBuild(s, app.st, at, g.b!) : g.do === 'raise' ? A.canUpgrade(s, app.st, at) : 'ok';
  return why === 'goods' ? fights('timber and stone') : null;
}
function spot(app: App, g: Goal): HTMLElement | null {
  const s = app.s;
  const x = lacking(app);
  if (x) return app.tab !== x.tab ? tab(x.tab === 'road' ? 0 : 1) : first(x.tab === 'road' ? '.fightbtn' : '.gate .btn');
  if (g.have(s) >= g.need || app.tab !== g.where) return bar();
  switch (g.do) {
    case 'fight': return first('.fightbtn');
    case 'level': return first('.list .on .buy.can') ?? first('.tile.on');
    case 'rift': return s.keys ? first('.gate .btn') : null;
    case 'team': return first('.list .row:not(.on) .join') ?? first('.tile:not(.on)');
    case 'build': return first(`.opt.can[data-b="${g.b}"]`);
    case 'raise': return first('.plotcard .wide.can');
    case 'worker': return first('.plotcard .worker');
    case 'skill': return first('.nodecard .can');
    default: return null;
  }
}
/** On a pc the button can be on a page that is not open. Then the tab of that page is what to press first. */
function open(el: HTMLElement | null): HTMLElement | null {
  const leaf = el?.closest<HTMLElement>('.leaf.none');
  return leaf ? leaf.closest('.book')!.querySelectorAll<HTMLElement>('.tabs button')[[...leaf.parentElement!.children].indexOf(leaf)] ?? el : el;
}
const tab = (i: number): HTMLElement | null => document.querySelectorAll<HTMLElement>('.nav button')[i] ?? null;

let was: HTMLElement | null = null, key = '';
export function guide(app: App, covered: boolean): void {
  const on = guided(app.s) && !covered && !app.battle.active, el = on ? open(spot(app, goalAt(app.s.goal))) : null;
  if (was !== el) { was?.classList.remove('cue'); was = el; }
  if (!el) return;
  el.classList.add('cue');
  // Bring it into view once per goal and tab. After that the player decides where to look.
  const k = `${app.s.goal}${app.tab}${el === bar()}`;
  if (k === key) return;
  key = k;
  // On a phone that is the part of the page above the belt.
  const paper = big() ? null : el.closest<HTMLElement>('.unfold'), box = paper ? sight(paper) : document.querySelector('.panel')!.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (el.closest('.panel') && (r.top < box.top || r.bottom > box.bottom)) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
