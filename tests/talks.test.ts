import { beforeAll, describe, expect, it } from 'vitest';
import { SP, type Line } from '../src/core/data';
import { OLD_DAYS } from '../src/core/olddays';
import { STORY } from '../src/core/saga';
import { fresh } from '../src/core/state';
import type { Scene } from '../src/ui/film/scenes';
import type { Stage as Place } from '../src/ui/film/stage';
import type { Room } from '../src/ui/film/talks';
import { SIZES, page } from './canvas';

/** What the words leave free on each of these screens, in dots, as measured in the game: under a short text, under a long one, and beside three answers. */
const ROOMS: Record<string, { short: Room; long: Room; asks: Room; board: number }> = {
  'a phone held upright': { short: { feet: 211, ask: null, right: 57 }, long: { feet: 186, ask: null, right: 57 }, asks: { feet: 186, ask: [69, 189], right: 57 }, board: 235 },
  'a phone on its side': { short: { feet: 71, ask: null, right: 81 }, long: { feet: 61, ask: null, right: 81 }, asks: { feet: 61, ask: [148, 22], right: 81 }, board: 65 },
  'a pc': { short: { feet: 111, ask: null, right: 96 }, long: { feet: 110, ask: null, right: 96 }, asks: { feet: 110, ask: [136, 75], right: 96 }, board: 113 },
  'a small phone': { short: { feet: 220, ask: null, right: 60 }, long: { feet: 145, ask: null, right: 60 }, asks: { feet: 145, ask: [73, 161], right: 60 }, board: 195 },
  'a low window on a pc': { short: { feet: 78, ask: null, right: 84 }, long: { feet: 76, ask: null, right: 84 }, asks: { feet: 76, ask: [120, 42], right: 84 }, board: 80 },
};
let M: typeof import('../src/ui/film/scenes') & typeof import('../src/ui/film/sets') & typeof import('../src/ui/film/talks') & typeof import('../src/ui/film/puppet'), Stage: new () => Place;
const KEYS = [...Object.keys(STORY), 'last1', 'last2', 'last3', 'last4', 'end1', 'end2', 'echo0', 'echo1', ...OLD_DAYS.flatMap((x) => [`${x.id}0`, `${x.id}1`])];
beforeAll(async () => {
  page();
  M = { ...(await import('../src/ui/film/scenes')), ...(await import('../src/ui/film/sets')), ...(await import('../src/ui/film/talks')), ...(await import('../src/ui/film/puppet')) };
  Stage = (await import('../src/ui/film/stage')).Stage;
});
/** Every way through a conversation: with the first answer to everything, and once with each of the others. */
function ways(key: string): { ids: string[]; list: Line[] }[] {
  const all = M.script(key), out: { ids: string[]; list: Line[] }[] = [], most = Math.max(1, ...all.map((l) => l.ask?.length ?? 0));
  for (let pick = 0; pick < most; pick++) {
    const ids: string[] = [], list: Line[] = [];
    all.forEach((l, i) => { ids.push(String(i)); list.push(l); const r = l.ask?.[Math.min(pick, l.ask.length - 1)]; if (r) { ids.push(r.id, ...r.then.map((_, j) => `${r.id}.${j}`)); list.push({ who: 'you', text: r.say }, ...r.then); } });
    out.push({ ids, list });
  }
  return out;
}
const name = (l: Line): string => (l.who === 'wraith' ? l.sp! : l.who);
/** A set that remembers what it was asked for. */
class Asked extends Set<string> { constructor(of: Iterable<string>, readonly seen: Set<string>) { super(of); } has(x: string): boolean { this.seen?.add(x); return super.has(x); } }
class Heard extends Map<string, number> { seen: Set<string> | null = null; get(x: string): number | undefined { this.seen?.add(x); return super.get(x); } }

