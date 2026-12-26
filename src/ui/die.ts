import { SKULL } from '../core/dice';

/** Real dice: rounded cubes that are thrown, bounce and roll until the face they fell on lies on top. Drawn by hand, pixel by pixel. */
type V3 = [number, number, number];
type M3 = [V3, V3, V3];
const HALF = 14.5, EDGE = 4.2, W = 156, H = 92, SIZE = 60, TILT = (56 * Math.PI) / 180, SIN = Math.sin(TILT), COS = Math.cos(TILT);
const mul = (a: M3, b: M3): M3 => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]) as V3) as M3;
/** Turn around an axis of length one. */
function turn([x, y, z]: V3, a: number): M3 {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
}
/** Which side of the cube carries which face. Opposite sides add up to seven, as they should. */
const sideOf = (x: number, y: number, z: number): number => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return c >= a && c >= b ? (z > 0 ? 0 : 5) : a >= b ? (x > 0 ? 1 : 4) : y > 0 ? 2 : 3; };
/** The turn that brings a face to the top. */
const UP: M3[] = [turn([0, 0, 1], 0), turn([0, 1, 0], -Math.PI / 2), turn([1, 0, 0], Math.PI / 2), turn([1, 0, 0], -Math.PI / 2), turn([0, 1, 0], Math.PI / 2), turn([1, 0, 0], Math.PI)];
const P = 0.52, PIPS: [number, number][][] = [[], [[-P, -P], [P, P]], [[-P, -P], [0, 0], [P, P]], [[-P, -P], [P, P], [-P, P], [P, -P]], [[-P, -P], [P, P], [-P, P], [P, -P], [0, 0]], [[-P, -P], [P, P], [-P, P], [P, -P], [-P, 0], [P, 0]]];
const SKULL_ART = ['..#####..', '.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..', '..#.#.#..'];
/** From the light to the shade. */
const BONE: V3[] = [[122, 92, 104], [164, 132, 128], [206, 178, 160], [236, 215, 190], [255, 244, 224]], INK: V3 = [58, 30, 62], BLOOD: V3 = [186, 34, 62];
const LIGHT: V3 = ((x: V3) => { const n = Math.hypot(...x); return x.map((v) => v / n) as V3; })([-0.42, -0.3, 0.86]);

