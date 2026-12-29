import { SP, type El } from '../core/data';
import { Pix, ramp, silhouette, type Pt, type Ramp } from './pixel';
import { A, B, C, D, E, flame, type Look } from './look';
import { isRegalia, type RegaliaId } from '../core/regalia';
import { MORE_LOOK } from './menagerie';
import { NIGHT_LOOK } from './nightlook';
import { LOOPS, robe } from './regalia';

const LOOK: Record<string, Look> = {
  // A lump of coal with a hearth in its belly and two wick ears.
  ashling: { pal: ['#6d5566', '#4a3a4c', '#ff7a2e', '#ffd97a', '#2a1a2c'], draw: (p, f, b, w) => {
    p.limb(-6, -3, -7, 0, 5, 5, B); p.limb(5, -3, 6, 0, 5, 5, B);
    if (f > 0) { p.limb(-9, -9, -17, -13 - b, 5, 2, B); flame(p, -17, -13 - b, 0.7 + f * 0.2, w); }
    p.poly([[-9, -20 - b], [-12, -31 - b - f * 2], [-3, -23 - b]], A); p.poly([[9, -20 - b], [11, -32 - b - f * 2], [2, -23 - b]], A);
    flame(p, -11, -29 - b - f * 2, 0.55, w); flame(p, 10.5, -30 - b - f * 2, 0.55, -w);
    p.ell(0, -13 - b, 13, 12, A);
    p.ell(2, -8 - b, 7, 5, C, { soft: true }); p.ell(2, -7 - b, 4.5, 3, E, { soft: true, t: 4 });
    for (const x of [-2, 1.5, 5]) p.limb(x, -12 - b, x, -4 - b, 1, 1, B, { soft: true, t: 0 });
    p.eye(1, -20 - b, E, D, 3); p.eye(8, -20 - b, E, D, 2);
    if (f > 1) { p.poly([[-7, -23 - b], [-9, -30 - b], [-3, -26 - b], [0, -34 - b], [3, -26 - b], [8, -30 - b], [6, -23 - b]], C); }
  } },
  // A tortoise that carries a lit kiln.
  kilnback: { pal: ['#c0714a', '#8d8a78', '#ff8a34', '#ffe08a', '#33202a'], draw: (p, f, b, w) => {
    p.limb(-11, -5, -12, 0, 6, 6, B); p.limb(8, -5, 9, 0, 6, 6, B); p.limb(-4, -4, -4, 0, 5, 5, B, { d: -1 }); p.limb(2, -4, 2, 0, 5, 5, B, { d: -1 });
    p.limb(11, -8, 18, -13 - b, 7, 6, B); p.ell(19, -14 - b, 6, 5, B); p.eye(20, -17 - b, E, D, 2);
    p.poly([[23, -14 - b], [27, -11 - b], [22, -10 - b]], B, { d: 1 });
    p.poly([[-7, -20 - b], [-6, -31 - b - f * 3], [2, -31 - b - f * 3], [3, -20 - b]], A, { d: -1 }); p.poly([[-8, -30 - b - f * 3], [-8, -33 - b - f * 3], [4, -33 - b - f * 3], [4, -30 - b - f * 3]], A);
    flame(p, -2, -33 - b - f * 3, 0.6 + f * 0.15, w);
    p.ell(-1, -13 - b, 15, 11, A);
    for (const [x, y] of [[-10, -14], [-5, -20], [10, -15]] as Pt[]) p.limb(x, y - b, x + 3, y - b, 1, 1, A, { t: 1, soft: true });
    p.ell(1, -11 - b, 6, 6, D, { t: 0 }); p.ell(1, -9 - b, 4.4, 4, C, { soft: true }); p.ell(1, -8 - b, 2.6, 2.2, E, { soft: true, t: 4 });
    if (f > 0) { p.poly([[-14, -18 - b], [-20, -24 - b], [-10, -22 - b]], C); p.poly([[8, -22 - b], [13, -29 - b], [13, -19 - b]], C); }
    if (f > 1) { p.poly([[16, -18 - b], [17, -26 - b], [20, -19 - b]], C); p.poly([[21, -18 - b], [25, -24 - b], [24, -16 - b]], C); }
  } },
  // A lean fencer whose forearms are molten blades.
  cindreaver: { pal: ['#a8324a', '#4b2740', '#ff9a3c', '#fff0a6', '#23121f'], draw: (p, f, b) => {
    p.limb(-3, -13, -9, -6, 5, 4, B); p.limb(-9, -6, -7, 0, 4, 3, B); p.limb(3, -13, 8, -7, 5, 4, A); p.limb(8, -7, 6, 0, 4, 3, A);
    p.limb(-4, -24 - b, -13, -20 - b, 4, 3, B); p.poly([[-12, -22 - b], [-24 - f * 2, -34 - b - f * 3], [-15, -17 - b]], C);
    p.poly([[-7, -12], [-6, -26 - b], [6, -26 - b], [5, -12]], A); p.poly([[-3, -24 - b], [0, -13], [3, -24 - b]], C, { soft: true });
    p.ell(1, -30 - b, 6, 5.5, A); p.poly([[-4, -31 - b], [-13 - f * 2, -38 - b - f * 2], [0, -35 - b]], B); p.poly([[2, -29 - b], [9, -28 - b], [3, -26 - b]], B);
    p.eye(3, -32 - b, E, E, 3);
    p.limb(5, -24 - b, 13, -19 - b, 4, 3, A); p.poly([[11, -21 - b], [28 + f * 3, -30 - b * 2 - f * 3], [15, -15 - b]], C); p.limb(14, -19 - b, 24 + f * 2, -27 - b * 2 - f * 2, 1.4, 1, E, { t: 4, soft: true });
    if (f > 0) { p.poly([[-6, -26 - b], [-14, -28 - b], [-7, -20 - b]], C); p.poly([[-5, -14], [-12, -4], [-1, -11]], B); }
    if (f > 1) { p.poly([[1, -35 - b], [4, -44 - b], [6, -34 - b]], C); p.poly([[-3, -35 - b], [-3, -42 - b], [1, -35 - b]], C); }
  } },
  // A robed bishop of ash that never touches the floor.
  pyrelich: { pal: ['#e9dcc4', '#5b2c56', '#ff6a2a', '#ffe48c', '#25122a'], draw: (p, f, b, w) => {
    const y = -4 - b * 2;
    p.poly([[-9, -22 + y], [-14, -4 + y], [-10, 1 + y + w], [-6, -2 + y], [-2, 3 + y - w], [3, -1 + y], [7, 2 + y + w], [12, -4 + y], [8, -22 + y]], B);
    p.poly([[-3, -21 + y], [-4, -3 + y], [4, -3 + y], [3, -21 + y]], C, { soft: true, d: -1 }); p.limb(0, -19 + y, 0, -5 + y, 1.4, 1.4, E, { t: 4, soft: true });
    p.limb(-9, -19 + y, -16, -12 + y, 6, 4, B); p.ell(-17, -11 + y, 2.4, 2.4, A); p.limb(8, -19 + y, 16, -15 + y, 6, 4, B); p.ell(17.5, -15 + y, 2.4, 2.4, A);
    flame(p, 18, -17 + y, 0.7 + f * 0.15, w);
    p.ell(0, -27 + y, 8, 7.5, A); p.poly([[-3, -22 + y], [-2, -18 + y], [5, -18 + y], [6, -22 + y]], A, { d: -1 });
    p.ell(-1, -27 + y, 2.4, 2.8, D, { t: 0 }); p.ell(5, -27 + y, 2, 2.8, D, { t: 0 }); p.dot(-1, -27 + y, C, 4, 2); p.dot(5, -27 + y, C, 4, 2);
    for (const x of [-6, -1, 4]) flame(p, x + 1, -33 + y, 0.6 + (x === -1 ? 0.35 : 0.1) + f * 0.12, w);
    if (f > 0) { p.poly([[-9, -22 + y], [-17, -26 + y], [-12, -16 + y]], C); p.poly([[8, -22 + y], [16, -26 + y], [12, -17 + y]], C); }
    if (f > 1) for (const [dx, dy] of [[-20, -30], [21, -33], [-23, -4]] as Pt[]) { p.ell(dx, dy + y + w * 2, 2.6, 2.6, C); p.dot(dx, dy + y + w * 2, E, 4); }
  } },
  // A glass bell with a drop of light inside.
  drippet: { pal: ['#3aa6b8', '#9be7e0', '#ffe9a8', '#ffffff', '#12324a'], draw: (p, f, b, w) => {
    const y = -4 - b * 2;
    for (const [x, l] of [[-8, 7], [-3, 10], [3, 9], [8, 7]] as Pt[]) p.limb(x, -6 + y, x + w * 1.5, l - 8 + y, 3, 1.4, B, { d: -1 });
    if (f > 0) for (const x of [-11, 11]) p.limb(x, -8 + y, x * 1.35 + w, 2 + y, 3, 1.4, A);
    p.ell(0, -16 + y, 12.5, 12, A); p.poly([[-14, -9 + y], [-12, -14 + y], [12, -14 + y], [14, -9 + y], [8, -6 + y], [0, -8 + y], [-8, -6 + y]], B);
    p.ell(1, -17 + y, 5, 5, C, { soft: true }); p.ell(1, -17 + y, 2.6, 2.6, E, { soft: true, t: 4 });
    p.limb(0, -27 + y, 2 + w, -32 + y, 2, 1.4, A); p.ell(3 + w, -34 + y, 2.6 + f * 0.6, 3 + f * 0.6, B);
    p.eye(-3, -21 + y, E, D, 2); p.eye(6, -21 + y, E, D, 2); p.dot(-7, -23 + y, E, 4, 2);
    if (f > 1) { p.poly([[-10, -25 + y], [-12, -35 + y], [-5, -28 + y]], B); p.poly([[10, -25 + y], [13, -35 + y], [6, -28 + y]], B); }
  } },
  // Mostly mouth. The lantern is an apology.
  mournmaw: { pal: ['#3b5f8f', '#7fb3c9', '#ffd36b', '#ffffff', '#101c36'], draw: (p, f, b, w) => {
    p.limb(-5, -5, -8, 0, 6, 5, A, { d: -1 }); p.limb(5, -5, 7, 0, 6, 5, A);
    p.poly([[-12, -16 - b], [-23 - f * 2, -25 - b + w], [-20, -14 - b], [-24 - f * 2, -7 - b - w], [-11, -10 - b]], B);
    p.ell(0, -15 - b, 14, 12, A);
    p.poly([[0, -17 - b], [17, -21 - b], [18, -7 - b], [2, -8 - b]], D, { t: 0 });
    p.ell(5, -7 - b, 12, 4.5, A); p.ell(4, -6 - b, 9, 2.6, B, { soft: true });
    for (const x of [3, 7, 11, 15]) p.poly([[x - 1.6, -9.5 - b], [x, -14 - b], [x + 1.6, -9.5 - b]], E, { t: 4, soft: true });
    for (const x of [5, 9, 13]) p.poly([[x - 1.6, -19 - b], [x, -15 - b], [x + 1.6, -19 - b]], E, { t: 4, soft: true });
    p.eye(3, -25 - b, E, D, 3); p.poly([[-9, -24 - b], [-8, -33 - b - f * 2], [0, -26 - b]], B);
    p.limb(0, -26 - b, 8, -36 - b, 1.8, 1.4, A); p.limb(8, -36 - b, 16, -31 - b + w, 1.4, 1.2, A); p.ell(17, -29 - b + w, 3.4 + f * 0.6, 3.4 + f * 0.6, C); p.dot(16, -31 - b + w, E, 4, 2);
    if (f > 0) p.poly([[-4, -10 - b], [-12, -3 - b], [-1, -5 - b]], B);
    if (f > 1) for (const x of [-11, -6, -1]) p.poly([[x - 2, -23 - b], [x - 4, -31 - b], [x + 2, -26 - b]], C);
  } },
  // A long ghost of salt water rising out of its own puddle.
  brinewraith: { pal: ['#2f7f86', '#c9f2df', '#5fd6c4', '#fff6c9', '#0c2b38'], draw: (p, f, b, w) => {
    p.ell(0, -1, 17, 3, C, { soft: true }); p.ell(-2, -1.5, 10, 1.6, B, { soft: true, t: 4 });
    p.limb(-6, -1, -11 + w, -12 - b, 8, 9, A); p.limb(-11 + w, -12 - b, 0, -19 - b, 9, 10, A); p.limb(0, -19 - b, 5, -30 - b, 10, 9, A);
    p.limb(-3, -4, -7 + w, -12 - b, 3, 3, B, { soft: true }); p.limb(-7 + w, -12 - b, 3, -17 - b, 3, 4, B, { soft: true }); p.limb(4, -18 - b, 8, -27 - b, 4, 3, B, { soft: true });
    p.ell(7, -33 - b, 8, 6.5, A); p.poly([[11, -36 - b], [20, -31 - b], [11, -28 - b]], A); p.eye(8, -36 - b, E, D, 3);
    p.poly([[3, -37 - b], [-7 - f, -45 - b + w], [-4, -34 - b], [-11 - f, -32 - b + w], [1, -29 - b]], C);
    p.poly([[-13, -15 - b], [-22, -20 - b + w], [-15, -8 - b]], C);
    if (f > 0) { p.poly([[2, -20 - b], [16, -20 - b + w], [21, -13 - b + w], [6, -14 - b]], C); }
    if (f > 1) { p.poly([[8, -39 - b], [11, -48 - b], [14, -37 - b]], B); p.limb(12, -29 - b, 16 + w, -20 - b, 1.6, 1, B); p.limb(9, -28 - b, 11 + w, -19 - b, 1.6, 1, B); }
  } },
  // A hermit who moved into a drowned temple.
  sunkenlord: { pal: ['#d8694f', '#b9b39a', '#4fd0c0', '#fff3b8', '#3a1c34'], draw: (p, f, b) => {
    for (const [x, k] of [[-13, -20], [-7, -11], [7, 11], [12, 19]] as Pt[]) p.limb(x, -7, k, 0, 4, 2.4, A, { d: -1 });
    p.poly([[-13, -12 - b], [-13, -28 - b], [9, -28 - b], [9, -12 - b]], B); for (const x of [-11, -5, 1, 7]) p.limb(x, -26 - b, x, -13 - b, 2.6, 2.6, B, { d: 1 });
    p.poly([[-9, -24 - b], [-9, -14 - b], [-7, -14 - b], [-7, -24 - b]], C, { t: 3, soft: true }); p.poly([[3, -24 - b], [3, -14 - b], [5, -14 - b], [5, -24 - b]], C, { t: 3, soft: true });
    p.poly([[-16, -28 - b], [-2, -37 - b - f * 2], [12, -28 - b]], B); p.ell(-2, -31 - b, 2, 2, C, { t: 4 });
    p.ell(0, -8 - b, 14, 7, A); p.limb(5, -13 - b, 7, -19 - b, 2, 2, A); p.limb(11, -12 - b, 14, -17 - b, 2, 2, A); p.eye(6, -22 - b, E, D, 3); p.eye(13, -20 - b, E, D, 3);
    p.limb(12, -7 - b, 20, -11 - b, 5, 5, A); p.ell(23, -15 - b * 2, 6 + f, 5.4 + f, A); p.poly([[22, -15 - b * 2], [31 + f, -20 - b * 2], [30 + f, -12 - b * 2]], D, { t: 0 });
    p.limb(-12, -7 - b, -19, -9 - b, 4, 4, A, { d: -1 }); p.ell(-22, -12 - b, 4 + f, 4, A);
    if (f > 0) { p.poly([[-13, -29 - b], [-16, -37 - b], [-9, -31 - b]], C); p.poly([[9, -29 - b], [13, -36 - b], [5, -31 - b]], C); }
    if (f > 1) { p.limb(-2, -38 - b, -2, -46 - b, 1.6, 1.6, B); p.poly([[-2, -47 - b], [9, -44 - b], [-2, -40 - b]], C); }
  } },
  // A mushroom out for a walk.
  sporeling: { pal: ['#e6d3ae', '#7a9b3f', '#c8e66a', '#ffffff', '#2c2a1c'], draw: (p, f, b, w) => {
    p.limb(-4, -4, -6, 0, 5, 5, A, { d: -1 }); p.limb(4, -4, 6, 0, 5, 5, A); p.poly([[-7, -3], [-6, -18 - b], [7, -18 - b], [8, -3]], A);
    p.limb(-7, -12 - b, -12, -8 - b + w, 3, 2.4, A); p.limb(8, -12 - b, 13, -9 - b - w, 3, 2.4, A);
    if (f > 0) { p.limb(-9, -14 - b, -15, -20 - b, 3, 2, A); p.ell(-16, -22 - b, 5, 3.4, B); }
    p.poly([[-17 - f, -16 - b], [-15, -25 - b], [-7, -32 - b - f * 2], [5, -33 - b - f * 2], [14, -26 - b], [17 + f, -16 - b], [9, -14 - b], [-9, -14 - b]], B);
    for (const [x, y, r] of [[-9, -23, 2.6], [1, -28, 3], [10, -21, 2.4]] as [number, number, number][]) p.ell(x, y - b, r, r * 0.8, C, { soft: true, t: 4 });
    p.eye(0, -12 - b, E, D, 2); p.eye(5, -12 - b, E, D, 2); p.limb(2, -7 - b, 5, -7 - b, 1, 1, D, { t: 0, soft: true });
    if (f > 1) { p.poly([[-3, -33 - b], [-5, -42 - b], [1, -36 - b], [5, -43 - b], [6, -33 - b]], C); }
  } },
  // A boar that is mostly hedge.
  thornhide: { pal: ['#8a5a3c', '#4f8a45', '#ff8fb0', '#fff3cf', '#26180f'], draw: (p, f, b, w) => {
    p.limb(-10, -7, -11, 0, 6, 4.6, A, { d: -1 }); p.limb(-3, -6, -4, 0, 5, 4, A, { d: -1 }); p.limb(4, -6, 4, 0, 5, 4, A); p.limb(10, -7, 11, 0, 6, 4.6, A);
    const n = 7; for (let i = 0; i < n; i++) { const a = Math.PI * (0.98 - (i / (n - 1)) * 0.86); const L = 17 + f * 2 + (i % 2) * 2; p.poly([[Math.cos(a + 0.16) * 11 - 2, -13 - b - Math.sin(a + 0.16) * 9], [Math.cos(a) * L - 2, -13 - b - Math.sin(a) * L], [Math.cos(a - 0.16) * 11 - 2, -13 - b - Math.sin(a - 0.16) * 9]], B); }
    p.ell(-1, -13 - b, 14, 9.5, B); p.ell(1, -10 - b, 13, 7, A);
    p.ell(13, -13 - b, 7.5, 7, A); p.ell(19, -11 - b, 3.6, 3.2, A, { d: 1 }); p.dot(20, -12 - b, D, 0); p.eye(13, -17 - b, E, D, 2);
    p.poly([[15, -8 - b], [20 + f, -4 - b], [22 + f, -13 - b - f], [18, -9 - b]], E); p.poly([[8, -18 - b], [5, -25 - b], [12, -20 - b]], A);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + w * 0.1; p.ell(-6 + Math.cos(a) * 3, -23 - b + Math.sin(a) * 2.6, 2.2, 2, C, { soft: true }); } p.ell(-6, -23 - b, 1.6, 1.5, E, { t: 4, soft: true });
    if (f > 0) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; p.ell(3 + Math.cos(a) * 2.6, -23 - b + Math.sin(a) * 2.2, 1.9, 1.7, C, { soft: true }); }
    if (f > 1) p.poly([[17, -18 - b], [20, -27 - b], [20, -16 - b]], E);
  } },
  // A headstone with arms.
  mossgrave: { pal: ['#8f97a0', '#5f9a4a', '#b7ef7a', '#f4ffd0', '#20242e'], draw: (p, f, b, w) => {
    p.limb(-6, -7, -8, 0, 8, 7, A, { d: -1 }); p.limb(6, -7, 8, 0, 8, 7, A);
    p.limb(-12, -25 - b, -18, -14 - b, 6, 6, A, { d: -1 }); p.ell(-19, -9 - b, 5.4, 5.4, A);
    p.poly([[-12, -6], [-12, -29 - b], [-8, -36 - b], [0, -39 - b], [8, -36 - b], [12, -29 - b], [12, -6]], A);
    p.poly([[-4, -13 - b], [-4, -21 - b], [6, -21 - b], [6, -13 - b]], A, { t: 1, soft: true }); for (const y of [-19, -17, -15]) p.limb(-2, y - b, 4, y - b, 1, 1, A, { t: 3, soft: true });
    p.eye(-2, -30 - b, C, C, 3); p.eye(5, -30 - b, C, C, 3);
    p.poly([[-13, -27 - b], [-9, -36 - b], [0, -40 - b], [5, -38 - b], [-1, -35 - b], [-4, -31 - b], [-9, -30 - b], [-10, -22 - b]], B); p.poly([[12, -10], [6, -9], [9, -5], [12, -4]], B);
    p.limb(12, -25 - b, 19, -15 - b, 6, 6, A); p.ell(20, -9 - b - w, 6 + f * 0.6, 6 + f * 0.6, A); p.poly([[16, -13 - b - w], [21, -16 - b - w], [25, -12 - b - w]], B);
    if (f > 0) { p.limb(-3, -39 - b, -5, -46 - b, 1.6, 1.2, B); p.ell(-6, -48 - b, 2.6, 2.6, C); }
    if (f > 1) { p.poly([[-14, -26 - b], [-22, -33 - b], [-12, -31 - b]], A); p.poly([[14, -26 - b], [22, -33 - b], [12, -31 - b]], A); p.ell(6, -40 - b, 2.4, 2.4, C); }
  } },
  // An old stag with an orchard for antlers.
  rotwarden: { pal: ['#7b5b46', '#3f7a45', '#d4f07c', '#fffbe0', '#231712'], draw: (p, f, b, w) => {
    p.limb(-11, -14, -13, 0, 5, 3, A, { d: -1 }); p.limb(-6, -13, -5, 0, 4, 3, A, { d: -1 }); p.limb(5, -13, 5, 0, 4, 3, A); p.limb(9, -14, 11, 0, 5, 3, A);
    p.ell(-1, -18 - b, 13, 7.5, A); p.poly([[-14, -19 - b], [-8, -26 - b], [6, -25 - b], [10, -19 - b], [4, -13 - b + w], [-2, -17 - b], [-8, -12 - b - w]], B);
    p.limb(8, -20 - b, 14, -31 - b, 7, 5, A); p.poly([[11, -36 - b], [24, -29 - b], [22, -26 - b], [12, -28 - b]], A); p.eye(15, -34 - b, C, C, 2);
    p.limb(12, -35 - b, 5, -44 - b, 2.4, 2, A); p.limb(5, -44 - b, -3, -46 - b, 2, 1.4, A); p.limb(8, -40 - b, 8, -49 - b, 1.8, 1.2, A); p.limb(15, -36 - b, 20, -45 - b, 2.4, 2, A); p.limb(20, -45 - b, 28, -46 - b, 2, 1.4, A);
    const L: Pt[] = [[-4, -47], [5, -47], [9, -51], [20, -48], [28, -47]]; for (const [x, y] of L) p.ell(x, y - b + w * 0.5, 4 + f * 0.7, 3 + f * 0.6, B); for (const [x, y] of L) p.dot(x, y - b, C, 4, f > 0 ? 2 : 1);
    if (f > 0) { p.poly([[10, -26 - b], [7, -16 - b], [15, -22 - b]], B); }
    if (f > 1) for (const [x, y] of [[-10, -26], [-3, -28], [4, -27]] as Pt[]) { p.limb(x, y + 3 - b, x, y - 3 - b, 1.6, 1.6, E); p.ell(x, y - 4 - b, 3, 2, C); }
  } },
  // A thundercloud the size of a chicken.
  zephyrkin: { pal: ['#d6d3ee', '#8f86c6', '#ffe45c', '#ffffff', '#2b2350'], draw: (p, f, b, w) => {
    const y = -5 - b * 2;
    p.limb(-3, -4 + y, -4, 2 + y, 1.6, 1.4, C); p.limb(4, -4 + y, 4, 2 + y, 1.6, 1.4, C);
    p.poly([[-10, -14 + y], [-22 - f * 2, -20 + y - w * 2], [-19, -12 + y - w], [-22, -8 + y], [-9, -8 + y]], B);
    p.ell(-7, -11 + y, 7, 6.5, A); p.ell(6, -11 + y, 7.5, 7, A); p.ell(-3, -18 + y, 7.5, 7, A, { soft: true }); p.ell(5, -19 + y, 7, 6.6, A, { soft: true }); p.ell(0, -12 + y, 9, 7, A, { soft: true });
    p.eye(3, -20 + y, D, D, 2); p.eye(9, -20 + y, D, D, 2); p.poly([[8, -16 + y], [15, -14 + y], [8, -12 + y]], C);
    p.poly([[-2, -14 + y], [-13, -11 + y + w * 3], [-9, -6 + y + w * 2], [0, -8 + y]], B);
    p.poly([[1, -25 + y], [-3, -33 + y - f * 2], [2, -30 + y], [1, -37 + y - f * 2], [7, -28 + y], [6, -25 + y]], C);
    if (f > 0) p.poly([[-20, -13 + y], [-28, -7 + y], [-23, -7 + y], [-27, 0 + y], [-17, -8 + y]], C);
    if (f > 1) { p.poly([[-7, -23 + y], [-13, -31 + y], [-3, -26 + y]], B); p.poly([[10, -24 + y], [16, -30 + y], [12, -21 + y]], B); }
  } },
  // A kite that kept flying.
  galewisp: { pal: ['#6d6fd6', '#b9e2ff', '#ff9ad0', '#ffffff', '#1e1b4a'], draw: (p, f, b, w) => {
    const y = -9 - b * 2;
    p.limb(-8, -9 + y, -17, -3 + y + w * 2, 2, 1.6, C); p.limb(-17, -3 + y + w * 2, -25, -7 + y - w * 2, 1.6, 1.2, C); for (const [x, k] of [[-15, -4 + w * 1.6], [-23, -6 - w]] as Pt[]) p.poly([[x - 3, k - 3 + y], [x + 3, k + 3 + y], [x + 3, k - 3 + y], [x - 3, k + 3 + y]], C);
    p.poly([[0, -12 + y], [-14 - f * 2, -30 + y - w * 3], [-2, -26 + y]], B, { d: -1 });
    p.poly([[-10, -9 + y], [4, -26 + y], [20, -14 + y], [6, -2 + y]], A); p.poly([[-10, -9 + y], [4, -26 + y], [5, -13 + y]], B, { soft: true }); p.limb(-9, -9 + y, 19, -14 + y, 1, 1, D, { soft: true, t: 1 });
    p.poly([[2, -9 + y], [-8 - f, 8 + y + w * 3], [10, -5 + y]], B);
    p.eye(9, -18 + y, E, D, 3); p.eye(14, -16 + y, E, D, 2);
    if (f > 0) { p.poly([[4, -26 + y], [2, -36 + y], [9, -23 + y]], C); }
    if (f > 1) { p.limb(-6, -4 + y, -14, 7 + y - w * 2, 1.6, 1.2, C); p.poly([[19, -15 + y], [28, -19 + y], [20, -11 + y]], C); }
  } },
  // A beetle that stores lightning for later.
  volthorn: { pal: ['#4a4f9c', '#2b2d5c', '#ffd93b', '#fffbd0', '#14142e'], draw: (p, f, b) => {
    for (const [x, k] of [[-9, -13], [-1, -2], [7, 9]] as Pt[]) { p.limb(x, -8, k, 0, 3.6, 2.4, B); }
    p.ell(-3, -14 - b, 14, 11, A); p.limb(-3, -25 - b, -5, -4 - b, 1, 1, B, { t: 0, soft: true });
    p.poly([[-13, -15 - b], [-6, -21 - b], [-8, -15 - b], [-1, -18 - b], [-11, -7 - b], [-8, -13 - b]], C, { t: 4 });
    p.poly([[4, -20 - b], [9, -22 - b], [6, -16 - b], [10, -16 - b], [3, -8 - b], [5, -14 - b], [1, -14 - b]], C, { t: 4 });
    p.ell(13, -12 - b, 7, 6.5, B); p.eye(14, -15 - b, C, D, 2);
    p.poly([[13, -17 - b], [17, -27 - b - f * 2], [27 + f, -34 - b - f * 3], [22, -24 - b - f], [18, -15 - b]], C); p.poly([[17, -9 - b], [24, -8 - b], [18, -6 - b]], C);
    if (f > 0) { p.poly([[-10, -23 - b], [-15, -32 - b], [-5, -25 - b]], C); p.poly([[-2, -25 - b], [-3, -35 - b], [4, -24 - b]], C); }
    if (f > 1) { p.poly([[-16, -17 - b], [-25, -22 - b], [-16, -11 - b]], C); p.poly([[20, -24 - b], [16, -36 - b], [24, -28 - b]], C); }
  } },
  // A great owl that arrives with its own weather.
  tempestrix: { pal: ['#59508f', '#c8c0ea', '#ffe26a', '#ffffff', '#1a1338'], draw: (p, f, b, w) => {
    const y = -2 - b;
    p.limb(-4, -5 + y, -5, 0, 3, 3, C); p.limb(5, -5 + y, 6, 0, 3, 3, C);
    p.poly([[-7, -26 + y], [-27 - f * 3, -40 + y - w * 4], [-26 - f * 2, -30 + y - w * 3], [-29 - f * 2, -25 + y - w * 2], [-23, -21 + y - w], [-23, -14 + y], [-7, -10 + y]], A, { d: -1 }); p.poly([[-9, -23 + y], [-22, -31 + y - w * 3], [-19, -20 + y - w], [-9, -15 + y]], B, { soft: true, d: -1 });
    p.ell(0, -17 + y, 11.5, 14, A); p.ell(3, -14 + y, 7.6, 10, B, { soft: true }); for (const [x, k] of [[0, -18], [5, -17], [2, -13], [7, -12], [3, -8]] as Pt[]) p.poly([[x - 1.6, k + y], [x + 1.6, k + y], [x, k + 2.6 + y]], A, { t: 2, soft: true });
    p.poly([[8, -26 + y], [28 + f * 3, -39 + y - w * 4], [27 + f * 2, -30 + y - w * 3], [30 + f * 2, -25 + y - w * 2], [24, -21 + y - w], [24, -14 + y], [9, -11 + y]], A); p.poly([[11, -24 + y], [23, -31 + y - w * 3], [20, -20 + y - w], [11, -16 + y]], B, { soft: true });
    p.ell(2, -33 + y, 10, 8.5, A); p.ell(-1, -33 + y, 4.4, 4.4, B); p.ell(7.6, -33 + y, 4.2, 4.4, B); p.ell(0, -33 + y, 2.4, 2.8, C, { t: 4 }); p.ell(8, -33 + y, 2.2, 2.8, C, { t: 4 }); p.dot(0.6, -34 + y, D, 0, 2); p.dot(8.2, -34 + y, D, 0, 2);
    p.poly([[2.4, -32 + y], [6, -32 + y], [4.6, -27 + y]], C); p.poly([[-7, -37 + y], [-11, -47 + y], [-1, -40 + y]], A); p.poly([[10, -38 + y], [15, -47 + y], [5, -40 + y]], A);
    if (f > 0) p.poly([[-2, -41 + y], [-1, -47 + y], [1, -43 + y], [3, -50 + y], [5, -43 + y], [7, -47 + y], [7, -41 + y]], C);
    if (f > 1) { p.poly([[-20, -12 + y], [-15, -7 + y], [-19, -7 + y], [-15, 0 + y], [-24, -7 + y], [-20, -7 + y]], C); p.poly([[22, -12 + y], [27, -7 + y], [23, -7 + y], [27, 0 + y], [18, -7 + y], [22, -7 + y]], C); }
  } },
  // Wings like two windows into nothing.
  voidmoth: { pal: ['#3a2358', '#1a0f2e', '#ff6fae', '#ffe9f6', '#0b0616'], draw: (p, f, b, w) => {
    const y = -8 - f - b * 2, k = w * 3;
    p.poly([[-2, -20 + y], [-25 - f * 2, -40 + y - k], [-31 - f * 2, -29 + y - k], [-25, -17 + y], [-4, -13 + y]], A); p.poly([[2, -20 + y], [25 + f * 2, -40 + y - k], [31 + f * 2, -29 + y - k], [25, -17 + y], [4, -13 + y]], A);
    p.poly([[-3, -13 + y], [-22, -14 + y + k * 0.5], [-24 - f, -2 + y + k * 0.5], [-14, 4 + y + k], [-3, -6 + y]], A, { d: -1 }); p.poly([[3, -13 + y], [22, -14 + y + k * 0.5], [24 + f, -2 + y + k * 0.5], [14, 4 + y + k], [3, -6 + y]], A, { d: -1 });
    for (const s of [-1, 1]) { p.ell(s * 20, -28 + y - k * 0.7, 5.6, 5.6, D, { t: 0, soft: true }); p.ell(s * 20, -28 + y - k * 0.7, 3.8, 3.8, C, { soft: true }); p.ell(s * 20, -28 + y - k * 0.7, 1.6, 1.8, E, { t: 4, soft: true }); p.ell(s * 16, -6 + y + k * 0.5, 2.6, 2.6, C, { soft: true }); }
    p.ell(0, -10 + y, 4, 10, B); for (const q of [-13, -9, -5]) p.limb(-2, q + y, 2, q + y, 1.2, 1.2, C, { soft: true }); p.ell(0, -20 + y, 6, 4.6, E, { d: -1 }); p.ell(0, -25 + y, 5, 4.6, B); p.eye(-4, -27 + y, C, E, 3); p.eye(2, -27 + y, C, E, 3);
    p.limb(-2, -29 + y, -9, -37 + y + w, 1.6, 1.2, C); p.limb(2, -29 + y, 9, -37 + y + w, 1.6, 1.2, C); p.ell(-10, -38 + y + w, 1.8, 1.8, E); p.ell(10, -38 + y + w, 1.8, 1.8, E);
    if (f > 0) { p.poly([[-14, 3 + y + k], [-18, 10.8 + y], [-9, 1 + y + k]], C); p.poly([[14, 3 + y + k], [18, 10.8 + y], [9, 1 + y + k]], C); }
    if (f > 1) { p.poly([[-4, -29 + y], [-3, -38 + y], [0, -33 + y], [3, -38 + y], [4, -29 + y]], E, { d: -1 }); }
  } },
  // The bell itself, tired of being rung by others.
  knellkeeper: { pal: ['#d99a3a', '#7a4a86', '#ff5f8a', '#fff4c4', '#2a1630'], draw: (p, f, b, w) => {
    const y = -3 - b;
    p.limb(-6, -7 + y, -8, 0, 5, 5, B); p.limb(6, -7 + y, 8, 0, 5, 5, B);
    p.limb(-12, -22 + y, -19, -14 + y, 4, 3.6, B); p.ell(-20, -12 + y, 3.4, 3.4, B);
    p.poly([[-16, -6 + y], [-12, -13 + y], [-11, -26 + y], [-7, -33 + y], [0, -35 + y], [7, -33 + y], [11, -26 + y], [12, -13 + y], [16, -6 + y]], A); p.poly([[-17, -5 + y], [-16, -9 + y], [16, -9 + y], [17, -5 + y]], A, { d: 1 }); p.limb(-10, -27 + y, 10, -27 + y, 1.4, 1.4, A, { t: 1, soft: true });
    p.ell(2, -18 + y, 7, 6.4, D, { t: 0 }); p.ell(3, -18 + y, 4.4, 4.6, C); p.ell(4, -18 + y, 2, 2.6, E, { t: 4 });
    p.limb(0, -36 + y, 0, -40 + y, 5, 5, B); p.ell(0, -41 + y, 4.6, 3.4, B);
    p.limb(12, -22 + y, 19, -20 + y, 4, 3.6, B); p.limb(20, -10 + y, 23 + w, -36 + y, 2.4, 2.4, B, { d: 1 }); p.ell(23.4 + w, -38 + y, 5 + f * 0.8, 4.4 + f * 0.6, A); p.ell(20, -20 + y, 3.4, 3.4, B);
    if (f > 0) { p.poly([[-10, -29 + y], [-20, -36 + y], [-12, -22 + y]], B); p.poly([[9, -30 + y], [15, -38 + y], [12, -24 + y]], B); }
    if (f > 1) { for (const s of [-1, 1]) p.poly([[s * 3, -43 + y], [s * 9, -51 + y], [s * 6, -41 + y]], C); p.ell(0, -47 + y, 2.6, 3, C); }
  } },
};

