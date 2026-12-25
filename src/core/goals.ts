import type { BuildId } from './data';
import { levelOf, hearthOf } from './calc';
import { totalStars, stageEssence, type Loot } from './actions';
import type { State } from './state';

/** There is always exactly one next thing to do. */
export type Where = 'road' | 'creatures' | 'home' | 'skills' | 'deep';
export interface Goal {
  text: string;
  need: number;
  have: (s: State) => number;
  where: Where;
  keys: number;
  insight: number;
  timber: number;
  stone: number;
  /** For the first goals: what to tap, for which building, and why it is worth doing. */
  do?: 'fight' | 'level' | 'rift' | 'team' | 'build' | 'raise' | 'worker' | 'skill';
  b?: BuildId;
  why?: string;
}
const g = (text: string, need: number, have: (s: State) => number, where: Where, r: Partial<Goal> = {}): Goal => ({ text, need, have, where, keys: 0, insight: 0, timber: 0, stone: 0, ...r });
const b = (id: BuildId) => (s: State): number => levelOf(s, id);
const top = (s: State): number => Math.max(...Object.keys(s.owned).map((k) => s.owned[k].lv));
const kinds = (s: State): number => Object.keys(s.owned).length;
const ranks = (s: State): number => Object.keys(s.tree).reduce((a, k) => a + s.tree[k], 0);
const workers = (s: State): number => s.base.filter((p) => p?.worker).length;
const best = (s: State): number => s.best;

