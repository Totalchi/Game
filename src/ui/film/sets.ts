import { formOf, skinOf } from '../../core/calc';
import type { State } from '../../core/state';
import type { Prop as Growth } from '../kit/map';
import { building, themeOf, tierOf } from '../world';
import type { Air } from './foley';
import { ridge, row, way } from './days';
import { TONES, jetty } from './old';
import { boat, river, shore } from './old2';
import { SEA, bell, blob, brambles, heaven, hole, hollow, pane, pen, room, scrawl, sky, skyline, slice, swing, water } from './places';
import { house, put } from './props';
import type { Act, Actor, Item } from './puppet';
import type { Mood } from './scenes';
import { clamp, ease, lerp, line, scatter, type Place, type Pt3, type Stage } from './stage';

/**
 * Where people talk to each other. A film has its own pictures; a conversation only needs a place to stand,
 * and something in it that knows what they are talking about.
 * A place paints what is behind the people, lets them come on, paints what is in front of them, and says where its light comes from.
 */
export interface Fig {
  who: string; as: Actor; x: number; y: number; z: number; act: Act; n?: number; item?: Item | ''; mood?: Mood; flip: boolean;
  /** A Wraith, how much of its colour it has back, and how much of it has gone already. */
  wraith: boolean; rest: number; gone: number;
}
export interface View {
  save: State; land: string; night: boolean; figs: Fig[];
  /** A number that belongs to this conversation, so that no two stand at the same spot along the road. */
  seed: number;
  /** Steps along the road, and how far the conversation has got, 0 to 1. */
  slide: number; q: number;
  has(what: string): boolean;
  /** Seconds since something was asked for in the directions; below zero is not yet. */
  fx(what: string): number;
  /** Everybody who is there, or only those behind something. */
  folk(only?: (f: Fig) => boolean): void;
  /** Everybody who sits down here sooner or later: where. */
  seats: readonly number[];
  /** How many steps there are above the ground people stand on. */
  room: number;
  /** Where nobody will ever stand in this conversation: that is where a lantern goes. */
  free: number;
}
export interface Look { lights?: Pt3[]; dark?: number; col?: string; warm?: number; air?: Air; /** Under a roof there is no weather. */ inside?: boolean; /** What gives light by itself, or what nobody can see by day. */ after?: () => void }

const NIGHT = '#090620';
const mine = (v: View): Look => ({ dark: v.night ? 0.46 : 0, col: NIGHT });
const stars = (s: Stage, v: View, n = 26): (() => void) | undefined => (v.night ? () => s.stars(n) : undefined);
const country = (s: Stage, v: View, o: Place = {}): void => s.set(v.land, { road: 6, slide: v.slide, behind: stars(s, v), ...o });
const behind = (f: Fig): boolean => f.y > 2.5, before = (f: Fig): boolean => f.y <= 2.5;
/** Your grandmother had one hen. It looks for something in the snow, and sometimes it looks up. */
function hen(s: Stage, x: number): void {
  const t = s.calm ? 0 : s.t % 7, down = t > 1.1 && t < 4.4 && Math.floor(t * 3.1) % 2 === 0, at = x + (t > 5 ? Math.min(1, t - 5) * 3 : 0) - (t > 0 && t < 1 ? t * 3 - 3 : t >= 1 ? 0 : 3);
  s.art(down ? 'hen1' : 'hen0', 16, 13, ['#fbf3e2', '#e0492f', '#f2b13c', '#3a2430'], (p) => {
    const [hx, hy] = down ? [4.4, -2.3] : [3.2, -7.8]; p.limb(-0.9, -1.8, -0.9, 0, 0.7, 0.7, 2); p.limb(1, -1.8, 1, 0, 0.7, 0.7, 2); p.poly([[-2.6, -4], [-6, -8.2], [-1.6, -6.6]], 0); p.ell(-0.2, -4.2, 3.8, 2.8, 0); p.limb(1.8, -4.8, hx, hy, 1.7, 1.4, 0); p.ell(hx, hy, 1.7, 1.6, 0);
    p.poly([[hx - 1.1, hy - 1.2], [hx, hy - 3], [hx + 1.1, hy - 1.1]], 1); p.poly(down ? [[hx + 0.8, hy + 0.8], [hx + 1.6, hy + 2.3], [hx + 1.9, hy + 0.2]] : [[hx + 1.3, hy - 0.6], [hx + 3, hy + 0.1], [hx + 1.3, hy + 0.8]], 2); p.ell(hx + 0.6, hy - 0.4, 0.5, 0.5, 3);
  }, at, -1.4);
}
/** What stands along the road in every country. */
const GROW: Record<string, readonly Growth[]> = { cinder: ['ruin', 'bare', 'stump'], reach: ['palm', 'pillar', 'reed', 'palm'], rot: ['cap', 'bush', 'cap', 'stump'], span: ['pine', 'rock', 'pine'], pyre: ['candle', 'spire', 'rock'], hollow: ['shard', 'spire', 'shard'], below: ['pillar', 'candle'], home: ['tree', 'bush', 'tree'] };
function dress(s: Stage, v: View, spots: readonly number[] = [-86, -47, 41, 66]): void {
  const list = GROW[v.land.replace('2', '')] ?? GROW.home;
  spots.map((x, i): [number, number, Growth, number] => { const r = scatter(v.seed + i, 5); return [x + (r - 0.5) * 9, 7.4 + scatter(v.seed + i, 6) * 3.4, list[Math.floor(scatter(v.seed + i, 9) * list.length)], r]; })
    .sort((a, b) => b[1] - a[1]).forEach(([x, y, kind, r]) => s.tree(v.land, kind, x, { z: 1.25 + r * 0.5, v: Math.floor(r * 4), y, flip: r > 0.5 }));
}
/** A light that somebody has put down for as long as the talking lasts. */
const lamp = (s: Stage, x: number, y = -2.4): Pt3 => { put(s, 'ground', x, y, { shade: 4 }); return [x, y + 7, 45 + s.flicker() * 1.6]; };
const seat = (s: Stage, v: View): void => { const [a, b = a] = v.seats, many = v.seats.length > 1 && Math.abs(a - b) > 9; if (a === undefined) return; put(s, many ? 'bench' : 'log', (a + b) / 2, 1.7, { shade: many ? 27 : 15 }); };
/** Where the widest gap is between those who stand in front: that is where a fire goes. */
function gap(v: View): number { const x = v.figs.filter((f) => f.y < 5 && !f.wraith).map((f) => f.x).sort((a, b) => a - b); let best = 0, at = x.length > 1 ? 0 : 6; for (let i = 1; i < x.length; i++) if (x[i] - x[i - 1] > best && x[i - 1] > -26) { best = x[i] - x[i - 1]; at = (x[i] + x[i - 1]) / 2; } return best < 19 && x.length ? x[x.length - 1] + 16 : at; }
const eyesAt = (s: Stage, list: readonly (readonly [number, number])[], col = '#ffe99c'): void => s.eyes(list.map(([x, y]) => [x, y, col] as [number, number, string]));
/** A lamp post in the burned town, with a ladder against it. */
function post(s: Stage, x: number, on: number, ladder: boolean): Pt3[] {
  put(s, on > 0 ? 'lamp' : 'lampout', x, 1, { shade: 5 });
  if (ladder) { const a: [number, number] = [x - 13, 0], b: [number, number] = [x - 2.4, 42], thick = Math.max(1, Math.round(s.k * 0.9)); for (const d of [0, 5]) s.rod([[a[0] + d, a[1]], [b[0] + d * 0.8, b[1]]], '#c9986a', thick); for (let i = 1; i < 11; i++) { const q = i / 11.4; s.rod([[lerp(a[0], b[0], q) + 0.8, lerp(a[1], b[1], q)], [lerp(a[0] + 5, b[0] + 4, q) - 0.6, lerp(a[1], b[1], q)]], '#a9764e', Math.max(1, thick - 1), ''); } }
  return on > 0 ? [[x, 47, 46 * ease(on, 0, 0.5) + s.flicker()]] : [];
}
/** What is left of Candlewick. */
function town(s: Stage, v: View, lit: boolean): Pt3[] {
  const out: Pt3[] = [];
  s.set(v.land, { road: 6, slide: v.slide, open: true, behind: stars(s, v) }); skyline(s, 0, { ruin: true, lit: false, col: v.night ? '#2a2036' : '#6a2c38', z: 0.9, salt: 3 + (v.seed % 5) });
  if (lit) for (const [x, f] of [[-96, 0.5], [-67, 0.5], [-41, 0.5], [-15, 0.5], [12, 0.5], [37, 0.5], [64, 0.5], [91, 0.5]] as const) { put(s, 'lamp', x, s.rim - 1, { z: f }); out.push([x, s.rim - 1 + 23, 13]); }
  for (const [x, y, z, n] of [[-52, 9, 2, 1], [47, 8, 1.8, 2], [-92, 8, 2.1, 0], [84, 8.6, 2, 3]] as const) s.tree(v.land, 'ruin', x + (v.seed % 7) - 3, { z, v: n, y, flip: n > 1 });
  return out;
}
/** A child's drawing of a kite in the air: string, bow and all. */
function kite(s: Stage, hand: [number, number], x: number, y: number, slack: number): void {
  const pts: [number, number][] = []; for (let i = 0; i <= 12; i++) { const q = i / 12; pts.push([lerp(hand[0], x, q), lerp(hand[1], y, q) - Math.sin(q * Math.PI) * slack]); }
  s.rod(pts, '#f6ead2', 1, ''); put(s, 'kite', x, y - 9);
}
const inside = (s: Stage, floor = 7): Look => { room(s, { floor }); return { inside: true }; };

