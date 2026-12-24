import {
  FEARS, HABIT, INTENT, PER_REGION, REGIONS, SP, ULTIMATE_LEVEL, WARDS, kindOf, reactionOf, regionOf, stepOf,
  type El, type Fx, type Intent, type Mods, type Move, type Reaction, type Status, type Ward,
} from './data';
import { formOf, grow, heroMods, heroStats } from './calc';
import type { State } from './state';

export type Grade = 'perfect' | 'good' | 'miss';
export interface Unit {
  uid: number;
  hero: boolean;
  sp: string;
  name: string;
  form: number;
  shiny: boolean;
  el: El;
  lv: number;
  hp: number;
  max: number;
  atk: number;
  shield: number;
  mark: Ward | null;
  st: Record<Status, number>;
  /** Burn damage per round. */
  burnDmg: number;
  mods: Mods;
  // heroes
  spirit: number;
  acted: boolean;
  lives: number;
  // Wraiths
  guard: number;
  guardMax: number;
  fears: Ward[];
  /** 2: just broken, loses its next turn. 1: recovering. */
  broken: number;
  rank: 0 | 1 | 2;
  pattern: Intent[];
  step: number;
  intent: Intent | null;
  /** Wards of the coming hits, shown to the player. */
  wards: Ward[];
  aim: number;
  trick: 'rage' | 'shift' | 'feint' | 'none';
  calls: string | null;
}
export interface Foe {
  sp: string;
  lv: number;
  rank: 0 | 1 | 2;
  boss?: (typeof REGIONS)[number]['boss'];
}
export type Ev =
  | { k: 'round'; n: number }
  | { k: 'wave'; n: number }
  | { k: 'act'; u: number; name: string; ult: boolean }
  | { k: 'hit'; u: number; from: number; dmg: number; grade: Grade; weak: boolean; el: El; shielded: boolean }
  | { k: 'block'; u: number; grade: Grade; el: Ward }
  | { k: 'counter'; u: number; from: number; dmg: number }
  | { k: 'react'; u: number; r: Reaction }
  | { k: 'tick'; u: number; dmg: number; why: 'burn' | 'thorns' | 'shock' | 'tower' }
  | { k: 'heal'; u: number; v: number }
  | { k: 'shield'; u: number }
  | { k: 'status'; u: number; s: Status }
  | { k: 'guard'; u: number }
  | { k: 'break'; u: number }
  | { k: 'skip'; u: number }
  | { k: 'faint'; u: number }
  | { k: 'survive'; u: number }
  | { k: 'focus'; v: number }
  | { k: 'summon'; u: number }
  | { k: 'end'; won: boolean };

export const FOCUS_MAX = 5;
/** Bonus on a strike, and what is left of a blow, by how well it was timed. */
export const STRIKE: Record<Grade, number> = { perfect: 1.5, good: 1.2, miss: 1 };
export const BLOCK: Record<Grade, number> = { perfect: 0, good: 0.5, miss: 1 };

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- who stands in the way
const SLOPE = 2.1;
export const stageLevel = (stage: number): number => 1 + (stage - 1) * SLOPE;
/** The Wraiths of a stage are always the same, so a team can be planned for them. */
export function stageWaves(stage: number): Foe[][] {
  const r = seeded(stage * 7919 + 13), reg = REGIONS[regionOf(stage)], step = stepOf(stage), kind = kindOf(stage), lv = stageLevel(stage);
  const early = stage <= PER_REGION;
  const pool = reg.pool.slice(0, Math.min(reg.pool.length, early ? 2 + Math.floor(step / 3) : reg.pool.length));
  const pick = (): string => pool[Math.floor(r() * pool.length)];
  const pack = (n: number): Foe[] => Array.from({ length: n }, () => ({ sp: pick(), lv, rank: 0 }));
  if (kind === 'boss') return [[{ sp: reg.boss.species, lv: lv + 1, rank: 2, boss: reg.boss }]];
  if (kind === 'elite') return [pack(stage < 6 ? 1 : 2), [{ sp: reg.pool[reg.pool.length - 1 - (step === 8 ? 1 : 0)], lv, rank: 1 }, ...pack(stage < 10 ? 0 : 1)]];
  if (stage === 1) return [[{ sp: 'sporeling', lv: 1, rank: 0 }]];
  if (stage === 2) return [[{ sp: 'ashling', lv: 1, rank: 0 }, { sp: 'sporeling', lv: 1, rank: 0 }]];
  return [pack(2), pack(stage < 5 ? 2 : r() < 0.5 ? 3 : 2)];
}
export function siegeWaves(level: number, n: number): Foe[][] {
  const r = seeded(n * 104729 + 7), all = REGIONS.flatMap((x) => x.pool);
  const pack = (k: number, rank: 0 | 1 = 0): Foe[] => Array.from({ length: k }, () => ({ sp: all[Math.floor(r() * all.length)], lv: level, rank }));
  return [pack(3), pack(3), [...pack(1, 1), ...pack(2)]];
}
export function deepWaves(floor: number, lv: number, seed: number): Foe[][] {
  const r = seeded(seed + floor * 331), pool = REGIONS[Math.min(REGIONS.length - 1, Math.floor(r() * REGIONS.length))].pool;
  const pick = (): string => pool[Math.floor(r() * pool.length)];
  if (floor % 10 === 0) { const b = REGIONS[(floor / 10 - 1) % REGIONS.length].boss; return [[{ sp: b.species, lv, rank: 2, boss: b }]]; }
  if (floor % 5 === 0) return [[{ sp: pick(), lv, rank: 1 }, { sp: pick(), lv, rank: 0 }]];
  return [Array.from({ length: floor < 3 ? 2 : 3 }, () => ({ sp: pick(), lv, rank: 0 as const }))];
}

