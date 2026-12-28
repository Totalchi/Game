import { RARITY, SP, WARDS, type Role, type Ward } from '../core/data';
import type { Grade } from '../core/fight';
import { OATH } from '../core/vows';
import { SCORE, type Sound } from '../ui/audio';
import { still, type Skin } from '../ui/creatures';
import { big, h, icon, keyed, setText, sprite, toggle, said } from '../ui/dom';
import { EL_COLOR } from '../ui/theme';
import * as N from './core';
import { Stage, gilded, type Live } from './stage';

/** Milliseconds around the landing that count, before anything widens them, and how early a tap still means that creature. */
const PERFECT = 64, GOOD = 135, EARLY = 250;
export const ROLE: Record<Role, { icon: string; text: string }> = {
  Striker: { icon: 'swords', text: 'strikes every other beat' }, Guardian: { icon: 'shield', text: 'hits slowly, takes a miss for you' },
  Caster: { icon: 'wand-sparkles', text: 'strikes hard on a Perfect in its colour' }, Mender: { icon: 'heart', text: 'gives light on a Perfect in its colour' },
};
export const EL_ICON: Record<Ward, string> = { ember: 'flame', tide: 'waves', bloom: 'leaf', storm: 'zap' };
const TEMPO = 60000 / 104;
const KEYS: Record<string, number> = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
type Mode = 'idle' | 'lesson' | 'wave' | 'rest' | 'end';
/** What can be taught: the wards themselves, and every kind that is different. */
export type Topic = 'basics' | N.Kind;
const TEACH: Record<N.Kind, { say: string; again: string; end: string; el: Ward; sp: string }> = {
  twice: { say: 'This one is stubborn. It bounces off, so ward it again when it comes back.', again: 'It came back one beat later. Once more.', end: 'Twice warded, and it counts as two.', el: 'tide', sp: 'drippet' },
  guest: { say: 'A lantern and a heart: this one is a guest. Do nothing. Let it through.', again: 'Hands off the ward. It means no harm.', end: 'Guests bring you light.', el: 'bloom', sp: 'sporeling' },
  sleep: { say: 'This one walks in its sleep. Press the ward and keep it down until the trail is gone.', again: 'Keep it down a little longer.', end: 'It never noticed. Sleepwalkers count as two.', el: 'storm', sp: 'zephyrkin' },
};

/** What the game around it has to know and decide: the trial game (main.ts) and the siege in Wardbound (ui/hold.ts). */
export interface Host {
  snd: Sound;
  /** How late this player taps, in milliseconds. Learned while playing. */
  lag: number;
  readonly sound: boolean; readonly relax: boolean;
  /** Things that are explained once. */
  knows(id: string): boolean; learned(id: string): void;
  music(name: string): void;
  song(r: N.Run): string;
  /** How far the night is, from 0 at dusk to 1 at dawn, and where we are. */
  scene(r: N.Run): readonly [number, string];
  name(r: N.Run): string; leader(r: N.Run): string;
  skin?(u: N.Unit): Skin;
  grew?(u: N.Unit): void;
  /** The wave is over and there is light left. */
  held(r: N.Run): void;
  /** The light went out. */
  out(r: N.Run): void;
  /** Buttons under the pause. */
  halt(): (HTMLElement | null)[];
}

/** One gate, one night: the clock, the hands and the picture. Everything around it is the host's. */
export class Play {
  readonly stage: Stage;
  readonly sheet = h('div', { class: 'ng-sheet none' });
  run: N.Run;
  mode: Mode = 'idle';
  demo = false;
  notes: Live[] = [];
  /** Where beat 0 lies on the clock, how long a beat lasts, the next beat to count and how many this phrase has. */
  t0 = 0; ms = 500; private nextBeat = 0; private len = 0;
  paused = 0;
  private last = 0;
  private slow = 16;
  private lastTap: { lane: number; t: number } = { lane: -1, t: 0 };
  private step = 0;
  private topics: Topic[] = [];
  /** Sleepwalkers whose ward is being kept down, and by which finger or key. */
  private downs: { n: Live; g: Grade; by: number }[] = [];
  private ending = 0;
  private wide = 1;
  private hush = 0;
  /** The window that was measured last, and the part of the title that hangs on the gate. */
  private window = ''; private deck: HTMLElement | null = null; private foot = 0; private dawn = false;
  private after: (() => void) | null = null;
  private stop = new AbortController();
  gained = new Map<N.Unit, { from: number }>();
  // ---- the page
  private cv = h('canvas', { class: 'ng-cv', 'aria-label': 'The gate. Four wards: keys D, F, J and K.' });
  private wave = h('b'); private foe = h('span'); private hp = h('i'); private left = h('i'); private pips = h('div', { class: 'ng-pips', 'aria-hidden': 'true' });
  private lampNum = h('b'); private lamp = h('i'); private streak = h('span', { class: 'ng-streak' });
  private word = h('div', { class: 'ng-word', role: 'status' });
  private bubble = h('div', { class: 'ng-bubble', role: 'status' });
  private bars = h('div', { class: 'ng-bars' },
    h('div', { class: 'ng-top' }, h('button', { class: 'ng-sq', 'aria-label': 'Pause', onclick: () => this.pause() }, icon('pause')), h('div', { class: 'ng-mid' }, h('div', { class: 'ng-ln' }, this.wave, this.foe), h('div', { class: 'ng-race' }, icon('swords'), h('div', { class: 'ng-hp' }, this.hp), icon('music'), h('div', { class: 'ng-hp ng-time' }, this.left)), this.pips)),
    h('div', { class: 'ng-low' }, icon('lamp'), h('div', { class: 'ng-lamp' }, this.lamp, this.lampNum), this.streak));

