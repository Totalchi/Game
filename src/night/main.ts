import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import { RARITY, SP, SPECIES, WARDS, type Role, type Ward } from '../core/data';
import type { Grade } from '../core/fight';
import { fmt } from '../core/num';
import { SCORE, Sound } from '../ui/audio';
import { still } from '../ui/creatures';
import { h, icon, setText, sprite, toast, toggle } from '../ui/dom';
import { EL_COLOR } from '../ui/theme';
import * as N from './core';
import * as K from './save';
import { Stage, type Live } from './stage';

/** Milliseconds around the landing that count, before anything widens them, and how early a tap still means that creature. */
const PERFECT = 64, GOOD = 135, EARLY = 250;
const ROLE: Record<Role, { icon: string; text: string }> = {
  Striker: { icon: 'swords', text: 'strikes every other beat' }, Guardian: { icon: 'shield', text: 'hits slowly, takes a miss for you' },
  Caster: { icon: 'wand-sparkles', text: 'strikes hard on a Perfect in its colour' }, Mender: { icon: 'heart', text: 'gives light on a Perfect in its colour' },
};
const EL_ICON: Record<Ward, string> = { ember: 'flame', tide: 'waves', bloom: 'leaf', storm: 'zap' };
const PLACES = ['cinder', 'span2', 'hollow2'] as const, SONGS = ['cinder_f', 'span_f', 'night'] as const;
const songOf = (wave: number): string => (N.isBoss(wave) ? 'boss' : SONGS[Math.min(2, Math.floor((wave - 1) / N.BOSS_EVERY))]);
type Mode = 'title' | 'lesson' | 'wave' | 'rest' | 'end';

class Night {
  private s = K.load();
  private snd = new Sound();
  private stage: Stage;
  private run: N.Run;
  private notes: Live[] = [];
  private mode: Mode = 'title';
  /** Where beat 0 lies on the clock, how long a beat lasts, the next beat to count and how many this phrase has. */
  private t0 = 0; private ms = 500; private nextBeat = 0; private len = 0;
  private paused = 0;
  private endless = false;
  private demo = true;
  private last = 0;
  private slow = 16;
  private lastTap: { lane: number; t: number } = { lane: -1, t: 0 };
  private step = 0;
  private ending = 0;
  private want: { night: number; seed: number } | null = K.invited(location.hash);
  private wide = 1;
  private gained = new Map<N.Unit, { from: number; lv: number; fresh: boolean }>();
  // ---- the page
  private cv = h('canvas', { class: 'cv', 'aria-label': 'The gate. Four wards: keys D, F, J and K.' });
  private wave = h('b'); private foe = h('span'); private hp = h('i'); private pips = h('div', { class: 'pips', 'aria-hidden': 'true' });
  private lampNum = h('b'); private lamp = h('i'); private streak = h('span', { class: 'streak' });
  private word = h('div', { class: 'word', role: 'status' });
  private bubble = h('div', { class: 'bubble', role: 'status' });
  private sheet = h('div', { class: 'sheet none' });
  private bars = h('div', { class: 'bars' },
    h('div', { class: 'top' }, h('button', { class: 'sq', 'aria-label': 'Pause', onclick: () => this.pause() }, icon('pause')), h('div', { class: 'mid' }, h('div', { class: 'ln' }, this.wave, this.foe), h('div', { class: 'hp' }, this.hp), this.pips)),
    h('div', { class: 'low' }, icon('lamp'), h('div', { class: 'lamp' }, this.lamp, this.lampNum), this.streak));

