import { listen } from './listen';
import { endWatch, startWatch, weekOf } from '../core/weekly';
import { bossOf, ALT, BUILD, CHARM, LEARN, PER_REGION, REGIONS, SP, kindOf, nightOf, regionOf, type Line } from '../core/data';
import { CHAPTERS, STORY, VISION, chapterNow, missed, tellable } from '../core/saga';
import { paperAt } from '../core/papers';
import { asked, chapterNo, found, goBelow, knock } from './below';
import { OLD, OLD_DAYS } from '../core/olddays';
import { LESSONS, LESSON_OF, LOOK, needsWhere, newTour, type Lesson, type TourId } from '../core/lessons';
import { chapterCard, chapterLine, nameSheet, storybook } from './story';
import { DAYS } from './film/days';
import { film, known, picture } from './film/play';
import { prepare } from './film/talks';
import { SIZES, sizeText, talk } from './reader';
import { keepsake } from './olddays';
import { calmRow, moonRow, sayRules, setCalm } from './hard';
import { HARD } from '../core/hard';
import { newCourse } from '../core/course';
import { inCourse } from './course';
import { howto, lessonDone, tour, touring, whereHelp } from './help';
import { canWear, REGAL, REGALIA } from '../core/regalia';
import { calc, formOf, skinOf, levelOf, xpNeed, type Stats } from '../core/calc';
import * as A from '../core/actions';
import * as R from '../core/roadside';
import { guide, lacking } from './guide';
import { claimGoal, goalAt, goalOf, guided, type Where } from '../core/goals';
import { debrief, fellTo, type Fight } from '../core/fight';
import { decode, encode, fresh, sanitize, type State } from '../core/state';
import { clamp, dur, fmt } from '../core/num';
import { clearToasts, h, icon, leaving, said, setText, sprite, toast, toggle } from './dom';
import { fullRow } from './full';
import { still } from './creatures';
import { portrait } from './portraits';
import { Sound } from './audio';
import { BattleView } from './battle';
import { claimable, fillBounties } from '../core/book';
import { ledger } from './ledger';
import { askEnding, quote } from './fireside';
import { LESSON, comfort, hello } from '../core/tale';
import * as J from '../core/journey';
import { emptyBowl, gateOpen } from '../core/gate';
import { gateSheet } from './gate';
import { guests as siegeGuests } from '../night/siege';
import { PRIZE, prizes, siegeSheet, staySheet } from './hold';
import { robeSheet } from './wardrobe';
import { openLink, postman } from './letters';
import { asksKit, kitQuestion, kitRow } from './offline';
import { figure } from './keyboard';
import { apple, bringSheet, canHome, hold, homeSheet, installed, offerHome, unsafeSheet } from './keep';
import { reportSheet } from './report';
import { askCount, forgetAll, linkRows, syncBell, tellDiary, wantsCount } from './link';
import * as T from './tunes';
import { settle } from '../core/homes';
import { lives } from '../core/arrive';
import { newcomer } from './village';
import { big, gear, type Trim } from './gear';
import { strayRow } from './road';
import { darkSheet, deedRow, pathSheet, face, lootRow, spoilsRow, type Panel } from './panels';
import { boundSheet } from './rift';

const KEY = 'wardbound.v6', SPARE = 'wardbound.spare';
const OLD_KEYS = ['wardbound.v5', 'wardbound.save.v4'];
export type Tab = Where;
const TABS: [Tab, string, string][] = [['road', 'map', 'Road'], ['creatures', 'paw-print', 'Creatures'], ['home', 'house', 'Sanctuary'], ['skills', 'sparkles', 'Skills'], ['deep', 'arrow-down-to-line', 'Descent']];

export class App {
  s: State;
  st: Stats;
  snd = new Sound();
  tab: Tab = 'road';
  battle!: BattleView;
  shakeOn = true;
  private regalia: string[] | null = null;
  private panels!: Record<Tab, Panel>;
  /** What a big screen adds to the frame around the pages. */
  private trim: Trim | null = null;
  private e: Record<string, HTMLElement> = {};
  private nav: Partial<Record<Tab, HTMLElement>> = {};
  private last = performance.now();
  private slow = 0;
  private saveT = 0;
  /** How long this screen has been quiet, before it introduces itself. */
  private calm = 0;
  /** While a chapter is being watched: the way back to the book. Whatever is told next takes it along. */
  episode: (() => void) | null = null;
  private modal: HTMLElement | null = null;
  private queue: (() => void)[] = [];
  /** Your own game, while a lesson plays with borrowed things. */
  private real: { s: State; tab: Tab; queue: (() => void)[] } | null = null;
  private shown: Record<string, number> = {};
  /** Seconds played since the diary was last kept, and the fight that was last begun. */
  private played = 0;
  private fightName = '';
  /** The browser refuses to write anything down. */
  unsafe = false;
  private warned = false;
  private held = false;
  private music = { region: 0, stage: 0, fight: false, boss: false, drill: false, below: false };
  private dj = new T.Dj();

