import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import { SP, SPECIES } from '../core/data';
import { fmt } from '../core/num';
import { Sound } from '../ui/audio';
import { still } from '../ui/creatures';
import { kitRow, settle } from '../ui/offline';
import { big, clearToasts, h, icon, sprite, toast } from '../ui/dom';
import { basic, furnish } from '../ui/wide';
import * as N from './core';
import * as Q from './keep';
import * as P from './pages';
import { Play, drain, type Host, type Topic } from './play';
import * as K from './save';
import './style.css';

const NAME = 'Beatstiary', PLACES = ['cinder', 'span2', 'hollow2'] as const;
const part = (wave: number): number => Math.min(2, Math.floor((wave - 1) / N.BOSS_EVERY));

/** The game around the gate: title, nights, paths, what comes after dawn, and what stays. The pages in between are in pages.ts. */
class Night implements Host, P.Desk {
  s = K.load();
  snd = new Sound();
  play: Play;
  private endless = false;
  private want: { night: number; seed: number } | 'today' | null = location.hash === K.TODAY ? 'today' : K.invited(location.hash);
  private pick = 0;
  /** Playing the night of today, and on which day it began. */
  private today = 0;
  /** What this night brought besides sparks, for the last page. */
  private news: string[] = [];
  /** Who got to know you better. */
  private closer: string[] = [];
  /** Sparks of this night that are in your pocket already, whether they count double, and what you had when it began. */
  private paid = 0; private twice = false; private had = 0;
  /** A night of your own, not one that somebody sent or the one of today. */
  private own = true;
  private large = big();

  constructor(root: HTMLElement) {
    this.play = new Play(root, this, this.attract(), !matchMedia('(prefers-reduced-motion: reduce)').matches, basic()?.gate);
    window.addEventListener('pointerdown', () => this.snd.unlock(), { capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.snd.pause(); else if (!this.play.paused) this.snd.unlock(); });
    this.levels(); this.dress();
    this.title();
    // A window that became a big one, or stopped being one, gets the other picture. In the middle of a night that waits until the title.
    window.addEventListener('resize', () => { basic()?.dress(); if (big() !== this.large && this.play.demo) location.reload(); });
  }
  private levels(): void { this.snd.levels({ music: this.s.sound ? 0.8 : 0, sfx: this.s.sound ? 0.75 : 0, voice: 0 }); }
  save(): void { K.store(this.s); }
  /** Your sound and your light. */
  dress(): void { const c = Q.LAMPS.find((x) => x.id === this.s.lamp)!.color; this.snd.drum = this.s.drum; this.play.stage.light = c; document.documentElement.style.setProperty('--lamp', c); }
  private get night(): number { return this.pick || this.s.night; }