// Someone you know, leaning on a stick.
LOOK.wrenecho = { pal: ['#3f7a6c', '#e9e2d4', '#b98a6a', '#ffe9a0', '#2a1a22'], draw: (p, _f, b, w) => {
  const y = -b * 0.6;
  p.limb(-4, -6, -5, 0, 4, 4, D, { t: 1 }); p.limb(4, -6, 5, 0, 4, 4, D, { t: 1 });
  p.poly([[-12, -2 + y], [-9, -22 + y], [-4, -27 + y], [5, -27 + y], [9, -22 + y], [12, -2 + y]], A); p.poly([[-3, -3 + y], [-1, -22 + y], [2, -22 + y], [3, -3 + y]], A, { d: -1 });
  p.ell(0, -32 + y, 9.5, 9.5, A); p.ell(2, -31 + y, 7, 7.4, C, { t: 2 }); p.poly([[-5, -33 + y], [-3, -39 + y], [4, -40 + y], [8, -36 + y], [2, -36 + y]], B);
  p.poly([[-3, -28 + y], [-1, -19 + y], [4, -16 + y + w * 0.4], [8, -20 + y], [8, -28 + y], [5, -26 + y], [1, -25 + y]], B);
  p.eye(1, -32 + y, E, D, 2); p.eye(6, -32 + y, E, D, 2);
  p.limb(-9, -20 + y, -13, -11 + y, 3.6, 3.2, A); p.limb(9, -20 + y, 16, -17 + y, 3.6, 3.2, A); p.ell(17, -17 + y, 2.4, 2.4, C, { t: 2 });
  p.limb(17, 0, 18 + w * 0.3, -33 + y, 1.8, 1.8, D, { t: 3 }); p.ell(18 + w * 0.3, -35 + y, 3.4, 3.4, E, { soft: true, t: 4 });
} };

