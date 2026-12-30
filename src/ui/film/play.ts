import { KNOWN } from '../../core/olddays';
import { VISION } from '../../core/saga';
import type { App } from '../app';
import { h, icon, said, setText, toggle } from '../dom';
import { big } from '../gear';
import { awake } from '../awake';
import { reading, tools, wayBack } from '../reader';
import { Foley } from './foley';
import { FILMS } from './films';
import { BEAT } from './opening';
import type { Shot } from './shots';
import { Stage, clamp } from './stage';

/** So many seconds before it is heard a sound is planned, because a picture is never exactly on time. */
const AHEAD = 0.07;
/** How long the picture waits for a voice that still has to come in over a slow connection. */
const PATIENCE = 2.6;
/** Moments of a shot that are drawn beforehand: spread out so that every pose and every light has been there. */
const REHEARSALS = 26;

/** Whoever was burned out of the pictures stands in them again once you know who it was. Not in the film that tells you: there it still has to happen. */
export const known = (app: App, key = ''): boolean => key !== 'v5' && app.s.seen.includes(KNOWN);

/**
 * Plays a film. The voice sets the time: a picture belongs to a word, the heart beats on the music, and a sound is planned just before it is heard.
 * Without a voice the clock of the page does it. A tap goes on to the next shot, except where the film asks for one.
 */
