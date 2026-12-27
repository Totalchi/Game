import * as A from '../../core/actions';
import { BRANCH, NODE, SP, TREE, WARDS, type Node as TreeNode } from '../../core/data';
import type { Ward } from '../../core/data';
import { formOf, skinOf } from '../../core/calc';
import { FOOT, still } from '../creatures';
import { h, icon, setText, toggle } from '../dom';
import { big as wide1, lying } from '../gear';
import { modText, skillsPanel, type Panel } from '../panels';
import { hex, mix, type RGB } from '../pixel';
import { figure } from '../portraits';
import { seeded } from '../world';
import type { App } from '../app';
import { bayer } from './arena';
import { sheet } from './sheet';
import { PX, SIGN, TONE } from './skin';

/** The cloth of the four banners: lit, plain, in a fold, and in the shade. */
const CLOTH: Record<Ward, [string, string, string, string]> = {
  ember: ['#c9603f', '#a93f30', '#7f2b2b', '#561d25'], tide: ['#4490bf', '#2e6c9b', '#214f7b', '#173759'],
  bloom: ['#6aa852', '#4b8746', '#33683c', '#224a31'], storm: ['#dba63c', '#b98327', '#8d5e1c', '#5f3c16'],
};
const WARM = hex('#ffb457'), R = 24;
type State = 'far' | 'shut' | 'open' | 'have' | 'full';
type Shape = 'round' | 'key' | 'stone';
const shapeOf = (n: TreeNode): Shape => (n.ex ? 'stone' : n.max === 1 ? 'key' : 'round');

const kept = new Map<string, HTMLCanvasElement>();
/** The patch a skill is sewn on: linen when you can reach it, its own colour once you know it, with a rim of gold as far as you have come. */
function patch(br: Ward, shape: Shape, state: State, part: number, can: boolean): HTMLCanvasElement {
  const p = Math.round(part * 20) / 20, key = `${br}${shape}${state}${p}${can}`;
  let c = kept.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = R; c.height = R;
  const g = c.getContext('2d')!, m = (R - 1) / 2, [a, b, lo, deep] = SIGN[br], cloth = CLOTH[br], dim = state === 'far' || state === 'shut';
  const far = (x: number, y: number): number => { const X = Math.abs(x), Y = Math.abs(y); return shape === 'round' ? Math.hypot(X, Y) : shape === 'key' ? Math.max(X, Y, (X + Y) * 0.76) * 1.04 : Math.max(X, Y, (X + Y) * 0.62) * 1.04; };
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const X = x - m, Y = y - m, d = far(X, Y); let q = '';
    if (d > 11.7) continue;
    if (d > 10.7) q = can ? '#ffe99c' : '';
    else if (d > 9.7) q = dim ? cloth[3] : TONE.ink;
    else if (d > 7.3) {
      const on = !dim && ((Math.atan2(X, -Y) / 6.28318 + 1) % 1) < p - 0.001;
      q = on ? (d > 8.6 ? (Y < 0 ? '#ffe99c' : '#e59a1f') : Y < 0 ? '#ffbe3a' : '#c8761a') : dim ? cloth[2] : d > 8.6 ? TONE.oak2 : TONE.oak1;
    } else if (d > 6.7) q = dim ? cloth[3] : TONE.ink;
    else q = dim ? mix3(cloth[2], cloth[3], 0.35) : state === 'open' ? (Y < -4 ? '#fbf0d0' : Y > 4 ? '#d8b87c' : '#efdcae') : Y < -4 ? '#fffaf0' : Y > 4 ? mix3(a, b, 0.55) : mix3(a, '#fff6e2', state === 'full' ? 0.1 : 0.35);
    if (shape !== 'round' && !dim && d > 7.3 && d <= 9.7 && Math.abs(Math.abs(X) - Math.abs(Y)) < 1.2) q = state === 'full' ? '#fffaf0' : shape === 'stone' ? TONE.stone1 : '#d39a5c';
    if (!q) continue;
    g.fillStyle = q; g.fillRect(x, y, 1, 1);
  }
  // A patch is sewn on: a stitch here and there over its edge.
  if (!dim) { g.fillStyle = state === 'open' ? '#a56a3c' : lo; for (const [x, y] of [[4, 4], [R - 5, 4], [4, R - 5], [R - 5, R - 5]]) if (shape === 'round') g.fillRect(x, y, 1, 1); g.fillStyle = deep; }
  kept.set(key, c);
  return c;
}
const mix3 = (p: string, q: string, k: number): string => { const v = mix(hex(p), hex(q), k); return `rgb(${v.map(Math.round).join(',')})`; };

