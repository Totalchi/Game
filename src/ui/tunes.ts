import { REGIONS, kindOf, type Line } from '../core/data';
import { BEDS } from '../core/beds';
import { speakerOf, voiceId } from '../core/voice';

/**
 * Which piece of music plays where. Every place has a list: what was heard last comes back last, a calm tune is followed by a
 * short silence and then by another one, and every fight opens with something else. See tools/music for the pieces themselves.
 */
const ROAD: readonly (readonly string[])[] = REGIONS.map((r) => [r.id, `${r.id}2`]);
/** The wild version of the place itself, and what else suits it. */
const FIGHTS: readonly (readonly string[])[] = [
  ['cinder_f', 'run', 'bright', 'sneak', 'jig'],
  ['reach_f', 'wave', 'jig', 'run', 'iron'],
  ['rot_f', 'jig', 'sneak', 'bright', 'wave'],
  ['span_f', 'bright', 'run', 'wave', 'jig'],
  ['pyre_f', 'iron', 'run', 'elite', 'sneak'],
  ['hollow_f', 'sneak', 'wave', 'iron', 'run'],
];
const BOSS = ['boss', 'boss2', 'boss3'], ELITE = ['elite', 'iron', 'boss2'];
/** Reading for a long time. The first one is the rhyme, and that is the one you should know. */
const MEMORY = ['memory', 'window', 'warmth'];

export interface Spot { id: string; list: readonly string[]; wild?: boolean }
const turn = (list: readonly string[], by: number): string[] => list.map((_, i) => list[(i + by) % list.length]);
export const road = (k: number): Spot => ({ id: `road${k % ROAD.length}`, list: ROAD[k % ROAD.length] });
/** `k` counts places from the start of the road, so the second time round is not the first time again. */
export function fight(k: number, stage: number, boss: boolean): Spot {
  const at = k % FIGHTS.length;
  if (boss) return { id: `boss${k}`, list: k >= FIGHTS.length ? ['night', ...turn(BOSS, k)] : turn(BOSS, k), wild: true };
  if (stage && kindOf(stage) === 'elite') return { id: `elite${at}`, list: [...turn(ELITE, k), FIGHTS[at][0]], wild: true };
  return { id: `fight${at}`, list: k >= FIGHTS.length ? [...turn(FIGHTS[at], 2), 'elite'] : FIGHTS[at], wild: true };
}
/** Home sounds like who is there. That tune always comes first, and first again after every other. */
export const home = (tune: string): Spot => ({ id: `home${tune}`, list: [tune, 'morning', tune, 'dusk'] });
export const memory: Spot = { id: 'memory', list: MEMORY };
export const only = (tune: string): Spot => ({ id: tune, list: [tune] });

/** What lies under a conversation: something warm, something heavy, something that looks up, or the plain one. */
export function bedOf(said: readonly Line[]): string {
  for (const l of said) if (l.text.length > 1 && !l.live) return BEDS[voiceId(speakerOf(l), l.text)] ?? 'story';
  return 'story';
}

/** What the player does with a list. Pure, so it can be tested: time and the state of the speakers come from outside. */
export class Dj {
  private spot = '';
  private at = new Map<string, number>();
  private rest = 0;
  private part = 0;
  constructor(private readonly dice: () => number = Math.random) {}
  /**
   * The song for this moment. `through` tells how often a song has come round, or null when it does not play.
   * `from` is where to begin: a part of the song from 0 to 1, or -1 for where it was left.
   */
  now(s: Spot, through: (song: string) => number | null, time: number): { song: string; from: number } {
    if (s.id !== this.spot) {
      const had = this.at.get(s.id);
      this.spot = s.id; this.rest = 0;
      // A fight never opens like the last one there. A calm place goes on with what it was playing.
      if (s.wild) { this.at.set(s.id, had === undefined ? 0 : (had + 1) % s.list.length); this.part = Math.floor(this.dice() * 2) / 2; }
      else { this.at.set(s.id, had ?? 0); this.part = -1; }
    } else if (this.rest) {
      if (time < this.rest) return { song: '', from: 0 };
      this.rest = 0;
    } else if (s.list.length > 1 && (through(this.song(s)) ?? 0) >= (s.wild ? 2 : 1)) {
      this.at.set(s.id, ((this.at.get(s.id) ?? 0) + 1) % s.list.length);
      this.part = 0;
      // Somewhere quiet, quiet is part of the music.
      if (!s.wild) { this.rest = time + 5; return { song: '', from: 0 }; }
    }
    return { song: this.song(s), from: this.part };
  }
  private song(s: Spot): string { return s.list[(this.at.get(s.id) ?? 0) % s.list.length]; }
}