export interface Setup {
  heroes: Unit[];
  waves: Foe[][];
  flasks: number;
  /** Watchtower strength during a siege, 0 otherwise. */
  tower?: number;
  rnd?: () => number;
}
let uid = 1;
const blank = (): Omit<Unit, 'hero' | 'sp' | 'name' | 'form' | 'el' | 'lv' | 'hp' | 'max' | 'atk'> => ({
  uid: uid++, shiny: false, shield: 0, mark: null, st: { burn: 0, weak: 0, expose: 0, regen: 0, taunt: 0 }, burnDmg: 0, mods: {}, spirit: 0, acted: false, lives: 0,
  guard: 0, guardMax: 0, fears: [], broken: 0, rank: 0, pattern: [], step: 0, intent: null, wards: [], aim: 0, trick: 'none', calls: null,
});
export function heroUnits(s: State, global: Mods, boons: Mods = {}, hp?: Record<string, number>): Unit[] {
  return s.team.map((id) => {
    const o = s.owned[id], m = heroMods(s, id, s.team, global, boons), v = heroStats(s, id, m);
    return { ...blank(), hero: true, sp: id, name: SP[id].name, form: formOf(o.lv), shiny: o.shiny, el: SP[id].el, lv: o.lv, hp: v.hp * (hp?.[id] ?? 1), max: v.hp, atk: v.atk, mods: m, spirit: Math.min(100, m.startSpirit ?? 0), lives: m.survive ?? 0 };
  });
}
function foeUnit(f: Foe, r: () => number): Unit {
  const sp = SP[f.sp], k = grow(f.lv);
  const el = sp.el;
  const others = WARDS.filter((w) => w !== el && (el === 'hollow' || w !== FEARS[el]));
  const second = others[Math.floor(r() * others.length)];
  const fears: Ward[] = el === 'hollow' ? [second, others.filter((w) => w !== second)[Math.floor(r() * (others.length - 1))]] : [FEARS[el], second];
  const guard = f.rank === 2 ? 8 : f.rank === 1 ? 5 : f.lv < 3 ? 2 : 3;
  const hp = (f.rank === 2 ? 1500 : f.rank === 1 ? 520 : 135) * k * (sp.role === 'Guardian' ? 1.2 : 1);
  return {
    ...blank(), hero: false, sp: f.sp, name: f.boss?.name ?? sp.name, form: f.rank === 2 ? 2 : f.rank === 1 ? 1 : f.lv > 30 ? 1 : 0, el, lv: f.lv, hp, max: hp,
    atk: (f.rank === 2 ? 40 : f.rank === 1 ? 36 : 27) * k, guard, guardMax: guard, fears, rank: f.rank, pattern: f.boss?.pattern ?? HABIT[sp.habit], step: f.boss ? 0 : Math.floor(r() * 2), trick: f.boss?.trick ?? 'none', calls: f.boss?.calls ?? null,
  };
}

