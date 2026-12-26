import { describe, expect, it } from 'vitest';
import { heroUnits, seeded } from '../src/core/fight';
import { calc } from '../src/core/calc';
import { SP, SPECIES } from '../src/core/data';
import { cardOf, evenLevel, markOf, startDuel } from '../src/core/duel';
import { TWISTS, hardHands } from '../src/core/hard';
import * as L from '../src/core/letters';
import { PENS, PEN_IDS, PEN_PAY, answerPen, cardsOf, letterOf, unread } from '../src/core/pen';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { SKILLS, playFight } from './sim';

const NOW = 1.7e12;
const mark = (rounds: number, up = 3, hp = 80): L.Mark => ({ rounds, up, hp });
const TEAM: L.Card[] = [{ sp: 'ashling', skin: 'eclipse' }, { sp: 'drippet', skin: 'gild' }, { sp: 'thornhide', skin: 'own' }];
const letter = (over: Partial<L.Letter> = {}): L.Letter => ({ seed: 1234, rule: 'kin', team: TEAM, name: 'Anna', mark: mark(6), answer: null, ...over });
const owner = (rich: boolean): State => {
  const s = fresh(NOW);
  s.best = 40; s.team = ['ashling', 'drippet', 'thornhide'];
  for (const id of s.team) s.owned[id] = rich ? { ...own(90, true), star: 5, path: 1, bond: 400, mem: 3, charms: ['ember'], look: 'eclipse' } : own(3);
  return s;
};

describe('a letter as a link', () => {
  it('comes out as it went in, with an answer or without', () => {
    for (const l of [letter(), letter({ name: '' }), letter({ name: 'Zoë 李雷' }), letter({ answer: { name: 'Bo', team: TEAM.slice().reverse(), mark: mark(5, 2, 7) } })]) expect(L.read(L.write(l))).toEqual(l);
  });
  it('is found inside a whole message, whatever stands around it', () => {
    const link = `https://example.org/Game/${L.write(letter())}`;
    for (const t of [link, `Anna sent you a letter!\n${link}`, `${link}\n\nSent from my phone`, `(${link})`]) expect(L.read(t)?.name).toBe('Anna');
  });
  it('is refused when it is not whole or not a letter', () => {
    const t = L.write(letter());
    for (const x of ['', '#letter=', null, 5, {}, t.slice(0, -1), t.slice(0, 40), t.replace('W', 'X'), `${t}aaaa`, '#letter=' + 'a'.repeat(300), 'x'.repeat(5000)]) expect(L.read(x)).toBeNull();
  });
  it('lets nothing through that the game does not know', () => {
    const forge = (v: unknown): L.Letter | null => { const text = btoa(JSON.stringify(v)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); let x = 7; for (const c of text) x = (x * 31 + c.charCodeAt(0)) % 1296; return L.read(`#letter=${text}${x.toString(36).padStart(2, '0')}`); };
    const ok = [1, 9, 0, 'Bo', ['ashling', 'drippet:gild', 'zephyrkin'], [5, 3, 50]], swap = (i: number, v: unknown): unknown[] => ok.map((x, k) => (k === i ? v : x));
    expect(forge(ok)?.team[1].skin).toBe('gild');
    for (const bad of [swap(0, 2), swap(1, 0), swap(1, 1.5), swap(1, 1e12), swap(2, 99), swap(2, -1), swap(4, ['ashling', 'ashling', 'drippet']), swap(4, ['ashling', '__proto__', 'drippet']), swap(4, ['ashling', 'constructor', 'drippet']), swap(4, ['ashling']), swap(4, 'ashling'), swap(5, [0, 3, 50]), swap(5, [5, 4, 50]), swap(5, [5, 3, 500]), swap(5, [5, 3]), [...ok, 'Eve'], {}, null, 7]) expect(forge(bad)).toBeNull();
    expect(forge(swap(4, ['ashling:<b>', 'drippet:night', 'zephyrkin']))?.team.map((c) => c.skin)).toEqual(['own', 'own', 'own']);
    expect(forge(swap(3, '<img src=x onerror=alert(1)>'))?.name).not.toMatch(/[<>=()]/);
    expect(forge(swap(3, { a: 1 }))?.name).toBe('');
  });
});

