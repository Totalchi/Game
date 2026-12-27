import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/jersey-20/latin-400.css';
import './pc.css';
import './windows.css';
import './tale.css';
import './pages.css';
import type { Wide } from '../wide';
import { beastsPanel, type Roost } from './beasts';
import { Field, Rings } from './fight';
import { hallPanel } from './hall';
import { homelyPanel, type Haven } from './homely';
import { pixicon } from './icons';
import { steer } from './keys';
import { nightCamp } from './night';
import { roadPanel } from './road';
import { shaftPanel } from './shaft';
import { chip } from './signs';
import { dotOf, dress } from './skin';
import { trim } from './trim';
import { hang } from './window';

let roost: Roost | null = null, haven: Haven | null = null;
export const kit: Wide = {
  dress,
  picture: pixicon,
  trim,
  sign: chip,
  hang,
  camp: nightCamp,
  film: () => { const q = Math.min(3, window.devicePixelRatio || 1), w = Math.round(innerWidth * q), h = Math.round(innerHeight * q), z = dotOf(w, h); return [Math.ceil(w / z), Math.ceil(h / z), z / q]; },
  scene: (cv, top, foot) => new Field(cv, top, foot),
  timing: (cv) => new Rings(cv),
  seek: (at) => { roost?.seek(at); haven?.seek(at); },
  panels: (app) => (steer(app), { road: roadPanel(app), creatures: (roost = beastsPanel(app)), home: (haven = homelyPanel(app)), skills: hallPanel(app), deep: shaftPanel(app) }),
};
