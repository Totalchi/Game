import { describe, expect, it } from 'vitest';
import { fresh, encode } from '../src/core/state';
import { MARKS, note, pack, unpack, visit, type Report } from '../src/core/journey';
import { bellIn, device, diaryCode, freshLink, mayAsk, newId, readLink } from '../src/core/link';
import { drop, stats } from '../src/core/stats';
import { putOut, prints, follow, mood } from '../src/core/gate';
import { DAY, LIMIT, idOf, mayRing, quiet, subOf } from '../server/src/check';

const HOUR = 36e5;
describe('talking to the server', () => {
  it('starts without a yes, and only believes a whole one', () => {
    expect(readLink(null)).toEqual(freshLink());
    for (const bad of ['', '{', '[]', '"yes"', '{"count":"yes"}', '{"count":"yes","id":"x"}', '{"count":1,"id":{},"bell":"yes"}']) expect(readLink(bad)).toEqual(freshLink());
    const id = newId();
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(readLink(JSON.stringify({ count: 'yes', id, bell: true }))).toEqual({ count: 'yes', id, bell: true });
    expect(readLink('{"count":"no","id":""}').count).toBe('no');
  });
  it('asks once, after stage 2', () => {
    const s = fresh(0), l = freshLink();
    expect(mayAsk(s, l)).toBe(false);
    s.best = 2;
    expect(mayAsk(s, l)).toBe(true);
    for (const count of ['yes', 'no'] as const) expect(mayAsk(s, { ...l, count })).toBe(false);
  });
  it('sends a diary without words, exact sizes or a date', () => {
    const s = fresh(1.7e12); visit(s, 1.7e12); s.best = 3; note(s, 60, 'road');
    const [r] = unpack(diaryCode(s, device(390, 844, true, true)));
    expect([r.text, r.mood, r.why, r.screen, r.best]).toEqual(['', 0, -1, 'phone, home screen', 3]);
    expect(JSON.stringify(r)).not.toContain('17000');
    expect([device(1400, 900, false, false), device(820, 1180, true, false)]).toEqual(['computer', 'tablet']);
  });
  it('fits in one letter, however long somebody has played and written', () => {
    const s = fresh(0); s.best = 200;
    for (let i = 0; i < 90; i++) { visit(s, i * 9e7); note(s, 5000.5, 'a fight: a name that is much longer than it should be'); }
    s.log.at = s.log.at.map((_, i) => 1e6 + i); for (const m of MARKS) s.log.marks[m.id] = 1e6;
    const r = unpack(diaryCode(s, 'phone'))[0];
    expect(JSON.stringify({ id: newId(), code: diaryCode(s, 'phone') }).length).toBeLessThan(LIMIT);
    expect(JSON.stringify({ code: pack({ ...r, mood: 5, why: 1, text: '语'.repeat(500) }) }).length).toBeLessThan(LIMIT);
  });
  it('keeps the yes out of the save code', () => { expect(atobAll(encode(fresh(0)))).not.toMatch(/"count"|"bell"/); });
  it('knows when the bowl is empty', () => {
    const s = fresh(0); s.best = 5;
    expect(bellIn(s)).toBeNull();
    prints(s); follow(s, 0); expect(bellIn(s)).toBeNull();
    putOut(s, mood(s.gate).menu[0]); expect(bellIn(s)).toBe(600);
    s.gate.guest!.left = 0; expect(bellIn(s)).toBeNull();
  });
});
const atobAll = (code: string): string => { try { return atob(code.replace(/^[A-Z0-9]+\./, '').replace(/-/g, '+').replace(/_/g, '/')); } catch { return code; } };

describe('the bell on the server', () => {
  it('is silent from ten to nine, on the clock of the player', () => {
    for (const tz of [-840, -330, -120, 0, 300, 720]) for (let h = 0; h < 48; h += 0.5) {
      const at = Date.UTC(2026, 11, 30) + h * HOUR, r = quiet(at, tz), mine = (t: number): number => new Date(t - tz * 6e4).getUTCHours();
      expect(r).toBeGreaterThanOrEqual(at); expect(r - at).toBeLessThanOrEqual(11 * HOUR);
      expect(mine(r)).toBeGreaterThanOrEqual(9); expect(mine(r)).toBeLessThan(22);
      if (mine(at) >= 9 && mine(at) < 22) expect(r).toBe(at);
    }
  });
  it('rings twice in a day at most', () => {
    expect([mayRing([], DAY * 9), mayRing([DAY * 8.5], DAY * 9), mayRing([DAY * 8.2, DAY * 8.5], DAY * 9), mayRing([DAY * 7, DAY * 8.5], DAY * 9)]).toEqual([true, true, false, true]);
  });
  it('only writes to services that belong to a browser', () => {
    const keys = { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) }, at = (endpoint: unknown): boolean => !!subOf({ endpoint, keys });
    for (const good of ['https://fcm.googleapis.com/fcm/send/a', 'https://web.push.apple.com/a', 'https://updates.push.services.mozilla.com/wpush/v2/a', 'https://db5p.notify.windows.com/w/?token=a']) expect(at(good)).toBe(true);
    for (const bad of [null, 7, '', 'x', 'http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.evil.example/', 'https://evilpush.apple.com.example/', 'https://xpush.apple.com/', 'https://localhost/', 'https://u:p@web.push.apple.com/', `https://web.push.apple.com/${'a'.repeat(1000)}`]) expect(at(bad)).toBe(false);
    for (const k of [undefined, {}, { ...keys, auth: 'short' }, { ...keys, p256dh: `${'A'.repeat(86)}!` }]) expect(subOf({ endpoint: 'https://web.push.apple.com/a', keys: k })).toBeNull();
    expect([idOf('f'.repeat(32)), idOf('F'.repeat(32)), idOf(["f"]), idOf("' OR 1")]).toEqual(['f'.repeat(32), null, null, null]);
  });
});

describe('the picture for the makers', () => {
  const who = (best: number, marks: string[], extra: Partial<Report> = {}): Report => ({ visits: [[0, 300, best, 0]], since: 0, at: [], marks: Object.fromEntries(marks.map((m, i) => [m, 60 * (i + 1)])), stuck: 1, place: 'road', best, play: 300, kinds: 3, screen: 'phone', mood: 0, why: -1, text: '', ...extra });
  it('points at the step where most people stop', () => {
    const far = ['win1', 'raise', 'build', 'rift', 'skill', 'win3', 'bowl', 'back', 'day2'], all = [...Array(6)].map(() => who(3, far.slice(0, 6))).concat([...Array(4)].map(() => who(9, far)));
    expect(drop(stats(all))).toEqual({ from: 'Cleared stage 3', to: 'Put out the first bowl', lost: 6, of: 10 });
  });
  it('says nothing about a handful of people, and nothing breaks on nobody', () => {
    expect(drop(stats([who(1, ['win1']), who(9, ['win1', 'raise'])]))).toBeNull();
    const none = stats([]);
    expect([none.n, none.best, none.first.min, drop(none)]).toEqual([0, 0, 0, null]);
  });
});