describe('the box', () => {
  it('orders results: rounds, then standing, then health', () => {
    expect(L.better(mark(4, 1, 1), mark(5, 3, 100))).toBeGreaterThan(0);
    expect(L.better(mark(5, 3, 1), mark(5, 2, 100))).toBeGreaterThan(0);
    expect(L.better(mark(5, 3, 60), mark(5, 3, 50))).toBeGreaterThan(0);
    expect(L.better(mark(5), mark(5))).toBe(0);
  });
  it('keeps the best try only, and counts who won', () => {
    const p = L.freshPost(), got = L.receive(p, letter());
    expect(got.kind).toBe('new');
    expect(L.waiting(p)).toBe(1);
    const k = got.k!;
    expect(L.answerOf(p, k)).toBeNull();
    expect(L.tried(k, mark(7), TEAM)).toBe(true);
    expect(L.tally(p)).toEqual([{ name: 'Anna', won: 0, lost: 1 }]);
    expect(L.tried(k, mark(8), TEAM)).toBe(false);
    expect(L.tried(k, mark(5), TEAM)).toBe(true);
    expect(k.own).toEqual(mark(5));
    expect(L.tally(p)).toEqual([{ name: 'Anna', won: 1, lost: 0 }]);
    expect(L.receive(p, letter()).kind).toBe('known');
    expect(p.kept).toHaveLength(1);
  });
  it('brings an answer home, once per friend, and only the best of it', () => {
    const p = L.freshPost(), q = L.freshPost();
    p.sign = 'Anna'; q.sign = 'Bo';
    const k = L.post(p, 77, 'air', TEAM, mark(6)), out = L.read(L.write({ seed: k.seed, rule: k.rule, team: k.team, name: p.sign, mark: k.mark, answer: null }))!;
    const theirs = L.receive(q, out).k!;
    L.tried(theirs, mark(7), TEAM);
    expect(L.receive(p, L.read(L.write(L.answerOf(q, theirs)!))!).kind).toBe('answer');
    L.tried(theirs, mark(5), TEAM);
    L.receive(p, L.answerOf(q, theirs)!);
    L.receive(p, L.answerOf(q, theirs)!);
    expect(k.back).toEqual([{ name: 'Bo', mark: mark(5) }]);
    expect(L.tally(p)).toEqual([{ name: 'Bo', won: 0, lost: 1 }]);
    // Your own letter coming back is not a new one, and an answer to an unknown letter can still be read.
    expect(L.receive(p, out).kind).toBe('mine');
    expect(L.receive(L.freshPost(), L.answerOf(q, theirs)!)).toMatchObject({ kind: 'answer', k: null });
  });
  it('stays small, and throws away what is finished first', () => {
    const p = L.freshPost();
    L.receive(p, letter({ seed: 1 }));
    for (let i = 2; i < 40; i++) L.post(p, i, 'echo', TEAM, mark(5));
    expect(p.kept).toHaveLength(L.KEPT);
    expect(p.kept.some((k) => k.seed === 1)).toBe(true);
    for (let i = 100; i < 140; i++) L.receive(p, letter({ seed: i }));
    expect(p.kept).toHaveLength(L.KEPT);
    expect(p.kept[0].seed).toBe(139);
  });
  it('survives a save, a save code and a damaged save', () => {
    const s = owner(false), k = L.receive(s.post, letter()).k!;
    s.post.sign = 'Bo';
    L.tried(k, mark(5), TEAM);
    L.receive(s.post, letter({ seed: 5, answer: { name: 'Cy', team: TEAM, mark: mark(9) } }));
    L.post(s.post, 6, 'mend', TEAM, mark(4)).back.push({ name: 'Cy', mark: mark(9) });
    s.post.folk.rook = mark(6);
    expect(sanitize(JSON.parse(JSON.stringify(s)), NOW)!.post).toEqual(s.post);
    expect(decode(encode(s), NOW)!.post).toEqual(s.post);
    for (const bad of [null, 5, [], { kept: 'x' }, { kept: [null, 5, { seed: 1 }] }, { sign: {}, kept: [{ ...k, team: [{ sp: 'nobody', skin: 'own' }] }], folk: { rook: { rounds: -1 }, __proto__: mark(1) } }]) {
      const post = sanitize({ ...JSON.parse(JSON.stringify(s)), post: bad }, NOW)!.post;
      expect(post).toEqual(L.freshPost());
    }
    // Without the three it was done with, a result says nothing.
    expect(sanitize({ ...JSON.parse(JSON.stringify(s)), post: { kept: [{ ...k, with: null }] } }, NOW)!.post.kept[0].own).toBeNull();
  });
});