  /** `draw` makes the picture of the night. */
  constructor(root: HTMLElement, private host: Host, run: N.Run, shake: boolean, draw: (cv: HTMLCanvasElement) => Stage) {
    root.classList.add('ng');
    root.append(this.cv, this.bars, this.word, this.bubble, this.sheet);
    const on = { signal: this.stop.signal };
    this.stage = draw(this.cv);
    this.stage.shakeOn = shake;
    this.stage.keys = matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.stage.skin = (u) => host.skin?.(u) ?? 'own';
    this.run = run;
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); host.snd.unlock(); this.tap(this.stage.laneOf(e.clientX), e.timeStamp, e.pointerId); }, on);
    // Keeping a finger down must not open the magnifying glass of the phone.
    this.cv.addEventListener('touchstart', (e) => e.preventDefault(), { ...on, passive: false });
    for (const k of ['pointerup', 'pointercancel'] as const) window.addEventListener(k, (e) => this.release(e.pointerId), on);
    window.addEventListener('keyup', (e) => { const lane = KEYS[e.code]; if (lane !== undefined) this.release(-10 - lane); }, on);
    window.addEventListener('blur', () => { for (const x of this.downs.slice()) this.release(x.by); }, on);
    window.addEventListener('keydown', (e) => this.key(e), on);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }, on);
    this.hud(false);
    if (import.meta.env.DEV) Object.assign(window, { gate: this });
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  }
  /** Take everything away again. */
  destroy(): void { this.stop.abort(); clearTimeout(this.hush); this.mode = 'end'; }

  // ------------------------------------------------------------ clock
  private at = (n: N.Note): number => this.t0 + n.beat * this.ms;
  private get beat(): number { return (performance.now() - this.t0) / this.ms; }
  /**
   * Puts the beats on the music. The next phrase begins on the first bar that leaves `lead` milliseconds;
   * after a pause we go back a little, so that nobody has to start in the middle of somebody's jump.
   */
  private align(lead: number, back: number | null = null): void {
    const now = performance.now(), b = this.host.snd.bar(), next = b ? b[0] : 0, beats = this.mode === 'wave' ? N.barOf(this.run) : 4, bar = beats * this.ms;
    if (back !== null) { this.t0 = b ? now + next - beats * Math.floor((back - 1.5 + next / this.ms) / beats) * this.ms : now - (back - 3) * this.ms; return; }
    let t = now + next;
    if (b) while (t < now + lead) t += bar; else t = now + lead;
    this.t0 = t;
  }

  // ------------------------------------------------------------ what the host can start
  /** Behind a title a night plays itself. */
  watch(r: N.Run): void {
    this.demo = true; this.mode = 'idle'; this.paused = 0; this.ending = 0; this.stage.peace = false;
    this.run = r; this.stage.reset(r); this.demoWave();
    this.hud(false); this.tell(''); this.word.className = 'ng-word';
  }
  private demoWave(): void {
    const r = this.run, x = N.paths(r)[0];
    r.over = false; r.light = r.max; this.downs = [];
    this.notes = N.open(r, { ...x, twist: 'plain' });
    this.stage.leader({ sp: x.leader, name: '', big: false });
    this.ms = TEMPO; this.len = N.beatsNow(r); this.nextBeat = 0;
    this.t0 = performance.now() + 1500;
  }
  begin(r: N.Run): void {
    this.demo = false; this.ending = 0; this.paused = 0; this.stage.peace = false;
    this.run = r; this.gained.clear(); this.notes = []; this.downs = [];
    this.stage.reset(r); this.stage.leader(null);
    this.hide();
  }
  /** The first three creatures teach the game: they stand still until you have warded them. */
  lesson(then: () => void, topics: Topic[] = ['basics']): void {
    this.after = then; this.topics = topics.slice(); this.downs = [];
    this.mode = 'lesson'; this.step = 0; this.hud(true);
    this.stage.leader(null);
    this.host.music(this.host.song(this.run).replace('_f', ''));
    this.ms = TEMPO; this.len = 1e9; this.nextBeat = 1e9;
    this.t0 = performance.now(); this.notes = [];
    this.teach();
  }
  private teach(again = false): void {
    const topic = this.topics[0];
    if (topic !== 'basics') {
      const x = TEACH[topic], beat = (performance.now() + N.travel(this.run) + 500 - this.t0) / this.ms, n: Live = { beat, sp: x.sp, el: x.el, from: x.el, kind: topic };
      if (topic === 'sleep') n.long = 2;
      this.notes.push(n);
      if (topic === 'twice') { n.then = { beat: beat + 1, sp: x.sp, el: x.el, from: x.el, first: n }; this.notes.push(n.then); }
      this.tell(again ? x.again : x.say);
      return;
    }
    const el: Ward = (['ember', 'tide', 'storm'] as const)[Math.min(2, this.step)], sp = { ember: 'ashling', tide: 'drippet', storm: 'zephyrkin' }[el as 'ember'];
    this.notes.push({ beat: (performance.now() + N.travel(this.run) + 500 - this.t0) / this.ms, sp, el, from: el, hold: this.step < 2 });
    this.tell(this.step === 0 ? `Somebody is coming. ${this.stage.keys ? 'Press D, or click the ward' : 'Tap the ward'} when it gets there.` : this.step === 1 ? 'It stays, and it fights for you now. Here is another one.' : 'Now without help. Tap at the moment it lands on the ward.');
  }
  private taught(g: Grade, n: Live, ok: boolean): void {
    const go = (ms: number, f: () => void): void => { setTimeout(() => { if (this.mode === 'lesson') f(); }, ms); }, topic = this.topics[0];
    if (topic !== 'basics') {
      if (n.kind === 'twice' && ok) return;
      if (!ok) { go(900, () => this.teach(true)); return; }
      this.host.learned(topic); this.tell(TEACH[topic].end); this.topics.shift();
      go(1900, () => this.next());
      return;
    }
    if (this.step >= 2 && g === 'miss') { this.tell(`Not yet. Wait until the ring closes, then ${this.stage.keys ? 'press' : 'tap'}.`); return go(700, () => this.teach()); }
    this.step++;
    if (this.step < 3) return go(900, () => this.teach());
    this.host.learned('basics');
    this.tell(g === 'perfect' ? 'Perfect! Perfect means: it stays.' : 'Good keeps it out. Perfect makes it stay.');
    go(2000, () => { this.tell('Your side strikes at the leader up there by itself. Drive it off before the song ends!'); this.topics.shift(); this.next(); setTimeout(() => this.tell(''), 6500); });
  }
  private next(): void { if (this.topics.length) this.teach(); else { const f = this.after; this.after = null; f?.(); } }
  tell(text: string): void { setText(this.bubble, text); toggle(this.bubble, 'on', !!text); }
  /** Things worth knowing, each said once, at the moment they happen. */
  private tip(id: string, text: string): void { if (this.demo || this.host.knows(id)) return; this.host.learned(id); this.tell(text); clearTimeout(this.hush); this.hush = window.setTimeout(() => { if (this.bubble.textContent === text) this.tell(''); }, 5200); }

  start(road: N.Road): void {
    const r = this.run, wave = r.wave, boss = N.bossNow(r), song = this.host.song(r), [k, place] = this.host.scene(r), last = N.lastWave(r);
    this.mode = 'wave'; this.stage.peace = false; this.downs = [];
    this.gained.clear();
    this.notes = N.open(r, road);
    const name = this.host.leader(r);
    this.stage.warm(road.sp); this.stage.sync(r);
    this.stage.scenery(k, place);
    this.stage.leader({ sp: road.leader, name, big: boss });
    this.ms = 60000 / SCORE[song.replace('_f', '')][1]; this.len = N.beatsNow(r); this.nextBeat = 0;
    this.t0 = performance.now() + 1e7; this.wide = 1;
    this.host.music(song);
    setText(this.wave, this.host.name(r)); setText(this.foe, name);
    this.pips.replaceChildren(...Array.from({ length: last }, (_, i) => h('i', { class: `${i + 1 < wave ? 'did' : i + 1 === wave ? 'now' : ''}${(r.siege ? i + 1 === last : N.isBoss(i + 1)) ? ' b' : ''}` })));
    this.hud(true);
    const tune = N.songAt(r);
    this.shout(boss ? name : this.host.name(r), boss ? 'Only leaves when it is beaten' : tune ? `♪ ${tune.name}` : N.TWIST[road.twist].name);
    // The song has to be there before the beats can be laid on it. Without sound, or on a slow line, we do not wait for ever.
    const born = performance.now(), go = (): void => {
      if (this.mode !== 'wave' || this.run !== r || r.wave !== wave) return;
      const t = performance.now() - born, there = !this.host.sound || this.host.snd.since(song) !== null;
      if (this.paused || t < 500 || (!there && t < 2600)) { setTimeout(go, 40); return; }
      this.align(N.travel(r) + 250);
    };
    go();
  }
  private shout(big: string, small: string, high = false): void {
    this.word.replaceChildren(h('b', {}, big), h('span', {}, small));
    this.word.className = 'ng-word'; void this.word.offsetWidth; this.word.className = `ng-word on${high ? ' high' : ''}`;
  }

  // ------------------------------------------------------------ hands
  private span(): [number, number] {
    const k = this.host.relax ? 1.45 : 1, p = Math.min(165, PERFECT * N.ease(this.run) * k);
    return [p, Math.max(GOOD * k * N.strict(this.run), p + 45)];
  }
  private get live(): boolean { return this.mode === 'wave' || this.mode === 'lesson'; }
  tap(lane: number, stamp = performance.now(), by = -1): void {
    if (this.paused || !this.live) return;
    const real = performance.now(), now = Math.abs(real - stamp) < 120 ? stamp : real, el = WARDS[lane], [P, G] = this.span();
    this.stage.tap(lane);
    const held = this.notes.find((n) => n.hold && !n.done && now >= this.at(n) - 60);
    if (held) { if (held.el === el) this.grade(held, 'perfect', 'PERFECT'); return; }
    const off = (n: N.Note): number => now - this.at(n) - this.host.lag, mine = this.notes.filter((n) => n.el === el && !n.done && !n.held && !(n.first && !n.first.done));
    const hit = mine.find((n) => Math.abs(off(n)) <= G) ?? mine.find((n) => n.kind !== 'guest' && off(n) < 0 && off(n) > -EARLY);
    if (hit) {
      const o = off(hit), a = Math.abs(o);
      if (hit.hold) return;
      this.lastTap = { lane, t: now };
      if (hit.kind === 'guest') { this.shoo(hit); return; }
      if (a <= G) this.learn(o);
      if (hit.kind === 'sleep' && a <= G) { this.keep(hit, a <= P ? 'perfect' : 'good', by); return; }
      this.grade(hit, a <= P ? 'perfect' : a <= G ? 'good' : 'miss', a <= P ? 'PERFECT' : a <= G ? (o < 0 ? 'Early' : 'Late') : 'Too early');
    } else if (this.mode === 'wave' && this.notes.some((n) => n.el !== el && n.kind !== 'guest' && !n.held && Math.abs(off(n)) <= G * 0.8) && !(this.lastTap.lane === lane && now - this.lastTap.t < 280)) {
      this.events(N.stray(this.run));
      const [x] = this.stage.at(lane, 1);
      this.stage.say(x, this.stage.wardY - this.stage.R - 10, 'Wrong path', '#ff9d9d', 16, 0.6);
      this.host.snd.deny();
    }
    this.lastTap = { lane, t: now };
  }
  /** Somebody asleep: the ward stays down until it has passed. */
  private keep(n: Live, g: Grade, by: number): void {
    n.held = true; this.downs.push({ n, g, by });
    const [x] = this.stage.at(WARDS.indexOf(n.el), 1);
    this.stage.say(x, this.stage.wardY - this.stage.R - 10, 'Hold', '#fff', 17, 0.6);
    if (!this.demo) this.host.snd.good();
  }
  private release(by: number): void { for (const x of this.downs.filter((q) => q.by === by)) this.wake(x, performance.now()); }
  /** The ward came up, or it is past. A little early is fine, much too early wakes it. */
  private wake(x: { n: Live; g: Grade; by: number }, now: number): void {
    this.downs.splice(this.downs.indexOf(x), 1);
    x.n.held = false;
    const early = now < this.at(x.n) + (x.n.long! - 0.45) * this.ms;
    this.grade(x.n, early ? 'good' : x.g, early ? 'Too soon' : x.g === 'perfect' ? 'PERFECT' : 'Good', !early);
  }
  private shoo(n: Live): void {
    this.stage.guest(n, false); if (!this.demo) this.host.snd.deny();
    this.events(N.ward(this.run, n, 'good'), n);
    if (this.mode === 'lesson') this.taught('miss', n, false);
  }
  private welcome(n: Live): void {
    this.stage.guest(n, true); if (!this.demo) this.host.snd.good();
    this.events(N.pass(this.run, n), n);
    if (this.mode === 'lesson') this.taught('perfect', n, true);
  }
  /** Every screen and every hand is a little late. The landing moves along, slowly. */
  private learn(off: number): void { this.host.lag = Math.max(-40, Math.min(120, this.host.lag + Math.max(-70, Math.min(70, off)) * 0.045)); }
  private grade(n: Live, g: Grade, text: string, ok = g !== 'miss'): void {
    const r = this.run, snd = this.host.snd, p = 1 - (this.at(n) - performance.now()) / N.travel(r);
    if (g === 'good' && N.got(r, 'nothing')) { g = 'miss'; text = 'Only Good'; }
    this.stage.graded(n, g, n.kind === 'twice' && g !== 'miss' ? 'Again!' : text, Math.min(1.1, p));
    if (!this.demo) { if (g === 'perfect') snd.perfect(r.streak); else if (g === 'good') snd.good(); else snd.miss(); }
    this.events(N.ward(r, n, g), n);
    if (this.mode === 'lesson') this.taught(g, n, ok);
  }
  private events(ev: N.Ev[], from: N.Note | null = null): void {
    const r = this.run, st = this.stage, quiet = this.demo, snd = this.host.snd;
    if (ev.some((e) => e.t === 'join' || e.t === 'leave')) st.sync(r);
    let shots = 0, best = 0;
    for (const e of ev) {
      if (e.t === 'shot') { st.shot(e.u, e.dmg, !!e.big); shots += e.dmg; best = Math.max(best, e.dmg); }
      else if (e.t === 'join') {
        if (!this.gained.has(e.u)) this.gained.set(e.u, { from: e.u.n - e.k });
        st.join(e.u, e.k, from);
      } else if (e.t === 'grow') {
        st.grow(e.u); if (!quiet) { snd.fanfare(e.u.lv > 2); this.host.grew?.(e.u); }
        this.tip('grow', `${N.GROW[0]} of the same creature and it grows. Then ${N.GROW[1]}, ${N.GROW[2]} and ${N.GROW[3]}.`);
      } else if (e.t === 'print') this.tip('good', 'Two Goods on the same creature also make it stay.');
      else if (e.t === 'leave') st.leave(e.sp);
      else if (e.t === 'block') { st.block(e.u); this.tip('block', 'A Guardian took that one for you. Now it rests a while.'); }
      else if (e.t === 'tower') { st.tower(e.dmg); shots += e.dmg; this.tip('tower', 'That was your Watchtower. It shoots along with you, once every bar.'); }
      else if (e.t === 'mend') { st.mend(e.n); this.tip('mend', 'The moon heals the leader a little in every bar.'); }
      else if (e.t === 'encore') { if (!quiet) { snd.fanfare(true); this.shout('It burns on', 'Your Encore is used up', true); } }
      else if (e.t === 'hurt') st.hurt(e.n);
      else if (e.t === 'heal') st.heal(e.u, e.n);
      else if (e.t === 'volley') { st.volley(e.why); if (!quiet) snd.surge(); }
      else if (e.t === 'down') {
        st.down();
        if (!quiet) { snd.kill(N.bossNow(r)); snd.shatter(); this.shout('Driven off!', this.nextBeat < this.len - 3 ? 'The rest is free to catch' : 'Well done', true); }
      } else if (e.t === 'out') this.out();
    }
    if (shots && !quiet && best > r.top * 0.4) snd.hit(Math.min(0.75, shots / Math.max(1, r.full * 0.2)), false);
  }
  private key(e: KeyboardEvent): void {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    this.host.snd.unlock();
    const lane = KEYS[e.code];
    if (e.code === 'Escape' || e.code === 'KeyP') { if (this.paused) this.resume(); else this.pause(); return; }
    if (this.live && !this.paused && lane !== undefined) { e.preventDefault(); this.stage.keys = true; this.tap(lane, e.timeStamp, -10 - lane); return; }
    const picks = [...this.sheet.querySelectorAll<HTMLButtonElement>('.ng-pick')], on = document.activeElement;
    if (/^Digit[1-4]$/.test(e.code)) picks[lane]?.click();
    else if (picks.length && /^Arrow/.test(e.code)) { e.preventDefault(); const by = /Left|Up/.test(e.code) ? -1 : 1, i = picks.indexOf(on as HTMLButtonElement); picks[i < 0 ? (by > 0 ? 0 : picks.length - 1) : (i + by + picks.length) % picks.length].focus(); }
    // Enter does what the large button says, unless you walked to another one.
    else if (e.code === 'Enter' && !(on instanceof HTMLButtonElement && on.isConnected)) this.sheet.querySelector<HTMLButtonElement>('.ng-big')?.click();
  }

  // ------------------------------------------------------------ every frame
  private loop(t: number): void {
    if (this.stop.signal.aborted) return;
    requestAnimationFrame((q) => this.loop(q));
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000)), gap = t - this.last;
    this.last = t;
    // Turned while it waits: lay the field out again and draw this one moment.
    if (this.paused) { if (this.window !== `${innerWidth}|${innerHeight}`) { this.fit(); this.picture(0, this.paused); } return; }
    // Smooth matters more than sharp here: when a second of play goes too slowly, we draw a little less.
    if (gap < 200) { this.slow += (gap - this.slow) * 0.03; if (this.slow > 24 && this.stage.sharp > 1.5) { this.stage.sharp -= 0.5; this.slow = 16; } }
    const now = performance.now();
    this.fit();
    // The page was away for a moment without telling us: do as after a pause.
    if (gap > 400 && this.mode === 'wave' && this.nextBeat > 0) this.align(0, this.beat - gap / this.ms);
    for (const n of this.notes) if (n.hold && !n.done && now > this.at(n)) this.t0 += now - this.at(n);
    if (this.mode === 'wave' || this.demo) this.play(now); else if (this.mode === 'lesson') this.late(now);
    this.picture(dt, now);
    if (!this.demo) this.gauges();
  }
  /** How the field lies in this window, and in which hour. */
  private fit(): void {
    const st = this.stage, top = this.bars.firstElementChild as HTMLElement, small = !big(), upright = small && innerHeight > innerWidth, key = `${innerWidth}|${innerHeight}`;
    // What the phone keeps for itself: a notch, and the bar you swipe with.
    if (key !== this.window) { this.window = key; const css = getComputedStyle(this.sheet); st.hem = ['--sat', '--sar', '--sab', '--sal'].map((k) => parseFloat(css.getPropertyValue(k)) || 0); }
    st.mute = this.demo; st.roof = this.demo ? Math.min(150, innerHeight * 0.12) : top.offsetHeight + (small ? top.offsetTop + 2 : 4);
    // Upright, the buttons of the title hang on the gate itself, below the wards.
    if (!upright) this.foot = 0; else if (this.demo && this.deck?.isConnected) this.foot = innerHeight - this.deck.getBoundingClientRect().top;
    st.floor = !small ? 0 : this.demo ? this.foot : st.hem[2];
    st.resize(); st.ms = this.ms; st.bare = !!N.ruleOf(this.run).bare && this.mode === 'wave';
    st.scenery(...(this.mode === 'end' && this.dawn ? [1.2, 'home'] as const : this.host.scene(this.run)));
  }
  private picture(dt: number, now: number): void { const r = this.run; this.stage.frame(dt, r, this.notes, this.at, now, N.travel(r), N.hidden(r) && this.mode === 'wave', (now - this.t0) / this.ms); }
  private late(now: number): void {
    const [, G] = this.span();
    for (const x of this.downs.slice()) if (now >= this.at(x.n) + x.n.long! * this.ms) this.wake(x, now);
    for (const n of this.notes) if (!n.done && !n.hold && !n.held) {
      if (this.demo) { if (now >= this.at(n)) { if (n.kind === 'guest') this.welcome(n); else if (n.kind === 'sleep') this.keep(n, 'perfect', -1); else this.grade(n, 'perfect', ''); } }
      else if (now > this.at(n) + this.host.lag + G) { if (n.kind === 'guest') this.welcome(n); else this.grade(n, 'miss', 'Miss'); }
    }
  }
  private play(now: number): void {
    const r = this.run;
    this.late(now);
    const b = (now - this.t0) / this.ms;
    while (this.nextBeat <= b && this.nextBeat < this.len && !r.over) { this.events(N.beat(r, this.nextBeat < 0 ? this.nextBeat + N.LULL : this.nextBeat)); this.nextBeat++; }
    if (b < this.len || r.over || this.ending) return;
    if (this.demo) { r.prints = {}; this.demoWave(); return; }
    if (N.bossNow(r) && r.hp > 0) {
      const ev: N.Ev[] = [];
      this.t0 += (this.len + N.LULL) * this.ms; this.nextBeat = -N.LULL; this.len = 16;
      this.notes = N.again(r, ev);
      this.events(ev);
      if (!r.over) this.shout('Still standing', 'Your light burns down', true);
      return;
    }
    // Between two rounds of a boss it can fall while nobody is on the way yet: then it is simply over.
    this.finish();
  }
  private gauges(): void {
    const r = this.run, f = r.full ? r.hp / r.full : 0, l = r.light / Math.max(1, r.max), on = this.mode === 'wave', t = on ? Math.max(0, Math.min(1, 1 - this.beat / Math.max(1, this.len))) : this.mode === 'rest' ? 0 : 1;
    this.left.style.transform = `scaleX(${t.toFixed(4)})`; toggle(this.hp, 'late', on && f > t + 0.06);
    if (on && this.beat > 4 && r.hp > 0) this.tip('race', 'Red is the leader, blue is the song. Red has to be empty first!');
    this.wide += (f - this.wide) * 0.25;
    this.hp.style.transform = `scaleX(${this.wide.toFixed(4)})`; this.lamp.style.transform = `scaleX(${l.toFixed(4)})`;
    setText(this.lampNum, String(Math.ceil(r.light))); toggle(this.lamp, 'low', l < 0.35);
    setText(this.streak, r.streak > 2 ? `${r.streak} in a row` : '');
  }
  hud(on: boolean): void { toggle(this.bars, 'none', !on); toggle(this.bars, 'bare', this.mode === 'lesson'); if (on) this.gauges(); }

  // ------------------------------------------------------------ the end of a wave
  private finish(): void {
    const r = this.run;
    this.mode = 'rest'; this.ending = 1;
    const { bite, heal, ev } = N.close(r);
    this.events(ev);
    if (r.over) return;
    this.tell('');
    if (bite) { this.host.snd.miss(); this.shout('The song is over', `The leader still had ${Math.max(1, Math.round((r.hp / r.full) * 100))}% left: ${bite} light lost`); } else this.shout('Held!', `${heal ? `${heal} light back. ` : ''}${SP[r.road!.leader].name} joins you`);
    if (bite) this.tip('bite', 'Every Perfect puts one more on your side, and they all strike the leader. Two Goods count as one Perfect.');
    setTimeout(() => { this.ending = 0; if (this.run === r && this.mode === 'rest') this.host.held(r); }, 1700);
  }
  private out(): void {
    if (this.demo) return;
    const r = this.run;
    this.ending = 1; this.mode = 'end';
    this.host.music(''); this.host.snd.shatter();
    this.shout('The light is out', '');
    setTimeout(() => { if (this.run === r) { this.ending = 0; this.host.out(r); } }, 1700);
  }

  // ------------------------------------------------------------ sheets and pause
  show(cls: string, kids: (Node | null)[]): void {
    this.sheet.className = `ng-sheet ${cls}`;
    toggle(this.bars, 'away', true); toggle(this.bubble, 'away', true); this.word.className = 'ng-word';
    this.sheet.replaceChildren(h('div', { class: 'ng-in' }, ...kids));
    this.deck = this.sheet.querySelector('.start') ?? this.deck;
    this.sheet.scrollTop = 0;
  }
  hide(): void { this.sheet.className = 'ng-sheet none'; toggle(this.bars, 'away', false); toggle(this.bubble, 'away', false); this.sheet.replaceChildren(); (document.activeElement as HTMLElement | null)?.blur?.(); }
  pause(): void {
    if (this.paused || !this.live) return;
    for (const x of this.downs.slice()) { this.downs.splice(this.downs.indexOf(x), 1); x.n.held = false; this.grade(x.n, x.g, ''); }
    this.paused = performance.now();
    this.host.snd.pause();
    this.halted();
  }
  /** It is over. After a won night the sun comes up behind your side. */
  rest(won: boolean): void {
    this.mode = 'end'; this.dawn = won; this.stage.peace = true; this.hud(false); this.tell('');
    if (won) this.stage.leader(null);
  }
  /** The pause itself, drawn again when a button on it changes something. */
  halted(): void {
    const have = [...(this.run.siege?.vows ?? []).map((v) => OATH[v]), ...[...new Set(this.run.charms)].map((c) => N.CHARM[c])];
    this.show('ng-stop', [
      h('h2', {}, 'Paused'), this.side(),
      h('button', { class: 'ng-big', onclick: () => this.resume() }, icon('play'), 'Go on'),
      have.length ? h('div', { class: 'ng-have' }, ...have.map((x) => h('span', {}, icon(x.icon), h('b', {}, x.name), h('small', {}, x.text)))) : null,
      h('div', { class: 'ng-mini' }, ...this.host.halt()),
    ]);
  }
  resume(): void {
    if (!this.paused) return;
    const was = this.paused, r = this.run, started = this.t0 < was + 1e6;
    this.hide(); this.host.snd.unlock();
    // Wait until the music really plays again before putting the beats back on it.
    const born = performance.now(), go = (): void => {
      if (this.run !== r || !this.paused) return;
      if (this.host.sound && !this.host.snd.bar() && performance.now() - born < 700) { setTimeout(go, 30); return; }
      const p = (was - this.t0) / this.ms;
      this.paused = 0; this.last = performance.now();
      if (this.mode === 'lesson') this.t0 += performance.now() - was; else if (started) { if (p > 0) this.align(0, p); else this.align(N.travel(r) + 250); }
    };
    go();
  }

  // ------------------------------------------------------------ pieces of a sheet
  face(u: N.Unit): HTMLElement { const im = still(u.sp, Math.min(2, u.lv), this.stage.skin(u)); return sprite(u.lv > 2 && !u.own ? gilded(im, u.lv) : im); }
  /** Who you have, and how far each of them is from growing. */
  side(): HTMLElement {
    const r = this.run;
    return h('div', { class: 'ng-side' }, h('div', { class: 'ng-unit lit', 'aria-label': `Light: ${Math.ceil(r.light)}` }, icon('lamp'), h('b', {}, String(Math.ceil(r.light))), h('i', {}, h('u', { style: `width:${Math.round((r.light / r.max) * 100)}%` }))), ...r.team.slice().sort((a, b) => N.powOf(b) - N.powOf(a)).map((u) => {
      const need = N.growAt(r, u.lv), was = u.lv ? N.growAt(r, u.lv - 1) : 0, g = this.gained.get(u), got = g ? u.n - g.from : 0, full = u.own || u.lv >= N.GROW.length;
      return h('div', { class: `ng-unit${!u.own && u.lv > 2 ? ' gold' : ''}${u.own ? ' mine' : ''}`, style: `--c:${EL_COLOR[SP[u.sp].el]}`, 'aria-label': u.own ?? `${SP[u.sp].name}, ${u.n}` }, this.face(u), h('b', {}, u.own ? 'Yours' : `×${u.n}`), got > 0 ? h('em', {}, `+${got}`) : null, h('i', {}, h('u', { style: `width:${full ? 100 : Math.round(((u.n - was) / (need - was)) * 100)}%` })));
    }));
  }
  kin(): HTMLElement {
    const r = this.run;
    return h('div', { class: 'ng-kin' }, ...WARDS.map((w) => {
      const n = N.kin(r, w), k = N.kinStep(r, w), next = N.KIN[k];
      return h('span', { class: k ? 'on' : '', style: `--c:${EL_COLOR[w]}`, title: N.KINSHIP[w].text }, icon(EL_ICON[w]), h('b', {}, next ? `${n}/${next}` : String(n)), h('small', {}, N.KINSHIP[w].text.replace('{v}', String(N.KINSHIP[w].v[Math.max(0, k ? k - 1 : 0)]))));
    }));
  }
  /** Three charms, one of which you take along. */
  charms(then: () => void, sub: string | null = null, early = false): void {
    const r = this.run, left = N.rollsLeft(r);
    this.show('ng-pickone', [
      h('h2', {}, 'Choose a charm'), sub ? h('p', { class: 'ng-sub' }, sub) : null, this.side(),
      h('div', { class: 'ng-opts' }, ...N.charmsFor(r, early).map((c) => h('button', { class: `ng-pick ng-charm r${c.rare}`, onclick: () => { N.take(r, c.id); this.host.snd.buy(); if (!early) N.next(r); then(); } }, h('span', { class: 'ng-med' }, icon(c.icon)), h('span', { class: 'ng-tx' }, h('b', {}, c.name), h('small', {}, c.text)), c.rare ? h('em', {}, ['', 'Rare', 'Risky'][c.rare]) : null))),
      left > 0 ? h('button', { class: 'ng-chip ng-again', onclick: () => { r.rolls++; this.host.snd.tap(); this.charms(then, sub, early); } }, icon('shuffle'), left > 1 ? `Show me others (${left} left)` : 'Show me others') : null,
      this.kin(),
    ]);
  }
  /** One creature that is on its way, with what it does. */
  who(id: string, more: HTMLElement | null = null): HTMLElement {
    const x = SP[id], u = this.run.team.find((q) => q.sp === id);
    return h('span', { class: 'ng-who', style: `--c:${EL_COLOR[x.el]};--r:${RARITY[x.rarity].color}` }, h('span', { class: 'ng-pic' }, u ? this.face(u) : sprite(still(id, 0))), h('span', { class: 'ng-tx' }, h('b', {}, x.name, h('em', { class: 'ng-rar' }, RARITY[x.rarity].name)), h('small', {}, icon(ROLE[x.role].icon), ROLE[x.role].text)), more);
  }
}

