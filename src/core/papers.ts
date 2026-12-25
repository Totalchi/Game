import type { Line, Who } from './data';
import type { State } from './state';
import { PER_REGION, REGIONS } from './data';

/**
 * Things people left lying about. Nobody wrote them for you: they are rules on a door, lists, complaints and minutes, and some of them are not true.
 * You find them by winning in the place where they are, so an old road is worth walking again. The main story never needs them.
 */
export interface Paper {
  id: string;
  name: string;
  /** What it is, and where it was. */
  what: string;
  /** Index into REGIONS, and whether it is only there at night. */
  land: number;
  night?: true;
  when: (s: State) => boolean;
  /** For who has not found it yet. */
  hint: string;
  lines: Line[];
}
const p = (text: string, who: Who = 'paper'): Line => ({ who, text });
const has = (s: State, k: string): boolean => s.seen.includes(k);

export const PAPERS: readonly Paper[] = [
  // Cinder Reaches
  { id: 'd1', name: 'A skipping rhyme', what: 'Chalk on a cellar wall', land: 0, when: (s) => s.best >= 4, hint: 'On a wall in the Cinder Reaches.',
    lines: [p('ONE is for WAKING. TWO is for NOWING. THREE is for SLEEPING.'), p('Under it there is a fourth line. It has been scrubbed off, and written again, and scrubbed off. The bricks are quite worn.'), p('Very low down, in a grown-up’s hand: “Please stop. It is not a nice song. — The House.” And under that, in chalk: “IT IS.”')] },
  { id: 'd2', name: 'House rule', what: 'Painted on the inside of a front door', land: 0, when: (s) => s.best >= 12, hint: 'On a door in the Cinder Reaches, once you have been to the water.',
    lines: [p('Welcome to Candlewick. We do not strike lights here. You fetch it from next door, with the little shovel, and you ask how they are.'), p('If next door is out, try the one after that. It is all the same fire. It came from the window.'), p('Someone has added, in pencil: “Which window?” And someone else: “THE window. You will see.”')] },
  { id: 'd3', name: 'The fire warden’s day book', what: 'Half a page, brown at the edges', land: 0, when: (s) => s.best >= 45, hint: 'In the Cinder Reaches, for someone who has read the register at the Pyre.',
    lines: [p('Tuesday. Small fire at the chandler’s, ten past four in the morning. Out by itself. Small fire at the baths, ten past four. Out by itself. Small fire at Goss’s, ten past four.'), p('I asked Goss what he was doing up at ten past four. He said that he had thought there was somebody at the grate. A child, he said, wanting to be let out.'), p('Goss drinks. Have advised that all chimneys be swept. Sent a copy to the House.')] },
  { id: 'd18', name: 'Number eighty-eight', what: 'A list, from the tenth day', land: 0, night: true, when: (s) => has(s, 's97'), hint: 'In the Cinder Reaches by night, for someone who has heard Mourne’s other number.',
    lines: [p('86. Osgood, Nell. Known to all. 87. A man, from out of town, with a map to the baths.'), p('88. A child, at the gate. About so high. Smelled of rain, which is odd, as it had not rained. Blue wool in the left hand. No name given. Nobody has come to say whose.'), p('And next to it, in lamp oil: “Then I’ll do that one first. — E.”')] },
  // Sunken Reach
  { id: 'd4', name: 'The lower layer', what: 'A piece of painted plaster from the temple wall', land: 1, when: (s) => s.best >= 19, hint: 'In the Sunken Reach, where there is a picture on a wall.',
    lines: [p('Four people, holding up a bell. The paint has come away at the bottom, and there is another picture behind it.'), p('It is the same bell. Nobody is holding it up. There is only a hand, lying flat on it, the way you would feel a forehead.'), p('And next to that a window, and in the window something small and yellow. The painter took great care over it.')] },
  { id: 'd5', name: 'Choir register, absences', what: 'A ledger. The last third of it is wet', land: 1, when: (s) => has(s, 's75'), hint: 'In the Sunken Reach, once you know who was late.',
    lines: [p('Lull, T. Late. Lull, T. Late. Lull, T. Late, and wet through, and laughing. Lull, T. Present! (He had got the day wrong.)'), p('Spring term. It is hereby agreed that Lull, T., is not to be waited for any more. We will begin without him.'), p('It is the last thing in the book.')] },
  { id: 'd8', name: 'A letter that was not sent', what: 'Very neat. Folded eleven times', land: 1, night: true, when: (s) => has(s, 's53') && (s.folk.hale?.n ?? 0) >= 2, hint: 'On the old road by the water, at night. Hale has to trust you first.',
    lines: [p('To the council. I write with regard to my report, which was returned to me with one sentence fewer.', 'hale'), p('I should like it put back. I have been thinking about it at night. I find that I cannot think about anything else at night.', 'hale'), p('If this is inconvenient, I would ask you to consider that I may be right. I am not often wrong about time. I will hand this in on Monday.', 'hale'), p('It is dated the Friday before.')] },
  // Rotwood
  { id: 'd16', name: 'The back of a recipe', what: 'It was under a flower pot', land: 2, when: (s) => s.best >= 31, hint: 'In the Rotwood, where Wren used to weed.',
    lines: [p('“Soup. An onion. Another onion. Whatever Hale says not to put in. Four bowls.”', 'journal'), p('“Four? Crossed it out. Wrote three. My hand’s written four again. I’m going to stop arguing with my hand, it’s older than I am.”', 'journal'), p('“Edda took the firewood in today. She took it IN. She didn’t say anything, and nor did I, and I walked home on about two feet of air.”', 'journal')] },
  { id: 'd9', name: 'Low Tarry, births', what: 'A register. The lines have been drawn with a ruler', land: 2, night: true, when: (s) => has(s, 's66'), hint: 'In the Rotwood at night. Somebody from a quiet valley dropped it.',
    lines: [p('Josse Tarry, a boy, loud. Ann Weir, a girl, louder. Prudence, a girl, mine. Would not wait for the towels.'), p('After that there is a new page for each year. The date is on it, and the lines have been ruled, and there is nothing on them. Nineteen pages.'), p('Then, crooked, and in a great hurry: “A GIRL. LISE’S. OH, SHE’S LOUD.”')] },
  { id: 'd17', name: 'Carved in the swing', what: 'Under the seat, where only somebody small would see it', land: 2, night: true, when: (s) => s.best >= 90, hint: 'Where the brambles were. You have to lie on your back.',
    lines: [p('Old letters, very worn, with a hat on the seven: “4 IS FOR GOING. I AM 7.”'), p('Next to it, newer, and much deeper: “AND 5 IS FOR ASKING WHO ELSE IS COMING. I MADE THAT UP. OSK.” He has gone over the K three times.')] },
  // Fracture Span
  { id: 'd6', name: 'The minutes', what: 'Of the House, that autumn. Bound in grey', land: 3, when: (s) => has(s, 's95'), hint: 'On the Fracture Span, when Quill has been back to the Long Room.',
    lines: [p('Item 4. Warden Mourne reports a beat that pushes. She was advised to count again. Item 5. Several small fires, all at one time. Chimneys to be swept.'), p('Item 6. The fourth asks what it is that they are holding. It is warm, they say, and it wriggles. Advised that fire often seems so.'), p('In the margin, in violet ink: “Should they not be told?”', 'quill'), p('And under it, in another hand: “It would only make them gentle.” Item 7. The soup.')] },
  { id: 'd7', name: 'The minutes, fair copy', what: 'The same evening. Beautiful paper', land: 3, night: true, when: (s) => has(s, 'd6'), hint: 'There is another copy of those minutes. It is on the Span, by night.',
    lines: [p('Item 4. The Wardens report that all is well.', 'ott'), p('Item 5. A vote of thanks to the chimney sweeps.', 'ott'), p('There is no item 6. The numbers have been changed, so that you would not notice.', 'ott'), p('Stamped: SEEN. And very faint, in pencil, as if someone had only been trying out the point: “It is better written. That is all that one can say for it.”', 'ott')] },
  { id: 'd10', name: 'A pledge', what: 'Sewn into a grey coat', land: 3, when: (s) => has(s, 's51'), hint: 'On the Fracture Span. Somebody walks there in soft shoes.',
    lines: [p('We sit with them. We do not look at the clock. We do not say “at least”. We bring our own sandwiches.', 'lull'), p('We do not use the word “end” in front of the family.', 'lull'), p('If there is singing, we leave the room. This last one has been underlined by somebody whose hand was not quite steady.', 'lull')] },
  // Pale Pyre
  { id: 'd12', name: 'An office, struck off', what: 'From behind the register at the Pyre', land: 4, when: (s) => has(s, 's46'), hint: 'At the Pale Pyre, for someone who has read the board.',
    lines: [p('THE DOOR. Two persons, and a chair for each. They sit with whoever is going. When it is time they open it, and say: mind the step.'), p('They do not hold hands with those who are going, unless asked. They always ask.'), p('Struck off in the ninth year. Reason: no longer required. Both chairs to go to the kitchen.')] },
  { id: 'd11', name: 'Rules of the Loose End', what: 'Nailed to a tree, once, and then taken along', land: 4, night: true, when: (s) => has(s, 's86'), hint: 'By the Pale Pyre at night. The Unbound do not have rules. They have a list of them.',
    lines: [p('1. No rules. (Crossed out: “That is a rule.”) 2. Nobody has to. (Crossed out: “Has to what?”) 3. Do your own washing-up. (Crossed out by eleven different people.)', 'fray'), p('4. Somebody should see to the wolves.', 'fray'), p('That one has not been crossed out. There are a good many little marks next to it, as if people had stood there with a pencil, thinking.', 'fray')] },
  // The Hollow
  { id: 'd19', name: 'Your card', what: 'It fell out of Ott’s sleeve', land: 5, when: (s) => has(s, 's93'), hint: 'In the Hollow, after somebody has asked how to file you.',
    lines: [p('Warden, fourth. Came to us from a ditch. Brought: one loaf, half. Singing: see complaints 1 to 11. Punctuality: twice, once by accident.', 'ott'), p('Was asked why they wanted the fire. Said that nobody else seemed to, and it looked lonely.', 'ott'), p('That sentence was marked for deletion. It has been marked by six registrars in a row. Nobody appears to have done it.', 'ott')] },
  { id: 'd13', name: 'The first Warden, for children', what: 'A picture book from Low Tarry', land: 5, when: (s) => s.best >= 101, hint: 'In the Hollow. Somebody has read it aloud very often.',
    lines: [p('Once upon a time everything was falling, and good Averil put out her hand, and it stopped. The end. Sleep tight.', 'maud'), p('On the last page there is a window with a candle in it. Under it, in a child’s writing: “who lives there”.', 'maud'), p('And in the hand of somebody who was tired, and had been asked it every night: “Nobody, Pru. It is only a candle.”', 'maud')] },
  { id: 'd15', name: 'The bookmark', what: 'It isn’t anything', land: 5, night: true, when: (s) => has(s, 's108'), hint: 'By the First Bell. Ott would run back in for it.',
    lines: [p('“Flour. Thread. Candles, the long ones. Shoes for W., she has grown. Ask next door about the goose.”', 'averil'), p('On the other side, much later, and written in the dark by somebody with only one hand free: “Just for tonight.”', 'averil'), p('And again. And again. It goes on until there is no more paper.', 'averil')] },
];
export const PAPER: Record<string, Paper> = Object.fromEntries(PAPERS.map((x) => [x.id, x]));
export const papersOf = (s: State): Paper[] => PAPERS.filter((x) => has(s, x.id));
const there = (stage: number, x: Paper): boolean => Math.floor((stage - 1) / PER_REGION) % REGIONS.length === x.land && !!x.night === (Math.floor((stage - 1) / (PER_REGION * REGIONS.length)) % 2 === 1);
/** What lies by the side of the road at this stage, if there is anything left to find. */
export const paperAt = (s: State, stage: number): Paper | null => PAPERS.find((x) => !has(s, x.id) && there(stage, x) && x.when(s)) ?? null;
/** Papers that could be found right now, somewhere. */
export const papersNear = (s: State): Paper[] => PAPERS.filter((x) => !has(s, x.id) && x.when(s) && s.best > (x.land + (x.night ? REGIONS.length : 0)) * PER_REGION);