  // ------------------------------------------------------------ what the gate asks
  get lag(): number { return this.s.lag; }
  set lag(v: number) { this.s.lag = v; }
  get sound(): boolean { return this.s.sound; }
  get relax(): boolean { return this.s.relax; }
  knows(id: string): boolean { return this.s.seen.includes(id); }
  learned(id: string): void { if (!this.knows(id)) this.s.seen.push(id); this.save(); }
  music(name: string): void { this.snd.song(name); }
  song(r: N.Run, wave = r.wave): string { return N.songAt(r, wave)?.file ?? 'boss'; }
  scene(r: N.Run): readonly [number, string] { return this.play?.demo ? [0.42, 'span2'] : [Math.min(1, (r.wave - 1) / (N.DAWN - 1)), N.songAt(r)?.land ?? PLACES[part(r.wave)]]; }
  name(r: N.Run): string { return this.endless ? `Hour ${r.wave - N.DAWN} after dawn` : `Wave ${r.wave}`; }
  leader(r: N.Run): string { return N.isBoss(r.wave) ? N.bossAt(r.wave).name : SP[r.road!.leader].name; }
  grew(u: N.Unit): void { if (u.lv >= 2 && !this.s.friends.includes(u.sp)) { this.s.friends.push(u.sp); this.save(); toast(`${SP[u.sp].name} can stand beside you from the start now`); } }
  held(r: N.Run): void {
    this.record(r, r.wave);
    this.heard(r);
    if (r.wave >= N.DAWN && !this.endless) this.dawn(); else this.charms();
  }
  out(r: N.Run): void { this.record(r, r.wave - 1); this.over(false); }
  halt(): HTMLElement[] {
    const s = this.s;
    return [
      h('button', { class: 'ng-chip', onclick: () => { s.sound = !s.sound; this.save(); this.levels(); this.play.halted(); } }, icon(s.sound ? 'volume-2' : 'volume-x'), s.sound ? 'Sound on' : 'Sound off'),
      h('button', { class: 'ng-chip', onclick: () => { this.snd.unlock(); this.title(); } }, icon('chevron-left'), 'Give up this night'),
    ];
  }
  /** After every wave: who you met, how far you got, and which goals that reached. */
  private record(r: N.Run, waves: number): void {
    const s = this.s;
    s.best = Math.max(s.best, waves);
    if (this.today && s.today.day === this.today) s.today.best = Math.max(s.today.best, waves);
    for (const id of r.met) if (!s.met.includes(id)) s.met.push(id);
    this.pay(Math.floor(r.sparks) * (this.twice ? 2 : 1) - this.paid, true);
    for (const id of Object.keys(r.caught)) if (r.caught[id]) {
      const was = K.rankIn(s, id); s.won[id] = K.wonOf(s, id) + r.caught[id]; r.caught[id] = 0;
      const now = K.rankIn(s, id); if (now > was) { this.pay((now - was) * Q.RANK_PAY); this.closer.push(SP[id].name); }
    }
    s.guests += r.guests; s.sleepers += r.sleepers; r.guests = r.sleepers = 0;
    for (const g of N.GOALS) if (!s.goals.includes(g.id) && (g.count ? this.sofar(g) >= g.count : r.feats.includes(g.id))) {
      s.goals.push(g.id);
      const c = N.CHARMS.find((x) => x.goal === g.id)!;
      if (!r.extra.includes(c.id)) r.extra.push(c.id);
      this.news.push(`New charm: ${c.name}`); toast(`${g.name}! New charm: ${c.name}`);
    }
    this.save();
  }
  private pay(n: number, night = false): void { this.s.sparks += n; this.s.earned += n; if (night) this.paid += n; }
  /** How well a song was played, in one wave. */
  private heard(r: N.Run): void {
    const x = r.heard, s = this.s;
    if (!x || x.n < Q.STAR_OF) return;
    const k = Q.starsFor(x.share), was = s.stars[x.song.id] ?? 0;
    if (k <= was) return;
    s.stars[x.song.id] = k; this.pay((k - was) * Q.STAR_PAY); this.save();
    this.news.push(`${x.song.name}: ${k} star${k > 1 ? 's' : ''}`); toast(`${'★'.repeat(k)} ${x.song.name}`);
  }
  private sofar(g: N.Goal): number { const s = this.s; return g.id === 'guests' ? s.guests : g.id === 'sleepers' ? s.sleepers : s.friends.length - N.COMMON.length; }

