import { REGIONS, SP, WARDS, WARD_STAGE, WAVES, isRegionBoss, matchup, nightOf, regionOf, type Ward } from './data';
import { bossMult, enemyHp, enemyReward, xpFor, xpNeed, type Stats } from './calc';
import type { State } from './state';

export const BEAT = 0.6;
/** Timing windows in seconds. Fixed for everyone: no upgrade ever changes them. */
export const PERFECT = 0.115;
export const GOOD = 0.24;

export type Mark = 'fly' | 'perfect' | 'good' | 'auto' | 'miss';
export interface Attack {
  id: number;
  el: Ward;
  /** A feint shows this element until it is halfway. */
  fake: Ward | null;
  born: number;
  land: number;
  mark: Mark;
  markT: number;
}
export interface Enemy {
  species: string;
  el: Ward | 'hollow';
  name: string;
  hp: number;
  max: number;
  boss: boolean;
  lord: boolean;
  born: number;
  form: number;
}
export type Ev =
  | { k: 'strike'; id: string; dmg: number; crit: boolean }
  | { k: 'counter'; dmg: number }
  | { k: 'mark'; mark: Mark; el: Ward; combo: number }
  | { k: 'early' }
  | { k: 'cast'; el: Ward }
  | { k: 'spawn' }
  | { k: 'kill'; boss: boolean; essence: number }
  | { k: 'level'; lvl: number }
  | { k: 'clear'; stage: number; first: boolean }
  | { k: 'bossFail' }
  | { k: 'surge'; on: boolean }
  | { k: 'beat'; n: number };

export class Battle {
  t = 0;
  beatN = 0;
  wave = 0;
  enemy: Enemy | null = null;
  attacks: Attack[] = [];
  combo = 0;
  charge = 0;
  surgeT = 0;
  bossT = 0;
  walkT = 0.5;
  events: Ev[] = [];
  /** Seconds since the last ward press: past a few seconds we treat the player as away. */
  idle = 99;
  /** While true the clock stands still (first-time lesson). */
  frozen = false;
  private hitT: Record<string, number> = {};
  private nextCast = 4;
  private id = 1;
  private comboRest = 0;
  private failDps = 0;

  constructor(private s: State, private rnd: () => number = Math.random) {}

  wards(): Ward[] {
    return WARDS.filter((w) => this.s.best >= WARD_STAGE[w]);
  }
  comboMult(st: Stats): number {
    return 1 + Math.min(this.combo, st.comboCap) * st.comboPow;
  }
  power(st: Stats): number {
    return this.comboMult(st) * (this.surgeT > 0 ? st.surgePow : 1);
  }
  get farming(): boolean {
    return this.s.stage < this.s.maxStage || this.s.bossTry > 0;
  }

  reset(): void {
    this.enemy = null;
    this.attacks = [];
    this.wave = 0;
    this.walkT = 0.5;
    this.bossT = 0;
  }
  /** Go straight to this stage's guardian. */
  challenge(): void {
    this.s.bossTry = 0;
    this.reset();
    this.wave = WAVES;
  }

  update(dt: number, st: Stats, award: (essence: number) => void): void {
    if (this.frozen) return;
    this.t += dt;
    this.idle += dt;
    this.comboRest += dt;
    if (this.combo > 0 && this.comboRest > 8) {
      this.combo--;
      this.comboRest = 7.4;
    }
    if (this.surgeT > 0) {
      this.surgeT -= dt;
      if (this.surgeT <= 0) {
        this.surgeT = 0;
        this.events.push({ k: 'surge', on: false });
      }
    }
    while (this.t >= (this.beatN + 1) * BEAT) {
      this.beatN++;
      this.events.push({ k: 'beat', n: this.beatN });
      this.onBeat();
    }
    this.landAttacks(st);

    if (!this.enemy) {
      this.walkT -= dt;
      if (this.walkT <= 0) this.spawn(st);
      return;
    }
    const e = this.enemy;
    if (e.boss) {
      this.bossT -= dt;
      if (this.bossT <= 0) {
        this.events.push({ k: 'bossFail' });
        this.s.bossTry = 1;
        this.failDps = st.teamDps;
        this.reset();
        return;
      }
    }
    const teamIds = this.s.team;
    for (let i = 0; i < teamIds.length; i++) {
      const id = teamIds[i];
      const every = 1.2;
      this.hitT[id] = (this.hitT[id] ?? (i * every) / teamIds.length) + dt;
      if (this.hitT[id] < every) continue;
      this.hitT[id] %= every;
      const crit = this.rnd() < st.crit;
      const dmg = st.dps[id] * every * (crit ? st.critDmg : 1) * matchup(SP[id].el, e.el) * this.power(st) * (e.boss ? st.boss : 1);
      this.events.push({ k: 'strike', id, dmg, crit });
      if (this.hurt(dmg, st, award)) return;
    }
  }

