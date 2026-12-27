import { SP } from '../../core/data';
import { formOf, skinOf } from '../../core/calc';
import { chapterNow } from '../../core/saga';
import type { App } from '../app';
import { FOOT, bodyOf, frameAt } from '../creatures';
import { h } from '../dom';
import { lying } from '../gear';
import { Pix, ramp, type Pt } from '../pixel';
import { LETTER, cast, within } from './letters';
import { figure } from '../portraits';
import { flame } from '../flame';
import { landOf } from '../story';
import { land, seeded } from '../world';
import { arena } from './arena';
import { dotOf } from './skin';

/** The first thing you see: your own team round a fire, in the country where your road has come, and what is watching from the trees. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const paper = (w: number, hgt: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = hgt; return [c, c.getContext('2d')!]; };

// ---------------------------------------------------------------- the name, cut out of brass
const RING = 14, HOLE = 8.4, PAD = 5;
export interface Name { img: HTMLCanvasElement; /** The middle of the ring, where the flame burns. */ ring: Pt }
const names = new Map<string, Name>();
/** WARDBOUND, with the ring you strike in for its O. Where there is no room for one line it stands in two, `k` times as large. */
export function wordmark(lines: string[] = ['WARDB*UND'], k = 1): Name {
  const key = `${lines.join()}${k}`, had = names.get(key);
  if (had) return had;
  const gap = Math.round(2 * k), O = Math.round(RING * k), high = Math.round(24 * k), room = (c: string): number => (c === '*' ? O * 2 : Math.round(LETTER[c].w * k)), wide = lines.map((t) => [...t].reduce((a, c) => a + room(c) + gap, -gap));
  const W = Math.max(...wide) + PAD * 2, step = high + Math.round(8 * k), H = O * 2 + PAD * 2 + 3 + step * (lines.length - 1), [img, g] = paper(W, H);
  let ring: Pt = [0, 0];
  lines.forEach((word, n) => {
    const m = new Uint8Array(W * H), top = PAD + (O - high / 2) + n * step;
    let x0 = Math.round((W - wide[n]) / 2);
    for (const ch of word) {
      if (ch === '*') { const cx = x0 + O, cy = top + high / 2; ring = [cx, cy]; for (let y = 0; y < H; y++) for (let x = x0; x < x0 + O * 2; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= RING * k && d > HOLE * k) m[y * W + x] = 1; } }
      else for (let y = 0; y < high; y++) for (let x = 0; x < room(ch); x++) if (within(LETTER[ch], (x + 0.5) / k, (y + 0.5) / k)) m[(y + top) * W + x + x0] = 1;
      x0 += room(ch) + gap;
    }
    g.drawImage(cast(m, W, H, top, high + 3), 0, 0);
  });
  const out = { img, ring };
  names.set(key, out);
  return out;
}

// ---------------------------------------------------------------- what stands in the camp
const TENT = (): HTMLCanvasElement => {
  const p = new Pix(74, 58, ['#b4473c', '#e8d3a6', '#5a2b2c', '#7d4c30', '#ffbe3a'].map(ramp)); p.view(37, 55, 1);
  p.limb(24, 0, 2, -50, 2.4, 2.2, 3); p.poly([[-32, 0], [-1, -46], [30, 0]], 0); p.poly([[30, 0], [-1, -46], [4, -46], [35, -2]], 0, { d: -2 });
  for (const [a, b] of [[-24, -12], [13, 20]]) p.poly([[a - 3, 0], [-1, -46], [b + 2, 0]], 1, { d: -1 }); p.poly([[-9, 0], [-1, -34], [8, 0]], 2, { t: 0 }); p.poly([[-9, 0], [-1, -34], [-14, 0]], 1); p.limb(-1, -46, -1, -54, 1.6, 1.4, 3); p.poly([[0, -54], [9, -52], [0, -49]], 4);
  return p.bake([22, 10, 34]);
};
const LOG = (n: number): HTMLCanvasElement => { const p = new Pix(n + 8, 14, ['#7d4c30', '#c98f5c'].map(ramp)); p.view((n + 8) / 2, 12, 1); p.limb(-n / 2 + 4, -4, n / 2 - 4, -4, 8, 8, 0); p.ell(n / 2 - 3.6, -4, 3, 4, 1); p.ell(n / 2 - 3.6, -4, 1.4, 2, 0, { soft: true, t: 2 }); return p.bake([22, 10, 34]); };
const PIT = (): HTMLCanvasElement => { const p = new Pix(40, 18, ['#8f8794', '#7d4c30', '#3a2030'].map(ramp)); p.view(20, 15, 1); p.ell(0, -3, 15, 5, 2, { t: 0 }); for (const [x, y] of [[-14, -3], [-10, -6], [-3, -7.6], [5, -7.4], [11, -5.6], [14, -2.4]]) p.ell(x, y, 3.4, 2.6, 0, { d: -1 }); p.limb(-9, -2, 8, -7, 4, 3.4, 1); p.limb(9, -2, -8, -7, 4, 3.4, 1); for (const [x, y] of [[-9, -0.6], [-1, 0.6], [8, -0.4]]) p.ell(x, y, 4, 2.8, 0); return p.bake([22, 10, 34]); };
const POST = (): HTMLCanvasElement => { const p = new Pix(30, 60, ['#7d4c30', '#ffcf5e', '#5a4a78'].map(ramp)); p.view(12, 57, 1); p.limb(-4, 0, -4, -50, 3.6, 3, 0); p.limb(-5, -49, 9, -49, 2.6, 2.4, 0); p.limb(-4, -40, 3, -48, 1.8, 1.8, 0); p.limb(8, -48, 8, -44, 1, 1, 2); p.poly([[3, -42], [8, -46], [13, -42]], 2); p.poly([[4, -31], [4, -42], [12, -42], [12, -31]], 1, { t: 4 }); p.ell(8, -36, 2, 3.4, 1, { soft: true, t: 3 }); p.limb(3, -30.5, 13, -30.5, 2, 2, 2); return p.bake([22, 10, 34]); };