/** The blow a Wraith is about to land. */
export interface Blow {
  by: Unit;
  intent: Intent;
  hits: { ward: Ward; fake: Ward | null; targets: Unit[] }[];
}

/** One battle. Pure rules: the interface (or a simulated player) supplies how well each tap was timed. */
export class Fight {
  heroes: Unit[];
  foes: Unit[] = [];
  focus = 0;
  focusMax: number;
  round = 0;
  wave = -1;
  phase: 'player' | 'enemy' | 'won' | 'lost' = 'player';
  flasks: number;
  fainted = 0;
  ev: Ev[] = [];
  counts = { perfects: 0, parries: 0, reactions: 0, breaks: 0 };
  readonly waves: Foe[][];
  readonly tower: number;
  private r: () => number;
  private carry = 0;
  private queue: Unit[] = [];
  private parried = false;

  constructor(x: Setup) {
    this.heroes = x.heroes;
    this.waves = x.waves;
    this.flasks = x.flasks;
    this.tower = x.tower ?? 0;
    this.r = x.rnd ?? Math.random;
    this.focusMax = FOCUS_MAX + Math.max(0, ...x.heroes.map((h) => h.mods.focusMax ?? 0));
    this.nextWave();
    this.startRound();
    this.focus = Math.min(this.focusMax, this.focus + Math.max(0, ...x.heroes.map((h) => h.mods.focus ?? 0)));
  }
  unit(id: number): Unit | undefined {
    return this.heroes.find((h) => h.uid === id) ?? this.foes.find((f) => f.uid === id);
  }
  get live(): Unit[] {
    return this.heroes.filter((h) => h.hp > 0);
  }
  get up(): Unit[] {
    return this.foes.filter((f) => f.hp > 0);
  }
  take(): Ev[] {
    const e = this.ev;
    this.ev = [];
    return e;
  }

  private nextWave(): void {
    this.wave++;
    this.foes = this.waves[this.wave].map((f) => foeUnit(f, this.r));
    this.ev.push({ k: 'wave', n: this.wave });
  }
  private startRound(): void {
    this.round++;
    this.phase = 'player';
    this.focus = Math.min(this.focusMax, this.carry + this.heroes.length);
    this.carry = 0;
    for (const h of this.heroes) h.acted = false;
    for (const f of this.up) {
      if (f.trick === 'shift' && this.round > 1 && f.broken === 0) {
        const a = Math.floor(this.r() * 4), b = (a + 1 + Math.floor(this.r() * 3)) % 4;
        f.fears = [WARDS[a], WARDS[b]];
      }
      if (f.trick === 'rage' && this.round > 1) f.atk *= 1.06;
      this.plan(f);
    }
    this.ev.push({ k: 'round', n: this.round });
  }
  private plan(f: Unit): void {
    if (f.broken === 2) {
      f.intent = null;
      return;
    }
    let it = f.pattern[f.step % f.pattern.length];
    if (it === 'mend' && this.up.every((x) => x.hp > x.max * 0.95)) it = 'hit';
    if (it === 'summon' && this.up.length > 2) it = 'heavy';
    if (it === 'wall' && this.up.length === 1 && f.rank === 0) it = 'heavy';
    f.intent = it;
    const n = INTENT[it].hits;
    f.wards = Array.from({ length: n }, () => (f.el === 'hollow' ? WARDS[Math.floor(this.r() * 4)] : f.rank > 0 && this.r() < 0.35 ? WARDS[Math.floor(this.r() * 4)] : f.el));
    const live = this.live;
    f.aim = live.length ? live[Math.floor(this.r() * live.length)].uid : 0;
  }
  /** Whom a Wraith will really hit: taunts and fainted creatures change that. */
  aimOf(f: Unit): Unit | null {
    if (!f.intent || INTENT[f.intent].hits === 0 || INTENT[f.intent].all) return null;
    return this.live.find((h) => h.st.taunt > 0) ?? this.live.find((h) => h.uid === f.aim) ?? this.live[0] ?? null;
  }