  private hurt(dmg: number, st: Stats, award: (e: number) => void): boolean {
    const e = this.enemy;
    if (!e) return true;
    e.hp -= dmg;
    if (e.hp > 0) return false;
    const s = this.s;
    const essence = enemyReward(s.stage) * st.essence * this.power(st) * (e.boss ? 8 : 1);
    award(essence);
    s.stats.kills++;
    this.events.push({ k: 'kill', boss: e.boss, essence });
    this.gainXp(xpFor(s.stage) * (e.boss ? 6 : 1) * st.xp);
    this.enemy = null;
    this.walkT = e.boss ? 1.1 : 0.7;
    if (e.boss) {
      const cleared = s.stage;
      const first = cleared >= s.best;
      s.bossTry = 0;
      s.stage = cleared + 1;
      s.maxStage = Math.max(s.maxStage, s.stage);
      s.best = Math.max(s.best, s.stage);
      if (first) s.insight++;
      this.wave = 0;
      this.events.push({ k: 'clear', stage: cleared, first });
    } else {
      this.wave++;
      if (this.wave >= WAVES && this.farming) {
        const stronger = st.teamDps > this.failDps * 1.35;
        if (s.bossTry > 0 && s.stage === s.maxStage && stronger) s.bossTry = 0;
        else this.wave = 0;
      }
    }
    return true;
  }

  gainXp(x: number): void {
    const s = this.s;
    s.xp += x;
    let need = xpNeed(s.lvl);
    while (s.xp >= need) {
      s.xp -= need;
      s.lvl++;
      s.insight++;
      this.events.push({ k: 'level', lvl: s.lvl });
      need = xpNeed(s.lvl);
    }
  }

  private spawn(st: Stats): void {
    const s = this.s;
    const reg = REGIONS[regionOf(s.stage)];
    const boss = this.wave >= WAVES;
    const lord = boss && isRegionBoss(s.stage);
    const open = reg.pool.filter((id) => {
      const el = SP[id].el;
      return el === 'hollow' || s.best >= WARD_STAGE[el];
    });
    const species = lord ? reg.boss : open[Math.floor(this.rnd() * open.length)];
    const max = enemyHp(s.stage) * (boss ? bossMult(s.stage) : 0.85 + this.rnd() * 0.3);
    this.enemy = {
      species, el: SP[species].el, max, hp: max, boss, lord, born: this.t,
      name: lord ? reg.bossName : boss ? `${SP[species].name} Guardian` : `Wild ${SP[species].name}`,
      form: lord ? 2 : boss ? 1 : nightOf(s.stage) > 0 ? 1 : 0,
    };
    if (boss) this.bossT = st.bossTime + (lord ? 10 : 0);
    this.nextCast = Math.max(this.nextCast, this.beatN + 1);
    this.events.push({ k: 'spawn' });
  }

