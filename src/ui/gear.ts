import type { App } from './app';
import type { Panel } from './panels';
import type { Where } from '../core/goals';
import type { El } from '../core/data';
import type { Scene } from './scene';
import type { Timing } from './timing';
import type { Stage } from '../night/stage';
import type { Skin } from './creatures';

/**
 * What the game is made of on every screen: its frames, its drawings and its pages. All of it is in kit/, which hands it over
 * when the game starts (furnish), so the rest of the game can ask for it here without knowing how it is made.
 */
/** The parts of the frame around the pages, for whatever has to be added to them. */
export interface Parts { top: HTMLElement; aims: HTMLElement; nav: HTMLElement }
export interface Trim { update(): void }
/** What the small game takes from it as well. */
export interface Basics {
  /** Works out the sizes for this window. Again after every change of the window. */
  dress(): void;
  /** The drawing with this name. */
  picture(name: string): HTMLCanvasElement | null;
  /** The sign of an element. */
  sign(el: El): HTMLCanvasElement;
  /** The field at the gate, where they come down four paths. */
  gate(cv: HTMLCanvasElement): Stage;
}
/** How far the boards of a fight come in over the picture, in css pixels: from below on your side and on theirs, and what a notch takes from both sides. */
export type Ends = readonly [yours: number, theirs: number, rim: number];
/** How the Rift opens, step by step. What comes out is decided long before: this only shows it. */
export interface Opening {
  /** Once around the ring: its stones take this colour one by one. */
  lap(color: string, ms: number): void;
  /** All light goes. */
  hush(): void;
  /** It opens, and cards come out. `rank` is how rare the best of them is, from 0 to 4. */
  burst(rank: number): void;
  /** Something is about to happen in this colour. */
  omen(color: string): void;
  /** A shape with the light behind it, standing in this box. It comes from that card, or else from the middle of the ring. */
  meet(id: string, skin: Skin, rank: number, color: string, box: () => DOMRect, from: DOMRect | null): void;
  /** And there it is. */
  show(): void;
  /** Back into its card. */
  leave(to: DOMRect, after: () => void): void;
}
export interface Gear extends Basics {
  /** The fight, over the whole window. It asks how far the buttons on top come down, and how high the boards below reach. */
  scene(cv: HTMLCanvasElement, top: () => number, ends: () => Ends): Scene;
  timing(cv: HTMLCanvasElement): Timing;
  /** Hangs a dialog in a frame. */
  hang(el: HTMLElement): void;
  /** The red cross of such a frame, for something that has none. */
  cross(away: (ev: Event) => void, name?: string): HTMLElement;
  /** The Rift over the whole window, behind what is in this dialog. Without its ring it is only the light somebody arrives in. */
  rift(el: HTMLElement, ring: boolean, shakes: boolean): Opening;
  /** The seal on the back of a card. */
  seal(color?: string): HTMLCanvasElement;
  /** The picture behind the name of the game. */
  camp(app: App): HTMLElement;
  /** How many dots of the world fit in the window, and how large one of them is. */
  film(): [w: number, h: number, dot: number];
  panels(app: App): Record<Where, Panel>;
  /** Brings up whatever a tour is about to point at, when it is on another page of a book. Nothing means the first page. */
  seek(at: string): void;
  /** Shows this stage on the map. */
  visit(stage: number): void;
  /** What goes into the frame around the pages besides the buttons. */
  trim(app: App, parts: Parts): Trim | null;
}
let all: Gear | null = null, base: Basics | null = null;
/** A window on a pc or a tablet on its side, where the pages lie next to each other. The same line as @wide in the style sheets. */
export const big = (): boolean => matchMedia('(min-width: 960px) and (min-height: 521px)').matches;
/** A phone on its side: hardly any height, so everything goes next to each other. */
export const lying = (): boolean => !big() && matchMedia('(orientation: landscape) and (max-height: 520.98px)').matches;
export const gear = (): Gear => all!;
export const basic = (): Basics => base!;
/** Before anything is drawn. The small game brings its own part of it. */
export const furnish = (b: Basics | Gear): void => { base = b; if ('panels' in b) all = b; b.dress(); };