// The first Warden, sitting where she sat down. One hand is flat on the bell, and has been for three hundred years.
LOOK.firsthand = { pal: ['#6f7f9c', '#d9d4e2', '#d8c6bc', '#ffd98a', '#d99a3a'], draw: (p, _f, b, w) => {
  const y = -b * 0.5;
  p.poly([[6, 0], [8, -8], [10, -15], [16, -19], [23, -15], [25, -8], [27, 0]], E); p.limb(6, -1, 27, -1, 3.4, 3.4, E, { d: 1 }); p.limb(11, -12, 22, -12, 1.4, 1.4, E, { t: 1, soft: true });
  p.poly([[-17, 0], [-15, -9 + y], [-9, -24 + y], [-3, -28 + y], [5, -27 + y], [9, -20 + y], [8, -8], [10, 0]], A); p.poly([[-6, 0], [-3, -10], [5, -9], [10, 0]], A, { d: -1 });
  p.poly([[-12, -10 + y], [-11, -34 + y], [-5, -42 + y], [4, -43 + y], [10, -37 + y], [9, -27 + y], [-2, -20 + y], [-7, -6 + y + w * 0.4]], B); p.ell(3, -33 + y, 6.8, 7.8, C, { t: 2 });
  p.poly([[-4, -32 + y], [-2, -40 + y], [4, -42 + y], [9, -37 + y], [9, -33 + y], [4, -37 + y]], B, { d: 1 });
  p.limb(2, -31.5 + y, 4, -31 + y, 1, 1, A, { t: 0, soft: true }); p.limb(7, -31 + y, 8.6, -31.5 + y, 1, 1, A, { t: 0, soft: true }); p.limb(4, -27 + y, 6.4, -27.2 + y, 1, 1, A, { t: 1, soft: true });
  p.limb(6, -22 + y, 13, -24 + y, 5, 4, A); p.limb(13, -24 + y, 16, -20.5, 3.4, 3, C); p.ell(16.5, -19.6, 5, 2.4, C, { t: 3 }); p.ell(16.5, -18, 6 + w * 0.3, 1.6, D, { soft: true, t: 4 });
  p.limb(-9, -20 + y, -14, -9 + y, 4.4, 3.6, A); p.ell(-14.5, -7 + y, 2.6, 2.6, C, { t: 2 });
} };

