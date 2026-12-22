import { Battle, type Attack } from '../src/core/battle';
import { calc, farmRate, dawnFor, type Stats } from '../src/core/calc';
import * as A from '../src/core/actions';
import { BUILDINGS, RELICS, TREE } from '../src/core/data';
import { fresh, type State } from '../src/core/state';

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** A believable player: wards with `skill` accuracy, shops every two seconds, buys the best return. */
export function play(seconds: number, skill: number, seed = 1, onStage?: (stage: number, t: number, s: State) => void, rekindleGain = 1e9): State {
  const r = rng(seed); const s = fresh(0); const b = new Battle(s, r); let st: Stats = calc(s);
  const aw = (v: number): void => A.award(s, v); const dt = 1 / 20; let best = 1; const plan = new Map<number, number>();
  for (let t = 0; t < seconds; t += dt) {
    A.passTime(s, st, dt); b.update(dt, st, aw); b.events.length = 0;
    if (skill > 0) {
      for (const a of b.attacks as Attack[]) {
        if (a.mark !== 'fly') continue;
        if (!plan.has(a.id)) plan.set(a.id, r() < skill ? a.land + (r() - 0.5) * 0.3 : -1);
        const p = plan.get(a.id)!; if (p > 0 && b.t >= p) { b.flick(a.el, st, aw); plan.set(a.id, -1); }
      }
      if (b.charge >= 100) b.surge(st);
    }
    if (Math.floor(t / 2) !== Math.floor((t - dt) / 2)) {
      while (s.keys) A.openRift(s, st, r);
      while (A.claimGoal(s, st));
      st = calc(s);
      const ranked = Object.keys(s.owned).sort((x, y) => { const f = (id: string): number => { const o = s.owned[id]; return Math.pow(1.6, o.star) * ({ common: 1, rare: 1.7, epic: 3, legendary: 6, mythic: 13 } as Record<string, number>)[BYR(id)] * (o.shiny ? 1.5 : 1); }; return f(y) - f(x); });
      for (const id of ranked) A.starUp(s, id);
      s.team = ranked.slice(0, st.slots);
      for (const n of TREE) if (A.nodeOpen(s, n.id) && (s.tree[n.id] ?? 0) < Math.min(n.max, 5 + s.lvl / 10)) A.buyNode(s, n.id);
      for (const x of RELICS) if (A.relicCost(s, x.id) <= s.dawn) A.buyRelic(s, x.id);
      st = calc(s);
      for (let k = 0; k < 60; k++) {
        const inc = st.prodTotal + farmRate(s, st); let bestV = 0; let act: (() => void) | null = null;
        BUILDINGS.forEach((_, i) => { if (!A.buildingOpen(s, i)) return; const p = A.buildPlan(s, i, 1, st); if (p.cost > s.essence) return; const c = { ...s, build: s.build.slice() }; c.build[i]++; const v = (calc(c).prodTotal - st.prodTotal) / inc / p.cost; if (v > bestV) { bestV = v; act = () => A.buyBuilding(s, i, 1, st); } });
        for (const id of s.team) { const p = A.levelPlan(s, id, 1); if (p.cost > s.essence) continue; const c = { ...s, owned: { ...s.owned, [id]: { ...s.owned[id], lv: s.owned[id].lv + 1 } } }; const v = (calc(c).teamDps / st.teamDps - 1) / p.cost; if (v * 1.2 > bestV) { bestV = v * 1.2; act = () => A.levelUp(s, id, 1); } }
        if (!act) break; (act as () => void)(); st = calc(s);
      }
      if (dawnFor(s, st) >= Math.max(6, rekindleGain * (s.stats.rekindles + 1)) && s.maxStage >= 20) { A.rekindle(s, st); b.reset(); st = calc(s); }
    }
    if (s.best > best) { best = s.best; onStage?.(best, t, s); }
  }
  return s;
}
import { SP } from '../src/core/data';
const BYR = (id: string): string => SP[id].rarity;
