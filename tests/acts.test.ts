import { describe, expect, it } from 'vitest';
import * as A from '../src/core/actions';
import { ACTS, ACT_STORY, ACT_TALKS, AFTER, ASIDES, DECISIONS, LAST, NEEDS, actOf, beforeStair, decided, fifthOpen, stairOpen, undecided } from '../src/core/acts';
import { calc } from '../src/core/calc';
import { ECHO, FIRST, NIGHT2, REGIONS, SP, type Line, type Reply } from '../src/core/data';
import { seeded } from '../src/core/fight';
import { PAPERS, PAPER, paperAt, papersNear, papersOf } from '../src/core/papers';
import { BELOW, CHAPTERS, PARTS, STORY, VISION, chapterNow, missed, missedOf, partsOf, placeOf, reply, tellable } from '../src/core/saga';
import { decode, encode, fresh, own, sanitize, type State } from '../src/core/state';
import { TALKS, PEOPLE, peopleHere } from '../src/core/tale';

const NOW = 1_700_000_000_000;
const at = (best: number, ending = 0): State => { const s = fresh(NOW); s.best = best; s.stars = Array(best).fill(1); s.ending = ending; return s; };
const raw = (s: State): Record<string, unknown> => JSON.parse(JSON.stringify(s));

/** Hears a conversation the way the reader plays it, and answers with `pick`. Returns everything that was said. */
function hear(s: State, said: readonly Line[], pick: (r: readonly Reply[]) => Reply): string[] {
  const out: string[] = [];
  const go = (ls: readonly Line[]): void => { for (const l of tellable(s, ls)) { out.push(l.text); if (l.ask) { const r = pick(l.ask); reply(s, l.ask, r.id); go(r.then); } } };
  go(said);
  return out;
}
/** Somebody plays the whole story, from the first stage to the last question, and talks to everybody on the way. */
function journey(seed: number, last: number, want: Record<string, string> = {}): { s: State; heard: string[] } {
  const r = seeded(seed), s = at(0), heard: string[] = [], pick = (q: readonly Reply[]): Reply => q.find((x) => Object.values(want).includes(x.id)) ?? q[Math.floor(r() * q.length)];
  const tell = (k: string): void => { if (s.seen.includes(k)) return; s.seen.push(k); if (STORY[k]) heard.push(...hear(s, STORY[k], pick)); };
  const fire = (): void => { for (let n = 0; n < 60; n++) { const t = TALKS.find((x) => !s.seen.includes(x.id) && x.when(s) && peopleHere(s).some((p) => p.id === x.who)); if (!t) return; s.seen.push(t.id); heard.push(...hear(s, t.lines, pick)); } };
  for (const k of PARTS) {
    const p = placeOf(k);
    if (p > 120.38) break;
    while (s.best < Math.min(120, Math.floor(p))) { s.best++; const x = paperAt(s, s.best); if (x) s.seen.push(x.id); fire(); }
    if (k === 'x5') { s.ending = want.x5 ? Number(want.x5) : 1 + Math.floor(r() * 2); if (s.ending) tell(k); continue; }
    tell(k);
    if (k[0] === 'v') s.seen.push(k);
  }
  s.best = 120; if (!s.seen.includes('x12')) s.seen.push('x12');
  for (let st = 1; st <= 120; st++) for (let x = paperAt(s, st); x; x = paperAt(s, st)) s.seen.push(x.id);
  fire();
  for (const k of ['z0', 'z1', 'z2']) tell(k);
  if (last) { A.decide(s, last); if (s.last) { s.seen.push(LAST[last - 1].id); heard.push(...hear(s, LAST[last - 1].lines, pick)); fire(); } }
  return { s, heard };
}

