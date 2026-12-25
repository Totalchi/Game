import { RARITY, SP, STAR_COST } from '../core/data';
import * as A from '../core/actions';
import { skinOf } from '../core/calc';
import * as N from '../night/core';
import * as G from '../night/siege';
import { Play, type Host } from '../night/play';
import { still, type Skin } from './creatures';
import { h, icon, sprite } from './dom';
import { boundSheet, face } from './panels';
import { robeSheet } from './wardrobe';
import { EL_COLOR } from './theme';
import type { App } from './app';

/** The siege of the sanctuary as three waves of Beatstiary. The rules are in src/night, the pay is in core/actions.ts. */
const SONGS = ['cinder_f', 'span_f', 'boss'] as const;

/** What there is to win at the gate besides essence. */
export const PRIZE: Record<A.Prize, { icon: string; name: string; text: string }> = {
  robe: { icon: 'shirt', name: 'A set of regalia of your choice', text: 'A new look for your creatures, yours for good.' },
  key: { icon: 'key', name: 'A rift key', text: 'It brings you one creature.' },
  stay: { icon: 'paw-print', name: 'One of them stays with you', text: 'You choose which one.' },
  charm: { icon: 'gem', name: 'A charm', text: 'For one of your creatures to carry.' },
};
/** Two ways to meet a siege. Both pay the same, so nobody has to play what they do not like. */
export function siegeSheet(app: App): void {
  const few = A.strayTime(app.s), prize = A.prizeOf(app.s), p = prize && PRIZE[prize], g = G.guests(app.s), all = [...new Set(g.waves.flat())], way = (ic: string, name: string, text: string, act: () => void, go = false): HTMLElement => h('button', { class: 'way', 'data-go': go, onclick: act }, icon(ic), h('span', {}, h('b', {}, name), h('small', {}, text)));
  app.snd.tap();
  app.openModal(app.sheet('siegeways', h('h2', {}, few ? 'They followed you home' : 'Wraiths at the gate'),
    few && !app.s.early ? h('p', {}, 'A few Wraiths are standing at your gate.') : null,
    h('div', { class: 'line3' }, ...all.map((id) => sprite(still(id, 0, 'wild')))),
    p ? h('div', { class: 'prizeline' }, icon(p.icon), h('span', {}, h('small', {}, 'To win'), h('b', {}, p.name), h('small', {}, p.text))) : null,
    way('castle', 'Hold the gate', few ? 'A minute, to the music. Ward them off perfectly and they fight for you.' : 'About two minutes, in time with the music. Whoever you ward off perfectly fights for you, and afterwards one of them may stay.', () => hold(app), true),
    way('swords', 'Fight them', few ? 'Turn by turn, as on the road.' : 'Turn by turn with your team, as on the road. Afterwards you may find a charm.', () => { app.closeModal(); app.fightSiege(); }),
    h('p', { class: 'note' }, few ? 'Both pay the same, and they wait until you have time.' : 'Both pay the same keys, essence and goods.'),
    h('button', { class: 'link', onclick: () => app.closeModal() }, 'Not now')));
}

