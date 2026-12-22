import {
  BRANCH, BUILDINGS, EL_NAME, NODE, PITY, RARITIES, RARITY, REKINDLE_STAGE, RELICS, SP, SPECIES, STAR_COST, TRAIT_TEXT, TREE, WARDS, strongAgainst,
  type Kind, type Node as TreeNode, type Unit, type Ward,
} from '../core/data';
import { baseDps, dawnFor, formOf, milestonesHit, nextMilestone, nextSpike, traitValue } from '../core/calc';
import * as A from '../core/actions';
import { dur, fmt, pct } from '../core/num';
import { h, hold, icon, setText, sprite, toast, toggle } from './dom';
import { frames } from './creatures';
import { building, tierOf } from './world';
import { EL_COLOR, EL_DARK, GLYPH } from './theme';
import type { App } from './app';

export interface Panel {
  el: HTMLElement;
  /** Rebuild lists when the tab opens. */
  show(): void;
  /** Refresh numbers a few times per second. */
  update(): void;
  /** How many useful things are waiting here. */
  badge(): number;
}

const NS = 'http://www.w3.org/2000/svg';
function glyph(el: keyof typeof GLYPH): HTMLElement {
  const s = h('span', { class: 'glyph', title: EL_NAME[el], style: `--c:${EL_COLOR[el]};--d:${EL_DARK[el]}` });
  const v = document.createElementNS(NS, 'svg');
  v.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', GLYPH[el]);
  p.setAttribute('fill-rule', 'evenodd');
  v.append(p);
  s.append(v);
  return s;
}
const stars = (n: number): string => (n ? '★'.repeat(n) : '');

let qty: A.Qty = 1;
/** One buy-amount setting shared by every list. */
function qtyBar(onChange: () => void): HTMLElement {
  const box = h('div', { class: 'qty', role: 'group', 'aria-label': 'Buy amount' });
  const draw = (): void => box.replaceChildren(...([1, 10, 'max'] as A.Qty[]).map((q) => h('button', { class: q === qty ? 'sel' : '', 'aria-pressed': String(q === qty), onclick: () => { qty = q; draw(); onChange(); } }, q === 'max' ? 'Max' : `×${q}`)));
  draw();
  return box;
}
function buyButton(act: () => boolean): { el: HTMLElement; set: (label: string, cost: number, can: boolean) => void } {
  const top = h('span', {}), cost = h('b', {});
  const el = h('button', { class: 'buy' }, top, h('span', { class: 'price' }, h('span', { class: 'gem sm' }), cost));
  hold(el, act);
  return { el, set: (label, c, can) => { setText(top, label); setText(cost, fmt(c)); toggle(el, 'can', can); } };
}