  // ------------------------------------------------------------ the player's turn
  moveOf(h: Unit, i: number): Move {
    return SP[h.sp].moves[i];
  }
  canUse(h: Unit, i: number): boolean {
    if (this.phase !== 'player' || h.hp <= 0 || h.acted) return false;
    return i === 2 ? h.spirit >= 100 && h.lv >= ULTIMATE_LEVEL : this.focus >= this.moveOf(h, i).cost;
  }
  get canAct(): boolean {
    return this.phase === 'player' && this.heroes.some((h) => [0, 1, 2].some((i) => this.canUse(h, i)));
  }
  targetsOf(h: Unit, i: number, t: Unit | null): Unit[] {
    const mv = this.moveOf(h, i);
    if (mv.aim === 'foes') return this.up;
    if (mv.aim === 'team') return this.live;
    if (mv.aim === 'self') return [h];
    if (mv.aim === 'ally') return [t?.hero && t.hp > 0 ? t : this.live.reduce((a, x) => (x.hp / x.max < a.hp / a.max ? x : a))];
    return [t && !t.hero && t.hp > 0 ? t : this.up[0]].filter(Boolean);
  }
  /** Rough outcome of a move on one foe, for the hint above its head. */
  preview(h: Unit, i: number, f: Unit): { dmg: number; react: Reaction | null; weak: boolean; breaks: boolean; kills: boolean } {
    const mv = this.moveOf(h, i), react = reactionOf(f.mark, h.el), weak = this.isWeak(h.el, f);
    const boom = react === 'blast' ? 1 : react === 'collapse' ? 0.8 : react === 'steam' ? 0.5 : 0;
    const dmg = this.damage(h, f, mv.pow * (i === 2 ? 1 + (h.mods.ultimate ?? 0) : 1), 'good', 1) * (mv.hits + boom * (1 + (h.mods.react ?? 0)));
    const chip = (weak ? mv.hits * (1 + Math.min(2, h.mods.crack ?? 0)) : 0) + (react ? 1 : 0) + (react === 'conduct' ? 1 : 0) + mv.fx.reduce((a, [k, v]) => a + (k === 'break' ? v : 0), 0);
    return { dmg, react, weak, breaks: f.broken === 0 && chip >= f.guard, kills: dmg >= f.hp + f.shield };
  }
  private isWeak(el: El, f: Unit): boolean {
    return el === 'hollow' ? f.el !== 'hollow' : f.fears.includes(el);
  }
  private damage(h: Unit, f: Unit, pow: number, g: Grade, rnd: number): number {
    const m = h.mods;
    let k = STRIKE[g] + (g === 'perfect' ? m.perfect ?? 0 : 0);
    k *= this.isWeak(h.el, f) ? 1.3 : h.el === f.el ? 0.7 : 1;
    if (h.el !== 'hollow') k *= 1 + (m[h.el] ?? 0);
    if (f.broken) k *= 1.5 + (m.broken ?? 0);
    if (f.st.expose) k *= 1.25;
    if (h.st.weak) k *= 0.7;
    if (f.hp >= f.max * 0.999) k *= 1 + (m.fresh ?? 0);
    if (h.hp < h.max / 2) k *= 1 + (m.low ?? 0);
    if (f.rank) k *= 1 + (m.boss ?? 0);
    return h.atk * pow * k * rnd;
  }
  private cur: { h: Unit; i: number; t: Unit[]; mv: Move; left: number; best: Grade } | null = null;
  /** Pay for a move. Then call `strike` once per hit (once for moves that do no damage). */
  begin(h: Unit, i: number, target: Unit | null): number {
    if (!this.canUse(h, i)) return 0;
    const mv = this.moveOf(h, i);
    const t = this.targetsOf(h, i, target);
    if (i === 2) h.spirit = 0;
    else this.focus -= mv.cost;
    h.acted = true;
    this.cur = { h, i, t, mv, left: mv.hits, best: 'miss' };
    this.ev.push({ k: 'act', u: h.uid, name: mv.name, ult: i === 2 });
    return mv.hits;
  }
  strike(g: Grade): void {
    const c = this.cur;
    if (!c) return;
    const { h, mv, i } = c;
    if (g === 'perfect') {
      this.counts.perfects++;
      this.gain(h, 6);
      c.best = 'perfect';
    } else if (g === 'good' && c.best === 'miss') c.best = 'good';
    if (mv.pow > 0) {
      const first = c.left === mv.hits;
      let list = c.t.filter((x) => x.hp > 0);
      if (!list.length && mv.aim === 'foe' && this.up.length) list = c.t = [this.up[0]];
      const ult = i === 2 ? 1 + (h.mods.ultimate ?? 0) : 1;
      for (const f of list) this.hitFoe(h, f, mv.pow * ult, g, first);
    }
    c.left--;
    if (c.left <= 0) this.finish();
  }
  private finish(): void {
    const c = this.cur!;
    this.cur = null;
    const k = c.best === 'perfect' ? 1.3 : 1;
    for (const f of c.mv.fx) this.apply(c.h, f, c.t, k, c.mv.pow > 0);
    if (c.i !== 2) this.gain(c.h, 16 + 8 * c.mv.cost);
    this.check();
  }
  private hitFoe(h: Unit, f: Unit, pow: number, g: Grade, first: boolean): void {
    // A reaction on its neighbour may have finished it a moment ago.
    if (f.hp <= 0) return;
    const weak = this.isWeak(h.el, f);
    let dmg = this.damage(h, f, pow, g, 0.95 + this.r() * 0.1);
    const react = first ? reactionOf(f.mark, h.el) : null;
    const rk = 1 + (h.mods.react ?? 0);
    if (react === 'blast') dmg *= 1 + rk;
    if (react === 'collapse') dmg *= 1 + 0.8 * rk;
    if (react === 'steam') dmg *= 1 + 0.5 * rk;
    this.hurtFoe(h, f, dmg, g, weak);
    if (weak) this.crack(f, 1 + Math.min(2, h.mods.crack ?? 0));
    if (react) {
      f.mark = null;
      this.counts.reactions++;
      this.ev.push({ k: 'react', u: f.uid, r: react });
      this.crack(f, 1);
      if (react === 'steam') this.give(f, 'weak', 2);
      if (react === 'collapse') this.give(f, 'expose', 2);
      if (react === 'wildfire') for (const x of this.up) this.burn(h, x, 2);
      if (react === 'renewal') for (const x of this.live) this.heal(x, x.max * 0.1 * rk, h);
      if (react === 'quicken') this.addFocus(1);
      if (react === 'conduct') for (const x of this.up) { this.tick(x, h.atk * 0.5 * rk, 'shock'); this.crack(x, 1); }
    } else if (h.el !== 'hollow' && f.hp > 0) f.mark = h.el;
    if (h.mods.leech) this.heal(h, Math.min(dmg, f.max) * h.mods.leech, null);
  }
  private hurtFoe(h: Unit, f: Unit, dmg: number, grade: Grade, weak: boolean): void {
    const shielded = f.shield > 0;
    this.ev.push({ k: 'hit', u: f.uid, from: h.uid, dmg, grade, weak, el: h.el, shielded });
    this.lose(f, dmg);
  }
  private lose(u: Unit, dmg: number): void {
    if (u.hp <= 0) return;
    const s = Math.min(u.shield, dmg);
    u.shield -= s;
    u.hp -= dmg - s;
    if (u.hp > 0) return;
    if (u.hero && u.lives > 0) {
      u.lives--;
      u.hp = 1;
      this.ev.push({ k: 'survive', u: u.uid });
      return;
    }
    u.hp = 0;
    u.shield = 0;
    if (u.hero) this.fainted++;
    this.ev.push({ k: 'faint', u: u.uid });
  }
  private tick(u: Unit, dmg: number, why: 'burn' | 'thorns' | 'shock' | 'tower'): void {
    if (u.hp <= 0) return;
    this.ev.push({ k: 'tick', u: u.uid, dmg, why });
    this.lose(u, dmg);
  }
  private crack(f: Unit, n: number): void {
    if (f.hp <= 0 || f.broken || n <= 0) return;
    f.guard = Math.max(0, f.guard - n);
    this.ev.push({ k: 'guard', u: f.uid });
    if (f.guard > 0) return;
    f.broken = 2;
    // A broken Wraith forgets what it was preparing.
    const it = f.pattern[f.step % f.pattern.length];
    f.step += it === 'charge' ? 2 : 1;
    f.intent = null;
    this.counts.breaks++;
    this.ev.push({ k: 'break', u: f.uid });
  }
  private give(u: Unit, st: Status, n: number): void {
    if (u.hp <= 0) return;
    u.st[st] = Math.max(u.st[st], n);
    this.ev.push({ k: 'status', u: u.uid, s: st });
  }
  private burn(h: Unit, f: Unit, n: number): void {
    if (f.hp <= 0) return;
    f.burnDmg = Math.max(f.st.burn ? f.burnDmg : 0, h.atk * 0.3 * (1 + (h.mods.burn ?? 0)));
    this.give(f, 'burn', n);
  }
  private heal(u: Unit, v: number, by: Unit | null): void {
    if (u.hp <= 0) return;
    const x = Math.min(u.max - u.hp, v * (1 + (by?.mods.heal ?? 0)));
    if (x < 0.5) return;
    u.hp += x;
    this.ev.push({ k: 'heal', u: u.uid, v: x });
  }
  private addFocus(v: number): void {
    this.focus = Math.min(this.focusMax, this.focus + v);
    this.ev.push({ k: 'focus', v });
  }
  private gain(h: Unit, v: number): void {
    if (h.lv >= ULTIMATE_LEVEL && h.hp > 0) h.spirit = Math.min(100, h.spirit + v * (1 + (h.mods.spirit ?? 0)));
  }
  private apply(h: Unit, [k, v]: Fx, targets: Unit[], q: number, attack: boolean): void {
    // Helpful effects of an attack go to the whole team.
    const allies = attack ? this.live : targets.filter((t) => t.hero && t.hp > 0);
    const foes = targets.filter((t) => !t.hero && t.hp > 0);
    switch (k) {
      case 'burn': for (const f of foes) this.burn(h, f, v); break;
      case 'weak': case 'expose': for (const f of foes) this.give(f, k, v); break;
      case 'break': for (const f of foes) this.crack(f, v); break;
      case 'regen': for (const a of allies) this.give(a, 'regen', v); break;
      case 'taunt': this.give(h, 'taunt', v); break;
      case 'shield': for (const a of allies) { a.shield = Math.max(a.shield, a.max * v * q * (1 + (h.mods.heal ?? 0))); this.ev.push({ k: 'shield', u: a.uid }); } break;
      case 'heal': for (const a of allies) this.heal(a, a.max * v * q, h); break;
      case 'leech': this.heal(h, h.max * v, h); break;
      case 'focus': this.addFocus(v); break;
      case 'spirit': for (const a of this.live) if (a !== h) this.gain(a, v * q); break;
      case 'cleanse': for (const a of allies) a.st.burn = a.st.weak = a.st.expose = 0; break;
    }
  }
  flask(t: Unit): boolean {
    if (this.phase !== 'player' || this.flasks < 1 || t.hp >= t.max || !t.hero) return false;
    this.flasks--;
    if (t.hp <= 0) {
      t.hp = 1;
      t.acted = true;
    }
    this.heal(t, t.max * 0.4, null);
    t.st.burn = 0;
    return true;
  }
  /** After each move: is the wave or the fight over? */
  private check(): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    if (!this.live.length) {
      this.phase = 'lost';
      this.ev.push({ k: 'end', won: false });
    } else if (!this.up.length) {
      if (this.wave + 1 >= this.waves.length) {
        this.phase = 'won';
        this.ev.push({ k: 'end', won: true });
        return;
      }
      this.queue = [];
      this.carry = Math.min(2, this.phase === 'player' ? this.focus : this.carry);
      this.nextWave();
      this.startRound();
    }
  }

  // ------------------------------------------------------------ the Wraiths' turn
  endTurn(): void {
    if (this.phase !== 'player') return;
    this.phase = 'enemy';
    this.carry = Math.min(2, this.focus);
    this.focus = 0;
    if (this.tower > 0 && this.up.length) {
      const f = this.up[Math.floor(this.r() * this.up.length)];
      this.tick(f, (this.heroes.reduce((a, h) => a + h.atk, 0) / this.heroes.length) * (0.4 + 0.12 * this.tower), 'tower');
    }
    for (const f of this.foes) if (f.st.burn > 0 && f.hp > 0) { this.tick(f, f.burnDmg, 'burn'); f.st.burn--; }
    this.queue = this.up.slice();
    this.check();
  }
  blow: Blow | null = null;
  /** The next Wraith acts. Returns a blow to defend against, 'quiet' for anything else, or null when their turn is over. */
  next(): Blow | 'quiet' | null {
    if (this.phase !== 'enemy') return null;
    const f = this.queue.shift();
    if (!f) {
      this.endEnemy();
      return null;
    }
    if (f.hp <= 0) return 'quiet';
    if (f.broken === 2) {
      f.broken = 1;
      this.ev.push({ k: 'skip', u: f.uid });
      return 'quiet';
    }
    if (f.broken === 1) {
      f.broken = 0;
      f.guard = f.guardMax;
    }
    const it = f.intent;
    if (!it) return 'quiet';
    f.step++;
    this.ev.push({ k: 'act', u: f.uid, name: INTENT[it].name, ult: it === 'nova' });
    if (it === 'mend') {
      const t = this.up.reduce((a, x) => (x.hp / x.max < a.hp / a.max ? x : a));
      this.heal(t, t.max * (t.rank === 2 ? 0.08 : 0.25), null);
    } else if (it === 'wall') {
      for (const x of this.up) { x.shield = Math.max(x.shield, x.max * (x.rank ? 0.08 : 0.2)); this.ev.push({ k: 'shield', u: x.uid }); }
    } else if (it === 'summon') {
      const n = foeUnit({ sp: f.calls ?? f.sp, lv: f.lv, rank: 0 }, this.r);
      this.foes = [...this.up, n];
      this.ev.push({ k: 'summon', u: n.uid });
    }
    const d = INTENT[it];
    if (!d.hits) return 'quiet';
    const one = this.aimOf(f);
    const targets = d.all ? this.live : one ? [one] : [];
    this.parried = false;
    this.blow = { by: f, intent: it, hits: f.wards.map((ward) => ({ ward, fake: f.trick === 'feint' && this.r() < 0.6 ? WARDS.filter((w) => w !== ward)[Math.floor(this.r() * 3)] : null, targets })) };
    return this.blow;
  }
  /** Resolve hit i of the current blow. */
  land(i: number, g: Grade): void {
    const b = this.blow;
    if (!b || !b.hits[i]) return;
    const f = b.by, { ward, targets } = b.hits[i];
    const d = INTENT[b.intent];
    if (g === 'perfect') this.counts.parries++;
    for (const t of targets) {
      if (t.hp <= 0) continue;
      this.ev.push({ k: 'block', u: t.uid, grade: g, el: ward });
      if (g !== 'perfect') {
        let dmg = f.atk * d.pow * BLOCK[g] * (0.94 + this.r() * 0.12) * (1 - Math.min(0.6, t.mods.armor ?? 0));
        if (f.st.weak) dmg *= 0.7;
        if (t.st.expose) dmg *= 1.25;
        if (!t.acted) dmg *= 0.6;
        this.ev.push({ k: 'hit', u: t.uid, from: f.uid, dmg, grade: 'miss', weak: false, el: ward, shielded: t.shield > 0 });
        this.lose(t, dmg);
        if (t.mods.thorns) this.tick(f, dmg * t.mods.thorns, 'thorns');
        if (g === 'miss' && b.intent === 'hex') this.give(t, 'weak', 2);
        if (g === 'miss' && b.intent === 'scorch') { t.burnDmg = f.atk * 0.25; this.give(t, 'burn', 2); }
        this.gain(t, 6);
      } else this.gain(t, 12);
    }
    if (g === 'perfect' && f.hp > 0) {
      const t = targets.filter((x) => x.hp > 0).reduce<Unit | null>((a, x) => (!a || x.atk * (1 + (x.mods.counter ?? 0)) > a.atk * (1 + (a.mods.counter ?? 0)) ? x : a), null);
      if (t) {
        const dmg = t.atk * 0.55 * (1 + (t.mods.counter ?? 0)) * (d.hits > 1 ? 0.6 : 1) * (f.broken ? 1.5 : 1);
        this.ev.push({ k: 'counter', u: f.uid, from: t.uid, dmg });
        this.lose(f, dmg);
        if (!this.parried) {
          this.crack(f, 1);
          this.carry = Math.min(this.focusMax, this.carry + 1);
          this.ev.push({ k: 'focus', v: 1 });
        }
        this.parried = true;
      }
    }
    if (i === b.hits.length - 1 || !this.live.length || f.hp <= 0) this.blow = null;
    this.check();
  }
  private endEnemy(): void {
    for (const h of this.live) {
      if (h.st.burn > 0) this.tick(h, h.burnDmg, 'burn');
      const back = (h.mods.regen ?? 0) + (h.st.regen > 0 ? 0.08 : 0);
      if (back > 0) this.heal(h, h.max * back, h);
    }
    for (const u of [...this.heroes, ...this.foes]) for (const k of Object.keys(u.st) as Status[]) if (u.st[k] > 0 && !(k === 'burn' && !u.hero)) u.st[k]--;
    this.check();
    if (this.phase === 'enemy') this.startRound();
  }
}

