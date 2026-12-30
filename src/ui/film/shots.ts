import type { Air, Foley } from './foley';
import type { Stage } from './stage';

/** One take. What you see is a function of the moment, so it can be stopped, seen again, and shown as a still in the book. */
export interface Shot {
  /** Seconds it lasts at least, also when nobody reads it out. */
  len: number;
  draw: (s: Stage) => void;
  /** What there is to hear, at which second. */
  cues?: readonly (readonly [at: number, make: (a: Foley) => void])[];
  /** What the heart does on its beats; `wait` is how many seconds away that beat still is. */
  beat?: (a: Foley, n: number, wait: number) => void;
  /** This second of it falls on a beat of the music. */
  on?: number;
  /** Rain, a fire, wind: as long as it lasts. */
  air?: Air;
  /** The song under it; '' is silence. Left out, the one before goes on. */
  song?: string;
  /** The player has a part in this. True when a tap at this moment is what was asked for. */
  asks?: { hint: string; /** From when on somebody who does nothing is told what to do. */ from: number; right: (s: Stage) => boolean; /** How well, 0 to 1. */ how: (s: Stage) => number; /** What that sounds like. */ sound: (a: Foley, well: number) => void; /** After this many seconds it goes on by itself. */ till: number; /** How long there is something to see after it. */ rest?: number };
  /** The moment that says it all, for the book. */
  still?: number;
}
