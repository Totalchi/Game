import type { Who } from './data';
import type { State } from './state';

interface Action { do: string; result: string; later: string }
interface Morning { who: Who; title: string; place: string; actions: Action[] }
export const MORNINGS: Morning[] = [
  { who: 'tam', title: 'The doorpost', place: 'Tam hands you the pencil. Pim is standing very straight. There are eleven dates beside a single notch. There’s no room for a twelfth.', actions: [
    { do: 'Turn the pencil sideways', result: 'You rub the grain onto a scrap of paper. Pim draws the rest of the house around it, then adds a window for each of you.', later: 'Pim drew me upstairs. We haven’t got an upstairs. I’m pricing timber.' },
    { do: 'Stand beside Pim', result: 'Tam measures you both. Your own mark is there already, under a coat of paint. He takes his knife out and very carefully puts it away.', later: 'I thought about sanding it down. Pim says it’s our family tree.' }
  ] },
  { who: 'pim', title: 'The blank page', place: 'Pim is copying the names from the lamps. There’s a space beside Osk. The pencil has rubbed a hole through the page.', actions: [
    { do: 'Draw his little ladder', result: 'Pim counts the rungs. At supper Edda borrows the pencil and shortens one leg. She says it always wobbled.', later: 'We’re drawing what people carried. Can I have a look at Wren’s stick?' },
    { do: 'Take the book to Edda', result: 'She keeps it overnight. In the morning the page is full. Pim unfolds a second page, stitched to the first with lamp wick.', later: 'Edda wants another page. Did you know he could whistle with his mouth shut?' }
  ] },
  { who: 'tam', title: 'Two inches', place: 'Pim has grown out of the blue coat. Tam has unpicked the last seam. He holds the scissors open while you look through a box of scraps.', actions: [
    { do: 'Cut a strip from your own cuff', result: 'Pim wants the buttons too. When you get to the gate, two small hands are busy trying to undo the rest of your coat.', later: 'We’ve got a rule now. You ask before you take a button.' },
    { do: 'Let Pim choose the cloth', result: 'One sleeve comes out yellow. The other is red. At the market Tam walks half a street behind, just to see if he can still pick Pim out.', later: 'I can spot those sleeves from the wall. It helps.' }
  ] },
  { who: 'edda', title: 'Six o’clock', place: 'Bram asks at the gate. The lantern stays dark. Edda puts a plate back on the shelf. You have a free hand and a whole evening.', actions: [
    { do: 'Take Edda’s round', result: 'She gives you the ladder. When you return, she’s asleep with her cheek on the table. Somebody has put a coat over her.', later: 'I slept through till breakfast. Would you mind taking Thursdays?' },
    { do: 'Pull up a chair', result: 'You shell peas together. Halfway through the bowl she asks if you know any card games. She wins your boots.', later: 'Same stakes tonight? I’ll give you a chance to win the left one back.' }
  ] }
];
export function rememberMorning(s: State, choice: number): void {
  if (!MORNINGS[s.last - 1]?.actions[choice]) return;
  const key = 'morning.' + s.last + '.';
  s.seen = s.seen.filter(x => !x.startsWith(key));
  s.seen.push(key + choice);
}
export function greeting(s: State, who: Who): string | undefined {
  const m = MORNINGS[s.last - 1];
  if (m?.who === who) {
    const action = m.actions.find((_, i) => s.seen.includes('morning.' + s.last + '.' + i));
    if (action) return action.later;
  }
  if (who === 'bram' && s.seen.includes('ovenGate')) return 'Caught a fellow leaving a loaf on the outside shelf. He took one last winter.';
  if (who === 'rook' && s.seen.includes('ovenYard')) return 'I can tell when you’ve been training. There’s flour on every practice dummy.';
  if (who === 'ilse' && s.seen.includes('camp.alarms')) return 'Rook knocked on every door. Some of them stayed shut.';
  if (who === 'bram' && s.seen.includes('camp.next')) return 'Tam’s on the other side. Give him a knock.';
}