// ---------------------------------------------------------------- creatures and rifts
export function creaturesPanel(app: App): Panel {
  const el = h('div', { class: 'pane' });
  const list = h('div', { class: 'list' });
  const dex = h('div', { class: 'dex' });
  const dexTitle = h('h2', {});
  const bond = h('p', { class: 'note' });
  const slotText = h('span', { class: 'note' });
  const one = h('button', { class: 'btn', onclick: () => rift(app, 1) }, 'Open 1');
  const ten = h('button', { class: 'btn', onclick: () => rift(app, 10) }, 'Open 10');
  const wait = h('small', {});
  const pity = h('small', {});
  const portal = h('div', { class: 'gate' }, h('div', { class: 'portal' }, h('i', {}), h('i', {}), h('i', {})),
    h('div', { class: 'gate-t' }, h('h2', {}, 'The Rift'), wait, pity, h('div', { class: 'two' }, one, ten), h('button', { class: 'link', onclick: () => oddsSheet(app) }, 'See the odds')));
  const bar = h('div', { class: 'bar' }, h('h2', {}, 'Your creatures'), qtyBar(() => update()));
  el.append(portal, bar, slotText, list, dexTitle, bond, dex);

  let rows: (() => void)[] = [];
  let sig = '';
  const strength = (id: string): number => baseDps(app.s, id);
  const signature = (): string => { const s = app.s; return s.team.join() + app.st.slots + Object.keys(s.owned).map((k) => { const o = s.owned[k]; return `${k}${formOf(o.lv)}${o.star}${o.shiny ? 1 : 0}${o.copies}`; }).join(); };

  function show(): void {
    const s = app.s;
    sig = signature();
    rows = [];
    const ids = Object.keys(s.owned).sort((a, b) => Number(s.team.includes(b)) - Number(s.team.includes(a)) || strength(b) - strength(a));
    list.replaceChildren(...ids.map((id) => {
      const sp = SP[id], o = s.owned[id], on = s.team.includes(id);
      const lv = h('b', {}), power = h('span', {}), prog = h('i', {}), next = h('small', {});
      const buy = buyButton(() => { const n = app.level(id, qty); if (n) burst(pic); update(); return n > 0; });
      const pic = h('div', { class: 'pic', style: `--c:${RARITY[sp.rarity].color}` }, sprite(frames(id, formOf(o.lv), o.shiny ? 'gild' : 'own')[0]), glyph(sp.el));
      const join = h('button', { class: `join ${on ? 'on' : ''}`, onclick: () => { if (A.setTeam(s, id, app.st.slots)) { app.snd.tap(); app.refresh(); show(); } else { app.snd.deny(); toast('Your team needs at least one creature'); } } }, on ? 'On team' : 'Add to team');
      const need = STAR_COST[o.star];
      const star = need === undefined ? null : h('button', { class: `star ${o.copies >= need ? 'can' : ''}`, onclick: () => { if (A.starUp(s, id)) { app.snd.fanfare(true); toast(`${sp.name} gained a star: +60% damage`, 'gold'); app.refresh(); show(); } else { app.snd.deny(); toast(`Needs ${need} spare cop${need > 1 ? 'ies' : 'y'} from the Rift`); } } }, icon('star'), `${o.copies}/${need}`);
      rows.push(() => {
        const p = A.levelPlan(s, id, qty);
        setText(lv, `Lv ${o.lv}`);
        setText(power, `${fmt(strength(id) * (app.st.teamDps / Math.max(1e-9, s.team.reduce((a, t) => a + strength(t), 0))))} damage/s`);
        const to = nextSpike(o.lv), from = to === 25 ? 0 : to === 75 ? 25 : to - 50;
        prog.style.transform = `scaleX(${(o.lv - from) / (to - from)})`;
        setText(next, to <= 75 ? `Evolves at ${to}` : `×3 at ${to}`);
        buy.set(`+${p.n} level${p.n > 1 ? 's' : ''}`, p.cost, s.essence >= p.cost);
      });
      return h('article', { class: `row creature ${on ? 'on' : ''}` }, pic,
        h('div', { class: 'info' }, h('div', { class: 'nm' }, h('b', {}, sp.name), h('span', { class: 'stars' }, stars(o.star))), h('div', { class: 'sub' }, lv, power), h('div', { class: 'track' }, prog), h('div', { class: 'sub' }, next, h('small', { class: 'trait' }, TRAIT_TEXT[sp.trait](pct(traitValue(s, id))))), h('div', { class: 'acts' }, join, star)),
        buy.el);
    }));
    dex.replaceChildren(...SPECIES.map((sp) => {
      const o = s.owned[sp.id];
      const c = h('button', { class: `cell ${o ? '' : 'unk'}`, style: `--c:${RARITY[sp.rarity].color}`, 'aria-label': o ? sp.name : `Undiscovered ${RARITY[sp.rarity].name} creature`, onclick: () => lore(app, sp.id) }, sprite(frames(sp.id, o ? formOf(o.lv) : 0, o?.shiny ? 'gild' : 'own')[0]), h('small', {}, o ? sp.name : RARITY[sp.rarity].name));
      return c;
    }));
    update();
  }
  function update(): void {
    const s = app.s, st = app.st;
    if (signature() !== sig) return show();
    for (const f of rows) f();
    setText(slotText, `${s.team.length} of ${st.slots} team places filled.${st.slots < 3 ? ` The next one opens at stage ${s.best < 4 ? 4 : 12}.` : ''}`);
    toggle(one, 'can', s.keys >= 1);
    toggle(ten, 'can', s.keys >= 10);
    setText(wait, s.keys ? `You have ${s.keys} key${s.keys > 1 ? 's' : ''}` : `Next key in ${dur(st.keyEvery - s.keyT)}`);
    setText(pity, `Legendary or better guaranteed within ${PITY - s.pity}`);
    const n = Object.keys(s.owned).length;
    setText(dexTitle, `Collection ${n}/${SPECIES.length}`);
    setText(bond, `Every kind you find strengthens the whole team. Now +${pct(st.bond - 1)} damage and essence.`);
  }
  return { el, show, update, badge: () => app.s.keys + Object.keys(app.s.owned).filter((id) => { const o = app.s.owned[id]; return o.copies >= (STAR_COST[o.star] ?? Infinity); }).length };
}
function burst(at: HTMLElement): void {
  at.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' });
}
function lore(app: App, id: string): void {
  const sp = SP[id], o = app.s.owned[id], r = RARITY[sp.rarity];
  app.snd.tap();
  const weak = strongAgainst(sp.el);
  const known = o ? [0, 1, 2].map((f) => sprite(frames(id, f, o.shiny ? 'gild' : 'own')[0], f <= formOf(o.lv) ? '' : 'dark')) : [sprite(frames(id, 0)[0], 'dark')];
  app.openModal(app.sheet('lore', h('div', { class: 'line3' }, ...known), h('h2', {}, o ? sp.name : 'Not found yet'), h('p', { class: 'rar', style: `--c:${r.color}` }, `${o?.shiny ? 'Gilded ' : ''}${r.name} ${EL_NAME[sp.el]}`),
    o ? h('p', {}, sp.lore) : h('p', {}, 'Open rifts to discover it.'),
    o ? h('p', { class: 'note' }, weak ? `Strong against ${EL_NAME[weak]}. On the team: ${TRAIT_TEXT[sp.trait](pct(traitValue(app.s, id)))}.` : `Strong against everything. On the team: ${TRAIT_TEXT[sp.trait](pct(traitValue(app.s, id)))}.`) : null,
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
function oddsSheet(app: App): void {
  const o = A.odds(app.st.luck);
  app.openModal(app.sheet('odds', h('h2', {}, 'Rift odds'), ...RARITIES.slice().reverse().map((r) => h('div', { class: 'row' }, h('span', { style: `color:${RARITY[r].color}` }, RARITY[r].name), h('b', {}, `${(o[r] * 100).toFixed(o[r] < 0.05 ? 2 : 1)}%`))),
    h('p', {}, `Within every ${PITY} rifts you are sure to get a Legendary or better. Any creature has a ${((0.02 + app.st.shiny) * 100).toFixed(1)}% chance to be Gilded, which adds 50% damage.`),
    h('p', { class: 'note' }, 'Keys come from goals, region bosses and time. They are never sold.'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
function rift(app: App, n: number): void {
  if (app.s.keys < n) {
    app.snd.deny();
    toast(n > 1 ? 'You need 10 keys' : `Next key in ${dur(app.st.keyEvery - app.s.keyT)}`);
    return;
  }
  const got: A.Pull[] = [];
  for (let i = 0; i < n; i++) {
    const p = A.openRift(app.s, app.st);
    if (p) got.push(p);
  }
  app.refresh();
  const top = got.reduce((a, p) => (RARITIES.indexOf(p.rarity) > RARITIES.indexOf(a.rarity) ? p : a));
  const color = RARITY[top.rarity].color;
  app.snd.charge();
  const stage = h('div', { class: 'modal rift', role: 'dialog', 'aria-modal': 'true', style: `--c:${color}` }, h('div', { class: 'portal big' }, h('i', {}), h('i', {}), h('i', {})));
  let step = 0;
  const reveal = (): void => {
    if (step) return;
    step = 1;
    clearTimeout(timer);
    const rank = RARITIES.indexOf(top.rarity);
    app.snd.fanfare(rank >= 2);
    const cards = got.map((p, i) => {
      const r = RARITY[p.rarity];
      return h('div', { class: `pull ${n > 1 ? 'sm' : ''} ${RARITIES.indexOf(p.rarity) >= 2 ? 'hot' : ''}`, style: `--c:${r.color};animation-delay:${i * 90}ms` }, h('div', { class: 'rays' }), sprite(frames(p.id, 0, p.shiny ? 'gild' : 'own')[0]), h('b', {}, SP[p.id].name), h('small', {}, `${p.shiny ? 'Gilded ' : ''}${r.name}`), h('em', { class: p.isNew ? 'new' : '' }, p.isNew ? 'New!' : '+1 copy'));
    });
    const again = app.s.keys >= n ? h('button', { class: 'btn ghost', onclick: (e: Event) => { e.stopPropagation(); app.closeModal(); rift(app, n); } }, n > 1 ? 'Open 10 more' : 'Open another') : null;
    stage.replaceChildren(h('div', { class: `pulls ${n > 1 ? 'many' : ''}` }, ...cards), h('div', { class: 'two' }, again, h('button', { class: 'btn', 'data-go': true, onclick: (e: Event) => { e.stopPropagation(); app.closeModal(); } }, 'Continue')));
  };
  const timer = window.setTimeout(reveal, 1050);
  stage.addEventListener('click', reveal);
  app.openModal(stage);
}

// ---------------------------------------------------------------- sanctuary
export function homePanel(app: App, cv: HTMLCanvasElement): Panel {
  const el = h('div', { class: 'pane home' });
  const total = h('b', {}), off = h('small', {});
  const list = h('div', { class: 'list' });
  el.append(h('div', { class: 'homeview' }, cv, h('div', { class: 'homesum' }, h('span', { class: 'gem' }), total)), h('div', { class: 'bar' }, h('h2', {}, 'Sanctuary'), qtyBar(() => update())), off, list);
  let rows: (() => void)[] = [];
  let sig = '';
  const signature = (): string => BUILDINGS.map((_, i) => `${A.buildingOpen(app.s, i) ? 1 : 0}${tierOf(app.s.build[i])}${app.s.build[i] > 0 ? 1 : 0}`).join();
  function show(): void {
    const s = app.s;
    sig = signature();
    rows = [];
    const out: HTMLElement[] = [];
    let teased = false;
    BUILDINGS.forEach((b, i) => {
      if (!A.buildingOpen(s, i)) {
        if (!teased) out.push(h('article', { class: 'row lockrow' }, icon('lock'), h('span', {}, `Raise the ${BUILDINGS[i - 1].name} to level 5 to uncover the next building.`)));
        teased = true;
        return;
      }
      const lv = h('b', {}), prod = h('span', {}), prog = h('i', {}), next = h('small', {});
      const pic = h('div', { class: `pic build ${s.build[i] ? '' : 'dark'}` }, sprite(building(b.id, tierOf(s.build[i]))[0]));
      const buy = buyButton(() => {
        const was = milestonesHit(s.build[i]);
        const n = app.buyBuild(i, qty);
        if (n) {
          const big = milestonesHit(s.build[i]) > was;
          burst(pic);
          app.cheer(i, big);
          if (big) toast(`${b.name} level ${s.build[i]}: output doubled`, 'gold');
        }
        update();
        return n > 0;
      });
      rows.push(() => {
        const p = A.buildPlan(s, i, qty, app.st), l = s.build[i], to = nextMilestone(l);
        setText(lv, l ? `Lv ${l}` : b.text);
        const share = app.st.prodTotal > 0 ? app.st.prod[i] / app.st.prodTotal : 0;
        setText(prod, l ? `${fmt(app.st.prod[i])}/s, ${pct(Math.round(share * 100) / 100)} of total` : '');
        const from = [0, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000].filter((m) => m <= l).pop() ?? 0;
        prog.style.transform = `scaleX(${to ? (l - from) / (to - from) : 1})`;
        setText(next, to ? `Doubles at ${to}` : 'Fully grown');
        buy.set(l ? `+${p.n} level${p.n > 1 ? 's' : ''}` : 'Build', p.cost, s.essence >= p.cost);
      });
      out.push(h('article', { class: 'row' }, pic, h('div', { class: 'info' }, h('div', { class: 'nm' }, h('b', {}, b.name)), h('div', { class: 'sub' }, lv, prod), h('div', { class: 'track' }, prog), h('div', { class: 'sub' }, next)), buy.el));
    });
    list.replaceChildren(...out);
    update();
  }
  function update(): void {
    if (signature() !== sig) return show();
    for (const f of rows) f();
    setText(total, `${fmt(app.st.prodTotal)} per second`);
    setText(off, `Keeps earning for up to ${dur(app.st.offCap)} while you are away, at ${pct(app.st.offEff)}. Each doubling also gives your team +5% damage.`);
  }
  return { el, show, update, badge: () => (BUILDINGS.some((_, i) => A.buildingOpen(app.s, i) && app.s.essence >= A.buildPlan(app.s, i, 1, app.st).cost) ? 1 : 0) };
}

// ---------------------------------------------------------------- skill tree
const ICON: Partial<Record<Kind, string>> = {
  dmg: 'sword', crit: 'crosshair', critDmg: 'flame', boss: 'skull', bossTime: 'timer', slot: 'users', counter: 'shield', comboCap: 'link', comboPow: 'audio-waveform',
  surge: 'zap', surgeDur: 'waves', surgePow: 'zap', keep: 'heart-handshake', double: 'repeat', essence: 'coins', build: 'house', buildCost: 'tag', offEff: 'moon', offCap: 'hourglass',
  auto: 'paw-print', xp: 'book-open', key: 'key', luck: 'star', shiny: 'sparkles', bond: 'layers', dawn: 'sunrise', start: 'flag',
};
const amount = (v: number, u: Unit): string => (u === 'pct' ? `${v < 0 ? '-' : '+'}${pct(Math.abs(v))}` : u === 'sec' ? `+${v}s` : u === 'hour' ? `+${v}h` : `+${v}`);
const effect = (n: TreeNode, r: number): string => (n.kind === 'buildCost' ? `-${pct(n.per * r)}` : amount(Math.round(n.per * r * 1e4) / 1e4, n.unit));

export function skillsPanel(app: App): Panel {
  let br: Ward = 'ember';
  let cur = 'f1';
  const el = h('div', { class: 'pane skills' });
  const pts = h('b', {}), sub = h('small', {});
  const tabs = h('div', { class: 'branches', role: 'tablist' });
  const map = h('div', { class: 'map' });
  const name = h('b', {}), desc = h('p', {}), rank = h('small', {});
  const learn = h('button', { class: 'btn' });
  const card = h('div', { class: 'nodecard' }, h('div', {}, name, desc, rank), learn);
  const reset = h('button', { class: 'link' }, 'Reset all skills for free');
  let sure = false;
  reset.addEventListener('click', () => {
    if (!sure) {
      sure = true;
      setText(reset, 'Tap again to get all your insight back');
      return;
    }
    sure = false;
    setText(reset, 'Reset all skills for free');
    A.respec(app.s);
    app.refresh();
    show();
  });
  hold(learn, () => {
    if (!A.buyNode(app.s, cur)) {
      app.snd.deny();
      const why = !A.nodeOpen(app.s, cur) ? `Needs ${Math.min(3, NODE[NODE[cur].req!].max)} rank${NODE[NODE[cur].req!].max > 1 ? 's' : ''} in ${NODE[NODE[cur].req!].name}` : (app.s.tree[cur] ?? 0) >= NODE[cur].max ? 'Already complete' : 'You need more insight. Level up your warden or beat new guardians.';
      toast(why);
      return false;
    }
    app.snd.buy();
    app.refresh();
    const dot = map.querySelector(`[data-id="${cur}"]`) as HTMLElement | null;
    if (dot) burst(dot);
    if (app.s.tree[cur] === NODE[cur].max) app.snd.fanfare(true);
    update();
    return true;
  });
  el.append(h('div', { class: 'bar' }, h('h2', {}, 'Skills'), h('span', { class: 'insight' }, icon('sparkles'), pts)), sub, tabs, map, card, reset);

  let cells: (() => void)[] = [];
  function show(): void {
    cells = [];
    tabs.replaceChildren(...WARDS.map((w) => h('button', { role: 'tab', 'aria-selected': String(w === br), class: w === br ? 'sel' : '', style: `--c:${EL_COLOR[w]};--d:${EL_DARK[w]}`, onclick: () => { br = w; cur = TREE.find((n) => n.br === w)!.id; app.snd.tap(); show(); } }, glyph(w), BRANCH[w])));
    const nodes = TREE.filter((n) => n.br === br);
    const X = (n: TreeNode): number => 50 + n.lane * 32, Y = (n: TreeNode): number => (n.ring - 0.5) * 20;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    for (const n of nodes) {
      if (!n.req) continue;
      const q = NODE[n.req];
      const ln = document.createElementNS(NS, 'path');
      ln.setAttribute('d', `M${X(q)} ${Y(q)} C ${X(q)} ${(Y(q) + Y(n)) / 2}, ${X(n)} ${(Y(q) + Y(n)) / 2}, ${X(n)} ${Y(n)}`);
      ln.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(ln);
      cells.push(() => toggle(ln, 'lit', A.nodeOpen(app.s, n.id)));
    }
    map.style.setProperty('--c', EL_COLOR[br]);
    map.style.setProperty('--d', EL_DARK[br]);
    map.replaceChildren(svg, ...nodes.map((n) => {
      const r = h('small', {});
      const b = h('button', { class: `node ${n.max === 1 ? 'key' : ''}`, 'data-id': n.id, 'aria-label': n.name, style: `left:${X(n)}%;top:${Y(n)}%`, onclick: () => { cur = n.id; app.snd.tap(); update(); } }, h('span', {}, ICON[n.kind] ? icon(n.max > 100 ? 'infinity' : ICON[n.kind]!) : glyph(n.br)), r);
      cells.push(() => {
        const k = app.s.tree[n.id] ?? 0;
        setText(r, n.max > 100 ? String(k) : `${k}/${n.max}`);
        toggle(b, 'open', A.nodeOpen(app.s, n.id));
        toggle(b, 'have', k > 0);
        toggle(b, 'full', k >= n.max);
        toggle(b, 'sel', n.id === cur);
        toggle(b, 'can', A.nodeOpen(app.s, n.id) && k < n.max && A.freeInsight(app.s) >= n.cost);
        b.style.setProperty('--p', String(n.max > 100 ? (k ? 1 : 0) : k / n.max));
      });
      return b;
    }));
    update();
  }
  function update(): void {
    const s = app.s, n = NODE[cur], k = s.tree[cur] ?? 0;
    for (const f of cells) f();
    const total = TREE.filter((x) => x.max < 100).reduce((a, x) => a + x.max * x.cost, 0);
    setText(pts, `${A.freeInsight(s)} insight`);
    setText(sub, `${Math.min(total, A.spentInsight(s))} of ${total} invested. Skills stay with you forever.`);
    setText(name, n.name);
    setText(desc, `${n.text}. ${k ? `Now ${effect(n, k)}` : `First rank ${effect(n, 1)}`}${k && k < n.max ? `, next ${effect(n, k + 1)}` : ''}.`);
    setText(rank, n.max > 100 ? `Rank ${k}, no limit` : `Rank ${k} of ${n.max}`);
    const max = k >= n.max;
    setText(learn, max ? 'Complete' : `Learn (${n.cost})`);
    toggle(learn, 'can', !max && A.nodeOpen(s, cur) && A.freeInsight(s) >= n.cost);
  }
  return { el, show, update, badge: () => (TREE.some((n) => (app.s.tree[n.id] ?? 0) < n.max && A.nodeOpen(app.s, n.id) && A.freeInsight(app.s) >= n.cost) ? A.freeInsight(app.s) : 0) };
}

// ---------------------------------------------------------------- dawn: start over, stronger
export function dawnPanel(app: App): Panel {
  const el = h('div', { class: 'pane dawn' });
  const gain = h('b', {}), why = h('p', {}), bar = h('i', {}), have = h('b', {});
  const go = h('button', { class: 'btn wide' }, 'Rekindle the world');
  go.addEventListener('click', () => {
    const s = app.s;
    if (s.maxStage < REKINDLE_STAGE) {
      app.snd.deny();
      toast(`Reach stage ${REKINDLE_STAGE} first`);
      return;
    }
    app.openModal(app.sheet('', h('h2', {}, 'Rekindle the world?'), h('p', {}, `You gain ${fmt(dawnFor(s, app.st))} Dawn and begin again at stage ${Math.min(s.best, app.st.startStage)}.`),
      h('div', { class: 'keep' }, h('div', {}, h('h3', {}, 'You keep'), h('p', {}, 'Every creature and its stars, skills, relics, rift keys, warden level')), h('div', {}, h('h3', {}, 'You start over'), h('p', {}, 'Stage, essence, creature levels, buildings'))),
      h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Not yet'), h('button', { class: 'btn', onclick: () => { app.closeModal(); app.rekindle(); } }, 'Rekindle'))));
  });
  const list = h('div', { class: 'list' });
  el.append(h('div', { class: 'sun' }, h('div', { class: 'orb' }), h('div', {}, h('small', {}, 'Rekindling now gives'), gain, h('small', {}, 'Dawn'))), why, h('div', { class: 'track' }, bar), go, h('div', { class: 'bar' }, h('h2', {}, 'Relics'), h('span', { class: 'insight' }, icon('sunrise'), have)), h('small', {}, 'Bought with Dawn. Permanent, with no level limit.'), list);
  let rows: (() => void)[] = [];
  function show(): void {
    rows = [];
    list.replaceChildren(...RELICS.map((r) => {
      const eff = h('span', {}), lv = h('b', {}), cost = h('b', {});
      const buy = h('button', { class: 'buy' }, h('span', {}, 'Improve'), h('span', { class: 'price' }, icon('sunrise'), cost));
      const pic = h('div', { class: 'pic relic' }, icon(ICON[r.kind] ?? 'star'));
      hold(buy, () => {
        if (!A.buyRelic(app.s, r.id)) {
          app.snd.deny();
          return false;
        }
        app.snd.buy();
        burst(pic);
        app.refresh();
        update();
        return true;
      });
      rows.push(() => {
        const k = app.s.relics[r.id] ?? 0, c = A.relicCost(app.s, r.id);
        setText(lv, k ? `Lv ${k}` : 'Not owned');
        setText(eff, `${r.text} ${amount(Math.round(r.per * Math.max(1, k) * 100) / 100, r.unit)}`);
        setText(cost, fmt(c));
        toggle(buy, 'can', app.s.dawn >= c);
      });
      return h('article', { class: 'row' }, pic, h('div', { class: 'info' }, h('div', { class: 'nm' }, h('b', {}, r.name)), h('div', { class: 'sub' }, lv), h('div', { class: 'sub' }, eff)), buy);
    }));
    update();
  }
  function update(): void {
    const s = app.s, d = dawnFor(s, app.st), ok = s.maxStage >= REKINDLE_STAGE;
    setText(gain, fmt(d));
    setText(have, `${fmt(s.dawn)} Dawn`);
    setText(why, ok ? 'Let the fire go out and light it again. Dawn buys relics that make every new run faster.' : `Reach stage ${REKINDLE_STAGE} to rekindle. You are at ${s.maxStage}.`);
    bar.style.transform = `scaleX(${Math.min(1, s.maxStage / REKINDLE_STAGE)})`;
    toggle(go, 'can', ok);
    for (const f of rows) f();
  }
  return { el, show, update, badge: () => (RELICS.some((r) => app.s.dawn >= A.relicCost(app.s, r.id)) || (app.s.stats.rekindles === 0 && app.s.maxStage >= REKINDLE_STAGE) ? 1 : 0) };
}
