import type { Battle, Mark } from '../core/battle';
import { BEAT } from '../core/battle';
import { EL_NAME, type Ward } from '../core/data';
import { EL_COLOR, EL_DARK, glyphPath } from './theme';

/** The canvas reaches under its neighbours so incoming rings are never cut off. */
const TOP = 34, BOTTOM = 14;

interface Fx { el: Ward; mark: Mark | 'early'; t: number }

/**
 * The ward buttons. A ring closes in on the button you need and meets its edge at the moment to tap,
 * so what to press and when to press it are in the same place, right under the thumb.
 */
export class Pad {
  private g: CanvasRenderingContext2D;
  private fx: Fx[] = [];
  private press: Partial<Record<Ward, number>> = {};
  private beat = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  /** Highlight one ward during the first lesson. */
  hint: Ward | null = null;

  constructor(readonly cv: HTMLCanvasElement, private onTap: (w: Ward) => void, private wards: () => Ward[]) {
    this.g = cv.getContext('2d')!;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const list = wards();
      const i = Math.max(0, Math.min(list.length - 1, Math.floor(((e.clientX - r.left) / r.width) * list.length)));
      this.onTap(list[i]);
    });
  }
  resize(): void {
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.w = this.cv.clientWidth;
    this.h = this.cv.clientHeight;
    const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr);
    if (this.cv.width !== W || this.cv.height !== H) {
      this.cv.width = W;
      this.cv.height = H;
    }
  }
  tapped(el: Ward): void {
    this.press[el] = 1;
  }
  mark(el: Ward, mark: Mark | 'early'): void {
    this.fx.push({ el, mark, t: 0 });
    if (this.fx.length > 10) this.fx.shift();
  }
  pulse(): void {
    this.beat = 1;
  }

  frame(dt: number, b: Battle): void {
    const g = this.g, { w, h } = this;
    if (w < 10 || h < 10) return;
    this.beat = Math.max(0, this.beat - dt * 3.4);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const list = this.wards();
    const col = w / list.length;
    const in_ = h - TOP - BOTTOM;
    const label = in_ > 118;
    const R = Math.min(in_ * (label ? 0.33 : 0.4), col * 0.37, 52);
    const cy = TOP + (label ? in_ * 0.43 : in_ * 0.5);
    const far = Math.min(cy - R - 4, col * 0.62);
    const cx = (el: Ward): number => (list.indexOf(el) + 0.5) * col;

    for (const el of list) {
      const x = cx(el);
      const p = (this.press[el] = Math.max(0, (this.press[el] ?? 0) - dt * 7));
      const r = R * (1 - p * 0.09);
      const y = cy + p * 4;
      g.fillStyle = EL_DARK[el];
      this.disc(x, cy + 6, r);
      g.fillStyle = EL_COLOR[el];
      this.disc(x, y, r);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.beginPath();
      g.arc(x, y, r * 0.86, Math.PI * 1.12, Math.PI * 1.88);
      g.arc(x, y + r * 0.2, r * 0.9, Math.PI * 1.82, Math.PI * 1.18, true);
      g.fill();
      const s = (r * 1.12) / 24;
      g.save();
      g.translate(x - 12 * s, y - 12 * s);
      g.scale(s, s);
      g.fillStyle = 'rgba(40,14,30,0.28)';
      g.translate(0, 1.6);
      g.fill(glyphPath(el), 'evenodd');
      g.translate(0, -1.6);
      g.fillStyle = '#fff';
      g.fill(glyphPath(el), 'evenodd');
      g.restore();
      if (label) {
        g.fillStyle = 'rgba(255,246,232,0.72)';
        g.font = '700 13px "Baloo 2", system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(EL_NAME[el], x, cy + R + 23);
      }
      if (this.hint === el) {
        g.strokeStyle = '#fff';
        g.lineWidth = 4;
        g.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 120);
        this.ring(x, cy, R + 8);
        g.globalAlpha = 1;
      }
    }

    for (const a of b.attacks) {
      if (a.mark !== 'fly') continue;
      const total = a.land - a.born;
      const q = (b.t - a.born) / total;
      if (q < 0) continue;
      const el = a.fake && q < 0.5 ? a.fake : a.el;
      if (!list.includes(el)) continue;
      const x = cx(el);
      const left = a.land - b.t;
      const near = left < 0.13 && left > -0.13;
      const r = R + Math.max(-6, (left / (3 * BEAT)) * far);
      g.globalAlpha = Math.min(1, q * 5) * (left < 0 ? Math.max(0, 1 + left * 4) : 1);
      g.strokeStyle = near ? '#ffffff' : '#fff3d6';
      g.lineWidth = near ? 7 : 4.5;
      this.ring(x, cy, r);
      if (!near) {
        g.strokeStyle = EL_COLOR[el];
        g.lineWidth = 2;
        this.ring(x, cy, r + 3.4);
      }
      if (a.fake && q >= 0.5 && q < 0.68) {
        g.globalAlpha = (0.68 - q) * 5;
        g.fillStyle = '#fff';
        this.disc(x, cy, R);
      }
      g.globalAlpha = 1;
    }

    for (const f of this.fx) {
      f.t += dt * 2.1;
      if (f.t >= 1) continue;
      const x = cx(f.el);
      const [text, color] = f.mark === 'perfect' ? ['PERFECT', '#fff07a'] : f.mark === 'good' ? ['Good', '#ffffff'] : f.mark === 'auto' ? ['Auto', '#c9f7c0'] : f.mark === 'early' ? ['Early', '#ffb59a'] : ['Miss', '#ff8d8d'];
      g.globalAlpha = 1 - Math.max(0, f.t - 0.5) * 2;
      if (f.mark === 'perfect') {
        g.strokeStyle = '#fff07a';
        g.lineWidth = 9 * (1 - f.t);
        this.ring(x, cy, R + f.t * R * 0.9);
      }
      g.font = `800 ${f.mark === 'perfect' ? 21 : 16}px "Baloo 2", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = 5;
      g.strokeStyle = '#2a1230';
      const y = cy - R - 4 - f.t * 12;
      g.strokeText(text, x, Math.max(16, y));
      g.fillStyle = color;
      g.fillText(text, x, Math.max(16, y));
      g.globalAlpha = 1;
    }
    this.fx = this.fx.filter((f) => f.t < 1);
  }
  private disc(x: number, y: number, r: number): void {
    this.g.beginPath();
    this.g.arc(x, y, r, 0, 6.3);
    this.g.fill();
  }
  private ring(x: number, y: number, r: number): void {
    if (r <= 0) return;
    this.g.beginPath();
    this.g.arc(x, y, r, 0, 6.3);
    this.g.stroke();
  }
}
