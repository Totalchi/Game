import { CHARM, EL_NAME, REGIONS, RARITY, SP, WARDS, nightOf, regionOf } from '../core/data';
import * as R from '../core/roadside';
import { BLESSINGS, BLESS_FIGHTS, WAYS, type WayId } from '../core/ways';
import { STOCK_EVERY } from '../core/roadside';
import { dur, fmt } from '../core/num';
import { hurrySecs } from '../core/actions';
import { h, icon, sprite, toast } from './dom';
import { still } from './creatures';
import { figure } from './portraits';
import { glyph, modText } from './panels';
import { land, seeded } from './world';
import type { App } from './app';

const W = 104, H = 62, pics = new Map<string, HTMLCanvasElement>();
/** A small painting of what waits there, in the light of the region. */
export function wayPic(way: WayId, region: number, sp: string): HTMLCanvasElement {
  const key = `${way}${region}${sp}`;
  let c = pics.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!, l = land(REGIONS[region % 6].id + (region > 5 ? '2' : '')), r = seeded(region * 7 + way.length), ink = '#24132b';
  g.imageSmoothingEnabled = false;
  g.drawImage(l.sky, 0, 0, l.sky.width, l.sky.height, -20, -52, 230, l.sky.height);
  l.layers.forEach((x, k) => g.drawImage(x, -70 - k * 26, -56));
  g.drawImage(l.ground, 40, 0, W, 40, 0, 36, W, 40);
  const shade = (x: number, y: number, w: number): void => { g.fillStyle = 'rgba(20,8,30,.35)'; g.beginPath(); g.ellipse(x, y, w, w * 0.24, 0, 0, 6.3); g.fill(); };
  const box = (x: number, y: number, w: number, hh: number, a: string, b: string): void => { g.fillStyle = ink; g.fillRect(x - 1, y - 1, w + 2, hh + 2); g.fillStyle = a; g.fillRect(x, y, w, hh); g.fillStyle = b; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, hh); };
  const glow = (x: number, y: number, q: number, col: string): void => { const d = g.createRadialGradient(x, y, 1, x, y, q); d.addColorStop(0, col); d.addColorStop(1, 'transparent'); g.fillStyle = d; g.fillRect(0, 0, W, H); };
  const beast = (id: string, form: number, skin: 'wild' | 'own', x: number, y: number, size: number, tilt = 0): void => { const i = still(id, form, skin, size); g.save(); g.translate(x, y); g.rotate(tilt); g.scale(-1, 1); g.drawImage(i, -Math.round(i.width / 2), -i.height + 4); g.restore(); };
  const who = (w: Parameters<typeof figure>[0], x: number, y: number, flip = false): void => { const i = figure(w, 0); shade(x, y, 7); g.save(); g.translate(x, y + 2); if (flip) g.scale(-1, 1); g.drawImage(i, -13, -i.height); g.restore(); };
  if (way === 'wraith') { glow(50, 46, 34, 'rgba(255,240,190,.55)'); shade(52, 55, 18); beast(sp, 0, 'own', 52, 55, 0.62, 0.22); for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#4b7a44' : '#35593a'; g.fillRect(8 + k * 11 + Math.floor(r() * 5), 52 + Math.floor(r() * 5), 2, 6); } }
  if (way === 'trader') { shade(38, 56, 24); box(18, 32, 40, 17, '#8a5230', '#b5743f'); g.fillStyle = ink; g.beginPath(); g.moveTo(14, 32); g.lineTo(20, 14); g.lineTo(56, 14); g.lineTo(62, 32); g.fill(); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#f0e2c4' : '#a5477f'; g.beginPath(); g.moveTo(16 + k * 7.4, 31); g.lineTo(21 + k * 5.7, 15); g.lineTo(26.7 + k * 5.7, 15); g.lineTo(23.4 + k * 7.4, 31); g.fill(); } for (const x of [27, 50]) { g.fillStyle = ink; g.beginPath(); g.arc(x, 51, 7, 0, 6.3); g.fill(); g.fillStyle = '#c58a4c'; g.beginPath(); g.arc(x, 51, 5, 0, 6.3); g.fill(); g.fillStyle = '#5b351f'; g.beginPath(); g.arc(x, 51, 3, 0, 6.3); g.fill(); } g.fillStyle = '#ffd34f'; for (const x of [18, 32, 46, 59]) g.fillRect(x, 33, 3, 4); who('quill', 78, 56); }
  if (way === 'ruin') { shade(52, 56, 26); for (const x of [30, 68]) { box(x, 16, 8, 40, '#8e879c', '#b9b3c6'); g.fillStyle = '#655e75'; for (let k = 0; k < 4; k++) g.fillRect(x + 1 + Math.floor(r() * 4), 22 + k * 8, 3, 1); } box(26, 11, 54, 7, '#8e879c', '#c4bfd0'); box(39, 21, 28, 35, '#3c2a5a', '#5a4186'); glow(53, 38, 22, 'rgba(180,140,255,.55)'); g.fillStyle = '#e8d5ff'; g.beginPath(); g.arc(53, 37, 5, 0, 6.3); g.fill(); g.fillStyle = '#6a4aa8'; g.beginPath(); g.arc(53, 37, 3, 0, 6.3); g.fill(); g.fillStyle = '#4d8a4a'; g.fillRect(27, 12, 9, 3); g.fillRect(29, 15, 2, 8); g.fillRect(72, 13, 6, 2); }
  if (way === 'short') { g.fillStyle = 'rgba(40,6,24,.45)'; g.fillRect(0, 0, W, H); const p = REGIONS[region % 6].pool; for (const [k, x, z] of [[p.length - 1, 74, 0.62], [p.length - 2, 30, 0.6], [p.length - 1, 52, 0.86]] as const) { shade(x, 56, 15); beast(p[k], 1, 'wild', x, 56, z); } glow(52, 34, 46, 'rgba(255,60,60,.22)'); }
  if (way === 'shrine') { shade(52, 56, 20); box(36, 49, 32, 7, '#7d7790', '#a7a1b8'); box(42, 20, 20, 29, '#8e879c', '#c4bfd0'); g.fillStyle = ink; g.beginPath(); g.moveTo(39, 20); g.lineTo(52, 8); g.lineTo(65, 20); g.fill(); g.fillStyle = '#a7a1b8'; g.beginPath(); g.moveTo(42, 19); g.lineTo(52, 10); g.lineTo(62, 19); g.fill(); g.fillStyle = '#ffe58a'; for (let k = 0; k < 8; k++) { const q = [4, 6, 8, 8, 8, 10, 12, 14][k]; g.fillRect(52 - q / 2, 26 + k * 1.5, q, 2); } g.fillRect(50, 40, 4, 3); glow(52, 33, 34, 'rgba(255,225,130,.6)'); for (const x of [37, 65]) { g.fillStyle = '#fff3d0'; g.fillRect(x, 44, 3, 5); g.fillStyle = '#ff9a3c'; g.fillRect(x + 1, 41, 1, 3); } }
  if (way === 'camp') { g.fillStyle = 'rgba(18,8,46,.42)'; g.fillRect(0, 0, W, H); glow(52, 48, 44, 'rgba(255,170,70,.75)'); g.fillStyle = ink; g.fillRect(43, 53, 18, 4); g.fillStyle = '#8a5230'; g.fillRect(44, 54, 16, 2); for (const [col, w, hh] of [['#d8401f', 11, 15], ['#ff8a2a', 8, 11], ['#ffd34f', 5, 7], ['#fff3c4', 2, 3]] as const) { g.fillStyle = col; for (let k = 0; k < hh; k++) { const q = Math.max(1, Math.round(w * (1 - (k / hh) ** 1.6))); g.fillRect(Math.round(52 - q / 2), 53 - k, q, 1); } } who('you', 80, 58, true); g.save(); g.filter = 'brightness(.45)'; who('ilse', 24, 58); g.restore(); }
  pics.set(key, c);
  return c;
}
const pic = (app: App, w: WayId): HTMLCanvasElement => wayPic(w, regionOf(Math.max(1, app.s.best)) + (nightOf(Math.max(1, app.s.best)) % 2) * 6, R.ditchWho(app.s));

/** The signpost on the map: a road that splits, or the way you were on. */
export function forkCard(app: App, redraw: () => void): HTMLElement[] {
  const s = app.s, f = s.fork;
  if (!f) return [];
  const now = R.wayPicked(s);
  if (now) return [h('button', { class: 'post', onclick: () => openWay(app, redraw) }, icon('signpost'), h('span', {}, WAYS[now].name))];
  return [h('button', { class: 'post', onclick: () => { app.snd.tap(); split(app, redraw); } }, icon('signpost'), h('span', {}, 'The road splits'))];
}
/** The choice itself: two pictures, one road each. */
function split(app: App, redraw: () => void): void {
  const s = app.s, f = s.fork;
  if (!f) return;
  app.openModal(app.sheet('split', h('h2', {}, 'The road splits'), h('p', {}, 'You can take one of the two.'), h('div', { class: 'ways' }, ...[f.a, f.b].map((w, i) => h('button', { class: 'way', onclick: () => { R.takeWay(s, i as 0 | 1); app.snd.tap(); app.persist(); redraw(); openWay(app, redraw); } }, sprite(pic(app, w)), h('b', {}, WAYS[w].name), h('small', {}, WAYS[w].text)))), h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Not yet')));
}
function scene(app: App, w: WayId, title: string, text: string, ...kids: (HTMLElement | null)[]): void {
  app.openModal(app.sheet('wayside', sprite(pic(app, w), 'wpic'), h('h2', {}, title), h('p', {}, text), ...kids));
}
export function openWay(app: App, redraw: () => void): void {
  const s = app.s, w = R.wayPicked(s);
  if (!w) return;
  const pick = (name: string, small: string, act: () => void, hot = false): HTMLElement => h('button', { class: `offer ${hot ? 'hot' : ''}`, onclick: act }, h('b', {}, name), h('span', {}, small));
  const later = h('button', { class: 'btn ghost', 'data-go': true, onclick: () => app.closeModal() }, 'Not now');
  const over = (title: string, text: string, gain: string): void => { const keep = pic(app, w); app.refresh(); app.persist(); redraw(); app.openModal(app.sheet('wayside', sprite(keep, 'wpic'), h('h2', {}, title), h('p', {}, text), h('p', { class: 'gain' }, gain), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Continue'))); };
  if (w === 'wraith') {
    const id = R.ditchWho(s), sp = SP[id], cost = R.helpCost(s);
    return scene(app, w, `A hurt ${sp.name}`, R.ditchText(s), h('div', { class: 'offers' },
      pick('Splint and bandage', `Costs ${fmt(cost)} timber. It rests nearby, and you can bind it.`, () => {
        const got = R.help(s);
        if (!got) { app.snd.deny(); toast(`You need ${fmt(cost)} timber`); return; }
        app.snd.fanfare(true);
        over('It leans against your boot', 'Only for a second. Then it remembers it is a terrible monster and limps off to rest.', `${sp.name} waits as a stray at stage ${s.strays[s.strays.length - 1].st}`);
      }, s.timber >= cost),
      pick('Take its light', `${fmt(R.lightWorth(s))} essence, and it is over quickly.`, () => { const v = R.takeLight(s); app.snd.surge(); over('It goes out', 'There was a lot of light in it. More than you thought. You walk on a little faster than before.', `${fmt(v)} essence`); })), later);
  }
  if (w === 'ruin') {
    const q = R.riddle(s);
    return scene(app, w, 'A door without a house', 'It stands alone in the grass, locked. A sign is carved in the middle, and under it four hands to push.', h('div', { class: 'rune' }, glyph(q), h('span', {}, `“I am ${EL_NAME[q]}. Who beats me?”`)),
      h('div', { class: 'hands' }, ...WARDS.map((x) => h('button', { 'aria-label': EL_NAME[x], onclick: () => {
        const a = R.openDoor(s, x);
        if (!a) return;
        if (a.right) { app.snd.fanfare(true); over('It swings open', 'There is nothing behind it but more grass. On the threshold lies something that was waiting for you.', `${CHARM[a.charm!].name} (${RARITY[CHARM[a.charm!].rarity].name}) and 1 insight`); } else { app.snd.miss(); over('It stays shut', 'The door does not look angry, only a little disappointed. Someone dropped coins in the grass.', `${fmt(a.essence)} essence`); }
      } }, glyph(x), EL_NAME[x]))), later);
  }
  if (w === 'short') return scene(app, w, 'The dangerous shortcut', 'Three elites and their company, stronger than anything on this stretch. Nothing is lost if you fail, and you may try again.', h('p', { class: 'gain' }, 'A rift key, a charm and a purse of essence'), h('div', { class: 'two' }, h('button', { class: 'btn ghost', onclick: () => { R.walkOn(s); app.closeModal(); app.persist(); redraw(); toast('You take the long way round'); } }, 'Walk around'), h('button', { class: 'btn', 'data-go': true, onclick: () => { app.closeModal(); app.fightShort(); } }, 'Fight')), h('button', { class: 'link', onclick: () => app.closeModal() }, 'Not now'));
  if (w === 'shrine') return scene(app, w, 'An old shrine', `Three names are still readable. Say one out loud and it walks with you for ${BLESS_FIGHTS} fights.${s.bless ? ` It replaces ${BLESSINGS.find((b) => b.id === s.bless!.id)!.name}.` : ''}`, h('div', { class: 'offers' }, ...R.shrineOffer(s).map((b) => pick(b.name, modText(b.mods), () => { if (R.pray(s, b.id)) { app.snd.fanfare(); over(b.name, b.text, `${modText(b.mods)}, for ${BLESS_FIGHTS} fights`); } }, true))), h('button', { class: 'btn ghost', 'data-go': true, onclick: () => { R.walkOn(s); app.closeModal(); app.persist(); redraw(); } }, 'Say nothing and walk on'));
  if (w === 'camp') { const m = R.meeting(s); return scene(app, w, m.title, m.text, h('div', { class: 'offers' }, ...m.replies.map((a, i) => pick(a.say, a.insight ? `${a.insight} insight` : a.keys ? 'A rift key' : a.bond ? 'Your team grows closer' : `Your builders get ${dur(hurrySecs(s) * (a.rest ?? 0))} ahead`, () => { const got = R.answer(s, i as 0 | 1); if (got) { app.snd.fanfare(); over(m.title, got.then, got.insight ? `${got.insight} insight` : got.keys ? '1 rift key' : got.bond ? `${got.bond} bond for everyone on your team` : `Building work ${dur(hurrySecs(s) * (got.rest ?? 0))} ahead`); } }, true))), later); }
  shopSheet(app, () => { R.walkOn(s); app.persist(); redraw(); });
}
/** Quill's wares, on the road and by the fire. */
export function wares(app: App, redraw: () => void): HTMLElement[] {
  const s = app.s, left = STOCK_EVERY - (s.stats.wins % STOCK_EVERY);
  return [h('p', { class: 'note' }, `New goods after ${left} more win${left > 1 ? 's' : ''}.`), h('div', { class: 'offers' }, ...R.stock(s).map((x, i) => {
    const sold = s.shop.got.includes(i), short = s[x.pay] < x.cost;
    return h('button', { class: `offer ware ${sold ? 'sold' : ''}`, disabled: sold, onclick: () => {
      if (!R.buy(s, app.st, i)) { app.snd.deny(); toast(x.id === 'whistle' && s.strays.length >= 3 ? 'Three strays are already waiting for you' : `Not enough ${x.pay}`); return; }
      app.snd.buy();
      toast(`${x.name}. A pleasure doing business.`, 'gold');
      app.refresh();
      app.persist();
      redraw();
    } }, icon(x.icon), h('b', {}, x.name), h('span', {}, x.text), h('small', { class: short && !sold ? 'short' : '' }, sold ? 'Sold' : fmt(x.cost), sold ? null : x.pay === 'essence' ? h('span', { class: 'gem sm' }) : icon(x.pay === 'timber' ? 'tree-pine' : 'mountain', x.pay)));
  }))];
}
function shopSheet(app: App, done: () => void): void {
  const draw = (): void => scene(app, 'trader', 'Quill’s cart', '“Look with your eyes, pay with your hands. Everything must go. Mostly because the donkey is tired.”', ...wares(app, draw), h('button', { class: 'btn', 'data-go': true, onclick: () => { done(); app.closeModal(); toast('Quill follows you home and sets up by the fire'); } }, 'Wave goodbye'));
  draw();
}
/** What helps you right now, and for how long. */
export function helpers(app: App): string {
  const s = app.s, b = BLESSINGS.find((x) => x.id === s.bless?.id);
  return b ? `${b.name}: ${modText(b.mods)}, ${s.bless!.left} fight${s.bless!.left > 1 ? 's' : ''} left` : '';
}
