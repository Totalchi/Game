import { kindOf, stepOf } from './data';
import type { Fight, Unit } from './fight';

/**
 * From the fourth stage on every stage has a rule of its own, and the rings ask for a sharper eye. This began as a second,
 * harder version of the road; whoever played it liked it better than the first one, so it became the road itself. Whoever
 * wants less of a fight chooses Calm: no rules, wider rings, less pay and no moons, and the story goes on all the same.
 * What counts of a team is held to what fits the place until the stage is won, and every lost try gives a little of it back.
 */
export type TwistId = 'echo' | 'feint' | 'third' | 'air' | 'kin' | 'mend';
export interface Twist { id: TwistId; name: string; icon: string; text: string; answer: string }
export const HARD = {
  from: 4,
  /** What is left of the moment that counts for a Perfect or a Good. */
  ring: 0.85,
  /** Attack of the Wraiths, and what a boss adds to that. */
  hit: 1.12, boss: 1.3,
  /**
   * The most a plain blow does, in healths of an ordinary creature that fits the place. The levels of the road climb far faster
   * than anybody grows, so by level alone a blow went from one health to ten: whoever missed was gone, whoever did not was
   * untouched, and nobody ever had anything to heal. This is as big as a blow can get while whoever is healthy still survives
   * a Good, or a miss while waiting. Whoever is hurt does not.
   */
  bite: 1.7,
  /** What goes through a Perfect ward: enough to make healing, guarding and waiting worth something, never enough to end anybody. */
  graze: 0.05,
  /** How much more health the Wraiths have than their levels say, that many stages after the first with a rule, and the most a whole stage holds, in plain strikes of such a creature. */
  body: 1.6, grown: 12, long: 160,
  /** What every stage of the second night adds to what counts of a team, and to what a blow is measured by. So there is always something to grow for, and one blow does not decide it. */
  count: 0.5, fit: 0.15,
  /** Levels the Wraiths stand higher on the first stages. It grows until `full` and runs out by `out`, where the road itself is steep enough. */
  up: 2.5, full: 10, out: 24,
  /** What every try that failed adds to what counts of a team: levels, and a share of everything else. Nobody stays stuck. */
  learn: 4, more: 0.13, tries: 6,
  /** What every win pays, on top of Resonance. */
  pay: 1.5,
  /** An echo is this much of the blow it follows. */
  echo: 0.5,
  /** The bell tolls every so many rounds, and then every blow is this much harder. */
  bell: 3, toll: 1.7,
  /** What a tired creature still does. */
  tired: 0.6,
  /** Health of a Wraith that stands up again, and what one that was left alone gets back. */
  rise: 0.4, back: 0.3,
};
/**
 * How strong a creature can be on a stage whose Wraiths have level `lv`: a little above where most people are when they first
 * get there, in levels and in everything else (stars, skills, charms, memories). So Hard stays a fight from the second region on, however long you have played; the first ten stages do get easy.
 */
export const hardLimit = (stage: number, lv: number, tries = 0): { lv: number; extra: number } => ({ lv: Math.round(lv * (0.42 + 0.1 * Math.min(1, stage / 40)) + 1.5) + HARD.learn * tries, extra: beside(stage, HARD.count) + HARD.more * tries });
/** What a creature has besides its level, as a factor. */
export const beside = (stage: number, late: number): number => 1.12 + 0.045 * Math.min(stage, 60) + late * Math.max(0, stage - 60);
export const hardUp = (stage: number): number => HARD.up * (stage < HARD.full ? (stage - 2) / (HARD.full - 2) : Math.max(0, 1 - (stage - HARD.full) / (HARD.out - HARD.full)));
const pct = (k: number): string => `${Math.round(Math.abs(k - 1) * 100)}%`;
export const TWISTS: readonly Twist[] = [
  { id: 'echo', name: 'Echoes', icon: 'repeat-2', text: 'Every blow has an echo: a second, lighter one, in another element.', answer: 'The bubble above a Wraith shows both signs. A Perfect on the echo hits back too.' },
  { id: 'feint', name: 'False rings', icon: 'ghost', text: 'Every blow sends two rings. Halfway, the false one fades.', answer: 'The bubble above a Wraith never lies. Look there first, and you know which ring is real.' },
  { id: 'third', name: 'The third bell', icon: 'bell-ring', text: `Every third round a bell tolls, and every blow is ${pct(HARD.toll)} harder.`, answer: 'Break them just before it, or let creatures wait in that round: whoever waits takes less than half.' },
  { id: 'air', name: 'Heavy air', icon: 'weight', text: `A creature that acts two rounds in a row is tired, and does ${pct(HARD.tired)} less damage.`, answer: 'Take turns. Give your focus to whoever is rested, and let the tired one stand guard.' },
  { id: 'kin', name: 'Together', icon: 'link', text: 'A Wraith that falls stands up again once, if another is still standing when the round ends.', answer: 'Wear them all down first. Then let them fall in the same round.' },
  { id: 'mend', name: 'Left alone', icon: 'heart-pulse', text: 'A Wraith that nobody hurts for a whole round gets back a third of its health and all of its guard.', answer: 'Leave nobody alone: moves that hit them all, burns, and Perfect wards count as well.' },
];
export const TWIST = Object.fromEntries(TWISTS.map((x) => [x.id, x])) as Record<TwistId, Twist>;