export function film(app: App, key: string, done?: () => void): void {
  const v = VISION[key], shots = FILMS[key], s = new Stage(), a = new Foley(app.snd), snd = app.snd;
  s.known = known(app, key);
  const text = h('p', { 'aria-live': 'polite' }), hint = h('em', { class: 'asks', 'aria-live': 'polite' }), dots = h('div', { class: 'dots' }, ...shots.map(() => h('i', {}))), name = h('b', {}, v.name);
  // The shot that is on, the one that is coming, and who asked for that one: an answer that comes too late is nobody's.
  let k = -1, to = 0, turn = 0;
  // Seconds into this shot, the moment of the sound clock it began, whether it has begun, and when the voice had finished.
  let t = 0, from: number | null = null, runs = false, over: number | null = null, spoken = false;
  let held = 0, stuck = 0, total = 0, last = 0, seen = false, stale = false, cutAt = -9, byItself = false, pressed = false;
  // What has been planned of this shot, and where its beats fall.
  let cue = 0, beat = 0, first = 0, gap = BEAT, locked = false, tried = 0, trial = 0;

  const shot = (): (typeof shots)[number] => shots[k];
  const words = (n: number): string => v.frames[n].text;
  const end = (): void => { turn++; stop(); app.close(done); };
  const stop = (): void => { a.still(); a.cut(); window.removeEventListener('resize', turned); };
  /** Long sentences and large letters grow upwards. Then the picture moves up a little, so that nobody disappears behind the words. */
  const room = (): void => { s.reset(); const up = Math.round(clamp((s.base * s.dot + 6 - text.getBoundingClientRect().top) / s.dot, 0, s.h * 0.16)); s.cv.style.transform = up ? `translateY(${-up * s.dot}px)` : ''; };
  const turned = (): void => { stale = true; };
  /** The cut. */
  const show = (n: number): void => {
    awake();
    k = n; t = 0; over = null; cue = beat = tried = 0; first = shot().on ?? 0; gap = BEAT; locked = shot().on !== undefined; s.hit = -1; cutAt = total; pressed = false;
    setText(text, words(n)); setText(hint, ''); toggle(hint, 'on', false);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === n));
    toggle(name, 'gone', n > 0);
    const { song, air } = shot();
    if (song !== undefined) { el.dataset.song = song; snd.song(song, -1); }
    a.air(air ?? null);
    for (const q of [n + 1, n + 2]) if (shots[q]) snd.ready('teller', words(q));
  };
  const go = (n: number, hand: boolean): void => {
    if (n < 0) return;
    if (n >= shots.length) return end();
    const mine = ++turn;
    to = n; runs = false; from = null; spoken = false; held = stuck = 0; byItself = !hand;
    // By itself the old picture stays until the new voice is there. Somebody who taps sees at once that it helped.
    if (hand || k < 0) { if (shots[k] && shots[k].air !== shots[n].air) a.cut(); show(n); }
    snd.say('teller', words(n), (ok) => { if (mine !== turn) return; if (ok) { over = t; spoken = true; } else if (from === null) begin(); }, false, {
      // One, two, three: those fall on the beats of the music, so the voice waits for the right moment to start.
      wait: () => { const on = shots[n].on, q = on === undefined ? null : snd.beat(); if (!q || on === undefined) return 0; const len = q[1] / 1000, w = (q[0] / 1000 - snd.late - on) % len; return w < 0 ? w + len : w; },
      begun: (at) => { if (mine === turn) { from = at + snd.late; if (runs) runs = false; } },
    });
  };
  const begin = (): void => { if (k !== to) show(to); t = 0; runs = true; };
  /** The time of the picture. While somebody speaks it is theirs: then nothing can drift apart. */
  const tick = (dt: number): void => {
    const c = snd.clock;
    total += dt;
    if (!runs) {
      if (from !== null && c !== null && c >= from) begin();
      else if ((held += dt) > PATIENCE && from === null) begin();
      else if (k !== to) t += dt;
      return;
    }
    if (from === null) { t += dt; return; }
    if (c !== null) { stuck = 0; t = Math.max(0, c - from); }
    // The sound has been taken away, by a phone call for instance. Then the page counts by itself.
    else if ((stuck += dt) > 1.2) { from = null; t += dt; }
  };
  /** Everything there is to hear in the next few moments. */
  const plan = (): void => {
    const { cues, beat: make, on } = shot(), now = t + snd.late;
    if (on === undefined && !locked) { const q = snd.beat(); if (q) { gap = q[1] / 1000; first = (t + q[0] / 1000) % gap; beat = Math.max(0, Math.ceil((now - first) / gap)); locked = true; } }
    for (; cues && cue < cues.length && cues[cue][0] <= now + AHEAD; cue++) { a.ahead = cues[cue][0] - now; cues[cue][1](a); }
    a.ahead = 0;
    for (; first + beat * gap <= now + AHEAD; beat++) if (make && (!shot().asks || s.hit < 0)) make(a, beat, first + beat * gap - now);
    a.alive(total);
  };
  const paint = (): void => { Stage.last = performance.now(); s.calm = !app.shakeOn; s.t = t; s.bt = (t - first) / gap; s.reset(); shot().draw(s); s.floor(); };
  /** Is it time for the next one? */
  const onward = (): boolean => {
    const { asks, len } = shot();
    if (!app.s.opts.read || document.hidden) return false;
    if (asks) return s.hit >= 0 && t > s.hit + (asks.rest ?? 2.5) && (!spoken ? from === null || over !== null : true);
    return t >= len && (over !== null ? t > over + 0.55 : from === null && t > reading(words(k)));
  };
  const step = (ms: number): void => {
    if (!s.cv.isConnected) { if (seen) return stop(); requestAnimationFrame(step); return; }
    seen = true;
    requestAnimationFrame(step);
    // Thirty pictures a second are plenty for this many dots.
    if (ms - last < 30) return;
    const dt = clamp((ms - last) / 1000, 0, 0.12);
    last = ms;
    if (stale) { stale = false; s.fit(); }
    tick(dt);
    if (runs) {
      plan();
      const { asks } = shot();
      if (asks && s.hit < 0) { if (t > asks.till) { s.hit = t; toggle(hint, 'on', false); } else if (t > asks.from && !hint.textContent) { setText(hint, said(asks.hint)); toggle(hint, 'on', true); } }
      if (onward()) go(k + 1, false);
    }
    paint();
    // The next one is drawn behind the curtain, a moment at a time. Nobody could do that for the very first one, so the rest of that one comes first.
    const own = k === 0 && tried < REHEARSALS, next = shots[own ? 0 : k + 1];
    if (next && t > 0.3 && tried < (k ? 1 : 2) * REHEARSALS && ms - trial > (own ? 30 : 60)) { trial = ms; const a = own ? t : 0, q = a + ((tried++ * 0.618) % 1) * Math.max(0, Math.min(next.len, 9.5) - a); if (!s.rehearse(next.draw, q, (q - (next.on ?? 0)) / BEAT)) tried--; }
  };
  /** What was asked for has been done, or not quite. */
  const answer = (): void => {
    const { asks } = shot();
    if (!asks || !runs) return;
    const c = snd.clock; if (from !== null && c !== null) t = Math.max(0, c - from);
    s.t = t;
    if (!asks.right(s)) { a.clack(0.35); setText(hint, said(asks.hint)); toggle(hint, 'on', true); return; }
    const well = asks.how(s);
    s.hit = t; toggle(hint, 'on', false); asks.sound(a, well);
  };
  const asking = (): boolean => !!shots[k]?.asks && s.hit < 0;
  let holding: number | null = null;
  const tap = (): void => {
    if (pressed) { pressed = false; return; }
    if (asking()) return answer();
    // Not by accident: neither right after the film has gone on by itself, nor on top of what was just done.
    if ((byItself && total - cutAt < 0.4) || (shots[k]?.asks && t < s.hit + 0.8)) return;
    snd.tap();
    go(k + 1, true);
  };
  const el = h('div', { class: 'modal vision cine', role: 'dialog', 'aria-modal': 'true', onclick: tap,
    // For something that is about time, the moment the finger lands is what counts.
    onpointerdown: (e: PointerEvent) => {
      if (!asking() || (e.target as HTMLElement).closest('.tools, .skip')) return;
      if (key === 'v5' && k === 2) {
        holding = e.pointerId;
        el.setPointerCapture(e.pointerId);
        setText(hint, 'Release to catch her');
        toggle(hint, 'on', true);
      } else answer();
      pressed = true;
    },
    onpointercancel: () => { holding = null; pressed = false; },
    onpointerup: (e: PointerEvent) => {
      if (holding !== e.pointerId) return;
      holding = null;
      if (k === 2 && asking()) answer();
    } },
    h('div', { class: 'film' }, name, s.cv, h('div', { class: 'cap' }, text, hint)), dots,
    h('div', { class: 'under' }, tools(app, () => go(k - 1, true), () => go(k, true), true), h('button', { class: 'skip', onclick: (e: Event) => { e.stopPropagation(); end(); } }, 'Skip'), h('button', { class: 'more', 'data-go': true, 'aria-label': 'Continue' }, icon('chevron-right'))));
  if (app.episode) el.append(wayBack(app, () => { turn++; stop(); }));
  s.cv.className = 'reel whole'; s.cv.setAttribute('aria-hidden', 'true');
  s.fit();
  window.addEventListener('resize', turned);
  app.openModal(el);
  new ResizeObserver(room).observe(text);
  go(0, true);
  paint();
  requestAnimationFrame(step);
}

