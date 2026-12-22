import {
  BUILDINGS, REGIONS, REKINDLE_STAGE, SP, STORY, WARD_STAGE, WAVES, WHO, EL_NAME, isRegionBoss, nightOf, regionOf,
  type Line, type Ward,
} from '../core/data';
import { calc, farmRate, formOf, nextSpike, xpNeed, type Stats } from '../core/calc';
import * as A from '../core/actions';
import { Battle, type Ev } from '../core/battle';
import { decode, encode, fresh, sanitize, type State } from '../core/state';
import { clamp, dur, fmt } from '../core/num';
import { h, hold, icon, setText, sprite, toast, toggle } from './dom';
import { frames } from './creatures';
import { portrait } from './portraits';
import { Scene } from './scene';
import { Pad } from './pad';
import { Sound } from './audio';
import { creaturesPanel, dawnPanel, homePanel, skillsPanel, type Panel } from './panels';
import { EL_COLOR } from './theme';

const KEY = 'wardbound.v5';
const OLD_KEY = 'wardbound.save.v4';
export type Tab = 'fight' | 'creatures' | 'home' | 'skills' | 'dawn';

export class App {
  s: State;
  st: Stats;
  b: Battle;
  snd = new Sound();
  tab: Tab = 'fight';
  private wide = false;
  private scene!: Scene;
  private homeScene!: Scene;
  private pad!: Pad;
  private panels!: Record<Exclude<Tab, 'fight'>, Panel>;
  private e!: Record<string, HTMLElement>;
  private nav: Partial<Record<Tab, HTMLElement>> = {};
  private last = performance.now();
  private slow = 0;
  private saveT = 0;
  private modal: HTMLElement | null = null;
  private lines: Line[] = [];
  private queue: (() => void)[] = [];
  private tip: { kind: 'level' } | null = null;
  private shown = 0;
  /** Seconds between touching the glass and the tap reaching us; small, but it matters in a timing game. */
  private lag = 0.012;

