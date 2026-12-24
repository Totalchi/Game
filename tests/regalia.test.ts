import { describe, expect, it } from 'vitest';
import { winStage } from '../src/core/actions';
import { calc, powerOf, skinOf } from '../src/core/calc';
import { Fight, heroUnits, rehearse, seeded, stageWaves } from '../src/core/fight';
import { SP, SPECIES } from '../src/core/data';
import { canWear, dress, isRegalia, REGALIA } from '../src/core/regalia';
import { decode, encode, fresh, own, sanitize } from '../src/core/state';

const NOW = 1_700_000_000_000;
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const start = () => { const s = fresh(NOW); s.owned.ashling = own(20); s.owned.drippet = own(5); return s; };

describe('regalia', () => {
  it('has eight sets, some of which can be earned', () => {
    expect(new Set(REGALIA.map((r) => r.id)).size).toBe(8);
    expect(REGALIA.filter((r) => r.earn).length).toBeGreaterThanOrEqual(2);
  });
  it('dresses only creatures you own, in sets you may wear', () => {
    const s = start();
    expect(dress(s, 'ashling', 'seraph')).toBe(true);
    expect(skinOf(s.owned.ashling)).toBe('seraph');
    expect(dress(s, 'cindertail', 'seraph')).toBe(false);
    expect(dress(s, 'ashling', 'nonsense')).toBe(false);
    expect(dress(s, 'ashling', '__proto__')).toBe(false);
    expect(dress(s, 'ashling', 'winter')).toBe(false);
    expect(s.owned.ashling.look).toBe('seraph');
    s.best = 120;
    expect(dress(s, 'ashling', 'winter')).toBe(true);
    expect(dress(s, 'ashling', null)).toBe(true);
    expect(skinOf(s.owned.ashling)).toBe('own');
  });
  it('is earned with memories', () => {
    const s = start();
    expect(canWear(s, 'springs')).toBe(false);
    SPECIES.slice(0, 9).forEach((x) => { s.owned[x.id] = { ...own(20), mem: 3 }; });
    expect(canWear(s, 'springs')).toBe(true);
  });
  it('never makes a creature stronger', () => {
    for (const r of REGALIA) {
      const s = start(), before = powerOf(s, 'ashling', {});
      s.best = 120;
      s.owned.ashling.look = r.id;
      expect(powerOf(s, 'ashling', {})).toBe(before);
    }
  });
  it('changes nothing at all in a fight: the same fight, dressed and undressed, ends the same to the last point of health', () => {
    const play = (look: string | null): string => {
      const s = fresh(NOW);
      s.best = 120; s.team = ['ashling', 'drippet', 'sporeling'];
      for (const id of s.team) { s.owned[id] = { ...own(24), mem: 3 }; }
      SPECIES.slice(0, 12).forEach((x) => { s.owned[x.id] ??= { ...own(20), mem: 3 }; });
      if (look) for (const id of s.team) expect(dress(s, id, look)).toBe(true);
      const out: unknown[] = [];
      for (const stage of [9, 14, 20]) {
        const r = seeded(stage), f = new Fight({ heroes: heroUnits(s, calc(s).mods), waves: stageWaves(stage), flasks: 1, rnd: r });
        out.push(rehearse(f, r), f.round, f.counts, f.log, f.heroes.map((h) => [h.hp, h.max, h.atk]), winStage(s, calc(s), f, stage, seeded(5)));
      }
      return JSON.stringify(out);
    };
    const plain = play(null);
    for (const r of REGALIA) expect(play(r.id)).toBe(plain);
  });
  it('survives saving, and drops what was not earned or does not exist', () => {
    const s = start();
    dress(s, 'ashling', 'molten');
    expect(decode(encode(s), NOW)!.owned.ashling.look).toBe('molten');
    for (const look of ['winter', 'springs', '__proto__', 'constructor', 7, {}, ['molten'], null, '']) {
      const bad = copy(s) as unknown as { owned: Record<string, { look: unknown }> };
      bad.owned.ashling.look = look;
      const out = sanitize(bad, NOW)!;
      expect(out.owned.ashling.look).toBeUndefined();
      expect(out.owned.ashling.lv).toBe(20);
    }
  });
  it('keeps the Gilded one underneath', () => {
    const s = start();
    s.owned.ashling.shiny = true;
    dress(s, 'ashling', 'rose');
    dress(s, 'ashling', null);
    expect(skinOf(s.owned.ashling)).toBe('gild');
    expect(isRegalia('gild')).toBe(false);
    expect(SP.ashling).toBeTruthy();
  });
});