export const GOALS: readonly Goal[] = [
  g('Win your first fight', 1, best, 'road', { timber: 20, stone: 10, do: 'fight', why: 'Tap Fight. You will be shown how it works.' }),
  g('Raise a creature to level 3', 3, top, 'creatures', { timber: 20, stone: 10, do: 'level', why: 'Essence makes your creatures stronger.' }),
  g('Build a Moonwell', 1, b('well'), 'home', { timber: 20, stone: 20, do: 'build', b: 'well', why: 'It makes essence, even while you are away.' }),
  g('Clear stage 2', 2, best, 'road', { keys: 1, do: 'fight', why: 'Two Wraiths this time.' }),
  g('Open a rift', 1, (s) => s.stats.pulls, 'creatures', { insight: 1, do: 'rift', why: 'A rift key brings you a new creature.' }),
  g('Learn a skill', 1, ranks, 'skills', { insight: 1, do: 'skill', why: 'You get insight for stars and levels.' }),
  g('Clear stage 3', 3, best, 'road', { insight: 1, do: 'fight', why: 'It opens a third place in your team.' }),
  g('Fill 3 team places', 3, (s) => s.team.length, 'creatures', { keys: 1, do: 'team', why: 'More elements, more ways to win.' }),
  g('Build a Timber Grove', 1, b('grove'), 'home', { stone: 30, do: 'build', b: 'grove', why: 'Every building needs timber.' }),
  g('Trigger 3 reactions', 3, (s) => s.stats.reactions, 'road', { keys: 1, do: 'fight', why: 'Hit one Wraith with two different elements.' }),
  g('Build a Quarry', 1, b('quarry'), 'home', { timber: 40, do: 'build', b: 'quarry', why: 'Every building needs stone.' }),
  g('Raise the Hearth to level 2', 2, hearthOf, 'home', { keys: 1, timber: 60, stone: 40, do: 'raise', b: 'hearth', why: 'Then creatures can reach level 20.' }),
  g('Break 5 Wraiths', 5, (s) => s.stats.breaks, 'road', { insight: 2, do: 'fight', why: 'Hit what fears you until its diamonds are gone.' }),
  g('Put a creature to work', 1, workers, 'home', { keys: 1, do: 'worker', b: 'well', why: 'Creatures outside your team can help at home.' }),
  g('Defeat the elite of stage 5', 5, best, 'road', { keys: 1, insight: 1 }),
  g('Give a creature its first star', 1, (s) => Math.max(...Object.values(s.owned).map((o) => o.star)), 'creatures', { keys: 1 }),
  g('Build an Herb Garden', 1, b('garden'), 'home', { timber: 60 }),
  g('Do someone by the fire a favour', 1, (s) => Object.values(s.folk).reduce((a, f) => a + f.n, 0), 'home', { insight: 1 }),
  g('Raise a creature to level 15', 15, top, 'creatures', { keys: 2 }),
  g('Land 25 perfect blocks', 25, (s) => s.stats.parries, 'road', { insight: 2 }),
  g('Defeat Old Kilnmother', 10, best, 'road', { keys: 3, insight: 2 }),
  g('Live through a memory of the old days', 1, (s) => s.old.length, 'road', { insight: 1 }),
  g('Build the Rift Loom', 1, b('loom'), 'home', { keys: 1 }),
  g('Reach floor 5 of the Descent', 5, (s) => s.deep, 'deep', { keys: 1, insight: 2 }),
  g('Raise the Hearth to level 3', 3, hearthOf, 'home', { keys: 1 }),
  g('Hold off a siege', 1, (s) => s.stats.sieges, 'road', { insight: 2 }),
  g('Build the Ward Forge', 1, b('forge'), 'home', { stone: 400 }),
  g('Earn 30 stars', 30, totalStars, 'road', { keys: 1, insight: 2 }),
  g('Build the Watchtower', 1, b('tower'), 'home', { keys: 1 }),
  g('Finish an expedition', 1, (s) => s.stats.trips, 'home', { insight: 2 }),
  g('Find 8 kinds of creature', 8, kinds, 'creatures', { keys: 1 }),
  g('Defeat the Sunken King', 20, best, 'road', { keys: 1, insight: 3 }),
  g('Build the Echo Library', 1, b('library'), 'home', { insight: 2 }),
  g('Raise the Hearth to level 4', 4, hearthOf, 'home', { keys: 1 }),
  g('Raise any Shrine', 1, (s) => Math.max(...(['sEmber', 'sTide', 'sBloom', 'sStorm'] as const).map((x) => levelOf(s, x))), 'home', { insight: 3 }),
  g('Learn 30 skill ranks', 30, ranks, 'skills', { keys: 1 }),
  g('Reach floor 15 of the Descent', 15, (s) => s.deep, 'deep', { keys: 1, insight: 3 }),
  g('Raise a creature to level 40', 40, top, 'creatures', { keys: 1 }),
  g('Defeat Antlered Quiet', 30, best, 'road', { keys: 2, insight: 3 }),
  g('Raise the Hearth to level 5', 5, hearthOf, 'home', { keys: 2 }),
  g('Put 4 creatures to work', 4, workers, 'home', { insight: 3 }),
  g('Earn 90 stars', 90, totalStars, 'road', { keys: 1, insight: 3 }),
  g('Defeat Mother of Gales', 40, best, 'road', { keys: 2, insight: 4 }),
  g('Find 13 kinds of creature', 13, kinds, 'creatures', { keys: 2 }),
  g('Hold off 10 sieges', 10, (s) => s.stats.sieges, 'road', { insight: 4 }),
  g('Defeat the Ash Bishop', 50, best, 'road', { keys: 2, insight: 4 }),
  g('Raise the Hearth to level 7', 7, hearthOf, 'home', { keys: 2 }),
  g('Reach Mourne and hold the Knell', 60, best, 'road', { keys: 4, insight: 6 }),
  g('Second night: end the duel', 70, best, 'road', { keys: 2, insight: 5 }),
  g('Hear 12 memories', 12, (s) => Object.values(s.owned).reduce((a, o) => a + o.mem, 0), 'creatures', { keys: 1, insight: 3 }),
  g('Second night: finish the hymn', 80, best, 'road', { keys: 2, insight: 5 }),
  g('Hold 9 waves of the Long Watch', 9, (s) => s.week.top, 'road', { keys: 1 }),
  g('Second night: visit Grandmother Bramble', 90, best, 'road', { keys: 3, insight: 6 }),
  g('Reach floor 20 of the Descent', 20, (s) => s.deep, 'deep', { keys: 1, insight: 4 }),
  g('Second night: let it rain', 100, best, 'road', { keys: 3, insight: 6 }),
  g('Second night: row the Ferryman across', 110, best, 'road', { keys: 3, insight: 7 }),
  g('Second night: answer the First Bell', 120, best, 'road', { keys: 5, insight: 10 }),
];
/** New players are led by the hand until the last goal that says how. */
export const GUIDED = GOALS.filter((x) => x.do).length;
export const guided = (s: State): boolean => s.goal < GUIDED && s.best < 10;
export const goalOf = (what: Goal['do']): number => GOALS.findIndex((x) => x.do === what);
export function goalAt(i: number): Goal {
  if (i < GOALS.length) return GOALS[i];
  const k = i - GOALS.length;
  return k % 2 ? g(`Reach floor ${20 + k * 3} of the Descent`, 20 + k * 3, (s) => s.deep, 'deep', { keys: 2, insight: 2 }) : g(`Clear stage ${125 + k * 3}`, 125 + k * 3, best, 'road', { keys: 2, insight: 2 });
}
export const goalEssence = (s: State): number => stageEssence(Math.max(1, s.best)) * 3;
export function claimGoal(s: State): Pick<Loot, 'essence' | 'keys' | 'insight'> | null {
  const q = goalAt(s.goal);
  if (q.have(s) < q.need) return null;
  const essence = goalEssence(s);
  s.essence += essence;
  s.keys += q.keys;
  s.insight += q.insight;
  // Goal goods always arrive in full, even when the stores are nearly full.
  s.timber += q.timber;
  s.stone += q.stone;
  s.goal++;
  return { essence, keys: q.keys, insight: q.insight };
}