/** What a sensible but uninspired player would do. Used by the Auto button and by the balance tests. */
export function autoPick(f: Fight): { h: Unit; i: number; t: Unit | null } | null {
  let best: { h: Unit; i: number; t: Unit | null } | null = null, top = 0;
  const live = f.live, hurt = live.reduce((a, h) => a + (1 - h.hp / h.max), 0) / Math.max(1, live.length);
  const danger = f.up.reduce((a, x) => a + (x.intent ? INTENT[x.intent].pow * INTENT[x.intent].hits * x.atk * (INTENT[x.intent].all ? live.length : 1) : 0), 0) / Math.max(1, live.reduce((a, h) => a + h.hp, 0));
  const ready = f.heroes.filter((h) => h.hp > 0 && !h.acted).length;
  for (const h of f.heroes) for (let i = 0; i < 3; i++) {
    if (!f.canUse(h, i)) continue;
    const mv = f.moveOf(h, i);
    // Leave focus for the others unless this is clearly better.
    const cost = i === 2 ? 0.4 : mv.cost + (mv.cost > 1 && f.focus < ready + 1 ? 0.35 : 0);
    if (mv.pow === 0) {
      const v = mv.fx.reduce((a, [k, x]) => a + (k === 'heal' ? x * hurt * 14 * (mv.aim === 'team' ? 1.5 : 0.8) : k === 'shield' ? x * danger * 16 * (mv.aim === 'team' ? 1.2 : 0.6) : k === 'spirit' ? 0.9 : k === 'focus' ? 0.8 : 0), 0) / cost;
      if (v > top) { top = v; best = { h, i, t: null }; }
      continue;
    }
    for (const t of mv.aim === 'foes' ? [f.up[0]] : f.up) {
      let v = 0;
      for (const x of mv.aim === 'foes' ? f.up : [t]) {
        const p = f.preview(h, i, x);
        v += Math.min(p.dmg, x.hp + x.shield) / h.atk + (p.kills ? 1.2 : 0) + (p.breaks ? (x.intent === 'charge' || x.intent === 'nova' ? 3 : 1.3) : p.weak ? 0.35 : 0) + (p.react ? 0.4 : 0);
      }
      v /= cost;
      if (v > top) { top = v; best = { h, i, t }; }
    }
  }
  return best;
}

/** Let the simple player above fight to the end with ordinary timing. */
export function rehearse(f: Fight, r: () => number, perfect = 0.25, good = 0.5): boolean {
  const g = (): Grade => { const x = r(); return x < perfect ? 'perfect' : x < perfect + good ? 'good' : 'miss'; };
  for (let n = 0; n < 600 && f.round < 45; n++) {
    if (f.phase === 'player') {
      const low = f.live.find((h) => h.hp < h.max * 0.3);
      if (low && f.flasks) f.flask(low);
      const p = autoPick(f);
      if (!p) f.endTurn();
      else for (let i = f.begin(p.h, p.i, p.t); i > 0; i--) f.strike(g());
    } else if (f.phase === 'enemy') {
      const b = f.next();
      if (b && b !== 'quiet') for (let i = 0; i < b.hits.length && f.blow === b; i++) f.land(i, g());
    } else break;
    f.ev.length = 0;
  }
  return f.phase === 'won';
}
