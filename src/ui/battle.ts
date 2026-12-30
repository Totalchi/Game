import { isRegalia } from '../core/regalia';
import { EL_NAME, FEARS, FLOW, FLOW_MAX, INTENT, REACTION, SP, TRAIT, ULTIMATE_LEVEL, WARDS, type Fx, type Move, type Ward } from '../core/data';
import { autoPick, fellTo, HUM, humTier, keenOf, RULES, type Ev, type Fight, type Grade, type Unit } from '../core/fight';
import { feel, late } from '../core/actions';
import { TWIST, twistLine, twistTag, type TwistId } from '../core/hard';
import type { Happening, Lesson } from '../core/lessons';
import { LAW, lawLine, lawMark, lawTag, type Law } from '../core/laws';
import { fmt } from '../core/num';
import { still } from './creatures';
import { big, h, icon, keyed, named, said, setText, sprite, toggle, unit } from './dom';
import { figure, finger, first, learn, letter } from './keyboard';
import { Scene } from './scene';
import { EL_COLOR, EL_DARK } from './theme';
import { Timing, windows } from './timing';
import { gear, lying } from './gear';
import { glyph } from './panels';
import { portrait } from './portraits';
import { ASIDES, TUNES, TUNE_SECS } from '../core/acts';
import type { App } from './app';

type Wait = number | (() => boolean);
type Flow = Generator<Wait, void, unknown>;
type Want = { k: 'bind' } | { k: 'move'; i: number } | { k: 'end' } | { k: 'flask' };
export interface Job {
  fight: Fight;
  title: string;
  land: string;
  region: number;
  boss: boolean;
  /** Teach the basics during this fight. */
  lesson: number;
  stage: number;
  /** Whether Auto may help here: only where you have won by hand before. */
  auto: boolean;
  /** Whether Resonance raises the spoils of this fight. */
  pays: boolean;
  /** An exercise in Wren's yard. */
  drill?: Lesson;
  done: (won: boolean, f: Fight) => void;
}
const FX_TEXT: Record<Fx[0], (v: number) => string> = {
  burn: () => 'burn', weak: () => 'weaken', expose: () => 'expose', regen: () => 'regrow', taunt: () => 'taunt', shield: (v) => `shield ${Math.round(v * RULES.shield * 100)}%`, heal: (v) => `heal ${Math.round(v * RULES.heal * 100)}%`,
  focus: (v) => `+${v} focus`, spirit: (v) => `+${v} spirit`, break: (v) => `−${v} guard`, leech: () => 'drain', cleanse: () => 'cleanse',
  detonate: () => 'burn explodes', strip: (v) => `removes its trait for ${v} round${v > 1 ? 's' : ''}`, stagger: () => 'cancels its next action', again: () => 'acts again', flow: () => 'builds up fully',
};
/** A law in full: what it does, and what to do about it. */
/** A rule of a stage on Hard, in full. */
export const twistBox = (q: TwistId): HTMLElement => h('div', { class: 'lawbox twist' }, icon(TWIST[q].icon), h('b', {}, TWIST[q].name), h('p', {}, TWIST[q].text), h('p', { class: 'how' }, TWIST[q].answer));
export const lawBox = (q: Law): HTMLElement => h('div', { class: 'lawbox' }, icon(LAW[q].icon), h('b', {}, LAW[q].name), h('p', {}, LAW[q].text), h('p', { class: 'how' }, LAW[q].answer));
export const moveText = (m: Move): string => [m.pow ? `${m.hits > 1 ? `${m.hits} hits, ` : ''}${m.aim === 'foes' ? 'all foes' : ''}`.replace(/, $/, '') : ({ team: 'whole team', self: 'itself', ally: 'one ally', foe: 'one foe', foes: 'all foes' } as const)[m.aim], ...m.fx.map(([k, v]) => FX_TEXT[k](v))].filter(Boolean).join(', ');

/** Order on screen: the ultimate stands last. */
const ORDER = [0, 1, 3, 2];
/** Where the false ring goes: on any of the other three signs. */
const other = (w: Ward): Ward => { const x = WARDS.filter((q) => q !== w); return x[Math.floor(Math.random() * x.length)]; };
export const KIND = ['Light', 'Heavy', 'Ultimate', 'Trick'];
interface MoveBtn { el: HTMLElement; name: HTMLElement; cost: HTMLElement; dmg: HTMLElement; note: HTMLElement; tags: HTMLElement }
/** The battle screen. A small script (a generator) walks through the fight; every pause in it is a yield. */
export class BattleView {
  readonly el: HTMLElement;
  private scene: Scene;
  private timing: Timing;
  private job: Job | null = null;
  private flow: Flow | null = null;
  private wait: Wait = 0;
  private want: Want | null = null;
  private e: Record<string, HTMLElement> = {};
  private heroCards: { u: Unit; el: HTMLElement; hp: HTMLElement; num: HTMLElement; sp: HTMLElement; tag: HTMLElement; flow: HTMLElement; mark: HTMLElement }[] = [];
  private moveBtns: MoveBtn[] = [];
  private sel = 0;
  private target = 0;
  private busy = false;
  /** How many falls the line under the fight has told of. */
  private fell = 0;
  private taught = new Set<string>();
  /** Where you are in an exercise, how often you did what it asks, and whether that was all. */
  private step = 0;
  private times = 0;
  private passed = false;
  private tell = false;
  private lit: Element | null = null;