/** The small picture that is being made ready. A page may hold a dozen of them, and they take turns. */
let making: HTMLCanvasElement | null = null;
/**
 * One shot as a small picture on a page. It plays while you can see it, over and over, and begins again when its line is read out ('again').
 * It is only made once it comes into view, in small pieces, so that a page full of them opens at once. Whoever wants no movement gets the moment that says it all.
 */
export function picture(shot: Shot, moves = true, back = false): HTMLCanvasElement {
  const s = new Stage(), cv = s.cv, long = Math.min(shot.len, 9), rest = 1.1;
  s.fit(big() ? [212, 134, 1, false, false] : [176, 112, 1, false, false]);
  s.known = back; s.calm = true; cv.className = 'reel small'; cv.removeAttribute('style'); cv.setAttribute('aria-hidden', 'true');
  let t = shot.still ?? long / 2, last = 0, live = false, dead = 0, ready = false, still = 0;
  const beat = (at: number): number => (at - (shot.on ?? 0)) / BEAT;
  const paint = (at: number): void => { s.t = at; s.bt = beat(at); s.hit = shot.asks && at > shot.asks.till ? shot.asks.till : -1; s.reset(); shot.draw(s); };
  const step = (ms: number): void => {
    if (!live || (dead = cv.isConnected ? 0 : dead + 1) > 60) { live = false; if (making === cv) making = null; return; }
    requestAnimationFrame(step);
    if (!ready) {
      if (making && making !== cv && making.isConnected) return;
      making = cv; s.hit = shot.asks && t > shot.asks.till ? shot.asks.till : -1;
      if (!s.rehearse(shot.draw, t, beat(t), 9)) return;
      making = null; ready = true; last = ms; paint(t); cv.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
    if (ms - last < 80) return;
    const dt = clamp((ms - last) / 1000, 0, 0.2); last = ms;
    // The creatures in it are drawn one at a time, so a picture that stands still is looked at a few times.
    if (!moves) { if (++still > 12) live = false; return paint(t); }
    t += dt;
    if (t > long + rest) t = 0;
    paint(Math.min(t, long));
  };
  const go = (on: boolean): void => { if (on && !live) { live = true; dead = 0; last = performance.now(); requestAnimationFrame(step); } live = on; };
  new IntersectionObserver((list) => { const x = list[list.length - 1]; go(x.isIntersecting && (still < 12 || moves)); }, { threshold: 0.2 }).observe(cv);
  if (moves) cv.addEventListener('again', () => { t = 0; });
  return cv;
}

/**
 * A picture that fills the window and goes on for as long as it is there, behind a title or behind a conversation.
 * It is made in small pieces, so nothing waits for it, and then comes up out of the dark.
 */
export function backdrop(app: App, draw: (s: Stage) => void, o: { at?: number } = {}): HTMLCanvasElement {
  const s = new Stage(); let last = 0, t = 0, ready = false, seen = false, stale = false;
  const turned = (): void => { stale = true; };
  const step = (ms: number): void => {
    if (!s.cv.isConnected) { if (seen) { window.removeEventListener('resize', turned); return; } requestAnimationFrame(step); return; }
    seen = true;
    requestAnimationFrame(step);
    if (ms - last < 30) return;
    const dt = clamp((ms - last) / 1000, 0, 0.12); last = ms;
    if (stale) { stale = false; if (s.fit()) ready = false; }
    s.calm = !app.shakeOn;
    if (!ready) { if (!s.rehearse(draw, t, t / BEAT, 8)) return; ready = true; s.cv.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 460, easing: 'ease-out' }); }
    t += dt; s.t = t; s.bt = t / BEAT; s.reset(); draw(s); Stage.last = ms;
  };
  t = o.at ?? 0; s.cv.className = 'reel whole'; s.cv.setAttribute('aria-hidden', 'true'); s.fit(); s.known = known(app);
  window.addEventListener('resize', turned);
  requestAnimationFrame(step);
  return s.cv;
}