/** Where everything hangs, in dots. */
interface Room { W: number; H: number; free: number; top: number; tip: number; foot: number; bars: { w: Ward; x: number; wide: number; open: boolean }[]; lane: number; first: number; pitch: number }

/** Learning: four banners in the hall of the sanctuary, one for each branch, with everything you can learn sewn on. */
export function hallPanel(app: App): Panel {
  const cv = h('canvas', { class: 'landcv', 'aria-hidden': 'true' }), g = cv.getContext('2d')!, book = h('section', { class: 'book' }), page = sheet((room) => 158 / room, book), pic = h('span', { class: 'patchpic' }), all = h('h3', {});
  const patches = new Map<string, HTMLCanvasElement>(), tips = new Map<string, HTMLElement>();
  let room: Room | null = null, back: HTMLCanvasElement | null = null, sewn: HTMLCanvasElement | null = null, now = 'f1', branch: Ward = 'ember', sig = '', size = '', t = 0, wait = 0;
  let motes: { x: number; y: number; v: number; p: number }[] = [], lamps: [number, number][] = [];
  const halls = new Map<string, [HTMLCanvasElement, [number, number][]]>();
  const state = (n: TreeNode): State => { const k = app.s.tree[n.id] ?? 0; return n.ex && app.s.tree[n.ex] ? 'shut' : k >= n.max ? 'full' : k ? 'have' : A.nodeOpen(app.s, n.id) ? 'open' : 'far'; };
  const can = (n: TreeNode): boolean => { const s = state(n); return s !== 'shut' && s !== 'full' && A.nodeOpen(app.s, n.id) && A.freeInsight(app.s) >= n.cost; };
  const part = (n: TreeNode): number => { const k = app.s.tree[n.id] ?? 0; return n.max > 100 ? (k ? 1 : 0) : k / n.max; };
  const spot = (n: TreeNode): [number, number] => { const b = room!.bars.find((x) => x.w === n.br)!; return [b.x + Math.floor(b.wide / 2) + n.lane * room!.lane, room!.first + (n.ring - 1) * room!.pitch]; };

  function measure(): Room {
    const W = Math.ceil(innerWidth / PX), H = Math.ceil(innerHeight / PX), rest = page.rest(), small = !wide1(), flat = small && lying(), from0 = flat ? Math.ceil((document.querySelector('.nav')?.getBoundingClientRect().right ?? 0) / PX) : 0;
    const free = small ? Math.floor(rest.right / PX) : Math.floor((book.getBoundingClientRect().left || innerWidth * 0.72) / PX), foot = small ? (flat ? 1 : H - Math.floor(rest.foot / PX)) : 31, top = small ? Math.ceil(rest.hud / PX) + 6 : 29, tip = H - foot - 4, room = free - from0;
    let gap = 10, wide = Math.floor((room - 12 - 3 * gap) / 4);
    if (wide < 76) { gap = 5; wide = Math.floor((room - 8 - 3 * gap) / 4); }
    const narrow = wide < 62, thin = 27, big = narrow ? Math.min(92, room - 8 - 3 * (thin + gap)) : Math.min(94, wide), whole = narrow ? big + 3 * (thin + gap) : 4 * big + 3 * gap;
    let x = from0 + Math.max(4, Math.floor((room - whole) / 2));
    const bars = WARDS.map((w) => { const open = !narrow || w === branch, q = open ? big : thin, b = { w, x, wide: q, open }; x += q + gap; return b; });
    const lane = Math.min(29, Math.floor((big - R) / 2)), from = top + 15 + 2 + R / 2, to = tip - 3 - R / 2, pitch = Math.min(32, Math.floor((to - from) / 4));
    return { W, H, free, top, tip, foot, bars, lane, first: from + Math.max(0, Math.floor((to - from - pitch * 4) * 0.45)), pitch };
  }
  /** The hall without anything sewn on: stone, beams, boards, and four cloths. */
  function build(r: Room): HTMLCanvasElement {
    const c = document.createElement('canvas'), q = c.getContext('2d')!, im = q.createImageData((c.width = r.W), (c.height = r.H)), d = im.data, rnd = seeded(77), floor = r.H - r.foot - 8;
    const put = (x: number, y: number, v: RGB): void => { const k = (y * r.W + x) * 4; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255; };
    lamps = r.bars.slice(1).map((b, i): [number, number] => [Math.round((r.bars[i].x + r.bars[i].wide + b.x) / 2), r.top + 14]);
    lamps.push([r.bars[3].x + r.bars[3].wide + 6, r.top + 14]);
    const light = (x: number, y: number): number => { let v = 0; for (const [a, b] of lamps) { const p = x - a, q = (y - b) * 0.8; v = Math.max(v, 1 - Math.sqrt(p * p + q * q) / 62); } return v; };
    const STONE = ['#352a3c', '#4a3d4e', '#5a4c5c', '#6a5b69', '#7d6d77'].map(hex), BOARD = ['#2f1c22', '#4d2f2a', '#663f31', '#7b4e39', '#8f5f42'].map(hex);
    const tone = Array.from({ length: 1200 }, () => rnd());
    for (let y = 0; y < r.H; y++) for (let x = 0; x < r.W; x++) {
      const l = Math.max(0, light(x, y)), warm = Math.floor(l * 4 + bayer(x, y) - 0.2);
      if (y < floor) {
        const row = Math.floor(y / 13), sx = x + (row % 2) * 13 + Math.floor(tone[row] * 9), col = Math.floor(sx / 27), v = y % 13, u = sx % 27, z = tone[(row * 37 + col * 11) % 1200];
        let e = v === 12 || u === 26 ? 0 : v === 0 || u === 0 ? 3 : z > 0.72 ? 2 : z < 0.2 ? 1 : 2;
        if (e && tone[(x * 31 + y * 57) % 1200] > 0.965) e -= 1;
        if (y > floor - 5) e = y === floor - 5 || y === floor - 1 ? 0 : 1;
        put(x, y, mix(STONE[Math.max(0, Math.min(4, e + (l > 0.55 ? 1 : 0)))], WARM, Math.max(0, warm) * 0.075));
      } else {
        const row = Math.floor((y - floor) / 7), v = (y - floor) % 7, sx = x + Math.floor(tone[row + 50] * 60), u = sx % 58;
        let e = v === 6 || u === 57 ? 0 : v === 0 ? 3 : 2;
        if (e === 2 && tone[(Math.floor(sx / 7) * 13 + y * 29) % 1200] > 0.8) e = 1;
        if (y === floor) e = 4;
        put(x, y, mix(BOARD[e], WARM, Math.max(0, 0.5 - (y - floor) / 60) * 0.18));
      }
    }
    // The four cloths, with their folds, a hem of gold thread, and a point at the bottom.
    r.bars.forEach((b, i) => {
      const pal = CLOTH[b.w].map(hex), mid = (b.wide - 1) / 2, hem = hex('#e8c877'), hem2 = hex('#a8742c'), deep = b.open ? 17 : 8;
      const end = (u: number): number => r.tip - Math.round((Math.abs(u - mid) / mid) * deep);
      for (let u = 0; u < b.wide; u++) for (let y = r.top; y <= end(u) + 3; y++) {
        const x = b.x + u, e = end(u), side = Math.min(u, b.wide - 1 - u);
        if (x < 0 || x >= r.W || y >= r.H) continue;
        if (y > e) { if (u % 3 !== 2 && y <= e + 3) put(x, y, y === e + 3 ? hem2 : u % 3 ? hem2 : hem); continue; }
        let v = 1.05 + Math.sin(u * 0.33 + i * 2 + Math.sin(y * 0.02 + i) * 0.8) * 0.62 + (y - r.top) / (r.tip - r.top) * 0.55 - Math.max(0, light(x, y)) * 0.9 + (y - r.top < 4 ? 1.3 : 0);
        v += bayer(x, y) - 0.5;
        let col = pal[Math.max(0, Math.min(3, Math.round(v)))];
        if (side === 0 || y === e) col = pal[3]; else if (side === 2 || y === e - 2) col = (u + y) % 5 === 4 ? hem2 : hem;
        put(x, y, col);
      }
      // What it throws on the wall.
      for (let y = r.top + 2; y < end(b.wide - 1) + 5 && y < floor; y++) for (let k = 0; k < 3; k++) { const x = b.x + b.wide + k; if (x < r.W && (k < 2 || (y & 1))) { const o = (y * r.W + x) * 4; d[o] *= 0.62; d[o + 1] *= 0.6; d[o + 2] *= 0.68; } }
    });
    q.putImageData(im, 0, 0);
    // The beam they hang from, and the windows above it.
    const px = (x: number, y: number, w: number, hh: number, col: string): void => { q.fillStyle = col; q.fillRect(x, y, w, hh); };
    q.save(); q.translate(0, r.top - 29);
    for (let x = 16; x < r.W; x += 44) { px(x, 2, 16, 15, TONE.ink); px(x + 1, 3, 14, 13, '#6fb7e0'); px(x + 1, 3, 14, 4, '#a9dcf2'); px(x + 1, 12, 14, 4, '#8fc46a'); px(x + 7, 2, 2, 15, TONE.oak1); px(x + 1, 8, 14, 1, TONE.oak1); px(x, 2, 2, 1, '#4a3d4e'); px(x + 14, 2, 2, 1, '#4a3d4e'); }
    px(0, 20, r.W, 7, TONE.ink); px(0, 21, r.W, 5, TONE.oak3); px(0, 21, r.W, 1, TONE.oak4); px(0, 25, r.W, 1, TONE.oak1); for (let x = 7; x < r.W; x += 23) { px(x, 23, 9, 1, TONE.oak2); }
    q.restore();
    for (const b of r.bars) { px(b.x - 3, r.top - 2, b.wide + 6, 4, TONE.ink); px(b.x - 2, r.top - 1, b.wide + 4, 2, TONE.oak4); px(b.x - 2, r.top, b.wide + 4, 1, TONE.oak2); for (const x of [b.x - 4, b.x + b.wide + 1]) { px(x, r.top - 3, 3, 6, TONE.ink); px(x, r.top - 2, 3, 4, '#ffbe3a'); px(x, r.top - 2, 2, 1, '#ffe99c'); } for (const x of [b.x + 9, b.x + b.wide - 11]) { px(x, r.top - 3, 3, 2, TONE.ink); px(x + 1, r.top - 3, 1, 2, TONE.stone1); } }
    for (const [x, y] of lamps) if (x < r.W && r.bars[1].x - r.bars[0].x - r.bars[0].wide > 8) { px(x, r.top - 3, 1, y - r.top - 3, TONE.ink); px(x - 3, y - 7, 7, 2, TONE.ink); px(x - 3, y - 5, 7, 9, TONE.ink); px(x - 2, y - 4, 5, 7, '#ffcf5e'); px(x - 1, y - 3, 3, 5, '#fff3c4'); px(x - 2, y + 4, 5, 1, TONE.ink); }
    return c;
  }
  /** The threads between them: gold where you came through, dark where you still have to go. */
  function sew(): void {
    const r = room!, c = sewn ?? document.createElement('canvas'), q = c.getContext('2d')!;
    c.width = r.W; c.height = r.H; q.drawImage(back!, 0, 0); sewn = c;
    for (const n of TREE) {
      const b = r.bars.find((x) => x.w === n.br)!;
      if (!b.open || !n.req) continue;
      const [x1, y1] = spot(NODE[n.req]), [x2, y2] = spot(n), lit = (app.s.tree[n.id] ?? 0) > 0, near = A.nodeOpen(app.s, n.id) && state(n) !== 'shut', col = lit ? '#ffe99c' : near ? '#f2e0b5' : CLOTH[n.br][3], way: [number, number][] = [];
      if (x1 !== x2) for (let x = x1; x !== x2; x += Math.sign(x2 - x1)) way.push([x, y1]);
      for (let y = y1; y < y2; y++) way.push([x2, y]);
      way.forEach(([x, y], i) => { if (!near && i % 4 > 1) return; if (near && !lit && i % 5 === 4) return; const side = y === y1 && x !== x2; q.fillStyle = near ? CLOTH[n.br][3] : col; if (near) q.fillRect(side ? x : x + 1, side ? y + 1 : y, 1, 1); q.fillStyle = col; q.fillRect(side ? x : x - 1, side ? y - 1 : y, side ? 1 : 2, side ? 2 : 1); });
    }
    // The sign of the branch, woven into the cloth where nothing else is sewn.
    for (const b of r.bars) if (!b.open) { q.fillStyle = CLOTH[b.w][3]; for (let y = r.top + 40; y < r.tip - 14; y += 4) q.fillRect(b.x + Math.floor(b.wide / 2), y, 1, 2); }
  }
  function dress(): void {
    for (const n of TREE) {
      const c = patches.get(n.id); if (!c) continue;
      const q = c.getContext('2d')!; q.clearRect(0, 0, R, R); q.drawImage(patch(n.br, shapeOf(n), state(n), part(n), can(n)), 0, 0);
    }
  }
  function place(): void {
    room = measure();
    const css = (v: number): string => `${v * PX}px`;
    if (cv.width !== room.W || cv.height !== room.H) { cv.width = room.W; cv.height = room.H; }
    cv.style.width = css(room.W); cv.style.height = css(room.H);
    // Somebody comes back here often: the empty hall is kept, one for each banner that can hang open.
    const key = JSON.stringify(room), had = halls.get(key), was = back;
    if (had) [back, lamps] = had; else { if (halls.size > 3) halls.clear(); back = build(room); halls.set(key, [back, lamps]); }
    motes = Array.from({ length: 18 }, (_, i) => ({ x: ((i * 71) % 100) / 100 * room!.free, y: room!.top + ((i * 37) % 100) / 100 * (room!.tip - room!.top), v: 1.4 + (i % 4) * 0.7, p: i }));
    if (back !== was) sig = '';
  }
  const flat = skillsPanel(app, {
    at: () => '',
    patch: (n) => {
      const c = h('canvas', { class: 'patch', width: R, height: R }), tip = h('small', {});
      patches.set(n.id, c); tips.set(n.id, tip); sig = '';
      return [c, h('span', { class: 'tip' }, h('b', {}, n.name), tip)];
    },
    lay: (q) => {
      q.card.prepend(pic);
      book.append(h('div', { class: 'pagebox' }, h('div', { class: 'leaf' }, q.head, q.sub, q.card, all, q.every), h('div', { class: 'bar purse' }, q.reset)));
      return [h('div', { class: 'loom' }, cv, q.tabs, q.map), page.el];
    },
    drawn: (cur, br) => {
      const moved = br !== branch, s = app.s; now = cur; branch = br;
      if (!flat?.el.isConnected) return;
      const at = `${innerWidth}|${innerHeight}|${window.devicePixelRatio}|${PX}|${wide1() ? 0 : page.rest().hud}`;
      if (at !== size || (moved && room?.bars.some((b) => !b.open)) || !room) { size = at; place(); }
      seat();
      const mark = JSON.stringify([s.tree, A.freeInsight(s)]);
      if (mark !== sig) { sig = mark; sew(); dress(); show(); }
      const n = NODE[cur], big = document.createElement('canvas'); big.width = R; big.height = R; big.getContext('2d')!.drawImage(patch(n.br, shapeOf(n), state(n), part(n), false), 0, 0);
      big.className = 'patch'; pic.replaceChildren(big, icon(n.icon)); toggle(pic, 'dim', state(n) === 'far' || state(n) === 'shut');
      setText(all, `All of ${BRANCH[br]}`);
      for (const n of TREE) { const tip = tips.get(n.id); if (tip) setText(tip, note(n)); }
    },
  });
  /** One line for the note beside the mouse. */
  function note(n: TreeNode): string {
    const s = state(n), k = app.s.tree[n.id] ?? 0, one = modText(n.mods);
    return s === 'shut' ? `Closed: you chose ${NODE[n.ex!].name}` : n.ex ? one : s === 'far' ? `${one}. First ${Math.min(3, NODE[n.req!].max)} rank${NODE[n.req!].max > 1 ? 's' : ''} in ${NODE[n.req!].name}` : s === 'full' ? `${one}${n.max > 1 ? ' per rank' : ''}. Complete` : `${one}${n.max > 1 ? ' per rank' : ''}. ${k ? 'Next rank' : 'Costs'}${k ? ' costs' : ''} ${n.cost} insight`;
  }
  /** Puts the buttons where the picture has their patches. */
  function seat(): void {
    const r = room!, map = flat.el.querySelector('.map') as HTMLElement, tabs = flat.el.querySelector('.branches') as HTMLElement;
    map.querySelectorAll<HTMLElement>('.node').forEach((b) => {
      const n = NODE[b.dataset.id!], bar = r.bars.find((x) => x.w === n.br)!, [x, y] = spot(n);
      b.style.left = `${x * PX}px`; b.style.top = `${y * PX}px`; toggle(b, 'none', !bar.open); toggle(b, 'one', n.max === 1); toggle(b, 'far', state(n) === 'far');
      toggle(b, 'low', n.ring > 3); toggle(b, 'west', x * PX < 130);
    });
    tabs.style.top = `${(r.top + 2) * PX}px`;
    tabs.querySelectorAll<HTMLElement>('button').forEach((b) => { const bar = r.bars.find((x) => x.w === b.dataset.w)!; b.style.left = `${bar.x * PX}px`; b.style.width = `${bar.wide * PX}px`; toggle(b, 'thin', !bar.open); if (!b.title) b.title = `${BRANCH[bar.w]}`; });
  }
  function show(): void { drawAll(); }
  function drawAll(): void {
    if (!room || !sewn) return;
    const r = room;
    g.drawImage(sewn, 0, 0);
    // The light of the lamps, never quite still.
    g.globalCompositeOperation = 'lighter';
    lamps.forEach(([x, y], i) => { const k = 0.5 + 0.5 * Math.sin(t * 5.1 + i * 2.3) * Math.sin(t * 2.3 + i); for (const [q, a] of [[17, 0.05], [11, 0.07], [6, 0.1]] as const) { g.fillStyle = `rgba(255,170,70,${a * (0.7 + k * 0.5)})`; disc(x, y, q + (k > 0.6 ? 1 : 0)); } });
    g.globalCompositeOperation = 'source-over';
    // Your team, and you: having a look at what there is to learn. On a phone the note lies over the floor.
    if (wide1()) mill(r);
    for (const m of motes) { g.fillStyle = Math.sin(t * 1.3 + m.p) > 0.2 ? 'rgba(255,238,190,.75)' : 'rgba(255,214,140,.4)'; g.fillRect(Math.round(m.x + Math.sin(t * 0.5 + m.p) * 4), Math.round(m.y), 1, 1); }
  }
  function mill(r: Room): void {
    const floor = r.H - 6, left = Math.floor((document.querySelector('.nav')?.getBoundingClientRect().left ?? innerWidth * 0.33) / PX) - 8, crowd: [HTMLCanvasElement, number][] = app.s.team.filter((id) => SP[id] && app.s.owned[id]).map((id) => [still(id, formOf(app.s.owned[id].lv), skinOf(app.s.owned[id]), 0.62), FOOT * 0.62]);
    crowd.push([figure('you', 0), 1]);
    const step = Math.min(38, Math.floor((left - 18) / Math.max(1, crowd.length - 1)));
    crowd.forEach(([img, foot], i) => { const x = 22 + i * step, hop = Math.sin(t * 1.7 + i * 1.9) > 0.55 ? 1 : 0; g.fillStyle = 'rgba(30,14,20,.38)'; for (const [w, k] of [[24, 0], [18, 1], [18, -1]]) g.fillRect(x - w / 2, floor + k, w, 1); g.drawImage(img, Math.round(x - img.width / 2), Math.round(floor - img.height + foot + 1 - hop)); });
  }
  function disc(x: number, y: number, q: number): void { for (let k = -q; k <= q; k++) { const w = Math.floor(Math.sqrt(q * q - k * k)); g.fillRect(x - w, y + k, w * 2 + 1, 1); } }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** With the arrow keys from one to the next, and Enter to learn. */
  window.addEventListener('keydown', (ev) => {
    if (!flat.el.isConnected || !room || app.blocked || app.battle.active || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Enter' && (document.activeElement === document.body || (document.activeElement as HTMLElement | null)?.dataset.id === now)) { ev.preventDefault(); flat.learn(); return; }
    const d = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, [number, number]>)[ev.key];
    if (!d) return;
    ev.preventDefault();
    const [x, y] = spot(NODE[now]); let best = '', low = 1e9;
    for (const n of TREE) { if (n.id === now || !room.bars.find((b) => b.w === n.br)!.open) continue; const [a, b] = spot(n), along = (a - x) * d[0] + (b - y) * d[1], off = Math.abs((a - x) * d[1]) + Math.abs((b - y) * d[0]); if (along <= 2) continue; const v = along + off * 2.4; if (v < low) { low = v; best = n.id; } }
    if (best) { app.snd.tap(); flat.pick(best); }
    else if (d[0]) { const to = WARDS[WARDS.indexOf(branch) + d[0]]; if (to) { app.snd.tap(); flat.pick(TREE.find((n) => n.br === to)!.id); } }
  });
  flat.el.classList.add('hall');
  // Twice on a patch learns it at once.
  flat.el.addEventListener('dblclick', (ev) => { const b = (ev.target as HTMLElement).closest<HTMLElement>('.map .node'); if (b?.dataset.id === now) flat.learn(); });
  return {
    ...flat,
    show: () => { size = ''; flat.show(); },
    frame: (dt) => {
      t += calm.matches ? 0 : dt; wait -= dt;
      if (wait > 0) return;
      wait = 1 / 15;
      if (!calm.matches && room) for (const m of motes) { m.y -= m.v / 15; if (m.y < room.top) m.y = room.tip; }
      drawAll();
    },
  };
}
