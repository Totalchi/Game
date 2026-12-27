import type { Basics } from '../gear';
import { Rampart } from './gate';
import { pixicon } from './icons';
import { chip } from './signs';
import { dress } from './skin';

/** What both games take from this folder: the frames, the drawings, the signs and the field at the gate. */
export const basics: Basics = { dress, picture: pixicon, sign: chip, gate: (cv) => new Rampart(cv) };