  // ------------------------------------------------------------ title
  private attract(): N.Run {
    const r = N.begin(Math.floor(Math.random() * 1e9));
    r.wave = 8;
    for (const [id, n] of [['galehound', 9], ['otterby', 12], ['kilnback', 5], ['sporeling', 28], ['brazehorn', 3], ['vaneling', 9]] as const) if (SP[id]) N.bind(r, id, n, []);
    return r;
  }
  title(): void {
    if (big() !== this.large) { location.reload(); return; }
    this.play.watch(this.attract());
    this.snd.song('home2');
    const s = this.s, w = this.want, lv = Q.levelOf(s.earned), go = (f: () => void) => (): void => { this.snd.tap(); f(); };
    const tile = (ic: string, name: string, text: string, act: () => void, dot = false): HTMLElement => h('button', { class: `tile${dot ? ' dot' : ''}`, onclick: go(act) }, icon(ic), h('b', {}, name), h('small', {}, text));
    const met = Object.keys(s.won).length;
    const start = [
      h('h1', {}, h('small', {}, 'A Wardbound game'), NAME),
      s.runs ? null : h('p', { class: 'hook' }, 'They storm your gate in time with the music. ', h('b', {}, 'Whoever you ward off perfectly fights for you.')),
      h('button', { class: 'ng-big', onclick: () => this.begin(w ?? undefined) }, icon('play'), s.runs ? 'Play' : 'Hold the gate'),
      w ? h('p', { class: 'ng-sub' }, w === 'today' ? 'A friend sent you the night of today. Everybody gets the same one.' : 'A friend sent you this night. See how far you get.') : s.runs ? h('p', { class: 'ng-sub' }, `Night ${this.night}: ${N.NIGHTS[this.night - 1].name}. ${s.dawns ? `You have seen ${s.dawns} dawn${s.dawns > 1 ? 's' : ''}.` : `Furthest: wave ${s.best} of ${N.DAWN}.`}`) : null,
    ], menu = [
      s.runs ? h('button', { class: 'today me', onclick: go(() => P.levels(this)) }, P.levelBar(s), icon('chevron-right')) : null,
      s.runs && w !== 'today' ? this.todayCard() : null,
      s.runs ? h('div', { class: 'tiles' },
        tile('moon', 'Nights', `${s.omens.filter(Boolean).length} of ${N.NIGHTS.length}`, () => this.nights()),
        tile('paw-print', 'Creatures', `${met} of ${SPECIES.length}`, () => P.bestiary(this)),
        tile('music', 'Songbook', `${Q.SONGS.filter((x) => x.level <= lv).length} of ${Q.SONGS.length}`, () => P.songbook(this), lv > s.shown && Q.GIFTS.some((g) => g.kind === 'song' && g.level > s.shown && g.level <= lv)),
        tile('hammer', 'Gatehouse', `${s.sparks} spark${s.sparks === 1 ? '' : 's'}`, () => P.gatehouse(this), P.canBuy(s)),
        tile('trophy', 'Goals', `${s.goals.length} of ${N.GOALS.length}`, () => this.goals()),
        tile('settings', 'Settings', s.relax ? 'Relaxed' : 'Normal', () => this.options())) : h('div', { class: 'ng-mini' }, ...this.switches(() => this.title())),
      s.runs ? null : h('div', { class: 'links' }, h('a', { class: 'ng-link', href: './' }, 'To the big game, Wardbound')),
    ];
    // On a big screen the night stays in sight between the two.
    this.play.show('ng-title', this.large ? [h('div', { class: 'start' }, ...start), h('div', { class: 'menu' }, ...menu)] : [...start, ...menu]);
  }
  private switches(again: () => void): HTMLElement[] {
    const s = this.s;
    return [
      h('button', { class: 'ng-chip', 'aria-pressed': String(s.sound), onclick: () => { s.sound = !s.sound; this.save(); this.levels(); this.snd.unlock(); again(); } }, icon(s.sound ? 'volume-2' : 'volume-x'), s.sound ? 'Sound on' : 'Sound off'),
      h('button', { class: 'ng-chip', 'aria-pressed': String(s.relax), onclick: () => { s.relax = !s.relax; this.save(); this.snd.tap(); again(); } }, icon('hand'), s.relax ? 'Relaxed timing' : 'Normal timing'),
    ];
  }
  private options(): void {
    const s = this.s;
    this.play.show('ng-book', [
      h('h2', {}, 'Settings'), h('div', { class: 'ng-mini' }, ...this.switches(() => this.options())),
      h('p', { class: 'ng-sub' }, 'Relaxed timing gives you half as much time again for every ward. It costs nothing.'),
      s.seen.includes('basics') ? h('button', { class: 'ng-link', onclick: () => { s.seen = s.seen.filter((k) => k !== 'basics'); this.begin(); } }, 'Show me again how it works') : null,
      kitRow('music', { button: 'ng-chip', text: 'ng-sub' }), h('a', { class: 'ng-link', href: './' }, 'To the big game, Wardbound'), this.back(),
    ]);
  }
  /** The same night for everybody, a new one every day. Missing a day costs nothing. */
  private todayCard(): HTMLElement {
    const s = this.s, day = K.dayOf(Date.now()), t = N.tonight(day), mine = s.today.day === day ? s.today : null, x = N.NIGHTS[t.rule - 1];
    return h('button', { class: 'today', onclick: () => this.begin('today') }, sprite(still(t.friend, 0)), h('span', { class: 'ng-tx' }, h('b', {}, 'Tonight, the same for everybody'), h('small', {}, `${x.name}, with ${SP[t.friend].name}. ${mine?.tries ? (mine.best ? `You held ${mine.best} wave${mine.best > 1 ? 's' : ''}.` : 'Try again?') : 'The first try pays double.'}`)), icon('chevron-right'));
  }
  private back(): HTMLElement { return P.back(this); }
  /** Ten nights. The next one opens when you have seen the dawn of the one before. */
  private nights(): void {
    const s = this.s;
    this.play.show('ng-book', [
      h('h2', {}, 'The nights'), h('p', { class: 'ng-sub' }, `Every night has a rule of its own. ${s.omens.some(Boolean) ? 'Once you have seen its dawn, you can call omens for more.' : ''}`),
      h('div', { class: 'rows' }, ...N.NIGHTS.map((x, i) => {
        const n = i + 1, open = n <= s.night, held = s.omens[i] > 0;
        return h('button', { class: `row${this.night === n ? ' on' : ''}${open ? '' : ' no'}`, disabled: !open, onclick: () => { this.pick = n; this.begin(); } }, h('span', { class: 'num' }, open ? icon(x.icon) : icon('lock')), h('span', { class: 'ng-tx' }, h('b', {}, `${n}. ${x.name}`), h('small', {}, open ? x.text : `See the dawn of night ${n - 1} first.`), s.omens[i] > 1 ? h('small', { class: 'gives' }, `Held with ${s.omens[i] - 1} of ${Q.OMENS.length} omens`) : null), held ? icon('sunrise', 'held') : null);
      })),
      this.back(),
    ]);
  }
  /** What to aim for in the long run, and what is in it for you. */
  private goals(): void {
    const s = this.s;
    this.play.show('ng-book', [
      h('h2', {}, 'Goals'), h('p', { class: 'ng-sub' }, `Every goal puts a new charm in the bag, for good. ${s.goals.length} of ${N.GOALS.length}.`),
      h('div', { class: 'rows' }, ...N.GOALS.map((g) => {
        const c = N.CHARMS.find((x) => x.goal === g.id)!, ok = s.goals.includes(g.id), n = g.count ? Math.min(g.count, this.sofar(g)) : 0;
        return h('div', { class: `row${ok ? ' got' : ''}` }, h('span', { class: 'num' }, icon(ok ? 'check' : c.icon)), h('span', { class: 'ng-tx' }, h('b', {}, g.name), h('small', {}, g.text + (g.count && !ok ? ` ${n} so far.` : '')), h('small', { class: 'gives' }, `${c.name}: ${c.text}`)));
      })),
      this.back(),
    ]);
  }
  // ------------------------------------------------------------ a run
  begin(as?: { night: number; seed: number } | 'today'): void {
    this.snd.unlock(); this.snd.fanfare();
    this.want = null;
    const s = this.s, day = K.dayOf(Date.now()), night = as === 'today' ? 1 : as?.night ?? this.night, rule = as === 'today' ? N.tonight(day).rule : night;
    // Whoever has never seen the gate learns the wards first, in the night itself. Every other kind is practised beforehand.
    const x = N.NIGHTS[rule - 1], fresh: Topic[] = x.kinds.filter((k) => !this.knows(k)), basics = !this.knows('basics'), go = (): void => this.go(as, day, night);
    if (rule === 1 && (as || !s.omens[0] || basics)) return go();
    const card = (): void => this.play.show('ng-rule', [
      h('span', { class: 'moon' }, icon(x.icon)), h('p', { class: 'ng-sub' }, as === 'today' ? 'Tonight, the same for everybody' : `Night ${night} of ${N.NIGHTS.length}`), h('h2', {}, x.name), h('p', { class: 'hook' }, x.text),
      as ? null : P.omens(this, night, card),
      h('button', { class: 'ng-big', onclick: () => {
        this.snd.tap(); this.play.hide();
        if (!fresh.length) return go();
        this.play.begin(N.begin(1));
        this.play.lesson(go, basics ? ['basics', ...fresh] : fresh);
      } }, icon('play'), fresh.length ? 'Show me' : 'Begin'),
      this.back(),
    ]);
    this.play.begin(N.begin(1, night, s.friend, rule)); this.play.hud(false);
    card();
  }
  private go(as: { night: number; seed: number } | 'today' | undefined, day: number, night: number): void {
    const s = this.s, today = as === 'today', kit = K.kitOf(s, night);
    this.endless = false; this.news = []; this.closer = []; this.paid = 0; this.had = s.earned; this.twice = false; this.own = !as; this.today = today ? day : 0;
    // The night of today is the same for everybody, so nobody brings anything along. Omens are for nights of your own.
    const r = today ? N.beginTonight(day) : N.begin(as?.seed ?? Math.floor(Math.random() * 0xffffffff), night, s.friend, night, as ? { ...kit, omen: 0 } : kit);
    if (today) { if (s.today.day !== day) { s.today = { day, best: 0, tries: 0 }; s.days++; } this.twice = !s.today.tries; s.today.tries++; }
    else r.extra = N.CHARMS.filter((c) => c.goal && s.goals.includes(c.goal)).map((c) => c.id);
    s.runs++; this.save();
    this.play.begin(r);
    const start = (): void => { this.play.hide(); this.play.start(r.roads[0]); };
    if (!this.knows('basics')) this.play.lesson(start);
    else if (r.kit.house.pocket) this.play.charms(start, 'One to begin with.', true);
    else start();
  }
  private charms(): void {
    const r = this.play.run;
    this.snd.song(this.song(r, r.wave + 1));
    this.play.charms(() => this.roads());
  }
  private roads(): void {
    const r = this.play.run, boss = N.isBoss(r.wave), first = !this.knows('roads');
    if (first) this.learned('roads');
    const row = (id: string): HTMLElement => {
      const u = r.team.find((q) => q.sp === id);
      return this.play.who(id, u ? h('em', { class: 'own', 'aria-label': u.lv >= N.GROW.length ? `You have ${u.n}` : `You have ${u.n}, it grows at ${N.growAt(r, u.lv)}` }, h('b', {}, u.lv >= N.GROW.length ? `×${u.n}` : `${u.n}/${N.growAt(r, u.lv)}`), ['to grow', 'to grow', 'to gold', 'to a crown', 'crowned'][u.lv]) : null);
    };
    this.play.show('ng-pickone ng-roads', [
      h('h2', {}, boss ? `${N.bossAt(r.wave).name} is coming` : 'Who do you let come?'),
      h('p', { class: 'ng-sub' }, boss ? 'Choose who comes along.' : first ? 'They attack you next. Whoever you ward off perfectly is yours.' : `Wave ${r.wave}${this.endless ? '' : ` of ${N.DAWN}`}${N.songAt(r) ? ` ♪ ${N.songAt(r)!.name}` : ''}`),
      this.play.side(),
      h('div', { class: 'ng-opts' }, ...r.roads.map((x) => h('button', { class: 'ng-pick road', onclick: () => { this.snd.tap(); this.play.hide(); this.play.start(x); } }, h('span', { class: 'tw' }, icon(N.TWIST[x.twist].icon), h('b', {}, N.TWIST[x.twist].name), h('small', {}, `${x.notes} come. ${x.twist === 'plain' ? '' : N.TWIST[x.twist].text}`)), ...x.sp.map(row)))),
      this.play.kin(),
    ]);
  }

