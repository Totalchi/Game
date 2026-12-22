import type { Who } from '../core/data';
import { Pix, ramp } from './pixel';

const cache = new Map<Who, HTMLCanvasElement>();
const PAL: Record<Who, string[]> = {
  // skin, cloth, hair, light, dark
  wren: ['#b98a6a', '#3f7a6c', '#e9e2d4', '#ffd86b', '#2a1a22'],
  hale: ['#7a4e3c', '#d9d2c2', '#2b2030', '#ff8f6b', '#24141c'],
  mourne: ['#c8c3dc', '#2c1b45', '#8d2f63', '#ff6fae', '#120a1e'],
  you: ['#d49a72', '#a34545', '#4a2c2a', '#ffe9a0', '#2a1620'],
};
export function portrait(who: Who): HTMLCanvasElement {
  let c = cache.get(who);
  if (c) return c;
  const p = new Pix(48, 48, PAL[who].map(ramp));
  p.view(24, 48, 1);
  p.poly([[-22, 0], [-17, -12], [-6, -16], [6, -16], [17, -12], [22, 0]], 1);
  p.poly([[-4, -12], [-4, -20], [5, -20], [5, -12]], 0, { d: -1 });
  if (who === 'wren') { p.ell(0, -28, 14, 15, 1); p.ell(1, -27, 10.5, 12, 0); p.poly([[-10, -30], [-7, -39], [3, -41], [11, -36], [11, -31], [4, -35], [-4, -33]], 2); p.poly([[-7, -23], [-5, -14], [2, -11], [9, -15], [10, -24], [6, -20], [0, -19]], 2); }
  if (who === 'hale') { p.poly([[-14, -14], [-14, -32], [-8, -42], [4, -44], [13, -38], [16, -28], [15, -14]], 1); p.ell(1, -27, 9.5, 12, 0); p.poly([[-8, -32], [-5, -39], [3, -40], [10, -35], [8, -33], [0, -35]], 2); p.ell(1, -36.500, 1.600, 1.600, 3, { t: 4 }); }
  if (who === 'mourne') { p.poly([[-15, -4], [-15, -30], [-9, -42], [3, -45], [13, -39], [17, -26], [15, -6]], 2); p.ell(1, -27, 9.5, 12.5, 0); p.poly([[-9, -26], [-7, -38], [2, -41], [2, -34], [-4, -28], [-6, -18]], 2); for (const s of [-1, 1]) p.poly([[s * 6, -40], [s * 13, -47], [s * 10, -38]], 3); }
  if (who === 'you') { p.poly([[-15, -12], [-16, -30], [-9, -42], [2, -46], [13, -40], [16, -28], [14, -12]], 1); p.ell(1, -26, 9.5, 11.5, 0); p.poly([[-8, -28], [-6, -36], [0, -38], [9, -36], [10, -29], [5, -33], [2, -30], [-2, -34]], 2); }
  const lit = who === 'mourne';
  for (const x of [-1, 6]) { if (lit) { p.dot(x - 1, -27, 3, 4, 2); } else { p.dot(x, -28, 4, 0, 2); p.dot(x, -27, 4, 0, 2); p.dot(x, -28, 2, 4); } }
  p.limb(1, -20, 5, -20 - (who === 'you' ? 0.6 : 0), 1, 1, 4, { t: 1, soft: true });
  p.dot(5, -24, 0, 1, 1);
  c = p.bake();
  cache.set(who, c);
  return c;
}
