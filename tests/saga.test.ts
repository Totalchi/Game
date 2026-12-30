import { HOUSES } from '../src/core/homes';
import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { SP, STAR_COST, type Line, type Who } from '../src/core/data';
import { calc } from '../src/core/calc';
import { advise } from '../src/core/advice';
import { FOLK, HEARTS, asked, brewFights, closer, diceEvery, discount, endErrand, errandDone, errandHave, errandOf, hearts, newsOf, soul, takeErrand, voice, waiting } from '../src/core/folk';
import { GOALS, claimGoal, goalAt } from '../src/core/goals';
import { seeded } from '../src/core/fight';
import { CHAPTERS, NAME_MAX, PARTS, QUESTIONS, STORY, VISION, answered, catchUp, cleanName, cluesOf, partsOf, placeOf, reply, tellable } from '../src/core/saga';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { PEOPLE, TALKS, peopleHere } from '../src/core/tale';
import { ACT_STORY, AFTER, LAST } from '../src/core/acts';
import { PAPERS } from '../src/core/papers';

const NOW = 1_700_000_000_000;
const at = (best: number, ending = 0): State => { const s = fresh(NOW); s.best = best; s.stars = Array(best).fill(1); s.ending = ending; return s; };
const raw = (s: State): Record<string, unknown> => JSON.parse(JSON.stringify(s));
const flat = (ls: readonly Line[]): Line[] => ls.flatMap((x) => [x, ...(x.ask ?? []).flatMap((r) => flat(r.then))]);
const lines = [...Object.values(STORY), ...PAPERS.map((x) => x.lines), ...LAST.map((x) => x.lines)].flatMap(flat), replies = lines.flatMap((x) => x.ask ?? []);