  constructor(private app: App) {
    const e = this.e, cv = h('canvas', { class: 'bscene', 'aria-label': 'The battle' });
    e.title = h('b', {});
    e.waves = h('span', { class: 'waves' });
    e.auto = h('button', { class: 'bchip', onclick: () => this.opt('auto') }, icon('repeat'), 'Auto');
    e.fast = h('button', { class: 'bchip fast', onclick: () => this.opt('fast') }, icon('chevrons-right'), 'Fast');
    e.banner = h('div', { class: 'banner' });
    e.humFill = h('i', {});
    e.humPay = h('b', {});
    e.hum = h('div', { class: 'hum', role: 'status', 'aria-label': 'Resonance' }, h('span', { class: 'humbar' }, e.humFill, ...HUM.tiers.map((t) => h('u', { style: `left:${t}%` }))), h('span', { class: 'humtag' }, icon('audio-waveform'), h('span', {}, 'Spoils'), e.humPay));
    e.bindNote = h('small', {});
    e.bindName = h('b', {});
    e.bind = h('button', { class: 'bind', onclick: () => this.ask({ k: 'bind' }) }, icon('heart-handshake'), h('span', {}, e.bindName, e.bindNote), h('kbd', { 'aria-hidden': 'true' }, 'B'));
    e.coach = h('div', { class: 'coach', role: 'status' });
    e.aside = h('div', { class: 'baside', role: 'status' });
    e.drillText = h('p', { 'aria-live': 'polite' });
    e.drillDots = h('div', { class: 'drilldots' });
    e.drillOk = h('button', { class: 'btn', 'data-go': true, onclick: () => { this.app.snd.tap(); this.told({ k: 'ok' }); } }, 'I see');
    e.drill = h('div', { class: 'drill', role: 'status' }, h('span', { class: 'pface' }, sprite(portrait('wren'))), h('div', {}, e.drillText, e.drillDots), e.drillOk);
    e.hint = h('p', { class: 'bhint' });
    e.lawName = h('b', {});
    e.lawText = h('span', {});
    e.lawIcon = h('span', { class: 'lawicon' });
    e.law = h('button', { class: 'lawbar', 'aria-label': 'The law of this boss', onclick: () => this.explain() }, e.lawIcon, h('span', {}, e.lawName, e.lawText), h('kbd', { 'aria-hidden': 'true' }, 'R'));
    e.twists = h('div', { class: 'twistbar' });
    e.heroes = h('div', { class: 'heroes' });
    e.moves = h('div', { class: 'moves' });
    e.pips = h('div', { class: 'focus', 'aria-label': 'Focus' });
    e.flask = h('button', { class: 'flask', 'aria-label': 'Healing flask', onclick: () => this.ask({ k: 'flask' }) }, icon('flask-round'), h('b', {}), h('kbd', { 'aria-hidden': 'true' }, 'H'));
    e.endSub = h('small', {});
    e.end = h('button', { class: 'endturn', onclick: () => this.ask({ k: 'end' }) }, h('b', {}, 'End turn'), e.endSub, h('kbd', { 'aria-hidden': 'true' }, 'E'));
    const pad = h('canvas', { class: 'timing', 'aria-label': said('Tap when the ring lands') });
    for (const i of ORDER) {
      const name = h('b', {}), cost = h('span', { class: 'mcost' }), dmg = h('span', { class: 'mdmg' }), note = h('small', {}), tags = h('span', { class: 'mtags' }), cap = h('kbd', { 'aria-hidden': 'true' }, 'ASDF'[ORDER.indexOf(i)]);
      e.first ??= cap;
      const el = h('button', { class: `move m${i}`, onclick: () => this.ask({ k: 'move', i }) }, h('span', { class: 'mtop' }, name, cost), dmg, note, tags, cap);
      this.moveBtns[i] = { el, name, cost, dmg, note, tags };
      e.moves.append(el);
    }
    e.cmd = h('div', { class: 'cmd' }, h('div', { class: 'cmdrow' }, e.pips, e.flask, e.end), e.moves, pad);
    const panel = h('section', { class: 'bpanel' }, e.law, e.twists, e.hint, e.heroes, e.cmd);
    this.el = h('div', { class: 'battle' }, h('section', { class: 'bstage' }, cv,
      h('header', { class: 'btop' }, h('button', { class: 'bchip sq', 'aria-label': 'Leave the fight', onclick: () => this.leave() }, icon('x')), h('div', { class: 'btitle' }, e.title, e.waves), e.auto, e.fast), e.aside, e.banner, e.hum, e.bind, e.coach), e.drill,
    panel);
    const kit = gear(), roof = (): number => Math.max(e.auto.getBoundingClientRect().bottom || 48, lying() ? e.drill.getBoundingClientRect().bottom : 0) - cv.getBoundingClientRect().top;
    // What a foe is about to do takes one line, and with a trait it may take two. A phone on its side has no height to spare: there that line stands at the top, and only what is on your side costs your side room.
    const top = (x: HTMLElement): number => (x.offsetHeight ? x.getBoundingClientRect().top : 1e4);
    this.scene = kit.scene(cv, roof, () => {
      const end = cv.getBoundingClientRect().bottom;
      if (lying()) { const low = top(e.moves) - 3; return [end - Math.min(low, top(e.heroes), top(e.law), top(e.twists), this.job?.drill ? top(e.hum) : 1e4), end - low, e.heroes.getBoundingClientRect().left]; }
      const y = end - (big() ? Math.min(top(e.heroes), top(e.moves) - unit() * (this.traits ? 48 : 32)) : Math.min(top(panel), top(e.drill)) - e.hum.offsetHeight);
      return [y, y, 0];
    });
    this.timing = kit.timing(pad);
    this.timing.seats = () => { const r = e.moves.getBoundingClientRect(); return [0.5, 1.5, 2.5, 3.5].map((k) => [r.left + (r.width * k) / 4, r.top + r.height / 2]); };
    cv.addEventListener('pointermove', (ev) => { const u = this.job && ev.pointerType === 'mouse' ? this.scene.pick(ev.clientX, ev.clientY) : null; this.scene.hover = u && !u.acted ? u.uid : 0; cv.style.cursor = u ? 'pointer' : ''; });
    this.timing.onTap = () => app.snd.unlock();
    this.timing.onOff = (ms) => { if (!app.s.opts.relax) late(app.s, ms); this.timing.lag = app.s.hand[2]; };
    cv.addEventListener('pointerdown', (ev) => {
      const u = this.scene.pick(ev.clientX, ev.clientY);
      if (!u || !this.job) return;
      if (u.hero) { if (!u.acted) this.sel = this.job.fight.heroes.indexOf(u); } else this.target = u.uid;
      app.snd.tap();
      this.refresh();
    });
    const ro = new ResizeObserver(() => this.measure());
    ro.observe(cv);
    ro.observe(pad);
    // On a phone the boards say how much of the field is left.
    ro.observe(panel);
    ro.observe(e.drill);
    window.addEventListener('keydown', (ev) => this.key(ev));
  }
  get active(): boolean {
    return this.job !== null;
  }
  /** Whether anybody in this fight has a trait, or gets one. */
  private get traits(): boolean { return !!this.job?.fight.waves.some((w) => w.some((x) => x.trait || x.next)); }
  private measure(): void {
    this.scene.resize();
    this.timing.resize();
  }
  /** What a move does, under its number. A phone gives a long line two rows, and if that is not enough the kind of move goes: its place says that too. */
  private about(b: MoveBtn, kind: string, what: string): void {
    const n = b.note, up = (t: string): string => t.slice(0, 1).toUpperCase() + t.slice(1), all = up([kind, what].filter(Boolean).join(', ')), key = `${all}${innerWidth}${b.tags.children.length > 1}`;
    if (n.dataset.v === key) return;
    n.dataset.v = key;
    setText(n, all);
    toggle(b.el, 'long', false);
    if (big() || n.scrollWidth <= n.clientWidth) return;
    toggle(b.el, 'long', true);
    if (what && n.scrollHeight > n.clientHeight + 2) setText(n, up(what));
  }
  /** Auto is playing right now. */
  private get auto(): boolean {
    return !!this.job?.auto && this.app.s.opts.auto;
  }
  private opt(k: 'auto' | 'fast'): void {
    if (k === 'auto' && this.job && !this.job.auto) {
      this.app.snd.deny();
      this.coach(this.job.fight.hard ? 'The first win with its rule is yours to do. After that Auto may fight here.' : (this.job.stage > 0 && this.job.stage <= this.app.s.best) || (!this.job.stage && this.job.fight.foes.some((x) => x.stray)) ? 'A stray wants to be bound by hand. No Auto here.' : this.job.stage > 0 ? 'Win this stage yourself first. After that Auto can gather here for you.' : 'This one is yours to fight. Auto only gathers where you have won before.');
      return;
    }
    this.app.s.opts[k] = !this.app.s.opts[k];
    // Someone who switches Auto on in the middle of a lesson does not want to be waited for.
    if (k === 'auto' && this.app.s.opts.auto && this.timing.busy) { this.timing.hold = false; this.timing.auto ??= () => 'good'; }
    if (k === 'auto' && !this.app.s.opts.auto) this.timing.auto = null;
    this.app.snd.tap();
    this.refresh();
  }
  private leave(): void {
    if (!this.job) return;
    if (this.job.drill) { this.app.snd.tap(); this.finish(false); return; }
    this.app.confirm('Leave this fight?', this.job.title === 'Siege' ? 'The Wraiths come back in an hour and a half.' : this.job.title === 'At the gate' ? 'They wait for you, so you can try again right away.' : this.app.s.run && this.job.title.startsWith('Floor') ? 'Your Descent ends here and you keep what you earned.' : 'You keep nothing from it, but lose nothing either.', 'Leave', () => this.finish(false));
  }
  private key(ev: KeyboardEvent): void {
    // Together with Ctrl, Alt or Cmd a key belongs to the browser.
    if (!this.job || ev.repeat || this.app.blocked || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (learn(ev)) this.caps();
    const k = letter(ev), n = figure(ev), i = n > 0 && n < 5 ? n - 1 : finger(ev);
    this.app.snd.unlock();
    if (this.timing.mode === 'ward' && i >= 0) this.timing.tap((['ember', 'tide', 'bloom', 'storm'] as const)[i]);
    else if (this.timing.mode === 'strike' && (k === ' ' || i >= 0)) this.timing.tap(null);
    else if (i >= 0) this.ask({ k: 'move', i: ORDER[i] });
    else if (k === 'e') this.ask({ k: 'end' });
    else if (k === 'b') this.ask({ k: 'bind' });
    else if (k === 'h' && this.job.fight.flasks > 0) this.ask({ k: 'flask' });
    else if (k === 'r') this.explain();
    else if (k === 't') this.rules();
    else if (k === 'escape') this.leave();
    else if (k === 'tab' || k === 'arrowright' || k === 'arrowleft') this.foeBeside(k === 'arrowleft' || (k === 'tab' && ev.shiftKey) ? -1 : 1);
    else if (k === 'arrowdown' || k === 'arrowup') this.ownBeside(k === 'arrowup' ? -1 : 1);
    else return;
    ev.preventDefault();
  }
  /** What is printed on the first key under the left hand differs from keyboard to keyboard. */
  private caps(): void {
    setText(this.e.first, first());
    this.timing.keys = keyed() ? [first(), 'S', 'D', 'F'] : null;
  }
  /** The next Wraith to aim at, from left to right as they stand. */
  private foeBeside(d: number): void {
    const x = (u: Unit): number => this.scene.where(u.uid)?.[0] ?? 0, up = this.job!.fight.up.slice().sort((a, b) => x(a) - x(b)), i = up.findIndex((u) => u.uid === this.target);
    this.target = up[(i + d + up.length) % up.length]?.uid ?? 0;
    this.refresh();
  }
  /** The next creature of yours that has not acted yet. */
  private ownBeside(d: number): void {
    const all = this.job!.fight.heroes, n = all.length;
    if (this.busy) return;
    for (let k = 1; k < n; k++) {
      const i = (this.sel + d * k + n * k) % n;
      if (all[i].hp > 0 && !all[i].acted) { this.sel = i; this.app.snd.tap(); this.refresh(); return; }
    }
  }

  start(job: Job): void {
    this.job = job;
    this.sel = 0;
    this.want = null;
    this.wait = 0;
    const f = job.fight, e = this.e;
    setText(e.title, job.title);
    e.title.style.setProperty('--n', String(job.title.length));
    toggle(this.el, 'simple', this.simple);
    toggle(e.law, 'none', !f.judge);
    toggle(e.twists, 'none', !f.hard);
    toggle(this.el, 'nightfall', f.hard);
    toggle(this.el, 'hastraits', this.traits);
    e.twists.replaceChildren(...f.twists.map((q, i) => h('button', { class: 'twistchip', 'aria-label': `${TWIST[q].name}, a rule of this stage`, onclick: () => this.rules() }, icon(TWIST[q].icon), h('span', {}, h('b', {}, TWIST[q].name), h('small', {})), i ? null : h('kbd', { 'aria-hidden': 'true' }, 'T'))));
    this.murmured = this.hushIn = this.clock = this.tune = 0; e.aside.classList.remove('on');
    this.heroCards = f.heroes.map((u, i) => {
      const hp = h('i', {}), num = h('small', {}), sp = h('i', {}), tag = h('em', {}), guard = h('span', { class: 'gmark' }, icon('shield')), mark = h('span', { class: 'lmark' }), flow = h('span', { class: 'flow', title: FLOW[SP[u.sp].role].name }, ...Array.from({ length: FLOW_MAX }, () => h('i', {})));
      const el = h('button', { class: 'hero', style: `--c:${EL_COLOR[u.el]};--d:${EL_DARK[u.el]}`, 'aria-label': u.name, onclick: () => { if (u.hp > 0 && !this.busy) { this.sel = i; this.app.snd.tap(); this.refresh(); } } },
        h('span', { class: 'hpic' }, sprite(still(u.sp, u.form, u.skin)), guard), h('span', { class: 'hinfo' }, named('b', u.name), h('span', { class: 'bar hpbar' }, hp), h('span', { class: 'bar spbar' }, sp), num), flow, tag, mark);
      return { u, el, hp, num, sp, tag, flow, mark };
    });
    e.heroes.replaceChildren(...this.heroCards.map((c) => c.el));
    this.coach('');
    this.scene.shakeOn = this.app.shakeOn;
    this.timing.ease = this.app.s.opts.relax ? 1.7 : 1;
    this.fell = 0;
    this.timing.span = windows(job.drill ? 1 : job.stage, job.region, f.hard);
    this.timing.lag = this.app.s.hand[2];
    this.caps();
    toggle(e.auto, 'locked', !job.auto);
    e.auto.replaceChildren(icon(job.auto ? 'repeat' : 'lock'), 'Auto');
    e.hum.className = `hum${f.hum ? '' : ' t0'}`;
    toggle(e.hum, 'none', job.drill ? !job.drill.hum : job.lesson === 1 || !job.pays);
    toggle(e.auto, 'none', !!job.drill);
    toggle(this.el, 'indrill', !!job.drill);
    this.passed = false;
    this.tell = false;
    this.step = -1;
    this.measure();
    this.scene.start(f, job.land);
    this.target = f.up[0]?.uid ?? 0;
    this.flow = this.script();
    this.refresh();
    if (job.drill) this.ahead();
  }
  /** The next step of the exercise, or the end of it. */
  private ahead(): void {
    const d = this.job!.drill!, f = this.job!.fight, e = this.e, x = d.steps[++this.step];
    this.times = 0;
    this.lit?.classList.remove('cue');
    this.lit = null;
    if (!x) { this.passed = true; this.tell = false; setText(e.drillText, 'Well done.'); toggle(e.drillOk, 'none', true); e.drillDots.replaceChildren(); return; }
    x.set?.(f);
    setText(e.drillText, x.say);
    toggle(e.drillOk, 'none', !!x.when);
    e.drillDots.replaceChildren(...(x.n ? Array.from({ length: x.n }, () => h('i', {})) : []));
    e.drill.animate([{ transform: 'translateY(-6px)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 220 });
    this.lit = x.at ? this.el.querySelector(x.at) : null;
    this.lit?.classList.add('cue');
    this.tell = true;
    this.refresh();
  }
  /** Something happened. Is it what Wren asked for? */
  private told(x: Happening): void {
    const s = this.job?.drill?.steps[this.step];
    if (!s || this.passed || !(s.when ? s.when(x, this.job!.fight) : x.k === 'ok')) return;
    this.times++;
    [...this.e.drillDots.children].forEach((c, i) => toggle(c, 'on', i < this.times));
    if (this.times < (s.n ?? 1)) return;
    if (s.when) this.app.snd.rise(1);
    this.ahead();
  }
  private ask(w: Want): void {
    if (this.busy || !this.job || this.app.blocked || this.passed) return;
    const f = this.job.fight, step = this.job.drill?.steps[this.step];
    // Wren is explaining something. First hear it out.
    if (step && !step.when) { this.app.snd.deny(); this.e.drillOk.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260 }); return; }
    if (w.k === 'bind' && !this.stray()) return;
    if (w.k === 'move') {
      if (this.simple && w.i > 1) return;
      const u = f.heroes[this.sel];
      if (!u || !f.canUse(u, w.i)) {
        this.app.snd.deny();
        const m = u && u.moves[w.i];
        this.e.hint.classList.add('say');
        // On a phone on its side both stand in the same place, and this answers what you just did.
        if (lying()) this.coach('');
        setText(this.e.hint, u && f.holds(u) && !u.acted && f.focus < f.price(u, w.i) ? `She holds ${u.name} by the hand. Pulling it loose takes ${f.price(u, w.i)} focus with this move.` : u && f.mute(u) ? `${u.name} is silent this round: it had the last word. It guards.` : !u || u.acted ? 'This creature already acted. Pick another one.' : w.i === 3 && u.cool > 0 ? `Tricks need rest. Ready in ${u.cool} round${u.cool > 1 ? 's' : ''}.` : w.i === 3 && f.focus >= m!.cost ? 'Use this after another creature has acted.' : w.i === 2 ? (u.lv < ULTIMATE_LEVEL ? `Ultimates open at level ${ULTIMATE_LEVEL}.` : 'Fill the spirit bar to use this.') : `Needs ${m!.cost} focus. End your turn to get focus back.`);
        return;
      }
    }
    this.want = w;
  }
  /** The stray that can be bound right now. */
  private stray(): Unit | null {
    const f = this.job?.fight;
    return f?.foes.find((x) => f.bindable(x)) ?? null;
  }
  /** Three rings, each a little quicker. */
  private *binding(u: Unit): Flow {
    const f = this.job!.fight, need = f.bindNeed(u), got: Grade[] = [];
    this.timing.mode = 'strike';
    this.timing.strikeAt = [this.timing.cv.clientWidth / 2, 0];
    this.ringOn(u);
    this.refresh();
    this.scene.dim(true);
    this.app.snd.surge();
    const score = (): number => got.reduce((a, g) => a + (g === 'perfect' ? 2 : g === 'good' ? 1 : 0), 0);
    yield 0.4;
    for (let k = 0; k < 3; k++) {
      this.coach(`Bind ${u.name}: ${score()} of ${need}. Perfect gives 2, Good gives 1.`);
      let g: Grade | null = null;
      this.timing.auto = this.auto ? () => (Math.random() < 0.7 ? 'good' : 'miss') : null;
      this.timing.start(u.el, [820, 640, 520][k] * this.slow, (x) => { g = x; });
      yield () => g !== null;
      got.push(g!);
      this.sound(g!, true);
      yield 0.12;
    }
    this.coach('');
    this.timing.mode = 'off';
    this.timing.auto = null;
    this.scene.dim(false);
    const ok = f.bind(u, got);
    if (ok) { this.app.snd.fanfare(true); if (!this.job!.drill) this.app.tamed(u, this.job!.stage); } else this.app.snd.miss();
    yield* this.play();
    yield ok ? 1.1 : 0.6;
  }
  private finish(won: boolean): void {
    const j = this.job;
    if (!j) return;
    this.job = null;
    this.flow = null;
    this.moveBtns[0].el.classList.remove('cue');
    this.lit?.classList.remove('cue');
    this.app.snd.hush();
    this.timing.clear();
    this.timing.mode = 'off';
    this.timing.hold = false;
    this.timing.auto = null;
    delete this.el.dataset.strike;
    this.scene.dim(false);
    j.done(won, j.fight);
  }

  // ------------------------------------------------------------ the script of a fight
  private *script(): Flow {
    const f = this.job!.fight;
    yield* this.play();
    yield 0.5;
    if (this.job!.boss) { this.banner(f.foes[0].name, 'boss'); this.app.snd.kill(true); yield 1.3; if (f.judge && !this.app.s.seen.includes('l' + f.judge.law)) { this.app.s.seen.push('l' + f.judge.law); this.explain(); yield 0.1; } }
    // Somebody else's creature in regalia makes an entrance: that is what regalia are for.
    const grand = f.foes.find((u) => isRegalia(u.skin));
    if (grand && this.scene.entrance(grand.uid)) { this.banner(SP[grand.sp].name, 'ult low'); this.app.snd.regal(); yield 1.05; }
    // A rule you have not met yet is said once, before anything happens.
    if (f.twists.some((q) => !this.app.s.seen.includes('w' + q))) { for (const q of f.twists) if (!this.app.s.seen.includes('w' + q)) this.app.s.seen.push('w' + q); this.rules(); yield 0.1; }
    while (!this.passed && (f.phase === 'player' || f.phase === 'enemy')) {
      if (f.phase === 'player') yield* this.mine();
      else yield* this.theirs();
    }
    yield f.phase === 'won' || this.passed ? 0.7 : 0.9;
    this.finish(f.phase === 'won' || this.passed);
  }
  private *mine(): Flow {
    const f = this.job!.fight;
    this.timing.mode = 'off';
    this.scene.attacker = 0;
    const round = f.round;
    this.told({ k: 'turn' });
    if (f.tolls) { this.banner('The bell tolls', 'boss'); this.app.snd.surge(); yield 0.5; }
    if (f.heroes[this.sel]?.acted || !(f.heroes[this.sel]?.hp > 0) || f.mute(f.heroes[this.sel])) this.nextHero();
    while (f.phase === 'player' && f.round === round && !this.passed) {
      this.aim();
      this.busy = false;
      this.refresh();
      this.teach();
      if (!f.canAct && !this.stray() && !(f.flasks > 0 && f.live.some((u) => u.hp < u.max * 0.6))) { yield 0.35; this.busy = true; this.over(); yield* this.play(); return; }
      if (this.auto) {
        yield 0.22;
        if (!this.want && this.stray()) this.want = { k: 'bind' };
        if (!this.want) {
          const low = f.live.find((u) => u.hp < u.max * 0.3);
          if (low && f.flasks > 0) { f.flask(low); yield* this.play(); continue; }
          const p = autoPick(f);
          if (!p) this.want = { k: 'end' };
          else { this.sel = f.heroes.indexOf(p.h); if (p.t && !p.t.hero) this.target = p.t.uid; this.want = { k: 'move', i: p.i }; }
        }
      } else yield () => this.want !== null || this.auto || this.passed;
      const w = this.want as Want | null;
      if (!w) continue;
      this.want = null;
      this.busy = true;
      if (w.k === 'bind') { const x = this.stray(); if (x) yield* this.binding(x); continue; }
      if (w.k === 'end') { this.over(); yield* this.play(); return; }
      if (w.k === 'flask') {
        const t = f.live.reduce((a, u) => (u.hp / u.max < a.hp / a.max ? u : a)), u = f.heroes[this.sel];
        if (f.flask(u && u.hp > 0 && u.hp < u.max * 0.6 ? u : t)) { this.app.snd.buy(); yield* this.play(); } else this.app.snd.deny();
        continue;
      }
      yield* this.use(f.heroes[this.sel], w.i);
      this.nextHero();
    }
  }
  private over(): void {
    const f = this.job!.fight;
    this.told({ k: 'over', rest: f.live.filter((x) => !x.acted).length });
    f.endTurn();
  }
  private *use(u: Unit, i: number): Flow {
    const f = this.job!.fight, o = this.app.s.opts, t = f.unit(this.target) ?? null;
    this.moveBtns[0].el.classList.remove('cue');
    if (!f.canUse(u, i)) return;
    const r = this.moveBtns[i].el.getBoundingClientRect(), c = this.timing.cv.getBoundingClientRect();
    this.timing.strikeAt = [r.left + r.width / 2 - c.left, 0];
    this.el.dataset.strike = '1';
    const targets = f.targetsOf(u, i, t), mv = f.moveOf(u, i);
    const n = f.begin(u, i, t);
    this.told({ k: 'use', u, i });
    this.coach('');
    this.refresh();
    this.timing.mode = 'strike';
    if (i === 2) { this.scene.dim(true); this.app.snd.surge(); this.scene.grand = true; const grand = !(this.auto && o.fast) && this.scene.entrance(u.uid); this.banner(mv.name, grand ? 'ult low' : 'ult'); if (grand) this.app.snd.regal(); yield grand ? 1.05 : 0.75; }
    f.take();
    for (let k = 0; k < n; k++) {
      if (mv.pow > 0 && !f.up.length) { f.strike('miss'); continue; }
      const aim = targets.find((x) => !x.hero && x.hp > 0) ?? f.up[0] ?? targets[0];
      let g: Grade | null = null;
      const lesson = this.job!.lesson === 1 && !this.auto && !this.taught.has('strike'), ms = (k ? 430 : 640) * this.sway * (this.auto && o.fast ? 0.6 : 1) * this.slow;
      this.timing.hold = lesson || this.waits('strike');
      if (lesson) this.coach(said('Now tap again, right when the ring lands on the circle.'));
      this.timing.auto = this.auto ? () => (Math.random() < 0.6 ? 'good' : 'miss') : null;
      this.ringOn(aim);
      this.timing.start(u.el, ms, (x) => { g = x; });
      // Lunge a little before the ring lands, so the hit and the tap meet.
      yield Math.max(0.05, ms / 1000 - 0.14);
      this.scene.lungeAt(u.uid, mv.pow || mv.aim === 'foe' ? aim.uid : u.uid);
      yield () => g !== null;
      if (lesson) { if (g !== 'miss') this.taught.add('strike'); this.timing.hold = false; this.coach(g === 'miss' ? 'Too early. Wait until the ring lands.' : ''); this.timing.clear(); }
      f.strike(g!);
      this.sound(g!, true);
      yield* this.play();
    }
    this.scene.dim(false);
    this.scene.grand = false;
    this.timing.mode = 'off';
    this.timing.auto = null;
    delete this.el.dataset.strike;
    yield 0.18;
  }
  /** With a whole window to use, the ring closes on whoever it is meant for. */
  private ringOn(u: Unit): void {
    const at = this.scene.where(u.uid), c = this.timing.cv.getBoundingClientRect();
    if (at) this.timing.strikeAt = [at[0] - c.left, at[1] - c.top];
  }
  /** The very first ring of an exercise about timing waits for you. */
  private waits(id: string): boolean {
    return this.job!.drill?.id === id && this.step < 2 && this.times === 0;
  }
  /** Rings come slower with relaxed timing. Auto does not need that. */
  private get slow(): number {
    return this.app.s.opts.relax && !this.auto ? 1.3 : 1;
  }
  /** No two rings take equally long, so you have to look instead of count. The first stages keep a steady beat. */
  private get sway(): number {
    const j = this.job!;
    return j.drill || (j.stage > 0 && j.stage < 4) ? 1 : 1 + (Math.random() - 0.5) * (0.3 + Math.min(5, j.region) * 0.05);
  }
  private nextHero(): void {
    const f = this.job!.fight, n = f.heroes.length;
    for (let k = 1; k <= n; k++) {
      const i = (this.sel + k) % n, u = f.heroes[i];
      if (u.hp > 0 && !u.acted && !f.mute(u)) { this.sel = i; return; }
    }
  }
  /** The first two stages only use light and heavy moves. */
  private get simple(): boolean {
    return (this.job!.stage > 0 || !!this.job!.drill) && this.app.s.best < 2;
  }
  /** The law of the boss, in full. Shown at the first meeting, and whenever the bar is tapped. */
  private explain(): void {
    const b = this.job?.fight.judge;
    if (!b?.law || this.app.blocked) return;
    this.told({ k: 'law' });
    this.app.openModal(this.app.sheet('lawsheet', h('h2', {}, b.name), lawBox(b.law), h('button', { class: 'btn', 'data-go': true, onclick: () => this.app.closeModal() }, 'Got it')));
  }
  /** The rules of this stage on Hard. */
  private rules(): void {
    const f = this.job?.fight;
    if (!f?.hard || this.app.blocked) return;
    this.app.openModal(this.app.sheet('lawsheet', h('h2', {}, f.twists.length > 1 ? 'Two rules here' : 'The rule here'), ...f.twists.map(twistBox), h('button', { class: 'btn', 'data-go': true, onclick: () => this.app.closeModal() }, 'Got it')));
  }
  private aim(): void {
    const f = this.job!.fight, t = f.unit(this.target);
    if (!t || t.hero || t.hp <= 0) this.target = f.up.reduce<Unit | null>((a, u) => (!a || u.hp < a.hp ? u : a), null)?.uid ?? 0;
  }
  private *theirs(): Flow {
    const f = this.job!.fight, o = this.app.s.opts;
    this.busy = true;
    this.timing.mode = 'ward';
    this.timing.settle();
    this.refresh();
    yield 0.35;
    while (f.phase === 'enemy') {
      const b = this.passed ? null : f.next();
      if (b === null) { yield* this.play(); return; }
      if (b === 'quiet') { yield* this.play(); yield 0.25; continue; }
      this.scene.attacker = b.by.uid;
      const all = INTENT[b.intent].all;
      setText(this.e.hint, `${b.by.name}: ${INTENT[b.intent].name}${all ? ' on your whole team' : b.hits[0].targets[0] ? ` on your ${b.hits[0].targets[0].name}` : ''}${keenOf(b.intent, 0) < 1 ? '. The moment for a Perfect is short.' : ''}`);
      if (b.intent === 'nova') { this.scene.dim(true); this.banner('Nova', 'boss'); this.app.snd.surge(); yield 0.5; }
      const lesson = this.job!.lesson === 1 && !this.auto && !this.taught.has('ward');
      const base = Math.max(720, 1000 - this.job!.region * 45), feint = f.twists.includes('feint') && !this.auto;
      for (let i = 0; i < b.hits.length && f.blow === b; i++) {
        const x = b.hits[i];
        let g: Grade | null = null;
        this.timing.hold = lesson || this.waits('block');
        if (lesson) this.coach(said(`Now it attacks with ${EL_NAME[x.ward]}. Tap the sign inside the ring when the ring lands.`));
        this.timing.auto = this.auto ? () => (Math.random() < 0.5 ? 'good' : 'miss') : null;
        const ms = (i ? (feint ? 660 : 520) : base) * this.sway * (this.auto && o.fast ? 0.6 : 1) * this.slow;
        this.timing.start(x.ward, ms, (q) => { g = q; }, feint ? other(x.ward) : null, keenOf(b.intent, i));
        yield ms / 1000 - 0.17;
        const t = x.targets.find((q) => q.hp > 0);
        if (t) this.scene.lungeAt(b.by.uid, all ? b.by.uid : t.uid);
        yield () => g !== null;
        if (lesson) { if (g !== 'miss') this.taught.add('ward'); this.timing.hold = false; this.coach(g === 'perfect' ? 'Perfect! No damage, and your creature hits back.' : g === 'good' ? 'Good! That halves the damage. Closer to the landing blocks it all.' : said('Almost. Wait for the ring, then tap the sign inside it.')); }
        f.land(i, g!);
        this.sound(g!, false);
        yield* this.play();
        yield 0.1;
        if (lesson) yield 1.6;
      }
      this.coach('');
      this.scene.dim(false);
      this.scene.attacker = 0;
      yield 0.2;
    }
    yield* this.play();
  }
  private sound(g: Grade, mine: boolean): void {
    const snd = this.app.snd;
    if (!this.auto && !this.timing.hold) feel(this.app.s, g);
    this.told({ k: 'grade', g, mine });
    if (g === 'perfect') { snd.perfect(this.job!.fight.counts.perfects + this.job!.fight.counts.parries); if (this.app.shakeOn && 'vibrate' in navigator) navigator.vibrate(18); }
    else if (g === 'good') snd.good();
    else if (!mine) snd.miss();
    else snd.good();
  }
  /** Show what just happened, one beat at a time. */
  private *play(): Flow {
    const f = this.job!.fight;
    for (const e of f.take()) {
      this.told(e);
      this.scene.react(e);
      const w = this.after(e);
      if (w) { this.refresh(); yield w; }
    }
    this.refresh();
  }
  private after(e: Ev): number {
    const f = this.job!.fight, snd = this.app.snd;
    switch (e.k) {
      case 'hit': {
        const source = f.unit(e.from);
        if (source?.hero && e.grade === 'perfect' && this.app.s.seen.includes('echo.' + source.sp)) snd.tickVoice(1 + Math.min(2, this.app.s.owned[source.sp]?.mem ?? 0));
        // On your own side it is the other way round: a miss is the loud one, and the scratch behind a Perfect makes no sound.
        if (f.unit(e.u)?.hero) { if (e.grade !== 'perfect') snd.hit(e.grade === 'good' ? 0.3 : 0.6, false); }
        else snd.hit(e.grade === 'perfect' ? 1 : e.grade === 'good' ? 0.7 : 0.45, e.weak);
        return 0.05;
      }
      case 'counter': snd.hit(1, true); return 0.2;
      case 'react': snd.reaction(); return 0.32;
      case 'break': snd.shatter(); return 0.5;
      case 'faint': { const u = f.unit(e.u); snd.kill((u?.rank ?? 0) > 0); if (u?.hero && f.fallen.length > this.fell) { setText(this.e.hint, fellTo(f.fallen.slice(this.fell))); this.fell = f.fallen.length; return 0.8; } return u?.rank === 2 ? 0.9 : 0.22; }
      case 'tick': snd.good(); return 0.16;
      case 'heal': return 0.08;
      case 'summon': return 0.4;
      case 'flee': return 0.6;
      case 'bind': return 0.3;
      case 'skip': return 0.35;
      case 'say': return 0.28;
      case 'hum': {
        if (f.auto) return 0;
        const t = this.e.hum;
        t.className = `hum t${e.tier}`;
        void t.offsetWidth;
        t.classList.add(e.up ? 'up' : 'dip');
        if (e.up) snd.rise(e.tier); else return 0;
        if (e.tier === 3) { this.banner('Full resonance', 'ult low'); return 0.25; }
        return 0.1;
      }
      case 'wave':
        if (f.hold || f.yard) { if (f.yard) this.e.waves.replaceChildren(); return 0.5; }
        [...this.e.waves.children].length !== f.waves.length && this.e.waves.replaceChildren(...f.waves.map(() => h('i', {})));
        [...this.e.waves.children].forEach((c, i) => { toggle(c, 'done', i < e.n); toggle(c, 'now', i === e.n); });
        return e.n > 0 ? 0.75 : 0.5;
      default: return 0;
    }
  }
  private banner(text: string, cls: string): void {
    const b = this.e.banner;
    b.className = 'banner';
    setText(b, text);
    void b.offsetWidth;
    b.className = `banner on ${cls}`;
  }
  private coach(text: string): void {
    // In the yard Wren does the talking.
    if (this.job?.drill && !text.startsWith('Bind ')) text = '';
    setText(this.e.coach, text);
    toggle(this.e.coach, 'on', text !== '');
  }
  /** Short lessons, each shown once, at the moment they matter. */
  private teach(): void {
    if (this.job!.drill) return;
    const f = this.job!.fight, s = this.app.s, say = (id: string, text: string): boolean => {
      if (s.seen.includes('t' + id)) return false;
      s.seen.push('t' + id);
      this.coach(text);
      return true;
    };
    toggle(this.moveBtns[0].el, 'cue', this.job!.lesson === 1 && !this.taught.has('strike'));
    if (this.job!.lesson === 1) {
      if (!this.taught.has('strike')) this.coach(`This is ${f.heroes[this.sel].name}. ${said('Tap')} ${f.moveOf(f.heroes[this.sel], 0).name} to attack.`);
      else if (f.round === 1) this.coach(`Now ${f.heroes[this.sel].name}. The blue dots are focus, and every move costs some.`);
      else if (!f.moveOf(f.heroes[this.sel], 1).pow || f.focus < 2 || !say('heavy', `${f.moveOf(f.heroes[this.sel], 1).name} costs 2 dots and does much more.`)) say('guard', 'You do not have to use everyone. A creature that waits steps in front of the others and takes less than half.');
      return;
    }
    const u = f.heroes[this.sel], t = f.unit(this.target);
    if (!u || !t) return;
    const p = f.preview(u, 0, t), best = s.best;
    if (f.up.length > 1 && best < 6 && say('aim', said('Tap a Wraith to choose who you attack.'))) return;
    if (best < 6 && say('intent', 'The bubble above a Wraith shows its next attack and how hard it hits.')) return;
    // The first scratch is worth a word: from here on nobody stays whole by itself.
    if (f.graze && f.round > 1 && f.counts.parries && f.live.some((x) => x.hp < x.max * 0.97) && say('graze', 'A scratch gets past every Perfect here. It never ends anybody, but it adds up. Heal, shield, or let somebody else wait in front.')) return;
    const y = f.up.find((x) => x.stray);
    if (y && say('stray', `This ${y.name} is a stray. It still has its colour and it cannot fall. Break it or wear it out, then bind it.`)) return;
    if (this.stray() && say('bind', said('Now! Tap Bind and hit three rings. Perfect gives 2 points, Good gives 1.'))) return;
    // A new trait is worth a word the first time it stands in front of you.
    const q = f.up.find((x) => x.trait && !s.seen.includes('t' + x.trait));
    if (q) { say(q.trait!, `${q.name} is ${TRAIT[q.trait!].name}. ${TRAIT[q.trait!].text}`); return; }
    if (best > 1 && best < 12 && f.hum >= 12 && !f.auto && say('hum', `Perfects, reactions and breaks build Resonance, the bar ${big() || lying() ? 'in the top left corner' : 'below the fight'}. The higher it stands when you win, the more you earn: up to double.`)) return;
    if (best > 2 && f.round > 1 && u.flow > 0 && !s.seen.includes('t' + SP[u.sp].role)) { say(SP[u.sp].role, `${u.name} is building ${FLOW[SP[u.sp].role].name}. ${FLOW[SP[u.sp].role].text}`); return; }
    if (best > 1 && f.round > 1 && f.canUse(u, 3) && say('trick', `${f.moveOf(u, 3).name} is a trick: ${moveText(f.moveOf(u, 3)) || 'a different kind of move'}. Tricks rest for a few rounds, so save them for the right moment.`)) return;
    const hard = f.up.find((x) => x.intent && keenOf(x.intent, 0) < 1);
    if (hard && best > 1 && say('keen', `${hard.name} is about to strike with a ${INTENT[hard.intent!].name}: a double ring, and less time for a Perfect. A Perfect still stops ${f.graze ? 'nearly ' : ''}all of it. Or break its guard first.`)) return;
    if (f.up.some((x) => x.intent === 'charge')) say('charge', 'It is gathering power for a Nova. Break its guard to stop it!');
    else if (p.react) say('react', `It still carries ${EL_NAME[t.mark!]} from your last hit. Add ${EL_NAME[u.el]} for a reaction: ${REACTION[p.react].name}.`);
    else if (p.weak) say('weak', `Weak: it fears ${EL_NAME[u.el]}. Each hit takes a diamond. With none left it is Broken, loses its turn and takes double damage.`);
    else if (u.spirit >= 100) say('ult', 'Spirit is full. Your ultimate costs no focus.');
    else this.coach('');
  }

  // ------------------------------------------------------------ the panel
  private refresh(): void {
    const j = this.job, e = this.e;
    if (!j) return;
    const f = j.fight, u = f.heroes[this.sel], t = f.unit(this.target), mine = f.phase === 'player' && !this.busy;
    if (this.auto && !f.auto) { f.auto = true; toggle(e.hum, 'off', true); }
    e.humFill.style.transform = `scaleX(${f.hum / 100})`;
    if (!f.auto) setText(e.humPay, `×${HUM.pay[humTier(f.hum)]}`);
    this.scene.target = this.target;
    this.scene.chosen = f.phase === 'player' ? u?.uid ?? 0 : 0;
    toggle(e.auto, 'on', this.auto);
    toggle(e.fast, 'on', this.app.s.opts.fast);
    for (const c of this.heroCards) {
      toggle(c.el, 'sel', mine && c.u === u);
      c.el.dataset.el = c.u.el;
      toggle(c.el, 'acted', c.u.acted && f.phase === 'player');
      toggle(c.el, 'down', c.u.hp <= 0);
      toggle(c.el, 'guarding', f.phase !== 'won' && !c.u.acted && c.u.hp > 0 && f.up.some((x) => f.guardOf(x) === c.u));
      toggle(c.el, 'full', c.u.spirit >= 100);
      const lm = c.u.hp > 0 ? lawMark(f, c.u) ?? (f.phase === 'player' && !c.u.acted && f.weary(c.u) ? 'weight' : '') : '';
      toggle(c.el, 'tired', lm === 'weight');
      toggle(c.el, 'mute', lm === 'moon');
      toggle(c.el, 'held', lm === 'hand');
      if (c.mark.dataset.v !== lm) { c.mark.dataset.v = lm; c.mark.replaceChildren(...(lm ? [icon(lm)] : [])); }
      c.hp.style.transform = `scaleX(${Math.max(0, c.u.hp / c.u.max)})`;
      c.sp.style.transform = `scaleX(${c.u.spirit / 100})`;
      [...c.flow.children].forEach((x, i) => toggle(x, 'on', i < c.u.flow));
      setText(c.num, c.u.hp > 0 ? `${fmt(Math.max(1, c.u.hp))}${c.u.shield > 0 ? ` +${fmt(c.u.shield)}` : ''}` : 'Fainted');
      setText(c.tag, c.u.hp > 0 && f.phase === 'player' && c.u.acted ? '✓' : '');
    }
    if (e.pips.children.length !== f.focusMax) e.pips.replaceChildren(...Array.from({ length: f.focusMax }, () => h('i', {})));
    [...e.pips.children].forEach((p, i) => toggle(p, 'on', i < f.focus));
    setText(e.flask.querySelector('b')!, String(f.flasks));
    toggle(e.flask, 'none', f.flasks < 1);
    const rest = f.live.filter((x) => !x.acted).length;
    const law = lawLine(f);
    if (f.hold) setText(e.waves, `Hold: round ${Math.min(f.hold, f.round)} of ${f.hold}`);
    setText(e.endSub, law?.law === 'toll' && f.phase === 'player' && f.judge!.broken !== 2 ? (f.focus >= 1 ? 'and pay the toll' : 'without paying') : rest ? `${rest} will guard` : 'all done');
    if (law) {
      setText(e.lawName, law.name); setText(e.lawText, law.text); toggle(e.law, 'bad', law.bad);
      if (e.lawIcon.dataset.v !== law.law) { e.lawIcon.dataset.v = law.law; e.lawIcon.replaceChildren(icon(LAW[law.law].icon)); }
    }
    [...e.twists.children].forEach((c, i) => { const q = twistLine(f, f.twists[i]); setText(c.querySelector('small')!, lying() ? q.text.replace(/([a-z]) will rise/, '$1 rises') : q.text); toggle(c, 'bad', q.bad); });
    const y = mine ? this.stray() : null;
    toggle(e.bind, 'on', !!y);
    if (y) { setText(e.bindName, `Bind ${y.name}`); setText(e.bindNote, `${f.bindNeed(y)} points, ${y.tries} ${y.tries > 1 ? 'tries' : 'try'} left`); }
    toggle(e.end, 'hot', mine && !f.canAct);
    if (u) e.cmd.dataset.el = u.el;
    if (u) u.moves.forEach((m, i) => {
      const b = this.moveBtns[i], can = mine && f.canUse(u, i);
      toggle(b.el, 'can', can);
      b.el.style.setProperty('--c', EL_COLOR[u.el]);
      b.el.style.setProperty('--d', EL_DARK[u.el]);
      setText(b.name, m.name);
      const held = f.holds(u), price = `${m.name}${held}`;
      if (b.cost.dataset.v !== price) { b.cost.dataset.v = price; b.cost.replaceChildren(...(i === 2 && !held ? [icon('zap')] : Array.from({ length: f.price(u, i) }, () => h('i', {})))); }
      b.el.style.setProperty('--fill', i === 2 ? String(u.lv < ULTIMATE_LEVEL ? 0 : u.spirit / 100) : '1');
      const p = t && !t.hero && m.pow ? f.preview(u, i, t) : null;
      setText(b.dmg, p ? fmt(Math.max(1, p.dmg)) : m.pow ? '' : m.aim === 'foe' ? 'Stop' : 'Support');
      const surge = f.surge(u, i);
      // The number says how much it matters: a tile on a phone has room for the two that matter most.
      const all: [string, string, number][] = [], bent = lawTag(f, u, i, t?.hero ? null : t ?? null);
      if (bent) all.push([bent.text, bent.good ? '#9ff0c8' : '#ff9d95', 0]);
      const heavy = twistTag(f, u, i);
      if (heavy) all.push([heavy, '#ff9d95', 1]);
      if (p?.half) all.push(['Resists', '#ff9d95', 4]);
      else if (p && u.el === t!.el) all.push(['Same element', '#ff9d95', 4]);
      if (surge > 1) all.push([`${FLOW[SP[u.sp].role].name} +${Math.round((surge - 1) * 100)}%`, '#ffffff', 6]);
      if (p?.react) all.push([REACTION[p.react].name, REACTION[p.react].color, 3]);
      if (p?.kills) all.push(['Finishes', '#ffffff', 2]);
      else if (p?.breaks) all.push(['Breaks', '#dfe9ff', 2]);
      else if (p?.weak) all.push(['Weak', '#ffe14f', 5]);
      const most = big() ? 9 : [...all].sort((a, b) => a[2] - b[2])[1]?.[2] ?? 9, tags = all.filter((x) => x[2] <= most);
      const key = tags.map((x) => x[0]).join();
      if (b.tags.dataset.v !== key) { b.tags.dataset.v = key; b.tags.replaceChildren(...tags.map(([a, c]) => h('em', { style: `background:${c}` }, a))); }
      if (i === 3 && u.cool > 0) this.about(b, KIND[i], `ready in ${u.cool} round${u.cool > 1 ? 's' : ''}`);
      else if (i === 2 && u.lv < ULTIMATE_LEVEL) this.about(b, '', `opens at level ${ULTIMATE_LEVEL}`);
      else this.about(b, i === 1 && !m.pow ? '' : KIND[i], moveText(m));
    });
    if (mine && t) {
      const it = t.intent;
      const key = `${t.uid}${it}${t.broken}${t.guard}${t.mark}${t.trait}${t.bare}${f.aimOf(t)?.uid}${f.aimOf(t)?.acted}`;
      if (e.hint.dataset.v !== key) {
        e.hint.dataset.v = key;
        e.hint.classList.remove('say');
        e.hint.replaceChildren(...(t.law ? [] : [h('b', {}, t.name)]), glyph(t.el), h('span', {}, t.spent ? 'Exhausted. Bind it now, or it slips away next turn.' : t.broken === 2 ? 'Broken: loses its turn, takes double damage' : it ? `${INTENT[it].text}.${this.taker(t)}` : f.yard === 'calm' ? 'Only here so that you can practise.' : 'Staggered: does nothing this round.'), ...(t.trait && !t.broken ? [h('i', { style: `color:${TRAIT[t.trait].color}` }, `${t.bare > 0 ? `${TRAIT[t.trait].name} (stripped)` : `${TRAIT[t.trait].name}: ${TRAIT[t.trait].text}`}`)] : []));
      }
    } else e.hint.dataset.v = '';
  }

  /** Who will take the blow of this Wraith, and how well. */
  private taker(w: Unit): string {
    const f = this.job!.fight, t = f.aimOf(w), el = w.wards[0];
    if (!t) return '';
    return ` ${t.name} ${f.guardOf(w) === t && !t.st.taunt ? 'steps in front' : 'takes it'}${t.el === el ? ', halved' : t.el !== 'hollow' && FEARS[t.el] === el ? ` and fears ${EL_NAME[el]}` : ''}.`;
  }
  /** At two thirds and at one third of its health a boss says something. It is there to be read or not, and stops nobody. */
  private murmured = 0;
  private hushIn = 0;
  private clock = 0;
  private tune = 0;
  private aside(text: string, secs: number): void {
    setText(this.e.aside, text);
    this.e.aside.classList.add('on');
    this.hushIn = secs;
  }
  private murmur(dt: number): void {
    const b = this.job!.fight.judge, say = b && ASIDES[b.name];
    if (this.hushIn > 0 && (this.hushIn -= dt) <= 0) this.e.aside.classList.remove('on');
    if (!say) return;
    if (b.law === 'hand' && !this.app.blocked) {
      this.clock += dt;
      const k = Math.floor((this.app.snd.since('below') ?? this.clock) / TUNE_SECS);
      if (k >= this.tune && k < TUNES.length && this.hushIn <= 0) { this.tune = k + 1; this.aside(TUNES[k], 3); }
    }
    const at = b.hp < b.max / 3 ? 2 : b.hp < (b.max * 2) / 3 ? 1 : 0;
    if (at <= this.murmured) return;
    this.murmured = at;
    this.aside(say[at - 1], 5);
  }
  frame(dt: number, gap: number): void {
    if (!this.job) return;
    if (this.tell && !this.app.blocked) { this.tell = false; this.app.snd.say('wren', this.job.drill!.steps[this.step].say); }
    const speed = this.app.s.opts.fast ? 1.7 : 1;
    if (!this.app.blocked) {
      let left = dt * speed;
      for (let guard = 0; this.flow && guard < 50; guard++) {
        if (typeof this.wait === 'number') {
          // Waits that line up with a ring run in real time.
          const step = this.timing.busy ? left / speed : left;
          if (this.wait > step) { this.wait -= step; break; }
          left = Math.max(0, step - this.wait);
        } else if (!this.wait()) break;
        const n = this.flow.next();
        if (n.done || !this.flow) break;
        this.wait = n.value;
      }
    }
    if (!this.job) return;
    toggle(this.e.cmd, 'live', this.timing.mode !== 'off');
    toggle(this.el, 'warding', this.timing.mode === 'ward');
    this.scene.frame(dt * (this.app.s.opts.fast ? 1.4 : 1));
    this.murmur(dt);
    if (!this.app.blocked) this.timing.frame(dt, gap);
  }
}