function hold(app: App): void {
  const { s, st, snd } = app, el = h('div', { class: 'modal thegate', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Hold the gate' });
  let play: Play | null = null, lag = s.hand[2];
  const leave = (): void => { play?.destroy(); app.closeModal(); app.refresh(); app.persist(); };
  const host: Host = {
    snd,
    get lag() { return lag; }, set lag(v) { lag = v; },
    get sound() { return s.set.music > 0; }, get relax() { return s.opts.relax; },
    knows: (id) => s.seen.includes(`hold-${id}`), learned: (id) => { if (!s.seen.includes(`hold-${id}`)) s.seen.push(`hold-${id}`); },
    // The game asks which song belongs to what is open, so the sheet has to know it as well.
    music: (name) => { el.dataset.song = name; snd.song(name); },
    song: (r) => SONGS[Math.min(2, r.wave - 1)],
    scene: (r) => [[0.18, 0.48, 0.84][Math.min(2, r.wave - 1)], 'home'],
    name: (r) => (N.bossNow(r) ? 'The last wave' : `Wave ${r.wave}`),
    leader: (r) => SP[r.road!.leader].name,
    skin: (u): Skin => (u.own ? skinOf(s.owned[u.sp]) : 'own'),
    held: (r) => { if (N.bossNow(r)) won(r); else play!.charms(() => { play!.hide(); play!.start(r.roads[0]); }); },
    out: (r) => lost(r),
    halt: () => [h('button', { class: 'ng-chip', onclick: () => { snd.unlock(); lost(play!.run, true); } }, icon('chevron-left'), 'Give up the gate')],
  };
  const parade = (r: N.Run): HTMLElement => { const v = r.team.slice().sort((a, b) => b.dealt - a.dealt); return h('div', { class: 'ng-parade' }, ...v.slice(0, 7).map((u, i) => h('span', { class: i ? '' : 'ng-hero' }, play!.face(u), h('b', {}, u.own ? 'Yours' : `×${u.n}`)))); };
  const numbers = (r: N.Run): HTMLElement => h('div', { class: 'ng-stats ng-three' }, ...([['Perfects', r.perfects], ['Of your wards', `${Math.round(G.shareOf(r) * 100)}%`], ['Best row', r.best]] as const).map(([a, b]) => h('span', {}, h('b', {}, String(b)), h('small', {}, a))));
  /** Paid and saved before anything is shown, so that closing the game costs nothing. */
  const won = (r: N.Run): void => {
    const pay = G.payOf(r), w = A.winGate(s, st, { perfects: r.perfects, pay, stay: G.mayStay(s, r) });
    app.persist();
    host.music('unbound'); snd.fanfare(true);
    play!.rest(true);
    play!.show('ng-done ng-won', [h('h2', {}, 'The gate held'), h('p', { class: 'ng-sub' }, pay > 1 ? `You warded so well that you get ${pay} times the essence.` : 'More than half Perfect gives you more essence.'), parade(r), numbers(r),
      h('button', { class: 'ng-big', onclick: () => { leave(); app.later(() => app.results('The sanctuary holds', w.loot, 0, w.hurried, null)); prizes(app); } }, s.robe === 1 ? 'Open your prize' : 'Go on')]);
  };
  const lost = (r: N.Run, gaveUp = false): void => {
    const wait = A.loseGate(s, r.perfects);
    app.persist();
    host.music('home');
    play!.rest(false);
    const why = r.byMiss > r.byNight ? 'Most of your light went to misses. Relaxed timing in the settings gives you more time, and costs nothing.' : `Most of your light went to leaders who were still standing. ${A.strayTime(s) ? 'More Perfects and higher levels' : 'Higher levels, stars and your Watchtower'} all help here.`;
    play!.show('ng-done', [h('h2', {}, gaveUp ? 'You let them through' : 'The light went out'), gaveUp ? null : h('p', { class: 'ng-sub' }, why), parade(r), numbers(r),
      h('p', { class: 'ng-sub' }, wait ? A.strayTime(s) ? 'You lost nothing. Some of them went home, so the next try is a little lighter.' : 'You lost nothing. They wait for you, so you can try again right away.' : 'You lost nothing. They come back in an hour and a half.'),
      wait ? h('button', { class: 'ng-big', onclick: () => { play!.destroy(); hold(app); } }, icon('rotate-ccw'), 'Once more') : null,
      h('button', { class: wait ? 'ng-link' : 'ng-big', onclick: leave }, wait ? 'Back' : 'Go on')]);
  };
  app.openModal(el);
  play = new Play(el, host, G.openGate(s, st), app.shakeOn);
  const r = play.run, go = (): void => play!.start(r.roads[0]);
  snd.surge();
  play.begin(r);
  if (host.knows('basics')) go(); else play.lesson(go);
}

/** What still has to be chosen after a win, one thing after the other. It waits until you have. */
export function prizes(app: App): void {
  if (app.s.robe === 1) app.later(() => robeSheet(app));
  if (app.s.stay.length) app.later(() => staySheet(app));
}

/** One of those you won over stays for good. The choice waits until you have made it. */
export function staySheet(app: App): void {
  const s = app.s;
  const what = (id: string): string => {
    const o = s.owned[id];
    if (!o) return 'New! You have not met before.';
    const need = STAR_COST[o.star];
    return need === undefined ? 'You have all six stars. A copy for later.' : o.copies + 1 >= need ? `This copy completes star ${o.star + 1}.` : `Copy ${o.copies + 1} of ${need} for star ${o.star + 1}.`;
  };
  app.openModal(app.sheet('staying', h('h2', {}, 'Who may stay?'), h('p', {}, 'One of them would like to live with you.'),
    h('div', { class: 'stays' }, ...s.stay.map((id) => h('button', { style: `--c:${EL_COLOR[SP[id].el]};--r:${RARITY[SP[id].rarity].color}`, onclick: () => { const p = A.letStay(s, id); if (!p) return; app.refresh(); app.persist(); app.close(() => boundSheet(app, p, 'stays with you')); } }, s.owned[id] ? face(app, id) : sprite(still(id, 0)), h('span', {}, h('b', {}, SP[id].name), h('em', {}, RARITY[SP[id].rarity].name), h('small', {}, what(id))))))));
}
