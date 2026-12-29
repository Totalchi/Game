import { CHARM, CHARMS, FEARS, RARITIES, SPECIES, WARDS, kindOf, type Ward } from './data';
import { gainCharm, hurrySecs, kept, rollCharm, stageEssence, stageGoods, strayAt, tally } from './actions';
import type { Stats } from './calc';
import { discount } from './folk';
import { about } from './nightfolk';
import { Fight, heroUnits, seeded, shortcutWaves, spoils } from './fight';
import type { State } from './state';
import { BLESSINGS, BLESS_FIGHTS, DITCH, MEETINGS, type Bless, type Meeting, type Reply, type WayId } from './ways';

/** What waits where the road splits. A split never runs out and never blocks the road. */
const at = (s: State): number => Math.max(1, s.best);
export const wayPicked = (s: State): WayId | null => (s.fork && s.fork.pick >= 0 ? [s.fork.a, s.fork.b][s.fork.pick] : null);
export function takeWay(s: State, i: 0 | 1): WayId | null {
  if (!s.fork || s.fork.pick >= 0) return null;
  s.fork.pick = i;
  if (wayPicked(s) === 'trader' && !s.seen.includes('quill')) s.seen.push('quill');
  return wayPicked(s);
}
const on = (s: State, w: WayId): boolean => wayPicked(s) === w;
export function walkOn(s: State): void {
  s.fork = null;
}

// ---------------------------------------------------------------- the wounded Wraith
export const helpCost = (s: State): number => Math.round(stageGoods(at(s)) * 5);
export const lightWorth = (s: State): number => stageEssence(at(s)) * 14;
export const ditchText = (s: State): string => DITCH[(s.fork?.seed ?? 0) % DITCH.length];
/** Who lies there: someone you do not have yet, when that is possible. */
export function ditchWho(s: State): string {
  const r = seeded(s.fork?.seed ?? 1), low = SPECIES.filter((x) => RARITIES.indexOf(x.rarity) < (s.best >= 30 ? 3 : 2) && about(s, x.id)), fresh = low.filter((x) => !s.owned[x.id]), from = fresh.length ? fresh : low;
  return from[Math.floor(r() * from.length)].id;
}
const nearHere = (s: State): number => { for (let q = s.best; q > 0; q--) if (kindOf(q) === 'fight' && !strayAt(s, q)) return q; return 0; };
export function help(s: State): string | null {
  const id = ditchWho(s), st = nearHere(s);
  if (!on(s, 'wraith') || s.timber < helpCost(s) || !st) return null;
  s.timber -= helpCost(s);
  s.strays.push({ st, sp: id, shiny: false });
  while (s.strays.length > 3) s.strays.shift();
  s.stats.kind++;
  walkOn(s);
  return id;
}
export function takeLight(s: State): number {
  if (!on(s, 'wraith')) return 0;
  const v = lightWorth(s);
  s.essence += v;
  walkOn(s);
  return v;
}

// ---------------------------------------------------------------- the ruin
export const riddle = (s: State): Ward => WARDS[(s.fork?.seed ?? 0) % WARDS.length];
export function openDoor(s: State, w: Ward, rnd: () => number = Math.random): { right: boolean; charm: string | null; essence: number } | null {
  if (!on(s, 'ruin')) return null;
  const right = FEARS[riddle(s)] === w, essence = right ? 0 : stageEssence(at(s)) * 4;
  const charm = right ? rollCharm(s, rnd) : null;
  if (charm) { gainCharm(s, charm); s.insight++; }
  s.essence += essence;
  walkOn(s);
  return { right, charm, essence };
}

// ---------------------------------------------------------------- the shortcut
export function startShort(s: State, st: Stats, rnd?: () => number): Fight {
  const waves = shortcutWaves(at(s), s.fork?.seed ?? 1);
  return new Fight({ heroes: heroUnits(s, st.mods), waves, flasks: st.flasks, ...kept(s, waves[0][0].lv), rnd });
}
export function winShort(s: State, f: Fight, rnd: () => number = Math.random): { charm: string; essence: number } | null {
  if (!on(s, 'short') || f.phase !== 'won') return null;
  const charm = rollCharm(s, rnd), essence = stageEssence(at(s)) * 16 * spoils(f);
  gainCharm(s, charm);
  s.keys++;
  s.essence += essence;
  tally(s, f, true);
  walkOn(s);
  return { charm, essence };
}

