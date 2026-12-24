/** A tiny pixel-art rasteriser: shapes are shaded in five tones, get a rim where they overlap, and one shared outline. */
export type RGB = [number, number, number];
export type Ramp = RGB[];

export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Shadows lean toward plum, highlights toward warm light. That hue shift is most of what makes it look painted. */
export function ramp(base: string): Ramp {
  const b = hex(base);
  return [mix(b, [26, 12, 36], 0.8), mix(b, [48, 20, 66], 0.52), mix(b, [70, 30, 80], 0.2), b, mix(b, [255, 236, 196], 0.22 + 0.26 * ((b[0] + b[1] + b[2]) / 765))];
}

export type Pt = [number, number];
export interface Opt {
  /** Fixed tone 0-4 instead of shading. */
  t?: number;
  /** Skip the dark rim against whatever is behind. */
  soft?: boolean;
  /** Shift every tone. */
  d?: number;
}

export class Pix {
  readonly m: Int8Array;
  readonly tone: Uint8Array;
  /** Where the highest eye is, so a crown knows where to sit. */
  eyeAt: Pt | null = null;
  private sx = 1;
  private ox = 0;
  private oy = 0;
  constructor(readonly w: number, readonly h: number, private ramps: Ramp[]) {
    this.m = new Int8Array(w * h).fill(-1);
    this.tone = new Uint8Array(w * h);
  }
  /** Scale around the feet, so evolved forms grow upward from the ground. */
  view(cx: number, base: number, scale: number): void {
    this.sx = scale;
    this.ox = cx;
    this.oy = base;
  }
  private X = (x: number): number => this.ox + x * this.sx;
  private Y = (y: number): number => this.oy + (y - this.lift) * this.sx;
  private lift = 0;
  /** Everything drawn after this floats v units higher. */
  up(v: number): this {
    this.lift = v;
    return this;
  }
  private put(x: number, y: number, mat: number, tone: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    this.m[i] = mat;
    this.tone[i] = tone < 0 ? 0 : tone > 4 ? 4 : tone;
  }
  private fill(x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, mat: number, shade: (x: number, y: number) => number, o: Opt): void {
    const before = o.soft ? null : this.m.slice();
    const ax = Math.floor(x0) - 1, ay = Math.floor(y0) - 1, bx = Math.ceil(x1) + 1, by = Math.ceil(y1) + 1;
    for (let y = ay; y <= by; y++) {
      for (let x = ax; x <= bx; x++) {
        if (!inside(x + 0.5, y + 0.5)) continue;
        let t = o.t ?? shade(x + 0.5, y + 0.5) + (o.d ?? 0);
        if (before && x >= 0 && y >= 0 && x < this.w && y < this.h && before[y * this.w + x] >= 0) {
          const edge = !inside(x - 0.5, y + 0.5) || !inside(x + 1.5, y + 0.5) || !inside(x + 0.5, y + 1.5) || !inside(x + 0.5, y - 0.5);
          if (edge) t = 0;
        }
        this.put(x, y, mat, t);
      }
    }
  }
  ell(cx: number, cy: number, rx: number, ry: number, mat: number, o: Opt = {}): this {
    const X = this.X(cx), Y = this.Y(cy), RX = Math.max(0.6, rx * this.sx), RY = Math.max(0.6, ry * this.sx);
    this.fill(X - RX, Y - RY, X + RX, Y + RY, (x, y) => ((x - X) / RX) ** 2 + ((y - Y) / RY) ** 2 <= 1, mat, (x, y) => {
      const nx = (x - X) / RX, ny = (y - Y) / RY;
      const l = 0.45 * nx - 0.8 * ny - 0.28 * (nx * nx + ny * ny);
      return l > 0.42 ? 4 : l > -0.05 ? 3 : l > -0.52 ? 2 : 1;
    }, o);
    return this;
  }
  poly(pts: Pt[], mat: number, o: Opt = {}): this {
    const P = pts.map(([x, y]): Pt => [this.X(x), this.Y(y)]);
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const inside = (x: number, y: number): boolean => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i], [xj, yj] = P[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    this.fill(x0, y0, x1, y1, inside, mat, (x, y) => {
      const l = 0.45 * ((x - x0) / Math.max(1, x1 - x0) - 0.5) - ((y - y0) / Math.max(1, y1 - y0) - 0.5);
      return l > 0.36 ? 4 : l > 0 ? 3 : l > -0.34 ? 2 : 1;
    }, o);
    return this;
  }
  /** A limb: thick at the start, tapering to the end. */
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, mat: number, o: Opt = {}): this {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * this.sx));
    const X0 = this.X(x0), Y0 = this.Y(y0), X1 = this.X(x1), Y1 = this.Y(y1), R0 = (w0 * this.sx) / 2, R1 = (w1 * this.sx) / 2;
    const dx = X1 - X0, dy = Y1 - Y0, L = dx * dx + dy * dy || 1;
    void n;
    const R = Math.max(R0, R1) + 1;
    const f = (x: number, y: number): number => Math.max(0, Math.min(1, ((x - X0) * dx + (y - Y0) * dy) / L));
    this.fill(Math.min(X0, X1) - R, Math.min(Y0, Y1) - R, Math.max(X0, X1) + R, Math.max(Y0, Y1) + R, (x, y) => {
      const t = f(x, y);
      return Math.hypot(x - X0 - dx * t, y - Y0 - dy * t) <= Math.max(0.55, R0 + (R1 - R0) * t);
    }, mat, (x, y) => {
      const t = f(x, y), r = Math.max(0.55, R0 + (R1 - R0) * t);
      const l = (0.5 * (x - X0 - dx * t) - 0.85 * (y - Y0 - dy * t)) / r;
      return l > 0.5 ? 4 : l > -0.1 ? 3 : l > -0.6 ? 2 : 1;
    }, o);
    return this;
  }
  dot(x: number, y: number, mat: number, t = 3, s = 1): this {
    const X = Math.round(this.X(x)), Y = Math.round(this.Y(y));
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.put(X + i, Y + j, mat, t);
    return this;
  }
  /** Bright eye with a dark pupil looking right. */
  eye(x: number, y: number, mat: number, dark: number, s = 2, shut = false): this {
    const X = Math.round(this.X(x)), Y = Math.round(this.Y(y));
    if (!this.eyeAt || Y < this.eyeAt[1]) this.eyeAt = [X, Y];
    const h = s + 1;
    if (shut) {
      for (let i = 0; i < s; i++) this.put(X + i, Y + s - 1, dark, 0);
      return this;
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < s; i++) this.put(X + i, Y + j, mat, 4);
    for (let j = 1; j < h; j++) this.put(X + s - 1, Y + j, dark, 0);
    if (s > 2) for (let j = 1; j < h; j++) this.put(X + s - 2, Y + j, dark, 0);
    return this;
  }
  /** Paint it. With `paint`, every pixel gets its own colour from its place, slot, tone and whether light falls on that edge. */
  bake(outline: RGB = [24, 12, 32], paint?: (x: number, y: number, m: number, t: number, rim: boolean) => RGB): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const g = c.getContext('2d')!;
    const im = g.createImageData(this.w, this.h);
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : this.m[y * this.w + x]);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const k = at(x, y);
        let col: RGB | null = null;
        if (k >= 0) col = paint ? paint(x, y, k, this.tone[y * this.w + x], at(x + 1, y) < 0 || at(x, y - 1) < 0) : this.ramps[k][this.tone[y * this.w + x]];
        else if (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y - 1) >= 0 || at(x, y + 1) >= 0) col = outline;
        if (!col) continue;
        const i = (y * this.w + x) * 4;
        im.data[i] = col[0];
        im.data[i + 1] = col[1];
        im.data[i + 2] = col[2];
        im.data[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
}

export function silhouette(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
