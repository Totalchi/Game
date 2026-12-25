import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import { SP, SPECIES } from '../core/data';
import { fmt } from '../core/num';
import { Sound } from '../ui/audio';
import { still } from '../ui/creatures';
import { clearToasts, h, icon, sprite, toast } from '../ui/dom';
import { EL_COLOR } from '../ui/theme';
import * as N from './core';
import { Play, type Host, type Topic } from './play';
import * as K from './save';
import './style.css';

const PLACES = ['cinder', 'span2', 'hollow2'] as const, SONGS = ['cinder_f', 'span_f', 'night'] as const;
const part = (wave: number): number => Math.min(2, Math.floor((wave - 1) / N.BOSS_EVERY));

/** The trial game around the gate: title, friends, nights, paths and what comes after dawn. */
class Night implements Host {
  private s = K.load();
  snd = new Sound();
  private play: Play;
  private endless = false;
  private want: { night: number; seed: number } | 'today' | null = location.hash === K.TODAY ? 'today' : K.invited(location.hash);
  private pick = 0;
  /** Playing the night of today, and on which day it began. */
  private today = 0;
  /** Charms that this night's goals added to the bag, for the last page. */
  private news: string[] = [];

  constructor(root: HTMLElement) {
    this.play = new Play(root, this, this.attract(), !matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.addEventListener('pointerdown', () => this.snd.unlock(), { capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.snd.pause(); else if (!this.play.paused) this.snd.unlock(); });
    this.levels();
    this.title();
  }
  private levels(): void { this.snd.levels({ music: this.s.sound ? 0.8 : 0, sfx: this.s.sound ? 0.75 : 0, voice: 0 }); }
  private save(): void { K.store(this.s); }
  private get night(): number { return this.pick || this.s.night; }

  // ------------------------------------------------------------ what the gate asks
  get lag(): number { return this.s.lag; }
  set lag(v: number) { this.s.lag = v; }
  get sound(): boolean { return this.s.sound; }
  get relax(): boolean { return this.s.relax; }
  knows(id: string): boolean { return this.s.seen.includes(id); }
  learned(id: string): void { if (!this.knows(id)) this.s.seen.push(id); this.save(); }
  music(name: string): void { this.snd.song(name); }
  song(r: N.Run): string { return N.bossNow(r) ? 'boss' : SONGS[part(r.wave)]; }
  scene(r: N.Run): readonly [number, string] { return this.play?.demo ? [0.42, 'span2'] : [Math.min(1, (r.wave - 1) / (N.DAWN - 1)), PLACES[part(r.wave)]]; }
  name(r: N.Run): string { return this.endless ? `Hour ${r.wave - N.DAWN} after dawn` : `Wave ${r.wave}`; }
  leader(r: N.Run): string { return N.isBoss(r.wave) ? N.bossAt(r.wave).name : SP[r.road!.leader].name; }
  grew(u: N.Unit): void { if (u.lv >= 2 && !this.s.friends.includes(u.sp)) { this.s.friends.push(u.sp); this.save(); toast(`${SP[u.sp].name} can stand beside you from the start now`); } }
  held(r: N.Run): void {
    this.record(r, r.wave);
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
    s.guests += r.guests; s.sleepers += r.sleepers; r.guests = r.sleepers = 0;
    for (const g of N.GOALS) if (!s.goals.includes(g.id) && (g.count ? this.sofar(g) >= g.count : r.feats.includes(g.id))) {
      s.goals.push(g.id);
      const c = N.CHARMS.find((x) => x.goal === g.id)!;
      if (!r.extra.includes(c.id)) r.extra.push(c.id);
      this.news.push(`${g.name}: ${c.name}`); toast(`${g.name}! New charm: ${c.name}`);
    }
    this.save();
  }
  private sofar(g: N.Goal): number { const s = this.s; return g.id === 'guests' ? s.guests : g.id === 'sleepers' ? s.sleepers : s.friends.length - N.COMMON.length; }

  // ------------------------------------------------------------ title
  private attract(): N.Run {
    const r = N.begin(Math.floor(Math.random() * 1e9));
    r.wave = 8;
    for (const [id, n] of [['galehound', 9], ['otterby', 12], ['kilnback', 5], ['sporeling', 28], ['brazehorn', 3], ['vaneling', 9]] as const) if (SP[id]) N.bind(r, id, n, []);
    return r;
  }
  private title(): void {
    this.play.watch(this.attract());
    this.snd.song('home2');
    const s = this.s, w = this.want;
    this.play.show('ng-title', [
      h('h1', {}, h('small', {}, 'A Wardbound game'), 'Night at the Gate'),
      s.runs ? null : h('p', { class: 'hook' }, 'They storm your gate in time with the music. ', h('b', {}, 'Whoever you ward off perfectly fights for you.')),
      h('button', { class: 'ng-big', onclick: () => this.begin(w ?? undefined) }, icon('play'), s.runs ? 'Play' : 'Hold the gate'),
      w ? h('p', { class: 'ng-sub' }, w === 'today' ? 'A friend sent you the night of today. Everybody gets the same one.' : 'A friend sent you this night. See how far you get.') : s.runs ? h('p', { class: 'ng-sub' }, `Night ${this.night}: ${N.NIGHTS[this.night - 1].name}. ${s.dawns ? `You have seen ${s.dawns} dawn${s.dawns > 1 ? 's' : ''}.` : `Furthest: wave ${s.best} of ${N.DAWN}.`}`) : null,
      s.runs && w !== 'today' ? this.todayCard() : null,
      h('div', { class: 'ng-mini' },
        s.dawns ? h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.nights(); } }, icon('moon'), 'Nights') : null,
        s.runs ? h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.goals(); } }, icon('trophy'), `Goals ${s.goals.length}/${N.GOALS.length}`) : null,
        h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.book(); } }, sprite(still(s.friend, 0)), 'First friend'),
        h('button', { class: 'ng-chip', 'aria-pressed': String(s.sound), onclick: () => { s.sound = !s.sound; this.save(); this.levels(); this.snd.unlock(); this.title(); }, 'aria-label': 'Sound' }, icon(s.sound ? 'volume-2' : 'volume-x')),
        h('button', { class: 'ng-chip', 'aria-pressed': String(s.relax), onclick: () => { s.relax = !s.relax; this.save(); this.snd.tap(); this.title(); } }, icon('hand'), s.relax ? 'Relaxed timing' : 'Normal timing')),
      h('div', { class: 'links' }, s.seen.includes('basics') ? h('button', { class: 'ng-link', onclick: () => { s.seen = s.seen.filter((k) => k !== 'basics'); this.begin(); } }, 'Show me again how it works') : null, h('a', { class: 'ng-link', href: './' }, 'To the big game, Wardbound')),
    ]);
  }
  /** The same night for everybody, a new one every day. Missing a day costs nothing. */
  private todayCard(): HTMLElement {
    const s = this.s, day = K.dayOf(Date.now()), t = N.tonight(day), mine = s.today.day === day ? s.today : null, x = N.NIGHTS[t.rule - 1];
    return h('button', { class: 'today', onclick: () => this.begin('today') }, sprite(still(t.friend, 0)), h('span', { class: 'ng-tx' }, h('b', {}, 'Tonight, the same for everybody'), h('small', {}, `${x.name}, with ${SP[t.friend].name}. ${mine?.tries ? (mine.best ? `You held ${mine.best} wave${mine.best > 1 ? 's' : ''}.` : 'Try again?') : 'Every charm is in the bag.'}`)), icon('chevron-right'));
  }
  private back(): HTMLElement { return h('button', { class: 'ng-link', onclick: () => { this.snd.tap(); this.title(); } }, 'Back'); }
  /** Ten nights. The next one opens when you have seen the dawn of the one before. */
  private nights(): void {
    const s = this.s;
    this.play.show('ng-book', [
      h('h2', {}, 'The nights'), h('p', { class: 'ng-sub' }, 'Every night is a little harder and has a rule of its own.'),
      h('div', { class: 'rows' }, ...N.NIGHTS.map((x, i) => {
        const n = i + 1, open = n <= s.night, held = n < s.night || s.goals.includes('last');
        return h('button', { class: `row${this.night === n ? ' on' : ''}${open ? '' : ' no'}`, disabled: !open, onclick: () => { this.pick = n; this.begin(); } }, h('span', { class: 'num' }, open ? icon(x.icon) : icon('lock')), h('span', { class: 'ng-tx' }, h('b', {}, `${n}. ${x.name}`), h('small', {}, open ? x.text : `See the dawn of night ${n - 1} first.`)), held ? icon('sunrise', 'held') : null);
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
  /** Who stands beside you at the start. More of them open up by playing. */
  private book(): void {
    const s = this.s;
    this.play.show('ng-book', [
      h('h2', {}, 'Who stands beside you?'),
      h('p', { class: 'ng-sub' }, `Grow somebody to its last form and it will wait for you here. ${s.friends.length} of ${SPECIES.length}.`),
      h('div', { class: 'grid' }, ...SPECIES.map((x) => {
        const ok = s.friends.includes(x.id), met = s.met.includes(x.id);
        return h('button', { class: `cell${s.friend === x.id ? ' on' : ''}${ok ? '' : ' no'}`, disabled: !ok, 'aria-label': ok ? x.name : met ? `${x.name}, not yet yours` : 'Not met yet', style: `--c:${EL_COLOR[x.el]}`, onclick: () => { s.friend = x.id; this.save(); this.snd.buy(); this.book(); } }, met || ok ? sprite(still(x.id, 0, ok ? 'own' : 'wild')) : h('b', {}, '?'), h('span', {}, met || ok ? x.name : '???'));
      })),
      h('button', { class: 'ng-big', onclick: () => this.begin() }, icon('play'), 'Play'),
      this.back(),
    ]);
  }

  // ------------------------------------------------------------ a run
  begin(as?: { night: number; seed: number } | 'today'): void {
    this.snd.unlock(); this.snd.fanfare();
    this.endless = false; this.news = [];
    const s = this.s, day = K.dayOf(Date.now());
    this.today = as === 'today' ? day : 0;
    const r = as === 'today' ? N.beginTonight(day) : N.begin(as?.seed ?? Math.floor(Math.random() * 0xffffffff), as?.night ?? this.night, s.friend);
    if (as === 'today') { if (s.today.day !== day) { s.today = { day, best: 0, tries: 0 }; s.days++; } s.today.tries++; }
    else r.extra = N.CHARMS.filter((c) => c.goal && s.goals.includes(c.goal)).map((c) => c.id);
    this.want = null;
    s.runs++; this.save();
    // Whoever has never seen the gate learns the wards first, in the night itself. Every other kind is practised beforehand.
    const x = N.ruleOf(r), fresh: Topic[] = x.kinds.filter((k) => !this.knows(k)), go = (): void => {
      this.play.begin(r);
      const start = (): void => this.play.start(r.roads[0]);
      if (this.knows('basics')) start(); else this.play.lesson(start);
    };
    if (r.rule === 1) return go();
    const basics = !this.knows('basics');
    this.play.begin(r); this.play.hud(false);
    this.play.show('ng-rule', [
      h('span', { class: 'moon' }, icon(x.icon)), h('p', { class: 'ng-sub' }, this.today ? 'Tonight, the same for everybody' : `Night ${r.night} of ${N.NIGHTS.length}`), h('h2', {}, x.name), h('p', { class: 'hook' }, x.text),
      h('button', { class: 'ng-big', onclick: () => {
        this.snd.tap(); this.play.hide();
        if (!fresh.length) return go();
        const practice = N.begin(1); this.play.begin(practice);
        this.play.lesson(go, basics ? ['basics', ...fresh] : fresh);
      } }, icon('play'), fresh.length ? 'Show me' : 'Begin'),
      this.back(),
    ]);
  }
  private charms(): void {
    const r = this.play.run;
    this.snd.song(N.isBoss(r.wave + 1) ? 'boss' : SONGS[part(r.wave + 1)]);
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
      h('p', { class: 'ng-sub' }, boss ? 'Choose who comes along.' : first ? 'They attack you next. Whoever you ward off perfectly is yours.' : `Wave ${r.wave}${this.endless ? '' : ` of ${N.DAWN}`}`),
      this.play.side(),
      h('div', { class: 'ng-opts' }, ...r.roads.map((x) => h('button', { class: 'ng-pick road', onclick: () => { this.snd.tap(); this.play.hide(); this.play.start(x); } }, h('span', { class: 'tw' }, icon(N.TWIST[x.twist].icon), h('b', {}, N.TWIST[x.twist].name), h('small', {}, `${x.notes} come. ${x.twist === 'plain' ? '' : N.TWIST[x.twist].text}`)), ...x.sp.map(row)))),
      this.play.kin(),
    ]);
  }

  // ------------------------------------------------------------ the end
  private dawn(): void {
    const s = this.s, r = this.play.run, up = !this.today && r.night >= s.night && s.night < N.NIGHTS.length;
    s.dawns++; if (up) { s.night = r.night + 1; this.pick = 0; }
    this.save();
    this.snd.song('unbound'); this.snd.fanfare(true);
    this.over(true, up);
  }
  private over(won: boolean, up = false): void {
    const r = this.play.run, s = this.s, team = r.team.slice().sort((a, b) => b.dealt - a.dealt), hero = team[0];
    if (!won) this.snd.song('home2');
    // The last page names them itself; a message on top of it would hide the title.
    clearToasts();
    const news = this.news.splice(0);
    this.play.rest(won);
    const why = r.byMiss > r.byNight ? 'Most of your light went to misses.' : 'Most of your light went to leaders who were still standing. More copies of the same creature help.';
    this.play.show(won ? 'ng-done ng-won' : 'ng-done', [
      h('h2', {}, won ? 'Dawn!' : this.endless ? `You held until hour ${r.wave - N.DAWN} after dawn` : `The light went out in wave ${r.wave}`),
      h('p', { class: 'ng-sub' }, won ? (up ? `The gate held. Night ${s.night} is open now: ${N.NIGHTS[s.night - 1].name}.` : r.night >= N.NIGHTS.length ? 'You held the last night. Nobody can do more.' : 'The gate held.') : why),
      h('div', { class: 'ng-parade' }, ...team.slice(0, 7).map((u) => h('span', { class: u === hero ? 'ng-hero' : '' }, this.play.face(u), h('b', {}, `×${u.n}`)))),
      h('div', { class: 'ng-stats' }, ...([['On your side', r.team.reduce((a, u) => a + u.n, 0)], ['Perfects', r.perfects], ['Best row', r.best], ['Hardest hit', fmt(r.top)]] as const).map(([a, b]) => h('span', {}, h('b', {}, String(b)), h('small', {}, a)))),
      hero ? h('p', { class: 'ng-sub' }, `${SP[hero.sp].name} did the most: ${fmt(hero.dealt)} damage.`) : null,
      h('div', { class: 'tale', role: 'img', 'aria-label': `${r.tale.filter((x) => x === 2).length} waves without losing light, ${r.tale.filter((x) => x === 1).length} with` }, ...r.tale.map((x) => h('i', { class: `t${x}` }))),
      news.length ? h('p', { class: 'news' }, icon('trophy'), h('span', {}, h('b', {}, news.length > 1 ? 'New charms in the bag' : 'A new charm in the bag'), ...news.map((x) => h('small', {}, x)))) : null,
      won ? h('button', { class: 'ng-big', onclick: () => { this.endless = true; this.play.mode = 'rest'; this.play.stage.peace = false; this.play.hide(); this.play.hud(true); this.snd.tap(); this.charms(); } }, icon('sunrise'), 'One more hour') : h('button', { class: 'ng-big', onclick: () => this.begin(this.today ? 'today' : undefined) }, icon('rotate-ccw'), 'Once more'),
      h('div', { class: 'ng-mini' }, h('button', { class: 'ng-chip', onclick: () => void this.share(won) }, icon('share'), 'Send this night to a friend'), h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.title(); } }, icon('chevron-left'), 'Title')),
    ]);
  }
  /** The same creatures come to whoever opens the link. One square for every wave: no light lost, some lost, out. */
  private async share(won: boolean): Promise<void> {
    const r = this.play.run, tag = this.today ? K.TODAY : K.invite(r.night, r.seed), url = location.href.split('#')[0] + tag, size = N.size(r), held = won || this.endless ? r.tale.filter(Boolean).length : r.wave - 1;
    const rows = r.tale.map((x) => ['\u{1F7E5}', '\u{1F7E8}', '\u{1F7E9}'][x]).join('').match(/.{1,5}/gu)?.join('\n') ?? '';
    const name = this.today ? new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : `night ${r.night}`;
    const text = `Night at the Gate, ${name}\n${rows}\n${won ? 'I held the gate until dawn' : `I held ${held} wave${held === 1 ? '' : 's'}`} with ${size} creatures on my side. ${this.today ? 'Everybody gets this night today. And you?' : 'Can you do better on the same night?'}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Night at the Gate', text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Copied. Paste it anywhere.'); }
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) toast('This browser does not let me copy. The address bar has the link now.'); if (location.hash !== tag) history.replaceState(null, '', tag); }
  }
}

const start = (): void => {
  const night = new Night(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { night, core: N });
};
Promise.race([document.fonts.load('800 16px "Baloo 2"'), new Promise((r) => setTimeout(r, 900))]).then(start, start);
