import { beforeAll, describe, expect, it } from 'vitest';
import { OLD_DAYS } from '../src/core/olddays';
import { CHAPTERS, VISION, landOf } from '../src/core/saga';
import { fresh } from '../src/core/state';
import { spoken } from '../tools/voice/lines';
import type { Shot } from '../src/ui/film/shots';
import type { Stage as Place } from '../src/ui/film/stage';
import { SIZES, page } from './canvas';

let films: Record<string, readonly Shot[]>, days: Record<string, Shot>, entering: typeof import('../src/ui/film/cards').entering, Stage: new () => Place;
beforeAll(async () => {
  page();
  films = (await import('../src/ui/film/films')).FILMS;
  days = (await import('../src/ui/film/days')).DAYS;
  entering = (await import('../src/ui/film/cards')).entering;
  Stage = (await import('../src/ui/film/stage')).Stage;
});

describe('the films', () => {
  it('have a shot for every sentence, and every sentence has a voice', () => {
    const said = new Set(spoken().map((x) => x.text));
    expect(Object.keys(films).sort()).toEqual(Object.keys(VISION).sort());
    for (const [k, list] of Object.entries(films)) {
      expect(VISION[k], k).toBeTruthy();
      expect(list.length, k).toBe(VISION[k].frames.length);
      for (const f of VISION[k].frames) expect(said.has(f.text), f.text).toBe(true);
    }
  });
  it('counts three heartbeats with the narrator and leaves the fourth empty', () => {
    const i = VISION.o0.frames.findIndex(frame => frame.text.includes('one, two, three'));
    const shot = films.o0[i];
    const beats: number[] = [];
    let now = 0;
    const sound = { heart: () => beats.push(now), puff: () => {}, gust: () => {} };
    for (const [t, cue] of shot.cues!) {
      now = t;
      cue(sound as unknown as Parameters<typeof cue>[0]);
    }
    const first = 1.13, gap = 60 / 66;
    expect(shot.on).toBe(first);
    expect(beats.filter(t => t < first + 4 * gap)).toEqual([first, first + gap, first + 2 * gap]);
  });
  it('keep to their own time', () => {
    for (const [k, list] of Object.entries(films)) list.forEach((s, i) => {
      const at = `${k}.${i}`;
      expect(s.len, at).toBeGreaterThan(1);
      if (s.still !== undefined) { expect(s.still, at).toBeGreaterThanOrEqual(0); expect(s.still, at).toBeLessThanOrEqual(s.len); }
      (s.cues ?? []).forEach(([t], j, all) => { expect(t, `${at} cue ${j}`).toBeGreaterThanOrEqual(j ? all[j - 1][0] : 0); expect(t, `${at} cue ${j}`).toBeLessThanOrEqual(s.len + 0.01); });
      // Nobody has to do anything to get on.
      if (s.asks) { expect(s.asks.till, at).toBeGreaterThan(s.asks.from); expect(s.asks.till, at).toBeLessThan(15); expect(s.asks.hint.length).toBeLessThan(34); }
    });
  });
  it('can be drawn at every moment, on every screen, and looked back at', () => {
    for (const [name, size] of SIZES) for (const [k, list] of Object.entries(films)) {
      const s = new Stage(); s.fit(size);
      list.forEach((shot, i) => {
        for (const calm of [false, true]) for (let t = 0; t <= Math.min(shot.len, 12) + 1; t += calm ? 1.7 : 0.31) for (const hit of shot.asks ? [-1, Math.max(0, t - 0.6)] : [-1]) {
          s.t = t; s.bt = (t - (shot.on ?? 0)) * 1.1; s.hit = hit; s.calm = calm; s.reset();
          try { shot.draw(s); s.floor(); } catch (e) { throw new Error(`${k}.${i} at ${t.toFixed(2)} on ${name}: ${String((e as Error).stack ?? e).slice(0, 400)}`); }
        }
      });
    }
  }, 60000);
  it('have a moving picture for every old day, on a page of the book of either size', () => {
    expect(Object.keys(days).sort()).toEqual(OLD_DAYS.map((x) => x.id).sort());
    for (const size of [SIZES[3][1], [212, 134, 1, false, false] as [number, number, number, boolean, boolean]]) for (const [k, shot] of Object.entries(days)) for (const known of [false, true]) {
      const s = new Stage(); s.fit(size); s.known = known; s.calm = true;
      for (let t = 0; t <= Math.min(shot.len, 9); t += 0.31) { s.t = t; s.bt = t; s.hit = -1; s.reset(); try { shot.draw(s); } catch (e) { throw new Error(`${k} at ${t.toFixed(2)}: ${String((e as Error).stack ?? e).slice(0, 300)}`); } }
    }
  }, 60000);
  it('walk into every chapter with whoever is there by then', () => {
    const alone = fresh(0); alone.team = ['ashling'];
    for (const save of [fresh(0), alone]) for (const [, size] of SIZES.slice(0, 3)) CHAPTERS.forEach((_, c) => {
      const s = new Stage(), draw = entering(save, landOf(c), c); s.fit(size);
      for (const calm of [false, true]) for (const t of [0, 0.4, 3, 11, 61]) { s.calm = calm; s.t = t; s.bt = t; s.reset(); draw(s); }
    });
  }, 60000);
  it('rehearse in small pieces, and end up with the same thing', () => {
    const s = new Stage(); s.fit(SIZES[0][1]);
    for (const list of Object.values(films)) for (const shot of list) {
      let n = 0; s.camx = 7; s.t = 3;
      while (!s.rehearse(shot.draw, 0.5, 0.5, 0) && ++n < 400) expect([s.camx, s.t]).toEqual([7, 3]);
      expect(n).toBeLessThan(400);
    }
  }, 60000);
});