describe('the five acts', () => {
  it('cover every chapter once, in order', () => {
    expect(ACTS.length).toBe(5);
    expect(ACTS[0].from).toBe(0);
    ACTS.forEach((a, i) => { if (i) expect(a.from).toBeGreaterThan(ACTS[i - 1].from); expect(actOf(a.from)).toBe(i); });
    expect(actOf(BELOW)).toBe(4);
    expect(new Set(CHAPTERS.map((c) => c.name)).size).toBe(CHAPTERS.length);
  });
  it('can be played from beginning to end in every way, without a hole or a leftover', () => {
    for (let k = 0; k < 160; k++) {
      const { s, heard } = journey(k + 1, 1 + (k % 4));
      expect(heard.every((x) => x.trim().length > 0 && !/\{|undefined|NaN/.test(x)), `journey ${k}`).toBe(true);
      expect(undecided(s)).toEqual([]);
      expect(missed(s)).toBe(0);
      expect(beforeStair(s)).toEqual([]);
      expect(papersOf(s).length + papersNear(s).length).toBeGreaterThan(PAPERS.length - 4);
      // Every line is only ever heard once: nothing repeats itself across scenes.
      const long = heard.filter((x) => x.length > 40);
      expect(long.filter((x, i) => long.indexOf(x) !== i), `journey ${k}`).toEqual([]);
    }
  });
  it('has no scene that falls silent, whatever was chosen before', () => {
    for (let k = 0; k < 60; k++) { const { s } = journey(k + 500, 0); for (const id of Object.keys(ACT_STORY)) expect(tellable(s, ACT_STORY[id]).length, id).toBeGreaterThan(1); }
  });
});

describe('what you decide for other people', () => {
  it('is asked where the book says, and every answer is written down', () => {
    for (const d of DECISIONS) {
      const said = d.at[0] === 's' ? STORY[d.at] : ACT_TALKS.find((x) => x.id === d.at)!.lines, asks = said.flatMap((l) => l.ask ?? []).map((r) => r.id).filter((x) => x.startsWith(d.q));
      expect(asks.sort(), d.q).toEqual(Object.keys(d.of).map((k) => d.q + k).sort());
    }
  });
  it('comes back later: every answer changes something that somebody says', () => {
    const later = [...Object.values(STORY), ...LAST.map((x) => x.lines)].flat().flatMap((l) => [l, ...(l.ask ?? []).flatMap((r) => r.then)]).flatMap((l) => (l.if ? [l.if] : []));
    for (const d of DECISIONS) for (const k of Object.keys(d.of)) {
      const id = d.q + k, base = at(119, 1), with_ = at(119, 1);
      base.seen = ['s97']; with_.seen = ['s97', id];
      const talks = TALKS.some((t) => t.when(base) !== t.when(with_));
      expect(later.includes(id) || talks || NEEDS.some((n) => n.ok(with_) && !n.ok(base)), id).toBe(true);
    }
  });
  it('can still be answered by whoever closed the game in the middle of the question', () => {
    const s = at(50); s.seen = ['s38'];
    expect(undecided(s).map((d) => d.q)).toEqual(['q9']);
    s.seen.push('q9b');
    expect(undecided(s)).toEqual([]);
    expect(decided(s)).toEqual([{ name: 'A kite', text: 'You held on to the string.' }]);
  });
  it('never makes anybody stronger or weaker', () => {
    const a = at(119, 1), b = at(119, 1);
    b.seen = DECISIONS.flatMap((d) => Object.keys(d.of).map((k) => d.q + k));
    expect(calc(b)).toEqual(calc(a));
  });
});

describe('under the First Bell', () => {
  it('opens after the last boss of the second night, and not before', () => {
    const s = at(120, 1);
    expect(stairOpen(s)).toBe(false);
    s.seen.push('x12'); expect(stairOpen(s)).toBe(true);
    s.best = 119; expect(stairOpen(s)).toBe(false);
    s.best = 120; s.ending = 0; expect(stairOpen(s)).toBe(false);
  });
  it('gives each ending the same worth, once, and lets you decide again', () => {
    for (const n of [1, 2, 3]) {
      const s = at(120, 1); s.seen.push('x12');
      const keys = s.keys, wise = s.insight;
      expect(A.decide(s, n)).toBe(true);
      expect([s.last, s.keys - keys, s.insight - wise]).toEqual([n, 10, 15]);
      expect(A.decide(s, (n % 3) + 1)).toBe(false);
      expect([s.last, s.keys - keys, s.insight - wise]).toEqual([(n % 3) + 1, 10, 15]);
      expect(LAST[n - 1].perk.length).toBeGreaterThan(5);
    }
    const s = at(120, 1);
    expect(A.decide(s, 1)).toBe(false); expect(s.last).toBe(0);
    s.seen.push('x12');
    for (const n of [0, 5, -1, 1.5, NaN]) { A.decide(s, n); expect([0, 1, 2, 3, 4]).toContain(s.last); }
  });
  it('only shows the fifth beat to someone who understood, whatever they collected', () => {
    const s = at(120, 1); s.seen.push('x12', 'z2', ...PAPERS.map((x) => x.id).filter((x) => x !== 'd17'));
    expect(fifthOpen(s)).toBe(false);
    expect(A.decide(s, 4)).toBe(false); expect(s.last).toBe(0);
    s.seen.push('cm5', 'q10c', 'cd1', 'cl1', 'cf1', 'ck1', 's109');
    expect(fifthOpen(s)).toBe(false);
    s.seen.push('s61');
    expect(fifthOpen(s)).toBe(true);
    expect(A.decide(s, 4)).toBe(true); expect(s.last).toBe(4);
  });
  it('can be understood by everyone, whichever way they went', () => {
    // Nothing chosen earlier may close the door for good.
    for (const d of DECISIONS) for (const k of Object.keys(d.of)) for (const x5 of ['1', '2']) {
      const { s } = journey(77, 0, { [d.q]: d.q + k, x5 });
      expect(NEEDS.filter((n) => !n.ok(s)).map((n) => n.text), `${d.q}${k} ${x5}`).toEqual([]);
    }
  });
  it('is a fight against somebody who is not in the collection', () => {
    const s = at(120, 1);
    for (const id of ['ashling', 'drippet', 'zephyrkin']) s.owned[id] = own(100);
    s.team = ['ashling', 'drippet', 'zephyrkin'];
    const f = A.startFirst(s, calc(s), seeded(4));
    expect(f.judge?.name).toBe('Averil');
    expect(f.judge?.law).toBe('hand');
    expect(SP.firsthand).toBeTruthy();
    expect(sanitize({ ...raw(s), owned: { ...raw(s).owned as object, firsthand: { lv: 5, xp: 0 } } }, NOW)!.owned.firsthand).toBeUndefined();
  });
  it('says something in the middle of every boss fight', () => {
    for (const b of [...REGIONS.map((r) => r.boss), ...NIGHT2, ECHO, FIRST]) { expect(ASIDES[b.name], b.name).toBeTruthy(); for (const x of ASIDES[b.name]) expect(x.length, x).toBeLessThan(80); }
    expect(Object.keys(ASIDES).length).toBe(REGIONS.length + NIGHT2.length + 2);
  });
  it('shows one ending in the book, and who came of it by the fire', () => {
    for (const x of LAST) expect(AFTER[x.id].frames.length).toBeGreaterThan(2);
    const s = at(120, 1); s.seen.push('x12', 's99', 'z0'); s.last = 4;
    expect(chapterNow(s)).toBe(BELOW);
    s.seen.push('w1', 'w4');
    expect(partsOf(s, BELOW)).toEqual(['z0', 'w4']);
    const here = peopleHere(s).map((p) => p.id);
    for (const w of ['maud', 'lull', 'fray', 'ott', 'averil', 'wick']) expect(here).toContain(w);
    s.last = 1; expect(peopleHere(s).map((p) => p.id)).not.toContain('averil');
    expect(new Set(PEOPLE.map((p) => p.id)).size).toBe(PEOPLE.length);
  });
});

describe('papers', () => {
  it('can all be found on the road, each in one kind of place', () => {
    const { s } = journey(9, 0, { x5: '1' });
    s.folk.hale = { n: 4, from: 0, on: false };
    for (let st = 1; st <= 120; st++) for (let x = paperAt(s, st); x; x = paperAt(s, st)) s.seen.push(x.id);
    expect(papersOf(s).length).toBe(PAPERS.length);
    expect(new Set(PAPERS.map((x) => x.id)).size).toBe(PAPERS.length);
    for (const x of PAPERS) { expect(PAPER[x.id]).toBe(x); expect(x.hint.length).toBeGreaterThan(10); expect(x.lines.length).toBeGreaterThan(0); expect(x.lines.length).toBeLessThan(6); }
  });
  it('never point at a place you have not reached', () => {
    for (const best of [5, 15, 33, 62, 95]) { const s = at(best, best > 60 ? 1 : 0); for (const x of papersNear(s)) { let found = false; for (let st = 1; st <= best; st++) found ||= paperAt({ ...s, seen: [...s.seen, ...PAPERS.filter((y) => y !== x).map((y) => y.id)] }, st) === x; expect(found, `${x.id} at ${best}`).toBe(true); } }
  });
});

describe('saves from before the five acts', () => {
  it.each([[33, 0], [59, 0], [75, 1], [120, 2]])('at stage %i keep everything, and get the new scenes to hear when they like', (best, ending) => {
    for (const gv of [undefined, 1, 2]) {
      const s = at(best, ending);
      s.owned.ashling = own(30); s.essence = 4321;
      if (best >= 120) s.seen.push('x12');
      const old = raw(s); delete old.last; if (gv === undefined) delete old.gv; else old.gv = gv;
      const n = sanitize(old, NOW)!;
      expect([n.best, n.ending, n.last, n.essence, n.owned.ashling.lv]).toEqual([best, ending, 0, 4321, 30]);
      expect(missed(n)).toBeGreaterThan(4);
      expect(missedOf(n, 0).length).toBeGreaterThan(0);
      const before = calc(sanitize(raw(s), NOW)!);
      expect(calc(n)).toEqual(before);
      // Hearing them one by one empties the list.
      for (let k = 0; k < 200 && missed(n); k++) n.seen.push(CHAPTERS.map((_, c) => missedOf(n, c)[0]).find((x) => x)!);
      expect(missed(n)).toBe(0);
      expect(decode(encode(n), NOW)!.seen).toEqual(n.seen);
    }
  });
  it('do not believe an ending that cannot be', () => {
    const v = (last: unknown, best = 120, ending = 1): number => sanitize({ ...raw(at(best, ending)), last }, NOW)!.last;
    expect([v(3), v(4), v(3, 119), v(3, 120, 0), v(9), v(-1), v('2'), v(null), v(2.5), v({})].map((x) => x >= 0 && x <= 4 && Number.isInteger(x)).every(Boolean)).toBe(true);
    expect([v(3), v(3, 119), v(3, 120, 0), v(9)]).toEqual([3, 0, 0, 0]);
  });
  it('have room for everything there is to hear', () => {
    const { s } = journey(5, 4);
    expect(sanitize(raw(s), NOW)!.seen).toEqual(s.seen);
    expect(Object.keys(VISION).length).toBeGreaterThan(12);
    expect(encode(s).length).toBeLessThan(60000);
  });
});