Object.assign(LOOK, MORE_LOOK, NIGHT_LOOK);

const FRAMES = 4;
const cache = new Map<string, HTMLCanvasElement[]>();
const regal: [string, number][] = [];
let weight = 0, painted = 0;

/** The second evolution path burns in another colour. */
const ACCENT: Record<El, [string, string]> = { ember: ['#4fc4ff', '#d9f6ff'], tide: ['#ff9ad0', '#ffe3f2'], bloom: ['#ffb03d', '#fff0b8'], storm: ['#b88cff', '#f0e2ff'], hollow: ['#7dffe0', '#e6fff8'] };
export type Skin = 'own' | 'gild' | 'alt' | 'wild' | 'night' | RegaliaId;
/** Wild Wraiths are drained of colour and lit from inside; Gilded ones have turned to gold. */
function palette(cols: string[], skin: Skin, el: El): Ramp[] {
  if (skin === 'alt') return cols.map((c, i) => ramp(i === 2 || i === 3 ? ACCENT[el][i - 2] : c));
  return cols.map((c, i) => {
    const r = ramp(c);
    if (skin === 'own') return r;
    const lum = (q: number[]): number => q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15;
    const k = skin === 'gild' ? 0.72 : skin === 'night' ? (i === 2 || i === 3 ? 0.55 : 0.66) : i === 2 || i === 3 ? 0.1 : 0.42;
    return r.map((q) => {
      const l = lum(q) / 255;
      const to = skin === 'gild' ? [80 + 190 * l, 40 + 190 * l, 30 + 90 * l * l] : skin === 'night' ? (i === 2 || i === 3 ? [150 + 105 * l, 215 + 40 * l, 255] : [18 + 110 * l, 34 + 150 * l, 82 + 185 * l]) : [40 + 150 * l, 34 + 130 * l, 66 + 160 * l];
      return [q[0] + (to[0] - q[0]) * k, q[1] + (to[1] - q[1]) * k, q[2] + (to[2] - q[2]) * k].map((v) => Math.max(0, Math.min(255, v))) as [number, number, number];
    });
  });
}