describe('the people behind the words', () => {
  it('are there in every conversation of the story', () => {
    expect(Object.keys(M.SCENES).sort()).toEqual([...new Set(KEYS)].sort());
    for (const k of KEYS) expect(M.script(k).length, k).toBeGreaterThan(0);
  });
  it('can only be told to do what they can, at a line that is there, by a name that is in the play', () => {
    const items = new Set<string>(M.ITEMS), lands = new Set(['cinder', 'reach', 'rot', 'span', 'pyre', 'hollow', 'home'].flatMap((x) => [x, `${x}2`]).concat('below'));
    for (const k of KEYS) {
      const sc = M.sceneOf(k)!, who = new Set(sc.cast.map((p) => p.who)), lines = new Set(ways(k).flatMap((w) => w.ids)), lone = new Set(['teller', 'journal', 'paper', 'lantern', 'you', ...(who.has('four') ? [] : ['four'])]);
      expect(M.SETS[sc.place], `${k}: ${sc.place}`).toBeTruthy(); expect(lands.has(sc.land), `${k}: ${sc.land}`).toBe(true); expect(who.size, k).toBe(sc.cast.length);
      for (const p of sc.cast) { if (p.wraith) expect(SP[p.who], `${k}: ${p.who}`).toBeTruthy(); else if (p.who !== 'pet') expect(M.isActor(p.as ?? p.who), `${k}: ${p.as ?? p.who}`).toBe(true); expect(items.has(p.act.item || 'jar'), `${k}: ${p.act.item}`).toBe(true); }
      for (const o of sc.orders) {
        const at = `${k} ${o.at}${o.kind}${o.who}=${o.what}`; expect(lines.has(o.at), at).toBe(true); if (o.who) expect(who.has(o.who), at).toBe(true);
        if (o.kind === ':' || o.kind === '~') { const d = M.doing(o.what); expect(items.has(d.item || 'jar'), at).toBe(true); } else if (o.kind === '@') expect(Number.isFinite(Number(o.what)), at).toBe(true);
      }
      // Whoever says something stands there, unless it is a letter that somebody else is reading out.
      for (const w of ways(k)) for (const l of w.list) if (!who.has(name(l)) && !lone.has(l.who) && !l.text.startsWith('“')) throw new Error(`${k}: ${name(l)} speaks, and is nowhere to be seen`);
    }
  });
  it('can be drawn at every line on every screen, and whoever speaks can be seen', () => {
    const save = fresh(0), wrong: string[] = []; save.best = 60; let n = 0;
    for (const [screen, size] of SIZES.filter(([x]) => ROOMS[x])) {
      const s = new Stage(), room = ROOMS[screen]; s.fit(size);
      for (const k of KEYS) {
        const sc = M.sceneOf(k)!, asked = new Set<string>(), play: Scene = { ...sc, has: new Asked(sc.has, asked) }, long = Math.max(...ways(k).flatMap((w) => w.list.map((l) => l.text.length))) > 90;
        for (const { ids, list } of ways(k)) {
          const show = new M.Show(save, k, play); s.calm = false; show.size(s); show.room = long ? room.long : room.short;
          list.forEach((l, i) => {
            const now = show.moment(ids, list, i), fx = new Heard(now.fx); fx.seen = asked; now.fx = fx; show.room = l.ask ? room.asks : long ? room.long : room.short; show.say(now, null);
            const paint = (t: number): void => { s.t = show.total; s.bt = show.total * 1.1; s.reset(); try { show.draw(s); } catch (e) { throw new Error(`${k} line ${ids[i]} after ${t} on ${screen}: ${String((e as Error).stack ?? e).slice(0, 500)}`); } n++; };
            paint(0); for (let j = 0; j < 34; j++) { show.tick(s, 0.1); if (j === 7) paint(0.8); } paint(3.4);
            for (const [who, x] of now.stands) if (x.on && !x.part.wraith && who !== 'pet' && s.Y(x.part.y + 22 * x.part.z) < 0) wrong.push(`${screen} ${k} ${ids[i]}: ${who} loses their head`);
            const st = now.stands.get(now.speaker); if (!st?.on || st.part.wraith) return;
            const at = `${screen} ${k} ${ids[i]} ${now.speaker}`, { x, part: p } = st, left = s.X(x - 5 * p.z), right = s.X(x + 5 * p.z), head = s.Y(p.y + 25 * p.z), knee = s.Y(p.y + 7), ask = show.room.ask;
            if (left < (s.tall ? 0 : room.short.right - 4) || right > s.w) wrong.push(`${at}: from ${left} to ${right}`);
            if (head < 0 || knee > (s.tall ? show.room.feet + 4 : room.board)) wrong.push(`${at}: from ${head} down to ${knee}`);
            if (ask && right > ask[0] + 2 && s.Y(p.y + 12) > ask[1] + 4) wrong.push(`${at}: under the answers`);
          });
        }
        if (screen === 'a pc') for (const x of [...sc.has, ...sc.orders.filter((o) => o.kind === '*').map((o) => o.what)]) if (!asked.has(x)) wrong.push(`${k}: nobody knows what '${x}' is`);
      }
    }
    expect(wrong).toEqual([]); expect(n).toBeGreaterThan(5000);
  }, 90000);
});
