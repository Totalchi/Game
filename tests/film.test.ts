import { beforeAll, describe, expect, it } from 'vitest';
import { OLD_DAYS } from '../src/core/olddays';
import { CHAPTERS, VISION, landOf } from '../src/core/saga';
import { fresh } from '../src/core/state';
import { spoken } from '../tools/voice/lines';
import type { Shot } from '../src/ui/film/shots';
import type { Stage as Place } from '../src/ui/film/stage';

/** A canvas without a screen: it draws nothing, but it does not take numbers that are none. */
function board(): HTMLCanvasElement {
  const cv: Record<string, unknown> = { width: 1, height: 1, style: {}, className: '', setAttribute: () => undefined };
  const sound = (name: string, all: unknown[]): void => { for (const x of all) if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(`${name}(${all.join(', ')})`); };
  const image = (w: number, h: number): unknown => { sound('image', [w, h]); if (w < 1 || h < 1) throw new Error(`an image of ${w} by ${h}`); return { width: w, height: h, data: new Uint8ClampedArray(Math.floor(w) * Math.floor(h) * 4) }; };
  const own: Record<string, unknown> = {
    canvas: cv, createImageData: image, getImageData: (x: number, y: number, w: number, h: number) => { sound('getImageData', [x, y]); return image(w, h); }, createPattern: () => ({}), measureText: () => ({ width: 1 }),
    createRadialGradient: (...a: number[]) => { sound('createRadialGradient', a); if (a[2] < 0 || a[5] < 0) throw new Error('a negative radius'); return { addColorStop: (q: number) => { if (!(q >= 0 && q <= 1)) throw new Error(`a stop at ${q}`); } }; },
    createLinearGradient: (...a: number[]) => { sound('createLinearGradient', a); return { addColorStop: () => undefined }; },
    ellipse: (...a: number[]) => { sound('ellipse', a); if (a[2] < 0 || a[3] < 0) throw new Error('a negative radius'); },
    drawImage: (img: { width: number; height: number } | null, ...a: number[]) => { if (!img || !(img.width > 0) || !(img.height > 0)) throw new Error('no picture'); sound('drawImage', a); },
  };
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k as string] : (...a: unknown[]) => sound(String(k), a)), set: () => true });
  cv.getContext = () => g;
  return cv as unknown as HTMLCanvasElement;
}
const SIZES: [string, [number, number, number, boolean, boolean]][] = [['a phone held upright', [184, 335, 2.33, true, false]], ['a phone on its side', [309, 126, 3, false, true]], ['a pc', [288, 162, 5, false, false]], ['a page of the book', [176, 112, 1, false, false]]];
let films: Record<string, readonly Shot[]>, days: Record<string, Shot>, entering: typeof import('../src/ui/film/cards').entering, Stage: new () => Place;
beforeAll(async () => {
  Object.assign(globalThis, { document: { createElement: () => board(), documentElement: { style: {} } }, window: globalThis, matchMedia: () => ({ matches: false }) });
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
