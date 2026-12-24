import { describe, expect, it } from 'vitest';
import { powerOf, skinOf } from '../src/core/calc';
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
