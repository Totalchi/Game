import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import { SP, SPECIES } from '../core/data';
import { fmt } from '../core/num';
import { Sound } from '../ui/audio';
import { still } from '../ui/creatures';
import { h, icon, sprite, toast } from '../ui/dom';
import { EL_COLOR } from '../ui/theme';
import * as N from './core';
import { Play, type Host } from './play';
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
  private want: { night: number; seed: number } | null = K.invited(location.hash);
  private pick = 0;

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
    this.s.best = Math.max(this.s.best, r.wave); this.meet(r);
    if (r.wave >= N.DAWN && !this.endless) this.dawn(); else this.charms();
  }
  out(r: N.Run): void { this.s.best = Math.max(this.s.best, r.wave - 1); this.meet(r); this.over(false); }
  halt(): HTMLElement[] {
    const s = this.s;
    return [
      h('button', { class: 'ng-chip', onclick: () => { s.sound = !s.sound; this.save(); this.levels(); this.play.halted(); } }, icon(s.sound ? 'volume-2' : 'volume-x'), s.sound ? 'Sound on' : 'Sound off'),
      h('button', { class: 'ng-chip', onclick: () => { this.snd.unlock(); this.title(); } }, icon('chevron-left'), 'Give up this night'),
    ];
  }
  private meet(r: N.Run): void { for (const id of r.met) if (!this.s.met.includes(id)) this.s.met.push(id); this.save(); }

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
      h('p', { class: 'hook' }, 'They storm your gate in time with the music. ', h('b', {}, 'Whoever you ward off perfectly fights for you.')),
      h('button', { class: 'ng-big', onclick: () => this.begin(w ?? undefined) }, icon('play'), s.runs ? 'Play' : 'Hold the gate'),
      w ? h('p', { class: 'ng-sub' }, `A friend sent you this night. See how far you get.`) : s.runs ? h('p', { class: 'ng-sub' }, s.dawns ? `Night ${s.night}. You have seen ${s.dawns} dawn${s.dawns > 1 ? 's' : ''}.` : `Furthest: wave ${s.best} of ${N.DAWN}`) : null,
      h('div', { class: 'ng-mini' },
        h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.book(); } }, sprite(still(s.friend, 0)), 'Your first friend'),
        h('button', { class: 'ng-chip', 'aria-pressed': String(s.sound), onclick: () => { s.sound = !s.sound; this.save(); this.levels(); this.snd.unlock(); this.title(); } }, icon(s.sound ? 'volume-2' : 'volume-x'), s.sound ? 'Sound on' : 'Sound off'),
        h('button', { class: 'ng-chip', 'aria-pressed': String(s.relax), onclick: () => { s.relax = !s.relax; this.save(); this.snd.tap(); this.title(); } }, icon('hand'), s.relax ? 'Relaxed timing' : 'Normal timing')),
      h('div', { class: 'links' }, s.seen.includes('basics') ? h('button', { class: 'ng-link', onclick: () => { s.seen = s.seen.filter((k) => k !== 'basics'); this.begin(); } }, 'Show me again how it works') : null, h('a', { class: 'ng-link', href: './' }, 'To the big game, Wardbound')),
    ]);
  }
  /** Who stands beside you at the start, and which night. Both open up by playing. */
  private book(): void {
    const s = this.s, nights = Math.min(10, s.night);
    this.play.show('ng-book', [
      h('h2', {}, 'Who stands beside you?'),
      h('p', { class: 'ng-sub' }, `Grow somebody to its last form and it will wait for you here. ${s.friends.length} of ${SPECIES.length}.`),
      h('div', { class: 'grid' }, ...SPECIES.map((x) => {
        const ok = s.friends.includes(x.id), met = s.met.includes(x.id);
        return h('button', { class: `cell${s.friend === x.id ? ' on' : ''}${ok ? '' : ' no'}`, disabled: !ok, 'aria-label': ok ? x.name : met ? `${x.name}, not yet yours` : 'Not met yet', style: `--c:${EL_COLOR[x.el]}`, onclick: () => { s.friend = x.id; this.save(); this.snd.buy(); this.book(); } }, met || ok ? sprite(still(x.id, 0, ok ? 'own' : 'wild')) : h('b', {}, '?'), h('span', {}, met || ok ? x.name : '???'));
      })),
      s.dawns ? h('div', { class: 'nights' }, h('b', {}, 'Night'), ...Array.from({ length: nights }, (_, i) => h('button', { class: `n${this.night === i + 1 ? ' on' : ''}`, 'aria-label': `Night ${i + 1}`, onclick: () => { this.pick = i + 1; this.snd.tap(); this.book(); } }, String(i + 1)))) : null,
      h('button', { class: 'ng-big', onclick: () => this.begin() }, icon('play'), 'Play'),
      h('button', { class: 'ng-link', onclick: () => { this.snd.tap(); this.title(); } }, 'Back'),
    ]);
  }

  // ------------------------------------------------------------ a run
  begin(as?: { night: number; seed: number }): void {
    this.snd.unlock(); this.snd.fanfare();
    this.endless = false;
    const r = N.begin(as?.seed ?? Math.floor(Math.random() * 0xffffffff), as?.night ?? this.night, this.s.friend);
    this.want = null;
    this.s.runs++; this.save();
    this.play.begin(r);
    if (this.knows('basics')) this.play.start(r.roads[0]); else this.play.lesson(() => this.play.start(r.roads[0]));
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
      return this.play.who(id, u ? h('em', { class: 'own', 'aria-label': u.lv > 2 ? `You have ${u.n}` : `You have ${u.n}, it grows at ${N.growAt(r, u.lv)}` }, h('b', {}, u.lv > 2 ? `×${u.n}` : `${u.n}/${N.growAt(r, u.lv)}`), u.lv > 2 ? 'golden' : 'to grow') : null);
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
    const s = this.s, r = this.play.run, up = r.night >= s.night && s.night < 10;
    s.dawns++; if (up) { s.night = r.night + 1; this.pick = 0; }
    this.save();
    this.snd.song('unbound'); this.snd.fanfare(true);
    this.over(true, up);
  }
  private over(won: boolean, up = false): void {
    const r = this.play.run, s = this.s, team = r.team.slice().sort((a, b) => b.dealt - a.dealt), hero = team[0];
    if (!won) this.snd.song('home2');
    this.play.rest(won);
    const why = r.byMiss > r.byNight ? 'Most of your light went to misses.' : 'Most of your light went to leaders who were still standing. More copies of the same creature help.';
    this.play.show(won ? 'ng-done ng-won' : 'ng-done', [
      h('h2', {}, won ? 'Dawn!' : this.endless ? `You held until hour ${r.wave - N.DAWN} after dawn` : `The light went out in wave ${r.wave}`),
      h('p', { class: 'ng-sub' }, won ? (up ? `The gate held. Night ${s.night} is open now, and it is harder.` : 'The gate held.') : why),
      h('div', { class: 'ng-parade' }, ...team.slice(0, 7).map((u) => h('span', { class: u === hero ? 'ng-hero' : '' }, sprite(still(u.sp, Math.min(2, u.lv), u.lv > 2 ? 'gild' : 'own')), h('b', {}, `×${u.n}`)))),
      h('div', { class: 'ng-stats' }, ...([['On your side', r.team.reduce((a, u) => a + u.n, 0)], ['Perfects', r.perfects], ['Best row', r.best], ['Hardest hit', fmt(r.top)]] as const).map(([a, b]) => h('span', {}, h('b', {}, String(b)), h('small', {}, a)))),
      hero ? h('p', { class: 'ng-sub' }, `${SP[hero.sp].name} did the most: ${fmt(hero.dealt)} damage.`) : null,
      won ? h('button', { class: 'ng-big', onclick: () => { this.endless = true; this.play.mode = 'rest'; this.play.stage.peace = false; this.play.hide(); this.play.hud(true); this.snd.tap(); this.charms(); } }, icon('sunrise'), 'One more hour') : h('button', { class: 'ng-big', onclick: () => this.begin() }, icon('rotate-ccw'), 'Once more'),
      h('div', { class: 'ng-mini' }, h('button', { class: 'ng-chip', onclick: () => void this.share(won) }, icon('share'), 'Send this night to a friend'), h('button', { class: 'ng-chip', onclick: () => { this.snd.tap(); this.title(); } }, icon('chevron-left'), 'Title')),
    ]);
  }
  /** The same creatures come to whoever opens the link. */
  private async share(won: boolean): Promise<void> {
    const r = this.play.run, url = location.href.split('#')[0] + K.invite(r.night, r.seed), text = `${won ? 'I held the gate until dawn' : `My light went out in wave ${r.wave}`} with ${r.team.reduce((a, u) => a + u.n, 0)} creatures on my side. Can you do better on the same night?`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Night at the Gate', text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast('Copied. Paste it anywhere.'); }
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) toast('This browser does not let me copy. The address bar has the link now.'); if (location.hash !== K.invite(r.night, r.seed)) history.replaceState(null, '', K.invite(r.night, r.seed)); }
  }
}

const start = (): void => {
  const night = new Night(document.getElementById('app')!);
  if (import.meta.env.DEV) Object.assign(window, { night, core: N });
};
Promise.race([document.fonts.load('800 16px "Baloo 2"'), new Promise((r) => setTimeout(r, 900))]).then(start, start);