  private onBeat(): void {
    const e = this.enemy;
    if (!e || this.beatN < this.nextCast) return;
    const s = this.s;
    const stage = s.stage;
    const wards = this.wards().filter((w) => stage >= WARD_STAGE[w] || w === e.el);
    const own = e.el !== 'hollow' && wards.includes(e.el) ? e.el : null;
    const pick = (): Ward => (own && this.rnd() < 0.55 ? own : wards[Math.floor(this.rnd() * wards.length)]);
    const flight = stage < 15 ? 3 : 2;
    const cast = (delay: number): void => {
      const el = pick();
      const others = wards.filter((w) => w !== el);
      const fake = stage >= 18 && others.length > 0 && this.rnd() < (e.boss ? 0.22 : 0.1) ? others[Math.floor(this.rnd() * others.length)] : null;
      const born = (this.beatN + delay) * BEAT;
      this.attacks.push({ id: this.id++, el, fake, born, land: born + flight * BEAT, mark: 'fly', markT: 0 });
      this.events.push({ k: 'cast', el });
    };
    cast(0);
    let gap = stage < 3 ? 4 : stage < 10 ? 3 : 2;
    if (e.boss) gap = Math.max(stage < 6 ? 3 : 2, gap - 1);
    if (stage >= 8 && this.rnd() < (e.boss ? 0.35 : 0.15)) {
      cast(1);
      gap++;
    }
    this.nextCast = this.beatN + gap;
  }

  private landAttacks(st: Stats): void {
    for (const a of this.attacks) {
      if (a.mark !== 'fly' || this.t <= a.land + GOOD) continue;
      if (this.rnd() < st.auto) {
        this.settle(a, 'auto');
        continue;
      }
      this.settle(a, 'miss');
      if (this.idle < 6) {
        this.combo = Math.floor(this.combo * st.keep);
        if (this.enemy?.boss) this.bossT -= 1;
      }
    }
    this.attacks = this.attacks.filter((a) => a.mark === 'fly' || this.t - a.markT < 0.35);
  }

  private settle(a: Attack, mark: Mark): void {
    a.mark = mark;
    a.markT = this.t;
    this.events.push({ k: 'mark', mark, el: a.el, combo: this.combo });
  }

  /** The player taps a ward. `lag` lets the caller correct for input delay in seconds. */
  flick(el: Ward, st: Stats, award: (e: number) => void, lag = 0): Mark | 'early' | null {
    this.idle = 0;
    this.s.stats.flicks++;
    const now = this.t - lag;
    let hit: Attack | null = null;
    for (const a of this.attacks) {
      if (a.mark !== 'fly' || a.el !== el || Math.abs(a.land - now) > GOOD) continue;
      if (!hit || a.land < hit.land) hit = a;
    }
    if (!hit) {
      // Pressing with nothing to block costs a little rhythm, so mashing every button never pays.
      if (this.attacks.some((a) => a.mark === 'fly')) {
        this.combo = Math.floor(this.combo * 0.8);
        this.events.push({ k: 'early' });
        return 'early';
      }
      return null;
    }
    const perfect = Math.abs(hit.land - now) <= PERFECT;
    this.combo += perfect ? 2 : 1;
    this.combo = Math.min(this.combo, st.comboCap);
    this.comboRest = 0;
    this.s.stats.bestCombo = Math.max(this.s.stats.bestCombo, this.combo);
    if (this.surgeT <= 0) this.charge = Math.min(100, this.charge + (perfect ? 6 : 2.5) * st.surgeGain);
    if (perfect) this.s.stats.perfects++;
    this.settle(hit, perfect ? 'perfect' : 'good');
    const times = perfect && this.rnd() < st.double ? 2 : 1;
    for (let i = 0; i < times && this.enemy; i++) {
      const dmg = st.teamDps * (perfect ? 1.6 : 0.5) * st.counter * this.power(st) * (this.enemy.boss ? st.boss : 1);
      this.events.push({ k: 'counter', dmg });
      this.hurt(dmg, st, award);
    }
    return perfect ? 'perfect' : 'good';
  }

  surge(st: Stats): boolean {
    if (this.charge < 100 || this.surgeT > 0) return false;
    this.charge = 0;
    this.surgeT = st.surgeDur;
    this.s.stats.surges++;
    this.events.push({ k: 'surge', on: true });
    return true;
  }
}
