import * as T from '../src/ui/tunes';
import { BEDS } from '../src/core/beds';
import { MOON } from '../src/core/hard';
import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { calc } from '../src/core/calc';
import { SP } from '../src/core/data';
import { Fight, rehearse, seeded, spoils, type Grade } from '../src/core/fight';
import { LESSONS, TOURS, WHERE, YARD_PRIZE, learned, needsWhere, nextLesson, pass, type Happening, type Lesson } from '../src/core/lessons';
import { KEEP, LAMPS, LAMP_NAMES, OLD, OLD_DAYS, lampsLit, namesTold, scorched } from '../src/core/olddays';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { mute, voiceId } from '../src/core/voice';
import { SEAL, SEALS_PER_KEY, VOWS, VOW_MAX, seals, vowPay } from '../src/core/vows';
import { spoken } from '../tools/voice/lines';
import { SCORE } from '../src/ui/audio';

const names = (x: Record<string, unknown>): string[] => Object.keys(x).map((k) => k.split('/').pop()!);
const FILES = names(import.meta.glob('../public/voice/*.mp3', { query: '?url' })), SONGS = names(import.meta.glob('../public/music/*.mp3', { query: '?url' }));

const at = (best: number): State => { const s = fresh(0); s.best = best; s.stars = Array(best).fill(7); for (const id of ['ashling', 'drippet', 'sporeling']) s.owned[id] = own(40); s.team = ['ashling', 'drippet', 'sporeling']; return s; };

describe('the old days', () => {
  it('has one memory after every boss, with borrowed creatures that exist', () => {
    expect(OLD_DAYS.map((x) => x.at)).toEqual(Array.from({ length: 12 }, (_, i) => (i + 1) * 10));
    for (const x of OLD_DAYS) { for (const id of x.team) expect(SP[id], `${x.id} ${id}`).toBeTruthy(); expect(x.before.length).toBeGreaterThan(2); expect(x.after.length).toBeGreaterThan(1); }
    expect(new Set(OLD_DAYS.map((x) => x.keep.id)).size).toBe(12);
  });
  it('is the same fight for everybody, however strong they are', () => {
    for (const x of OLD_DAYS) { const f = A.startOld(x.id, seeded(3)); expect(f.heroes.map((h) => h.sp)).toEqual(x.team); expect(f.hold).toBe(x.hold ?? 0); }
  });
  it('can be won and can be lost', () => {
    for (const x of OLD_DAYS) { let good = 0, bad = 0; for (let i = 0; i < 30; i++) { const g = seeded(i * 91 + 5), h = seeded(i * 17 + 3); if (rehearse(A.startOld(x.id, g), g, 0.85, 0.12)) good++; if (rehearse(A.startOld(x.id, h), h, 0.02, 0.1)) bad++; } expect(good, `${x.id}, well played`).toBeGreaterThan(18); expect(bad, `${x.id}, badly played`).toBeLessThan(good); }
  });
  it('ends when you have held long enough', () => {
    const x = OLD_DAYS.find((q) => q.hold)!, f = A.startOld(x.id, seeded(1));
    for (const h of f.heroes) h.hp = h.max = 1e9;
    for (let n = 0; n < 40 && f.phase !== 'won'; n++) { f.endTurn(); for (let b = f.next(); b; b = f.next()) if (b !== 'quiet') for (let i = 0; i < b.hits.length; i++) f.land(i, 'good'); }
    expect(f.phase).toBe('won');
    expect(f.round).toBe(x.hold! + 1);
  });
  it('leaves a keepsake once, and you can carry one, or two after stage 90', () => {
    const s = at(30);
    expect(A.winOld(s, 'bread')).toBe(true);
    expect(A.winOld(s, 'bread')).toBe(false);
    A.winOld(s, 'pier');
    expect(s.keep).toEqual([OLD.bread.keep.id]);
    A.carry(s, OLD.pier.keep.id);
    expect(s.keep.length).toBe(1);
    s.best = 90;
    A.carry(s, OLD.bread.keep.id);
    expect(s.keep.length).toBe(2);
    A.carry(s, OLD.bread.keep.id);
    expect(s.keep).toEqual([OLD.pier.keep.id]);
  });
  it('never lets a save carry something it did not earn', () => {
    const s = at(30); A.winOld(s, 'bread');
    const t = sanitize({ ...JSON.parse(JSON.stringify(s)), keep: ['table', 'watch', '__proto__', OLD.bread.keep.id], old: ['bread', 'supper', 'nope'] }, 0)!;
    expect(t.old).toEqual(['bread']);
    expect(t.keep).toEqual([OLD.bread.keep.id]);
  });
  it('every keepsake but the last asks for something in return', () => {
    for (const k of Object.values(KEEP)) if (k.id !== 'table') expect(Object.entries(k.mods).some(([q, v]) => (v as number) < 0 || ['strict', 'opener', 'chorus', 'breath'].includes(q)), k.id).toBe(true);
  });
  it('lights a lamp for every star, and keeps the burned words burned', () => {
    expect(lampsLit(0)).toBe(0); expect(lampsLit(9999)).toBe(LAMPS); expect(namesTold(9999)).toBe(LAMP_NAMES.length); expect(namesTold(9)).toBe(0);
    expect(scorched('I am Osk.')).toBe('▒ ▒▒ ▒▒▒.');
  });
});

