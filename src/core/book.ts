import { lives } from './arrive';
import { comfort } from './homes';
import { REGIONS, type Mods } from './data';
import { stageEssence, stageGoods, totalStars } from './actions';
import { formOf, levelOf } from './calc';
import type { State } from './state';

/** The long goals in Pim's book, the short ones Bram hands out, and what stands on the wall. */
const owned = (s: State) => Object.values(s.owned);
export interface Track { id: string; name: string; unit: string; icon: string; tiers: readonly number[]; have: (s: State) => number; mods: Mods }
export const TIER_KEYS = [1, 1, 1, 2, 3, 5, 8] as const;
const t = (id: string, name: string, unit: string, icon: string, tiers: number[], mods: Mods, have: Track['have']): Track => ({ id, name, unit, icon, tiers, mods, have });
export const TRACKS: readonly Track[] = [
  t('kinds', 'New friends', 'kinds found', 'paw-print', [4, 10, 20, 35, 45, 55, 60], { atk: 0.02, hp: 0.02 }, (s) => owned(s).length),
  t('strays', 'Open hands', 'strays bound', 'heart-handshake', [1, 5, 15, 35, 70, 150, 300], { stray: 0.08 }, (s) => s.stats.bound),
  t('grown', 'All grown up', 'fully evolved', 'arrow-up', [1, 4, 8, 16, 30, 45, 60], { hp: 0.03 }, (s) => owned(s).filter((o) => formOf(o.lv) >= 2).length),
  t('gold', 'Something shiny', 'Gilded creatures', 'crown', [1, 3, 6, 12, 20, 35, 60], { luck: 0.04 }, (s) => owned(s).filter((o) => o.shiny).length),
  t('mem', 'Bedtime stories', 'memories heard', 'heart', [1, 6, 15, 40, 80, 130, 180], { spirit: 0.03 }, (s) => owned(s).reduce((a, o) => a + o.mem, 0)),
  t('perf', 'Exactly on time', 'Perfects', 'crosshair', [100, 500, 2000, 6000, 15000, 40000, 100000], { perfect: 0.03 }, (s) => s.stats.perfects),
  t('stars', 'Counting stars', 'stars', 'star', [20, 60, 120, 180, 300, 400, 500], { atk: 0.03 }, (s) => totalStars(s)),
  t('siege', 'The gate holds', 'sieges won', 'castle', [1, 10, 25, 60, 120, 250, 500], { boss: 0.03 }, (s) => s.stats.sieges),
  t('deep', 'All the way down', 'floors deep', 'arrow-down-to-line', [5, 15, 30, 50, 80, 110, 150], { essence: 0.05 }, (s) => s.deep),
  t('built', 'Hammer and nails', 'building levels', 'hammer', [10, 30, 60, 100, 150, 175, 195], { build: 0.02 }, (s) => s.base.reduce((a, p) => a + (p?.lv ?? 0), 0)),
  t('homes', 'Somewhere to stay', 'steps in all homes', 'house', [3, 8, 15, 24, 35, 47, 60], { timber: 0.02, stone: 0.02 }, (s) => comfort(s)),
  t('table', 'Elbows off the table', 'pairs at supper', 'soup', [1, 4, 8, 13, 19, 24, 28], { heal: 0.01 }, (s) => s.supper.got.length),
];
export const TRACK: Record<string, Track> = Object.fromEntries(TRACKS.map((x) => [x.id, x]));
export const tierReady = (s: State, id: string): boolean => { const k = s.book[id] ?? 0, x = TRACK[id]; return k < x.tiers.length && x.have(s) >= x.tiers[k]; };
export function claimTier(s: State, id: string): number {
  if (!TRACK[id] || !tierReady(s, id)) return 0;
  const k = s.book[id] ?? 0;
  s.book[id] = k + 1;
  s.keys += TIER_KEYS[k];
  s.insight += k + 1;
  return TIER_KEYS[k];
}