  constructor(private root: HTMLElement) {
    const now = Date.now();
    let loaded: State | null = null;
    let veteran = false;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = sanitize(JSON.parse(raw), now);
      veteran = !loaded && !!localStorage.getItem(OLD_KEY);
    } catch {
      /* storage blocked or damaged: play on with a fresh save */
    }
    this.s = loaded ?? fresh(now);
    if (veteran) this.s.keys += 5;
    this.st = calc(this.s);
    this.b = new Battle(this.s);
    this.build();
    this.applyOpts();
    if (loaded) this.welcomeBack();
    else if (veteran) this.later(() => toast('Thank you for playing the first version. 5 rift keys are yours.', 'gold'));
    if (!this.s.seen.includes('r0')) this.tell('r0');
    this.shown = this.s.essence;
    requestAnimationFrame((t) => this.loop(t));
  }

  award = (v: number): void => A.award(this.s, v);
  refresh(): void {
    this.st = calc(this.s);
    if (this.s.team.length > this.st.slots) this.s.team.length = this.st.slots;
    this.tick();
  }

  // ------------------------------------------------------------ layout
  private build(): void {
    const e: Record<string, HTMLElement> = (this.e = {});
    e.essence = h('b', {});
    e.rate = h('small', {});
    e.keys = h('b', {});
    e.lvl = h('b', {});
    e.ring = h('i', { class: 'lvlbar' });
    const top = h('header', { class: 'top' },
      h('div', { class: 'purse' }, h('span', { class: 'gem' }), h('div', {}, e.essence, e.rate)),
      h('button', { class: 'chip', 'aria-label': 'Rift keys', onclick: () => this.go('creatures') }, icon('key'), e.keys),
      h('div', { class: 'chip lvl', title: 'Warden level' }, h('span', {}, 'Lv'), e.lvl, e.ring),
      h('button', { class: 'chip sq', 'aria-label': 'Settings', onclick: () => this.settings() }, icon('settings')));

    const cv = h('canvas', { class: 'scene', 'aria-label': 'Your team fighting' });
    e.place = h('span', {});
    e.stage = h('b', {});
    e.pips = h('div', { class: 'pips' }, ...Array.from({ length: WAVES + 1 }, (_, i) => h('i', { class: i === WAVES ? 'g' : '' })));
    e.name = h('span', { class: 'ename' });
    e.hp = h('i', {});
    e.hpText = h('span', {});
    e.time = h('i', {});
    e.timeBox = h('div', { class: 'timer' }, e.time);
    e.foe = h('div', { class: 'foe' }, h('div', { class: 'foe-row' }, e.name, e.hpText), h('div', { class: 'hp' }, e.hp), e.timeBox);
    e.back = h('button', { class: 'step', 'aria-label': 'Previous stage', onclick: () => this.step(-1) }, icon('chevron-right', 'flip'));
    e.next = h('button', { class: 'step', 'aria-label': 'Next stage', onclick: () => this.step(1) }, icon('chevron-right'));
    e.challenge = h('button', { class: 'challenge', onclick: () => { this.b.challenge(); this.snd.surge(); } }, icon('swords'), 'Fight the guardian');
    e.goalText = h('span', {});
    e.goalBar = h('i', {});
    e.goalWin = h('span', { class: 'win' });
    e.goal = h('button', { class: 'goal', onclick: () => this.claim() }, h('span', { class: 'gtext' }, e.goalText, h('span', { class: 'gbar' }, e.goalBar)), e.goalWin);
    const stage = h('section', { class: 'stage' }, cv,
      h('div', { class: 'over' }, h('div', { class: 'where' }, e.back, h('div', { class: 'title' }, e.place, e.stage, e.pips), e.next), e.foe),
      e.goal, e.challenge);

    e.combo = h('b', {});
    e.comboX = h('span', {});
    e.surgeFill = h('i', {});
    e.surgeText = h('span', {});
    e.surge = h('button', { class: 'surge', onclick: () => this.surge() }, e.surgeFill, icon('zap'), e.surgeText);
    const padCv = h('canvas', { class: 'pad', 'aria-label': 'Ward buttons' });
    e.quickSpr = h('span', { class: 'qspr' });
    e.quickName = h('b', {});
    e.quickSub = h('small', {});
    e.quickCost = h('span', { class: 'cost' });
    e.quick = h('button', { class: 'quick' }, e.quickSpr, h('span', { class: 'qtext' }, e.quickName, e.quickSub), e.quickCost);
    hold(e.quick, () => this.quickBuy());
    e.coach = h('div', { class: 'coach', role: 'status' });
    const fight = h('section', { class: 'fight' }, h('div', { class: 'rhythm' }, h('div', { class: 'combo' }, e.combo, e.comboX), e.surge), padCv, e.quick, e.coach);

    e.panel = h('section', { class: 'panel' });
    const nav = h('nav', { class: 'nav' });
    const tabs: [Tab, string, string][] = [['fight', 'swords', 'Fight'], ['creatures', 'paw-print', 'Creatures'], ['home', 'house', 'Sanctuary'], ['skills', 'sparkles', 'Skills'], ['dawn', 'sunrise', 'Dawn']];
    for (const [t, ic, name] of tabs) {
      const btn = h('button', { onclick: () => this.go(t) }, icon(ic, 'on'), icon('lock', 'off'), h('span', {}, name), h('em', {}));
      this.nav[t] = btn;
      nav.append(btn);
    }
    this.root.append(top, stage, fight, e.panel, nav);

    this.scene = new Scene(cv);
    const homeCv = h('canvas', { class: 'scene homecv', 'aria-label': 'Your sanctuary' });
    this.homeScene = new Scene(homeCv);
    this.pad = new Pad(padCv, (w) => this.flick(w), () => this.b.wards());
    this.panels = { creatures: creaturesPanel(this), home: homePanel(this, homeCv), skills: skillsPanel(this), dawn: dawnPanel(this) };

    const size = (): void => {
      this.wide = window.innerWidth >= 960 && window.innerHeight > 520;
      document.body.classList.toggle('wide', this.wide);
      if (this.wide && this.tab === 'fight') this.go(this.open('creatures') ? 'creatures' : 'fight', true);
      this.measure();
    };
    window.addEventListener('resize', size);
    new ResizeObserver(() => this.measure()).observe(stage);
    new ResizeObserver(() => this.measure()).observe(padCv);
    size();
    this.go(this.tab, true);

    window.addEventListener('keydown', (ev) => this.keydown(ev));
    // iPhones only start sound when a finger lifts, other browsers already when it lands.
    for (const k of ['pointerdown', 'pointerup', 'touchend', 'click']) window.addEventListener(k, () => this.snd.unlock(), true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.save();
        this.snd.pause();
      } else {
        this.welcomeBack();
        this.last = performance.now();
        this.snd.unlock();
      }
    });
    window.addEventListener('pagehide', () => this.save());
  }
  private measure(): void {
    this.scene.inset = this.tab === 'fight' || this.wide ? 58 : 0;
    this.homeScene.inset = 26;
    this.scene.resize();
    this.homeScene.resize();
    this.pad.resize();
  }

  // ------------------------------------------------------------ navigation
  open(t: Tab): boolean {
    const s = this.s;
    if (t === 'fight') return true;
    if (s.stats.rekindles > 0) return true;
    if (t === 'creatures') return s.goal >= 1;
    if (t === 'home') return s.goal >= 2;
    if (t === 'skills') return s.goal >= 4 || s.best >= 4;
    return s.best >= REKINDLE_STAGE - 5;
  }
  go(t: Tab, quiet = false): void {
    if (!this.open(t)) {
      this.snd.deny();
      toast(t === 'dawn' ? `Opens at stage ${REKINDLE_STAGE - 5}` : 'Opens in a moment. Follow the goal above.');
      return;
    }
    if (!quiet) this.snd.tap();
    this.tab = t;
    document.body.dataset.tab = t;
    for (const k of Object.keys(this.nav) as Tab[]) {
      toggle(this.nav[k]!, 'sel', k === t);
      this.nav[k]!.setAttribute('aria-current', k === t ? 'page' : 'false');
    }
    if (t !== 'fight') {
      this.e.panel.replaceChildren(this.panels[t].el);
      this.panels[t].show();
      this.e.panel.scrollTop = 0;
    }
    this.measure();
    this.tick();
  }

  // ------------------------------------------------------------ fight
  private flick(w: Ward): void {
    this.snd.unlock();
    if (this.modal) return;
    this.pad.tapped(w);
    if (this.b.frozen) {
      if (w !== this.pad.hint) {
        this.snd.deny();
        return;
      }
      this.b.frozen = false;
      this.pad.hint = null;
      this.s.tut++;
      this.coach('');
    }
    const r = this.b.flick(w, this.st, this.award, this.lag);
    if (r === null) this.snd.tap();
    this.drain();
  }
  private surge(): void {
    if (this.b.surge(this.st)) this.snd.surge();
    else this.snd.deny();
    this.drain();
  }
  private step(d: number): void {
    const s = this.s;
    const to = clamp(s.stage + d, 1, s.maxStage);
    if (to === s.stage) return;
    s.stage = to;
    if (to === s.maxStage) s.bossTry = 0;
    this.b.reset();
    this.snd.tap();
    this.tick();
  }
  private keydown(ev: KeyboardEvent): void {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target instanceof HTMLTextAreaElement || ev.target instanceof HTMLInputElement) return;
    this.snd.unlock();
    if (this.modal) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape') {
        ev.preventDefault();
        (this.modal.querySelector('[data-go]') as HTMLElement | null)?.click();
      }
      return;
    }
    const i = ['1', '2', '3', '4'].indexOf(ev.key) >= 0 ? Number(ev.key) - 1 : ['a', 's', 'd', 'f'].indexOf(ev.key.toLowerCase());
    const w = this.b.wards()[i];
    if (w) {
      ev.preventDefault();
      this.flick(w);
    } else if (ev.key === ' ' && !(ev.target instanceof HTMLButtonElement)) {
      ev.preventDefault();
      this.surge();
    }
  }

  /** The single best thing to buy right now, offered on the fight screen so you never have to leave it. */
  private pick: { kind: 'lv'; id: string } | { kind: 'b'; i: number } | null = null;
  private choose(): void {
    const s = this.s, st = this.st;
    const inc = st.prodTotal + farmRate(s, st) + 1e-9;
    let best = -1;
    const consider = (gain: number, cost: number, p: NonNullable<App['pick']>): void => {
      const wait = Math.max(0, cost - s.essence) / inc;
      const v = gain / cost / (1 + wait / 12);
      if (v > best) {
        best = v;
        this.pick = p;
      }
    };
    for (const id of s.team) {
      const o = s.owned[id];
      const spike = nextSpike(o.lv) - o.lv <= 3 ? 1.6 : 1;
      const one = { ...s, owned: { ...s.owned, [id]: { ...o, lv: o.lv + 1 } } };
      consider((calc(one).teamDps / st.teamDps - 1) * 1.2 * spike, A.levelPlan(s, id, 1).cost, { kind: 'lv', id });
    }
    if (this.open('home')) BUILDINGS.forEach((_, i) => {
      if (!A.buildingOpen(s, i)) return;
      const build = s.build.slice();
      build[i]++;
      consider((calc({ ...s, build }).prodTotal - st.prodTotal) / inc, A.buildPlan(s, i, 1, st).cost, { kind: 'b', i });
    });
  }
  private quickBuy(): boolean {
    const p = this.pick;
    if (!p) return false;
    const n = p.kind === 'lv' ? this.level(p.id, 1) : this.buyBuild(p.i, 1);
    if (n > 0 && this.tip) {
      this.tip = null;
      this.s.tut = 9;
      this.coach('');
    }
    this.choose();
    this.tick();
    return n > 0;
  }
  level(id: string, q: A.Qty): number {
    const o = this.s.owned[id];
    const before = formOf(o.lv), spike = nextSpike(o.lv);
    const n = A.levelUp(this.s, id, q);
    if (!n) {
      this.snd.deny();
      return 0;
    }
    this.snd.buy();
    this.refresh();
    if (formOf(o.lv) > before) {
      // The full ceremony plays once per form; after a rekindle a short note is enough.
      const key = `e${id}${formOf(o.lv)}`;
      if (this.s.seen.includes(key)) {
        this.snd.fanfare();
        toast(`${SP[id].name} evolved again`, 'gold');
      } else {
        this.s.seen.push(key);
        this.later(() => this.evolved(id));
      }
    }
    else if (o.lv >= spike) {
      this.snd.fanfare();
      toast(`${SP[id].name} reached level ${o.lv}: damage tripled`, 'gold');
    }
    return n;
  }
  buyBuild(i: number, q: A.Qty): number {
    const n = A.buyBuilding(this.s, i, q, this.st);
    if (!n) {
      this.snd.deny();
      return 0;
    }
    this.snd.buy();
    this.refresh();
    return n;
  }
  cheer(i: number, big: boolean): void {
    this.homeScene.cheer(i, big);
    if (big) this.snd.fanfare();
  }

  private claim(): void {
    const g = A.goalAt(this.s.goal);
    if (!A.claimGoal(this.s, this.st)) {
      const to = goalTab(g.text);
      if (to !== this.tab) this.go(to);
      return;
    }
    this.snd.fanfare();
    this.e.goal.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 260 });
    const bits = [g.keys && `${g.keys} rift key${g.keys > 1 ? 's' : ''}`, g.insight && `${g.insight} insight`].filter(Boolean);
    if (bits.length) toast(`You got ${bits.join(' and ')}`, 'gold');
    this.refresh();
  }

  // ------------------------------------------------------------ events from the battle
  private drain(): void {
    const ev = this.b.events;
    if (!ev.length) return;
    this.b.events = [];
    this.scene.react(ev, this.s, this.b);
    for (const e of ev) this.on(e);
  }
  private on(e: Ev): void {
    const { s, b, snd } = this;
    switch (e.k) {
      case 'beat': {
        this.pad.pulse();
        const heat = b.combo / this.st.comboCap;
        snd.beat(e.n, regionOf(s.stage), heat, b.surgeT > 0, !!b.enemy?.boss, 0.6);
        break;
      }
      case 'mark':
        if (e.mark === 'miss' && b.idle >= 6) break;
        this.pad.mark(e.el, e.mark);
        if (e.mark === 'perfect') {
          snd.perfect(e.combo);
          if ('vibrate' in navigator && s.opts.shake) navigator.vibrate(12);
        } else if (e.mark === 'good') snd.good();
        else if (e.mark === 'miss') snd.miss();
        break;
      case 'early':
        snd.deny();
        break;
      case 'kill':
        snd.kill(e.boss);
        break;
      case 'level':
        toast(`Warden level ${e.lvl}: +1 insight`, 'gold');
        snd.fanfare();
        break;
      case 'clear':
        this.cleared(e.stage, e.first);
        break;
      case 'bossFail':
        toast('The guardian outlasted you. Get stronger, then try again.', 'bad');
        break;
      default:
        break;
    }
  }
  private cleared(stage: number, first: boolean): void {
    this.snd.fanfare(true);
    this.refresh();
    if (!first) return;
    const now = stage + 1;
    for (const w of ['bloom', 'storm'] as const) if (WARD_STAGE[w] === now) this.later(() => this.newWard(w));
    if (now === 4 || now === 12) toast('Your team can hold one more creature', 'gold');
    if (isRegionBoss(stage)) {
      this.s.keys += 2;
      const k = regionOf(stage);
      if (nightOf(stage) === 0) {
        this.tell(`b${k}`);
        if (STORY[`r${k + 1}`]) this.tell(`r${k + 1}`);
      }
    }
  }

  // ------------------------------------------------------------ overlays, shown one at a time
  later(f: () => void): void {
    this.queue.push(f);
    this.pump();
  }
  private pump(): void {
    if (this.modal || !this.queue.length) return;
    this.queue.shift()!();
  }
  openModal(el: HTMLElement): void {
    this.modal?.remove();
    this.modal = el;
    document.body.append(el);
    (el.querySelector('[data-go]') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  closeModal(): void {
    this.modal?.remove();
    this.modal = null;
    this.last = performance.now();
    this.pump();
  }
  sheet(cls: string, ...kids: (Node | string | null)[]): HTMLElement {
    return h('div', { class: `modal ${cls}`, role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'card' }, ...kids));
  }

  tell(key: string): void {
    if (this.s.seen.includes(key) || !STORY[key]) return;
    this.s.seen.push(key);
    this.later(() => {
      this.lines = STORY[key].slice();
      const face = h('div', { class: 'face' }), who = h('b', {}), text = h('p', {});
      const next = (): void => {
        const l = this.lines.shift();
        if (!l) return this.closeModal();
        this.snd.tap();
        const img = sprite(portrait(l.who));
        img.animate([{ transform: 'translateY(8px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 180 });
        face.replaceChildren(img);
        setText(who, WHO[l.who]);
        setText(text, l.text);
      };
      const box = h('div', { class: 'modal talk', role: 'dialog', 'aria-modal': 'true', onclick: () => next() },
        h('div', { class: 'say' }, face, h('div', { class: 'words' }, who, text), h('button', { class: 'skip', onclick: (ev: Event) => { ev.stopPropagation(); this.closeModal(); } }, 'Skip'), h('button', { class: 'more', 'data-go': true, 'aria-label': 'Continue' }, icon('chevron-right'))));
      this.openModal(box);
      next();
    });
  }
  private newWard(w: Ward): void {
    this.snd.fanfare(true);
    const big = h('div', { class: 'wardbig', style: `--c:${EL_COLOR[w]}` }, sprite(frames(w === 'bloom' ? 'sporeling' : 'zephyrkin', 1)[0]));
    this.openModal(this.sheet('', big, h('h2', {}, `${EL_NAME[w]} ward`), h('p', {}, `Some Wraiths now strike with ${EL_NAME[w]}. You have a new button to answer with.`), h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Got it')));
  }
  private evolved(id: string): void {
    const o = this.s.owned[id];
    this.snd.fanfare(true);
    const f = formOf(o.lv), skin = o.shiny ? 'gild' : 'own';
    this.openModal(this.sheet('evo', h('div', { class: 'rays' }), h('div', { class: 'evos' }, sprite(frames(id, f - 1, skin)[0], 'was'), sprite(frames(id, f, skin)[0], 'is')), h('h2', {}, `${SP[id].name} evolved`), h('p', {}, 'Its damage tripled and its trait grew stronger.'), h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Beautiful')));
  }
  private welcomeBack(): void {
    const a = A.comeBack(this.s, this.st, Date.now());
    this.shown = this.s.essence;
    if (a.counted < 60 || a.essence < 1) return;
    this.later(() => {
      this.snd.fanfare();
      const capped = a.secs > a.counted + 60;
      this.openModal(this.sheet('back', h('div', { class: 'parade' }, ...this.s.team.map((id) => sprite(frames(id, formOf(this.s.owned[id].lv), this.s.owned[id].shiny ? 'gild' : 'own')[0]))),
        h('h2', {}, 'While you were away'), h('div', { class: 'haul' }, h('span', { class: 'gem' }), h('b', {}, fmt(a.essence))),
        a.keys ? h('p', { class: 'keyline' }, icon('key'), `${a.keys} rift key${a.keys > 1 ? 's' : ''}`) : null,
        h('p', {}, capped ? `Your team worked for ${dur(a.counted)}, its limit. Deep Night in the skill tree lets it work longer.` : `Your team kept going for ${dur(a.counted)}.`),
        h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Collect')));
    });
  }
  settings(): void {
    const s = this.s;
    const row = (name: string, k: keyof State['opts']): HTMLElement => {
      const b = h('button', { class: `switch ${s.opts[k] ? 'on' : ''}`, role: 'switch', 'aria-checked': s.opts[k] ? 'true' : 'false', 'aria-label': name }, h('i', {}));
      b.addEventListener('click', () => {
        s.opts[k] = !s.opts[k];
        toggle(b, 'on', s.opts[k]);
        b.setAttribute('aria-checked', String(s.opts[k]));
        this.applyOpts();
        this.snd.tap();
      });
      return h('div', { class: 'row' }, h('span', {}, name), b);
    };
    const code = h('textarea', { rows: 3, spellcheck: 'false', 'aria-label': 'Save code', placeholder: 'Paste a save code here' });
    const wipe = h('button', { class: 'link danger' }, 'Erase everything');
    let sure = false;
    wipe.addEventListener('click', () => {
      if (!sure) {
        sure = true;
        setText(wipe, 'Tap again to erase your whole game');
        return;
      }
      this.replace(fresh(Date.now()));
    });
    const st = s.stats;
    this.openModal(this.sheet('settings', h('h2', {}, 'Settings'), row('Music', 'music'), row('Sound effects', 'sfx'), row('Shake and vibration', 'shake'),
      h('p', { class: 'facts' }, `${fmt(st.kills)} Wraiths beaten. ${fmt(st.perfects)} Perfect wards. Best combo ${st.bestCombo}. Furthest stage ${s.best}. ${dur(st.play)} played.`),
      h('h3', {}, 'Move your game to another device'), code,
      h('div', { class: 'two' },
        h('button', { class: 'btn ghost', onclick: () => { code.value = encode(s); code.select(); navigator.clipboard?.writeText(code.value).then(() => toast('Save code copied'), () => toast('Select the code and copy it')); } }, 'Copy my code'),
        h('button', { class: 'btn ghost', onclick: () => { const n = decode(code.value, Date.now()); if (n) this.replace(n); else toast('That code does not work', 'bad'); } }, 'Load code')),
      wipe, h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Done')));
  }
  private replace(n: State): void {
    this.s = n;
    this.save();
    this.saveT = -1e9;
    location.reload();
  }
  private applyOpts(): void {
    this.snd.musicOn = this.s.opts.music;
    this.snd.sfxOn = this.s.opts.sfx;
    this.snd.apply();
    this.scene.shakeOn = this.s.opts.shake && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  /** Called by the Dawn panel once the player has confirmed. */
  rekindle(): void {
    const d = A.rekindle(this.s, this.st);
    if (!d) return;
    this.b = new Battle(this.s);
    this.shown = 0;
    this.refresh();
    this.snd.fanfare(true);
    document.body.animate([{ filter: 'brightness(2.4) sepia(.5)' }, { filter: 'none' }], { duration: 1400, easing: 'ease-out' });
    toast(`A new dawn: +${fmt(d)} Dawn`, 'gold');
    this.tell('rk');
    this.panels.dawn.show();
    this.save();
  }

  // ------------------------------------------------------------ first minute
  private coach(text: string): void {
    setText(this.e.coach, text);
    toggle(this.e.coach, 'on', text !== '');
  }
  private lesson(): void {
    const s = this.s, b = this.b;
    toggle(this.e.quick, 'glow', this.tip !== null);
    if (s.tut >= 9) return;
    if (s.tut < 2) {
      const a = b.attacks.find((x) => x.mark === 'fly' && x.land - b.t < 0.03);
      if (a && !b.frozen) {
        b.frozen = true;
        this.pad.hint = a.el;
        if (this.tab !== 'fight' && !this.wide) this.go('fight', true);
        this.coach(s.tut === 0 ? `The ring has reached the button. Tap ${EL_NAME[a.el]} now!` : `Same again: tap ${EL_NAME[a.el]} as the ring lands.`);
      }
    } else if (s.tut === 2) {
      s.tut = 3;
      this.coach('Now you. A tap right on the ring is a Perfect: it blocks and hits back.');
    } else if (s.tut === 3 && s.stats.perfects >= 3 && s.essence >= A.levelPlan(s, 'ashling', 1).cost) {
      this.tip = { kind: 'level' };
      this.coach('Beaten Wraiths leave essence. Spend it here to grow stronger.');
      s.tut = 4;
    }
  }

  // ------------------------------------------------------------ loop
  private loop(t: number): void {
    requestAnimationFrame((n) => this.loop(n));
    const gap = (t - this.last) / 1000;
    this.last = t;
    if (gap > 2) this.welcomeBack();
    const dt = clamp(gap, 0, 0.1);
    const talking = this.modal?.classList.contains('talk') ?? false;
    if (!talking) {
      A.passTime(this.s, this.st, dt);
      // Small steps keep timing exact even when the display runs slowly.
      for (let left = dt; left > 0; left -= 1 / 60) this.b.update(Math.min(left, 1 / 60), this.st, this.award);
      this.lesson();
      this.drain();
    }
    this.scene.frame(dt, this.s, this.st, this.b, 'fight');
    if (this.tab === 'fight' || this.wide) this.pad.frame(dt, this.b);
    if (this.tab === 'home') this.homeScene.frame(dt, this.s, this.st, this.b, 'home');
    this.fast(dt);
    this.slow += dt;
    if (this.slow > 0.25) {
      this.slow = 0;
      this.choose();
      this.tick();
    }
    this.saveT += dt;
    if (this.saveT > 5) this.save();
  }
  private save(): void {
    if (this.saveT < -1) return;
    this.saveT = 0;
    this.s.t = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
    } catch {
      /* private mode or full: keep playing without saving */
    }
  }

  /** Things that must feel alive every frame. */
  private fast(dt: number): void {
    const { s, b, e, st } = this;
    this.shown += (s.essence - this.shown) * Math.min(1, dt * 9);
    if (Math.abs(this.shown - s.essence) < Math.max(1, s.essence * 0.002)) this.shown = s.essence;
    setText(e.essence, fmt(this.shown));
    const en = b.enemy;
    toggle(e.foe, 'gone', !en);
    if (en) {
      e.hp.style.transform = `scaleX(${clamp(en.hp / en.max, 0, 1)})`;
      toggle(e.foe, 'boss', en.boss);
      if (en.boss) e.time.style.transform = `scaleX(${clamp(b.bossT / (st.bossTime + (en.lord ? 10 : 0)), 0, 1)})`;
    }
    const cap = st.comboCap;
    setText(e.combo, b.combo > 1 ? String(Math.floor(b.combo)) : '');
    setText(e.comboX, b.combo > 1 ? `×${(b.comboMult(st)).toFixed(2)} power` : 'Tap when the ring lands');
    toggle(e.combo.parentElement!, 'max', b.combo >= cap);
    const live = b.surgeT > 0;
    e.surgeFill.style.transform = `scaleX(${live ? b.surgeT / st.surgeDur : b.charge / 100})`;
    toggle(e.surge, 'ready', b.charge >= 100 && !live);
    toggle(e.surge, 'live', live);
    setText(e.surgeText, live ? `Surge ×${st.surgePow.toFixed(1)}` : b.charge >= 100 ? 'Surge ready' : 'Surge');
  }

  /** Everything else, a few times per second. */
  tick(): void {
    const { s, st, b, e } = this;
    setText(e.rate, `${fmt(st.prodTotal + farmRate(s, st))} per second`);
    setText(e.keys, String(s.keys));
    setText(e.lvl, String(s.lvl));
    e.ring.style.transform = `scaleX(${clamp(s.xp / xpNeed(s.lvl), 0, 1)})`;
    const reg = REGIONS[regionOf(s.stage)], night = nightOf(s.stage);
    setText(e.place, night ? `${reg.name}, night ${night + 1}` : reg.name);
    setText(e.stage, `Stage ${s.stage}`);
    [...e.pips.children].forEach((p, i) => { toggle(p, 'done', i < b.wave); toggle(p, 'now', i === b.wave); });
    const en = b.enemy;
    if (en) {
      setText(e.name, en.name);
      setText(e.hpText, fmt(Math.max(0, en.hp)));
      e.name.style.setProperty('--c', EL_COLOR[en.el]);
    }
    toggle(e.back, 'hide', s.stage <= 1 || s.best < 3);
    toggle(e.next, 'hide', s.stage >= s.maxStage);
    toggle(e.challenge, 'on', s.bossTry > 0 && s.stage === s.maxStage && !(en?.boss));

    const g = A.goalAt(s.goal), have = g.have(s), done = have >= g.need;
    setText(e.goalText, g.text);
    setText(e.goalWin, done ? 'Claim' : g.need > 1 ? `${fmt(Math.min(have, g.need))}/${fmt(g.need)}` : goalTab(g.text) === 'fight' ? '' : 'Go');
    e.goalBar.style.transform = `scaleX(${clamp(have / g.need, 0, 1)})`;
    toggle(e.goal, 'done', done);

    const p = this.pick;
    if (p) {
      const cost = p.kind === 'lv' ? A.levelPlan(s, p.id, 1).cost : A.buildPlan(s, p.i, 1, st).cost;
      const key = p.kind === 'lv' ? `c${p.id}${formOf(s.owned[p.id].lv)}` : `b${p.i}`;
      if (e.quickSpr.dataset.k !== key) {
        e.quickSpr.dataset.k = key;
        e.quickSpr.replaceChildren(p.kind === 'lv' ? sprite(frames(p.id, formOf(s.owned[p.id].lv), s.owned[p.id].shiny ? 'gild' : 'own')[0]) : icon('house'));
      }
      if (p.kind === 'lv') {
        const lv = s.owned[p.id].lv, to = nextSpike(lv);
        setText(e.quickName, `Level up ${SP[p.id].name}`);
        setText(e.quickSub, `Level ${lv}, ${lv < 75 ? 'evolves' : 'triples'} at ${to}`);
      } else {
        setText(e.quickName, s.build[p.i] ? `Grow the ${BUILDINGS[p.i].name}` : `Build the ${BUILDINGS[p.i].name}`);
        setText(e.quickSub, s.build[p.i] ? `Level ${s.build[p.i]}` : 'Earns essence, even offline');
      }
      setText(e.quickCost, fmt(cost));
      toggle(e.quick, 'can', s.essence >= cost);
    }
    toggle(e.quick, 'none', !p);

    for (const t of Object.keys(this.nav) as Tab[]) {
      const n = this.nav[t]!;
      toggle(n, 'locked', !this.open(t));
      const dot = t !== 'fight' && this.open(t) ? this.panels[t].badge() : 0;
      const em = n.querySelector('em')!;
      setText(em, dot > 1 ? String(Math.min(99, dot)) : '');
      toggle(n, 'dot', dot > 0);
    }
    if (this.tab !== 'fight') this.panels[this.tab].update();
  }
}
/** Where the player can work on a goal. */
function goalTab(text: string): Tab {
  if (/skill/.test(text)) return 'skills';
  if (/Rekindle|relic/.test(text)) return 'dawn';
  if (/Hearth|Moonwell|Garden|Loom|Forge/.test(text)) return 'home';
  return /rift|creature/.test(text) ? 'creatures' : 'fight';
}
