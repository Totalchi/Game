import type { RegaliaId } from '../core/regalia';

/** What regalia do around a creature: drifting bits, a blow of their own, and the picture that crosses the screen at an ultimate. */
type G = CanvasRenderingContext2D;
export type Shape = 'square' | 'star' | 'feather' | 'petal' | 'shard' | 'gear' | 'flake' | 'moth';
export interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; color: string; g: number; shape?: Shape; rot?: number }
interface Flair { shape: Shape; colors: string[]; glow: string; sky: [string, string, string]; falls: boolean }
export const FLAIR: Record<RegaliaId, Flair> = {
  eclipse: { shape: 'square', colors: ['#c03ad0', '#ff8a32', '#5a1a8a'], glow: '#8a2ad0', sky: ['#050208', '#3a0a4a', '#ff6a2a'], falls: false },
  starborn: { shape: 'star', colors: ['#ffffff', '#a99aff', '#70e8ff'], glow: '#6a5aff', sky: ['#070520', '#2c1a78', '#a848c8'], falls: false },
  seraph: { shape: 'feather', colors: ['#ffffff', '#fff2cc', '#dcecff'], glow: '#ffe79a', sky: ['#7a5a2a', '#e8c878', '#fffbe8'], falls: true },
  molten: { shape: 'square', colors: ['#ffd23c', '#ff8a1c', '#ff4a10'], glow: '#ff6a14', sky: ['#1a0806', '#8a1c08', '#ff9a24'], falls: false },
  rose: { shape: 'shard', colors: ['#ff5a80', '#5aa8ff', '#ffd05a', '#b070ff', '#50d890'], glow: '#ff7ab0', sky: ['#0e0a1c', '#4a1a6a', '#e04a80'], falls: true },
  clockwork: { shape: 'gear', colors: ['#e6b254', '#bb5a34', '#b0fff0'], glow: '#50e6d0', sky: ['#1c100c', '#6a3a18', '#e0a850'], falls: true },
  springs: { shape: 'petal', colors: ['#ffc6d8', '#f795b5', '#fff0f4'], glow: '#ffb0cc', sky: ['#5a2a4a', '#e07a9c', '#fff0e8'], falls: true },
  moonlit: { shape: 'moth', colors: ['#fff6d8', '#f0dfb0', '#bfe6e4'], glow: '#a4dfdc', sky: ['#04141f', '#17566c', '#f4e9b8'], falls: false },
  winter: { shape: 'flake', colors: ['#ffffff', '#b4e6fa', '#8ab8ff'], glow: '#7ad0ff', sky: ['#0c1e4a', '#2a70b8', '#dff6ff'], falls: true },
};
const any = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
export function fling(id: RegaliaId, x: number, y: number, n: number, speed: number, up = 30): Bit[] {
  const f = FLAIR[id];
  return Array.from({ length: n }, () => { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, t: 0, life: 0.5 + Math.random() * 0.5, size: 1.6 + Math.random() * 2, color: any(f.colors), g: f.falls ? 90 : 20, shape: f.shape, rot: a }; });
}
/** A bit that drifts off a creature standing at x, y. */
export function drift(id: RegaliaId, x: number, y: number, k = 1): Bit {
  const f = FLAIR[id], px = x + (Math.random() - 0.5) * 44 * k;
  return f.falls ? { x: px, y: y - (34 + Math.random() * 16) * k, vx: 4 - Math.random() * 10, vy: 9 + Math.random() * 9, t: 0, life: 2.2, size: 1.2 + Math.random() * 1.3, color: any(f.colors), g: 0, shape: f.shape, rot: Math.random() * TAU }
    : { x: px, y: y - Math.random() * 34 * k, vx: 0, vy: -10 - Math.random() * 14, t: 0, life: 1.1, size: 1 + Math.random() * 1.3, color: any(f.colors), g: -6, shape: f.shape, rot: 0 };
}
export function drawBit(g: G, p: Bit): void {
  g.fillStyle = p.color;
  const s = p.size;
  if (!p.shape || p.shape === 'square') { g.fillRect(p.x - s / 2, p.y - s / 2, s, s); return; }
  g.save();
  g.translate(p.x, p.y);
  if (p.shape === 'star') { const q = s * (0.7 + 0.5 * Math.sin(p.t * 16 + (p.rot ?? 0))); g.fillRect(-q * 1.5, -0.35, q * 3, 0.7); g.fillRect(-0.35, -q * 1.5, 0.7, q * 3); g.fillRect(-q / 2.6, -q / 2.6, q / 1.3, q / 1.3); g.restore(); return; }
  g.rotate((p.rot ?? 0) + (p.shape === 'gear' ? p.t * 5 : Math.sin(p.t * 3 + (p.rot ?? 0)) * 0.9));
  g.beginPath();
  if (p.shape === 'moth') { const w = 0.25 + 0.75 * Math.abs(Math.sin(p.t * 17 + (p.rot ?? 0))); for (const d of [-1, 1]) { g.moveTo(0, 0); g.lineTo(d * s * 1.7 * w, -s * 1.3); g.lineTo(d * s * 1.9 * w, 0); g.lineTo(d * s * w, s); g.lineTo(0, s * 0.4); } }
  else if (p.shape === 'feather') { g.moveTo(-s * 1.7, 0); g.quadraticCurveTo(0, -s * 0.85, s * 1.9, 0); g.quadraticCurveTo(0, s * 0.6, -s * 1.7, 0); }
  else if (p.shape === 'petal') { g.moveTo(-s, 0); g.quadraticCurveTo(0, -s, s, -s * 0.2); g.lineTo(s * 0.7, s * 0.15); g.quadraticCurveTo(0, s * 0.8, -s, 0); }
  else if (p.shape === 'shard') { g.moveTo(-s, -s * 0.4); g.lineTo(s * 0.5, -s); g.lineTo(s, s * 0.6); g.lineTo(-s * 0.3, s * 0.7); }
  else if (p.shape === 'flake') { for (let i = 0; i < 3; i++) { g.rotate(TAU / 6); g.rect(-s, -0.3, s * 2, 0.6); } }
  else { for (let i = 0; i < 16; i++) { const r = i % 4 < 2 ? s * 1.15 : s * 0.8, a = (i / 16) * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.moveTo(s * 0.35, 0); g.arc(0, 0, s * 0.35, 0, TAU, true); }
  g.fill();
  g.restore();
}
const out = (t: number): number => 1 - (1 - t) ** 3;
const spike = (g: G, x: number, y: number, a: number, len: number, w: number): void => { const c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(x - s * w, y + c * w); g.lineTo(x + c * len, y + s * len); g.lineTo(x + s * w, y - c * w); g.fill(); };
/** The blow itself. t runs from 0 to 1, (x, y) is the middle of whoever is hit, `floor` the ground below it. */
export function drawBlow(g: G, id: RegaliaId, t: number, x: number, y: number, floor: number, k: number): void {
  const o = out(Math.min(1, t * 1.8)), fade = Math.min(1, (1 - t) * 2.2), f = FLAIR[id];
  g.save();
  g.globalAlpha = fade;
  if (id === 'eclipse') {
    // The light goes out, and then it comes back all at once.
    const r = (t < 0.45 ? out(t / 0.45) * 22 : 22 * (1 - (t - 0.45) * 0.7)) * k;
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#ff8a32' : '#c03ad0'; spike(g, x, y, (i / 18) * TAU + t * 1.4, r * (1.3 + 0.5 * Math.sin(i * 5 + t * 14)), 2.6 * k); }
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, y, r * 1.08, 0, TAU); g.fill();
    g.fillStyle = '#07030d'; g.beginPath(); g.arc(x + 0.8, y + 0.8, r * 0.97, 0, TAU); g.fill();
  } else if (id === 'starborn') {
    for (let i = 0; i < 6; i++) { const q = Math.max(0, Math.min(1, t * 2.4 - i * 0.12)), sx = x - (52 - i * 13) * k, sy = y - 66 * k, px = sx + (x + (i - 2.5) * 4 - sx) * q, py = sy + (y + (i % 3) * 5 - sy) * q; if (q <= 0 || q >= 1) continue; const gr = g.createLinearGradient(px - (px - sx) * 0.5, py - (py - sy) * 0.5, px, py); gr.addColorStop(0, 'rgba(120,100,255,0)'); gr.addColorStop(1, '#ffffff'); g.strokeStyle = gr; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(px - (px - sx) * 0.5, py - (py - sy) * 0.5); g.lineTo(px, py); g.stroke(); }
    g.fillStyle = '#a99aff'; for (let i = 0; i < 4; i++) spike(g, x, y, (i / 4) * TAU, 40 * o * k, 3.4 * k * (1 - t));
    g.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) spike(g, x, y, (i / 8) * TAU, (i % 2 ? 16 : 30) * o * k, 2 * k * (1 - t));
  } else if (id === 'seraph') {
    const w = (t < 0.2 ? t / 0.2 : 1 - (t - 0.2) * 0.9) * 17 * k;
    for (const [c, q, a] of [['#ffe79a', 1.5, 0.35], ['#fff4c8', 1, 0.6], ['#ffffff', 0.5, 0.95]] as const) { const gr = g.createLinearGradient(0, floor - 110 * k, 0, floor); gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(0.35, c); gr.addColorStop(1, c); g.globalAlpha = fade * a; g.fillStyle = gr; g.fillRect(x - w * q, floor - 110 * k, w * q * 2, 110 * k); }
    g.globalAlpha = fade; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * k; for (const q of [1, 1.6]) { g.beginPath(); g.ellipse(x, floor, 24 * o * k * q, 6 * o * k * q, 0, 0, TAU); g.stroke(); }
  } else if (id === 'molten') {
    for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, h = (46 - Math.abs(q) * 26) * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.8) * k, bx = x + q * 20 * k; for (const [c, s] of [['#c8300c', 1], ['#ff8a1c', 0.72], ['#fff3b0', 0.38]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(bx - 5 * k * s, floor); g.quadraticCurveTo(bx - 5 * k * s, floor - h * 0.6 * s, bx + Math.sin(t * 20 + i) * 3, floor - h * s); g.quadraticCurveTo(bx + 5 * k * s, floor - h * 0.5 * s, bx + 5 * k * s, floor); g.fill(); } }
  } else if (id === 'rose') {
    const r = 30 * o * k;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.8, m = t > 0.55 ? (t - 0.55) * 30 * k : 0, cx = x + Math.cos(a) * m, cy = y + Math.sin(a) * m; g.fillStyle = f.colors[i % 5]; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25); g.quadraticCurveTo(cx + Math.cos(a - 0.36) * r * 0.75, cy + Math.sin(a - 0.36) * r * 0.75, cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.quadraticCurveTo(cx + Math.cos(a + 0.36) * r * 0.75, cy + Math.sin(a + 0.36) * r * 0.75, cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25); g.fill(); g.strokeStyle = '#120c1c'; g.lineWidth = 0.9; g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5 * k * (1 - t), 0, TAU); g.fill();
  } else if (id === 'clockwork') {
    for (const [r, n, s, c] of [[25, 14, 1, '#e6b254'], [15, 10, -1.6, '#bb5a34']] as const) { const q = r * o * k; g.save(); g.translate(x, y); g.rotate(s * t * 3.2); g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * TAU, l = i % 4 < 2 ? q * 1.16 : q; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.moveTo(q * 0.74, 0); g.arc(0, 0, q * 0.74, 0, TAU, true); g.fill(); g.strokeStyle = '#3a1d0e'; g.lineWidth = 0.8; g.stroke(); g.restore(); }
    g.fillStyle = '#b0fff0'; for (let i = 0; i < 8; i++) spike(g, x, y, (i / 8) * TAU + 0.4, 22 * o * k, 1.6 * k * (1 - t));
  } else if (id === 'springs') {
    for (let i = 0; i < 34; i++) { const q = i / 34, a = q * 9 + t * 7, r = (6 + q * 30) * o * k; drawBit(g, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.72, vx: 0, vy: 0, t, life: 1, size: (3.4 - q * 1.6) * k, color: f.colors[i % 3], g: 0, shape: 'petal', rot: a }); }
    g.strokeStyle = '#ffd75a'; g.lineWidth = 1.6 * k * (1 - t); g.lineCap = 'round'; g.beginPath(); for (const a of [0.3, 1.5, 2.6, 3.9, 5.2]) { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 11 * o * k, y + Math.sin(a) * 11 * o * k); g.lineTo(x + Math.cos(a + 0.35) * 22 * o * k, y + Math.sin(a + 0.35) * 22 * o * k); } g.stroke();
  } else if (id === 'moonlit') {
    // The moon comes down into the water, and the water closes over it.
    const q = Math.min(1, t / 0.38), my = y - 78 * k * (1 - q * q), r = 17 * k * (t < 0.38 ? 1 : Math.max(0, 1 - (t - 0.38) * 2.4));
    if (t > 0.34) {
      const w = out(Math.min(1, (t - 0.34) * 1.9));
      g.strokeStyle = '#a4dfdc'; for (let i = 0; i < 3; i++) { const e = w * (18 + i * 15) * k; g.lineWidth = (3 - i * 0.7) * k * (1 - w * 0.6); g.beginPath(); g.ellipse(x, floor, e, e * 0.26, 0, 0, TAU); g.stroke(); }
      for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 2, u = x + a * 34 * w * k, v = floor - (Math.sin(w * Math.PI) * (40 - Math.abs(a) * 22)) * k; g.fillStyle = i % 3 ? '#a4dfdc' : '#fffdf0'; g.beginPath(); g.ellipse(u, v, 1.5 * k, 3.4 * k * (1 - w * 0.6), a * 0.6, 0, TAU); g.fill(); }
    }
    if (r > 0.5) {
      const gl = g.createRadialGradient(x, my, r * 0.6, x, my, r * 2.4); gl.addColorStop(0, 'rgba(244,239,210,.55)'); gl.addColorStop(1, 'rgba(164,223,220,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, my, r * 2.4, 0, TAU); g.fill();
      g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(x, my, r, 0, TAU); g.fill();
      g.fillStyle = '#d5d8cc'; for (const [u, v, s] of [[-0.35, -0.3, 0.22], [0.35, 0.1, 0.18], [-0.1, 0.45, 0.13]] as const) { g.beginPath(); g.arc(x + u * r, my + v * r, s * r, 0, TAU); g.fill(); }
    }
  } else {
    for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, h = (44 - Math.abs(q) * 24) * out(Math.max(0, Math.min(1, t * 4 - Math.abs(q) * 0.8))) * k, bx = x + q * 23 * k, a = q * 0.42; for (const [c, w, l] of [['#2a6cb8', 5, 1], ['#b4e6fa', 3.4, 0.94], ['#ffffff', 1.3, 0.8]] as const) { g.fillStyle = c; spike(g, bx, floor, -Math.PI / 2 + a, h * l, w * k); } }
  }
  g.restore();
}
/** The picture that crosses the screen before an ultimate. */
export function drawCut(g: G, id: RegaliaId, img: HTMLCanvasElement, t: number, W: number, H: number): void {
  const f = FLAIR[id], open = t < 0.16 ? out(t / 0.16) : t > 0.84 ? 1 - (t - 0.84) / 0.16 : 1, hh = Math.min(H * 0.4, 84) * open, y = H * 0.5;
  if (hh < 1) return;
  g.save();
  g.beginPath(); g.moveTo(0, y - hh / 2 + 9 * open); g.lineTo(W, y - hh / 2 - 9 * open); g.lineTo(W, y + hh / 2 - 9 * open); g.lineTo(0, y + hh / 2 + 9 * open); g.closePath();
  g.fillStyle = f.sky[2]; g.fill();
  g.beginPath(); g.moveTo(0, y - hh / 2 + 11.5 * open); g.lineTo(W, y - hh / 2 - 6.5 * open); g.lineTo(W, y + hh / 2 - 11.5 * open); g.lineTo(0, y + hh / 2 + 6.5 * open); g.closePath();
  g.clip();
  const sky = g.createLinearGradient(0, 0, W, 0);
  sky.addColorStop(0, f.sky[0]); sky.addColorStop(0.55, f.sky[1]); sky.addColorStop(1, f.sky[2]);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 20; i++) { const v = 260 + (i % 5) * 90, l = 26 + (i * 13) % 40, x = W + 40 - ((i * 57 + t * v) % (W + 110)), yy = y - hh / 2 + ((i * 29) % 97) / 97 * hh; g.globalAlpha = 0.22 + (i % 3) * 0.14; g.fillStyle = i % 4 ? '#ffffff' : f.colors[1]; g.fillRect(x, yy, l, i % 4 ? 0.8 : 1.6); }
  g.globalAlpha = 1;
  for (let i = 0; i < 16; i++) drawBit(g, { x: (i * 41 + t * 120 * (1 + (i % 3))) % W, y: y - hh / 2 + ((i * 37) % 89) / 89 * hh, vx: 0, vy: 0, t: t * 2 + i, life: 9, size: 1.6 + (i % 3), color: f.colors[i % f.colors.length], g: 0, shape: f.shape, rot: i });
  const k = Math.max(1.5, (hh / img.height) * 1.35), slide = t < 0.3 ? out(t / 0.3) : 1 + (t - 0.3) * 0.14, x = -img.width * k * 0.5 + (W * 0.46 + img.width * k * 0.5) * slide;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, x - (img.width * k) / 2, y + hh / 2 + 10 - img.height * k, img.width * k, img.height * k);
  if (t < 0.12) { g.globalAlpha = 1 - t / 0.12; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
  g.restore();
}