// ---------------------------------------------------------------- bounties
export type Task = 'wins' | 'perfects' | 'parries' | 'reactions' | 'breaks' | 'built' | 'trips' | 'sieges';
export interface Bounty { k: Task; need: number; from: number; pay: Pay }
export type Pay = 'essence' | 'goods' | 'insight' | 'key';
const PAYS: readonly Pay[] = ['essence', 'goods', 'insight', 'essence', 'goods', 'key'];
export const TASKS: Record<Task, { text: (n: number) => string; need: [number, number]; open?: (s: State) => boolean }> = {
  wins: { text: (n) => `Win ${n} fights`, need: [4, 7] },
  perfects: { text: (n) => `Land ${n} Perfects`, need: [14, 26] },
  parries: { text: (n) => `Block ${n} blows perfectly`, need: [5, 10] },
  reactions: { text: (n) => `Set off ${n} reactions`, need: [6, 12] },
  breaks: { text: (n) => `Break ${n} Wraiths`, need: [4, 8] },
  built: { text: () => 'Finish a building', need: [1, 1] },
  trips: { text: () => 'Bring an expedition home', need: [1, 1], open: (s) => levelOf(s, 'tower') > 0 },
  sieges: { text: () => 'Hold off a siege', need: [1, 1], open: (s) => s.best >= 10 },
};
export const TASK_IDS = Object.keys(TASKS) as Task[];
/** Three different tasks, always. No clock: they wait until they are done. */
export function fillBounties(s: State, rnd: () => number = Math.random): void {
  while (lives(s, 'bram') && s.bounties.length < 3) {
    const pool = TASK_IDS.filter((k) => !s.bounties.some((b) => b.k === k) && (TASKS[k].open?.(s) ?? true)), k = pool[Math.floor(rnd() * pool.length)], [a, b] = TASKS[k].need;
    s.bounties.push({ k, need: a + Math.floor(rnd() * (b - a + 1)), from: s.stats[k], pay: PAYS[s.paid++ % PAYS.length] });
  }
}
export const bountyHave = (s: State, b: Bounty): number => Math.min(b.need, Math.max(0, s.stats[b.k] - b.from));
export interface Paid { essence: number; timber: number; stone: number; insight: number; keys: number }
export function payOf(s: State, b: Bounty): Paid {
  const e = stageEssence(Math.max(1, s.best)), g = stageGoods(Math.max(1, s.best));
  return { essence: b.pay === 'essence' ? e * 10 : 0, timber: b.pay === 'goods' ? g * 7 : 0, stone: b.pay === 'goods' ? g * 7 : 0, insight: b.pay === 'insight' ? 1 : 0, keys: b.pay === 'key' ? 1 : 0 };
}
export function claimBounty(s: State, i: number, rnd?: () => number): Paid | null {
  const b = s.bounties[i];
  if (!b || bountyHave(s, b) < b.need) return null;
  const p = payOf(s, b);
  s.essence += p.essence; s.timber += p.timber; s.stone += p.stone; s.insight += p.insight; s.keys += p.keys;
  s.stats.bounties++;
  s.bounties.splice(i, 1);
  fillBounties(s, rnd);
  return p;
}
export const claimable = (s: State): number => s.bounties.filter((b) => bountyHave(s, b) >= b.need).length + TRACKS.filter((x) => tierReady(s, x.id)).length;

// ---------------------------------------------------------------- trophies
export interface Trophy { name: string; text: string; mods: Mods }
/** One for every boss, in order. A boss beaten again in the second night gilds it. */
export const TROPHIES: readonly Trophy[] = [
  { name: 'The oven door', text: 'Still warm. On cold mornings the creatures fight over the spot in front of it.', mods: { burn: 0.12 } },
  { name: 'A very small crown', text: 'He was king of three streets and a fish market. It fits Pim perfectly.', mods: { heal: 0.06 } },
  { name: 'One shed antler', text: 'It dropped it at your feet and walked off. It has sprouted a leaf since.', mods: { hp: 0.04 } },
  { name: 'The longest feather', text: 'It points at tomorrow’s weather. It is always right and never helpful.', mods: { spirit: 0.05 } },
  { name: 'The bishop’s list', text: 'All the names, in tiny handwriting. Someone reads a few of them out loud every evening.', mods: { broken: 0.06 } },
  { name: 'Four cups', text: 'From the first time the Wardens stood there together. One has a thumbprint burned into it. You washed them and put them on the shelf.', mods: { atk: 0.04 } },
];
/** 0 not yet, 1 beaten, 2 beaten again in the second night. */
export const trophyLv = (s: State, i: number): number => [10, 70].filter((x) => s.best >= x + i * 10).length;
export const trophyBoss = (i: number): { species: string; name: string } => REGIONS[i].boss;
