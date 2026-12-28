import type { App } from './app';
import type { Panel } from './panels';
import type { Where } from '../core/goals';
import type { El } from '../core/data';
import type { Scene } from './scene';
import type { Timing } from './timing';
import type { Stage } from '../night/stage';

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
export interface Gear extends Basics {
  /** The fight, over the whole window. It asks how far the buttons on top come down, and how high the boards below reach. */
  scene(cv: HTMLCanvasElement, top: () => number, ends: () => Ends): Scene;
  timing(cv: HTMLCanvasElement): Timing;
  /** Hangs a dialog in a frame. */
  hang(el: HTMLElement): void;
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