describe('the story', () => {
  it('has a chapter for every place in both nights, with enough to tell and never at a boss stage', () => {
    expect(CHAPTERS.length).toBe(13);
    for (let c = 0; c < 12; c++) {
      for (const k of [`r${c}`, `b${c}`]) expect(STORY[k]?.length, k).toBeGreaterThan(0);
      expect(PARTS.filter((k) => placeOf(k) > c * 10 && placeOf(k) < c * 10 + 10 && k[0] === 's').length, `chapter ${c + 1}`).toBeGreaterThanOrEqual(2);
    }
    for (const k of PARTS.filter((x) => x[0] === 's')) { expect(Number(k.slice(1)) % 10, k).not.toBe(0); expect(Number(k.slice(1))).toBeLessThan(120); }
    for (const k of Object.keys(VISION)) { expect(k).toMatch(/^(o0|v([0-9]|1[01])|w[1-4])$/); expect(VISION[k].frames.length).toBeGreaterThan(2); }
  });
  it('keeps every line short enough to read on a small phone', () => {
    for (const x of lines) { expect(x.text.length, x.text).toBeGreaterThan(0); expect(x.text.length, x.text).toBeLessThanOrEqual(175); }
    for (const v of Object.values(VISION)) for (const f of v.frames) expect(f.text.length, f.text).toBeLessThanOrEqual(175);
    for (const r of replies) expect(r.say.length).toBeLessThanOrEqual(40);
    for (const x of lines) if (x.who === 'wraith') { expect(SP[x.sp!]).toBeTruthy(); expect(x.as).toBeTruthy(); }
  });
  it('remembers what you answered, once, and calls back to it', () => {
    expect(new Set(replies.map((x) => x.id)).size).toBe(replies.length);
    const known = new Set([...replies.map((x) => x.id), 'named', 'secret', 'held', 'home', 'away']);
    for (const x of lines) if (x.if) expect(known.has(x.if), x.if).toBe(true);
    const s = at(47), q = STORY.s47.find((x) => x.ask)!.ask!, n = tellable(s, STORY.b5).length;
    reply(s, q, 'q4b');
    expect(tellable(s, STORY.b5).length).toBe(n + 2);
    reply(s, q, 'q4a');
    expect(s.seen.filter((k) => k.startsWith('q4'))).toEqual(['q4a']);
    expect(tellable(s, STORY.b5).length).toBe(n);
  });
  it('can answer every question it raises, with clues that really are in the game', () => {
    const real = new Set([...Object.keys(STORY), ...Object.keys(VISION), ...TALKS.map((x) => x.id), ...PAPERS.map((x) => x.id)]);
    for (const x of QUESTIONS) { expect(real.has(x.key), x.key).toBe(true); for (const [k] of x.clues) expect(real.has(k), k).toBe(true); expect(x.clues.length).toBeGreaterThanOrEqual(3); }
    const s = at(0);
    expect(QUESTIONS.every((x) => !cluesOf(s, x).length && !answered(s, x))).toBe(true);
    s.seen = [...real];
    expect(QUESTIONS.every((x) => cluesOf(s, x).length === x.clues.length && answered(s, x))).toBe(true);
  });
  it('puts every part in exactly one chapter of the book', () => {
    const s = at(130, 1);
    s.seen = PARTS.slice(); s.last = 3;
    const all = CHAPTERS.flatMap((_, c) => partsOf(s, c));
    // Of the four endings the book only tells the one you chose.
    expect(all.length).toBe(PARTS.length - LAST.length + 1);
    expect(all).toContain('w3');
    expect(new Set(all).size).toBe(all.length);
    expect(all.map(placeOf)).toEqual(all.map(placeOf).sort((a, b) => a - b));
  });
  it('gives an older save the parts it walked past, and nothing from further on', () => {
    const old = raw(at(33)); delete old.gv; delete old.folk; delete old.name;
    const s = sanitize(old, NOW)!;
    for (const k of ['r0', 's6', 'v0', 's22', 'b2', 'v2', 'r3', 's33']) expect(s.seen, k).toContain(k);
    for (const k of ['s35', 'b3', 'v3', 'r4', 'x5', 'fire', 'x11']) expect(s.seen, k).not.toContain(k);
    const twice = sanitize(raw(s), NOW)!;
    expect(twice.seen).toEqual(s.seen);
    const late = at(125, 1); catchUp(late);
    expect(late.seen).toContain('x5');
    expect(late.seen).not.toContain('x11');
    // What was written later is not passed over in silence: it waits in the book.
    for (const k of [...Object.keys(ACT_STORY), ...Object.keys(AFTER)]) expect(late.seen, k).not.toContain(k);
    const none = raw(at(0)); delete none.gv;
    expect(sanitize(none, NOW)!.seen).toEqual([]);
  });
  it('treats a typed name as untrusted', () => {
    expect(cleanName('  Zoë   O’Hara ')).toBe('Zoë O’Hara');
    expect(cleanName('<img src=x onerror=alert(1)>')).not.toMatch(/[<>=()]/);
    expect(cleanName('x'.repeat(90)).length).toBe(NAME_MAX);
    for (const v of [null, 4, {}, '   ', '<<>>', '\u202e\u0000']) expect(cleanName(v)).toBe('');
    expect(sanitize({ ...raw(at(120, 1)), name: '<b>Kim</b>{name}' }, NOW)!.name).toBe('bKimbname');
    expect(sanitize({ ...raw(at(80, 1)), name: 'Kim' }, NOW)!.name).toBe('');
    const s = at(120, 1); s.name = 'Kim';
    expect(tellable(s, STORY.x11).some((x) => x.text.startsWith('Kim.'))).toBe(true);
    s.name = '';
    expect(tellable(s, STORY.x11).some((x) => x.text.includes('{name}'))).toBe(false);
    expect(tellable(s, STORY.x11).length).toBeGreaterThan(0);
  });
});