/** Where the light went, most of it first, and the one thing that helps most against it. */
export function drain(r: N.Run, relax: boolean, more: string): { row: HTMLElement; advice: string } {
  const all = ([['swords', 'Leaders left standing', r.byNight, `Every Perfect puts a creature on your side, and they drive the leader off. Two Goods count as one Perfect. ${more}`],
    ['x', `${r.misses} missed`, r.byMiss, relax ? `Look at the ring, not at the creature: ${keyed() ? 'press' : 'tap'} when it closes.` : 'Relaxed timing in the settings gives you more time, and costs nothing.'],
    ['signpost', `${r.wrong} on a wrong path`, r.byWrong, `${keyed() ? 'Pressing a key' : 'A tap'} where nobody is costs light too. Wait until you see who comes.`]] as const).filter((x) => x[2] >= 1).sort((a, b) => b[2] - a[2]);
  return { row: h('div', { class: 'ng-drain' }, h('small', {}, 'Where your light went'), ...all.map(([ic, name, n]) => h('span', {}, icon(ic), h('em', {}, name), h('b', {}, `−${Math.round(n)}`)))), advice: said(all[0]?.[3] ?? '') };
}
/** How you warded, in three numbers that add up. */
export const hands = (r: N.Run): HTMLElement => h('div', { class: 'ng-stats ng-three' }, ...([['Perfect', r.perfects], ['Good', r.hits - r.perfects], ['Missed', r.misses]] as const).map(([a, b]) => h('span', {}, h('b', {}, String(b)), h('small', {}, a))));