/** Goes through an exercise with loose timing, and without looking at what is asked. */
function doIt(x: Lesson, seed: number): number {
  const r = seeded(seed), f = x.build(r); let i = 0, n = 0;
  const g = (): Grade => { const v = r(); return v < 0.3 ? 'perfect' : v < 0.75 ? 'good' : 'miss'; };
  const told = (e: Happening): void => { const s = x.steps[i]; if (!s || !(s.when ? s.when(e, f) : e.k === 'ok') || ++n < (s.n ?? 1)) return; n = 0; x.steps[++i]?.set?.(f); };
  const flush = (): void => { for (const e of f.take()) told(e); };
  x.steps[0].set?.(f);
  for (let round = 0, k = 0; i < x.steps.length && k < 500; k++) {
    if (!x.steps[i].when) told({ k: 'ok' });
    if (f.phase !== 'player') { const b = f.next(); if (b && b !== 'quiet') for (let j = 0; j < b.hits.length && f.blow === b; j++) { const z = g(); f.land(j, z); told({ k: 'grade', g: z, mine: false }); flush(); } flush(); continue; }
    if (round !== f.round) { round = f.round; told({ k: 'turn' }); }
    told({ k: 'law' });
    const y = f.foes.find((u) => f.bindable(u));
    if (y) { f.bind(y, [g(), g(), g()]); flush(); if (!f.up.length) return i >= x.steps.length ? f.round : -1; continue; }
    const can = f.heroes.flatMap((h) => [0, 1, 2, 3].filter((q) => f.canUse(h, q)).map((q) => [h, q] as const));
    if (!can.length || r() < 0.12) { told({ k: 'over', rest: f.live.filter((u) => !u.acted).length }); f.endTurn(); flush(); continue; }
    const [h, q] = can[Math.floor(r() * can.length)], c = f.begin(h, q, f.up[0]);
    told({ k: 'use', u: h, i: q });
    for (let j = 0; j < c; j++) { const z = g(); f.strike(z); told({ k: 'grade', g: z, mine: true }); flush(); }
  }
  return i >= x.steps.length ? f.round : -1;
}
describe('Wren’s yard', () => {
  it('has ten exercises that everybody can finish, and where nobody falls', () => {
    expect(LESSONS.length).toBe(10);
    for (const x of LESSONS) for (let i = 1; i < 25; i++) expect(doIt(x, i * 7919), `${x.id} ${i}`).toBeGreaterThan(0);
    const f = LESSONS[1].build(seeded(2));
    for (let n = 0; n < 25; n++) { f.endTurn(); for (let b = f.next(); b; b = f.next()) if (b !== 'quiet') for (let i = 0; i < b.hits.length; i++) f.land(i, 'miss'); expect(f.phase).toBe('player'); expect(f.live.length).toBe(f.heroes.length); }
  });
  it('offers what fits where you are, and pays once for all ten', () => {
    const s = at(1), keys = s.keys, insight = s.insight;
    expect(nextLesson(s)!.id).toBe('strike');
    s.seen.push('ystrike', 'yblock', 'yfocus');
    expect(nextLesson(s)).toBeNull();
    s.best = 2;
    expect(nextLesson(s)!.id).toBe('weak');
    s.seen = s.seen.filter((k) => !k.startsWith('y'));
    LESSONS.forEach((x, i) => expect(pass(s, x.id)).toBe(i === 9));
    for (const x of LESSONS) expect(pass(s, x.id)).toBe(false);
    expect([s.keys - keys, s.insight - insight, learned(s)]).toEqual([YARD_PRIZE.keys, YARD_PRIZE.insight, 10]);
  });
  it('says things short enough to read during a fight', () => {
    for (const x of LESSONS) for (const p of x.steps) expect(p.say.length, p.say).toBeLessThan(112);
    for (const t of Object.values(TOURS)) for (const p of t) expect(p.text.length, p.title).toBeLessThan(170);
  });
  it('says once where the tutorial is, also to players from before', () => {
    expect(needsWhere(at(0))).toBe(false);
    for (const best of [1, 60]) { const s = at(best); expect(needsWhere(s)).toBe(true); s.seen.push('where'); expect(needsWhere(sanitize(JSON.parse(JSON.stringify(s)), 0)!)).toBe(false); }
    expect(WHERE.text.length).toBeLessThan(170);
  });
});