/** The first ones come one at a time. After that one for the hands or one for the head, and from the third region on one of each. */
const FIRST: Record<number, TwistId> = { 4: 'echo', 5: 'feint', 6: 'third', 7: 'kin', 8: 'air', 9: 'mend', 10: 'feint' };
const HANDS: readonly TwistId[] = ['echo', 'feint'], HEAD: readonly TwistId[] = ['third', 'kin', 'air', 'mend'], ALONE: readonly TwistId[] = ['third', 'air'];
export function twistsOf(stage: number): TwistId[] {
  if (stage < HARD.from) return [];
  if (FIRST[stage]) return [FIRST[stage]];
  const region = Math.floor((stage - 1) / 10), hands = HANDS[(stepOf(stage) + region) % 2], head = kindOf(stage) === 'boss' ? ALONE[region % 2] : HEAD[(stage * 3 + region) % 4];
  return stage > 20 ? [hands, head] : [stage % 2 ? hands : head];
}
/** Shares of Perfects and Goods that are left of what somebody usually hits: narrower rings, and more to look at. */
export function hardHands(perfect: number, good: number, t: readonly TwistId[]): [number, number] {
  const p = perfect * (0.85 + 0.08 * perfect) * (t.includes('feint') ? 0.94 : 1) * (t.includes('echo') ? 0.97 : 1), miss = Math.max(0, 1 - perfect - good) * 1.15 + (t.includes('feint') ? 0.03 : 0);
  return [p, Math.max(0, 1 - p - miss)];
}

// ---------------------------------------------------------------- moons
/** What a first win on Hard leaves on a stage, in the same number as its stars. */
export const MOON = 16, MOONS_PER_KEY = 3;
export const moons = (stars: readonly number[]): number => stars.filter((x) => x & MOON).length;

// ---------------------------------------------------------------- during a fight
/** What a rule means right now, in a few words. */
export function twistLine(f: Fight, id: TwistId): { text: string; bad: boolean } {
  if (id === 'third') { const left = (HARD.bell - (f.round % HARD.bell)) % HARD.bell; return left ? { text: left === 1 ? 'Bell next round' : `Bell in ${left} rounds`, bad: false } : { text: 'The bell tolls!', bad: true }; }
  if (id === 'kin') { const n = f.down.length; return n && f.up.length ? { text: n > 1 ? `${n} will rise` : `${f.down[0].name} will rise`, bad: true } : { text: 'Fell them at once', bad: false }; }
  if (id === 'mend') { const n = f.up.filter((x) => !x.struck).length; return n && f.phase === 'player' ? { text: `${n} untouched`, bad: f.round > 1 } : { text: 'Hurt them all', bad: false }; }
  if (id === 'air') { const n = f.live.filter((h) => f.weary(h)).length; return n ? { text: `${n} tired`, bad: n === f.live.length } : { text: 'All rested', bad: false }; }
  return { text: id === 'echo' ? 'Two hits each' : 'One ring is false', bad: false };
}
/** For the lesson after a defeat. */
export const twistTip = (t: readonly TwistId[]): string => t.map((id) => `${TWIST[id].name}: ${TWIST[id].answer}`).join(' ');
/** The label on a move of a tired creature. */
export const twistTag = (f: Fight, h: Unit, i: number): string | null => (f.weary(h) && f.moveOf(h, i).pow > 0 ? 'Tired' : null);