describe('what the people by the fire do', () => {
  const who = Object.keys(FOLK) as Who[];
  const done = (s: State, w: Who): void => { const x = errandOf(s, w)!; if (x.rel) { const i = FOLK[soul(w)]!.errands.indexOf(x); void i; for (const k of Object.keys(s.stats) as (keyof State['stats'])[]) s.stats[k] += x.need; } else { s.best = Math.max(s.best, x.need); s.week.top = 25; s.deep = 99; for (const p of ['forge', 'garden'] as const) s.base[s.base.findIndex((q) => !q || q.b === p)] = { b: p, lv: 10, left: 0, worker: null, bank: 0 }; for (const id of Object.keys(SP).slice(0, 12)) s.owned[id] = { ...own(5), mem: 3 }; } };
  it('is clear for everyone who can ever stand there', () => {
    for (const p of PEOPLE) { const f = FOLK[soul(p.id)]; expect(f, p.id).toBeTruthy(); expect(f!.use.length).toBeGreaterThan(10); expect(f!.use.length).toBeLessThan(60); }
    for (const w of who) { const e = FOLK[w]!.errands; expect([0, HEARTS]).toContain(e.length); e.forEach((x, i) => { if (i) expect(x.at).toBeGreaterThan(e[i - 1].at); expect(x.need).toBeGreaterThan(0); expect(x.text.length).toBeLessThan(48); }); }
  });
  it('asks only when the person is there and the task can be done by then', () => {
    for (const w of who) for (const x of FOLK[w]!.errands) { const s = at(x.at, x.at >= 60 ? 1 : 0); s.stats.bound = 1; s.seen.push('quill'); expect(peopleHere(s).some((p) => soul(p.id) === w), `${w} at ${x.at}`).toBe(true); }
  });
  it.each(who.filter((w) => FOLK[w]!.errands.length))('lets %s ask, thank and help more, four times', (w) => {
    const s = at(110, 1);
    if (HOUSES.includes(w)) s.homes[w] = 4;
    for (let i = 0; i < HEARTS; i++) {
      expect(newsOf(s, w) === 'ask' || newsOf(s, w) === 'talk').toBe(true);
      expect(endErrand(s, w)).toBeNull();
      expect(takeErrand(s, w)).toBe(true);
      expect(takeErrand(s, w)).toBe(false);
      if (errandOf(s, w)!.rel) expect(errandHave(s, w)).toBe(0);
      done(s, w);
      expect(errandDone(s, w)).toBe(true);
      expect(newsOf(s, w)).toBe('done');
      const same = decode(encode(s), NOW)!;
      expect(same.folk).toEqual(s.folk);
      const keys = s.keys, wise = s.insight, g = endErrand(s, w)!;
      expect(s.keys + s.insight).toBe(keys + wise + g.keys + g.insight);
      expect(g.keys + g.insight).toBeGreaterThan(0);
      expect(endErrand(s, w)).toBeNull();
      expect(hearts(s, w)).toBe(i + 1);
      for (const part of ['ask', 'done'] as const) for (const v of [w, w === 'wren' ? 'journal' : w === 'mourne' ? 'lantern' : w] as Who[]) { const said = voice(v, i, part); expect(said.length).toBeGreaterThan(0); expect(said[0].text.length).toBeGreaterThan(5); expect(said.every((x) => x.text.length <= 200)).toBe(true); }
    }
    expect(errandOf(s, w)).toBeNull();
    expect(asked(s, w)).toBe(false);
  });
  it('really changes what they say it changes', () => {
    const s = at(50), before = calc(s).mods;
    for (const w of who) if (FOLK[w]!.errands.length) s.folk[w] = { n: HEARTS, from: 0, on: false };
    const after = calc(s).mods, up = (k: keyof typeof before): number => Math.round(((after[k] ?? 0) - (before[k] ?? 0)) * 1000) / 1000;
    expect([up('perfect'), up('build'), up('patrol'), up('hp'), up('spirit')]).toEqual([0.08, 0.08, 4, 0.06, 0.12]);
    expect([brewFights(s), diceEvery(s), closer(s), discount(s)]).toEqual([18, 6, 3, 0.8]);
    expect(FOLK.wren!.perk(4)).toContain('8%'); expect(FOLK.rook!.perk(4)).toContain('8%'); expect(FOLK.bram!.perk(4)).toContain('4h'); expect(FOLK.hale!.perk(4)).toContain('6%');
    expect(FOLK.mourne!.perk(4)).toContain('12%'); expect(FOLK.ilse!.perk(4)).toContain('18'); expect(FOLK.jory!.perk(4)).toContain('6 wins'); expect(FOLK.pim!.perk(4)).toContain('3 per win'); expect(FOLK.quill!.perk(4)).toContain('20%');
    expect((calc(at(90)).mods.haste ?? 0) - (calc(at(80)).mods.haste ?? 0)).toBeCloseTo(0.1);
    expect(waiting(fresh(NOW))).toBe(0);
  });
  it('cannot be cheated with a broken save', () => {
    const s = sanitize({ ...raw(at(50)), folk: { rook: { n: 99, from: -5, on: true }, hale: 'x', ilse: { n: 2.7, from: NaN, on: 'yes' }, nobody: { n: 4 }, __proto__: { n: 4 } } }, NOW)!;
    expect(s.folk).toEqual({ rook: { n: HEARTS, from: 0, on: false }, ilse: { n: 2, from: 0, on: false } });
  });
  it('gives sound advice about the next fight', () => {
    const s = at(24);
    for (const [i, id] of ['ashling', 'drippet', 'sporeling', 'zephyrkin', 'thornhide', 'cindreaver'].entries()) s.owned[id] = own(20 + i);
    s.trips = [{ id: 'cindreaver', k: 0, left: 50 }];
    for (let q = 1; q < 130; q++) { const a = advise(s, calc(s), q); expect(a.team).toHaveLength(3); expect(new Set(a.team).size).toBe(3); expect(a.team).not.toContain('cindreaver'); }
    const a = advise(s, calc(s), 25);
    a.team.forEach((id, i) => A.setTeam(s, id, i, 3));
    expect(new Set(s.team)).toEqual(new Set(a.team));
  });
});