describe('vows', () => {
  const f = (vow: State['vow'], best = 20): Fight => { const s = at(best); s.vow = vow; return A.startStage(s, calc(s), best + 1, seeded(4)); };
  it('do what they say', () => {
    const a = f([]), b = f(['open', 'long', 'wary']), c = f(['dry', 'breath']);
    expect(b.foes[0].atk / a.foes[0].atk).toBeCloseTo(1.25);
    expect(b.foes[0].max / a.foes[0].max).toBeCloseTo(1.3);
    expect(b.foes[0].guardMax).toBe(Math.ceil((a.foes[0].guardMax * 4) / 3));
    expect(c.focus).toBe(a.focus - 1);
    expect(c.flasks).toBe(0);
  });
  it('pay for the risk, leave a seal, and never go together with Auto', () => {
    const s = at(20), st = calc(s); s.vow = ['open', 'long', 'wary'];
    expect(A.mayAuto(s, 5)).toBe(false);
    const x = f(['open', 'long', 'wary']), y = f([]);
    expect(spoils(x) / spoils(y)).toBeCloseTo(vowPay(['open', 'long', 'wary']));
    x.phase = 'won';
    // The moons are already there, so that only the seals count.
    s.stars = s.stars.map((n) => n | MOON);
    let keys = 0;
    for (let i = 1; i <= SEALS_PER_KEY; i++) keys += A.winStage(s, st, x, i, seeded(i)).loot.keys;
    expect(keys).toBe(1);
    expect(seals(s.stars)).toBe(SEALS_PER_KEY);
    expect(A.winStage(s, st, x, 1, seeded(1)).loot.keys).toBe(0);
    expect(A.totalStars(s)).toBe(60);
    expect(s.stars[0] & SEAL).toBe(SEAL);
    // Seals from the gate count along: after four of those the first stage gives the key.
    const g = at(20); g.stars = g.stars.map((n) => n | MOON); g.sealed = SEALS_PER_KEY - 1;
    expect(A.winStage(g, st, x, 1, seeded(1)).loot.keys).toBe(1);
  });
  it('can be three at most, and survive a save code', () => {
    const s = at(20);
    for (const v of VOWS) A.swear(s, v.id);
    expect(s.vow.length).toBe(VOW_MAX);
    s.stars[3] |= SEAL;
    const t = decode(encode(s), 0)!;
    expect(t.vow).toEqual(s.vow);
    expect(seals(t.stars)).toBe(1);
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), vow: ['nope', 'open', 'open', 4] }, 0)!.vow).toEqual(['open']);
    A.swear(s, s.vow[0]);
    expect(s.vow.length).toBe(VOW_MAX - 1);
  });
});

