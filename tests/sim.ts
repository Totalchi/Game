import * as A from '../src/core/actions';
import * as G from '../src/core/gate';
import { TOP, rungOf, takePot, throwDice } from '../src/core/dice';
import { BUILDINGS, FEARS, INTENT, TREE, type BuildId, type Ward } from '../src/core/data';
import { BOWL_KIN, PAGE } from '../src/core/nightfolk';
import { calc, hearthOf, levelCap, powerOf } from '../src/core/calc';
import { Fight, autoPick, seeded, sharp, type Grade } from '../src/core/fight';
import * as R from '../src/core/roadside';
import { TRACKS, claimBounty, claimTier, fillBounties } from '../src/core/book';
import { claimGoal } from '../src/core/goals';
import { endErrand, errandOf, takeErrand } from '../src/core/folk';
import { peopleHere } from '../src/core/tale';
import { lives } from '../src/core/arrive';
import { homeLv, moveIn, raise, residents, settle } from '../src/core/homes';
import { eat, newPairs, suppers } from '../src/core/supper';
import { fresh, type State } from '../src/core/state';
import { hardHands } from '../src/core/hard';

export interface Skill { perfect: number; good: number }
/**
 * How often a player hits a ring. Taken from hands that are off by 70, 45 or 30 ms on average (and a little late), against the
 * windows in src/ui/timing.ts, with a few wrong wards on top. `auto` is what the Auto button does.
 */