describe('copies and stars', () => {
  it('are met by everyone: the third rift brings a copy for the team, enough for the first star', () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = fresh(NOW), r = seeded(seed);
      s.keys = 3;
      expect(A.openRift(s, calc(s), r)!.isNew).toBe(true);
      expect(A.openRift(s, calc(s), r)!.isNew).toBe(true);
      const p = A.openRift(s, calc(s), r)!;
      expect(p.isNew).toBe(false);
      expect(s.team).toContain(p.id);
      expect(s.owned[p.id].copies).toBeGreaterThanOrEqual(STAR_COST[0]);
      expect(A.starUp(s, p.id)).toBe(true);
      expect(s.owned[p.id].star).toBe(1);
      expect(A.starUp(s, p.id)).toBe(false);
    }
  });
  it('have a goal, and older saves keep their place in the list', () => {
    const i = GOALS.findIndex((g) => /first star/.test(g.text)), k = GOALS.findIndex((g) => /favour/.test(g.text)), m = GOALS.findIndex((g) => /memory of the old days/.test(g.text));
    expect([i, k, m]).toEqual([15, 17, 21]);
    const old = GOALS.filter((_, q) => q !== i && q !== k && q !== m);
    for (const q of [0, 5, 14, 15, 16, 30, old.length - 1]) { const o = raw(at(20)); delete o.gv; o.goal = q; expect(goalAt(sanitize(o, NOW)!.goal).text).toBe(old[q].text); }
    // A save from just before the memories came.
    for (const q of [20, 21, 25]) { const o = raw(at(20)); o.gv = 1; o.goal = q; expect(goalAt(sanitize(o, NOW)!.goal).text).toBe(GOALS.filter((_, j) => j !== m)[q].text); }
    const o = raw(at(20)); o.goal = 20;
    expect(sanitize(o, NOW)!.goal).toBe(20);
    const s = at(20); s.goal = i;
    expect(claimGoal(s)).toBeNull();
    s.owned.ashling.copies = 1; A.starUp(s, 'ashling');
    expect(claimGoal(s)).not.toBeNull();
  });
});
