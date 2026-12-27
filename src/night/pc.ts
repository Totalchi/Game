import { basics } from '../ui/pc/basics';
import './pc.css';
import { Rampart } from '../ui/pc/gate';
import type { Basics } from '../ui/wide';

/** Beatstiary on a big screen: the frames and the gate of the big game, with a name of its own in front of the night. */
export const kit: Basics = { ...basics, gate: (cv) => { const r = new Rampart(cv); r.name = ['BEAT', 'STIARY']; return r; } };