export function nightCamp(app: App): HTMLCanvasElement {
  const s = app.s, cv = h('canvas', { class: 'campnight', 'aria-hidden': 'true' }), g = cv.getContext('2d')!, id = `${landOf(chapterNow(s)).replace(/2$/, '')}2`, calm = !s.opts.shake;
  const team = s.team.filter((x) => s.owned[x]).map((x) => ({ id: x, form: formOf(s.owned[x].lv), skin: skinOf(s.owned[x]), fly: SP[x].el === 'storm' })), parts = { tent: TENT(), logL: LOG(58), pit: PIT(), post: POST() };
  // Wren sits here as long as he can. After that his place stays free, with the lantern on it.
  const wren = s.best < 30;
  // Where the name hangs, and where everybody finds a place: beside each other on something wide, behind each other on a phone held upright.
  let name = wordmark(), k = 1, nx = 0, ny = 0, seats: Pt[] = [], log = 62, tent: Pt = [0, 0], post: Pt = [0, 0];
  let W = 0, H = 0, fx = 0, fy = 0, base: HTMLCanvasElement | null = null, dark: HTMLCanvasElement[] = [], glow: HTMLCanvasElement[] = [], eyes: [number, number, number, string][] = [], size = '';
  function build(): void {
    const q = Math.min(3, window.devicePixelRatio || 1), w = Math.round(innerWidth * q), hgt = Math.round(innerHeight * q), z = dotOf(w, hgt);
    if (size === `${w}x${hgt}`) return;
    size = `${w}x${hgt}`; W = Math.ceil(w / z); H = Math.ceil(hgt / z); cv.width = W; cv.height = H; cv.style.width = `${(W * z) / q}px`; cv.style.height = `${(H * z) / q}px`;
    const tall = H > W * 1.15, flat = lying(), TWO = ['WARD', 'B*UND'];
    k = tall ? Math.max(1, Math.min(1.8, Math.floor(((W - 34) / 113) * 10) / 10)) : flat ? Math.max(1, Math.min(1.8, Math.floor(((H * 0.52 - 13) / 60) * 10) / 10)) : 1;
    name = tall || flat ? wordmark(TWO, k) : wordmark();
    const gy = Math.round(H * (tall ? 0.52 : 0.56)), a = arena(id, W, H, gy, [H, 3]), [c, b] = paper(W, H), r = seeded(41), safe = flat ? Math.round((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0) * q / z) : 0;
    fx = Math.round(flat ? W - 122 : W * 0.5); fy = Math.round(H * (tall ? 0.66 : flat ? 0.8 : 0.785));
    nx = flat ? safe + Math.max(9, Math.round((fx - 104 - safe - name.img.width) / 2)) : Math.round((W - name.img.width) / 2); ny = Math.round(H * (flat ? 0.05 : tall ? 0.06 : 0.075));
    log = tall ? 56 : 62; tent = tall ? [fx - 58, fy - 26] : [fx - (flat ? 62 : W * 0.29), fy - 20]; post = tall ? [fx + 70, fy - 26] : [fx + (flat ? 62 : W * 0.31), fy - (flat ? 30 : 13)];
    seats = tall ? [[fx + 26, fy - 22], [fx + 63, fy + 14], [fx + 14, fy + 47]] : flat ? [[fx + 24, fy - 24], [fx + 50, fy + 12], [fx + 92, fy - 6]] : [[fx + 26, fy - 19], [fx + 58, fy + 6], [fx + 106 + (W > 280 ? 4 : 0), fy - 5]];
    // The words under the name know where it ends.
    const css = document.documentElement.style; css.setProperty('--name-x', `${(nx * z) / q}px`); css.setProperty('--name-w', `${(name.img.width * z) / q}px`); css.setProperty('--name-b', `${((ny + name.img.height) * z) / q}px`);
    // The moon hangs beside the name instead of behind it.
    const moon = Math.round(((tall ? 0.9 : 0.945) - (land(id).theme.sun?.x ?? 0.6)) * W / 4) * 4; for (const k of [moon - W + (W % 4), moon]) b.drawImage(a.sky, k, Math.round(H * -0.1)); b.drawImage(a.sky, 0, a.sky.height - 14, W, 14, 0, a.sky.height - 14, W, 14);
    land(id).layers.forEach((x, i) => { for (let k = -60 - i * 50; k < W; k += x.width) b.drawImage(x, k, gy - 100); });
    b.drawImage(a.far, -20, 0); b.drawImage(a.ground, 0, gy); b.drawImage(a.woods, -8, 0);
    b.drawImage(parts.tent, Math.round(tent[0] - 37), Math.round(tent[1]) - 54); b.drawImage(parts.post, Math.round(post[0] - 12), Math.round(post[1]) - 57);
    base = c;
    // The light of the fire, in steps, with the lantern as a second, smaller one.
    const lx = post[0] - 4, ly = post[1] - 35, R = tall ? 92 : flat ? 100 : Math.min(W * 0.36, 104);
    [dark, glow] = [0, 1, 2].reduce<[HTMLCanvasElement[], HTMLCanvasElement[]]>((all, n) => {
      const [d1, g1] = paper(W, H), [d2, g2] = paper(W, H), i1 = g1.createImageData(W, H), i2 = g2.createImageData(W, H), k = R * (1 + n * 0.045);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = Math.hypot(x - fx, (y - fy + 8) * 1.45) / k, v = Math.hypot(x - lx, (y - ly) * 1.1) / (k * 0.4), near = Math.min(u, v + 0.18), i = (y * W + x) * 4, high = Math.max(0, Math.min(1, (y - gy + 58) / 54)), step = (q: number, m: number): number => { const e = Math.max(0, Math.min(1, q)) * m; return Math.min(m, Math.floor(e) + (e % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)) / m; };
        i1.data[i] = 10; i1.data[i + 1] = 6; i1.data[i + 2] = 34; i1.data[i + 3] = Math.round(255 * step((near - 0.4) / 0.85, 11) * (0.2 + 0.6 * high));
        i2.data[i] = 255; i2.data[i + 1] = 138; i2.data[i + 2] = 48; i2.data[i + 3] = Math.round(255 * step(1 - near / 0.95, 8) * 0.36);
      }
      g1.putImageData(i1, 0, 0); g2.putImageData(i2, 0, 0); all[0].push(d1); all[1].push(d2);
      return all;
    }, [[], []]);
    eyes = Array.from({ length: 9 }, (_, i) => [Math.round(((i < 5 ? 0.02 + i * 0.055 : 0.76 + (i - 5) * 0.058) + r() * 0.03) * W), Math.round(gy - 6 + r() * 14), r() * 9, ['#ff7a8c', '#ffd98a', '#9ff0d8'][i % 3]]);
  }
  const pose = (img: HTMLCanvasElement, x: number, y: number, flip: boolean): void => { g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); g.drawImage(img, -Math.round(img.width / 2), -img.height); g.restore(); };
  const shade = (x: number, y: number, w: number): void => { g.fillStyle = 'rgba(16,6,30,.45)'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), w, Math.max(2, w * 0.26), 0, 0, 6.3); g.fill(); };
  function draw(t: number): void {
    build();
    // The fire catches, and only then do you see who is there.
    const lit = calm ? 1 : Math.min(1, Math.max(0, (t - 0.15) / 0.75)), n = [0, 1, 0, 2, 1, 0, 2, 1][Math.floor(t * 7) % 8];
    g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.drawImage(base!, 0, 0);
    // The eyes in the trees keep out of the light.
    for (const [x, y, p, c] of eyes) { const q = (t * 0.6 + p) % 9; if (q < 6 && !(q % 2.6 < 0.09)) { g.fillStyle = c; g.fillRect(x, y, 2, 1); g.fillRect(x + 5, y, 2, 1); } }
    const back = team[2], side = [team[0], team[1]];
    if (back) { const [bw] = bodyOf(back.id, back.form, back.skin), [X, Y] = seats[0]; shade(X, Y, bw * 0.34); pose(frameAt(back.id, back.form, back.skin, 0.8, Math.floor(t * 5)), X, Y + Math.round(FOOT * 0.6), true); }
    // On the log: Wren, and you.
    const sit = Math.round(fx - log), y0 = fy - 1, sway = (k: number): number => (Math.sin(t * 1.7 + k) > 0.6 ? 1 : 0);
    shade(sit, y0 + 5, 34); pose(figure(wren ? 'wren' : 'lantern', 0), sit - 15, y0 + 1 + (wren ? sway(0) : -5), false); pose(figure('you', 0), sit + 14, y0 + 1 + sway(2), false); g.drawImage(parts.logL, sit - 33, y0 - 6);
    shade(fx, fy + 6, 18); const near = (i: number): void => { const x = side[i]; if (!x) return; const [bw] = bodyOf(x.id, x.form, x.skin), [X, Y] = seats[i + 1]; shade(X, Y, bw * 0.38); pose(frameAt(x.id, x.form, x.skin, 0.9, Math.floor(t * 5 + i * 2)), X, Y + FOOT - 1, true); };
    near(0); near(1); g.drawImage(parts.pit, fx - 20, fy - 7);
    // Night over everything, except where the light reaches.
    if (lit < 1) { g.globalAlpha = (1 - lit) * 0.8; g.fillStyle = '#0a0622'; g.fillRect(0, 0, W, H); }
    g.globalAlpha = 1; g.drawImage(dark[n], 0, 0); g.globalAlpha = lit; g.globalCompositeOperation = 'overlay'; g.drawImage(glow[n], 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (lit > 0.05) flame(g, fx, fy + 1, 0.5 + 1.25 * lit, t, false);
    for (let i = 0; i < 16; i++) { const q = (t * (0.16 + (i % 4) * 0.03) + i * 0.27) % 1; if (q > lit) continue; g.fillStyle = q < 0.4 ? '#ffe9a0' : q < 0.7 ? '#ff9a3c' : '#c9482c'; g.fillRect(Math.round(fx - 7 + ((i * 5) % 15) + Math.sin(q * 7 + i) * (3 + q * 9)), Math.round(fy - 14 - q * H * 0.5), 1, 1); }
    // The name. Every other breath the ring in it sends out a ward.
    const cx = nx + name.ring[0], cy = ny + name.ring[1], beat = (t % 3.2) / 1.5;
    if (beat < 1 && !calm) { const R = RING * k + beat * 46, dots = Math.round(R * 4); for (let i = 0; i < dots; i++) { if (BAYER[i % 16] < beat * 1.05) continue; const a = (i / dots) * 6.2832; g.fillStyle = beat < 0.4 ? '#ffe99c' : '#ffbe3a'; g.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1); } }
    g.fillStyle = '#1b0b26'; g.beginPath(); g.arc(cx, cy, HOLE * k + 0.4, 0, 6.3); g.fill(); g.fillStyle = '#5a2130'; g.beginPath(); g.arc(cx, cy + 1, 5.5 * k, 0, 6.3); g.fill();
    flame(g, cx, cy + Math.round(6 * k), 0.95 * k, t + 0.4, false); g.drawImage(name.img, nx, ny);
  }
  let t = 0, last = 0, seen = false;
  const step = (ms: number): void => {
    if (!cv.isConnected) { if (!seen) requestAnimationFrame(step); return; }
    seen = true;
    if (ms - last > 60) { t += Math.min(0.15, last ? (ms - last) / 1000 : 0); last = ms; draw(t); }
    requestAnimationFrame(step);
  };
  draw(0);
  requestAnimationFrame(step);
  return cv;
}
