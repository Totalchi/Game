import { RARITY, SP, SPECIES } from '../core/data';
import type { Sound } from '../ui/audio';
import { still } from '../ui/creatures';
import { big, h, icon, named, said, sprite, toast } from '../ui/dom';
import { EL_COLOR } from '../ui/theme';
import * as Q from './keep';
import { ROLE, type Play } from './play';
import { mayOmen, rankIn, wonOf, type Save } from './save';

/** What the pages between two nights need from the game around them. */
export interface Desk { s: Save; snd: Sound; play: Play; save(): void; title(): void; dress(): void }

export const back = (d: Desk, to: () => void = () => d.title(), text = 'Back'): HTMLElement => h('button', { class: 'ng-link', onclick: () => { d.snd.tap(); to(); } }, text);
export const purse = (d: Desk): HTMLElement => h('p', { class: 'purse' }, icon('sparkles'), h('b', {}, String(d.s.sparks)), d.s.sparks === 1 ? 'spark' : 'sparks');
/** Where somebody was on a long page: the window stays where it is, the lists in it scroll. */
const place = (d: Desk): (() => void) => { const all = (): Element[] => [d.play.sheet, ...d.play.sheet.querySelectorAll('.rows, .both, .both > *')], was = all().map((x) => x.scrollTop); return () => all().forEach((x, i) => { if (was[i]) x.scrollTop = was[i]; }); };
const pips = (n: number, of: number, cls = ''): HTMLElement => h('span', { class: `pips ${cls}`, 'aria-hidden': 'true' }, ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
const stars = (n: number): HTMLElement => h('span', { class: 'stars', 'aria-label': `${n} of 3 stars` }, ...[1, 2, 3].map((i) => icon('star', i <= n ? 'on' : '')));
type Kid = HTMLElement | null;
/** Two halves of a page: on a phone they follow each other, and lie side by side when it is on its side. A big screen lays out every part itself. */
export const halves = (a: Kid[], b: Kid[]): Kid[] => (big() ? [...a, ...b] : [h('div', { class: 'both' }, h('div', {}, ...a), h('div', {}, ...b))]);
export const canBuy = (s: Save): boolean => Q.UPS.some((u) => { const p = Q.priceOf(s.house, u.id); return p !== null && p <= s.sparks; });

/** Your level and how far the next one is. `was`: where the bar began before this night. */
export function levelBar(s: Save, was = s.earned): HTMLElement {
  const lv = Q.levelOf(s.earned), a = Q.needFor(lv), b = Q.needFor(lv + 1), now = (s.earned - a) / (b - a), from = Math.max(0, Math.min(now, (was - a) / (b - a))), next = Q.GIFTS.find((g) => g.level > lv);
  return h('span', { class: 'lvl' }, h('b', { class: 'num' }, String(lv)), h('span', { class: 'ng-tx' }, h('b', {}, `Keeper level ${lv}`), h('span', { class: 'bar' }, h('i', { style: `--from:${from.toFixed(3)};--to:${now.toFixed(3)}` })), h('small', {}, next ? `Level ${next.level}: ${KIND[next.kind]} “${next.name}”` : `${b - s.earned} sparks to the next level`)));
}
export const KIND: Record<Q.Gift['kind'], string> = { song: 'the song', drum: 'the sound', lamp: 'the light' };

// ------------------------------------------------------------ the gatehouse
export function gatehouse(d: Desk): void {
  const s = d.s;
  d.play.show('ng-book', [
    h('h2', {}, 'The gatehouse'), purse(d), h('p', { class: 'ng-sub' }, 'Every night brings sparks, also when the light goes out. What you build here stays.'),
    h('div', { class: 'rows' }, ...Q.UPS.map((u) => {
      const lv = s.house[u.id], price = Q.priceOf(s.house, u.id), ok = price !== null && price <= s.sparks;
      return h('button', { class: `row${price === null ? ' got' : ok ? ' can' : ' short'}`, 'data-up': u.id, disabled: price === null, onclick: () => {
        if (!ok) { d.snd.deny(); toast(`${price! - s.sparks} sparks short`); return; }
        s.sparks -= price!; s.house[u.id]++; d.save(); d.snd.fanfare(s.house[u.id] === u.cost.length);
        const stay = place(d); gatehouse(d); stay();
      } }, h('span', { class: 'num' }, icon(u.icon)), h('span', { class: 'ng-tx' }, h('span', { class: 'cap' }, h('b', {}, u.name), pips(lv, u.cost.length)), h('small', {}, u.text(u.step * Math.max(1, lv))), lv && price !== null ? h('small', { class: 'gives' }, `Next: ${u.step * (lv + 1)}`) : null),
        price === null ? icon('check', 'held') : h('span', { class: 'price' }, icon('sparkles'), String(price)));
    })),
    back(d),
  ]);
}

// ------------------------------------------------------------ the songbook
export function songbook(d: Desk, part = 0): void {
  const s = d.s, lv = Q.levelOf(s.earned), stay = place(d), same = d.play.sheet.classList.contains('songs'), wide = big();
  s.shown = lv; d.save();
  // On a phone the small print waits at the end of the list, so that the songs get the room.
  const print = h('p', { class: 'ng-sub' }, `Stars: ${Q.STARS.map((v) => `${v * 100}%`).join(', ')} Perfect in one wave of ${Q.STAR_OF} or more. Every star is worth ${Q.STAR_PAY} sparks. Bosses bring a song of their own.`);
  d.play.show('ng-book songs', [
    h('h2', {}, 'The songbook'), h('p', { class: 'ng-sub' }, 'The creatures move to the song. Choose one for every part of the night.'),
    h('div', { class: 'parts', role: 'tablist' }, ...Q.PARTS.map((name, i) => h('button', { class: i === part ? 'on' : '', role: 'tab', 'aria-selected': String(i === part), onclick: () => { d.snd.tap(); songbook(d, i); d.snd.song(Q.SONG[d.s.set[i]].file); } }, h('small', {}, name), h('b', {}, Q.SONG[s.set[i]].name)))),
    h('div', { class: 'rows' }, ...Q.SONGS.map((x) => {
      const open = x.level <= lv, on = s.set[part] === x.id, pay = Q.quickPay(x);
      return h('button', { class: `row${on ? ' on' : ''}${open ? '' : ' no'}`, 'data-song': x.id, disabled: !open, onclick: () => { s.set[part] = x.id; d.save(); d.snd.buy(); d.snd.song(x.file); songbook(d, part); } },
        h('span', { class: 'num' }, open ? icon(on ? 'check' : 'music') : icon('lock')),
        h('span', { class: 'ng-tx' }, h('b', {}, x.name), h('small', {}, open ? x.text : `Keeper level ${x.level}. ${x.text}`), h('small', { class: 'gives' }, `${x.bpm} beats a minute${pay ? `, ${pay}% more sparks` : ''}`)),
        open ? stars(s.stars[x.id] ?? 0) : null);
    }), wide ? null : print),
    wide ? print : null,
    back(d, () => { d.snd.song('home2'); d.title(); }),
  ]);
  if (same) stay();
}

// ------------------------------------------------------------ the Beatstiary
export function bestiary(d: Desk): void {
  const s = d.s, met = SPECIES.filter((x) => wonOf(s, x.id)).length, ranks = SPECIES.reduce((a, x) => a + rankIn(s, x.id), 0);
  d.play.show('ng-book', [
    h('h2', {}, 'Your Beatstiary'),
    h('p', { class: 'ng-sub' }, said(`${met} of ${SPECIES.length} met, ${ranks} of ${Q.ALL_RANKS} ranks. Tap somebody to see how well it knows you.`)),
    h('div', { class: 'grid' }, ...SPECIES.map((x) => {
      const n = wonOf(s, x.id), k = rankIn(s, x.id), friend = s.friends.includes(x.id), known = n > 0 || friend, who = s.friend === x.id ? '1' : s.house.bench && s.second === x.id ? '2' : '';
      return h('button', { class: `cell r${k}${who ? ' on' : ''}${known ? '' : ' no'}`, 'data-sp': x.id, disabled: !known, 'aria-label': known ? `${x.name}, ${Q.RANK[k]}` : 'Not met yet', style: `--c:${EL_COLOR[x.el]}`, onclick: () => { d.snd.tap(); creature(d, x.id); } },
        known ? sprite(still(x.id, 0, friend ? 'own' : 'wild')) : h('b', {}, '?'), named('span', known ? x.name : '???'), known ? pips(k, 4) : null, who ? h('em', {}, who === '1' ? 'First' : 'Second') : null);
    })),
    back(d),
  ]);
}
/** One creature: who it is, how well it knows you, and whether it stands beside you. */
export function creature(d: Desk, id: string): void {
  const s = d.s, x = SP[id], n = wonOf(s, id), k = rankIn(s, id), steps = Q.RANKS[x.rarity], next = steps[k], was = k ? steps[k - 1] : 0, friend = s.friends.includes(id);
  const choose = (first: boolean): void => {
    if (first) { if (s.second === id) s.second = s.friend; s.friend = id; } else { if (s.friend === id) s.friend = s.second; s.second = id; }
    d.save(); d.snd.buy(); creature(d, id);
  };
  d.play.show('ng-book one', [...halves([
    h('div', { class: 'shown', style: `--c:${EL_COLOR[x.el]}` }, ...[0, 1, 2].map((f) => sprite(still(id, f, friend ? 'own' : f ? 'own' : 'wild'), friend || !f ? '' : 'dark'))),
    h('h2', {}, x.name), h('p', { class: 'ng-sub', style: `color:${RARITY[x.rarity].color}` }, RARITY[x.rarity].name), h('p', { class: 'ng-sub' }, icon(ROLE[x.role].icon), ` ${x.role}: ${ROLE[x.role].text}.`)], [
    h('p', { class: 'lore' }, x.lore),
    h('div', { class: 'know' }, h('span', { class: 'cap' }, h('b', {}, Q.RANK[k]), pips(k, 4)), h('span', { class: 'bar' }, h('i', { style: `--from:0;--to:${(next ? (n - was) / (next - was) : 1).toFixed(3)}` })), h('small', {}, next ? `${n} won over. ${Q.RANK[k + 1]} at ${next}${Q.brings(k + 1) > Q.brings(k) ? ', and then it brings one more of its kind when it stands beside you' : ''}.` : `${n} won over. It would go through fire for you, and brings two more of its kind.`)),
    friend ? h('div', { class: 'ng-mini' }, h('button', { class: `ng-chip${s.friend === id ? ' lit' : ''}`, 'aria-pressed': String(s.friend === id), onclick: () => choose(true) }, icon('heart'), s.friend === id ? 'Your first friend' : 'Make it my first friend'), s.house.bench ? h('button', { class: `ng-chip${s.second === id ? ' lit' : ''}`, 'aria-pressed': String(s.second === id), onclick: () => choose(false) }, icon('users'), s.second === id ? 'Your second friend' : 'Make it my second') : null)
      : h('p', { class: 'ng-sub' }, 'Bring it to its last form in one night, and it can stand beside you from the start.')]),
    back(d, () => bestiary(d), 'Back to the Beatstiary'),
  ]);
}

// ------------------------------------------------------------ your level
export function levels(d: Desk): void {
  const s = d.s, lv = Q.levelOf(s.earned), stay = place(d), same = d.play.sheet.classList.contains('track');
  s.shown = lv; d.save();
  const chips = <T extends { id: string; name: string; level: number; color?: string }>(all: readonly T[], on: string, pick: (id: T['id']) => void): HTMLElement => h('div', { class: 'ng-mini' }, ...all.map((x) => h('button', { class: `ng-chip${x.id === on ? ' lit' : ''}`, 'data-pick': x.id, disabled: x.level > lv, 'aria-pressed': String(x.id === on), onclick: () => { pick(x.id); d.save(); d.dress(); levels(d); d.snd.perfect(8); } }, x.level > lv ? icon('lock') : x.color ? h('i', { class: 'dot', style: `background:${x.color}` }) : icon('music'), x.level > lv ? `Level ${x.level}` : x.name)));
  const mine = [
    levelBar(s), h('p', { class: 'ng-sub' }, `You have earned ${s.earned} sparks in all. Level ${lv + 1} is at ${Q.needFor(lv + 1)}. Spending them does not cost you levels.`),
    h('h3', {}, 'What a Perfect sounds like'), chips(Q.DRUMS, s.drum, (id) => { s.drum = id; }),
    h('h3', {}, 'The colour of your light'), chips(Q.LAMPS, s.lamp, (id) => { s.lamp = id; }),
  ], brings = [
    h('h3', {}, 'What every level brings'),
    h('div', { class: 'rows' }, ...Q.GIFTS.map((g) => h('div', { class: `row${g.level <= lv ? ' got' : ''}` }, h('span', { class: 'num' }, String(g.level)), h('span', { class: 'ng-tx' }, h('b', {}, g.name), h('small', {}, g.kind === 'song' ? Q.SONG[g.id as Q.SongId].text : g.kind === 'drum' ? 'A new sound for your Perfects.' : 'A new colour for your light.')), icon({ song: 'music', drum: 'drum', lamp: 'lamp' }[g.kind])))),
  ];
  d.play.show('ng-book track', [...halves(mine, brings), back(d)]);
  if (same) stay();
}

// ------------------------------------------------------------ omens
/** What the omens you called do, the newest last. On a phone on its side they stand under the name of the night, so that the way on stays in view. */
export function called(d: Desk, night: number, side = ''): HTMLElement | null {
  const n = Math.min(d.s.omen, mayOmen(d.s, night));
  return n ? h('ul', { class: `called ${side}` }, ...Q.OMENS.slice(0, n).map((x) => h('li', {}, h('b', {}, x.name), ` ${x.text}`))) : null;
}
/** On the card of a night you have already held. */
export function omens(d: Desk, night: number, again: () => void): HTMLElement | null {
  const s = d.s, may = mayOmen(s, night), n = Math.min(s.omen, may), done = s.omens[night - 1] - 1;
  if (!may) return null;
  const step = (by: number): HTMLElement => h('button', { class: 'ng-sq', disabled: n + by < 0 || n + by > may, 'aria-label': by < 0 ? 'One omen less' : 'One omen more', onclick: () => { s.omen = n + by; d.save(); d.snd.tap(); again(); } }, icon(by < 0 ? 'chevron-left' : 'chevron-right'));
  return h('div', { class: 'omens' }, h('div', { class: 'dial' }, step(-1), h('span', {}, h('b', {}, n ? `${n} omen${n > 1 ? 's' : ''}` : 'No omens'), h('small', {}, n ? `${Math.round(n * Q.OMEN_PAY * 100)}% more sparks` : done >= Q.OMENS.length ? 'You have held it with all eight' : 'Too easy? Call an omen')), step(1)),
    called(d, night));
}