describe('voices', () => {
  it('every line has its own file, and nothing is left over', () => {
    const lines = spoken(), files = FILES;
    expect(lines.length).toBeGreaterThan(1200);
    const want = new Set(lines.map((l) => `${l.id}.mp3`)), have = new Set(files);
    expect(lines.filter((l) => !have.has(`${l.id}.mp3`)).map((l) => `${l.who}: ${l.text}`).slice(0, 5)).toEqual([]);
    expect(files.filter((x) => !want.has(x)).slice(0, 5)).toEqual([]);
  });
  it('gives the same line the same name, and stays quiet where it should', () => {
    expect(voiceId('wren', 'Hello.')).toBe(voiceId('wren', 'Hello.'));
    expect(voiceId('wren', 'Hello.')).not.toBe(voiceId('hale', 'Hello.'));
    expect(mute('…')).toBe(true); expect(mute('Hello, {name}.')).toBe(true); expect(mute('Hello.')).toBe(false);
  });
  it('has all the music the game asks for', () => {
    for (const id of ['cinder', 'reach', 'rot', 'span', 'pyre', 'hollow']) for (const x of ['', '_f']) expect(SONGS).toContain(`${id}${x}.mp3`);
    for (const m of ['home', 'home1', 'home2', 'last1', 'last2', 'last3', 'last4', 'below', 'keepers', 'choir', 'unbound', 'archive', 'memory', 'story', 'boss', 'night']) expect(SONGS).toContain(`${m}.mp3`);
    expect(SONGS.map((f) => f.slice(0, -4).replace('_f', '')).filter((n) => !SCORE[n])).toEqual([]);
    const spots = [0, 1, 2, 3, 4, 5, 6, 9, 12].flatMap((k) => [T.road(k), T.fight(k, k * 10 + 1, false), T.fight(k, k * 10 + 5, false), T.fight(k, k * 10 + 10, true)]).concat(T.memory, T.home('home'));
    for (const n of new Set([...spots.flatMap((x) => x.list), ...Object.values(BEDS)])) expect(SONGS).toContain(`${n}.mp3`);
  });
  it('never opens two fights in a row with the same tune, and lets a calm tune go after one round', () => {
    const dj = new T.Dj(() => 0), none = (): null => null, f = T.fight(0, 3, false), r = T.road(0);
    let last = '';
    for (let i = 0; i < 12; i++) {
      const s = dj.now(f, none, i).song; expect(s).not.toBe(last); last = s;
      expect(dj.now(f, (n) => (n === s ? 1.5 : null), i).song).toBe(s);
      dj.now(r, none, i);
    }
    const a = dj.now(r, none, 100).song;
    expect(dj.now(r, (n) => (n === a ? 0.9 : null), 101)).toEqual({ song: a, from: -1 });
    expect(dj.now(r, (n) => (n === a ? 1 : null), 102).song).toBe('');
    expect(dj.now(r, none, 104).song).toBe('');
    const b = dj.now(r, none, 108); expect(b.song).not.toBe(a); expect(b.from).toBe(0);
    // While the next song is still being fetched the old one goes on, and that does not count.
    expect(dj.now(r, (n) => (n === a ? 3 : null), 109).song).toBe(b.song);
  });
  it('lays the right music under a conversation', () => {
    const ids = new Set(spoken().map((l) => l.id));
    expect(Object.keys(BEDS).filter((id) => !ids.has(id))).toEqual([]);
    expect(T.bedOf([])).toBe('story');
  });
});

describe('sound settings', () => {
  it('come from the old switches and stay between 0 and 1', () => {
    const s = at(5), raw = JSON.parse(JSON.stringify(s));
    expect(sanitize({ ...raw, set: { music: 9, sfx: -4, voice: 'loud', text: 77 } }, 0)!.set).toEqual({ music: 1, sfx: 0, voice: 1, text: 2 });
    delete raw.set;
    expect(sanitize({ ...raw, opts: { music: false, sfx: true } }, 0)!.set.music).toBe(0);
  });
});

