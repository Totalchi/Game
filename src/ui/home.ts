import { BUILD, BUILDINGS, EL_NAME, MAX_BUILD, SP, TRIPS, type BuildId, type Mods, type Mod } from '../core/data';
import { bankCap, countOf, hearthOf, landCount, levelOf, makeRate, neighbours, plotMult, workerBonus } from '../core/calc';
import * as A from '../core/actions';
import { dur, fmt, pct } from '../core/num';
import { h, icon, said, setText, sprite, toast, toggle } from './dom';
import { building, tierOf } from './world';
import { Yard } from './yard';
import { face, glyph, lootRow, modText, type Panel } from './panels';
import { WHO, type Who } from '../core/data';
import { peopleHere } from '../core/tale';
import { newsOf, waiting } from '../core/folk';
import { TROPHIES } from '../core/book';
import { trophySheet } from './ledger';
import { doing, folkList, visit } from './fireside';
import { goalAt, guided } from '../core/goals';
import { gateOpen } from '../core/gate';
import { abode, callsYou, villagePane } from './village';
import type { App } from './app';

const GOODS = { essence: 'essence', timber: 'timber', stone: 'stone' } as const;
const plus = (v: number): string => `${v >= 0 ? '+' : '−'}${pct(Math.abs(Math.round(v * 100) / 100))}`;

