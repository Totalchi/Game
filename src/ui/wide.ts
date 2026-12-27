import type { App } from './app';
import type { Panel } from './panels';
import type { Where } from '../core/goals';
import type { El } from '../core/data';
import type { Scene } from './scene';
import type { Timing } from './timing';
import type { Stage } from '../night/stage';

/**
 * Everything that only a big screen needs: its frames, its drawings and its pages. It is loaded when there is a big screen,
 * so a phone never waits for it or runs it, and nothing in here can change what a phone shows.
 */
/** The parts of the frame that a big screen adds something to. */
export interface Parts { top: HTMLElement; aims: HTMLElement; nav: HTMLElement }
export interface Trim { update(): void }
/** What the small game takes from it as well. */
export interface Basics {
  /** Works out the sizes for this window. Again after every change of the window. */
  dress(): void;
  /** A drawing instead of a line icon. */
  picture(name: string): HTMLCanvasElement | null;
  /** The sign of an element. */
  sign(el: El): HTMLCanvasElement;
  /** The field at the gate, where they come down four paths. */
  gate(cv: HTMLCanvasElement): Stage;
}
export interface Wide extends Basics {
  /** The fight, over the whole window. It asks how far the buttons on top come down, and how high the boards below reach. */
  scene(cv: HTMLCanvasElement, top: () => number, foot: () => number): Scene;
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
  trim(app: App, parts: Parts): Trim;
}
let kit: Wide | null = null, base: Basics | null = null;
/** A window on a pc or a tablet on its side, where the pages lie next to each other. The same line as in pc.css. */
export const big = (): boolean => matchMedia('(min-width: 960px) and (min-height: 521px)').matches;
export const wide = (): Wide | null => (kit && big() ? kit : null);
export const basic = (): Basics | null => (base && big() ? base : null);
/** The small game brings its own part of it. */
export const furnish = (b: Basics): void => { base = b; b.dress(); };
/** Fetches it if this screen needs it and it is not here yet. Without it the game still works, as on a phone. */
export async function widen(): Promise<boolean> {
  if (!big() || kit) return false;
  try { kit = (await import('./pc/index')).kit; furnish(kit); return true; } catch { return false; }
}
