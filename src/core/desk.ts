import { clicks } from './click';
import { COURSE } from './course';
import { LESSONS, LOOK, TOURS, WHERE } from './lessons';

/** On a big screen some things stand somewhere else as well. What Wren says there instead, with a recording of its own. */
export const DESK: Readonly<Record<string, string>> = {
  'See the ring closing in? Tap again, anywhere, at the moment it lands on the circle.': 'See the ring closing in? Click again, anywhere, at the moment it lands on the circle. The space bar works too.',
  'Look at the sign inside the ring. Tap that same sign when the ring lands.': 'Look at the sign inside the ring. Click that same sign when the ring lands, or press its key.',
  'The bar under the fight is Resonance. Perfects, reactions and breaks fill it. Reach the first line.': 'The bar in the top left corner is Resonance. Perfects, reactions and breaks fill it. Reach the first line.',
  'Every boss has one law of its own. It stands in the bar above your team. Tap that bar.': 'Every boss has one law of its own. It stands on the sign at the top. Click that sign.',
  'Every boss has one law. The bar above your team says what it is, and how you stand.': 'Every boss has one law. The sign at the top says what it is, and how you stand.',
  'This is how nearly everything in the game is earned. Next to the stage you can read how hard it will be for you.': 'This is how nearly everything in the game is earned. In the corner of the picture you can read how hard it will be for you.',
  'Everybody here can do something for you. Tap them. Do them a favour, and their help grows stronger for good.': 'Everybody here can do something for you. Click a name. Do them a favour, and their help grows stronger for good.',
  'Some buildings help each other when they stand side by side. A green dot helps, a red one gets in the way. Moving is always free.': 'Some buildings help each other when they stand side by side. A green plus helps, a red minus gets in the way. Moving is always free.',
  'Tap a star to read what it does. The big ones at the ends change a rule instead of a number. You can start over if you change your mind.': 'Click a medal to read what it does. The ones with corners change a rule instead of a number. You can start over if you change your mind.',
  'The little stars above a stage show what you have won there. Stage four is missing one. Tap it.': 'The little stars under a stage show what you have won there. Stage four is missing one. Click it.',
  'This tells you what to expect. I work it out from how well you really tap, so it’s an honest answer.': 'This tells you what to expect. I work it out from how well you really keep time, so it’s an honest answer.',
  'Essence buys levels. Tap this button, or keep your finger on it, until Ashling is level fifteen.': 'Essence buys levels. Click this button, or hold it down, until Ashling is level fifteen.',
  'You put charms on from a creature’s own page. Tap Details next to Ashling.': 'You put charms on from a creature’s own page. Click Details under Ashling’s name.',
  'Rook is our smith. Tap here, or tap the little figure up in the sanctuary. That works too.': 'Rook is our smith. Click here, or click the little figure by the fire. That works too.',
  'Down here it says what a skill does, now and after the next rank. Tap Learn, or keep your finger on it.': 'Over here it says what a skill does, now and after the next rank. Click Learn, or hold it down.',
  'From the fourth stage on, every stage has a rule of its own. Tap it to read what it means. And if you want a quiet day, choose Calm there.': 'From the fourth stage on, every stage has a rule of its own, written right here. For a quiet day, click the glass next to Fight and choose Calm.',
};
/** A big screen you touch keeps its taps, and only gets the lines that say where something stands. */
export const desk = (text: string, mouse = true): string => { const x = DESK[text]; return x && (mouse || !/click|space bar|its key/i.test(x)) ? x : mouse ? clicks(text) : text; };

/** Every line of the lessons: where it is written down, and what it says on a phone. */
let all: { at: object; key: string; text: string }[] | null = null;
/** Changes all of them at once, so that what you read is also what you hear. Without an answer they say again what they say on a phone. */
export function atDesk(mouse: boolean | null): void {
  if (!all) {
    const list: { at: object; key: string; text: string }[] = [], add = <T extends object>(at: T, ...keys: (keyof T & string)[]): void => { for (const key of keys) list.push({ at, key, text: at[key] as string }); };
    for (const x of [...LESSONS, LOOK]) { add(x, 'text', 'learned'); for (const s of x.steps) add(s, 'say'); }
    for (const t of [...Object.values(TOURS), [WHERE]]) for (const s of t) add(s, 'text');
    for (const x of COURSE) { add(x, 'learned'); for (const s of x.steps) add(s, 'text'); }
    all = list;
  }
  for (const { at, key, text } of all) (at as Record<string, string>)[key] = mouse === null ? text : desk(text, mouse);
}
