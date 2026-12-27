import {
  ALT, FLOW, LEARN, PATHS, TRAIT, type Trait,
  BOON, BRANCH, CHARM, CHARMS, EL_NAME, FEARS, MAX_BUILD, MOD_TEXT, NODE, PITY, RARITIES, RARITY, REACTION, REGIONS, ROLE, SHINY_ODDS, SP, SPECIES, STAR_BONUS, STAR_COST, TREE, WARDS,
  type El, type Mod, type Mods, type Move, type Node as TreeNode, type Reaction, type Ward,
} from '../core/data';
import { bondOf, charmMods, formOf, heroMods, heroStats, levelCap, levelOf, nextForm, passiveMods, powerOf, skinOf } from '../core/calc';
import * as A from '../core/actions';
import { HUM, deepWaves, humTier, movesOf, type Fight } from '../core/fight';
import { dur, fmt, pct } from '../core/num';
import { big, h, hold, icon, said, setText, sprite, toast, toggle } from './dom';
import { gear, lying } from './gear';
import { still } from './creatures';
import { EL_COLOR, EL_DARK, GLYPH } from './theme';
import { KIND, lawBox, moveText } from './battle';
import { LAW, type Law } from '../core/laws';
import { BOND, BOND_BONUS } from '../core/tale';
import { REGAL, REGALIA } from '../core/regalia';
import { KIN, HOME_OF } from '../core/bestiary';
import { ledger } from './ledger';
import { memorySheet } from './fireside';
import { dressing, wardrobe } from './wardrobe';
import { keepSheet, owned } from './olddays';
import { KEEP } from '../core/olddays';
import { tour } from './help';
import type { App } from './app';

export interface Panel {
  el: HTMLElement;
  /** Rebuild lists when the tab opens. */
  show(): void;
  /** Refresh numbers a few times per second. */
  update(): void;
  /** Forgets what was chosen on this screen, for when another game takes its place. */
  reset?(): void;
  /** What moves on this screen, once per picture. */
  frame?(dt: number): void;
  /** How many useful things are waiting here. */
  badge(): number;
}

const NS = 'http://www.w3.org/2000/svg';
export function glyph(el: El): HTMLElement {
  const s = h('span', { class: 'glyph', title: EL_NAME[el], style: `--c:${EL_COLOR[el]};--d:${EL_DARK[el]}` }), own = gear()?.sign(el);
  if (own) { s.classList.add('drawn'); s.append(sprite(own)); return s; }
  const v = document.createElementNS(NS, 'svg');
  v.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', GLYPH[el]);
  p.setAttribute('fill-rule', 'evenodd');
  v.append(p);
  s.append(v);
  return s;
}
export const face = (app: App, id: string, cls = ''): HTMLCanvasElement => {
  const o = app.s.owned[id];
  return sprite(still(id, o ? formOf(o.lv) : 0, skinOf(o)), cls);
};
const signed = (v: number, unit: 'pct' | 'flat' | 'hour'): string => {
  const a = Math.abs(v);
  return unit === 'pct' ? pct(Math.round(a * 1000) / 1000) : unit === 'hour' ? `${Math.round(a * 10) / 10}h` : String(Math.round(a * 10) / 10);
};
/** "+5% damage, +5% health": the same words for skills, charms, boons, buildings and passives. */
export function modText(m: Mods): string {
  return (Object.keys(m) as Mod[]).map((k) => {
    const [t, u] = MOD_TEXT[k], v = signed(m[k]!, u);
    const plain = /less|faster|of damage|time per/.test(t);
    return t.replace('#', m[k]! < 0 ? `−${v}` : plain ? v : `+${v}`);
  }).join(', ');
}
const stars = (n: number): string => (n ? '★'.repeat(n) : '');

// ---------------------------------------------------------------- copies become stars
const nth = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const starGain = `+${pct(STAR_BONUS)} health and damage, a stronger talent, and it works harder at home`;
export const starReady = (app: App, id: string): boolean => app.s.owned[id].copies >= (STAR_COST[app.s.owned[id].star] ?? Infinity);
/** What the copy you just got is good for. */
function copyText(app: App, id: string): string {
  const o = app.s.owned[id], need = STAR_COST[o.star];
  return need === undefined ? 'Another copy. It has all its stars' : o.copies >= need ? `A copy! Star ${o.star + 1} is ready` : `Copy ${o.copies} of ${need} for star ${o.star + 1}`;
}
function giveStar(app: App, id: string): void {
  if (!A.starUp(app.s, id)) { app.snd.deny(); return; }
  app.snd.fanfare(true);
  toast(`${SP[id].name} has its ${nth[app.s.owned[id].star - 1]} star: +${pct(STAR_BONUS)} health and damage`, 'gold');
  app.refresh();
  app.persist();
  creatureSheet(app, id);
}
/** Told once, with the first copy in your hands. */
function copySheet(app: App, id: string): void {
  const s = app.s, sp = SP[id], need = STAR_COST[s.owned[id].star] ?? 0;
  if (!s.seen.includes('copies')) s.seen.push('copies');
  app.persist();
  app.snd.fanfare();
  app.openModal(app.sheet('copysheet', h('div', { class: 'copies3' }, face(app, id), icon('plus'), face(app, id, 'spare'), icon('chevron-right'), h('span', { class: 'onestar' }, icon('star'))), h('h2', {}, 'Copies become stars'),
    h('p', {}, `You already had ${sp.name}. When the same creature comes again, you get a copy of it, and copies give it a star.`),
    h('div', { class: 'moveslist' }, h('div', {}, h('b', {}, 'Every star'), h('span', {}, `${starGain}.`)), h('div', {}, h('b', {}, `Up to ${STAR_COST.length} stars`), h('span', {}, `They cost ${STAR_COST.slice(0, -1).join(', ')} and ${STAR_COST[STAR_COST.length - 1]} copies.`)), h('div', {}, h('b', {}, 'Where copies come from'), h('span', {}, 'Rifts, and strays you bind on the road.'))),
    starReady(app, id) ? h('button', { class: 'btn', 'data-go': true, onclick: () => giveStar(app, id) }, `Give ${sp.name} its ${nth[s.owned[id].star]} star`) : h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, `Got it. ${s.owned[id].copies} of ${need} so far`)));
}
/** After a new arrival: the very first copy gets an explanation. */
export function afterPull(app: App, got: readonly A.Pull[]): void {
  const p = got.find((x) => !x.isNew);
  if (p && !app.s.seen.includes('copies')) app.later(() => copySheet(app, p.id));
}
/** On a creature's page: how far the next star is, and what it brings. */
function starBox(app: App, id: string): HTMLElement {
  const o = app.s.owned[id], need = STAR_COST[o.star], ready = starReady(app, id);
  return h('div', { class: `starbox ${ready ? 'hot' : ''}` }, h('div', { class: 'row6', 'aria-label': `${o.star} of ${STAR_COST.length} stars` }, ...STAR_COST.map((_, i) => icon('star', i < o.star ? 'on' : ''))),
    need === undefined ? h('p', {}, 'It has every star there is.') : h('p', {}, h('b', {}, ready ? `Star ${o.star + 1} is ready!` : `${o.copies} of ${need} ${need > 1 ? 'copies' : 'copy'} for star ${o.star + 1}`), h('span', {}, `${starGain}.`)),
    need === undefined ? null : ready ? h('button', { class: 'btn', onclick: () => giveStar(app, id) }, icon('star'), `Give the ${nth[o.star]} star`) : h('small', {}, `A copy is the same creature once more, from a rift or a stray.`));
}