const spare = document.createElement('canvas');
spare.width = spare.height = SIZE;
/** One die, turned like `m`, on a small canvas of its own. */
function cube(m: M3): HTMLCanvasElement {
  const g = spare.getContext('2d')!, img = g.createImageData(SIZE, SIZE), d = img.data, b = HALF - EDGE, mid = SIZE / 2;
  const back = (v: V3): V3 => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
  const ray = back([0, COS, -SIN]), rx = back([1, 0, 0]), ry = back([0, SIN, COS]), li = back(LIGHT);
  for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) {
    const u = px + 0.5 - mid, v = mid - py - 0.5;
    if (u * u + v * v > 660) continue;
    let x = rx[0] * u + ry[0] * v - ray[0] * 30, y = rx[1] * u + ry[1] * v - ray[1] * 30, z = rx[2] * u + ry[2] * v - ray[2] * 30, hit = false, far = 0, qx = 0, qy = 0, qz = 0;
    for (let i = 0; i < 26 && far < 60; i++) {
      qx = Math.abs(x) - b; qy = Math.abs(y) - b; qz = Math.abs(z) - b;
      const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, s = Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(0, Math.max(qx, qy, qz)) - EDGE;
      if (s < 0.12) { hit = true; break; }
      x += ray[0] * s; y += ray[1] * s; z += ray[2] * s; far += s;
    }
    if (!hit) continue;
    let nx = qx > 0 ? qx * Math.sign(x) : 0, ny = qy > 0 ? qy * Math.sign(y) : 0, nz = qz > 0 ? qz * Math.sign(z) : 0;
    const n = Math.hypot(nx, ny, nz) || 1;
    nx /= n; ny /= n; nz /= n;
    const lit = nx * li[0] + ny * li[1] + nz * li[2], tone = BONE[Math.max(0, Math.min(4, Math.floor(1.1 + lit * 3.75)))], f = sideOf(x, y, z), at = (py * SIZE + px) * 4;
    const a = (f === 1 || f === 4 ? y : x) / HALF, c = (f === 0 || f === 5 ? y : z) / HALF;
    let ink: V3 | null = null;
    if (f === SKULL) { const i = Math.floor((a / 0.72 + 1) * 4.5), j = Math.floor((1 - c / 0.72) * 4.5); if (i >= 0 && j >= 0 && i < 9 && j < 9 && SKULL_ART[j][i] === '#') ink = BLOOD; }
    else for (const [p, q] of PIPS[f]) if ((a - p) ** 2 + (c - q) ** 2 < 0.038) { ink = INK; break; }
    const dim = lit < 0.2 ? 0.72 : lit < 0.55 ? 0.86 : 1, out = ink ? ink.map((k) => k * dim) : tone;
    d[at] = out[0]; d[at + 1] = out[1]; d[at + 2] = out[2]; d[at + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return spare;
}
interface Die { face: number; x: number; y: number; way: V3; turns: number; wait: number; ms: number; twist: number; base: M3 }
const bounce = (t: number, hops: readonly [number, number, number][]): number => { for (const [a, b, top] of hops) if (t >= a && t < b) { const u = (t - a) / (b - a); return top * 4 * u * (1 - u); } return 0; };
/** Up from the hand, and then twice off the table. */
const HOPS: readonly [number, number, number][] = [[-0.3, 0.3, 46], [0.3, 0.53, 15], [0.53, 0.66, 4]];

/** The table with three dice on it. `roll` throws them and calls back for every knock and at the end. */
export function diceTable(): { el: HTMLCanvasElement; rest(faces: readonly number[]): void; roll(faces: readonly number[], calm: boolean, knock: (hard: number) => void, landed: (i: number) => void, done: () => void): void } {
  const el = document.createElement('canvas'), g = el.getContext('2d')!;
  el.width = W; el.height = H; el.className = 'dicecv'; el.setAttribute('role', 'img');
  let dice: Die[] = [], run = 0;
  const make = (face: number, i: number): Die => {
    const a = Math.PI / 2 + (1 - i) * 0.2 + (Math.random() - 0.5) * 0.36, way: V3 = [Math.cos(a), Math.sin(a), 0];
    return { face, x: 31 + i * 47 + (Math.random() - 0.5) * 6, y: 46 + (i === 1 ? 5 : -2) + (Math.random() - 0.5) * 9, way, turns: 7 + Math.floor(Math.random() * 3), wait: i * 90 + Math.random() * 70, ms: 1050 + i * 170 + Math.random() * 120, twist: (Math.random() - 0.5) * 9, base: mul(turn([0, 0, 1], a), UP[face]) };
  };
  function frame(now: number): boolean {
    g.clearRect(0, 0, W, H);
    let busy = false;
    const all = dice.map((d) => {
      const t = Math.max(0, Math.min(1, (now - d.wait) / d.ms));
      if (t < 1) busy = true;
      // What is left to roll, in quarter turns. A cube hangs on its edge for a moment and then falls over it.
      const left = d.turns * (1 - t) ** 1.7, whole = Math.floor(left), u = 1 - (left - whole), tip = whole === left ? 0 : 1 - (0.5 + 0.5 * Math.sign(2 * u - 1) * Math.abs(2 * u - 1) ** 1.5), q = whole + tip;
      const m = t >= 1 ? d.base : mul(mul(turn([-d.way[1], d.way[0], 0], (-q * Math.PI) / 2), turn(d.way, d.twist * Math.max(0, 1 - t / 0.66) ** 2)), d.base);
      const far = HALF * 2 * (q < 3 ? q : 3 + (q - 3) * 0.4), foot = (HALF - EDGE) * (Math.abs(m[2][0]) + Math.abs(m[2][1]) + Math.abs(m[2][2])) + EDGE, up = bounce(t, HOPS);
      return { m, sx: d.x - d.way[0] * far, sy: H - d.y + d.way[1] * far * SIN, foot, up, gone: t <= 0 };
    });
    for (const p of all) if (!p.gone) {
      const k = 1 / (1 + p.up * 0.03);
      g.fillStyle = `rgba(14,4,22,${0.5 * k})`;
      g.beginPath(); g.ellipse(Math.round(p.sx + 4 + p.up * 0.3), Math.round(p.sy + 7 + p.up * 0.12), 19 / Math.sqrt(k), 13 / Math.sqrt(k), 0, 0, 7); g.fill();
    }
    for (const p of all.slice().sort((a, b) => a.sy - b.sy)) if (!p.gone) g.drawImage(cube(p.m), Math.round(p.sx - SIZE / 2), Math.round(p.sy - (p.foot - HALF) * COS - p.up * COS * 1.5 - SIZE / 2));
    return busy;
  }
  const rest = (faces: readonly number[]): void => { run++; dice = faces.map(make); frame(1e9); };
  return {
    el, rest,
    roll(faces, calm, knock, landed, done) {
      const me = ++run, born = performance.now();
      dice = faces.map(make);
      if (calm) { frame(1e9); faces.forEach((_, i) => landed(i)); done(); return; }
      const news = dice.flatMap((d, i) => [...HOPS.slice(0, 3).map(([, b], k) => ({ at: d.wait + b * d.ms, go: () => knock(1 - k * 0.3) })), { at: d.wait + d.ms, go: () => landed(i) }]).sort((a, b) => a.at - b.at);
      let end = false;
      const step = (): void => {
        if (me !== run || end) return;
        const now = performance.now() - born, busy = frame(now);
        while (news.length && news[0].at <= now) news.shift()!.go();
        if (busy) { requestAnimationFrame(step); return; }
        end = true;
        done();
      };
      requestAnimationFrame(step);
      // A page that is not being drawn still finishes its throw.
      window.setTimeout(() => { if (me === run && !end) { end = true; frame(1e9); news.splice(0).forEach((x) => x.go()); done(); } }, 2600);
    },
  };
}
