import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/jersey-20/latin-400.css';
import './pc.css';
import type { Wide } from '../wide';
import { creaturesPanel, deepPanel, skillsPanel } from '../panels';
import { homePanel } from '../home';
import { Field, Rings } from './fight';
import { pixicon } from './icons';
import { roadPanel } from './road';
import { chip } from './signs';
import { dress } from './skin';
import { trim } from './trim';

export const kit: Wide = {
  dress,
  picture: pixicon,
  trim,
  sign: chip,
  scene: (cv, top, foot) => new Field(cv, top, foot),
  timing: (cv) => new Rings(cv),
  panels: (app) => ({ road: roadPanel(app), creatures: creaturesPanel(app), home: homePanel(app), skills: skillsPanel(app), deep: deepPanel(app) }),
};
