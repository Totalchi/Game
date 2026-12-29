import { DAYFOLK, REGIONS, type Mods, type Role, type Trait } from './data';
import { gainCharm, rollCharm, tally } from './actions';
import { Fight, heroUnits, seeded, type Foe } from './fight';
import { HARD } from './hard';
import { fresh, own, type State } from './state';

/** The Long Watch: every week the same three-creature puzzle for everybody. Creatures are lent out, so nobody needs a collection. */
export const WATCH_AT = 15;
export const WATCH_LV = 50;
export const WATCH_WAVES = 25;
/** Weeks start on Monday, 00:00 UTC. */
export const weekOf = (now: number): number => Math.max(0, Math.floor((now / 864e5 + 3) / 7));
export interface Twist { name: string; text: string; mods: Mods; trait?: Trait }
export const TWISTS: readonly Twist[] = [
  { name: 'A loud week', text: 'Ultimates hit twice as hard and spirit fills faster.', mods: { ultimate: 1, spirit: 0.5 } },
  { name: 'A quarrelsome week', text: 'Reactions are twice as strong.', mods: { react: 1 } },
  { name: 'An exact week', text: 'Perfect strikes hit much harder.', mods: { perfect: 0.5 } },
  { name: 'A thorny week', text: 'Every Wraith is Spiked. Your blocks hit back hard.', mods: { counter: 1.2 }, trait: 'spiked' },
  { name: 'A dry week', text: 'Burns last and burn three times as hard.', mods: { burn: 2, everburn: 1 } },
  { name: 'A heavy week', text: 'Every Wraith is Plated. Broken ones take far more damage.', mods: { broken: 0.8 }, trait: 'plated' },
  { name: 'A gentle week', text: 'Healing and shields are twice as strong, but you hit a little softer.', mods: { heal: 1, atk: -0.1 } },
  { name: 'A veiled week', text: 'Every Wraith is Veiled. One more focus each round to find a way in.', mods: { focusMax: 1, focus: 1, react: 0.4 }, trait: 'veiled' },
];
export const twistOf = (week: number): Twist => TWISTS[week % TWISTS.length];
/** Six creatures to pick three from, always with someone who protects and someone who heals. */
export function lent(week: number): string[] {
  const r = seeded(week * 7793 + 11), out: string[] = [];
  const take = (role: Role | null): void => { const pool = DAYFOLK.filter((x) => !out.includes(x.id) && (!role || x.role === role)); out.push(pool[Math.floor(r() * pool.length)].id); };
  take('Striker'); take('Caster'); take('Mender'); take('Guardian'); take('Striker'); take(null);
  return out;
}
export function watchWaves(week: number): Foe[][] {
  const r = seeded(week * 104651 + 3), all = REGIONS.flatMap((x) => x.pool), trait = twistOf(week).trait, some: Trait[] = ['plated', 'nimble', 'spiked', 'veiled'];
  return Array.from({ length: WATCH_WAVES }, (_, i) => {
    const lv = 28 + i * 3.4, foe = (rank: 0 | 1): Foe => ({ sp: all[Math.floor(r() * all.length)], lv, rank, night: true, trait: trait ?? (r() < 0.4 ? some[Math.floor(r() * 4)] : null) });
    return i % 5 === 4 ? [foe(1), foe(0)] : Array.from({ length: i < 2 ? 2 : 3 }, () => foe(0));
  });
}
export function startWatch(week: number, team: string[], rnd?: () => number): Fight {
  const s = fresh(0);
  s.owned = Object.fromEntries(team.map((id) => [id, { ...own(WATCH_LV, false), star: 2 }]));
  s.team = team.slice();
  return new Fight({ heroes: heroUnits(s, twistOf(week).mods), waves: watchWaves(week), flasks: 2, graze: HARD.graze, rnd });
}
export const PRIZES: readonly { at: number; text: string }[] = [{ at: 5, text: '1 rift key' }, { at: 9, text: '1 rift key and 2 insight' }, { at: 13, text: '2 rift keys and a charm' }];
/** Turn the page when a new week has begun. */
export function sync(s: State, now: number): void {
  const n = weekOf(now);
  if (s.week.n !== n) s.week = { n, best: 0, got: 0, top: s.week.top };
}
/** Book a run. Every prize is paid once a week, for your best run. */
export function endWatch(s: State, f: Fight, rnd: () => number = Math.random): { waves: number; record: boolean; prizes: string[]; charm: string | null } {
  const waves = f.phase === 'won' ? f.waves.length : f.wave, record = waves > s.week.top, prizes: string[] = [];
  let charm: string | null = null;
  tally(s, f, waves >= 3);
  s.week.best = Math.max(s.week.best, waves);
  s.week.top = Math.max(s.week.top, waves);
  while (s.week.got < PRIZES.length && s.week.best >= PRIZES[s.week.got].at) {
    const k = s.week.got++;
    prizes.push(PRIZES[k].text);
    s.keys += [1, 1, 2][k];
    s.insight += [0, 2, 0][k];
    if (k === 2) gainCharm(s, (charm = rollCharm(s, rnd)));
  }
  return { waves, record, prizes, charm };
}