  // ------------------------------------------------------------ the end
  private dawn(): void {
    const s = this.s, r = this.play.run, up = !this.today && r.night >= s.night && s.night < N.NIGHTS.length;
    s.dawns++;
    if (!this.today) { s.omens[r.night - 1] = Math.max(s.omens[r.night - 1], r.kit.omen + 1); if (!r.kit.omen) s.grit >>= 1; }
    if (up) { s.night = r.night + 1; this.pick = 0; }
    this.save();
    this.snd.song('unbound'); this.snd.fanfare(true);
    this.over(true, up);
  }
  private over(won: boolean, up = false): void {
    const r = this.play.run, s = this.s, team = r.team.slice().sort((a, b) => b.dealt - a.dealt), hero = team[0];
    // Losing makes you stronger, until you see a dawn.
    const grit = !won && !this.endless && this.own && !r.kit.omen;
    if (grit) s.grit = Math.min(Q.GRIT_MAX, s.grit + 1);
    this.save();
    if (!won) this.snd.song('home2');
    // The last page names them itself; a message on top of it would hide the title.
    clearToasts();
    const news = this.news.splice(0);
    this.play.rest(won);
    const lost = drain(r, s.relax, 'More copies of the same creature make it grow.');
    this.play.show(won ? 'ng-done ng-won' : 'ng-done', [
      h('h2', {}, won ? 'Dawn!' : this.endless ? `You held until hour ${r.wave - N.DAWN} after dawn` : `The light went out in wave ${r.wave}`),
      h('p', { class: 'ng-sub' }, won ? (up ? `The gate held. Night ${s.night} is open now: ${N.NIGHTS[s.night - 1].name}.` : r.night >= N.NIGHTS.length ? 'You held the last night. Nobody can do more.' : 'The gate held.') : lost.advice),
      h('div', { class: 'ng-parade' }, ...team.slice(0, 7).map((u) => h('span', { class: u === hero ? 'ng-hero' : '' }, this.play.face(u), h('b', {}, `×${u.n}`)))),
      h('div', { class: 'ng-stats' }, ...([['On your side', r.team.reduce((a, u) => a + u.n, 0)], ['Perfects', r.perfects], ['Best row', r.best], ['Hardest hit', fmt(r.top)]] as const).map(([a, b]) => h('span', {}, h('b', {}, String(b)), h('small', {}, a)))),
      won ? null : lost.row,
      h('div', { class: 'tale', role: 'img', 'aria-label': `${r.tale.filter((x) => x === 2).length} waves without losing light, ${r.tale.filter((x) => x === 1).length} with` }, ...r.tale.map((x) => h('i', { class: `t${x}` }))),
      this.stays(news, grit),
      won ? h('button', { class: 'ng-big', onclick: () => { this.endless = true; this.play.mode = 'rest'; this.play.stage.peace = false; this.play.hide(); this.play.hud(true); this.snd.tap(); this.charms(); } }, icon('sunrise'), 'One more hour') : h('button', { class: 'ng-big', onclick: () => this.begin(this.today ? 'today' : undefined) }, icon('rotate-ccw'), 'Once more'),
      h('div', { class: 'ng-mini' }, P.canBuy(s) ? h('button', { class: 'ng-chip lit', onclick: () => { this.snd.tap(); P.gatehouse(this); } }, icon('hammer'), 'Build') : null, h('button', { class: 'ng-chip', onclick: () => void this.share(won) }, icon('share'), 'Share'), h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.title(); } }, icon('chevron-left'), 'Title')),
    ]);
  }
  /** What this night leaves you with: sparks, your level and what it brings, ranks, stars and charms. */
  private stays(news: string[], grit: boolean): HTMLElement {
    const s = this.s, was = Q.levelOf(this.had), lv = Q.levelOf(s.earned), got = s.earned - this.had, gifts = Q.GIFTS.filter((g) => g.level > was && g.level <= lv).map((g) => `${P.KIND[g.kind].replace('the ', 'New ')}: ${g.name}`), near = this.closer.splice(0);
    // Names and numbers for the first few, a count for the rest: the button below has to stay in sight.
    const all = [...gifts, ...news, ...(near.length ? [near.length > 1 ? `${near.length} creatures know you better` : `${near[0]} knows you better`] : [])], more = all.length - 5, show = more > 1 ? [...all.slice(0, 4), `and ${more + 1} more`] : all;
    if (lv > was) this.snd.fanfare(true);
    this.had = s.earned;
    return h('div', { class: 'stays' }, h('p', { class: 'purse' }, icon('sparkles'), h('b', {}, `+${got}`), `spark${got === 1 ? '' : 's'}${this.twice ? ', doubled for the first try today' : ''}`), P.levelBar(s, s.earned - got),
      show.length ? h('div', { class: 'gifts' }, ...show.map((x) => h('small', {}, x))) : null,
      grit ? h('small', { class: 'grit' }, `Grit: ${Math.round(s.grit * Q.GRIT * 100)}% harder hits and lighter misses from now on, until a dawn.`) : null);
  }
  /** The same creatures come to whoever opens the link. One square for every wave: no light lost, some lost, out. */
  private async share(won: boolean): Promise<void> {
    const r = this.play.run, tag = this.today ? K.TODAY : K.invite(r.night, r.seed), url = location.href.split('#')[0] + tag, size = N.size(r), held = won || this.endless ? r.tale.filter(Boolean).length : r.wave - 1;
    const rows = r.tale.map((x) => ['\u{1F7E5}', '\u{1F7E8}', '\u{1F7E9}'][x]).join('').match(/.{1,5}/gu)?.join('\n') ?? '';
    const name = this.today ? new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : `night ${r.night}`;
    const text = `${NAME}, ${name}\n${rows}\n${won ? 'I held the gate until dawn' : `I held ${held} wave${held === 1 ? '' : 's'}`} with ${size} creatures on my side. ${this.today ? 'Everybody gets this night today. And you?' : 'Can you do better on the same night?'}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: NAME, text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Copied. Paste it anywhere.'); }
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) toast('This browser does not let me copy. The address bar has the link now.'); if (location.hash !== tag) history.replaceState(null, '', tag); }
  }
}

const start = (): void => {
  const night = new Night(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { night, core: N });
};
/** A big screen has frames and a field of its own. Without them the game still works, as on a phone. */
const ready = async (): Promise<void> => {
  if (big()) await import('./pc').then((k) => furnish(k.kit)).catch(() => {});
  await Promise.race([Promise.all((basic() ? ['20px "Ward"', '20px "Ward Bold"', '20px "Jersey 10"'] : ['800 16px "Baloo 2"']).map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 900))]);
};
ready().then(start, start);
settle();