// ---------------------------------------------------------------- the shrine
export function shrineOffer(s: State): Bless[] {
  const r = seeded((s.fork?.seed ?? 1) + 5), all = BLESSINGS.slice();
  return Array.from({ length: 3 }, () => all.splice(Math.floor(r() * all.length), 1)[0]);
}
export function pray(s: State, id: string): boolean {
  if (!on(s, 'shrine') || !shrineOffer(s).some((b) => b.id === id)) return false;
  s.bless = { id, left: BLESS_FIGHTS };
  walkOn(s);
  return true;
}

// ---------------------------------------------------------------- a stranger's fire
export function meeting(s: State): Meeting {
  const fresh = MEETINGS.filter((m) => !s.seen.includes(m.id)), from = fresh.length ? fresh : MEETINGS;
  return from[(s.fork?.seed ?? 0) % from.length];
}
export function answer(s: State, i: 0 | 1): Reply | null {
  if (!on(s, 'camp')) return null;
  const m = meeting(s), a = m.replies[i];
  if (!s.seen.includes(m.id)) s.seen.push(m.id);
  s.stats.met++;
  s.insight += a.insight ?? 0;
  s.keys += a.keys ?? 0;
  if (a.bond) for (const id of s.team) s.owned[id].bond += a.bond;
  if (a.rest) for (const p of s.base) if (p && p.left > 0) p.left = Math.max(1, p.left - hurrySecs(s) * a.rest);
  walkOn(s);
  return a;
}

// ---------------------------------------------------------------- Quill's cart
export const STOCK_EVERY = 12;
export interface Ware { id: 'key' | 'page' | 'charm' | 'whistle' | 'cart'; name: string; text: string; icon: string; pay: 'essence' | 'timber' | 'stone'; cost: number; charm?: string }
/** The same four wares until you have won a dozen more fights. */
export function stock(s: State): Ware[] {
  const n = Math.floor(s.stats.wins / STOCK_EVERY);
  if (s.shop.n !== n) s.shop = { n, got: [], lv: at(s) };
  const r = seeded(n * 977 + 31), g = stageGoods(s.shop.lv), off = discount(s), e = stageEssence(s.shop.lv);
  const q = r(), want = q < 0.6 ? 'rare' : q < 0.93 ? 'epic' : 'legendary', list = CHARMS.filter((c) => c.rarity === want), c = list[Math.floor(r() * list.length)];
  return [
    n % 2 ? { id: 'page', name: 'A torn page', text: '2 insight', icon: 'book-open', pay: 'essence', cost: Math.round(e * 24 * off) } : { id: 'key', name: 'A rift key', text: 'Slightly bent. Works fine.', icon: 'key', pay: 'essence', cost: Math.round(e * 22 * off) },
    { id: 'charm', name: c.name, text: `${want[0].toUpperCase()}${want.slice(1)} charm`, icon: c.icon, pay: 'stone', cost: Math.round(g * 14 * off * RARITIES.indexOf(CHARM[c.id].rarity)), charm: c.id },
    { id: 'whistle', name: 'Tin whistle', text: 'A stray comes closer', icon: 'paw-print', pay: 'timber', cost: Math.round(g * 12 * off) },
    { id: 'cart', name: 'A load of timber and stone', text: `${Math.round(g * 9)} of each`, icon: 'tree-pine', pay: 'essence', cost: Math.round(e * 9 * off) },
  ];
}
export function buy(s: State, st: Stats, i: number): boolean {
  const w = stock(s)[i];
  if (!w || s.shop.got.includes(i) || s[w.pay] < w.cost) return false;
  if (w.id === 'whistle') {
    const q = nearHere(s), local = SPECIES.filter((x) => RARITIES.indexOf(x.rarity) < 3 && about(s, x.id)), fresh = local.filter((x) => !s.owned[x.id]), from = fresh.length ? fresh : local;
    if (!q || s.strays.length >= 3) return false;
    s.strays.push({ st: q, sp: from[(s.shop.n * 7) % from.length].id, shiny: false });
  }
  s[w.pay] -= w.cost;
  s.shop.got.push(i);
  s.stats.buys++;
  if (w.id === 'key') s.keys++;
  if (w.id === 'page') s.insight += 2;
  if (w.charm) gainCharm(s, w.charm);
  if (w.id === 'cart') { const v = Math.round(stageGoods(s.shop.lv) * 9); for (const k of ['timber', 'stone'] as const) s[k] = Math.max(s[k], Math.min(st.cap, s[k] + v)); }
  return true;
}