  constructor(private root: HTMLElement) {
    const now = Date.now();
    let loaded: State | null = null, moved = false, veteran = false, grown = false, acts = false;
    try {
      // The spare copy is from the start of the last visit, for when the save itself is damaged.
      for (const k of [KEY, SPARE]) {
        const raw = loaded ? null : localStorage.getItem(k);
        if (!raw) continue;
        try { const old = JSON.parse(raw); loaded = sanitize(old, now); grown = !!loaded && loaded.best > 3 && !(old.gv >= 2); acts = !!loaded && loaded.best > 3 && !(old.gv >= 3); } catch { /* damaged: try the other one */ }
      }
      if (loaded) localStorage.setItem(SPARE, JSON.stringify(loaded));
      if (!loaded) {
        const old = localStorage.getItem(OLD_KEYS[0]);
        loaded = old ? sanitize(JSON.parse(old), now) : null;
        moved = !!loaded;
        veteran = !loaded && !!localStorage.getItem(OLD_KEYS[1]);
      }
    } catch {
      /* storage blocked or damaged: play on with a fresh save */
    }
    this.s = loaded ?? fresh(now);
    if (veteran) this.s.keys += 5;
    if (!this.s.log.visits.length) J.visit(this.s, now);
    if (new URLSearchParams(location.search).has('test')) this.s.log.test = true;
    this.st = calc(this.s);
    this.build();
    this.applyOpts();
    this.snd.silent = () => toast('No connection, so no voices or music. Settings can take them along next time', 'bad');
    this.title();
    openLink(this);
    window.addEventListener('hashchange', () => openLink(this));
    if (moved) this.later(() => this.openModal(this.sheet('', h('h2', {}, 'Wardbound has changed'), h('p', {}, 'Fights are now turn by turn, and your sanctuary is a place you lay out yourself.'), h('p', {}, 'Your creatures, their stars and your keys came with you, plus 5 keys as thanks. Levels and buildings start fresh.'), h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Let’s go'))));
    else if (loaded) this.welcomeBack();
    else if (veteran) this.later(() => toast('Thank you for playing the first version. 5 rift keys are yours.', 'gold'));
    // Whoever has played for a while knows where everything is.
    if (loaded && loaded.best > 3) for (const t of Object.keys(this.nav) as TourId[]) if (this.open(t as Tab) && newTour(this.s, t) && grown) this.s.seen.push('tour' + t);
    if (grown) this.later(() => this.openModal(this.sheet('grown', h('div', { class: 'bigcharm' }, icon('book-open')), h('h2', {}, 'The story has found its voice'), h('p', {}, 'Everybody speaks now, and the book can read itself to you. There is much more in it, also about places you have already been.'), h('p', {}, this.s.best >= 10 ? 'You can live through the old days yourself, and bring something back.' : 'There are exercises in Wren’s yard, for whenever you want to practise.'), h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); storybook(this, 0); } }, 'Read it')))));
    if (loaded) sayRules(this, true);
    // Whoever is far along already hears it once: there is more, and nothing of it is lost.
    if (acts && !grown && missed(this.s)) this.later(() => this.openModal(this.sheet('grown', h('div', { class: 'bigcharm' }, icon('book-open')), h('h2', {}, 'There is more to it'), h('p', {}, `The story has grown. There are ${missed(this.s)} scenes in places you have already been, and some of them ask you something.`), h('p', {}, 'They are in your book, in their own chapters, whenever you like. Your fights, creatures and buildings have not changed.'),
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => this.closeModal() }, 'Later'), h('button', { class: 'btn', onclick: () => { this.closeModal(); storybook(this); } }, 'Open the book')))));
    // On an iPhone the home screen has its own storage, so a game from Safari does not come along by itself.
    if (!loaded && installed() && apple()) this.later(() => bringSheet(this));
    // It begins with a film. Whoever was here before there was one is asked whether they want to see it.
    if (!this.s.seen.includes('r0')) this.tell('o0');
    else if (!this.s.seen.includes('o0')) { this.s.seen.push('o0'); this.later(() => this.openModal(this.sheet('grown', h('div', { class: 'bigcharm' }, icon('book-open')), h('h2', {}, 'It has a beginning now'), h('p', {}, 'How it started, as a film of a minute and a half: a heart that skips a beat, an old man, and somebody who was talking to an oak tree.'), h('p', {}, 'You can also find it in your book, in the first chapter.'), h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => this.close(() => this.play('o0')) }, 'Watch it'))))); }
    // What came back along the road became films later on. Whoever has some of them already is told where they are.
    if (!this.s.seen.includes('films')) {
      const had = Object.keys(VISION).filter((k) => k !== 'o0' && this.s.seen.includes(k)).length;
      this.s.seen.push('films');
      if (had) this.later(() => this.openModal(this.sheet('grown', h('div', { class: 'bigcharm' }, icon('book-open')), h('h2', {}, 'Your memories move now'), h('p', {}, had > 1 ? `What came back to you along the road is a film now. You have ${had} of them already.` : 'What came back to you along the road is a film now. You have one already.'), h('p', {}, 'They are in your book. You can watch a whole chapter there, with everybody who was in it.'),
        h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); storybook(this); } }, 'Open the book')))));
    }
    this.tell('r0');
    if (loaded) this.arrivals();
    if (this.s.best >= 60 && !this.s.seen.includes('dark')) this.dusk();
    if (this.s.best >= 60 && !this.s.ending) { this.play('x5'); askEnding(this); }
    if (this.s.best >= 120) { if (!this.s.seen.includes('x11')) this.named(); else this.tell('x12'); }
    for (const k of ['essence', 'timber', 'stone'] as const) this.shown[k] = this.s[k];
    requestAnimationFrame((t) => this.loop(t));
  }
  refresh(): void {
    fillBounties(this.s);
    this.st = calc(this.s);
    if (this.s.team.length > this.st.slots) this.s.team.length = this.st.slots;
    this.tick();
  }
  xpNeed(): number {
    return xpNeed(this.s.lvl);
  }
  /** True while a dialog covers the game, so battles wait. */
  get blocked(): boolean {
    return this.modal !== null || touring() || inCourse();
  }
  get practising(): boolean {
    return this.real !== null;
  }
  /** Something is waiting for its turn. */
  get waiting(): boolean {
    return this.queue.length > 0;
  }

  // ------------------------------------------------------------ layout
  /** Puts the frame and the pages in place: for this size of screen, and again when the window becomes another kind of screen. */
  private lay(): void {
    const e = this.e;
    this.nav = {};
    const good = (k: string, ic: HTMLElement): HTMLElement => h('button', { class: `good-${k}`, 'aria-label': k[0].toUpperCase() + k.slice(1), onclick: () => { this.snd.tap(); toast(GOOD_TEXT[k]); } }, ic, (e[k] = h('b', {})));
    const top = h('header', { class: 'top' }, h('div', { class: 'goods' }, good('essence', h('span', { class: 'gem sm' })), good('timber', icon('tree-pine', 'timber')), good('stone', icon('mountain', 'stone'))),
      h('button', { class: 'chip', 'aria-label': 'Rift keys', onclick: () => this.go('creatures') }, icon('key'), (e.keys = h('b', {}))),
      (e.help = h('button', { class: 'chip sq helpbtn', 'aria-label': 'How to play', onclick: () => howto(this) }, icon('circle-help'))),
      h('button', { class: 'chip sq', 'aria-label': 'Settings', onclick: () => this.settings() }, icon('settings')));
    e.goalText = h('span', {});
    e.goalWhy = h('small', {});
    e.goalBar = h('i', {});
    e.goalWin = h('span', { class: 'win' });
    e.goal = h('button', { class: 'goal', onclick: () => this.claim() }, h('span', { class: 'gtext' }, e.goalText, e.goalWhy, h('span', { class: 'gbar' }, e.goalBar)), e.goalWin);
    e.panel = h('section', { class: 'panel' });
    const nav = h('nav', { class: 'nav' }, h('div', { class: 'brand', 'aria-hidden': 'true' }, sprite(portrait('wren')), h('b', {}, 'Wardbound')));
    for (const [i, [t, ic, name]] of TABS.entries()) {
      const btn = h('button', { onclick: () => this.go(t) }, icon(ic, 'on'), icon('lock', 'off'), h('span', {}, name), h('em', {}), h('kbd', { 'aria-hidden': 'true' }, String(i + 1)));
      this.nav[t] = btn;
      nav.append(btn);
    }
    this.battle = new BattleView(this);
    e.jobs = h('em', {});
    const aims = h('div', { class: 'aims' }, e.goal, (e.all = h('button', { class: 'chip sq all', 'aria-label': 'All goals', onclick: () => { this.snd.tap(); ledger(this); } }, icon('flag'), e.jobs)));
    this.root.replaceChildren(top, aims, e.panel, nav, this.battle.el);
    this.panels = gear().panels(this);
    this.trim = gear().trim(this, { top, aims, nav });
  }
  private build(): void {
    const e = this.e;
    this.lay();
    this.go('road', true);
    let width = window.innerWidth, was = big();
    // From a phone's page to a pc's, or back. Not in the middle of a fight: then as soon as it is over.
    const turn = (): void => { if (this.battle.active) { window.setTimeout(turn, 1000); return; } was = big(); this.lay(); this.go(this.tab, true); };
    window.addEventListener('resize', () => {
      gear().dress();
      if (big() !== was) { was = big(); turn(); return; }
      // On a phone the height changes whenever the bars of the browser come and go. Then a page only fits itself in again, and stays where it was.
      if (window.innerWidth === width && !big()) { this.panels[this.tab].update(); return; }
      width = window.innerWidth;
      this.panels[this.tab].show();
    });
    window.addEventListener('keydown', (ev) => {
      if (this.modal || this.blocked || this.battle.active || ev.defaultPrevented || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      const t = TABS[figure(ev) - 1]?.[0];
      if (t && t !== this.tab) this.go(t);
      else if (ev.key === 'Escape') { ev.preventDefault(); this.settings(); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && this.tab === 'road' && !(ev.target instanceof HTMLButtonElement)) { ev.preventDefault(); (e.panel.querySelector('.sgo .btn') as HTMLElement | null)?.click(); }
    });
    // Enter presses the button a window is about, unless you have walked to another one with Tab or the arrows. Escape puts it away.
    let walked = false;
    window.addEventListener('pointerdown', () => { walked = false; }, true);
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Tab' || ev.key.startsWith('Arrow')) walked = true;
      const m = this.modal, to = ev.target as HTMLElement;
      if (!m || this.real || touring() || ev.repeat || ev.defaultPrevented || m.classList.contains('thegate') || to.matches?.('textarea')) return;
      const go = m.querySelector<HTMLElement>('[data-go]');
      if (ev.key === 'Escape') { ev.preventDefault(); (m.querySelector<HTMLElement>(':scope > .wx') ?? leaving(m) ?? go)?.click(); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && !to.matches?.('input:not([type="range"])')) {
        const at = walked && to !== go && m.contains(to) ? to : null;
        // What you have walked to is pressed by the browser itself, if it is a real button.
        if (at?.matches('button, a, summary')) return;
        ev.preventDefault();
        (at?.matches('[role="button"]') ? at : go)?.click();
      }
    });
    // iPhones only start sound when a finger lifts, other browsers already when it lands.
    for (const k of ['pointerdown', 'pointerup', 'touchend', 'click']) window.addEventListener(k, () => this.snd.unlock(), true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.save(); this.snd.pause(); tellDiary(this, true); void syncBell(this); } else { this.welcomeBack(); if (!this.modal?.classList.contains('thegate')) this.snd.unlock(); }
    });
    window.addEventListener('pagehide', () => this.save());
  }

  // ------------------------------------------------------------ navigation
  open(t: Tab): boolean {
    const s = this.s;
    if (t === 'road') return true;
    if (t === 'creatures') return s.goal >= 1 || s.best >= 1;
    if (t === 'home') return s.goal >= 2 || s.best >= 2;
    if (t === 'skills') return s.goal >= goalOf('skill') || s.best >= 4;
    return levelOf(s, 'loom') > 0;
  }
  go(t: Tab, quiet = false): void {
    if (!this.open(t)) {
      this.snd.deny();
      toast(t === 'deep' ? 'Build the Rift Loom in your sanctuary to open the Descent' : 'Opens in a moment. Follow the goal above.');
      return;
    }
    if (!quiet) this.snd.tap();
    this.tab = t;
    this.calm = 0;
    document.body.dataset.tab = t;
    for (const k of Object.keys(this.nav) as Tab[]) {
      toggle(this.nav[k]!, 'sel', k === t);
      this.nav[k]!.setAttribute('aria-current', k === t ? 'page' : 'false');
    }
    this.e.panel.replaceChildren(this.panels[t].el);
    this.panels[t].show();
    for (const c of [this.e.panel, this.panels[t].el, ...this.panels[t].el.querySelectorAll('.col, .unfold')]) c.scrollTop = 0;
    document.body.classList.remove('lifted');
    if (t === 'home') {
      this.tell('base');
      if (lives(this.s, 'rook')) this.tell('folk');
      if (this.s.ending) this.tell('fire');
      if (!this.real) knock(this);
      // The tune at home has a hole in it now. Said once, quietly, for who plays without sound.
      if (this.s.best >= 30 && !this.s.ending && !this.s.seen.includes('noflute')) { this.s.seen.push('noflute'); this.later(() => toast('♪ The same tune. Nobody is playing the flute.')); }
    }
    this.tick();
  }

  // ------------------------------------------------------------ a borrowed game
  /** For a lesson: puts another game in place of yours. Yours is saved first, and nothing is written until it is back. */
  lend(s: State): void {
    if (this.real || this.battle.active) return;
    this.save();
    this.real = { s: this.s, tab: this.tab, queue: this.queue };
    this.modal?.remove();
    this.modal = null;
    this.queue = [];
    this.swap(s, 'road');
  }
  giveBack(): void {
    const r = this.real;
    if (!r) return;
    this.real = null;
    this.modal?.remove();
    this.modal = null;
    this.queue = [];
    this.swap(r.s, r.tab);
    this.queue = r.queue;
    // Your own buildings went on in the meantime.
    this.welcomeBack();
  }
  private swap(s: State, t: Tab): void {
    clearToasts();
    this.s = s;
    this.st = calc(s);
    toggle(document.body, 'borrowed', !!this.real);
    for (const k of ['essence', 'timber', 'stone'] as const) this.shown[k] = s[k];
    for (const k of Object.keys(this.panels) as Tab[]) this.panels[k].reset?.();
    this.go(t, true);
    this.refresh();
  }

  // ------------------------------------------------------------ creatures
  level(id: string, q: A.Qty): number {
    const o = this.s.owned[id], before = formOf(o.lv), had = o.lv;
    const n = A.levelUp(this.s, id, q);
    if (!n) { this.snd.deny(); return 0; }
    this.snd.buy();
    this.refresh();
    if (had < 5 && o.lv >= 5) toast(`${SP[id].name} learned its ultimate: ${SP[id].moves[2].name}`, 'gold');
    if (formOf(o.lv) > before) {
      // The full ceremony plays once per form.
      const key = `e${id}${formOf(o.lv)}`;
      if (!this.s.seen.includes(key)) { this.s.seen.push(key); this.later(() => this.evolved(id)); }
      if (A.needsPath(this.s, id)) this.later(() => { if (A.needsPath(this.s, id)) pathSheet(this, id); });
    }
    LEARN.forEach((at, i) => { if (had < at && o.lv >= at) toast(`${SP[id].name} learned ${ALT[id][i].name}. Swap moves under Details.`, 'gold'); });
    return n;
  }
  /** Add to the team, take off the team, or choose whose place to take. */
  join(id: string): void {
    const s = this.s, say = (t: string): void => { this.snd.deny(); toast(t); };
    if (s.run) return say('Your team is fixed until you return from the Descent');
    if (s.trips.some((t) => t.id === id)) return say(`${SP[id].name} is on an expedition`);
    if (s.team.includes(id)) {
      if (!A.leaveTeam(s, id)) return say('Your team needs at least one creature');
      this.snd.tap();
      return this.refresh();
    }
    if (s.team.length < this.st.slots) { A.setTeam(s, id, s.team.length, this.st.slots); this.snd.buy(); return this.refresh(); }
    this.openModal(this.sheet('', h('h2', {}, `Whose place does ${SP[id].name} take?`), h('div', { class: 'choose' }, ...s.team.map((t, i) => h('button', { onclick: () => { A.setTeam(s, id, i, this.st.slots); this.snd.buy(); this.refresh(); this.closeModal(); } }, face(this, t), h('b', {}, SP[t].name), h('small', {}, `Lv ${s.owned[t].lv} ${SP[t].role}`)))), h('button', { class: 'btn ghost', 'data-go': true, onclick: () => this.closeModal() }, 'Cancel')));
  }

  // ------------------------------------------------------------ fights
  private enter(fight: Fight, title: string, land: string, region: number, boss: boolean, done: (won: boolean, f: Fight) => void, more: { lesson?: number; stage?: number; auto?: boolean; pays?: boolean; drill?: Lesson } = {}): void {
    // Not while Wren is explaining something: it would wait behind the words for ever.
    if (inCourse()) return;
    clearToasts();
    this.snd.surge();
    this.fightName = title;
    this.music = { region, stage: more.stage ?? 0, fight: true, boss, drill: !!more.drill, below: land === 'below' };
    document.body.classList.add('fighting');
    this.battle.start({ fight, title, land, region, boss, lesson: 0, stage: 0, auto: false, pays: false, ...more, done: (won, f) => {
      this.music.fight = false;
      document.body.classList.remove('fighting');
      done(won, f);
      this.refresh();
      this.save();
    } });
  }
  /** A bound stray is yours at once, even when the fight is lost or the game closes. */
  tamed(u: { sp: string; shiny: boolean }, stage: number): void {
    const p = A.tame(this.s, stage, u.sp, u.shiny);
    this.save();
    this.later(() => boundSheet(this, p, stage ? undefined : 'comes up with you'));
  }
  fightStage(stage: number): void {
    if (stage > this.s.best + 1 || this.battle.active) return;
    if (this.s.run) return this.confirm('You are still in the Descent', 'Return first? You keep everything you earned there.', 'Return', () => this.endDeep(false));
    const k = regionOf(stage);
    const fight = A.startStage(this.s, this.st, stage), first = stage === 1 && this.s.best === 0;
    // The very first Wraith stands a little longer, so there is time to learn both halves of a fight.
    if (first) for (const f of fight.foes) { f.guard = f.guardMax = 6; f.hp = f.max *= 1.25; }
    this.enter(fight, kindOf(stage) === 'boss' ? bossOf(stage).name : `Stage ${stage}`, REGIONS[k].id + (nightOf(stage) % 2 ? '2' : ''), k + nightOf(stage), kindOf(stage) === 'boss', (won, f) => {
      if (!won) {
        const held = f.hard && A.heldBack(this.s, this.st, stage);
        A.tally(this.s, f, false);
        if (f.hard) A.learn(this.s, stage);
        this.persist();
        return this.lost(f, () => this.fightStage(stage), held ? 'You know this place a little better now: next time more of your strength counts.' : '', '', f.hard && A.triesAt(this.s, stage) > 1 ? { text: 'Fight it calmly instead', go: () => { setCalm(this, true); toast('Calm is on. You can turn it off next to Fight'); this.panels.road.show(); this.fightStage(stage); } } : null);
      }
      const w = A.winStage(this.s, this.st, f, stage);
      this.refresh();
      this.snd.fanfare(true);
      const last = stage % PER_REGION === 0;
      // Whatever is still to be told comes first, then the next fight.
      this.later(() => this.results(kindOf(stage) === 'boss' ? 'The way is clear' : 'Victory', w.loot, w.stars, w.hurried, w.first ? (last || stage === 2 || stage === 3 ? null : () => this.later(() => this.fightStage(stage + 1))) : () => this.later(() => this.fightStage(w.moon ? stage + 1 : stage)), '', f, !w.first && !w.moon, [moonRow(this, w.moon), w.stray ? strayRow(this, w.stray) : !w.moon && w.first && stage > 2 ? this.followed() : null]));
      if (w.first && last) {
        const n = stage / PER_REGION;
        this.tell(`b${n - 1}`);
        if (stage === 120) this.named(); else { this.tell(`v${n - 1}`); this.tell(`x${n - 1}`); }
        if (stage === 60) askEnding(this);
        if (w.guest) { const g = w.guest; this.later(() => boundSheet(this, g)); }
        this.tell(`r${n}`);
        if (stage >= 60 && stage < 120) this.dusk();
        this.remind(stage);
      }
      if (w.first) this.tell(`s${stage}`);
      this.arrivals();
      const paper = !w.first || stage % 10 === 5 ? paperAt(this.s, stage) : null;
      if (paper) this.later(() => found(this, paper));
      if (w.first && stage === 3) this.later(() => this.note('users', 'Room for one more', 'Your team can now hold three creatures. Three elements means many more reactions.', 'creatures'));
      // The first ones follow you home after stage 2. From then on they are mentioned after a win, and wait on the road page.
      if (w.first && stage === 2) this.later(() => siegeSheet(this));
      if (w.first && stage === 10) this.tell('siege');
      sayRules(this);
      postman(this);
    }, { lesson: first ? 1 : 0, stage, auto: A.mayAuto(this.s, stage), pays: true });
  }
  /** The dangerous shortcut from a split in the road. */
  fightShort(): void {
    if (this.battle.active || this.s.run) { if (this.s.run) this.fightStage(1); return; }
    const k = regionOf(Math.max(1, this.s.best));
    this.enter(R.startShort(this.s, this.st), 'The shortcut', REGIONS[k].id, k, false, (won, f) => {
      const w = won ? R.winShort(this.s, f) : null;
      if (!w) { A.tally(this.s, f, false); return this.lost(f, () => this.fightShort(), 'They were ready for you. The shortcut stays open, so you can come back stronger.'); }
      this.snd.fanfare(true);
      this.later(() => this.results('Out the other side', { essence: w.essence, timber: 0, stone: 0, keys: 1, insight: 0, xp: 0, charms: [w.charm], levels: 0 }, 0, 0, null, '', f));
      this.panels.road.show();
    }, { pays: true });
  }
  /** Something else is going on that a duel would interrupt. */
  engaged(): boolean {
    if (this.battle.active) return true;
    if (this.s.run) { this.snd.deny(); toast('Return from the Descent first'); return true; }
    return false;
  }
  /** An even fight from a letter. It pays nothing by itself and costs nothing. */
  duel(fight: Fight, title: string, land: string, done: (won: boolean, f: Fight) => void): void {
    if (this.engaged()) return;
    // Whatever was still waiting to be shown comes after the result, not in front of it.
    const rest = this.queue;
    this.queue = [];
    this.enter(fight, title, land, 1, false, (won, f) => { done(won, f); this.queue.push(...rest); });
  }
  fightWatch(team: string[]): void {
    if (this.battle.active || this.s.run) return;
    const n = weekOf(Date.now());
    this.enter(startWatch(n, team), 'The Long Watch', 'span2', 3, false, (_won, f) => {
      const w = endWatch(this.s, f);
      if (w.waves) this.snd.fanfare(w.record); else this.snd.miss();
      this.later(() => this.openModal(this.sheet('results', h('h2', {}, `${w.waves} wave${w.waves === 1 ? '' : 's'} held`), h('p', {}, w.record && w.waves ? 'Your best watch ever.' : `Best this week: ${this.s.week.best}.`), ...w.prizes.map((p) => h('p', { class: 'keyline' }, icon('gift'), `You got ${p}`)), w.charm ? h('div', { class: 'charm won' }, icon(CHARM[w.charm].icon), h('b', {}, CHARM[w.charm].name), h('small', {}, 'Charm')) : null,
        h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Done'), h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); this.later(() => this.fightWatch(team)); } }, 'Again')))));
    });
  }
  /** A memory of the old days, with borrowed creatures and an idea of its own. */
  fightOld(id: string, again = false): void {
    const x = OLD[id], s = this.s;
    if (this.battle.active || s.best < x.at) return;
    if (s.run) { this.snd.deny(); toast('Return from the Descent first'); return; }
    const go = (): void => this.enter(A.startOld(id), x.name, x.land, Math.max(0, REGIONS.findIndex((q) => x.land.startsWith(q.id))), false, (won, f) => {
      if (!won) return this.lost(f, () => this.fightOld(id, true), 'Everyone gets the same creatures here, so it is all about how you use them.', x.rule);
      this.snd.fanfare(true);
      this.speak(x.after, () => {
        if (A.winOld(s, id)) { this.refresh(); this.persist(); this.later(() => keepsake(this, x.id)); } else this.later(() => storybook(this, undefined, 'old'));
      }, false, undefined, `${id}1`);
    });
    if (again) go(); else this.speak(x.before, () => this.later(() => this.openModal(this.sheet('idea', h('h2', {}, x.name), h('p', {}, x.rule), x.hold ? h('p', { class: 'keyline' }, icon('hourglass'), `Hold for ${x.hold} rounds`) : null, h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); go(); } }, 'Begin')))), false, undefined, `${id}0`);
  }
  /** After every boss something of the old days comes back. */
  /** The second night: from here on there are creatures that never come out by day, five more in every place. */
  private dusk(): void {
    this.tell('dark');
    this.later(() => darkSheet(this, regionOf(Math.min(120, this.s.best + 1))));
  }
  private remind(stage: number): void {
    const x = OLD_DAYS.find((q) => q.at === stage);
    if (!x || this.s.old.includes(x.id)) return;
    this.later(() => this.openModal(this.sheet('remind', picture(DAYS[x.id], this.shakeOn, known(this)), h('h2', {}, 'A memory has come back'), h('p', {}, `“${x.name}”. You can live through it, and bring something home.`), h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Later'), h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); this.fightOld(x.id); } }, 'Live through it')), h('p', { class: 'note' }, 'It stays in your story book, under Old days.'))));
  }
  /** The battle screen, part by part, and then a fight to try things in. */
  showFight(): void {
    if (this.battle.active) return;
    this.enter(LOOK.build(), LOOK.name, 'home', 0, false, () => undefined, { drill: LOOK });
    window.setTimeout(() => { if (this.battle.active) tour(this, 'battle'); }, 900);
  }
  /** One exercise in Wren's yard. Leaving early is fine. */
  practise(id: string): void {
    if (this.battle.active) return;
    const x = LESSON_OF[id];
    this.enter(x.build(), x.name, 'home', 0, false, (won) => { if (won) this.later(() => lessonDone(this, id)); }, { drill: x });
  }
  /** Behind the torn page. */
  fightEcho(): void {
    if (this.battle.active || this.s.run) { if (this.s.run) toast('Return from the Descent first'); return; }
    this.speak(LESSON.before, () => this.enter(A.startEcho(this.s, this.st), 'One last lesson', 'hollow2', 5, true, (won, f) => {
      if (!won) { A.tally(this.s, f, false); return this.lost(f, () => this.fightEcho(), '“Again,” says Wren. “You’re dropping your left.”'); }
      const fresh = A.winEcho(this.s, f);
      this.snd.fanfare(true);
      this.speak(LESSON.after, () => { if (fresh) toast('Wren’s walking stick: +15% damage on Perfect strikes, +10% spirit. And 5 rift keys and 10 insight.', 'gold'); }, false, undefined, 'echo1');
    }), false, undefined, 'echo0');
  }
  /** Down the stair, to the first Warden. */
  fightFirst(again = false): void {
    if (this.battle.active || this.s.run) { if (this.s.run) toast('Return from the Descent first'); return; }
    const go = (): void => this.enter(A.startFirst(this.s, this.st), 'Under the First Bell', 'below', 5, true, (won, f) => {
      A.tally(this.s, f, won);
      if (!won) return this.lost(f, () => this.fightFirst(true), '“Sh,” she says. “You’ll wake her.” She has not moved from her place.');
      asked(this);
    });
    if (again) return go();
    if (!this.s.seen.includes('z1')) this.s.seen.push('z1');
    this.speak(() => tellable(this.s, STORY.z1), go, false, 'memory', 'z1');
  }
  /** The stair under the bell, from the map or the book. */
  below(): void { goBelow(this); }
  /** Wraiths at the gate: hold it in time with the music, or fight them turn by turn. */
  siege(): void {
    if (this.busy) return;
    if (this.s.robe === 1) return robeSheet(this);
    if (this.s.stay.length) return staySheet(this);
    if (!A.siegeReady(this.s)) { this.snd.deny(); toast(A.siegeTimed(this.s) ? `Quiet for now. The next siege comes in ${dur(A.SIEGE_EVERY - this.s.siege)}.` : 'Quiet for now. The next ones follow you home after a new stage.'); return; }
    if (this.s.run) return this.fightStage(1);
    siegeSheet(this);
  }
  /** A fight or a siege fills the screen, so nothing else may come in between. */
  get busy(): boolean { return this.battle.active || !!this.modal?.classList.contains('thegate'); }
  fightSiege(): void {
    if (!A.siegeReady(this.s) || this.battle.active || this.s.run) return;
    const few = A.strayTime(this.s), guests = [...new Set(siegeGuests(this.s).waves.flat())];
    this.enter(A.startSiege(this.s, this.st), few ? 'At the gate' : 'Siege', 'home', 0, false, (won, f) => {
      if (!won) { A.loseSiege(this.s, f); return few ? this.lost(f, () => this.fightSiege(), 'They are still at your gate, and they are in no hurry.') : this.lost(f, null, 'They broke through and left again. The next wave comes sooner, so you can try again soon.'); }
      const w = A.winSiege(this.s, this.st, f, Math.random, guests);
      this.snd.fanfare(true);
      this.later(() => this.results('The sanctuary holds', w.loot, 0, w.hurried, null, '', f));
      prizes(this);
    }, { pays: true });
  }
  fightDeep(): void {
    const run = this.s.run;
    if (!run || run.offer.length || this.battle.active) return;
    const land = REGIONS[Math.floor((run.floor - 1) / 5 + 5) % REGIONS.length].id;
    this.enter(A.startDeep(this.s, this.st), `Floor ${run.floor}`, land, 5, run.floor % 10 === 0, (won, f) => {
      if (won) { A.winDeep(this.s, f); this.snd.fanfare(); this.panels.deep.show(); } else { A.tally(this.s, f, false); this.endDeep(true, f); }
    }, { auto: run.floor <= this.s.deep && !A.dweller(this.s) });
  }
  endDeep(fell: boolean, f: Fight | null = null): void {
    if (!this.s.run) return;
    const r = A.leaveDeep(this.s, this.st), d = f && debrief(f, this.s.opts.relax);
    this.refresh();
    this.snd.fanfare(r.record);
    this.later(() => this.results(fell ? `You fell on floor ${r.floors + 1}` : 'Back in the light', r.loot, 0, 0, null, r.record && r.floors ? `New record: floor ${r.floors}` : `Floors cleared: ${r.floors}`, null, false, d ? [d.near.startsWith('So') ? h('p', { class: 'near' }, d.near) : null, h('p', { class: 'debrief' }, icon('telescope'), h('span', {}, d.tip)), deedRow(f!)] : []));
    if (this.tab === 'deep') this.panels.deep.show();
  }
  results(title: string, l: A.Loot, stars: number, hurried: number, again: (() => void) | null, note = '', f: Fight | null = null, same = false, extra: (HTMLElement | null)[] = []): void {
    this.openModal(this.sheet('results', h('h2', {}, title),
      stars ? h('div', { class: 'bigstars' }, ...[1, 2, 4].map((b, i) => h('span', { class: stars & b ? 'on' : '', style: `animation-delay:${0.15 + i * 0.18}s` }, icon('star')))) : null,
      stars && !f?.auto ? h('p', { class: 'note' }, [stars & 2 ? '' : 'let nobody faint', stars & 4 ? '' : 'be faster'].filter(Boolean).join(' and ').replace(/^(?=.)/, 'For the missing stars: ') || 'All three stars!') : null,
      note ? h('p', {}, note) : null, lootRow(l), f && this.s.best > 1 ? h('div', { class: 'feats' }, spoilsRow(f), deedRow(f)) : null,
      ...l.charms.map((c) => h('div', { class: 'charm won' }, icon(CHARM[c].icon), h('b', {}, CHARM[c].name), h('small', {}, 'Charm'))),
      l.levels ? h('p', { class: 'keyline' }, icon('sparkles'), `Warden level ${this.s.lvl}`) : null,
      hurried ? h('p', { class: 'note' }, `Your builders got ${dur(hurried)} ahead.`) : null,
      ...extra, this.after(again, same)));
  }
  /** Somebody came after you: said once, on the page of the win. */
  private followed(): HTMLElement | null {
    const p = A.prizeOf(this.s);
    if (!A.strayTime(this.s) || !A.siegeReady(this.s) || !p) return null;
    return h('button', { class: 'wishrow followed', onclick: () => { this.closeModal(); this.later(() => this.siege()); } }, icon('castle'), h('span', {}, h('b', {}, 'They followed you home'), h('small', {}, `A minute at the gate. To win: ${PRIZE[p].name.toLowerCase()}`)));
  }
  /** What to do after a win. New players are sent past their goal first, so levels and buildings are not missed. */
  private after(again: (() => void) | null, same = false): HTMLElement {
    const s = this.s, g = goalAt(s.goal), done = g.have(s) >= g.need, next = (cls: string): HTMLElement => h('button', { class: `btn ${cls}`, 'data-go': !cls, onclick: () => { this.closeModal(); again!(); } }, same ? 'Again' : 'Next stage');
    if (guided(s) && (done || (g.do !== 'fight' && !lacking(this)))) return h('div', { class: 'two' }, again ? next('ghost') : null, h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); if (done) this.claim(); else this.go(g.where); } }, done ? 'Claim goal' : 'Next goal'));
    return h('div', { class: 'two' }, h('button', { class: `btn ${again ? 'ghost' : ''}`, 'data-go': !again, onclick: () => this.closeModal() }, again ? 'Map' : 'Continue'), again ? next('') : null);
  }
  lost(f: Fight, again: (() => void) | null, text = '', idea = '', other: { text: string; go: () => void } | null = null, note = 'You lost nothing. Earlier stages still pay well.'): void {
    this.snd.miss();
    const kind = comfort(this.s), d = debrief(f, this.s.opts.relax);
    // With borrowed creatures nobody can say: come back stronger.
    if (idea && d.tip.startsWith('You played this well')) d.tip = idea;
    this.later(() => this.openModal(this.sheet('results', h('h2', {}, 'Your team fainted'), kind && quote(kind), text ? h('p', {}, text) : null, h('p', { class: 'near' }, d.near), f.fallen.length ? h('p', { class: 'fell' }, fellTo(f.fallen)) : null, h('p', { class: 'debrief' }, icon('telescope'), h('span', {}, d.tip)), deedRow(f), h('p', { class: 'note' }, note),
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': !again, onclick: () => this.closeModal() }, again ? 'Back' : 'Continue'), again ? h('button', { class: 'btn', 'data-go': true, onclick: () => this.close(again) }, 'Try again') : null), other ? h('button', { class: 'link', onclick: () => this.close(other.go) }, other.text) : null)));
  }
  haul(title: string, l: A.Loot): void {
    this.later(() => this.results(title, l, 0, 0, null));
  }
  claimPatrol(): void {
    const l = A.claimPatrol(this.s, this.st);
    if (!l) { this.snd.deny(); toast(this.s.best ? 'The chest needs a minute to fill' : 'Win your first fight to send out patrols'); return; }
    this.snd.fanfare();
    this.haul('Patrol chest', l);
    this.refresh();
  }
  private note(ic: string, title: string, text: string, to: Tab): void {
    this.snd.fanfare();
    this.openModal(this.sheet('', h('div', { class: 'bigcharm' }, icon(ic)), h('h2', {}, title), h('p', {}, text), h('button', { class: 'btn', 'data-go': true, onclick: () => { this.closeModal(); this.go(to); } }, 'Show me')));
  }
  confirm(title: string, text: string, yes: string, act: () => void): void {
    this.openModal(this.sheet('', h('h2', {}, title), h('p', {}, text), h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => this.closeModal() }, 'Stay'), h('button', { class: 'btn', onclick: () => { this.closeModal(); act(); } }, yes))));
  }

  private claim(): void {
    const q = goalAt(this.s.goal), got = claimGoal(this.s);
    if (!got) return this.go(q.where);
    this.snd.fanfare();
    this.e.goal.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 260 });
    const bits = [`${fmt(got.essence)} essence`, q.timber && `${q.timber} timber`, q.stone && `${q.stone} stone`, q.keys && `${q.keys} rift key${q.keys > 1 ? 's' : ''}`, q.insight && `${q.insight} insight`].filter(Boolean) as string[];
    toast(`You got ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0]}`, 'gold');
    this.refresh();
  }

  // ------------------------------------------------------------ overlays, shown one at a time
  later(f: () => void): void {
    this.queue.push(f);
    this.pump();
  }
  private pump(): void {
    // One at a time, but something that shows nothing must not hold up the rest.
    while (!this.modal && this.queue.length && !this.battle?.active && !touring()) this.queue.shift()!();
  }
  /** Closes everything that is open or waiting. Only for borrowed games. */
  clear(): void {
    if (this.real) this.queue = [];
    this.closeModal();
  }
  openModal(el: HTMLElement): void {
    // A page that draws itself again stays where it was; another page begins at the top.
    const bare = (x: HTMLElement): string => x.className.replace(/ ?\bstill\b/, ''), old = this.modal && bare(this.modal) === bare(el) ? this.modal.querySelector('.card')?.scrollTop ?? 0 : 0, same = !!this.modal;
    this.snd.hush();
    this.modal?.remove();
    this.modal = el;
    this.calm = 0;
    if (same) el.classList.add('still');
    gear().hang(el);
    document.body.append(el);
    const card = el.querySelector('.card');
    if (same && card) card.scrollTop = old;
    (el.querySelector('[data-go]') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  /** Closes what is open, and lets `next` go before anything that was already waiting. */
  close(next?: () => void): void {
    if (next) this.queue.unshift(next);
    this.closeModal();
  }
  closeModal(): void {
    this.snd.hush();
    this.modal?.remove();
    this.modal = null;
    this.pump();
  }
  sheet(cls: string, ...kids: (Node | string | null)[]): HTMLElement {
    return h('div', { class: `modal ${cls}`, role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'card' }, ...kids));
  }
  tell(key: string): void {
    if (this.real || this.s.seen.includes(key) || !(STORY[key] || VISION[key])) return;
    this.s.seen.push(key);
    this.play(key, key === 's4' ? () => listen(this, this.s.team[0], () => this.closeModal()) : undefined);
  }
  /** A part of the story, new or read again. A new place opens with the name of its chapter. */
  play(key: string, done?: () => void): void {
    if (VISION[key]) return this.later(() => film(this, key, done));
    const c = Number(/^r(\d+)$/.exec(key)?.[1] ?? -1), on = (first = false): void => this.speak(() => tellable(this.s, STORY[key]), done, first, undefined, key);
    if (!CHAPTERS[c]) return on();
    prepare(this, key);
    this.later(() => chapterCard(this, c, () => on(true)));
  }
  /** Whoever came to live here since the last time gets introduced, one at a time. The night that Mourne came needs no introduction. */
  private arrivals(): void {
    for (const who of settle(this.s)) if (who !== 'mourne' && who !== 'lantern' && who !== 'averil' && who !== 'wick') this.later(() => newcomer(this, who));
  }
  /** Somebody stands at the gate. From here on there is always a bowl to think about. */
  atGate(): void {
    if (this.stranger) this.tell(this.s.best < 30 ? 'gate' : 'gate2');
    this.later(() => gateSheet(this));
  }
  /** There is somebody at the gate that you have not heard about. */
  private get stranger(): boolean {
    return gateOpen(this.s) && !this.s.seen.includes('gate') && !this.s.seen.includes('gate2');
  }
  /** The First Bell says your name, and only you can hear it. */
  private named(): void {
    this.tell('v11');
    this.later(() => nameSheet(this));
    this.tell('x11');
    this.tell('x12');
  }
  /** A conversation. From inside a dialog the talk takes its place; otherwise it waits its turn. */
  speak(said: readonly Line[] | (() => Line[]), done?: () => void, first = false, song?: string, key?: string): void {
    if (key) prepare(this, key);
    const start = (): void => { const lines = typeof said === 'function' ? said() : said; if (lines.length) talk(this, lines, () => this.close(done), song, key); else this.close(done); };
    if (first) this.close(start); else if (this.modal && this.tab === 'home' && !this.queue.length) start(); else this.later(start);
  }
  private evolved(id: string): void {
    const o = this.s.owned[id], f = formOf(o.lv), skin = skinOf(o);
    this.snd.fanfare(true);
    this.openModal(this.sheet('evo', h('div', { class: 'rays' }), h('div', { class: 'evos' }, sprite(still(id, f - 1, skin), 'was'), sprite(still(id, f, skin), 'is')), h('h2', {}, `${SP[id].name} evolved`), h('p', {}, `20% more health and damage, and ${SP[id].passive.name} grew stronger.`), h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Beautiful')));
  }
  private welcomeBack(): void {
    if (this.real) { this.s.t = Date.now(); this.last = performance.now(); return; }
    const a = A.comeBack(this.s, this.st, Date.now());
    if (a.secs >= J.NEW_VISIT) J.visit(this.s, Date.now());
    this.refresh();
    this.last = performance.now();
    if (a.secs < 600 || this.battle.active || !this.s.best) return;
    const warm = a.secs > 3 * 3600 ? hello(this.s) : null, long = a.secs > 20 * 3600, story = chapterLine(this.s), next = goalAt(this.s.goal);
    const news = (ic: string, text: string): HTMLElement => h('div', { class: 'can' }, icon(ic), h('span', {}, text));
    this.later(() => {
      const r = A.patrolRate(this.s, this.st), hrs = this.s.patrol / 3600;
      this.snd.fanfare();
      this.openModal(this.sheet(long ? 'back long' : 'back', h('div', { class: 'parade' }, ...this.s.team.map((id) => face(this, id))), h('h2', {}, 'While you were away'),
        warm && quote(warm),
        h('div', { class: 'aheads' }, emptyBowl(this.s) ? news('paw-print', 'Somebody has been at the bowl') : null, ...a.done.map((b) => news('house', `The ${BUILD[b].name} is ready`)), ...this.s.trips.filter((t) => t.left <= 0).map((t) => news('footprints', `${SP[t.id].name} is home, with something`)), A.siegeReady(this.s) ? news('castle', 'Wraiths are gathering at the gate') : null),
        h('p', {}, 'Your patrol brought back:'), lootRow({ essence: r.essence * hrs, timber: r.timber * hrs, stone: r.stone * hrs, keys: a.keys }),
        long ? h('div', { class: 'wherewe' }, h('b', {}, 'Where were we?'), h('span', {}, `${story.title}. ${story.sub}`), h('span', {}, icon('flag'), next.text)) : null,
        h('button', { class: 'btn', 'data-go': true, onclick: () => { if (A.claimPatrol(this.s, this.st)) this.snd.buy(); this.refresh(); if (emptyBowl(this.s)) this.close(() => gateSheet(this)); else { this.closeModal(); offerHome(this); } } }, emptyBowl(this.s) ? 'Collect and look' : 'Collect')));
    });
  }
  settings(): void {
    const s = this.s;
    const row = (name: string, k: keyof State['opts']): HTMLElement => {
      const b = h('button', { class: `switch ${s.opts[k] ? 'on' : ''}`, role: 'switch', 'aria-checked': s.opts[k] ? 'true' : 'false', 'aria-label': name }, h('i', {}));
      b.addEventListener('click', () => { s.opts[k] = !s.opts[k]; toggle(b, 'on', s.opts[k]); b.setAttribute('aria-checked', String(s.opts[k])); this.applyOpts(); this.snd.tap(); });
      return h('div', { class: 'row' }, h('span', {}, name), b);
    };
    const slide = (name: string, k: 'music' | 'sfx' | 'voice', test: () => void): HTMLElement => {
      const r = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': name });
      r.value = String(Math.round(s.set[k] * 100));
      r.addEventListener('input', () => { s.set[k] = Number(r.value) / 100; this.applyOpts(); });
      r.addEventListener('change', test);
      return h('label', { class: 'row slide' }, h('span', {}, name), r);
    };
    const sizes = h('div', { class: 'row' }, h('span', {}, 'Letters in stories'), h('div', { class: 'sizes' }, ...SIZES.map((x, i) => { const b = h('button', { class: s.set.text === i ? 'on' : '', 'aria-label': `Size ${i + 1} of 3`, onclick: () => { s.set.text = i; sizeText(this); [...b.parentElement!.children].forEach((c, q) => toggle(c, 'on', q === i)); this.snd.tap(); } }, x); return b; })));
    const code = h('textarea', { rows: 3, spellcheck: 'false', 'aria-label': 'Save code', placeholder: 'Paste a save code here' });
    const wipe = h('button', { class: 'link danger' }, 'Erase everything');
    let sure = false;
    wipe.addEventListener('click', () => {
      if (!sure) { sure = true; setText(wipe, said('Tap again to erase your whole game')); return; }
      wipe.setAttribute('disabled', '');
      void Promise.race([forgetAll(), new Promise((r) => setTimeout(r, 4000))]).then(() => this.replace(fresh(Date.now())));
    });
    const st = s.stats, kit = kitRow('all', { button: 'btn ghost', text: 'facts' });
    this.openModal(this.sheet('settings', h('h2', {}, 'Settings'), h('div', { class: 'col' }, h('button', { class: 'btn ghost', onclick: () => howto(this) }, icon('circle-help'), 'How to play'),
      h('h3', {}, 'Sound'), slide('Music', 'music', () => undefined), slide('Effects', 'sfx', () => this.snd.good()), slide('Voices', 'voice', () => this.snd.say('wren', LESSONS[2].learned)), row('Read stories aloud', 'voice'), row('Go on by itself', 'read'), h('p', { class: 'facts small-only' }, 'No sound on an iPhone? Look at the silent switch on the side.')),
      h('div', { class: 'col' }, h('h3', {}, 'Playing'), fullRow(), sizes, row('Shake and flashes', 'shake'), row('Relaxed timing', 'relax'), h('p', { class: 'facts' }, 'Slower rings and more time to hit them. It costs nothing, and you miss out on nothing.'), s.best >= HARD.from - 1 ? calmRow(this, () => { this.closeModal(); this.settings(); }) : null,
      h('p', { class: 'facts' }, `${fmt(st.wins)} fights won. ${fmt(st.perfects)} Perfects. ${fmt(st.reactions)} reactions. ${fmt(st.breaks)} breaks. Furthest stage ${s.best}. ${dur(st.play)} played.`)),
      h('div', { class: 'col' }, ...(kit ? [h('h3', {}, 'Without a connection'), kit] : []),
      h('h3', {}, 'Keep your game safe'), this.unsafe ? h('p', { class: 'bad' }, 'Your browser is not saving this game. Copy your code before you go.') : null, canHome() ? h('button', { class: 'btn ghost', onclick: () => homeSheet(this) }, icon('house'), 'Put it on my home screen') : null, h('p', { class: 'facts' }, 'With this code you can also play on another device. It is a copy of your whole game.'), code,
      h('div', { class: 'two' },
        h('button', { class: 'btn ghost', onclick: () => { code.value = encode(s); code.select(); navigator.clipboard?.writeText(code.value).then(() => toast('Save code copied'), () => toast('Select the code and copy it')); } }, 'Copy my code'),
        h('button', { class: 'btn ghost', onclick: () => { const n = decode(code.value, Date.now()); if (n) this.replace(n); else toast('That code does not work', 'bad'); } }, 'Load code')),
      h('button', { class: 'btn ghost', onclick: () => reportSheet(this) }, icon('message-square'), 'Tell how it goes'),
      ...linkRows(this), wipe, h('a', { class: 'link', href: 'licenses.txt', target: '_blank', rel: 'noopener' }, 'Credits and licences')), h('button', { class: 'btn', 'data-go': true, onclick: () => this.closeModal() }, 'Done')));
  }
  replace(n: State): void {
    this.real = null;
    this.s = n;
    this.save();
    this.saveT = -1e9;
    location.reload();
  }
  /** The first thing you see. It also gives the browser the tap it wants before there may be sound. */
  private title(): void {
    const s = this.s, c = chapterNow(s), last = s.best ? `${chapterNo(c)}: ${CHAPTERS[c].name}` : 'A light in the dark, and somebody to hold it';
    this.openModal(h('div', { class: `modal titlescreen${s.best ? ' again' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Wardbound', onclick: () => { this.snd.unlock(); this.snd.good(); this.closeModal(); } }, gear().camp(this),
      h('div', { class: 'parade' }, ...s.team.map((id) => face(this, id))), h('div', { class: 'logo' }, h('h1', {}, 'Wardbound'), h('p', {}, last)), h('button', { class: 'btn start', 'data-go': true }, s.best ? 'Continue' : 'Begin'), h('small', {}, 'Best with sound')));
  }
  /** Which music belongs here and now. */
  private spot(): T.Spot | null {
    const m = this.music, on = (cls: string): boolean => !!this.modal?.classList.contains(cls);
    // Home sounds like who is there: a flute while Wren lives, a gap where it was, and after that whatever you decided.
    const s = this.s, home = T.home(this.real ? 'home' : s.last ? `last${s.last}` : s.ending ? 'home2' : s.best >= 30 ? 'home1' : 'home');
    if (this.real) return home;
    const own = this.modal?.dataset.song;
    if (own !== undefined) return own ? T.only(own) : null;
    if (this.battle.active) return m.drill ? home : m.below ? T.only('below') : T.fight(m.region, m.stage, m.boss);
    if (on('titlescreen')) return home;
    if (on('vision') || on('pages') || on('storybook') || on('memory')) return T.memory;
    if (on('talk')) return T.only('story');
    return this.tab === 'home' ? home : T.road(regionOf(s.best + 1));
  }
  private song(): void {
    const spot = this.spot();
    if (!spot) return this.snd.song('');
    const { song, from } = this.dj.now(spot, (name) => this.snd.through(name), performance.now() / 1000);
    this.snd.song(song, from);
  }
  applyOpts(): void {
    const { set, opts } = this.s;
    this.snd.levels({ music: set.music, sfx: set.sfx, voice: opts.voice ? set.voice : 0 });
    sizeText(this);
    this.shakeOn = this.s.opts.shake && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ------------------------------------------------------------ loop
  private loop(t: number): void {
    requestAnimationFrame((n) => this.loop(n));
    const gap = (t - this.last) / 1000;
    this.last = t;
    if (gap > 30) this.welcomeBack();
    const dt = clamp(gap, 0, 0.1);
    this.s.stats.play += dt;
    this.played += dt;
    const had = emptyBowl(this.s);
    for (const b of A.passTime(this.s, this.st, clamp(gap, 0, 30))) {
      this.refresh();
      if (!this.busy) { this.snd.fanfare(); toast(`${BUILD[b].name} is ready`, 'gold'); }
    }
    if (!had && emptyBowl(this.s) && !this.busy) { this.snd.good(); toast('Somebody has been at the bowl', 'gold'); }
    if (this.battle.active) this.battle.frame(dt, gap);
    else if (!this.busy) {
      this.panels[this.tab].frame?.(dt);
      for (const k of ['essence', 'timber', 'stone'] as const) {
        const to = this.s[k];
        this.shown[k] += (to - this.shown[k]) * Math.min(1, dt * 9);
        if (Math.abs(this.shown[k] - to) < Math.max(1, to * 0.002)) this.shown[k] = to;
        setText(this.e[k], fmt(this.shown[k]));
      }
    }
    this.slow += dt;
    if (this.slow > 0.25) { this.slow = 0; this.song(); if (!this.battle.active) { this.pump(); this.tick(); this.introduce(); } }
    this.saveT += dt;
    if (this.saveT > 5) { this.save(); tellDiary(this); void syncBell(this); }
  }
  private askedKit = false;
  private askKit(size: string, yes: () => void, no: () => void): void {
    const done = (f: () => void): void => { f(); this.snd.tap(); this.closeModal(); };
    this.openModal(this.sheet('asks', h('div', { class: 'bigcharm' }, icon('download')), h('h2', {}, 'Voices without a connection?'),
      h('p', {}, 'The game already opens without internet, on a plane or a train. Everybody is silent then, unless you take their voices and the music along.'), h('p', { class: 'note' }, `${size} MB, once, so Wi-Fi is best. You can go on playing meanwhile. It is in Settings as well.`),
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => done(no) }, 'Not now'), h('button', { class: 'btn', 'data-go': true, onclick: () => done(yes) }, 'Take them along'))));
  }
  /** The first visit to a screen starts with a walk around it, once everything else has been said. */
  private introduce(): void {
    if (this.real) return;
    const where = needsWhere(this.s), s = this.s;
    // Whoever tests the game is asked once, at a quiet moment.
    if (s.log.test && s.stats.play > 900 && !this.blocked && !this.queue.length && !s.seen.includes('asked')) { s.seen.push('asked'); return reportSheet(this); }
    const still = !where && !newTour(s, this.tab) && (this.tab === 'road' || this.tab === 'home') && !this.blocked && !this.queue.length;
    if (still && s.best > 1 && !this.askedKit && asksKit()) { if (++this.calm > 1) { this.calm = 0; this.askedKit = true; void kitQuestion((size, yes, no) => this.later(() => this.askKit(size, yes, no))); } return; }
    if (still && wantsCount(this)) { if (++this.calm > 3) { this.calm = 0; askCount(this); } return; }
    // Stages have their own scenes, so the guest waits for a moment when nothing else is going on.
    if (this.stranger && still) { if (++this.calm > 5) { this.calm = 0; this.atGate(); } return; }
    if (this.blocked || this.queue.length || !(where || newTour(this.s, this.tab)) || (!where && this.tab === 'road' && this.s.best < 2)) { this.calm = 0; return; }
    if (++this.calm > 1) { this.calm = 0; const then = (): void => this.pump(); if (where) whereHelp(this, then); else tour(this, this.tab, then, true); }
  }
  persist(): void {
    this.save();
  }
  private save(): void {
    if (this.saveT < -1) return;
    this.saveT = 0;
    if (this.real) return;
    this.s.t = Date.now();
    J.note(this.s, this.played, this.battle.active ? `a fight: ${this.fightName}` : this.modal ? `${this.tab}, ${this.modal.classList[1] ?? 'a message'}` : this.tab);
    this.played = 0;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
      this.unsafe = false;
    } catch {
      // A private window, or a full device: play on, but do not keep it quiet.
      this.unsafe = true;
    }
  }
  /** Everything that does not have to move every frame. */
  tick(): void {
    const { s, st, e } = this;
    if (!this.panels) return;
    setText(e.keys, String(s.keys));
    toggle(e.timber.parentElement!, 'capped', s.timber >= st.cap);
    toggle(e.stone.parentElement!, 'capped', s.stone >= st.cap);
    const g = goalAt(s.goal), have = g.have(s), done = have >= g.need;
    setText(e.goalText, g.text);
    setText(e.goalWin, done ? 'Claim' : g.need > 1 ? `${fmt(Math.min(have, g.need))}/${fmt(g.need)}` : 'Go');
    e.goalBar.style.transform = `scaleX(${clamp(have / g.need, 0, 1)})`;
    toggle(e.goal, 'done', done);
    setText(e.goalWhy, done ? '' : lacking(this)?.text || (guided(s) && g.why && said(g.why)) || '');
    toggle(document.body, 'new', guided(s));
    const n = claimable(s);
    setText(e.jobs, n ? String(n) : '');
    toggle(e.all, 'dot', n > 0);
    toggle(e.all, 'none', s.best < 3 && !n);
    for (const t of Object.keys(this.nav) as Tab[]) {
      const n = this.nav[t]!, open = this.open(t), dot = open ? this.panels[t].badge() : 0;
      toggle(n, 'locked', !open);
      setText(n.querySelector('em')!, dot > 1 ? String(Math.min(99, dot)) : '');
      toggle(n, 'dot', dot > 0);
    }
    this.panels[this.tab].update();
    this.trim?.update();
    guide(this, this.blocked);
    toggle(e.help, 'dot', newCourse(s) && !needsWhere(s));
    if (this.real) return;
    if (this.unsafe && !this.warned && s.best && !this.battle.active) { this.warned = true; this.later(() => unsafeSheet(this)); }
    if (!this.held && s.best >= 3) { this.held = true; hold(); }
    const got = REGALIA.filter((r) => r.earn && canWear(s, r.id)).map((r) => r.id);
    if (this.regalia) for (const id of got) if (!this.regalia.includes(id)) this.later(() => this.note('shirt', REGAL[id].name, 'You earned a set of regalia. Choose who wears it: open the Wardrobe under Creatures.', 'creatures'));
    this.regalia = got;
  }
}
const GOOD_TEXT: Record<string, string> = { essence: 'Essence raises the level of your creatures', timber: 'Timber is for building in your sanctuary', stone: 'Stone is for building in your sanctuary' };