describe('an even fight', () => {
  it('leaves your own three as they are, and makes the others about as strong', () => {
    const team = ['ashling', 'drippet', 'thornhide'], stat = (us: { sp: string; lv: number; max: number; atk: number }[]): unknown => us.map((u) => [u.sp, u.lv, u.max, u.atk]);
    for (const rich of [true, false]) { const s = owner(rich), f = startDuel(s, team, TEAM, 'kin', 5); expect(stat(f.heroes)).toEqual(stat(heroUnits(s, calc(s).mods))); }
    expect(evenLevel(owner(true), team, TEAM, 'kin')).toBeGreaterThan(evenLevel(owner(false), team, TEAM, 'kin') + 20);
    // A choice nobody would make on the road is as fair as any other.
    const s = owner(true); s.owned.zephyrkin = own(2); expect(evenLevel(s, ['zephyrkin', 'ashling', 'drippet'], TEAM, 'kin')).toBeLessThan(evenLevel(s, team, TEAM, 'kin'));
  });
  it('is as hard for a beginner as for a collector', () => {
    const rate = (rich: boolean): number => TWISTS.reduce((a, t) => { const s = owner(rich), [perfect, good] = hardHands(SKILLS.mid.perfect, SKILLS.mid.good, [t.id]); let won = 0; for (let i = 0; i < 12; i++) { const f = startDuel(s, s.team, TEAM, t.id, i + 1); playFight(f, { perfect, good }, seeded(i)); if (f.phase === 'won') won++; } return a + won / 12; }, 0) / TWISTS.length;
    const a = rate(true), b = rate(false);
    expect(Math.min(a, b)).toBeGreaterThan(0.65); expect(Math.abs(a - b)).toBeLessThan(0.25);
  });
  it('shows everybody in their own clothes', () => {
    const s = owner(true), f = startDuel(s, s.team, TEAM, 'kin', 5);
    expect(f.foes.map((u) => [u.sp, u.skin, u.form])).toEqual([['ashling', 'eclipse', 2], ['drippet', 'gild', 2], ['thornhide', 'own', 2]]);
    expect(f.heroes[0].skin).toBe('eclipse');
    expect(cardOf(s, 'ashling')).toEqual({ sp: 'ashling', skin: 'eclipse' });
    expect(f.foes.some((u) => f.bindable(u))).toBe(false);
  });
  it('begins the same way for whoever opens the letter', () => {
    const a = startDuel(owner(true), ['ashling', 'drippet', 'thornhide'], TEAM, 'air', 99), b = startDuel(owner(false), ['ashling', 'drippet', 'thornhide'], TEAM, 'air', 99);
    expect(a.foes.map((u) => [u.sp, u.intent, u.fears])).toEqual(b.foes.map((u) => [u.sp, u.intent, u.fears]));
  });
  it('touches nothing of the save', () => {
    const s = owner(true), was = JSON.stringify(s), f = startDuel(s, s.team, TEAM, 'mend', 3);
    playFight(f, SKILLS.pro, seeded(1));
    expect(JSON.stringify(s)).toBe(was);
  });
  it('can be won with any rule, and better hands win more often', () => {
    const all = SPECIES.filter((x) => x.rarity === 'common' || x.rarity === 'rare').map((x) => x.id), s = fresh(NOW); for (const id of all) s.owned[id] = own(20);
    const rate = (k: 'new' | 'pro'): number[] => TWISTS.map((t) => {
      const r = seeded(8), pick = (): string[] => { const p = all.slice(); return [0, 1, 2].map(() => p.splice(Math.floor(r() * p.length), 1)[0]); }, [perfect, good] = hardHands(SKILLS[k].perfect, SKILLS[k].good, [t.id]);
      let won = 0;
      for (let i = 0; i < 40; i++) { const f = startDuel(s, pick(), pick().map((sp) => ({ sp, skin: 'own' as const })), t.id, i + 1); playFight(f, { perfect, good }, seeded(i)); if (f.phase === 'won') { won++; const m = markOf(f); expect(L.read(L.write(letter({ mark: m })))?.mark).toEqual(m); } }
      return won / 40;
    });
    const low = rate('new'), high = rate('pro');
    expect(Math.min(...low)).toBeGreaterThan(0.3);
    expect(Math.min(...high)).toBeGreaterThan(0.8);
    expect(high.reduce((a, b) => a + b)).toBeGreaterThan(low.reduce((a, b) => a + b) + 0.6);
  });
});

describe('letters from home', () => {
  it('has one for every rule, written by six people, about creatures that exist', () => {
    expect(new Set(PENS.map((p) => p.rule)).size).toBe(TWISTS.length);
    expect(new Set(PENS.map((p) => p.who)).size).toBe(PENS.length);
    expect(PENS.map((p) => p.at)).toEqual(PENS.map((p) => p.at).slice().sort((a, b) => a - b));
    for (const p of PENS) { for (const id of p.team) expect(SP[id]).toBeTruthy(); expect(L.read(L.write(letterOf(p)))).toEqual(letterOf(p)); expect(cardsOf(p)).toHaveLength(3); }
    expect(PEN_IDS).toHaveLength(6);
  });
  it('pays once for a win and once for doing better, never again', () => {
    const s = fresh(NOW), p = PENS[0], keys = s.keys, insight = s.insight;
    expect(unread(s.post, p.at - 1)).toHaveLength(0);
    expect(unread(s.post, p.at)).toEqual([p]);
    expect(answerPen(s, p, mark(p.mark.rounds + 2))).toEqual({ best: true, keys: PEN_PAY.keys, insight: 0 });
    expect(answerPen(s, p, mark(p.mark.rounds - 1))).toEqual({ best: true, keys: 0, insight: PEN_PAY.insight });
    expect(answerPen(s, p, mark(p.mark.rounds - 2))).toEqual({ best: true, keys: 0, insight: 0 });
    expect(answerPen(s, p, mark(p.mark.rounds + 3))).toEqual({ best: false, keys: 0, insight: 0 });
    expect([s.keys - keys, s.insight - insight]).toEqual([PEN_PAY.keys, PEN_PAY.insight]);
    expect(unread(s.post, p.at)).toHaveLength(0);
  });
});