/** One creature in one pose. With `room` the sheet is that much larger on every side, to see whether anything of it falls off: see tests/drawn.test.ts. */
export function dots(id: string, form: number, size: number, i: number, ramps: Ramp[] = [], room = 0): Pix {
  const foot = footAt(size), w = Math.ceil(80 * size) + room * 2, h = Math.ceil(64 * size) + foot + room * 2, p = new Pix(w, h, ramps);
  p.view(w / 2, h - foot - room, GROWN[form] * size);
  pose(id, form, p, i);
  return p;
}
const GROWN = [0.8, 1, 1.1];
function pose(id: string, form: number, p: Pix, n: number): void { const q = (n / FRAMES) * Math.PI * 2; (LOOK[id] ?? LOOK.ashling).draw(p, form, Math.sin(q) * 0.9, Math.cos(q) * 1.1); }
function bake(id: string, form: number, skin: Skin, size: number, i: number): HTMLCanvasElement {
  const look = LOOK[id] ?? LOOK.ashling;
  if (isRegalia(skin)) { const W = Math.ceil(116 * size), foot = footAt(size), H = Math.ceil(88 * size) + foot; return robe(skin, form, W, H, H - foot, GROWN[form] * size, i / LOOPS, (p) => pose(id, form, p, i)); }
  return dots(id, form, size, i, palette(look.pal, skin, SP[id]?.el ?? 'ember')).bake(skin === 'wild' || skin === 'night' ? [22, 10, 40] : [24, 12, 32]);
}
/** One picture for lists and buttons. The other three frames are only drawn once somebody has to move. */
export function still(id: string, form: number, skin: Skin = 'own', size = 1): HTMLCanvasElement {
  const key = `${id}|${form}|${skin}|${size}`;
  let f = cache.get(key);
  if (!f) {
    cache.set(key, (f = [bake(id, form, skin, size, 0)]));
    // Regalia are big: at most about 30 MB of them stays in memory.
    if (isRegalia(skin)) {
      const n = f[0].width * f[0].height * 4 * LOOPS;
      regal.push([key, n]);
      for (weight += n; weight > 3e7 && regal.length > 1;) { const [k, m] = regal.shift()!; cache.delete(k); weight -= m; }
    }
  }
  return f[0];
}
/** Four idle frames, drawn once and kept. The feet sit footAt(size) pixels above the bottom edge. */
export function frames(id: string, form: number, skin: Skin = 'own', size = 1): HTMLCanvasElement[] {
  still(id, form, skin, size);
  const f = cache.get(`${id}|${form}|${skin}|${size}`)!;
  for (let i = 0; i < loop(skin); i++) f[i] ??= bake(id, form, skin, size, i);
  return f;
}
const loop = (skin: Skin): number => (isRegalia(skin) ? LOOPS : FRAMES);
/** One moment of the idle loop. Regalia have three times the frames, so each is only drawn when its turn comes. */
export function frameAt(id: string, form: number, skin: Skin, size: number, n: number): HTMLCanvasElement {
  still(id, form, skin, size);
  const f = cache.get(`${id}|${form}|${skin}|${size}`)!, i = n % loop(skin);
  if (f[i]) return f[i];
  // Painting one takes a phone a few milliseconds, so never two in the same frame: until then the last one stays.
  const now = performance.now();
  if (now - painted < 45) { for (let k = i; k >= 0; k--) if (f[k]) return f[k]; }
  painted = now;
  return (f[i] = bake(id, form, skin, size, i));
}
const flashes = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
export function flash(src: HTMLCanvasElement): HTMLCanvasElement {
  let c = flashes.get(src);
  if (!c) flashes.set(src, (c = silhouette(src, '#fff')));
  return c;
}
/** Rows below the ground, where feet and tails hang over it a little. A large picture needs more of them. */
export const FOOT = 6;
export const footAt = (size: number): number => Math.max(FOOT, Math.ceil(3.8 * size + 1));
/** How wide and how tall somebody really is at size 1, without the empty edge around the picture. */
const bodies = new Map<string, [w: number, h: number]>();
export function bodyOf(id: string, form: number, skin: Skin): [w: number, h: number] {
  const key = `${id}|${form}|${skin}`, had = bodies.get(key);
  if (had) return had;
  const c = still(id, form, skin, 1), d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, x1 = 0, y0 = c.height;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 120) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
  const out: [number, number] = [Math.max(8, x1 - x0 + 1), Math.max(8, c.height - y0 - FOOT)];
  bodies.set(key, out);
  return out;
}
