import { basics } from './basics';
import { atDesk } from '../../core/desk';
import { keyed } from '../dom';
import { look } from '../keyboard';
import { big, type Gear } from '../gear';
import { beastsPanel, type Roost } from './beasts';
import { Field, Rings } from './fight';
import { hallPanel } from './hall';
import { homelyPanel, type Haven } from './homely';
import { steer } from './keys';
import { nightCamp } from './night';
import { RiftOpening, seal } from './rift';
import { roadPanel, type Trail } from './road';
import { shaftPanel } from './shaft';
import { dotOf } from './skin';
import { trim } from './trim';
import { warm } from './warm';
import { cross, hang } from './window';

let trail: Trail | null = null, roost: Roost | null = null, haven: Haven | null = null;
export const kit: Gear = {
  ...basics,
  trim: (app, parts) => (big() ? trim(app, parts) : null),
  hang,
  cross,
  rift: (el, ring, shakes) => new RiftOpening(el, ring, shakes),
  seal,
  camp: nightCamp,
  film: () => { const q = Math.min(3, window.devicePixelRatio || 1), w = Math.round(innerWidth * q), h = Math.round(innerHeight * q), z = dotOf(w, h); return [Math.ceil(w / z), Math.ceil(h / z), z / q]; },
  scene: (cv, top, ends) => new Field(cv, top, ends),
  timing: (cv) => new Rings(cv),
  seek: (at) => { trail?.seek(at); roost?.seek(at); haven?.seek(at); },
  visit: (stage) => trail?.visit(stage),
  // What Wren explains fits what you play with, and where everything stands on this screen.
  panels: (app) => (atDesk(big() ? keyed() : null), void look(), steer(app), warm(app), { road: (trail = roadPanel(app)), creatures: (roost = beastsPanel(app)), home: (haven = homelyPanel(app)), skills: hallPanel(app), deep: shaftPanel(app) }),
};