/** Rows in the creature list before “Show all”. */
const SHOWN = 12;
let qty: A.Qty = 1;
function qtyBar(onChange: () => void): HTMLElement {
  const box = h('div', { class: 'qty adv', role: 'group', 'aria-label': 'Buy amount' });
  const draw = (): void => box.replaceChildren(...([1, 10, 'max'] as A.Qty[]).map((q) => h('button', { class: q === qty ? 'sel' : '', 'aria-pressed': String(q === qty), onclick: () => { qty = q; draw(); onChange(); } }, q === 'max' ? 'Max' : `×${q}`)));
  draw();
  return box;
}
function buyButton(act: () => boolean): { el: HTMLElement; set: (label: string, cost: number, can: boolean) => void } {
  const top = h('span', {}), cost = h('b', {}), price = h('span', { class: 'price' }, h('span', { class: 'gem sm' }), cost);
  const el = h('button', { class: 'buy' }, top, price);
  hold(el, act);
  return { el, set: (label, c, can) => { setText(top, label); setText(cost, fmt(c)); toggle(price, 'hide', c <= 0); toggle(el, 'can', can); } };
}
export function burst(at: HTMLElement): void {
  at.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' });
}

// ---------------------------------------------------------------- creatures and rifts
/** On a big screen one creature is chosen, the others stand in a grid beside it, and everything has a page of its own. */
export interface Desk {
  /** Who is chosen, out of everybody you have. */
  chosen(ids: string[]): string;
  pick(id: string): void;
  /** Shows these beside the chosen one, whose card has just been made. */
  grid(ids: string[], card: HTMLElement): void;
  /** The chosen one went up a level. */
  cheer(id: string): void;
  lay(parts: Record<'team' | 'help' | 'gate' | 'keep' | 'dress' | 'amount' | 'cap' | 'chips' | 'list' | 'charmTitle' | 'charmNote' | 'charms' | 'dexTitle' | 'pim' | 'bond' | 'pages' | 'dex' | 'prize', HTMLElement>): Node[];
}
export function creaturesPanel(app: App, desk?: Desk): Panel {
  const el = h('div', { class: 'pane beasts' });
  const team = h('div', { class: 'team' }), list = h('div', { class: 'list' }), dex = h('div', { class: 'dex' }), charms = h('div', { class: 'charms' });
  const dexTitle = h('h2', {}), bond = h('p', { class: 'note adv' }), charmTitle = h('h2', {}, 'Charms'), charmNote = h('p', { class: 'note' });
  dex.classList.add('adv');
  const one = h('button', { class: 'btn', onclick: () => rift(app, 1) }, 'Open 1');
  const ten = h('button', { class: 'btn adv', onclick: () => rift(app, 10) }, 'Open 10');
  const pages = h('div', { class: 'album adv', role: 'tablist' }), prize = h('div', { class: 'setprize adv' }), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Show one element' }), more = h('button', { class: 'btn ghost', onclick: () => { all = !all; app.snd.tap(); show(); } });
  let only: El | '' = '', all = false, page = -1;
  const amount = qtyBar(() => update()), wait = h('small', {}), pity = h('small', {}), wish = h('small', { class: 'wish' }), cap = h('p', { class: 'note capnote' });
  const keepText = h('small', {}), keepBtn = h('button', { class: 'wishrow keeprow', onclick: () => keepSheet(app) }, icon('gift'), h('span', {}, h('b', {}, 'Keepsakes'), keepText));
  const gate = h('div', { class: 'gate' }, h('div', { class: 'portal' }, h('i', {}), h('i', {}), h('i', {})),
    h('div', { class: 'gate-t' }, h('h2', {}, 'The Rift'), wait, pity, wish, h('div', { class: 'two' }, one, ten), h('button', { class: 'link', onclick: () => oddsSheet(app) }, 'See the odds')));
  const help = h('button', { class: 'link', onclick: () => wheel(app) }, 'How fights work'), pim = h('button', { class: 'link', onclick: () => ledger(app) }, 'Pim’s book');
  const dress = h('button', { class: 'wishrow adv', onclick: () => dressing(app) }, icon('shirt'), h('span', {}, h('b', {}, 'Wardrobe'), h('small', {}, `${REGALIA.length} sets of regalia, one creature each`)));
  if (desk) el.append(...desk.lay({ team, help, gate, keep: keepBtn, dress, amount, cap, chips, list, charmTitle, charmNote, charms, dexTitle, pim, bond, pages, dex, prize }));
  else el.append(h('div', { class: 'col' }, h('div', { class: 'bar' }, h('h2', {}, 'Your team'), help), team, gate, keepBtn, dress), h('div', { class: 'col' }, h('div', { class: 'bar' }, h('h2', {}, 'Creatures'), amount), cap, chips, list, more, charmTitle, charmNote, charms, h('div', { class: 'bar adv' }, dexTitle, pim), bond, pages, dex, prize));

  let rows: (() => void)[] = [], sig = '';
  const signature = (): string => { const s = app.s; return JSON.stringify([s.keep, s.old, s.team, s.wish, s.sets, app.st.slots, s.charms, levelOf(s, 'forge'), Object.keys(s.owned).map((k) => { const o = s.owned[k]; return [k, formOf(o.lv), o.star, skinOf(o), o.copies, o.charms, A.needsPath(s, k), A.memoryReady(s, k), A.busyWith(s, k)]; })]); };
  function show(): void {
    const s = app.s;
    sig = signature();
    rows = [];
    toggle(keepBtn, 'none', !owned(app).length);
    setText(keepText, s.keep.length ? `With you: ${s.keep.map((k) => KEEP[k].name).join(' and ')}` : 'You are not carrying any');
    // Whoever had copies before this was ever explained hears about it here.
    if (!s.seen.includes('copies') && !app.battle.active) { const id = Object.keys(s.owned).find((k) => starReady(app, k)); if (id && app.tab === 'creatures') setTimeout(() => app.later(() => { if (!s.seen.includes('copies')) copySheet(app, id); })); }
    team.replaceChildren(...[0, 1, 2].map((i) => {
      const id = s.team[i];
      if (id) return h('button', { class: 'slot', 'data-id': id, style: `--c:${EL_COLOR[SP[id].el]}`, onclick: () => (desk ? desk.pick(id) : creatureSheet(app, id)) }, glyph(SP[id].el), face(app, id), h('b', {}, SP[id].name), h('small', {}, SP[id].role));
      return h('div', { class: 'slot empty' }, icon(i < app.st.slots ? 'plus' : 'lock'), h('small', {}, i < app.st.slots ? (desk ? 'Add a creature' : 'Add a creature below') : 'Opens after stage 3'));
    }));
    const pow = Object.fromEntries(Object.keys(s.owned).map((id) => [id, powerOf(s, id, {})]));
    const ids = Object.keys(s.owned).sort((a, b) => Number(s.team.includes(b)) - Number(s.team.includes(a)) || pow[b] - pow[a]);
    // A long list is hard to use and slow to draw: the strongest first, one element at a time, the rest on request.
    const els = (['ember', 'tide', 'bloom', 'storm', 'hollow'] as El[]).filter((e) => ids.some((id) => SP[id].el === e)), big = ids.length > SHOWN;
    if (!big || !els.includes(only as El)) only = '';
    toggle(chips, 'none', !big);
    chips.replaceChildren(h('button', { class: only ? '' : 'sel', 'aria-pressed': String(!only), onclick: () => { only = ''; app.snd.tap(); show(); } }, 'All'), ...els.map((e) => h('button', { class: only === e ? 'sel' : '', 'aria-pressed': String(only === e), 'aria-label': EL_NAME[e], onclick: () => { only = e; app.snd.tap(); show(); } }, glyph(e))));
    const match = only ? ids.filter((id) => SP[id].el === only) : ids;
    // Whoever has something waiting is always shown.
    const seen = desk ? [desk.chosen(ids)] : all ? match : match.filter((id, i) => i < SHOWN || s.owned[id].copies >= (STAR_COST[s.owned[id].star] ?? Infinity) || A.needsPath(s, id) || A.memoryReady(s, id));
    toggle(more, 'none', match.length <= SHOWN || (!all && seen.length === match.length));
    setText(more, all ? 'Show fewer' : `Show all ${match.length}`);
    list.replaceChildren(...seen.map((id) => {
      const sp = SP[id], o = s.owned[id], busy = A.busyWith(s, id);
      const lv = h('b', {}), power = h('span', {}), next = h('small', {});
      const buy = buyButton(() => { const n = app.level(id, qty); if (n) { burst(pic); desk?.cheer(id); } update(); return n > 0; });
      const pic = h('button', { class: 'pic', style: `--c:${RARITY[sp.rarity].color}`, 'aria-label': `${sp.name} details`, onclick: () => creatureSheet(app, id) }, face(app, id), glyph(sp.el));
      const need = STAR_COST[o.star], can = need !== undefined && o.copies >= need;
      if (need !== undefined) pic.append(h('span', { class: `cop ${can ? 'can' : ''}`, 'aria-label': `${o.copies} of ${need} copies for the next star` }, icon('layers'), `${o.copies}/${need}`));
      const join = h('button', { class: `join ${busy === 'team' ? 'on' : ''}`, onclick: () => app.join(id) }, busy === 'team' ? 'On team' : busy === 'work' ? 'Working' : busy === 'trip' ? 'Travelling' : 'Add to team');
      rows.push(() => {
        const p = A.levelPlan(s, id, qty), full = o.lv >= levelCap(s);
        setText(lv, `Lv ${o.lv}`);
        setText(power, `Power ${fmt(powerOf(s, id, app.st.mods))}`);
        const f = nextForm(o.lv);
        setText(next, f ? `Evolves at ${f}` : 'Final form');
        buy.set(full ? (levelCap(s) >= 100 ? 'Max level' : 'Raise the Hearth') : `+${p.n} level${p.n > 1 ? 's' : ''}`, full ? 0 : p.cost, !full && s.essence >= p.cost);
      });
      return h('article', { class: `row creature ${busy === 'team' ? 'on' : ''}`, 'data-id': id }, pic,
        h('div', { class: 'info' }, h('div', { class: 'nm' }, h('b', {}, sp.name), h('span', { class: 'stars' }, stars(o.star))), h('div', { class: 'sub' }, lv, power), h('div', { class: 'sub' }, h('small', {}, sp.role), next),
          h('div', { class: 'acts' }, join, h('button', { class: can || A.needsPath(s, id) || A.memoryReady(s, id) ? 'star can' : 'star', onclick: () => (A.needsPath(s, id) ? pathSheet(app, id) : creatureSheet(app, id)) }, A.needsPath(s, id) ? 'New path!' : can ? 'Star up!' : A.memoryReady(s, id) ? 'A memory!' : 'Details'))), buy.el);
    }));
    desk?.grid(match, list.firstElementChild as HTMLElement);
    const forge = levelOf(s, 'forge');
    for (const x of [charmTitle, charmNote]) toggle(x, 'adv', !Object.keys(s.charms).length);
    setText(charmNote, Object.keys(s.charms).length ? (forge ? `Each creature wears ${A.charmSlots(s)}. The Ward Forge improves them up to level ${forge}.` : 'Each creature wears one. Build a Ward Forge to improve them.') : 'Elites, bosses and expeditions drop charms. Each creature can wear one.');
    charms.replaceChildren(...CHARMS.filter((c) => s.charms[c.id]).map((c) => {
      const on = ids.find((id) => s.owned[id].charms.includes(c.id));
      return h('button', { class: 'charm', style: `--c:${RARITY[c.rarity].color}`, onclick: () => charmSheet(app, c.id) }, icon(c.icon), h('b', {}, c.name), h('small', {}, `Lv ${s.charms[c.id].lv}`), on ? face(app, on, 'mini') : null);
    }));
    if (page < 0) page = Math.max(0, REGIONS.findIndex((r) => A.setReady(s, r.id) || (A.setHave(s, r.id) > 0 && A.setHave(s, r.id) < KIN[r.id].length)));
    pages.replaceChildren(...REGIONS.map((r, i) => h('button', { role: 'tab', 'aria-selected': String(i === page), class: `${i === page ? 'sel' : ''} ${A.setReady(s, r.id) ? 'hot' : ''}`, onclick: () => { page = i; app.snd.tap(); show(); } }, h('b', {}, r.name.replace(/^The /, '')), h('small', {}, `${A.setHave(s, r.id)}/${KIN[r.id].length}`))));
    const here = REGIONS[page].id, ready = A.setReady(s, here), full = s.sets.includes(here);
    prize.replaceChildren(icon(full ? 'check' : 'gift'), h('span', {}, full ? `Page complete: +${pct(A.SET_BONUS)} damage and health for everyone, for good.` : `Find all ${KIN[here].length} for ${A.SET_KEYS} rift keys and +${pct(A.SET_BONUS)} damage and health, for good.`),
      ready ? h('button', { class: 'btn', onclick: () => { if (!A.claimSet(s, here)) return; app.snd.fanfare(true); toast(`${REGIONS[page].name}: page complete!`, 'gold'); app.refresh(); app.persist(); } }, 'Claim') : '');
    dex.replaceChildren(...KIN[here].map((id) => {
      const sp = SP[id], o = s.owned[id];
      return h('button', { class: `cell ${o ? '' : 'unk'}`, style: `--c:${RARITY[sp.rarity].color}`, 'aria-label': o ? sp.name : `Undiscovered ${RARITY[sp.rarity].name} creature`, onclick: () => creatureSheet(app, sp.id) }, face(app, sp.id), h('small', {}, o ? sp.name : RARITY[sp.rarity].name), s.wish === id ? h('i', { class: 'wished' }, icon('wand-sparkles')) : null);
    }));
    update();
  }
  function update(): void {
    const s = app.s, st = app.st;
    if (signature() !== sig) return show();
    for (const f of rows) f();
    toggle(one, 'can', s.keys >= 1);
    toggle(ten, 'can', s.keys >= 10);
    setText(wait, s.keys ? `You have ${s.keys} key${s.keys > 1 ? 's' : ''}` : `Next key in ${dur(st.keyEvery - s.keyT)}`);
    setText(pity, `Legendary or better guaranteed within ${PITY - s.pity}`);
    toggle(wish, 'none', !s.wish);
    setText(wish, s.wish ? `Wishing for ${s.owned[s.wish] ? SP[s.wish].name : `a certain ${RARITY[SP[s.wish].rarity].name}`}` : '');
    setText(cap, levelCap(s) < 100 ? (big() ? `Creatures can reach level ${levelCap(s)}. Each Hearth level adds 10.` : `Up to level ${levelCap(s)}`) : '');
    const n = Object.keys(s.owned).length;
    setText(dexTitle, `Collection ${n}/${SPECIES.length}`);
    setText(bond, `Every kind you find strengthens the whole team. Now +${pct(bondOf(n) * (0.01 + (st.mods.bond ?? 0)))} damage and health.`);
  }
  return { el, show, update, reset: () => { if (qty !== 1) (amount.firstChild as HTMLElement).click(); only = ''; all = false; page = -1; }, badge: () => app.s.keys + Object.keys(app.s.owned).filter((id) => { const o = app.s.owned[id]; return o.copies >= (STAR_COST[o.star] ?? Infinity) || A.needsPath(app.s, id) || A.memoryReady(app.s, id); }).length + REGIONS.filter((r) => A.setReady(app.s, r.id)).length };
}
/** Everything about one creature, with the actions that go with it. */
export function creatureSheet(app: App, id: string): void {
  const s = app.s, sp = SP[id], o = s.owned[id], r = RARITY[sp.rarity];
  app.snd.tap();
  const line = h('div', { class: 'line3' }, ...[0, 1, 2].map((f) => sprite(still(id, f, skinOf(o)), o && f <= formOf(o.lv) ? '' : 'dark')));
  const shirt = o ? h('button', { class: 'wishrow dressup', 'aria-label': o.look ? `Wardrobe. Wears ${REGAL[o.look].name}` : 'Wardrobe', onclick: () => { app.snd.tap(); wardrobe(app, id, () => creatureSheet(app, id)); } }, icon('shirt'), h('b', {}, o.look ? REGAL[o.look].name : 'Dress up')) : null;
  const head = [h('div', { class: 'portrait' }, line, shirt), h('h2', {}, o ? sp.name : 'Not found yet'), h('p', { class: 'rar', style: `--c:${r.color}` }, glyph(sp.el), `${o?.shiny ? 'Gilded ' : ''}${r.name} ${EL_NAME[sp.el]} ${sp.role}`)];
  const close = h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close');
  if (!o) return app.openModal(app.sheet('lore', ...head, h('p', {}, `It comes from ${REGIONS.find((q) => q.id === HOME_OF[id])!.name}. Open rifts to meet it, or look for strays on the road.`), wishRow(app, id), close));
  const v = heroStats(s, id, heroMods(s, id, s.team.includes(id) ? s.team : [id], app.st.mods));
  const worn = Array.from({ length: A.charmSlots(s) }, (_, i) => o.charms[i]);
  app.openModal(app.sheet('lore', h('div', { class: 'col' }, ...head, h('p', { class: 'note' }, sp.lore), app.practising ? null : h('button', { class: 'link', onclick: () => tour(app, 'beast') }, 'Explain this page'),
    h('div', { class: 'stats' }, h('div', {}, h('small', {}, 'Level'), h('b', {}, String(o.lv))), h('div', {}, h('small', {}, 'Health'), h('b', {}, fmt(v.hp))), h('div', {}, h('small', {}, 'Attack'), h('b', {}, fmt(v.atk))), h('div', {}, h('small', {}, 'Stars'), h('b', {}, `${o.star}/${STAR_COST.length}`))),
    starBox(app, id)),
    h('div', { class: 'col' }, h('div', { class: 'moveslist' }, h('div', {}, h('b', {}, sp.passive.name), h('span', {}, `${modText(passiveMods(s, id))}${sp.passive.aura ? ', for the whole team' : ''}`)),
      h('div', {}, h('b', {}, FLOW[sp.role].name), h('small', {}, sp.role), h('span', {}, FLOW[sp.role].text)),
      formOf(o.lv) ? h('button', { class: `pathrow ${o.path ? '' : 'hot'}`, onclick: () => pathSheet(app, id) }, h('b', {}, o.path ? PATHS[sp.role][o.path - 1].name : 'Choose a path'), h('small', {}, o.path ? 'Change' : 'New!'), h('span', {}, o.path ? modText(times(PATHS[sp.role][o.path - 1].mods, formOf(o.lv))) : 'It evolved and can grow in one of two directions.')) : h('div', {}, h('b', {}, 'Path'), h('small', {}, 'Level 15'), h('span', {}, 'At its first evolution you choose the direction it grows in.'))),
    bondBox(app, id), wishRow(app, id)),
    h('div', { class: 'col' }, h('h3', {}, 'Moves'), h('div', { class: 'moveslist' }, ...[0, 1, 3, 2].map((i) => {
      const now = movesOf(o.lv, id, o.kit)[i], other = o.kit[i] && o.lv >= LEARN[i] ? sp.moves[i] : ALT[id][i], open = o.lv >= LEARN[i];
      const about = (m: Move): string => `${m.pow ? `${pct(m.pow)} attack` : ''}${m.pow && moveText(m) ? ', ' : ''}${moveText(m)}`;
      return h('div', { class: 'mv' }, h('b', {}, now.name), h('small', {}, i === 2 ? 'Ultimate' : `${i === 1 && !now.pow ? 'Support' : KIND[i]}, ${now.cost} focus`), h('span', {}, about(now)),
        open ? h('button', { class: 'swap', onclick: () => { if (s.run) { app.snd.deny(); toast('Not during a Descent'); return; } A.swapMove(s, id, i); app.snd.buy(); app.refresh(); creatureSheet(app, id); } }, icon('repeat'), h('span', {}, h('b', {}, other.name), `${other.cost !== now.cost && i !== 2 ? `${other.cost} focus, ` : ''}${about(other)}`)) : h('small', { class: 'learn' }, icon('lock'), `Learns ${other.name} at level ${LEARN[i]}`));
    }))),
    h('div', { class: 'col worn' }, h('div', { class: 'wear' }, ...worn.map((c) => h('button', { class: 'charm', style: `--c:${c ? RARITY[CHARM[c].rarity].color : '#7d6a86'}`, onclick: () => pickCharm(app, id) }, icon(c ? CHARM[c].icon : 'plus'), h('b', {}, c ? CHARM[c].name : 'Add a charm'), c ? h('small', {}, modText(charmMods(c, s.charms[c].lv))) : null)))),
    h('button', { class: 'btn ghost', onclick: () => { app.closeModal(); app.join(id); } }, s.team.includes(id) ? 'Take off team' : 'Add to team'), close));
}
/** With so many kinds around, you may name the one you hope for. */
function wishRow(app: App, id: string): HTMLElement {
  const s = app.s, on = s.wish === id, r = RARITY[SP[id].rarity].name;
  if (!A.canCome(s, id)) return h('p', { class: 'note' }, `Rifts can bring this one once you reach ${REGIONS.find((q) => q.id === HOME_OF[id])!.name}.`);
  return h('button', { class: `wishrow ${on ? 'on' : ''}`, 'aria-pressed': String(on), onclick: () => { A.setWish(s, on ? null : id); app.snd.buy(); app.refresh(); app.persist(); creatureSheet(app, id); } }, icon('wand-sparkles'), h('span', {}, h('b', {}, on ? 'This is your wish' : 'Wish for this one'), h('small', {}, `Half of every ${r} you get from the rift will be this one. One wish at a time.`)));
}
/** Fights together bring memories back. */
function bondBox(app: App, id: string): HTMLElement {
  const s = app.s, o = s.owned[id], ready = A.memoryReady(s, id), need = BOND[Math.min(2, o.mem)];
  return h('div', { class: 'bondbox' }, h('div', { class: 'line' }, h('span', {}, 'Bond'), h('small', {}, o.mem < 3 ? `${Math.min(o.bond, need)} of ${need} fights together` : 'It remembers everything')),
    h('div', { class: 'mems' }, ...BOND.map((_, k) => k < o.mem ? h('button', { class: 'on', 'aria-label': `Read memory ${k + 1}`, onclick: () => memorySheet(app, id, k) }, icon('heart')) : k === o.mem && ready ? h('button', { class: 'hot', onclick: () => { const n = A.remember(s, id); app.refresh(); if (n >= 0) memorySheet(app, id, n, true); } }, icon('heart'), 'It wants to tell you something') : h('span', { 'aria-hidden': 'true' }, icon('heart')))),
    h('small', {}, o.mem ? `+${pct(o.mem * BOND_BONUS)} damage and health from ${o.mem === 1 ? 'its memory' : 'its memories'}` : `Each memory gives +${pct(BOND_BONUS)} damage and health.`));
}
const times = (m: Mods, k: number): Mods => Object.fromEntries((Object.keys(m) as Mod[]).map((x) => [x, m[x]! * k]));
/** Two directions to grow in. */
export function pathSheet(app: App, id: string): void {
  const s = app.s, sp = SP[id], o = s.owned[id], cost = A.pathCost(s, id), f = formOf(o.lv);
  app.openModal(app.sheet('paths', h('h2', {}, `${sp.name} can grow two ways`), h('p', { class: 'note' }, cost ? `Changing path costs ${fmt(cost)} essence.` : 'The second evolution makes this twice as strong. You can change your mind later.'),
    h('div', { class: 'pathpick' }, ...PATHS[sp.role].map((p, i) => h('button', { class: o.path === i + 1 ? 'on' : '', onclick: () => {
      if (o.path === i + 1) return creatureSheet(app, id);
      if (s.run) { app.snd.deny(); toast('Not during a Descent'); return; }
      if (!A.choosePath(s, id, (i + 1) as 1 | 2)) { app.snd.deny(); toast('Not enough essence'); return; }
      app.snd.fanfare(true);
      toast(`${sp.name} is now a ${p.name}`, 'gold');
      app.refresh();
      app.closeModal();
    } }, sprite(still(id, f, o.shiny ? 'gild' : i ? 'alt' : 'own')), h('b', {}, p.name), h('span', {}, p.text), h('small', {}, modText(times(p.mods, f)))))),
    h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, o.path ? 'Keep it' : 'Decide later')));
}
/** A stray that came along. */
export function boundSheet(app: App, p: A.Pull, how = 'follows you home'): void {
  const r = RARITY[p.rarity], sp = SP[p.id], free = p.isNew && app.s.team.length < app.st.slots && !app.s.run;
  app.snd.fanfare(true);
  app.openModal(h('div', { class: 'modal rift', role: 'dialog', 'aria-modal': 'true', style: `--c:${r.color}` }, h('div', { class: 'pulls' }, h('div', { class: 'pull hot', style: `--c:${r.color}` }, h('div', { class: 'rays' }), sprite(still(p.id, 0, p.shiny ? 'gild' : 'own')), h('b', {}, `${sp.name} ${how}`), h('small', {}, `${p.shiny ? 'Gilded ' : ''}${r.name}`), h('p', {}, sp.lore), h('em', { class: p.isNew ? 'new' : '' }, p.isNew ? 'New!' : copyText(app, p.id)))),
    h('div', { class: 'two' }, free ? h('button', { class: 'btn ghost', onclick: () => { app.closeModal(); app.later(() => app.join(p.id)); } }, 'Add to team') : null, h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Continue'))));
  afterPull(app, [p]);
}
function pickCharm(app: App, id: string): void {
  const s = app.s, mine = CHARMS.filter((c) => s.charms[c.id]);
  if (!mine.length) { app.snd.deny(); toast('Elites, bosses and expeditions drop charms'); return; }
  app.openModal(app.sheet('', h('h2', {}, `Charm for ${SP[id].name}`), h('div', { class: 'charms one' }, ...mine.map((c) => {
    const on = Object.keys(s.owned).find((k) => s.owned[k].charms.includes(c.id));
    return h('button', { class: `charm ${on === id ? 'on' : ''}`, style: `--c:${RARITY[c.rarity].color}`, onclick: () => { if (A.wear(s, id, c.id)) { app.snd.buy(); app.refresh(); } else { app.snd.deny(); toast('Not during a Descent'); } creatureSheet(app, id); } }, icon(c.icon), h('b', {}, c.name), h('small', {}, modText(charmMods(c.id, s.charms[c.id].lv))), on ? face(app, on, 'mini') : null);
  })), h('button', { class: 'btn ghost', 'data-go': true, onclick: () => creatureSheet(app, id) }, 'Back')));
}
function charmSheet(app: App, id: string): void {
  const s = app.s, c = CHARM[id], o = s.charms[id], cost = A.charmCost(s, id), cap = Math.min(MAX_BUILD, levelOf(s, 'forge')), can = o.lv < cap;
  app.openModal(app.sheet('', h('div', { class: 'bigcharm', style: `--c:${RARITY[c.rarity].color}` }, icon(c.icon)), h('h2', {}, c.name), h('p', { class: 'rar', style: `--c:${RARITY[c.rarity].color}` }, `${RARITY[c.rarity].name}, level ${o.lv}`),
    h('p', {}, modText(charmMods(id, o.lv))), o.lv < MAX_BUILD ? h('p', { class: 'note' }, `Next level: ${modText(charmMods(id, o.lv + 1))}`) : null,
    h('p', { class: 'note' }, cap ? (can ? `Costs ${fmt(cost.stone)} stone${cost.copies ? ` and ${cost.copies} spare cop${cost.copies > 1 ? 'ies' : 'y'} (you have ${o.n})` : ''}.` : o.lv >= MAX_BUILD ? 'Fully improved.' : 'Raise the Ward Forge to go further.') : 'Build a Ward Forge to improve charms.'),
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close'), h('button', { class: `btn ${can ? '' : 'ghost'}`, onclick: () => { if (A.upCharm(s, id)) { app.snd.fanfare(); app.refresh(); charmSheet(app, id); } else { app.snd.deny(); toast(can ? 'Not enough stone or copies' : 'The Ward Forge is too small'); } } }, 'Improve'))));
}
const BASICS = [
  'Your turn: pick a creature, then a move. The bubble above a Wraith shows what it will do next.',
  'Tap the button again when the ring lands. The better your timing, the harder the hit.',
  'Blue dots are focus. Moves cost 1 or 2, and every creature gives you 1 each round.',
  'Their turn: tap the sign of their element when the ring lands. A Perfect takes no damage. Only of a heavy blow or a Nova a third still gets through.',
  'You do not have to use everyone. A creature that waits steps in front of the others and takes less than half of a blow.',
  'Perfects, reactions and breaks build Resonance, the bar under the fight. It sinks a little every round, and falls when you miss or lose a creature. Where it stands when you win decides the spoils: up to double.',
  'Auto can gather for you on stages you have won yourself. It earns no stars and no Resonance.',
  'Creatures shrug off half of a blow of their own element, and take 30% more from the element that beats them. So choose who waits.',
];
export function wheel(app: App): void {
  app.snd.tap();
  app.openModal(app.sheet('wheel', h('h2', {}, 'How fights work'), h('ul', { class: 'basics' }, ...BASICS.map((x) => h('li', {}, said(big() || lying() ? x.replace('the bar under the fight', 'the bar in the top left corner') : x)))), h('h2', {}, 'Elements'), h('p', {}, 'Every Wraith fears two elements, shown under its health. Hits it fears do 50% more and remove guard. Hits of its own element do half. Hollow is feared by all, but does no extra damage.'),
    h('div', { class: 'pairs' }, ...WARDS.map((w) => h('div', {}, glyph(FEARS[w]), h('span', {}, 'beats'), glyph(w)))),
    h('h2', {}, 'Reactions'), h('p', {}, 'Each hit leaves a mark of its element. Hit a marked foe with another element to set off a reaction. It also removes 1 guard.'),
    ...(Object.keys(REACTION) as Reaction[]).map((k) => { const r = REACTION[k]; return h('div', { class: 'reaction' }, ...(k === 'collapse' ? [glyph('hollow')] : [glyph(r.pair[0]), glyph(r.pair[1])]), h('b', { class: 'tint', style: `--c:${r.color}` }, r.name), h('span', {}, k === 'collapse' ? `Hollow on any mark. ${r.text}` : r.text)); }),
    h('h2', {}, 'Traits'), h('p', {}, 'Some Wraiths need another answer. Breaking one switches its trait off.'), h('div', { class: 'traits' }, ...(Object.keys(TRAIT) as Trait[]).map((k) => h('div', {}, icon(TRAIT[k].icon), h('b', { class: 'tint', style: `--c:${TRAIT[k].color}` }, TRAIT[k].name), h('span', {}, TRAIT[k].text)))),
    h('h2', {}, 'Bosses'), h('p', {}, 'Every boss has one law of its own. It stands on its card on the map and ' + (big() ? 'at the top of' : 'above your team in') + ' the fight, and it always works. The ones you have met:'), ...(Object.keys(LAW) as Law[]).filter((k) => app.s.seen.includes('l' + k)).map(lawBox),
    h('h2', {}, 'Strays'), h('p', {}, 'A few Wraiths still have their colour. They cannot fall. Break one, or wear it out, and a Bind button appears: three rings, 2 points for a Perfect and 1 for a Good. Rarer strays need more points. You get two tries, and a stray that slips away can be found again at the same stage.'),
    h('h2', {}, 'Building up'), h('div', { class: 'traits' }, ...(Object.keys(FLOW) as (keyof typeof FLOW)[]).map((k) => h('div', {}, icon('zap'), h('b', {}, `${k}: ${FLOW[k].name}`), h('span', {}, FLOW[k].text)))),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Got it')));
}
function oddsSheet(app: App): void {
  const o = A.odds(app.st.mods.luck ?? 0);
  app.openModal(app.sheet('oddsheet', h('h2', {}, 'Rift odds'), ...RARITIES.slice().reverse().map((r) => h('div', { class: 'row' }, h('span', { class: 'tint', style: `--c:${RARITY[r].color}` }, RARITY[r].name), h('b', {}, `${(o[r] * 100).toFixed(o[r] < 0.05 ? 2 : 1)}%`))),
    h('p', {}, `Within every ${PITY} rifts you are sure to get a Legendary or better (Mythic 1 in 25). Any creature has a ${((SHINY_ODDS + (app.st.mods.shiny ?? 0)) * 100).toFixed(1)}% chance to be Gilded, which adds 10% health and damage.`),
    h('p', { class: 'note' }, 'Your first two rifts always bring a new Common and a new Rare, and the third a copy for your team. Commons and Rares come from places you have reached, Epics and better from anywhere. Every creature of one rarity is equally likely, except your wish: when its rarity comes up, half the time it is the one you wished for. Keys come from goals, bosses, sieges, Jory’s dice and time. The same creature again is a copy, and copies become stars. Strays you bind on the road count too. Keys are never sold.'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
function rift(app: App, n: number): void {
  if (app.s.keys < n) {
    app.snd.deny();
    toast(n > 1 ? 'You need 10 keys' : `Next key in ${dur(app.st.keyEvery - app.s.keyT)}`);
    return;
  }
  const got: A.Pull[] = [];
  for (let i = 0; i < n; i++) { const p = A.openRift(app.s, app.st); if (p) got.push(p); }
  app.refresh();
  const top = got.reduce((a, p) => (RARITIES.indexOf(p.rarity) > RARITIES.indexOf(a.rarity) ? p : a));
  app.snd.charge();
  const stage = h('div', { class: 'modal rift', role: 'dialog', 'aria-modal': 'true', style: `--c:${RARITY[top.rarity].color}` }, h('div', { class: 'portal big' }, h('i', {}), h('i', {}), h('i', {})));
  let step = 0;
  const reveal = (): void => {
    if (step) return;
    step = 1;
    clearTimeout(timer);
    app.snd.fanfare(RARITIES.indexOf(top.rarity) >= 2);
    const cards = got.map((p, i) => h('div', { class: `pull ${n > 1 ? 'sm' : ''} ${RARITIES.indexOf(p.rarity) >= 2 ? 'hot' : ''}`, style: `--c:${RARITY[p.rarity].color};animation-delay:${i * 90}ms` }, h('div', { class: 'rays' }), sprite(still(p.id, 0, p.shiny ? 'gild' : 'own')), h('b', {}, SP[p.id].name), h('small', {}, `${p.shiny ? 'Gilded ' : ''}${RARITY[p.rarity].name}`), n > 1 ? null : h('p', {}, `${EL_NAME[SP[p.id].el]} ${SP[p.id].role}. ${ROLE[SP[p.id].role].note}.`), h('em', { class: p.isNew ? 'new' : '' }, p.isNew ? 'New!' : n > 1 ? 'Copy' : copyText(app, p.id))));
    const free = app.s.team.length < app.st.slots ? got.find((p) => p.isNew) : null;
    const extra = free ? h('button', { class: 'btn ghost', onclick: (e: Event) => { e.stopPropagation(); app.closeModal(); app.later(() => app.join(free.id)); } }, 'Add to team') : app.s.keys >= n ? h('button', { class: 'btn ghost', onclick: (e: Event) => { e.stopPropagation(); app.closeModal(); app.later(() => rift(app, n)); } }, n > 1 ? 'Open 10 more' : 'Open another') : null;
    stage.replaceChildren(h('div', { class: `pulls ${n > 1 ? 'many' : ''}` }, ...cards), h('div', { class: 'two' }, extra, h('button', { class: 'btn', 'data-go': true, onclick: (e: Event) => { e.stopPropagation(); app.closeModal(); } }, 'Continue')));
  };
  const timer = window.setTimeout(reveal, 1050);
  stage.addEventListener('click', reveal);
  app.openModal(stage);
  afterPull(app, got);
}

// ---------------------------------------------------------------- skill tree
/** On a big screen all four branches hang side by side, and this says where and how. */
export interface Loom {
  /** Where a skill sits: left and top, for its style. */
  at(n: TreeNode): string;
  /** Put the page together. */
  lay(q: Record<'map' | 'tabs' | 'head' | 'xp' | 'sub' | 'card' | 'every' | 'reset', HTMLElement>): HTMLElement[];
  /** What goes into the patch of a skill besides its icon. */
  patch(n: TreeNode): HTMLElement[];
  /** Something changed: which skill is picked, and in which branch. */
  drawn(cur: string, br: Ward): void;
}
export function skillsPanel(app: App, loom?: Loom): Panel & { pick(id: string): void; learn(): void } {
  let br: Ward = 'ember', cur = 'f1', sure = false;
  const el = h('div', { class: 'pane skills' });
  const pts = h('b', {}), sub = h('small', {}), lvl = h('span', {}), xp = h('i', {});
  const tabs = h('div', { class: 'branches', role: 'tablist' }), map = h('div', { class: 'map' });
  const name = h('b', {}), desc = h('p', {}), rank = h('small', {}), learn = h('button', { class: 'btn' });
  const card = h('div', { class: 'nodecard' }, h('div', {}, name, desc, rank), learn);
  const reset = h('button', { class: 'link' }, 'Reset all skills for free');
  reset.addEventListener('click', () => {
    if (!sure) { sure = true; setText(reset, said('Tap again to get all your insight back')); return; }
    sure = false;
    setText(reset, 'Reset all skills for free');
    A.respec(app.s);
    app.refresh();
    show();
  });
  const buy = (): boolean => {
    if (!A.buyNode(app.s, cur)) {
      app.snd.deny();
      const n = NODE[cur];
      toast(n.ex && app.s.tree[n.ex] ? `You chose ${NODE[n.ex].name}. Reset your skills to switch.` : !A.nodeOpen(app.s, cur) ? `Needs ${Math.min(3, NODE[n.req!].max)} rank${NODE[n.req!].max > 1 ? 's' : ''} in ${NODE[n.req!].name}` : (app.s.tree[cur] ?? 0) >= n.max ? 'Already complete' : 'You need more insight. Earn stars, warden levels and Library levels.');
      return false;
    }
    app.snd.buy();
    app.refresh();
    const dot = map.querySelector(`[data-id="${cur}"]`) as HTMLElement | null;
    if (dot) burst(dot);
    if (app.s.tree[cur] === NODE[cur].max) app.snd.fanfare(true);
    update();
    return true;
  };
  hold(learn, buy);
  const every = h('div', { class: 'every' });
  const head = h('div', { class: 'bar' }, h('h2', {}, 'Skills'), h('span', { class: 'insight' }, icon('sparkles'), pts)), grown = h('div', { class: 'xp' }, lvl, h('div', { class: 'track' }, xp));
  if (loom) el.append(...loom.lay({ map, tabs, head, xp: grown, sub, card, every, reset }));
  else el.append(map, h('div', { class: 'col' }, head, grown, sub, tabs, card, every, reset));

  let cells: (() => void)[] = [];
  function show(): void {
    cells = [];
    tabs.replaceChildren(...WARDS.map((w) => h('button', { role: 'tab', 'data-w': w, 'aria-selected': String(w === br), class: w === br ? 'sel' : '', style: `--c:${EL_COLOR[w]};--d:${EL_DARK[w]}`, onclick: () => { br = w; cur = TREE.find((n) => n.br === w)!.id; app.snd.tap(); show(); } }, glyph(w), BRANCH[w])));
    const nodes = TREE.filter((n) => n.br === br), shown = loom ? TREE : nodes;
    const X = (n: TreeNode): number => 50 + n.lane * 32, Y = (n: TreeNode): number => (n.ring - 0.5) * 20;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    if (!loom) for (const n of nodes) {
      if (!n.req) continue;
      const q = NODE[n.req], ln = document.createElementNS(NS, 'path');
      ln.setAttribute('d', `M${X(q)} ${Y(q)} C ${X(q)} ${(Y(q) + Y(n)) / 2}, ${X(n)} ${(Y(q) + Y(n)) / 2}, ${X(n)} ${Y(n)}`);
      ln.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(ln);
      cells.push(() => toggle(ln, 'lit', A.nodeOpen(app.s, n.id)));
    }
    map.style.setProperty('--c', EL_COLOR[br]);
    map.style.setProperty('--d', EL_DARK[br]);
    // With room beside the map: what the whole branch does for you, without having to tap everything.
    every.replaceChildren(...nodes.map((n) => {
      const what = h('small', {}), r = h('em', {}), row = h('button', { style: `--c:${EL_COLOR[br]};--d:${EL_DARK[br]}`, onclick: () => { cur = n.id; app.snd.tap(); update(); } }, icon(n.icon), h('span', {}, h('b', {}, n.name), what), r);
      cells.push(() => {
        const k = app.s.tree[n.id] ?? 0;
        setText(r, n.max > 100 ? String(k) : `${k}/${n.max}`);
        setText(what, modText(times(n.mods, Math.max(1, k))));
        toggle(row, 'have', k > 0); toggle(row, 'sel', n.id === cur);
      });
      return row;
    }));
    map.replaceChildren(...(loom ? [] : [svg]), ...shown.map((n) => {
      const r = h('small', {});
      const b = h('button', { class: `node ${n.ex ? 'key stone' : n.max === 1 ? 'key' : ''}`, 'data-id': n.id, 'aria-label': n.name, style: loom ? loom.at(n) : `left:${X(n)}%;top:${Y(n)}%`, onclick: () => { app.snd.tap(); pick(n.id); } }, h('span', {}, icon(n.icon)), r, ...(loom ? loom.patch(n) : []));
      cells.push(() => {
        const k = app.s.tree[n.id] ?? 0;
        setText(r, n.max > 100 ? String(k) : `${k}/${n.max}`);
        toggle(b, 'open', A.nodeOpen(app.s, n.id));
        toggle(b, 'shut', !!(n.ex && app.s.tree[n.ex]));
        toggle(b, 'have', k > 0);
        toggle(b, 'full', k >= n.max);
        toggle(b, 'sel', n.id === cur);
        toggle(b, 'can', A.nodeOpen(app.s, n.id) && !(n.ex && app.s.tree[n.ex]) && k < n.max && A.freeInsight(app.s) >= n.cost);
        b.style.setProperty('--p', String(n.max > 100 ? (k ? 1 : 0) : k / n.max));
      });
      return b;
    }));
    update();
  }
  function pick(id: string): void {
    cur = id;
    if (NODE[id].br !== br) { br = NODE[id].br; show(); } else update();
  }
  function update(): void {
    const s = app.s, n = NODE[cur], k = s.tree[cur] ?? 0;
    for (const f of cells) f();
    loom?.drawn(cur, br);
    const total = TREE.filter((x) => x.max < 100).reduce((a, x) => a + (x.max * x.cost) / (x.ex ? 2 : 1), 0);
    setText(pts, `${A.freeInsight(s)} insight`);
    setText(lvl, `Warden level ${s.lvl}`);
    xp.style.transform = `scaleX(${Math.min(1, s.xp / app.xpNeed())})`;
    setText(sub, `${Math.min(total, A.spentInsight(s))} of ${total} invested. Every warden level gives 1 insight.`);
    setText(name, n.name);
    setText(desc, n.ex ? `${modText(n.mods)}.` : k ? `Now ${modText(times(n.mods, k))}.${k < n.max ? ` Next: ${modText(times(n.mods, k + 1))}.` : ''}` : `${modText(n.mods)}${n.max > 1 ? ' per rank' : ''}.`);
    setText(rank, n.ex ? `Keystone. You can have this or ${NODE[n.ex].name}, not both.` : n.max > 100 ? `Rank ${k}, no limit` : `Rank ${k} of ${n.max}`);
    setText(learn, n.ex && s.tree[n.ex] ? 'Closed' : k >= n.max ? 'Complete' : `Learn (${n.cost})`);
    toggle(learn, 'can', k < n.max && !(n.ex && s.tree[n.ex]) && A.nodeOpen(s, cur) && A.freeInsight(s) >= n.cost);
  }
  return { el, show, update, pick, learn: () => void buy(), reset: () => { br = 'ember'; cur = 'f1'; sure = false; setText(reset, 'Reset all skills for free'); }, badge: () => (TREE.some((n) => (app.s.tree[n.id] ?? 0) < n.max && !(n.ex && app.s.tree[n.ex]) && A.nodeOpen(app.s, n.id) && A.freeInsight(app.s) >= n.cost) ? A.freeInsight(app.s) : 0) };
}

// ---------------------------------------------------------------- the Descent
export function lootRow(l: Partial<A.Loot>): HTMLElement {
  const bit = (ic: HTMLElement, v: number | undefined, name: string): HTMLElement | null => (v && v >= 1 ? h('span', { 'aria-label': name }, ic, h('b', {}, `+${fmt(v < 100 ? Math.round(v) : v)}`), h('small', {}, name === 'keys' && v < 2 ? 'key' : name)) : null);
  return h('div', { class: 'loot' }, bit(h('span', { class: 'gem sm' }), l.essence, 'essence'), bit(icon('tree-pine', 'timber'), l.timber, 'timber'), bit(icon('mountain', 'stone'), l.stone, 'stone'), bit(icon('key', 'key'), l.keys, 'keys'), bit(icon('sparkles', 'ins'), l.insight, 'insight'));
}
/** What Resonance added to a win, and what built it. */
export function spoilsRow(f: Fight): HTMLElement {
  if (f.auto) return h('p', { class: 'note' }, 'Auto gathered this for you. Fight it yourself for stars, and for up to double with Resonance.');
  const t = humTier(f.hum), c = f.counts, bits = ([[c.perfects + c.parries, 'Perfect'], [c.reactions, 'reaction'], [c.breaks, 'break']] as const).filter(([n]) => n > 0).map(([n, w]) => `${n} ${w}${n > 1 ? 's' : ''}`);
  return h('div', { class: `spoils t${t}` }, h('b', {}, `×${HUM.pay[t]}`), h('span', {}, h('strong', {}, t === 3 ? 'Full resonance' : t ? 'Resonance' : 'No Resonance'), h('small', {}, `${bits.join(', ')}${bits.length ? '. ' : ''}${t === 3 ? 'Double spoils!' : `Finish with a fuller bar for ×${HUM.pay[t + 1]}.`}`)));
}
export function deepPanel(app: App, lay?: (top: HTMLElement, rest: HTMLElement[]) => HTMLElement[]): Panel {
  const el = h('div', { class: 'pane deep' });
  let sig = '';
  /** The way down, and what there is to say and do beside it. */
  const page = (top: HTMLElement, ...rest: HTMLElement[]): void => el.replaceChildren(...(lay ? lay(top, rest) : [top, h('div', { class: 'col' }, ...rest)]));
  const signature = (): string => JSON.stringify([app.s.run, app.s.team, app.s.deep, A.deepOpen(app.s)]);
  function show(): void {
    const s = app.s, run = s.run;
    sig = signature();
    const top = h('div', { class: 'well' }, h('h2', {}, 'The Descent'), h('p', {}, run ? `Floor ${run.floor}` : s.deep ? `Deepest floor: ${s.deep}` : 'Nobody has gone down yet.'));
    if (!A.deepOpen(s)) return page(top, h('p', {}, 'Build the Rift Loom in your sanctuary to open the way down. It needs a level 2 Hearth.'));
    if (!run) {
      return page(top, h('p', {}, 'Go down floor by floor. After each one you choose a gift that lasts until you come back up. Wounds stay too, so spend your health with care.'),
        h('ul', { class: 'facts' }, h('li', {}, 'New depths give rift keys and insight.'), h('li', {}, 'You keep all rewards, even when you fall.'), h('li', {}, 'Your team is fixed until you return.')),
        h('button', { class: 'btn wide can', onclick: () => { if (A.enterDeep(s, app.st)) { app.snd.surge(); app.tell('deep'); app.refresh(); show(); } } }, 'Go down'));
    }
    const boons = h('div', { class: 'boonlist' }, ...[...new Set(run.boons)].map((b) => h('span', {}, `${BOON[b].name}${run.boons.filter((x) => x === b).length > 1 ? ` ×${run.boons.filter((x) => x === b).length}` : ''}`)));
    if (run.offer.length) {
      return page(top, h('h2', {}, 'Choose a gift'), h('div', { class: 'offer3' }, ...run.offer.map((b) => h('button', { class: `boon ${BOON[b].big ? 'big' : ''}`, onclick: () => { A.takeBoon(s, b); app.snd.fanfare(); app.refresh(); show(); } }, h('b', {}, BOON[b].name), h('span', {}, modText(BOON[b].mods))))), ...(run.boons.length ? [h('h3', {}, 'You carry')] : []), boons);
    }
    const foes = deepWaves(run.floor, A.deepLevel(s), Math.floor(run.lv * 977) + s.stats.pulls)[0], l = A.deepLoot(s, app.st);
    page(top, h('div', { class: 'foes' }, ...foes.map((f) => h('div', { class: `foepic r${f.rank}` }, sprite(still(f.sp, f.rank ? 1 : 0, 'wild')), glyph(SP[f.sp].el)))),
      h('p', { class: 'note' }, run.floor % 10 === 0 ? 'Something large is breathing down there.' : run.floor % 5 === 0 ? 'An elite waits here. It guards a great gift.' : `${foes.length} Wraiths wait here.`),
      h('div', { class: 'team small' }, ...s.team.map((id) => h('div', { class: 'slot' }, face(app, id), h('div', { class: 'track hpt' }, h('i', { style: `transform:scaleX(${run.hp[id] ?? 1})` }))))),
      h('button', { class: 'btn wide can', onclick: () => app.fightDeep() }, `Fight floor ${run.floor}`),
      ...(run.boons.length ? [h('h3', {}, 'You carry')] : []), boons,
      h('div', { class: 'cash' }, h('div', {}, h('small', {}, 'Rewards so far'), lootRow(l)), h('button', { class: 'btn can', onclick: () => app.endDeep(false) }, 'Return')));
  }
  return { el, show, update: () => { if (signature() !== sig) show(); }, badge: () => (app.s.run ? 1 : 0) };
}