export const SKILLS: Record<'pro' | 'mid' | 'new' | 'auto' | 'afk', Skill> = { pro: { perfect: 0.88, good: 0.1 }, mid: { perfect: 0.7, good: 0.24 }, new: { perfect: 0.48, good: 0.36 }, auto: { perfect: 0, good: 0.57 }, afk: { perfect: 0, good: 0 } };
/** Play a fight to the end. Returns the seconds a person would need for it. */
export function playFight(f: Fight, hands: Skill, r: () => number): number {
  // A rule of its own and sharper rings cost everybody some Perfects.
  const [perfect, good] = f.hard ? hardHands(hands.perfect, hands.good, f.twists) : [hands.perfect, hands.good], k = { perfect, good };
  const g = (p = k.perfect): Grade => { const x = r(); return x < p ? 'perfect' : x < k.perfect + k.good ? 'good' : 'miss'; };
  let secs = 2;
  for (let guard = 0; guard < 400 && (f.phase === 'player' || f.phase === 'enemy'); guard++) {
    if (f.phase === 'player') {
      const low = f.live.find((h) => h.hp < h.max * 0.3);
      if (low && f.flasks) { f.flask(low); secs += 1; }
      const x = f.foes.find((q) => f.bindable(q));
      if (x) { f.bind(x, [g(), g(), g()]); secs += 3; continue; }
      const p = autoPick(f);
      if (!p) { f.endTurn(); continue; }
      const n = f.begin(p.h, p.i, p.t);
      for (let i = 0; i < n; i++) f.strike(g());
      secs += 2.4;
    } else {
      const b = f.next();
      if (b && b !== 'quiet') { for (let i = 0; i < b.hits.length && f.blow; i++) f.land(i, g(sharp(k.perfect, b.intent, i))); secs += 1.6 + b.hits.length * 0.5; } else secs += 0.6;
    }
    if (f.round > 60) break;
    f.ev.length = 0;
  }
  return secs;
}
const ORDER: BuildId[] = ['well', 'grove', 'quarry', 'hearth', 'garden', 'loom', 'yard', 'store', 'forge', 'tower', 'library', 'sEmber', 'sStorm', 'sBloom', 'sTide'];
/** Everything a player does between fights. */
/** The bowl at the gate: three times out of four the player reads the hint well. The first time round, take anyone; later the rarest. */
export function guest(s: State, r: () => number): void {
  if (!G.gateOpen(s)) return;
  if (G.look(s)?.here) A.letIn(s);
  // The rarest of the three, unless one of them is a kind of print nobody has ever seen.
  if (!s.gate.guest) { const odd = G.prints(s, r).findIndex((id) => BOWL_KIN.includes(id)); G.follow(s, odd < 0 ? 2 : odd); }
  if (!s.gate.guest?.out) { const m = G.mood(s.gate); G.putOut(s, r() < 0.75 ? m.want : m.menu.find((f) => f !== m.want)!); }
}
export function manage(s: State, r: () => number): void {
  guest(s, r);
  while (claimGoal(s));
  fillBounties(s, r);
  for (let i = 2; i >= 0; i--) claimBounty(s, i, r);
  for (const x of TRACKS) while (claimTier(s, x.id));
  for (const p of peopleHere(s)) { while (endErrand(s, p.id)); takeErrand(s, p.id); }
  if (!s.brew && /drinks/.test(errandOf(s, 'ilse')?.text ?? '')) A.brew(s, 'root');
  while (s.dice.on || (s.dice.left > 0 && lives(s, 'jory'))) { if (s.dice.on && (s.dice.pts >= TOP || (s.dice.out === 2 && rungOf(s.dice.pts)))) takePot(s, r); else if (!throwDice(s, r)) break; }
  for (const x of Object.keys(PAGE)) A.claimSet(s, x);
  let st = calc(s);
  settle(s); moveIn(s);
  for (const p of newPairs(s)) if (suppers(s)) { const [a, b] = p.split('+') as ['rook', 'pim']; eat(s, a, b); }
  while (s.keys > 0 && !s.run) A.openRift(s, st, r);
  st = calc(s);
  s.base.forEach((_, i) => A.collect(s, st, i));
  if (s.patrol > 1800) A.claimPatrol(s, st, r);
  for (let i = s.trips.length - 1; i >= 0; i--) A.claimTrip(s, st, i, r);
  const ids = Object.keys(s.owned).sort((a, b) => powerOf(s, b, {}) - powerOf(s, a, {}));
  for (const id of ids) { A.starUp(s, id); if (A.needsPath(s, id)) A.choosePath(s, id, 1); }
  const best = ids.filter((id) => !s.trips.some((t) => t.id === id)).slice(0, st.slots);
  best.forEach((id, i) => { if (!s.team.includes(id)) A.setTeam(s, id, s.team.length < st.slots ? s.team.length : s.team.findIndex((t) => !best.includes(t)), st.slots); void i; });
  for (let k = 0; k < 400; k++) { const id = s.team.slice().sort((a, b) => s.owned[a].lv - s.owned[b].lv)[0]; if (s.owned[id].lv >= levelCap(s) || !A.levelUp(s, id, 1)) break; }
  for (let k = 0; k < 3; k++) for (const n of TREE) if ((s.tree[n.id] ?? 0) < 6 || n.cost > 1) A.buyNode(s, n.id);
  const free = (): string[] => ids.filter((id) => !A.busyWith(s, id));
  s.base.forEach((p, i) => { if (p && p.lv && !p.worker && BUILDINGS.find((b) => b.id === p.b)!.worker) { const id = free()[0]; if (id) A.assign(s, i, id); } });
  for (const c of Object.keys(s.charms)) A.upCharm(s, c);
  const spare = Object.keys(s.charms).filter((c) => !Object.values(s.owned).some((o) => o.charms.includes(c)));
  for (const id of s.team) if (s.owned[id].charms.length < A.charmSlots(s) && spare.length) A.wear(s, id, spare.pop()!);
  // Splits: help when there is timber, solve the riddle half the time, pray, talk, and buy the key.
  if (s.fork) {
    if (s.fork.pick < 0) R.takeWay(s, r() < 0.5 ? 0 : 1);
    const w = R.wayPicked(s);
    if (w === 'wraith' && !R.help(s)) R.takeLight(s);
    if (w === 'ruin') R.openDoor(s, r() < 0.7 ? FEARS[R.riddle(s)] as Ward : 'ember', r);
    if (w === 'shrine') R.pray(s, R.shrineOffer(s)[0].id);
    if (w === 'camp') R.answer(s, r() < 0.5 ? 0 : 1);
    if (w === 'trader') R.walkOn(s);
  }
  if (lives(s, 'quill')) for (const i of [0, 1]) if (R.stock(s)[i].cost < s[R.stock(s)[i].pay] * 0.5) R.buy(s, st, i);
  st = calc(s);
  if (free().length && s.trips.length < st.tripSlots) A.startTrip(s, st, free()[0], 1);
  // A home with what is left over: whoever lives worst comes first.
  for (const w of residents(s).sort((a, b) => homeLv(s, a) - homeLv(s, b))) if (raise(s, calc(s), w)) break;
  for (let k = 0; k < 4; k++) {
    st = calc(s);
    if (A.busyBuilders(s) >= st.builders) break;
    // New buildings first, then the Hearth when everything else has caught up, then the lowest level.
    const fresh_ = ORDER.find((b) => b !== 'hearth' && s.base.filter((p) => p?.b === b).length < A.allowed(s, b) && A.bestTile(s, b) >= 0);
    if (fresh_) { if (!A.build(s, st, A.bestTile(s, fresh_), fresh_)) break; continue; }
    const c = s.base.map((p, i) => ({ p, i })).filter((x) => x.p && !x.p.left).sort((a, b) => (a.p!.lv + (a.p!.b === 'hearth' ? -0.5 : 0) + ORDER.indexOf(a.p!.b) * 0.01) - (b.p!.lv + (b.p!.b === 'hearth' ? -0.5 : 0) + ORDER.indexOf(b.p!.b) * 0.01));
    if (!c.length || !A.upgrade(s, st, c[0].i)) break;
  }
}
/** A whole career: `sessions` a day of `mins` minutes. */
export function career(days: number, sessions: number, mins: number, k: Skill, seed: number, log?: (line: string) => void, daily?: (day: number, s: State) => void, fresh_?: (stage: number, s: State, fails: number) => void, calm = false): State {
  const r = seeded(seed), s = fresh(0);
  let clock = 0, fails = 0, row = 0, played = 0, lost = 0;
  for (let d = 0; d < days; d++) for (let q = 0; q < sessions; q++) {
    for (let t = 0; t < mins * 60;) {
      s.calm = calm;
      manage(s, r);
      const st = calc(s);
      let secs: number;
      if (R.wayPicked(s) === 'short' && fails === 0) { const f = R.startShort(s, st, r); secs = playFight(f, k, r); if (!R.winShort(s, f, r)) R.walkOn(s); }
      else if (A.siegeReady(s) && fails === 0) { const f = A.startSiege(s, st, r); secs = playFight(f, k, r); if (f.phase === 'won') A.winSiege(s, st, f, r); else fails = 1; }
      else {
        // After a loss, replay the last stage a few times before trying again.
        const stage = fails > 0 ? Math.max(1, s.best - row) : s.strays[0]?.st ?? s.best + 1;
        const f = A.startStage(s, st, stage, r);
        secs = playFight(f, k, r);
        if (f.got) A.tame(s, stage, f.got.sp, f.got.shiny); else s.strays = s.strays.filter((x) => x.st !== stage);
        if (f.phase === 'won') { const w = A.winStage(s, st, f, stage, r); if (w.first) { fresh_?.(stage, s, lost); lost = 0; } if (w.first) log?.(`d${d} ${Math.round((played + t) / 60)}min stage ${stage} lv ${s.team.map((i) => s.owned[i].lv).join('/')} hearth ${hearthOf(s)} rounds ${f.round} ${secs.toFixed(0)}s stars ${A.countStars(w.stars)}`); fails = Math.max(0, fails - 1); if (w.first) row = 0; }
        else { fails = 3; lost++; row = Math.min(12, row + 1); A.learn(s, stage); }
      }
      secs += 12;
      A.passTime(s, st, secs);
      t += secs;
      clock += secs;
    }
    played += mins * 60;
    A.passTime(s, calc(s), 86400 / sessions - mins * 60);
    if (q === sessions - 1) daily?.(d + 1, s);
  }
  void clock; void INTENT;
  return s;
}