  constructor(root: HTMLElement) {
    root.append(this.cv, this.bars, this.word, this.bubble, this.sheet);
    this.stage = new Stage(this.cv);
    this.stage.shakeOn = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.stage.keys = matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.run = this.attract();
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.snd.unlock(); this.tap(this.stage.laneOf(e.clientX, e.pointerType !== 'mouse'), e.timeStamp); });
    window.addEventListener('keydown', (e) => this.key(e));
    window.addEventListener('pointerdown', () => this.snd.unlock(), { capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.mode === 'wave' || this.mode === 'lesson') this.pause(); this.snd.pause(); } else if (!this.paused) this.snd.unlock(); });
    this.levels();
    this.title();
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  }
  private levels(): void { this.snd.levels({ music: this.s.sound ? 0.8 : 0, sfx: this.s.sound ? 0.75 : 0, voice: 0 }); }
  private save(): void { K.store(this.s); }

  // ------------------------------------------------------------ clock
  private at = (n: N.Note): number => this.t0 + n.beat * this.ms;
  private get beat(): number { return (performance.now() - this.t0) / this.ms; }
  /**
   * Puts the beats on the music. The next phrase begins on the first bar that leaves `lead` milliseconds;
   * after a pause we go back a little, so that nobody has to start in the middle of somebody's jump.
   */
  private align(lead: number, back: number | null = null): void {
    const now = performance.now(), b = this.snd.bar(), next = b ? b[0] : 0, bar = 4 * this.ms;
    if (back !== null) { this.t0 = b ? now + next - 4 * Math.floor((back - 1.5 + next / this.ms) / 4) * this.ms : now - (back - 3) * this.ms; return; }
    let t = now + next;
    if (b) while (t < now + lead) t += bar; else t = now + lead;
    this.t0 = t;
  }

  // ------------------------------------------------------------ behind the title a night plays itself
  private attract(): N.Run {
    const seed = Math.floor(Math.random() * 1e9), r = N.begin(seed);
    r.wave = 8;
    for (const [id, n] of [['galehound', 9], ['otterby', 12], ['kilnback', 5], ['sporeling', 28], ['brazehorn', 3], ['vaneling', 9]] as const) if (SP[id]) N.bind(r, id, n, []);
    this.demo = true;
    return r;
  }
  private demoWave(): void {
    const r = this.run, x = N.paths(r)[0];
    r.over = false; r.light = r.max;
    this.notes = N.open(r, { ...x, twist: 'plain' });
    this.stage.leader({ sp: x.leader, name: '', big: false });
    this.ms = 60000 / 104; this.len = N.beatsOf(r.wave); this.nextBeat = 0;
    this.t0 = performance.now() + 1500;
  }

  // ------------------------------------------------------------ title
  private title(): void {
    this.mode = 'title';
    this.run = this.attract();
    this.stage.reset(this.run);
    this.demoWave();
    toggle(this.bars, 'none', true); this.bubble.textContent = ''; this.word.className = 'word';
    this.snd.song('home2');
    const s = this.s, w = this.want;
    this.show('title', [
      h('h1', {}, h('small', {}, 'A Wardbound game'), 'Night at the Gate'),
      h('p', { class: 'hook' }, 'They storm your gate in time with the music. ', h('b', {}, 'Whoever you ward off perfectly fights for you.')),
      h('button', { class: 'big', onclick: () => this.begin(w ?? undefined) }, icon('play'), s.runs ? 'Play' : 'Hold the gate'),
      w ? h('p', { class: 'sub' }, `A friend sent you this night. See how far you get.`) : s.runs ? h('p', { class: 'sub' }, s.dawns ? `Night ${s.night}. You have seen ${s.dawns} dawn${s.dawns > 1 ? 's' : ''}.` : `Furthest: wave ${s.best} of ${N.DAWN}`) : null,
      h('div', { class: 'mini' },
        h('button', { class: 'chip', onclick: () => { this.snd.tap(); this.book(); } }, sprite(still(s.friend, 0)), 'Your first friend'),
        h('button', { class: 'chip', 'aria-pressed': String(s.sound), onclick: () => { s.sound = !s.sound; this.save(); this.levels(); this.snd.unlock(); this.title(); } }, icon(s.sound ? 'volume-2' : 'volume-x'), s.sound ? 'Sound on' : 'Sound off'),
        h('button', { class: 'chip', 'aria-pressed': String(s.relax), onclick: () => { s.relax = !s.relax; this.save(); this.snd.tap(); this.title(); } }, icon('hand'), s.relax ? 'Relaxed timing' : 'Normal timing')),
      h('div', { class: 'links' }, s.seen.includes('basics') ? h('button', { class: 'link', onclick: () => { s.seen = s.seen.filter((k) => k !== 'basics'); this.begin(); } }, 'Show me again how it works') : null, h('a', { class: 'link', href: './' }, 'To the big game, Wardbound')),
    ]);
  }
  /** Who stands beside you at the start, and which night. Both open up by playing. */
  private book(): void {
    const s = this.s, nights = Math.min(10, s.night);
    this.show('book', [
      h('h2', {}, 'Who stands beside you?'),
      h('p', { class: 'sub' }, `Grow somebody to its last form and it will wait for you here. ${s.friends.length} of ${SPECIES.length}.`),
      h('div', { class: 'grid' }, ...SPECIES.map((x) => {
        const ok = s.friends.includes(x.id), met = s.met.includes(x.id);
        return h('button', { class: `cell${s.friend === x.id ? ' on' : ''}${ok ? '' : ' no'}`, disabled: !ok, 'aria-label': ok ? x.name : met ? `${x.name}, not yet yours` : 'Not met yet', style: `--c:${EL_COLOR[x.el]}`, onclick: () => { s.friend = x.id; this.save(); this.snd.buy(); this.book(); } }, met || ok ? sprite(still(x.id, 0, ok ? 'own' : 'wild')) : h('b', {}, '?'), h('span', {}, met || ok ? x.name : '???'));
      })),
      s.dawns ? h('div', { class: 'nights' }, h('b', {}, 'Night'), ...Array.from({ length: nights }, (_, i) => h('button', { class: `n${this.night === i + 1 ? ' on' : ''}`, 'aria-label': `Night ${i + 1}`, onclick: () => { this.pick = i + 1; this.snd.tap(); this.book(); } }, String(i + 1)))) : null,
      h('button', { class: 'big', onclick: () => this.begin() }, icon('play'), 'Play'),
      h('button', { class: 'link', onclick: () => { this.snd.tap(); this.title(); } }, 'Back'),
    ]);
  }
  private pick = 0;
  private hush = 0;
  private get night(): number { return this.pick || this.s.night; }

  // ------------------------------------------------------------ a run
  begin(as?: { night: number; seed: number }): void {
    this.snd.unlock(); this.snd.fanfare();
    this.demo = false; this.endless = false; this.ending = 0;
    this.run = N.begin(as?.seed ?? Math.floor(Math.random() * 0xffffffff), as?.night ?? this.night, this.s.friend);
    this.want = null;
    this.s.runs++; this.save();
    this.gained.clear(); this.notes = [];
    this.stage.reset(this.run); this.stage.leader(null);
    this.hide();
    if (!this.s.seen.includes('basics')) this.lesson(); else this.wave1();
  }
  private wave1(): void { this.start(this.run.roads[0]); }

  /** The first three creatures teach the game: they stand still until you have warded them. */
  private lesson(): void {
    this.mode = 'lesson'; this.step = 0; this.hud(true);
    this.stage.scenery(0, PLACES[0]); this.stage.leader(null);
    this.snd.song('cinder');
    this.ms = 60000 / 104; this.len = 1e9; this.nextBeat = 1e9;
    this.t0 = performance.now(); this.notes = [];
    this.teach();
  }
  private teach(): void {
    const el: Ward = (['ember', 'tide', 'storm'] as const)[Math.min(2, this.step)], sp = { ember: 'ashling', tide: 'drippet', storm: 'zephyrkin' }[el as 'ember'];
    const n: Live = { beat: (performance.now() + N.travel(this.run) + 500 - this.t0) / this.ms, sp, el, from: el, hold: this.step < 2 };
    this.notes.push(n);
    this.tell(this.step === 0 ? `Somebody is coming. ${this.stage.keys ? 'Press D, or click the ward' : 'Tap the ward'} when it gets there.` : this.step === 1 ? 'It stays, and it fights for you now. Here is another one.' : 'Now without help. Tap at the moment it lands on the ward.');
  }
  private taught(g: Grade): void {
    if (this.step >= 2 && g === 'miss') { this.tell('Not yet. Wait until the ring closes, then tap.'); setTimeout(() => { if (this.mode === 'lesson') this.teach(); }, 700); return; }
    this.step++;
    if (this.step < 3) { setTimeout(() => { if (this.mode === 'lesson') this.teach(); }, 900); return; }
    this.s.seen.push('basics'); this.save();
    this.tell(g === 'perfect' ? 'Perfect! Perfect means: it stays.' : 'Good keeps it out. Perfect makes it stay.');
    setTimeout(() => { if (this.mode === 'lesson') { this.tell('Your side strikes at the leader up there by itself. Drive it off before the song ends!'); this.wave1(); setTimeout(() => this.tell(''), 6500); } }, 2000);
  }
  private tell(text: string): void { setText(this.bubble, text); toggle(this.bubble, 'on', !!text); }
  /** Things worth knowing, each said once, at the moment they happen. */
  private tip(id: string, text: string): void { if (this.demo || this.s.seen.includes(id)) return; this.s.seen.push(id); this.save(); this.tell(text); clearTimeout(this.hush); this.hush = window.setTimeout(() => { if (this.bubble.textContent === text) this.tell(''); }, 5200); }

  private start(road: N.Road): void {
    const r = this.run, wave = r.wave, boss = N.isBoss(wave), song = songOf(wave), prog = Math.min(1, (wave - 1) / (N.DAWN - 1));
    this.mode = 'wave';
    this.gained.clear();
    this.notes = N.open(r, road);
    this.stage.warm(road.sp); this.stage.sync(r);
    this.stage.scenery(prog, PLACES[Math.min(2, Math.floor((wave - 1) / N.BOSS_EVERY))]);
    const name = boss ? N.bossAt(wave).name : SP[road.leader].name;
    this.stage.leader({ sp: road.leader, name, big: boss });
    this.ms = 60000 / SCORE[song.replace('_f', '')][1]; this.len = N.beatsOf(wave); this.nextBeat = 0;
    this.t0 = performance.now() + 1e7; this.wide = 1;
    this.snd.song(song);
    setText(this.wave, this.endless ? `Hour ${wave - N.DAWN} after dawn` : `Wave ${wave}`); setText(this.foe, name);
    this.pips.replaceChildren(...Array.from({ length: N.DAWN }, (_, i) => h('i', { class: `${i + 1 < wave ? 'did' : i + 1 === wave ? 'now' : ''}${N.isBoss(i + 1) ? ' b' : ''}` })));
    this.hud(true);
    this.shout(boss ? name : `Wave ${wave}`, boss ? 'Only leaves when it is beaten' : N.TWIST[road.twist].name);
    // The song has to be there before the beats can be laid on it. Without sound, or on a slow line, we do not wait for ever.
    const born = performance.now(), go = (): void => {
      if (this.mode !== 'wave' || this.run !== r || r.wave !== wave) return;
      const t = performance.now() - born, there = !this.s.sound || this.snd.since(song) !== null;
      if (this.paused || t < 500 || (!there && t < 2600)) { setTimeout(go, 40); return; }
      this.align(N.travel(r) + 250);
    };
    go();
  }
  private shout(big: string, small: string, high = false): void {
    this.word.replaceChildren(h('b', {}, big), h('span', {}, small));
    this.word.className = 'word'; void this.word.offsetWidth; this.word.className = `word on${high ? ' high' : ''}`;
  }

  // ------------------------------------------------------------ hands
  private span(): [number, number] {
    const k = this.s.relax ? 1.45 : 1, p = Math.min(165, PERFECT * N.ease(this.run) * k);
    return [p, Math.max(GOOD * k, p + 45)];
  }
  tap(lane: number, stamp = performance.now()): void {
    if (this.paused || (this.mode !== 'wave' && this.mode !== 'lesson')) return;
    const real = performance.now(), now = Math.abs(real - stamp) < 120 ? stamp : real, el = WARDS[lane], [P, G] = this.span();
    this.stage.tap(lane);
    const held = this.notes.find((n) => n.hold && !n.done && now >= this.at(n) - 60);
    if (held) { if (held.el === el) this.grade(held, 'perfect', 'PERFECT'); return; }
    const off = (n: N.Note): number => now - this.at(n) - this.s.lag, mine = this.notes.filter((n) => n.el === el && !n.done);
    const hit = mine.find((n) => Math.abs(off(n)) <= G) ?? mine.find((n) => off(n) < 0 && off(n) > -EARLY);
    if (hit) {
      const o = off(hit), a = Math.abs(o);
      if (hit.hold) return;
      if (a <= G) this.learn(o);
      this.grade(hit, a <= P ? 'perfect' : a <= G ? 'good' : 'miss', a <= P ? 'PERFECT' : a <= G ? (o < 0 ? 'Early' : 'Late') : 'Too early');
    } else if (this.mode === 'wave' && this.notes.some((n) => n.el !== el && Math.abs(off(n)) <= G * 0.8) && !(this.lastTap.lane === lane && now - this.lastTap.t < 280)) {
      this.events(N.stray(this.run));
      const [x] = this.stage.at(lane, 1);
      this.stage.say(x, this.stage.wardY - this.stage.R - 10, 'Wrong path', '#ff9d9d', 16, 0.6);
      this.snd.deny();
    }
    this.lastTap = { lane, t: now };
  }
  /** Every screen and every hand is a little late. The landing moves along, slowly. */
  private learn(off: number): void { this.s.lag = Math.max(-40, Math.min(120, this.s.lag + Math.max(-70, Math.min(70, off)) * 0.045)); }
  private grade(n: Live, g: Grade, text: string): void {
    const r = this.run, p = 1 - (this.at(n) - performance.now()) / N.travel(r);
    this.stage.graded(n, g, text, Math.min(1.1, p));
    if (!this.demo) { if (g === 'perfect') this.snd.perfect(r.streak); else if (g === 'good') this.snd.good(); else this.snd.miss(); }
    this.events(N.ward(r, n, g), n);
    if (this.mode === 'lesson') this.taught(g);
  }
  private events(ev: N.Ev[], from: N.Note | null = null): void {
    const r = this.run, st = this.stage, quiet = this.demo;
    if (ev.some((e) => e.t === 'join' || e.t === 'leave')) st.sync(r);
    let shots = 0, best = 0;
    for (const e of ev) {
      if (e.t === 'shot') { st.shot(e.u, e.dmg, !!e.big); shots += e.dmg; best = Math.max(best, e.dmg); }
      else if (e.t === 'join') {
        const g = this.gained.get(e.u) ?? { from: e.u.n - e.k, lv: e.u.lv, fresh: e.fresh };
        this.gained.set(e.u, g);
        st.join(e.u, e.k, from);
      } else if (e.t === 'grow') {
        st.grow(e.u); if (!quiet) this.snd.fanfare(e.u.lv > 2);
        this.tip('grow', `${N.GROW[0]} of the same creature and it grows. Then ${N.GROW[1]}, then ${N.GROW[2]}.`);
        if (!quiet && e.u.lv >= 2 && !this.s.friends.includes(e.u.sp)) { this.s.friends.push(e.u.sp); this.save(); toast(`${SP[e.u.sp].name} can stand beside you from the start now`); }
      } else if (e.t === 'print') this.tip('good', 'Two Goods on the same creature also make it stay.');
      else if (e.t === 'leave') st.leave(e.sp);
      else if (e.t === 'block') { st.block(e.u); this.tip('block', 'A Guardian took that one for you. Now it rests a while.'); }
      else if (e.t === 'hurt') st.hurt(e.n);
      else if (e.t === 'heal') st.heal(e.u, e.n);
      else if (e.t === 'volley') { st.volley(e.why); if (!quiet) this.snd.surge(); }
      else if (e.t === 'down') {
        st.down();
        if (!quiet) { this.snd.kill(N.isBoss(r.wave)); this.snd.shatter(); this.shout('Driven off!', this.nextBeat < this.len - 3 ? 'The rest is free to catch' : 'Well done', true); }
      } else if (e.t === 'out') this.out();
    }
    if (shots && !quiet && best > r.top * 0.4) this.snd.hit(Math.min(0.75, shots / Math.max(1, r.full * 0.2)), false);
  }
  private key(e: KeyboardEvent): void {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    this.snd.unlock();
    const lane = ({ KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 } as Record<string, number>)[e.code];
    if (e.code === 'Escape' || e.code === 'KeyP') { if (this.paused) this.resume(); else if (this.mode === 'wave' || this.mode === 'lesson') this.pause(); return; }
    if ((this.mode === 'wave' || this.mode === 'lesson') && !this.paused && lane !== undefined) { e.preventDefault(); this.stage.keys = true; this.tap(lane, e.timeStamp); return; }
    if (/^Digit[1-4]$/.test(e.code)) this.sheet.querySelectorAll<HTMLButtonElement>('.pick')[lane]?.click();
  }

  // ------------------------------------------------------------ every frame
  private loop(t: number): void {
    requestAnimationFrame((q) => this.loop(q));
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000)), gap = t - this.last;
    this.last = t;
    if (this.paused) return;
    // Smooth matters more than sharp here: when a second of play goes too slowly, we draw a little less.
    if (gap < 200) { this.slow += (gap - this.slow) * 0.03; if (this.slow > 24 && this.stage.sharp > 1.5) { this.stage.sharp -= 0.5; this.slow = 16; } }
    const r = this.run, st = this.stage, now = performance.now();
    const top = this.bars.firstElementChild as HTMLElement;
    st.roof = this.demo ? Math.min(150, innerHeight * 0.12) : top.offsetHeight + 4; st.floor = this.demo ? 40 : st.keys ? 78 : 62; st.mute = this.demo;
    st.resize();
    if (this.demo) st.scenery(0.42, 'span2'); else if (this.mode !== 'end') st.scenery(Math.min(1, (r.wave - 1) / (N.DAWN - 1)), PLACES[Math.min(2, Math.floor((r.wave - 1) / N.BOSS_EVERY))]);
    // The page was away for a moment without telling us: do as after a pause.
    if (gap > 400 && this.mode === 'wave' && this.nextBeat > 0) this.align(0, this.beat - gap / this.ms);
    for (const n of this.notes) if (n.hold && !n.done && now > this.at(n)) this.t0 += now - this.at(n);
    if (this.mode === 'wave' || this.demo) this.play(now); else if (this.mode === 'lesson') this.late(now);
    st.frame(dt, r, this.notes, this.at, now, N.travel(r), N.hidden(r) && this.mode === 'wave', this.beat);
    if (!this.demo) this.gauges();
  }
  private late(now: number): void {
    const [, G] = this.span();
    for (const n of this.notes) if (!n.done && !n.hold) {
      if (this.demo) { if (now >= this.at(n)) this.grade(n, 'perfect', ''); } else if (now > this.at(n) + this.s.lag + G) this.grade(n, 'miss', 'Miss');
    }
  }
  private play(now: number): void {
    const r = this.run;
    this.late(now);
    const b = (now - this.t0) / this.ms;
    while (this.nextBeat <= b && this.nextBeat < this.len && !r.over) { this.events(N.beat(r, this.nextBeat < 0 ? this.nextBeat + N.LULL : this.nextBeat)); this.nextBeat++; }
    if (b < this.len || r.over || this.ending) return;
    if (this.demo) { r.prints = {}; this.demoWave(); return; }
    if (N.isBoss(r.wave) && r.hp > 0) {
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
    const r = this.run, f = r.full ? r.hp / r.full : 0, l = r.light / Math.max(1, r.max);
    this.wide += (f - this.wide) * 0.25;
    this.hp.style.transform = `scaleX(${this.wide.toFixed(4)})`; this.lamp.style.transform = `scaleX(${l.toFixed(4)})`;
    setText(this.lampNum, String(Math.ceil(r.light))); toggle(this.lamp, 'low', l < 0.35);
    setText(this.streak, r.streak > 2 ? `${r.streak} in a row` : '');
  }
  private hud(on: boolean): void { toggle(this.bars, 'none', !on); toggle(this.bars, 'bare', this.mode === 'lesson'); if (on) this.gauges(); }

  // ------------------------------------------------------------ between waves
  private finish(): void {
    const r = this.run;
    this.mode = 'rest'; this.ending = 1;
    const { bite, heal, ev } = N.close(r);
    this.events(ev);
    if (r.over) return;
    if (!this.demo) { this.s.best = Math.max(this.s.best, r.wave); for (const id of r.met) if (!this.s.met.includes(id)) this.s.met.push(id); this.save(); }
    this.tell('');
    if (bite) { this.snd.miss(); this.shout('The night bites', `${bite} light lost. Your side was not strong enough yet`); } else this.shout('Held!', `${heal ? `${heal} light back. ` : ''}${SP[r.road!.leader].name} joins you`);
    if (bite) this.tip('bite', 'What is left of the leader at the end costs you light. A stronger side costs you nothing.');
    setTimeout(() => {
      this.ending = 0;
      if (this.run !== r || this.mode !== 'rest') return;
      if (r.wave >= N.DAWN && !this.endless) this.dawn(); else this.charms();
    }, 1700);
  }
  /** Who you have, and how far each of them is from growing. */
  private side(): HTMLElement {
    const r = this.run;
    return h('div', { class: 'side' }, h('div', { class: 'unit lit', 'aria-label': `Light: ${Math.ceil(r.light)}` }, icon('lamp'), h('b', {}, String(Math.ceil(r.light))), h('i', {}, h('u', { style: `width:${Math.round((r.light / r.max) * 100)}%` }))), ...r.team.slice().sort((a, b) => N.powOf(b) - N.powOf(a)).map((u) => {
      const need = N.growAt(r, u.lv), was = u.lv ? N.growAt(r, u.lv - 1) : 0, g = this.gained.get(u), got = g ? u.n - g.from : 0;
      return h('div', { class: `unit${u.lv > 2 ? ' gold' : ''}`, style: `--c:${EL_COLOR[SP[u.sp].el]}`, 'aria-label': `${SP[u.sp].name}, ${u.n}` }, sprite(still(u.sp, Math.min(2, u.lv), u.lv > 2 ? 'gild' : 'own')), h('b', {}, `×${u.n}`), got > 0 ? h('em', {}, `+${got}`) : null, h('i', {}, h('u', { style: `width:${u.lv > 2 ? 100 : Math.round(((u.n - was) / (need - was)) * 100)}%` })));
    }));
  }
  private kin(): HTMLElement {
    const r = this.run;
    return h('div', { class: 'kin' }, ...WARDS.map((w) => {
      const n = N.kin(r, w), k = N.kinStep(r, w), next = N.KIN[k];
      return h('span', { class: k ? 'on' : '', style: `--c:${EL_COLOR[w]}`, title: N.KINSHIP[w].text }, icon(EL_ICON[w]), h('b', {}, next ? `${n}/${next}` : String(n)), h('small', {}, N.KINSHIP[w].text.replace('{v}', String(N.KINSHIP[w].v[Math.max(0, k ? k - 1 : 0)]))));
    }));
  }
  private charms(): void {
    const r = this.run, all = N.charmsFor(r);
    this.snd.song(songOf(r.wave + 1));
    this.show('pickone', [
      h('h2', {}, 'Choose a charm'), this.side(),
      h('div', { class: 'opts' }, ...all.map((c) => h('button', { class: `pick charm r${c.rare}`, onclick: () => { N.take(r, c.id); this.snd.buy(); N.next(r); this.roads(); } }, h('span', { class: 'med' }, icon(c.icon)), h('span', { class: 'tx' }, h('b', {}, c.name), h('small', {}, c.text)), c.rare ? h('em', {}, ['', 'Rare', 'Risky'][c.rare]) : null))),
      this.kin(),
    ]);
  }
  private roads(): void {
    const r = this.run, boss = N.isBoss(r.wave), first = !this.s.seen.includes('roads');
    if (first) { this.s.seen.push('roads'); this.save(); }
    const row = (id: string): HTMLElement => {
      const x = SP[id], u = r.team.find((q) => q.sp === id);
      return h('span', { class: 'who', style: `--c:${EL_COLOR[x.el]};--r:${RARITY[x.rarity].color}` }, h('span', { class: 'pic' }, sprite(still(id, u ? Math.min(2, u.lv) : 0))), h('span', { class: 'tx' }, h('b', {}, x.name, h('em', { class: 'rar' }, RARITY[x.rarity].name)), h('small', {}, icon(ROLE[x.role].icon), ROLE[x.role].text)), u ? h('em', { class: 'own', 'aria-label': u.lv > 2 ? `You have ${u.n}` : `You have ${u.n}, it grows at ${N.growAt(r, u.lv)}` }, h('b', {}, u.lv > 2 ? `×${u.n}` : `${u.n}/${N.growAt(r, u.lv)}`), u.lv > 2 ? 'golden' : 'to grow') : null);
    };
    this.show('pickone roads', [
      h('h2', {}, boss ? `${N.bossAt(r.wave).name} is coming` : 'Who do you let come?'),
      h('p', { class: 'sub' }, boss ? 'Choose who comes along.' : first ? 'They attack you next. Whoever you ward off perfectly is yours.' : `Wave ${r.wave}${this.endless ? '' : ` of ${N.DAWN}`}`),
      this.side(),
      h('div', { class: 'opts' }, ...r.roads.map((x) => h('button', { class: 'pick road', onclick: () => { this.snd.tap(); this.hide(); this.start(x); } }, h('span', { class: 'tw' }, icon(N.TWIST[x.twist].icon), h('b', {}, N.TWIST[x.twist].name), h('small', {}, `${x.notes} come. ${x.twist === 'plain' ? '' : N.TWIST[x.twist].text}`)), ...x.sp.map(row)))),
      this.kin(),
    ]);
  }

  // ------------------------------------------------------------ the end
  private out(): void {
    if (this.demo) return;
    this.ending = 1; this.mode = 'end';
    this.snd.song(''); this.snd.shatter();
    this.shout('The light is out', '');
    const r = this.run;
    setTimeout(() => { if (this.run === r) { this.ending = 0; this.over(false); } }, 1700);
  }
  private dawn(): void {
    const s = this.s, r = this.run, up = r.night >= s.night && s.night < 10;
    s.dawns++; if (up) { s.night = r.night + 1; this.pick = 0; }
    this.save();
    this.mode = 'end'; this.stage.leader(null); this.stage.scenery(1.2, 'home');
    this.snd.song('unbound'); this.snd.fanfare(true);
    this.over(true, up);
  }
  private over(won: boolean, up = false): void {
    const r = this.run, s = this.s, team = r.team.slice().sort((a, b) => b.dealt - a.dealt), hero = team[0];
    if (!won) { s.best = Math.max(s.best, r.wave - 1); for (const id of r.met) if (!s.met.includes(id)) s.met.push(id); this.save(); this.snd.song('home2'); }
    this.hud(false); this.tell('');
    const why = r.byMiss > r.byNight ? 'Most of your light went to misses.' : 'Most of your light went to leaders who were still standing. More copies of the same creature help.';
    this.show(won ? 'done won' : 'done', [
      h('h2', {}, won ? 'Dawn!' : this.endless ? `You held until hour ${r.wave - N.DAWN} after dawn` : `The light went out in wave ${r.wave}`),
      h('p', { class: 'sub' }, won ? (up ? `The gate held. Night ${s.night} is open now, and it is harder.` : 'The gate held.') : why),
      h('div', { class: 'parade' }, ...team.slice(0, 7).map((u) => h('span', { class: u === hero ? 'hero' : '' }, sprite(still(u.sp, Math.min(2, u.lv), u.lv > 2 ? 'gild' : 'own')), h('b', {}, `×${u.n}`)))),
      h('div', { class: 'stats' }, ...([['On your side', r.team.reduce((a, u) => a + u.n, 0)], ['Perfects', r.perfects], ['Best row', r.best], ['Hardest hit', fmt(r.top)]] as const).map(([a, b]) => h('span', {}, h('b', {}, String(b)), h('small', {}, a)))),
      hero ? h('p', { class: 'sub' }, `${SP[hero.sp].name} did the most: ${fmt(hero.dealt)} damage.`) : null,
      won ? h('button', { class: 'big', onclick: () => { this.endless = true; this.mode = 'rest'; this.hide(); this.hud(true); this.snd.tap(); this.charms(); } }, icon('sunrise'), 'One more hour') : h('button', { class: 'big', onclick: () => this.begin() }, icon('rotate-ccw'), 'Once more'),
      h('div', { class: 'mini' }, h('button', { class: 'chip', onclick: () => void this.share(won) }, icon('share'), 'Send this night to a friend'), h('button', { class: 'chip', onclick: () => { this.snd.tap(); this.title(); } }, icon('chevron-left'), 'Title')),
    ]);
  }
  /** The same creatures come to whoever opens the link. */
  private async share(won: boolean): Promise<void> {
    const r = this.run, url = location.href.split('#')[0] + K.invite(r.night, r.seed), text = `${won ? 'I held the gate until dawn' : `My light went out in wave ${r.wave}`} with ${r.team.reduce((a, u) => a + u.n, 0)} creatures on my side. Can you do better on the same night?`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Night at the Gate', text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast('Copied. Paste it anywhere.'); }
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) toast('This browser does not let me copy. The address bar has the link now.'); if (location.hash !== K.invite(r.night, r.seed)) history.replaceState(null, '', K.invite(r.night, r.seed)); }
  }

  // ------------------------------------------------------------ sheets and pause
  private show(cls: string, kids: (Node | null)[]): void {
    this.sheet.className = `sheet ${cls}`;
    toggle(this.bars, 'away', true); this.word.className = 'word';
    this.sheet.replaceChildren(h('div', { class: 'in' }, ...kids));
    this.sheet.scrollTop = 0;
  }
  private hide(): void { this.sheet.className = 'sheet none'; toggle(this.bars, 'away', false); this.sheet.replaceChildren(); (document.activeElement as HTMLElement | null)?.blur?.(); }
  private pause(): void {
    if (this.paused || (this.mode !== 'wave' && this.mode !== 'lesson')) return;
    this.paused = performance.now();
    this.snd.pause();
    this.show('stop', [
      h('h2', {}, 'Paused'), this.side(),
      h('button', { class: 'big', onclick: () => this.resume() }, icon('play'), 'Go on'),
      this.run.charms.length ? h('div', { class: 'have' }, ...[...new Set(this.run.charms)].map((c) => h('span', {}, icon(N.CHARM[c].icon), h('b', {}, N.CHARM[c].name), h('small', {}, N.CHARM[c].text)))) : null,
      h('div', { class: 'mini' },
        h('button', { class: 'chip', onclick: () => { this.s.sound = !this.s.sound; this.save(); this.levels(); const t = this.paused; this.paused = 0; this.pause(); this.paused = t; } }, icon(this.s.sound ? 'volume-2' : 'volume-x'), this.s.sound ? 'Sound on' : 'Sound off'),
        h('button', { class: 'chip', onclick: () => { this.paused = 0; this.snd.unlock(); this.title(); } }, icon('chevron-left'), 'Give up this night')),
    ]);
  }
  private resume(): void {
    if (!this.paused) return;
    const was = this.paused, r = this.run, started = this.t0 < was + 1e6;
    this.hide(); this.snd.unlock();
    // Wait until the music really plays again before putting the beats back on it.
    const born = performance.now(), go = (): void => {
      if (this.run !== r) return;
      if (this.s.sound && !this.snd.bar() && performance.now() - born < 700) { setTimeout(go, 30); return; }
      const p = (was - this.t0) / this.ms;
      this.paused = 0; this.last = performance.now();
      if (this.mode === 'lesson') this.t0 += performance.now() - was; else if (started) { if (p > 0) this.align(0, p); else this.align(N.travel(r) + 250); }
    };
    go();
  }
}

const start = (): void => {
  const night = new Night(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { night, core: N });
};
Promise.race([document.fonts.load('800 16px "Baloo 2"'), new Promise((r) => setTimeout(r, 900))]).then(start, start);