type Set = (s: Stage, v: View) => Look;
export const SETS: Record<string, Set> = {
  // -------------------------------------------------------------- on the road
  road: (s, v) => {
    const dawn = v.has('dawn') ? v.q : 0, look = mine(v), walk = v.has('walk'), you = v.figs.find((f) => f.who === 'you'), l: Pt3[] = [];
    if (v.has('dawn')) country(s, v, { behind: () => { heaven(s, 'dawn', ['#2b3a6c', '#8a6a9a', '#f0a07a', '#ffe2a0'], dawn * 0.9); if (dawn < 0.6) s.stars(20); } }); else country(s, v);
    if (v.land === 'hollow') s.tint('#16061f', 0.4);
    if (!walk) dress(s, v);
    if (v.has('marks')) put(s, 'slab', 0, 4.6);
    if (v.has('wood')) put(s, 'stack', 33, 4, { shade: 17 });
    if (v.has('crack')) { const pts: [number, number][] = [[-9, 3.6], [-5, 1.2], [-1, 2.6], [3, -0.6], [8, 1], [13, -1.8]], beat = Math.max(0, Math.sin(s.bt * Math.PI)); s.rod(pts, beat > 0.6 ? '#ff8fb4' : '#8a2f5a', Math.max(1, Math.round(s.k)), '#1c0828'); l.push([1, 0, 12 + beat * 5]); }
    if (v.has('log')) seat(s, v);
    if (v.has('kite') && you) {
      const go = v.fx('free'), held = v.fx('mine') >= 0, pull = you.act === 'pull', high = Math.min(56, v.room - 12), w = s.calm ? 0 : s.t, hand = s.hand('you', you.x, you.act, { n: 0 }), side = (s.w - s.cx) / s.k + s.camx - 11, x = go >= 0 ? Math.min(24, side) + go * 17 : Math.min(held ? 14 : pull ? 27 : 22, side - 3) + Math.sin(w * 1.1) * (held ? 0.6 : 3), y = go >= 0 ? high + go * 12 : held ? high * 0.62 : high + Math.sin(w * 1.7) * 2.4;
      kite(s, go >= 0 ? [x - 8 - Math.sin(w) * 2, y - 24] : hand, x, y, go >= 0 ? 1 : held ? 12 : pull ? 0 : 4);
    }
    v.folk();
    if (v.night && !walk && !v.figs.some((f) => f.item === 'lantern')) l.push(lamp(s, v.free));
    for (const f of v.figs) if (v.night && f.wraith && f.y > 5) l.push([f.x, f.y + 9, 25]);
    if (v.has('eyes')) look.after = () => eyesAt(s, [[-60, 17], [-23, 19], [4, 20], [17, 16], [47, 19], [61, 15]], '#9fd4ff');
    const beat = v.fx('beat');
    if (beat >= 0) look.after = () => { for (const at of [0.25, 1.15, 2.05]) { const q = (beat - at) / 1.5; if (q > 0 && q < 1) for (const r of [0, 5]) s.ring(8, s.rim + 6, 4 + q * 46 - r, q, '#fff1d2', 1, 0.5); } };
    if (v.has('dawn')) { look.dark = lerp(0.46, 0.04, dawn); look.warm = 0.2; }
    return { ...look, lights: l, air: v.land.startsWith('span') || v.land.startsWith('hollow') ? 'wind' : undefined };
  },
  street: (s, v) => {
    const here = v.land.startsWith('cinder'), dark = v.has('dark'), all = v.has('all'), l = here || all ? town(s, v, all) : [], on = dark ? 0 : v.has('lit') || all || !v.has('light') ? (v.fx('light') >= 0 ? v.fx('light') : v.has('lit') || all ? 9 : -1) : -1, climbs = v.figs.some((f) => f.act === 'climb' || f.y > 12);
    // Elsewhere it is only a road with a lamp beside it.
    if (!here && !all) { country(s, v); dress(s, v, [-84, -44, 58]); }
    if (v.has('lamp')) l.push(...post(s, all ? 33 : 26, on, climbs));
    v.folk();
    if (v.night && !all && !v.figs.some((f) => f.item === 'lantern')) l.push(lamp(s, v.free));
    return { ...mine(v), lights: l, after: on > 0 ? () => s.shine(all ? 33 : 26, 47, 11 + s.flicker(), 0.85 * ease(on, 0, 0.4)) : undefined };
  },
  // -------------------------------------------------------------- at the water
  water: (s, v) => {
    const g = s.g, cols = v.night ? SEA.night : SEA.day, top = s.rim + (s.tall ? 7 : 4), edge = 3.4, big = v.night ? '#16465a' : '#2f8f96';
    country(s, v, { open: true }); g.save(); g.beginPath(); g.rect(0, 0, s.w, s.Y(edge)); g.clip();
    // What still stands above it: the roofs and the pillars of a town that used to be on dry land.
    for (const [x, kind, z, n] of [[-88, 'ruin', 1.5, 0], [-57, 'pillar', 1.3, 1], [-31, 'ruin', 1.7, 2], [9, 'pillar', 1.2, 3], [34, 'ruin', 1.5, 1], [63, 'pillar', 1.4, 0], [94, 'ruin', 1.7, 3]] as const) s.tree(v.land, kind, x + (v.seed % 9) - 4, { z, v: n, y: top - 3.4 });
    water(s, top, cols, { calm: 0.35 }); g.fillStyle = big; for (const x of [-88, -57, -31, 9, 34, 63, 94]) { const X = s.X(x + (v.seed % 9) - 4), w = Math.round((7 + Math.sin(s.t * 1.2 + x)) * s.k); g.fillRect(X - w, s.Y(top) + 1, w * 2, 1); }
    if (v.has('bells')) { for (const [x, y, z] of [[-32, 4.6, 0.12], [-3, 4.2, 0.15], [29, 5, 0.13], [55, 4.4, 0.15], [-62, 4.6, 0.14]]) bell(s, x, y, Math.sin(s.t * 0.9 + x) * 0.14, { z, dim: true }); g.globalAlpha = 0.42; g.fillStyle = cols[1]; g.fillRect(0, s.Y(top) + 1, s.w, s.h); g.globalAlpha = 1; }
    g.restore(); g.fillStyle = v.night ? '#7fc4d0' : '#e4fff4'; for (let x = -4; x < s.w; x += 7) g.fillRect(Math.round(x + Math.sin(s.t * 0.9 + x) * 2), s.Y(edge) + (x % 3 ? 0 : 1), 4 + (x % 3), 1);
    for (const [x, n] of [[-46, 0], [43, 2], [-78, 3], [70, 0]] as const) s.tree(v.land, 'reed', x + (v.seed % 5), { z: 0.8, v: n, y: edge - 1 });
    const l: Pt3[] = [], hush = v.fx('hush'), rest = v.fx('rest'), choir = v.has('choir') ? [-37, -28, -19, -9, 1, 11, 20, 30, 39] : [];
    const up = choir.map((x, i): [number, number, number] => { const go = rest < 0 ? 0 : line(rest, 0.6 + i * 0.42, 3 + i * 0.42), y = top - 3.6 + (i % 3) * -2 + Math.sin(s.t * 0.8 + i) * 0.5 + go * go * 40; return [x + Math.sin(s.t * 0.5 + i) * (1 + go * 3), y, hush >= 0 ? 1 - line(hush, 0.2, 1.4) : 1 - line(go, 0.72, 1)]; });
    for (const [x, y, a] of up) if (a > 0) l.push([x, y, 17 * a]);
    // A choir, by the light of its own mouths: they open and close, and nobody comes up for air.
    up.forEach(([x, y, a], i) => { if (a <= 0.05) return; s.shine(x, y, 6 + Math.sin(s.t * 2.1 + i * 0.7) * 1.2, 0.85 * a, [150, 226, 255]); const X = s.X(x), Y = s.Y(y), c = Math.max(1, Math.round(s.k * 0.8)); g.globalAlpha = a; g.fillStyle = '#f2feff'; g.fillRect(X - c, Y - c * 2, c * 2, c * 3); g.fillStyle = '#2c5a78'; if ((s.t * 1.1 + i * 0.13) % 1 > 0.45) g.fillRect(X - (c >> 1), Y - c, c, c); g.globalAlpha = 1; });
    v.folk(); if (v.night) l.push(lamp(s, v.free));
    return { ...mine(v), lights: l, air: 'sea' };
  },
  temple: (s, v) => {
    country(s, v); const g = s.g; g.fillStyle = '#5f8f8a'; g.fillRect(0, s.Y(9), s.w, s.h); for (const [y, c] of [[9, '#d6e8dc'], [6.4, '#a9cabd'], [3.8, '#8fb5aa']] as const) { g.fillStyle = c; g.fillRect(0, s.Y(y), s.w, Math.max(1, s.Y(y - 1.3) - s.Y(y))); g.fillStyle = '#7ba79d'; g.fillRect(0, s.Y(y - 1.3), s.w, s.Y(y - 2.6) - s.Y(y - 1.3)); }
    g.fillStyle = '#96bcb0'; g.fillRect(0, s.Y(1.2), s.w, s.h - s.Y(1.2)); g.fillStyle = '#7ba79d'; for (let i = 0; i < 9; i++) { const y = s.Y(1.2) + Math.round(i * i * 0.5 * s.k) + 3; g.fillRect(0, y, s.w, 1); for (let x = -((i % 2) * 9); x < 130; x += 18) g.fillRect(s.X(x - 65), y, 1, Math.round((2 * i + 1) * 0.5 * s.k)); }
    for (const x of v.has('mural') ? [-50, 46, 74, -80] : [-46, -21, 21, 47, 74, -80]) put(s, 'column', x, 8.6, { shade: 9 });
    if (v.has('mural')) put(s, 'mural', 1, 8.2);
    v.folk(behind);
    if (v.has('hop')) {
      const y0 = s.tall ? -7.6 : 1.4, w = s.tall ? 5.4 : 4.4, h = s.tall ? 5.2 : 4, q = Math.max(1, Math.round(s.k * 0.7)), far = s.tall ? 13 : 10.4;
      for (let i = 0; i < 4; i++) {
        const x = (s.tall ? -13 : 27) + i * far, X = s.X(x), Y = s.Y(y0);
        // Three of them are chalk. The fourth has been scrubbed out so often that the stone has gone hollow.
        if (i === 3) { for (const [c, z, d] of [['#6d978d', 1.16, 0], ['#7fa99f', 0.9, 1], ['#93bdb2', 0.55, 1]] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y - (h / 2) * s.k + d, w * z * s.k, h * 0.62 * z * s.k, 0, 0, 6.3); g.fill(); } continue; }
        g.fillStyle = '#fbf8e8'; for (const [a, b, m, n] of [[-w, 0, w * 2, 0], [-w, h, w * 2, 0], [-w, h, 0, h], [w, h, 0, h]]) g.fillRect(s.X(x + a), s.Y(y0 + b), Math.max(q, Math.round(m * s.k)), Math.max(q, Math.round(n * s.k)));
        for (let j = 0; j <= i; j++) g.fillRect(s.X(x + (j - i / 2) * 2.4) - (q >> 1), s.Y(y0 + h / 2) - Math.round(0.8 * s.k) + 1, q, Math.round(1.7 * s.k));
      }
    }
    v.folk(before);
    return { ...mine(v), air: 'sea', lights: v.night ? [lamp(s, v.free)] : [] };
  },
  // -------------------------------------------------------------- at home
  yard: (s, v) => {
    const g = s.g, own = v.save.base.filter((p): p is NonNullable<typeof p> => !!p).sort((a, b) => (b.b === 'hearth' ? 1 : 0) - (a.b === 'hearth' ? 1 : 0) || b.lv - a.lv), l: Pt3[] = [], spots = s.tall ? [-34, 31, 2] : [-46, 33, -8, 62];
    country(s, v, { open: false }); const foot = s.Y(s.rim * 0.62) + 6;
    spots.forEach((x, i) => { const p = own[i], X = s.X(x, 0.8); if (!p) { if (i < 2) l.push(...house(s, i ? 2 : 0, x, { z: 0.62, y: s.rim * 0.62, lit: v.night ? 1 : 0, far: 0.8 })); return; } const f = building(p.b, tierOf(p.lv)), c = f[Math.floor(s.t * 2.4 + i) % 4]; g.drawImage(c, Math.round(X - 36), foot - 72); if (v.night) l.push([x, s.rim * 0.62 + 20 / s.k, 34 / s.k]); });
    put(s, 'fence', -66, 6); put(s, 'fence', 66, 6);
    for (const f of v.figs) if (f.act === 'sit' && f.y > 4) put(s, 'stool', f.x, f.y - 0.4, { z: f.z });
    v.folk(); if (v.night && !v.figs.some((f) => f.item === 'lantern')) l.push(lamp(s, v.free));
    return { ...mine(v), lights: l, after: v.has('eyes') ? () => { eyesAt(s, [[-36, 16], [-22, 22], [1, 18], [25, 21], [33, 15], [54, 18], [-58, 18]]); eyesAt(s, [[-29, 11], [18, 13], [41, 11]], '#9fd4ff'); } : undefined };
  },
  fire: (s, v) => {
    country(s, v); dress(s, v, [-80, -46, 45, 70]); const ring = v.has('ring'), x = ring ? 0 : gap(v), y = ring ? 4.6 : v.figs.some((f) => f.y > 5 && f.y < 8) ? 2.6 : v.figs.filter((f) => f.y < 5).length > 2 ? 6 : 3.4, burn = v.fx('burn');
    if (v.seats.length) for (const a of v.seats) put(s, 'log', a - 1, 1.7, { z: 0.72, shade: 10 });
    v.folk((f) => f.y > y); put(s, 'pit', x, y, { shade: 15 }); s.fire(x, y + 3.4, burn >= 0 && burn < 2.4 ? 1.35 : 1.02); if (burn >= 0) s.sparks(x, y + 8, 12, 5, 36, ['#fff0b8', '#ffb347', '#f6ead2']); v.folk((f) => f.y <= y);
    return { dark: v.night ? 0.5 : 0, col: NIGHT, lights: [[x, y + 6, 55 + s.flicker() * 2.4]], warm: 0.42, air: 'fire', after: () => s.sparks(x, y + 9, 7, 4, 40) };
  },
  gate: (s, v) => {
    country(s, v, { open: true }); const l: Pt3[] = v.night ? [[-32, 47, 46], [32, 47, 46], [0, 14, 34]] : [], gone = v.fx('gone'), high = 4; dress(s, v, [-84, 70]);
    if (v.has('pear')) { put(s, 'pear', 15, 8, { shade: 14 }); const w = Math.sin(s.t * 1.3); put(s, 'kite', 7 + w * 0.5, Math.min(42, v.room - 19) + w * 0.4); }
    for (const x of [-64, 64]) put(s, 'fence', x, high); if (!v.has('open')) put(s, 'doors', 0, high + 0.6); put(s, 'gate', 0, high);
    if (v.has('bowl')) { const ids = Object.keys(v.save.owned), id = ids[ids.length - 1]; if (id) s.beast(id, 25, { y: 1.4, z: 0.5, flip: true, form: 0 }); put(s, 'plate', 17, 0.4); }
    v.folk((f) => f.y > 20); v.folk((f) => f.y <= 20);
    if (v.has('siege')) return { dark: 0.42, col: '#2a0818', lights: l, warm: 0.4, after: () => { eyesAt(s, [[-39, 43], [-19, 37], [-7, 40], [5, 36], [16, 41], [40, 45], [49, 24], [-52, 25], [60, 32], [-64, 36]], '#ff7a5a'); eyesAt(s, [[-13, 45], [10, 47], [25, 38], [-28, 50]], '#ffd77a'); } };
    return { ...mine(v), lights: l, after: v.has('eyes') && gone < 0.3 ? () => eyesAt(s, [[7, 37.4]]) : undefined };
  },
  cart: (s, v) => {
    country(s, v); dress(s, v, [-82, 78]); const x = v.seats.length ? 1 : v.figs.some((f) => f.who === 'ott') ? 30 : 33, y = v.seats.length ? 8.4 : 5.6; put(s, 'cart', x, y, { shade: 34, z: s.tall ? 1 : 0.86 });
    if (!v.seats.length && v.night) s.art('coinboat', 12, 8, ['#ffd34f'], (p) => { p.poly([[-4.4, -4], [4.4, -4], [2.6, 0], [-2.6, 0]], 0); p.poly([[-0.4, -4], [-0.4, -6.4], [3, -4.4]], 0, { t: 4 }); }, x - 13, y + (s.tall ? 33 : 28.4));
    if (v.seats.length) for (const a of v.seats) put(s, 'stool', a, 0.4); v.folk();
    return { ...mine(v), lights: [[x + 34, y + 39, 24], ...(v.night ? [lamp(s, v.free)] : [])] };
  },
  washing: (s, v) => {
    country(s, v); dress(s, v, [-80, 72]); const g = s.g, line2 = (x: number): number => 33 - Math.sin(((x + 30) / 72) * Math.PI) * 4;
    for (const x of [-30, 42]) s.rod([[x, 4], [x, 35]], '#8a5a3a', Math.max(2, Math.round(s.k * 1.4))); s.rod([-30, -18, -6, 6, 18, 30, 42].map((x) => [x, line2(x)] as const), '#f6ead2', 1, '');
    for (const [x, w, h, c, d] of [[-27, 17, 19, '#e8e2ee', '#b9b2cc'], [-6, 12, 15, '#c0573a', '#8a3a32'], [10, 20, 20, '#efe2c2', '#c4b090'], [34, 7, 12, '#5a7fb0', '#3f5c8a']] as const) for (let i = 0; i < w * s.k; i++) { const u = x + i / s.k, wet = Math.sin(s.t * 1.6 + u * 0.35) * 0.9, a = s.Y(line2(u)), b = s.Y(line2(u) - h - wet); g.fillStyle = Math.sin(u * 0.9 + s.t * 1.2) > 0.5 ? d : c; g.fillRect(s.X(x) + i, a, 1, b - a); g.fillStyle = d; g.fillRect(s.X(x) + i, b - 1, 1, 1); }
    v.folk();
    return { ...mine(v), dark: v.night ? 0.4 : 0, lights: [lamp(s, v.free)], air: 'rain', after: () => s.rain(s.tall ? 70 : 110, 0.5) };
  },
  supper: (s, v) => {
    const l: Pt3[] = []; country(s, v); l.push(...house(s, 0, -40, { lit: 3, z: 0.9, y: s.rim, far: 1 }), ...house(s, 2, 44, { lit: 1, z: 0.9, y: s.rim, far: 1 }));
    v.folk(); put(s, 'table', 0, -3, { z: 1.02, shade: 50 }); put(s, 'cloth', 0, -3.4, { z: 1.02 });
    for (let i = 0; i < 9; i++) put(s, i === 4 ? 'pot' : i % 2 ? 'cup' : 'plate', -44 + i * 11, 7.8, { z: i === 4 ? 0.8 : 1 }); for (const x of [-32, 6, 41]) { put(s, 'candle', x, 7.8); s.fire(x, 15.4, 0.36); l.push([x, 17, 34 + s.flicker()]); }
    return { ...mine(v), lights: l, warm: 0.45, air: 'fire' };
  },
  // -------------------------------------------------------------- under a roof
  door: (s, v) => {
    const at = v.fx('fourth'), look = inside(s); put(s, 'hooks', 2, 6.4); put(s, 'door', 39, 6.6); v.folk();
    return { ...look, dark: 0.2, col: '#1a0a14', lights: [[4, 28, 62]], warm: 0.2, after: () => { if (at >= 0) { const q = 0.5 + 0.5 * Math.sin(at * 3); s.shine(21, 37, 5 + q * 2.4, 0.7 * ease(at, 0, 0.5)); s.sparks(21, 38, 4, 2, 8, ['#fff6d8', '#ffe99c']); } } };
  },
  table: (s, v) => {
    const look = inside(s), night = v.has('night'), pot = v.has('pot'), late = night || pot; pane(s, s.tall ? 24 : 30, 27, sky(late ? 0 : 1, night ? 0.2 : pot ? 0.62 : 0.25)); put(s, 'shelf', -44, 6.6, { z: 0.8 }); for (const x of [-60, -50, -40, -30]) put(s, 'cup', x, 25.6);
    v.folk(behind); put(s, 'table', 0, 0, { shade: 48 }); [-24, pot ? -8 : -5, pot ? 7.6 : 4.6, 24].forEach((x) => put(s, 'cup', x, 10.6)); if (pot) { put(s, 'pot', 0, 10.4); for (let j = 0; j < 6; j++) { const q = (s.t * 0.36 + j / 6) % 1; s.g.globalAlpha = 0.46 * (1 - q); s.g.fillStyle = '#fff1d2'; const c = 2 + (j % 2); s.g.fillRect(s.X(Math.sin(q * 7 + j * 2) * 3 + scatter(j, 5) * 6 - 3), s.Y(21 + q * 14), c, c); } s.g.globalAlpha = 1; }
    const cx = pot ? -17 : 14; if (late) { put(s, 'candle', cx, 10.6); s.fire(cx, 18.4, 0.4); } v.folk(before);
    return { ...look, dark: night ? 0.44 : pot ? 0.32 : 0.16, col: '#1a0a14', lights: late ? [[cx, 19, 50 + s.flicker()], [0, 14, 30]] : [[22, 32, 40], [0, 14, 46]], warm: late ? 0.42 : 0.2 };
  },
  study: (s, v) => {
    const look = inside(s), sill = v.has('sill'), on = v.fx('lamp'), night = sill ? 0.12 : 0, wx = s.tall ? 28 : 34; pane(s, wx, 24, sky(night, 0.3 + v.q * 0.3)); put(s, 'shelf', -46, 6.6, { z: 0.8 }); for (let i = 0; i < 12; i++) put(s, 'book', -66 + (i % 4) * 13, 9.4 + Math.floor(i / 4) * 15, { z: 0.7 });
    const l: Pt3[] = [[wx, 34, 26]]; if (on >= 0) { put(s, 'ground', wx - 3, 23.6, { z: 0.9 }); l.push([wx - 3, 29, 40 * ease(on, 0, 0.7)]); }
    if (sill) { const w = v.figs.find((f) => f.who === 'wren'); put(s, 'chair', w?.x ?? 16, 0.4, { flip: true }); v.folk(); return { ...look, dark: 0.42, col: '#10081a', lights: [...l, [4, 14, 34]], warm: 0.35, after: on >= 0 ? () => s.shine(wx - 3, 28.6, 9 + s.flicker(), 0.8 * ease(on, 0, 0.6)) : undefined }; }
    v.folk(behind); const x = 5; put(s, 'desk', x, 0, { shade: 22 }); put(s, 'book', x + 1, 10.6); put(s, 'candle', x + 15, 10.6); s.fire(x + 15, 18.4, 0.4); l.push([x + 14, 19, 46 + s.flicker()]); v.folk(before);
    return { ...look, dark: 0.44, col: '#10081a', lights: l, warm: 0.42, after: () => s.shine(x + 15, 19.6, 8 + s.flicker(), 0.7) };
  },
  desk: (s, v) => {
    const look = inside(s), board = v.has('board'), held = v.figs.some((f) => f.item === 'lantern'), l: Pt3[] = [], x = v.has('paper') ? -1 : 3, cx = v.has('paper') ? x - 16 : -4; s.tint('#3a3a56', 0.3);
    for (const a of board ? [-50, 52] : [-46, 48]) { put(s, 'shelf', a, 6.6, { z: 0.84 }); for (let i = 0; i < 15; i++) put(s, 'book', a - 20 + (i % 5) * 10, 9.6 + Math.floor(i / 5) * 16, { z: 0.6 }); }
    if (board) { put(s, 'board', 1, 17); if (held) { const w = Math.max(1, Math.round(s.k * 0.7)); pen(s, 'THE DOOR', s.X(1) - 21 * w, s.Y(31), w, '#7a4a2c'); } }
    v.folk(behind); put(s, 'desk', x, board ? 4.6 : v.has('paper') ? 0 : 3.4, { shade: 22 }); const top = (board ? 4.6 : v.has('paper') ? 0 : 3.4) + 10.6;
    if (v.has('paper')) { const g = s.g, X = s.X(x + 5), Y = s.Y(top + 0.4); g.fillStyle = '#f6ead2'; g.fillRect(X, Y - 2, Math.round(9 * s.k), 3); scrawl(g, X + 2, Y, Math.round(6 * s.k), 4, 5, v.q > 0.3 ? 1 : 0); } else put(s, 'book', x + 1.5, top, { z: 1.2 });
    put(s, 'candle', cx, top); s.fire(cx, top + 7.8, 0.4); l.push([cx, top + 9, 48 + s.flicker()]); v.folk(before);
    return { ...look, dark: board && !held ? 0.5 : 0.4, col: '#0d0a1c', lights: l, warm: 0.38, after: () => s.shine(cx, top + 9, 8 + s.flicker(), 0.7) };
  },
  sickbed: (s, v) => {
    const held = v.fx('held'), dawn = v.fx('dawn') < 0 ? 0 : ease(v.fx('dawn'), 0.4, 6), look = inside(s), l: Pt3[] = [], x = 9, beat = Math.max(0, Math.sin(s.bt * Math.PI * (held >= 0 ? 0 : 1))); pane(s, 30, 25, sky(dawn, 0.2 + dawn * 0.35));
    put(s, 'bed', x, 1.4, { z: 0.8, shade: 26 }); s.who('girl', x - 11, held >= 0 || dawn < 0.7 ? 'lie' : 'bed', { y: 11.6, bare: true, z: 0.9 }); put(s, 'blanket', x + 6, 2.4, { z: 0.8 }); put(s, 'stool', 24, 0.2); put(s, 'candle', 24, 3.8); s.fire(24, 11.6, 0.4); l.push([24, 13, 42 + s.flicker()], [30, 34, 20 + dawn * 60]); v.folk();
    const you = v.figs.find((f) => f.who === 'you'), hand = you ? s.hand('you', you.x, you.act, { n: 0, flip: you.flip }) : null; if (held >= 0 && hand) l.push([hand[0], hand[1], 26]);
    return { ...look, dark: lerp(0.5, 0.06, dawn), col: '#0c0a20', lights: l, warm: 0.36, after: () => { if (held >= 0 && hand) s.shine(hand[0], hand[1], 8 + s.flicker(), 0.9 * ease(held, 0, 0.6), [255, 150, 80]); else s.shine(x - 2, 14, 7 + beat * 5, 0.24 + beat * 0.2, [255, 190, 150]); } };
  },
  shelves: (s, v) => {
    const look = inside(s, 4), l: Pt3[] = []; for (const [x, q] of [[-74, 0], [-36, 1], [2, 2], [40, 0], [78, 1]]) { put(s, 'shelf', x, 3); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const lit = scatter(i + r * 7 + q * 13, 3) > 0.84; put(s, lit ? 'jarlit' : 'jar', x - 26 + i * 10.4, 4.6 + r * 19); if (lit) l.push([x - 26 + i * 10.4, 9 + r * 19, 11]); } }
    s.tint('#1a1430', 0.22); const desk = v.figs.some((f) => f.act === 'write' || (f.who === 'ott' && f.y > 5)), x = desk ? 9 : -2;
    v.folk(behind); if (desk) { put(s, 'desk', x, 0, { shade: 22 }); put(s, 'candle', x + 15, 10.6); s.fire(x + 15, 18.4, 0.4); l.push([x + 14, 19, 48 + s.flicker()]); } else l.push(lamp(s, -8)); v.folk(before);
    return { ...look, dark: 0.42, col: '#0d0a20', lights: l, warm: 0.36, after: desk ? () => s.shine(x + 15, 19.6, 8 + s.flicker(), 0.7) : undefined };
  },
  // -------------------------------------------------------------- places of their own
  hill: (s, v) => {
    const g = s.g, dusk = v.has('dusk'), grave = v.has('grave'), late = v.fx('late'), sleep = v.fx('sleep'), late1 = late < 0 ? 0 : ease(late, 0, 5), asleep = sleep < 0 ? 0 : ease(sleep, 0, 6), q = dusk ? (grave ? 0.62 + v.q * 0.3 : clamp(v.q * 0.42 + late1 * 0.2 + asleep * 0.24)) : 0, th = themeOf(v.land).ground, l: Pt3[] = [], was = s.camy;
    s.camy += 13; const sun = (): void => { if (!dusk) return; heaven(s, 'gold', ['#3a2a5c', '#a04a72', '#ee8a58', '#ffd890']); s.g.globalAlpha = 1; const far = s.base - s.rim * s.k, X = s.w * (s.tall ? 0.7 : 0.8), Y = Math.round(lerp(far * 0.4, far + 4, clamp(q * 1.25))), r = Math.round((s.tall ? 15 : 11) * (1 + q * 0.2)); s.shine((X - s.cx) / s.k + s.camx, (s.base - Y) / s.k + s.camy, (r * 2.6) / s.k, 0.55, [255, 214, 140]); blob(g, X, Y, r, r, q > 0.4 ? '#ffd08a' : '#fff0b8'); heaven(s, 'dusk', ['#0a0e2a', '#2a2356', '#6a3a70', '#c8646a'], ease(q, 0.36, 0.92)); if (q > 0.45) { g.globalAlpha = ease(q, 0.45, 0.8); s.stars(34); g.globalAlpha = 1; } };
    country(s, v, { behind: sun }); s.camy = was;
    // The hill itself: grass that slopes away to both sides.
    const mound = (x: number): number => 2.6 - ((x + 2) / 58) ** 2 * 15; for (let X = 0; X < s.w; X++) { const x = (X - s.cx) / s.k + s.camx, Y = s.Y(mound(x)); g.fillStyle = th[1]; g.fillRect(X, Y, 1, s.h - Y); g.fillStyle = th[0]; g.fillRect(X, Y, 1, Math.max(2, Math.round((2.4 + scatter(X, 3) * 1.6) * s.k * 0.6))); if (scatter(X, 8) > 0.72) g.fillRect(X, Y - 1 - (X % 2), 1, 2); if (scatter(X, 12) > 0.6) { g.fillStyle = scatter(X, 13) > 0.5 ? th[0] : th[2]; g.fillRect(X, Y + 6 + Math.round(scatter(X, 14) * 40), 2, 1); } }
    if (grave) { put(s, 'stone', dusk ? 0 : 19, 1.4, { shade: 8 }); if (dusk) { put(s, 'ground', 0, -0.6, { z: 0.9 }); l.push([0, 6, 42 + s.flicker()]); } for (const [x, y] of [[13, -0.4], [26, -1]]) if (!dusk) s.art('posy', 10, 12, ['#6f9c46', '#ffd34f', '#c98fae'], (p) => { for (const [a, b, m] of [[-2, -5, 1], [0.4, -7, 2], [2.4, -4.6, 1]]) { p.limb(0, 0, a, b, 0.8, 0.8, 0); p.ell(a, b, 1.4, 1.3, m); } }, x, y); }
    v.folk();
    return { dark: dusk ? lerp(0, 0.4, ease(q, 0.3, 0.95)) : 0, col: '#0e0a2a', lights: l, warm: 0.4, air: 'birds', after: dusk && !grave && asleep > 0.5 ? () => s.shine(-20, Math.min(56, v.room - 6), 3.4 + Math.sin(s.t * 1.2) * 0.8, 0.9 * ease(asleep, 0.5, 1), [235, 240, 255]) : undefined };
  },
  pyre: (s, v) => {
    const l: Pt3[] = []; country(s, v); dress(s, v, [-82, -42, 44, 72]); const boss = v.figs.some((f) => f.wraith), x = boss ? -1 : -4, y = 8.6; put(s, 'pyre', x, y, { shade: 25 }); s.fire(x - 6, y + 9, 0.8, true); s.fire(x + 6, y + 9.4, 0.92, true); s.fire(x, y + 9, 1.2, true); l.push([x, y + 14, 46 + s.flicker() * 2]); v.folk();
    return { ...mine(v), lights: l, warm: 0.2, air: 'fire', after: () => { if (v.fx('eyes') >= 0) eyesAt(s, [[-44, 12], [-36, 19], [-29, 27], [-41, 31], [-27, 12], [-50, 24], [-33, 35]], '#e4dcff'); s.sparks(x, y + 14, 9, 6, 44, ['#ffffff', '#fff0d8', '#d8c9b8']); } };
  },
  cliff: (s, v) => {
    const fall = v.fx('fall'), g = s.g; hollow(s, { road: 6, slide: v.slide, open: true }, 0.42); for (const [x, n] of [[-46, 1], [44, 2], [62, 0]] as const) s.tree(v.land, 'shard', x, { z: 1.7, v: n, y: 9 });
    hole(s, 13, 0, 1); const her = v.figs.find((f) => f.who === 'mourne'), you = v.figs.find((f) => f.who === 'you' || f.who === 'four'), l: Pt3[] = [[13, -4, 24]];
    if (fall < 0) { v.folk(); return { dark: 0.24, col: '#0d0414', lights: l, air: 'wind' }; }
    v.folk((f) => f !== her && f !== you); const down = ease(fall, 0, 0.34), y = lerp(0, -13, down); if (you) s.who(you.as, you.x, 'catch', { y: 0.6, n: 0, mood: you.mood });
    if (her) { g.save(); g.beginPath(); g.rect(0, 0, s.w, s.Y(-6)); g.clip(); s.who('mourne', (you?.x ?? -14) + 23, down < 0.9 ? 'fall' : 'held', { flip: true, y, bare: true, mood: her.mood ?? { eyes: 'up' } }); g.restore(); }
    return { dark: 0.3, col: '#0d0414', lights: [...l, [(you?.x ?? -14) + 13, 3, 26]], air: 'wind', after: () => s.shine((you?.x ?? -14) + 14, 4, 10 + s.flicker(), 0.55 * ease(fall, 0.3, 0.9), [255, 130, 60]) };
  },
  core: (s, v) => {
    hollow(s, { road: 6, slide: v.slide }, 0.4); for (const [x, n, z] of [[-45, 1, 1.9], [43, 2, 1.8], [-70, 0, 2], [66, 3, 2]] as const) s.tree(v.land, 'shard', x, { z, v: n, y: 9 });
    const stop = v.fx('still') >= 0 && v.fx('again') < 0, beat = stop ? 0.999 : (s.bt * 0.5) % 1, q = Math.pow(1 - beat, 3), y = Math.min(50, v.room - 14); v.folk();
    return { dark: stop ? 0.46 : 0.3, col: '#0d0414', lights: [[0, y, 34 + q * 8], [0, 8, 52]], warm: 0.3, after: () => { s.shine(0, y, 17 + q * 6, 0.75, [255, 170, 150]); s.shine(0, y, 8 + q * 3, 1, [255, 240, 210]); if (!stop) for (const r of [0, 0.34]) { const p = (beat + r) % 1; s.ring(0, y, 8 + p * 26, 0.3 + p * 0.7, '#ffd0c0'); } s.sparks(0, y + 4, 10, 12, 16, ['#fff0b8', '#ffb3a0', '#ff7a9c']); } };
  },
  garden: (s, v) => {
    const wild = v.has('wild'), l: Pt3[] = [], rides = v.fx('ride') >= 0 || v.has('rides'), on = wild ? 0 : rides ? Math.min(1, v.has('rides') ? 0.7 : v.fx('ride') / 1.4) : 0.1, a = s.calm ? 0.1 : -Math.cos((s.t / 1.84) * Math.PI * 2) * (s.tall ? 0.34 : 0.4) * on, sx = wild ? 25 : s.tall ? 15 : 18, thorns = (list: readonly (readonly [number, number, number, number, number])[], fat: number, high = 0): void => list.forEach(([x, y, z, f, h]) => brambles(s, x, y, 1, z, h || high, { flip: !!f, fat }));
    country(s, v); if (v.has('snow')) { s.tint('#eef4ff', 0.42); const g = s.g; g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(Math.round(scatter(i, 41) * s.w), s.Y(s.rim * 0.8) + Math.round(scatter(i, 42) * (s.h - s.Y(s.rim))), 5 + (i % 4) * 3, 2); } l.push(...house(s, 2, s.tall ? -29 : -36, { z: 0.86, y: s.tall ? 9.6 : 2.6, lit: v.has('snow') ? 1 : 0 })); s.tree(v.land, 'cap', 62, { z: 1.6, v: 1, y: 8 });
    if (wild) thorns([[-46, 8, 3, 0, 48], [48, 7, 7, 1, 50], [70, 5, 11, 0, 52], [6, 9, 13, 0, 46], [-70, 7, 19, 1, 50]], 1.5);
    const pim = v.figs.find((f) => f.who === 'pim' || f.as === 'kid'); v.folk((f) => behind(f)); swing(s, sx, a, rides && pim ? (x, y, b) => s.who(pim.as, x, pim.as === 'kid' || Math.floor(s.t / 1.9) % 3 ? 'dangle' : 'giggle', { y: y - 5.2, tilt: -b * 0.8, pivot: 5, bare: true, mood: pim.mood, item: '' }) : null, { y: 5.4 });
    if (v.has('ladder')) put(s, 'ladder1', 9, 5, { shade: 4 });
    if (wild) thorns([[12, 5.6, 4, 0, 44], [36, 5.4, 9, 1, 40], [24, 5, 15, 0, 22], [40, 4.6, 6, 1, 32], [-39, 5, 21, 0, 26], [58, 4, 25, 1, 36]], 1.7); v.folk((f) => before(f) && !(rides && f === pim)); if (v.has('snow')) hen(s, 3); if (v.night) l.push(lamp(s, v.free));
    if (v.has('snow')) return { ...mine(v), lights: l, air: 'wind', inside: true, after: () => { eyesAt(s, [[38, 9], [44, 12], [-40, 10]], '#4a4a66'); s.drift(46, ['#ffffff', '#dfe8ff'], 0.09); } };
    return { ...mine(v), dark: v.night ? 0.4 : 0, lights: l, air: 'birds' };
  },
  storm: (s, v) => {
    const go = v.fx('leaving'), q = go < 0 ? 0 : ease(go, 0.3, 6), x = 13 + q * 34, y = Math.min(48, v.room - 17) + q * 16, w = s.calm ? 0 : s.t, flash = !s.calm && go < 1 && w % 5.2 > 5.04; country(s, v); dress(s, v);
    s.g.globalAlpha = v.has('alone') ? 0 : 1 - ease(q, 0.6, 1); s.beast('volthorn', x, { y: y + Math.sin(w * 0.9) * 1.6, z: 1.45, form: 2, bare: true, flip: true, wake: go < 0 ? 0 : ease(go, 0, 2.6) }); s.g.globalAlpha = 1; v.folk();
    return { ...mine(v), dark: 0.4 - q * 0.2, lights: [lamp(s, v.free), [x, y + 12, flash ? 60 : 18 + q * 12]], air: v.has('rain') ? 'rain' : 'wind', after: () => { if (flash) s.tint('#cfd8ff', 0.16); if (v.has('rain')) s.rain(Math.round((s.tall ? 70 : 110) * (1 - q * 0.7)), 0.46); } };
  },
  ferry: (s, v) => {
    country(s, v); dress(s, v, [-80, -46, 74]); const x = s.tall ? 33 : 40, y = 6.4; s.shade(x, y, 40); s.who('ferry', x - 2, 'stand', { y: y + 4.6, bare: true, flip: true, item: 'oar', z: 0.96 }); put(s, 'boat', x, y, { z: 0.84, flip: true }); s.shine(x - 37, y + 13, 6, 0); put(s, 'ground', x - 34, y + 11, { z: 0.8 });
    const g = s.g; g.fillStyle = themeOf(v.land).ground[0]; for (let i = 0; i < 26; i++) g.fillRect(s.X(x - 38 + i * 3 + scatter(i, 3) * 2), s.Y(y - 1 + scatter(i, 4) * 2.4), Math.round((2 + scatter(i, 5) * 3) * s.k), Math.max(1, Math.round(s.k * 0.7))); v.folk();
    return { ...mine(v), lights: [[x - 34, y + 17, 34 + s.flicker()], lamp(s, v.free)] };
  },
  rowing: (s, v) => {
    country(s, v, { slide: v.slide + (s.calm ? 0 : s.t * 3.4), open: true }); const g = s.g, c = themeOf(v.land).ground, top = 9; g.fillStyle = c[1]; g.fillRect(0, s.Y(top), s.w, s.h); g.fillStyle = c[0]; const w = s.calm ? 0 : s.t;
    for (let i = 0; i < 60; i++) { const d = Math.pow(scatter(i, 21), 1.5), W = s.w + 40, x = (((scatter(i, 22) * W - w * (6 + d * 16) * 0.8) % W) + W) % W - 20; g.fillRect(Math.round(x), Math.round(s.Y(top) + 2 + d * (s.h - s.Y(top))), Math.round(4 + d * 16), 1); }
    const x = 8, y = -1 + Math.sin(w * 1.7) * 0.5; for (const f of v.figs) f.y = y + 5.6; s.who('ferry', 27, 'sit', { y: y + 5.6, flip: true, bare: true, mood: v.q > 0.6 ? { mouth: 'smile', eyes: 'up' } : undefined }); v.folk(); put(s, 'boat', x, y, { z: 1.02 }); put(s, 'ground', x + 41, y + 13, { z: 0.8 });
    return { ...mine(v), lights: [[x + 41, y + 19, 44 + s.flicker()], [x - 4, 16, 40]], warm: 0.3 };
  },
  sign: (s, v) => {
    country(s, v); dress(s, v, [-82, -44, 46, 72]); const x = 3, y = 6; put(s, 'sign', x, y, { shade: 26 }); const w = Math.max(1, Math.round(s.k * 0.62)), n = v.q; for (const [t, Y, a] of [["WICK'S", 38, 34], ['CANDLE', 28, 35]] as const) pen(s, t, s.X(x) - Math.round((a * w) / 2), s.Y(y + Y), w, n > 0.2 ? '#7a3524' : '#c9a876'); v.folk();
    return { ...mine(v), lights: [lamp(s, v.free), [x, y + 28, 26]] };
  },
  // -------------------------------------------------------------- the old days
  bakery: (s, v) => {
    const look = inside(s), l: Pt3[] = [[-29, 14, 58 + s.flicker() * 2], [38, 26, 22]]; put(s, 'shelf', 3, 6.6, { z: 0.8 }); for (const [x, y] of [[-9, 22.6], [3, 22.6], [15, 22.6], [-4, 37], [10, 37]]) put(s, 'loaf', x, y);
    s.art('oven', 52, 46, ['#8a5a4a', '#24101a', '#ff8a3c'], (p) => { p.poly([[-22, 0], [-22, -26], [-14, -38], [14, -38], [22, -26], [22, 0]], 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p.limb(-19 + j * 11 + (i % 2) * 5, -5 - i * 9, -12 + j * 11 + (i % 2) * 5, -5 - i * 9, 0.8, 0.8, 0, { soft: true, t: 1 }); p.poly([[-11, -4], [-11, -17], [-6, -24], [6, -24], [11, -17], [11, -4]], 1); p.ell(0, -7, 9, 4, 2); }, -34, 6.6); s.fire(-34, 11, 0.9);
    // As long as he keeps his head down he is behind the flour.
    const hid = (f: Fig): boolean => f.act === 'down', sacks = (): void => put(s, 'sacks', 15, hidden ? 0.4 : 5, { shade: 14, z: 0.86 }), hidden = v.figs.some(hid); way(s, 38, 6.6); if (!hidden) sacks(); v.folk(hid); if (v.has('grey')) for (const [id, x, z, t] of [['ashling', 37, 0.62, 0], ['zephyrkin', 49, 0.7, 1.7]] as const) s.beast(id, x + (s.calm ? 0 : Math.max(0, Math.sin(s.t * 1.7 + t)) * -4), { flip: true, z, y: 1.5 + (s.calm ? 0 : Math.abs(Math.sin(s.t * 5 + t)) * 1.4), drained: 1, pace: 7 }); if (hidden) sacks(); v.folk((f) => !hid(f));
    return { ...look, dark: 0.3, col: '#1a0a14', lights: l, warm: 0.42, air: 'fire', after: () => { s.shine(-34, 13, 17 + s.flicker(), 0.55, [255, 150, 60]); s.sparks(-34, 14, 5, 6, 20); } };
  },
  pier: (s, v) => {
    const one = v.fx('one'), whole = one < 0 ? 0 : ease(one, 0.2, 0.8), gone = one < 0 ? 1 : 1 - ease(one, 2.6, 3.4); jetty(s); for (const f of v.figs) f.y = 1; v.folk(); v.figs.forEach((f) => { for (let j = 0; j < 2; j++) { const q = (s.t * 0.7 + f.x * 0.03 + 9 + j * 0.5) % 1; s.ring(f.x + 5 * (f.flip ? -1 : 1), 2, 2.4 + q * 7, q, '#e9fff4', 1, 0.3); } });
    // Four pieces of one heartbeat, each over the head of whoever keeps it. When they are all on time there is only one.
    return { air: 'sea', after: () => { ['wren', 'hale', 'mourne', 'four'].forEach((w, i) => { const f = v.figs.find((x) => x.who === w); if (!f || gone <= 0) return; const p = Math.max(0, Math.sin((s.bt - [0, 1.24, 1.7, 3][i]) * Math.PI * 0.5)) ** 6, x = lerp(f.x, 0, whole), y = 37 + Math.sin(whole * Math.PI) * 4; s.shine(x, y, 8 + (one < 0 ? p : 1) * 6, (0.35 + p * 0.5) * gone, [...TONES[i]] as [number, number, number]); s.g.globalAlpha = gone; slice(s, i, x, y, 0.55, whole); s.g.globalAlpha = 1; }); for (const d of [0.7, 1.1]) { const q = (one - d) / 1.2; if (one >= 0 && q > 0 && q < 1) s.ring(0, 37, 5 + q * 44, q, '#ffe99c', 2); } } };
  },
  watch: (s, v) => {
    hollow(s, { road: 6, slide: v.slide }, 0.5); for (const [x, n, z] of [[-45, 1, 1.8], [47, 2, 1.7], [-68, 0, 2]] as const) s.tree(v.land, 'shard', x, { z, v: n, y: 9 }); const beat = Math.pow(Math.max(0, Math.sin(s.bt * Math.PI)), 3), x = 1, y = 8; v.folk(); if (v.has('cups')) for (let i = 0; i < 4; i++) put(s, 'cup', -27 + i * 6.6 + (i > 2 ? 2 : 0), -4);
    return { dark: 0.5, col: '#0c0418', lights: [[x, y, 46 + beat * 10], [-17, -1, 18]], warm: 0.36, after: () => { s.shine(x, y, 15 + beat * 8, 0.62 + beat * 0.3); s.shine(x, y, 5.4 + beat * 2, 1, [255, 244, 210]); } };
  },
  ditch: (s, v) => {
    const at = v.fx('hedge'); country(s, v, { slide: v.slide }); dress(s, v, [-84, -46]); const jump = at >= 0 && !s.calm ? Math.sin(s.t * 19) * 0.5 : 0; s.tree(v.land, 'bush', 40 + jump, { z: 1.7, v: 1, y: 3 }); if (at >= 0) eyesAt(s, [[36 + jump, 12]], '#fff2c0');
    v.folk((f) => f.who !== 'wren'); s.camy += 3; v.folk((f) => f.who === 'wren'); s.camy -= 3; for (const x of [-32, 52, -116]) put(s, 'ditch', x, -9, { flip: x > 0 });
    return { ...mine(v), air: 'birds' };
  },
  choir: (s, v) => {
    const l: Pt3[] = [], at = v.fx('come'); s.set(v.land, { road: 0, slide: v.slide, behind: stars(s, v) }); s.tint('#0c1838', 0.2); for (const x of [-46, 46, -74, 74]) { put(s, 'column', x, 9, { shade: 9 }); } for (const x of [-30, 0, 30]) { put(s, 'candle', x, 27, { z: 1.2 }); s.fire(x, 38, 0.5); l.push([x, 38, 32 + s.flicker()]); }
    v.folk(); row(s, -5);
    return { dark: 0.36, col: '#060c24', lights: [...l, [0, 14, 34]], warm: 0.36, air: 'sea', after: () => { if (at >= 0) eyesAt(s, [[39, 22], [47, 16], [43, 30]], '#9fe4ff'); } };
  },
  roof: (s, v) => {
    const w = s.t % 5.4, flash = !s.calm && w > 5.05, you = v.figs.find((f) => f.who === 'four'); s.set(v.land, { road: 0, slide: v.slide, behind: stars(s, v) }); s.tint('#0c1030', 0.34); ridge(s, 0); v.folk();
    if (you) { const x = you.x + (you.flip ? -5 : 5); s.rod([[x, 5], [x, 33]], '#cdd6ea', Math.max(1, Math.round(s.k * 0.8))); if (flash) s.rod([[x + 5, 78], [x - 2, 62], [x + 4, 50], [x, 34]], '#fff6d8', 2, '#b98cff'); }
    return { dark: 0.24, col: '#0a0a24', lights: [[6, 16, 58]], air: 'rain', after: () => { s.rain(s.tall ? 70 : 110, 0.5); if (flash) s.tint('#e8e0ff', 0.24); } };
  },
  quay: (s, v) => {
    if (v.fx('swings') >= 0) { const l = town(s, v, false), a = Math.sin(s.t * 1.1) * 0.05; swing(s, 12, a, null, { y: 4 }); put(s, 'ladder1', 27, 3.4, { shade: 4 }); v.folk(); return { dark: 0.24, col: '#1a0a1c', lights: [...l, [12, 16, 40]], warm: 0.1, air: 'wind' }; }
    river(s, 0.95); const bob = Math.sin(s.t * 1.7) * 0.6, man = v.figs.find((f) => f.who === 'brinewraith'); if (man) man.y = 5 + bob; v.folk((f) => f === man); boat(s, 58, [['mother', -7], ['tot', 5], ['old', 17]], { ferry: null }); shore(s, 9); v.folk((f) => f !== man);
    return { inside: true, air: 'sea', lights: [[-14, 14, 40], [30, 20, 40]], dark: 0.12, col: '#1a0818', after: () => s.embers(30, undefined, 1.4) };
  },
  /** Behind the torn page: the place where the two of you met, and paper all round it. */
  leaf: (s, v) => {
    country(s, v); put(s, 'oak', 36, 6, { shade: 20 }); s.tint('#f0d8a8', 0.3); v.folk(); const g = s.g, deep = (i: number, n: number, most: number): number => 3 + Math.floor(scatter(i >> 1, n) * most) + Math.floor(scatter(i >> 3, n + 1) * most * 1.4);
    const edge = (c: string, more: number): void => { g.fillStyle = c; for (let y = 0; y < s.h; y += 2) { const a = deep(y, 31, 3) + more, b = deep(y, 35, 3) + more; g.fillRect(0, y, a, 2); g.fillRect(s.w - b, y, b, 2); } for (let x = 0; x < s.w; x += 2) g.fillRect(x, 0, 2, deep(x, 39, 4) + more); };
    return { inside: true, air: 'birds', after: () => { edge('#8a6a4a', 2); edge('#fbf0d4', 0); s.drift(10, ['#fbf0d4', '#f0d8a8'], 0.06); } };
  },
  // -------------------------------------------------------------- the end of the road
  bell: (s, v) => {
    const ring = v.fx('ring'), all = v.has('all'), a = ring >= 0 && !s.calm ? Math.sin(ring * 2.7) * 0.42 * Math.exp(-ring * 0.12) : Math.sin(s.t * 0.8) * 0.02, z = all ? 1 : 0.92, y = 6.6, x = 0; country(s, v); s.tint('#0c1030', 0.2); dress(s, v, [-78, 74]); bell(s, x, y, a, { z }); v.folk((f) => f.y > 6); v.folk((f) => f.y <= 6); const Y = y + 42 * z, l: Pt3[] = [[x, Y, 40 + (ring >= 0 ? 16 : 0)], lamp(s, v.free)];
    return { ...mine(v), lights: l, after: () => { s.shine(x, Y, 13, 0.26); if (ring >= 0) for (let i = 0; i < 4; i++) { const q = (ring - i * 0.9) / 2.2; if (q > 0 && q < 1) s.ring(x, Y, 14 + q * 74, q, '#ffe99c', 2); } } };
  },
  stair: (s, v) => {
    country(s, v); s.tint('#0c1030', 0.2); bell(s, 0, 8.6, Math.sin(s.t * 0.7) * 0.02, { z: 0.92 }); put(s, 'stair', 0, 2.6); v.folk();
    return { ...mine(v), dark: 0.44, lights: [[0, 9, 34 + Math.max(0, Math.sin(s.bt * Math.PI)) * 5], lamp(s, v.free)], after: () => { s.shine(0, 9, 20, 0.3, [255, 210, 130]); s.sparks(0, 6, 6, 12, 20, ['#fff0c0', '#ffd98a']); } };
  },
  loom: (s, v) => {
    const g = s.g, x = s.tall ? 26 : 36, y = 7, w = s.calm ? 0 : s.t; country(s, v); s.tint('#0d0a20', 0.2); dress(s, v, [-76, -45, 78]); put(s, 'stair', x, y - 2, { z: 0.96 }); put(s, 'loom', x, y);
    const cols = ['#ff9a6a', '#7fd0e8', '#b7e07a', '#c9a0ff', '#ffe08a']; for (let i = 0; i < 15; i++) { const X = s.X(x - 25 + i * 3.6), a = s.Y(y + 65), b = s.Y(y - 3), c = Math.max(1, Math.round(s.k * 0.6)); g.globalAlpha = 0.62; g.fillStyle = cols[i % 5]; g.fillRect(X, a, c, b - a); g.globalAlpha = 1; const q = (w * (0.16 + (i % 4) * 0.04) + i * 0.37) % 1; g.fillStyle = '#fff6d8'; g.fillRect(X - 1, Math.round(lerp(a, b, q)), c + 2, c + 3); } v.folk();
    return { dark: 0.42, col: '#0a0820', lights: [[x, y + 30, 46], [x, y, 26], lamp(s, v.free)], after: () => s.shine(x, y + 1, 18, 0.32, [220, 190, 255]) };
  },
  below: (s, v) => {
    const open = v.has('open') ? 9 : v.fx('open'), out = v.fx('out'), free = v.fx('free'), beat = Math.pow(Math.max(0, Math.sin(s.bt * Math.PI)), 3) * (s.calm ? 0.4 : 1), dx = -7, g = s.g, l: Pt3[] = []; country(s, v); s.tint('#0b0a1c', 0.2);
    for (const [x, id] of [[-46, 'candle'], [48, 'pillar'], [70, 'candle'], [-74, 'pillar']] as const) s.tree(v.land, id, x, { z: 1.8, v: 1, y: 9 });
    // Somebody has always been knocking on the other side of it.
    put(s, open >= 0 ? 'ajar' : 'shut', dx, 9); if (open >= 0) l.push([dx, 26, 48 * ease(open, 0, 0.7)]);
    const bx = 9; put(s, 'bed', bx, 2.4, { z: 0.6, flip: true, shade: 20 }); put(s, 'blanket', bx - 2, 3, { z: 0.6, flip: true }); v.folk(); const her = v.figs.find((f) => f.who === 'averil'), asleep = her && her.act !== 'down' && !v.has('open'), you = v.figs.find((f) => f.who === 'you'); if (asleep) l.push([bx + 2, 12, 30 + beat * 8]);
    // What hung in the bell, until somebody took it out.
    if (v.has('clapper')) { const q = out < 0 ? 0 : ease(out, 0.5, 1.5), cx = (you?.x ?? -14) + 7, y = lerp(Math.min(43, v.room - 20), 6, q); if (q < 0.04) s.rod([[cx, y + 14], [cx, v.room + 30]], '#b98a4a', Math.max(2, Math.round(s.k)), '#2a1a18'); s.art('clapper', 14, 26, ['#c9984a', '#7a5a34'], (p) => { p.limb(0, -22, 0, -8, 1.6, 2.2, 1); p.ell(0, -5.4, 4.6, 5, 0); p.ell(0, -23, 2.2, 2, 1); }, cx, y); }
    return { dark: 0.46 + (out < 0 ? 0 : 0.12 * ease(out, 0.6, 2)), col: '#070616', lights: l, warm: 0.4, after: () => { if (free >= 0 && free < 5) { const x = 37 + Math.sin(free * 3) * 5 - free * 13, y = 17 + free * 9 + Math.sin(free * 5) * 4; s.fire(x, y, 0.5); s.shine(x, y + 3, 10, 0.7); s.sparks(x, y, 6, 4, 12); } if (open >= 0) { s.shine(dx, 24, 30, 0.34 * ease(open, 0, 0.7), [255, 240, 190]); g.globalAlpha = 1; } if (asleep) s.shine(bx + 3, 12.6, 8 + beat * 6, 0.42 + beat * 0.3, [255, 220, 140]); } };
  },
};
/** Places where the people are smaller, because there is so much else. */
export const NEAR: Record<string, number> = { choir: 2, bell: 1.9, stair: 1.9, supper: 1.9, core: 2, storm: 2.05, loom: 2, street: 2 };
/** One of them, the way they stand there now. */
export function figure(s: Stage, v: View, f: Fig): void {
  if (f.who === 'pet') { const id = v.save.team.find((x) => v.save.owned[x]), o = id ? v.save.owned[id] : null; if (id && o) s.beast(id, f.x, { form: formOf(o.lv), skin: skinOf(o), z: 0.8 * f.z, y: f.y, flip: f.flip, n: f.n }); return; }
  if (f.wraith) { if (f.gone >= 1) return; s.g.globalAlpha = 1 - f.gone; s.beast(f.who, f.x, { form: 2, z: f.z, y: f.y, wake: f.rest, flip: f.flip, squash: 1 + f.rest * 0.05 - f.gone * 0.1, bare: f.gone > 0.4 }); s.g.globalAlpha = 1; return; }
  const low = f.act === 'write' || f.act === 'lie' || f.act === 'dangle' || f.act === 'climb' || (f.act === 'sit' && f.y > 1);
  s.who(f.as, f.x, f.act, { y: f.y, z: f.z, item: f.item, mood: f.mood, flip: f.flip, n: f.n, bare: low });
}