/** How a big screen lays out this page: a land of its own that fills the window, and the rest in a book beside it. */
export interface Plan {
  yard(cv: HTMLCanvasElement, tap: (i: number) => void): Yard;
  /** What comes up when you point at somebody, or at a home. */
  tip(who: Who, home: boolean): HTMLElement;
  /** What the card shows below its first lines while no plot is picked. */
  idle(live: (() => void)[], pick: (i: number) => void): HTMLElement[];
  picked(): void;
  lay(parts: Record<'land' | 'builders' | 'all' | 'card' | 'fire' | 'town' | 'homes' | 'trips', HTMLElement>): Node[];
}
/** The sanctuary: a grid to build on, and one card that tells you everything about the plot you tapped. */
export function homePanel(app: App, plan?: Plan): Panel & { frame(dt: number): void } {
  const homes = plan ? h('div', { class: 'village' }) : undefined, el = h('div', { class: 'pane home' }), town = villagePane(app, homes);
  const cv = h('canvas', { class: 'yard', 'aria-label': 'Your sanctuary' });
  const builders = h('span', { class: 'chipline' }), all = h('button', { class: 'btn', onclick: () => collectAll() }, 'Collect all');
  const card = h('div', { class: 'plotcard' }), trips = h('div', { class: 'tripbox' }), folk = h('div', { class: 'folk' }), fire = h('div', { class: 'byfire' });
  const land = h('div', { class: 'yardbox' }, h('div', { class: 'ground' }, cv, folk));
  if (plan) el.append(...plan.lay({ land, builders, all, card, fire, town: town.el, homes: homes!, trips }));
  else el.append(land, h('div', { class: 'col' }, h('div', { class: 'bar' }, builders, all), card, fire, town.el, trips));
  const yard = plan ? plan.yard(cv, (i) => tap(i)) : new Yard(cv, (i) => tap(i));
  const drawFolk = (): void => folk.replaceChildren(...yard.spots(app.s).map((p) => h('button', { style: `left:${p.x * 100}%;top:${p.y * 100}%`, 'aria-label': `Talk to ${WHO[p.who]}${p.news ? ', something new' : ''}`, onclick: () => visit(app, p.who) }, plan ? plan.tip(p.who, false) : null)), ...(app.s.best >= 10 && !plan ? TROPHIES.map((x, i) => h('button', { class: 'tro', style: `left:${yard.trophyX(i) * 100}%;--y:${yard.trophyY * 100}%`, 'aria-label': `Trophy: ${x.name}`, onclick: () => trophySheet(app, i) })) : []), ...yard.homes(app.s).map((q) => h('button', { class: `hutbtn ${q.back ? 'back' : ''}`, 'data-home': q.who, style: `left:${q.x * 100}%;top:${q.y * 100}%`, 'aria-label': `The home of ${WHO[q.who]}`, onclick: () => abode(app, q.who) }, plan ? plan.tip(q.who, true) : null)), ...(gateOpen(app.s) && !app.practising ? [h('button', { class: 'bowl', style: `--x:${yard.bowl[0] * 100}%;--y:${yard.bowl[1] * 100}%`, 'aria-label': 'The bowl at the gate', onclick: () => { app.snd.tap(); app.atGate(); } })] : []), ...(app.practising ? app.s.base.map((_, i) => { const [x, y, w, t] = yard.plot(i).map((v) => v * 100); return h('i', { class: 'mark', 'data-i': i, style: `left:${x}%;top:${y}%;width:${w}%;height:${t}%` }); }) : []));
  let sig = '', live: (() => void)[] = [];

  function collectAll(): void {
    const got = { essence: 0, timber: 0, stone: 0 };
    app.s.base.forEach((p, i) => { const c = p && A.collect(app.s, app.st, i); if (c) { got[c.kind] += c.v; yard.pop(i, `+${fmt(c.v)}`, '#ffe39a'); } });
    if (got.essence + got.timber + got.stone > 0) app.snd.buy();
    else { app.snd.deny(); toast(app.s.base.some((p) => p && BUILD[p.b].makes && p.bank >= 1) ? 'Your stores are full. Spend something or build a Storehouse.' : 'Nothing to collect yet'); }
    app.refresh();
  }
  function tap(i: number): void {
    const s = app.s;
    if (!A.landOpen(s, i)) { app.snd.deny(); toast('Raise the Hearth to clear this land'); return; }
    if (yard.moving >= 0) {
      if (A.move(s, yard.moving, i)) { app.snd.buy(); yard.pop(i, 'Moved', '#fff'); }
      yard.moving = -1;
      yard.sel = i;
      app.refresh();
      return show();
    }
    const c = A.collect(s, app.st, i);
    if (c) { app.snd.buy(); yard.pop(i, `+${fmt(c.v)}`, '#ffe39a'); app.refresh(); } else app.snd.tap();
    yard.sel = i;
    plan?.picked();
    show();
  }
  /** During the first goals the right plot is already open when you arrive. */
  function lead(): void {
    const s = app.s, g = goalAt(s.goal);
    if (!guided(s) || g.where !== 'home' || !g.b || g.have(s) >= g.need || yard.moving >= 0) return;
    const at = g.do === 'worker' ? s.base.findIndex((p) => p && p.lv > 0 && !p.worker && BUILD[p.b].worker) : s.base.findIndex((p) => p?.b === g.b);
    yard.sel = at >= 0 ? at : g.do === 'build' ? A.bestTile(s, g.b) : -1;
  }
  let led = -1;
  const signature = (): string => { const s = app.s; return JSON.stringify([s.goal, yard.sel, yard.moving, landCount(s), s.base.map((p) => p && [p.b, p.lv, p.left > 0, p.worker]), s.trips.map((t) => [t.id, t.left <= 0]), s.team, Object.keys(s.owned).length, peopleHere(s).map((p) => [p.id, newsOf(s, p.id), doing(app, p.id)]), town.sig()]); };
  const price = (c: { timber: number; stone: number; secs: number }): HTMLElement => {
    const t = h('span', {}, icon('tree-pine', 'timber'), fmt(c.timber)), q = h('span', {}, icon('mountain', 'stone'), fmt(c.stone));
    live.push(() => { toggle(t, 'short', app.s.timber < c.timber); toggle(q, 'short', app.s.stone < c.stone); });
    return h('span', { class: 'costs' }, t, q, h('span', {}, icon('clock'), dur(c.secs)));
  };
  const why: Record<A.Why, string> = { ok: '', land: 'No room here', count: 'You have as many as the Hearth allows', max: 'Fully built', hearth: 'Raise the Hearth first', builder: 'Your builders are busy', goods: 'Not enough timber or stone', busy: 'Still being built' };
  const scale = (m: Mods, k: number): Mods => Object.fromEntries((Object.keys(m) as Mod[]).map((x) => [x, Math.round(m[x]! * k * 1000) / 1000]));

  function effect(i: number, b: BuildId, lv: number): string {
    const s = app.s, d = BUILD[b], p = { b, lv, left: 0, worker: s.base[i]?.b === b ? s.base[i]!.worker : null, bank: 0 };
    if (b === 'hearth') return `Creatures and buildings up to level ${lv * 10} and ${lv}. ${lv >= 4 ? '2 builders.' : ''}`;
    const c = { ...s, base: s.base.map((q, k) => (k === i ? p : q)) }, k = plotMult(c, i, p, app.st.mods.worker ?? 0);
    const out: string[] = [];
    if (d.makes) out.push(`${fmt(makeRate(c, i, p, app.st.mods) * 60)} ${GOODS[d.makes]} per hour`);
    if (Object.keys(d.mods).length) out.push(modText(scale(d.mods, lv * k)));
    if (b === 'store') out.push(`+${pct(0.25 * lv * k)} storage`);
    if (b === 'garden') out.push(`${lv >= 8 ? 3 : lv >= 4 ? 2 : 1} flask${lv >= 4 ? 's' : ''} per fight`);
    if (b === 'forge') out.push(`charms up to level ${lv}${lv >= 5 ? ', 2 charms each' : ''}`);
    if (b === 'tower') out.push(`${1 + Math.floor(lv / 3)} expedition${lv >= 3 ? 's' : ''} at once`);
    return out.join(', ');
  }
  function show(): void {
    const s = app.s;
    if (led !== s.goal) { led = s.goal; lead(); }
    live = [];
    yard.layout(s);
    drawFolk();
    const i = yard.sel, p = i >= 0 ? s.base[i] : null;
    card.dataset.b = p?.b ?? '';
    if (yard.moving >= 0) card.replaceChildren(h('h2', {}, `Move the ${BUILD[s.base[yard.moving]!.b].name}`), h('p', {}, said('Tap a plot. The numbers show what neighbours would add there. Tapping a building swaps them.')), h('button', { class: 'btn', onclick: () => { yard.moving = -1; show(); } }, 'Cancel'));
    else if (p) building_(i);
    else if (i >= 0) options(i);
    else overview();
    toggle(fire, 'none', s.best < 4);
    fire.replaceChildren(h('div', { class: 'bar' }, h('h2', {}, 'By the fire'), h('small', {}, said('Tap someone to talk'))), ...folkList(app));
    town.draw();
    showTrips();
    sig = signature();
    update();
  }
  function overview(): void {
    const s = app.s, busy = s.base.filter((p) => p && p.left > 0);
    card.replaceChildren(h('h2', {}, busy.length ? 'Under construction' : 'Your sanctuary'),
      ...busy.map((p) => { const t = h('b', {}); live.push(() => setText(t, dur(p!.left))); return h('div', { class: 'line' }, h('span', {}, `${BUILD[p!.b].name}, level ${p!.lv + 1}`), t); }),
      h('p', { class: 'note' }, busy.length ? `Every fight you win saves ${dur(A.hurrySecs(s))} of building time.` : said(`Tap an empty plot to build, or a building to raise it. What stands next to what matters: ${plan ? 'a green plus helps, a red minus hurts.' : 'green dots help, red dots hurt.'}`)),
      ...(plan ? plan.idle(live, (i) => { app.snd.tap(); yard.sel = i; show(); }) : []));
  }
  function options(i: number): void {
    const s = app.s, hl = hearthOf(s);
    const want = guided(s) ? goalAt(s.goal).b : undefined;
    const all = BUILDINGS.filter((b) => b.id !== 'hearth' && b.at[countOf(s, b.id)] !== undefined).sort((a, b) => a.at[countOf(s, a.id)] - b.at[countOf(s, b.id)] || Number(b.id === want) - Number(a.id === want));
    // What is far away only shows as a promise.
    const far = all.filter((b) => b.at[countOf(s, b.id)] > hl), list = [...all.filter((b) => !far.includes(b)), ...far.slice(0, 2)];
    card.replaceChildren(h('h2', {}, 'Build here'), ...list.map((b) => {
      const need = b.at[countOf(s, b.id)];
      if (need > hl) return h('div', { class: 'opt locked' }, h('span', { class: 'bpic dark' }, sprite(building(b.id, 0)[0])), h('div', {}, h('b', {}, b.name), h('small', {}, `Opens at Hearth level ${need}`)));
      const here = A.nearFor(s, i, b.id), top = A.nearFor(s, A.bestTile(s, b.id), b.id);
      const btn = h('button', { class: 'opt', 'data-b': b.id, onclick: () => {
        const w = A.canBuild(s, app.st, i, b.id);
        if (!A.build(s, app.st, i, b.id)) { app.snd.deny(); toast(why[w]); return; }
        app.snd.fanfare();
        yard.pop(i, 'Building!', '#ffe39a');
        app.refresh();
        show();
      } }, h('span', { class: 'bpic' }, sprite(building(b.id, 0)[0])), h('div', {}, h('b', {}, b.name), h('small', {}, b.text), price(A.buildCost(b.id, 0, app.st)),
        here || top > 0 ? h('small', { class: here > 0 ? 'good' : here < 0 ? 'bad' : '' }, `Neighbours here ${plus(here)}${top > here ? `, best plot ${plus(top)}` : ''}`) : null));
      live.push(() => toggle(btn, 'can', A.canBuild(s, app.st, i, b.id) === 'ok'));
      return btn;
    }));
  }
  function building_(i: number): void {
    const s = app.s, p = s.base[i]!, d = BUILD[p.b], c = A.buildCost(p.b, p.lv, app.st);
    const top = h('div', { class: 'opt head' }, h('span', { class: 'bpic' }, sprite(building(p.b, tierOf(p.lv))[0])), h('div', {}, h('b', {}, `${d.name}${p.lv ? `, level ${p.lv}` : ''}`), h('small', {}, d.text)));
    const kids: (HTMLElement | null)[] = [top];
    if (p.left > 0) {
      const t = h('b', {}), bar = h('i', {});
      live.push(() => { setText(t, dur(p.left)); bar.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - p.left / Math.max(1, c.secs)))})`; });
      kids.push(h('div', { class: 'line' }, h('span', {}, `Level ${p.lv + 1} ready in`), t), h('div', { class: 'track' }, bar), h('p', { class: 'note' }, `Every fight you win saves ${dur(A.hurrySecs(s))}.`));
    }
    if (p.lv > 0) kids.push(h('p', {}, h('b', {}, 'Now: '), effect(i, p.b, p.lv)));
    if (d.makes && p.lv > 0) { const b = h('small', {}); live.push(() => setText(b, `Holds ${fmt(p.bank)} of ${fmt(bankCap(s, i, p, app.st))}`)); kids.push(b); }
    // Neighbours: what counts already, and what would count.
    const links = neighbours(i).filter((j) => s.base[j]?.lv && d.near[s.base[j]!.b]).map((j) => h('span', { class: d.near[s.base[j]!.b]! > 0 ? 'good' : 'bad' }, `${BUILD[s.base[j]!.b].name} ${plus(d.near[s.base[j]!.b]!)}`));
    const likes = (Object.keys(d.near) as BuildId[]).filter((b) => !neighbours(i).some((j) => s.base[j]?.b === b)).map((b) => h('span', {}, `${BUILD[b].name} ${plus(d.near[b]!)}`));
    if (links.length) kids.push(h('div', { class: 'links' }, h('small', {}, 'Neighbours'), ...links));
    if (likes.length) kids.push(h('div', { class: 'links dim' }, h('small', {}, 'Other neighbours that count'), ...likes));
    if (d.worker && p.lv > 0) {
      const w = p.worker;
      kids.push(h('button', { class: `worker ${w ? 'on' : ''}`, onclick: () => pickWorker(i) }, w ? face(app, w, 'mini') : icon('plus'), h('span', {}, h('b', {}, w ? SP[w].name : 'Put a creature to work'), h('small', {}, w ? `${plus(workerBonus(s, p.b, w, app.st.mods.worker ?? 0))} output` : `${EL_NAME[d.worker]} creatures work best here`)), glyph(d.worker)));
    }
    if (p.lv > 0 && !(p.left > 0)) {
      if (p.lv < MAX_BUILD) {
        const btn = h('button', { class: 'btn wide', onclick: () => {
          const w = A.canUpgrade(s, app.st, i);
          if (!A.upgrade(s, app.st, i)) { app.snd.deny(); toast(why[w]); return; }
          app.snd.fanfare();
          yard.pop(i, 'Building!', '#ffe39a');
          app.refresh();
          show();
        } }, `Raise to level ${p.lv + 1}`);
        live.push(() => toggle(btn, 'can', A.canUpgrade(s, app.st, i) === 'ok'));
        kids.push(h('div', { class: 'nextlv' }, h('p', {}, h('b', {}, 'Next: '), effect(i, p.b, p.lv + 1)), price(c), btn));
      } else kids.push(h('p', { class: 'note' }, 'Fully built.'));
    }
    kids.push(h('button', { class: 'link', onclick: () => { yard.moving = i; app.snd.tap(); show(); cv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 'Move this building (free)'));
    card.replaceChildren(...kids.filter((k): k is HTMLElement => !!k));
  }
  function pickWorker(i: number): void {
    const s = app.s, p = s.base[i]!, ids = Object.keys(s.owned).filter((id) => !['team', 'trip'].includes(A.busyWith(s, id) ?? '')).sort((a, b) => workerBonus(s, p.b, b, 0) - workerBonus(s, p.b, a, 0));
    const set = (id: string | null): void => { A.assign(s, i, id); app.snd.buy(); app.refresh(); app.closeModal(); show(); };
    app.openModal(app.sheet('', h('h2', {}, `Who works at the ${BUILD[p.b].name}?`), ids.length ? h('div', { class: 'choose' }, ...ids.map((id) => h('button', { class: p.worker === id ? 'on' : '', onclick: () => set(id) }, face(app, id), h('b', {}, SP[id].name), h('small', {}, `${plus(workerBonus(s, p.b, id, app.st.mods.worker ?? 0))}${A.busyWith(s, id) === 'work' && p.worker !== id ? ', works elsewhere' : ''}`)))) : h('p', {}, 'Everyone is on the team or travelling. Open rifts to find more creatures.'),
      h('div', { class: 'two' }, p.worker ? h('button', { class: 'btn ghost', onclick: () => set(null) }, 'Nobody') : null, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Close'))));
  }
  function showTrips(): void {
    const s = app.s;
    toggle(trips, 'none', levelOf(s, 'tower') < 1);
    if (levelOf(s, 'tower') < 1) return;
    trips.replaceChildren(h('div', { class: 'bar' }, h('h2', {}, 'Expeditions'), h('small', {}, `${s.trips.length} of ${app.st.tripSlots} away`)),
      ...s.trips.map((t, k) => {
        const left = h('small', {}), b = h('button', { class: 'btn', onclick: () => { const l = A.claimTrip(s, app.st, k); if (l) { app.snd.fanfare(); app.haul(`${SP[t.id].name} is back`, l); app.refresh(); show(); } else { app.snd.deny(); toast(`Back in ${dur(t.left)}`); } } }, 'Welcome back');
        live.push(() => { setText(left, t.left > 0 ? `${TRIPS[t.k].name}, back in ${dur(t.left)}` : 'Waiting at the gate'); toggle(b, 'can', t.left <= 0); });
        return h('div', { class: 'opt head' }, h('span', { class: 'bpic' }, face(app, t.id)), h('div', {}, h('b', {}, SP[t.id].name), left), b);
      }),
      s.trips.length < app.st.tripSlots ? h('button', { class: 'btn wide can', onclick: () => sendTrip() }, 'Send someone out') : h('p', { class: 'note' }, 'Raise the Watchtower to send more at once.'));
  }
  function sendTrip(): void {
    const s = app.s, ids = Object.keys(s.owned).filter((id) => !['team', 'trip'].includes(A.busyWith(s, id) ?? '')).sort((a, b) => s.owned[b].lv - s.owned[a].lv);
    if (!ids.length) { app.snd.deny(); toast('Everyone is on the team or travelling'); return; }
    let id = ids[0], k = 1;
    const draw = (): void => app.openModal(app.sheet('', h('h2', {}, 'Send an expedition'), h('div', { class: 'choose' }, ...ids.map((x) => h('button', { class: x === id ? 'on' : '', onclick: () => { id = x; app.snd.tap(); draw(); } }, face(app, x), h('b', {}, SP[x].name), A.busyWith(s, x) === 'work' ? h('small', {}, 'Stops working') : null))),
      h('div', { class: 'qty big' }, ...TRIPS.map((t, q) => h('button', { class: q === k ? 'sel' : '', onclick: () => { k = q; app.snd.tap(); draw(); } }, `${t.name} ${dur(t.hours * 3600)}`))),
      lootRow(A.tripLoot(s, app.st, id, k)), h('p', { class: 'note' }, `${TRIPS[k].key ? `${pct(TRIPS[k].key)} chance of a rift key, ${pct(TRIPS[k].charm)} of a charm. ` : ''}Ember finds stone, Bloom timber, Tide essence, Storm and Hollow keys and charms.`),
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Cancel'), h('button', { class: 'btn', onclick: () => { if (A.startTrip(s, app.st, id, k)) app.snd.fanfare(); app.refresh(); app.closeModal(); show(); } }, 'Send'))));
    draw();
  }
  function update(): void {
    if (signature() !== sig) return show();
    for (const f of live) f();
    town.tick();
    const free = app.st.builders - A.busyBuilders(app.s);
    setText(builders, `${free} of ${app.st.builders} builder${app.st.builders > 1 ? 's' : ''} free. Stores hold ${fmt(app.st.cap)}.`);
    toggle(all, 'can', app.s.base.some((p) => p && p.bank >= 1));
  }
  return {
    el, show, update, frame: (dt) => yard.frame(dt, app.s, app.st), reset: () => { yard.sel = yard.moving = -1; led = app.s.goal; },
    badge: () => {
      const s = app.s, st = app.st;
      if (waiting(s) + callsYou(app)) return waiting(s) + callsYou(app);
      if (s.trips.some((t) => t.left <= 0) || s.base.some((p, i) => p && BUILD[p.b].makes && p.bank > 5 && p.bank >= bankCap(s, i, p, st) * 0.9)) return 1;
      return A.busyBuilders(s) < st.builders && (s.base.some((p, i) => p && A.canUpgrade(s, st, i) === 'ok') || BUILDINGS.some((b) => { const t = A.bestTile(s, b.id); return t >= 0 && A.canBuild(s, st, t, b.id) === 'ok'; })) ? 1 : 0;
    },
  };
}
