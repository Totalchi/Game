import type { Who, Line } from './data';
import type { State } from './state';
import type { Talk } from './tale';

const l = (who: Who, text: string): Line => ({ who, text });
const met = (s: State, key: string) => s.seen.includes(key);

// An old lead should stop appearing as news once its mystery is resolved.
const expires: Record<string, number> = { cp7: 84, cq6: 67, cp1: 84, cw7: 27, cw1: 27, ch1: 40, co5: 61, cp5: 61, cp8: 120 };
const introductions = new Set(['cr1', 'ci1', 'cb1', 'cq1', 'ct1', 'cp1', 'ch1', 'ce1', 'co1', 'cw1']);
const urgent = new Set(['ct3', 'cb7', 'ct4', 'cq8', 'ce5', 'cj6', 'ce7']);
export function nextTalk(s: State, who: Who, list: readonly Talk[]): Talk | null {
  // Some saves first meet someone through a later event or a decision.
  const familiar = list.some(t => t.who === who && met(s, t.id));
  let best: Talk | null = null, rank = -1;
  for (const x of list) {
    if (x.who !== who || met(s, x.id) || s.best >= (expires[x.id] ?? Infinity) || !x.when(s)) continue;
    if (familiar && introductions.has(x.id)) continue;
    if ((x.id === 'cq6' || x.id === 'cp7' || x.id === 'cp1') && (met(s, 's84') || s.homes.tam)) continue;
    if (x.id === 'cp8' && s.last) continue;
    if (x.id === 'cb8' && met(s, 'ct4')) continue;
    if (x.id === 'cq8' && !(met(s, 'q10a') || met(s, 'q10b'))) continue;
    const score = urgent.has(x.id) ? 3 : x.id.startsWith('camp.') ? 2 : 1;
    if (score > rank) { best = x; rank = score; }
  }
  return best;
}
const scene = (id: string, who: Who, when: Talk['when'], lines: Line[]): Talk => ({ id: 'camp.' + id, who, when, lines });
export const ENCOUNTERS: Talk[] = [
  scene('bread', 'wren', s => s.best >= 12 && s.best < 27, [
    l('you', 'Did you always want to be a Warden?'),
    l('wren', 'I wanted a bakery.'),
    l('you', 'You can’t cook.'),
    l('wren', 'I was twelve. There was time.'),
    l('you', 'What happened?'),
    l('wren', 'A woman said I’d be good at this. For a while I was.'),
    l('wren', 'I still look at empty shops sometimes.'),
    l('you', 'We could build one here.'),
    l('wren', 'You’d have to eat whatever I made.'),
    l('you', 'I’ll risk it.'),
    l('wren', 'All right. When this is over.')
  ]),
  scene('oven', 'rook', s => s.best >= 31 && met(s, 'camp.bread') && met(s, 'b2'), [
    l('rook', 'Found a plan in Wren’s book. Two ovens. Reckons you agreed to taste the first batch.'),
    l('you', 'He was supposed to make it.'),
    { ...l('rook', 'I’ve got bricks left over from the forge. Where do you want it?'), ask: [
      { id: 'ovenGate', say: 'By the gate. People arrive hungry.', then: [l('rook', 'I’ll put a shelf on the outside too. Bram can keep it stocked.')] },
      { id: 'ovenYard', say: 'In the yard. He liked to watch us train.', then: [l('rook', 'That settles who gets up early to light it. You do.')] }
    ] }
  ]),
  scene('loaf', 'pim', s => met(s, 'camp.oven') && s.best >= 38, [
    l('pim', 'I saved you the first loaf. It’s a bit hard.'),
    l('you', 'How hard?'),
    l('pim', 'Rook cut it with the saw. Can we try again tomorrow?')
  ]),
  scene('alarms', 'ilse', s => met(s, 'fire'), [
    l('rook', 'Here’s the list. Mine’s the first name.'),
    l('ilse', 'I’m taking it to the families in the morning.'),
    l('rook', 'Want me to come?'),
    l('ilse', 'I want you to go first. I’ve been to those houses enough.')
  ]),
  scene('watch', 'bram', s => met(s, 'fire'), [
    l('jory', 'My brother had my watch that night. I lost the shift to him at dice.'),
    l('bram', 'He brought me the order to keep the gate shut.'),
    l('jory', 'He never told me.'),
    l('bram', 'I could hear them knocking. On the tenth day I opened it. I should’ve done it on the first.')
  ]),
  scene('borrow', 'quill', s => s.best >= 49 && s.best < 83 && met(s, 'q10c'), [
    l('quill', 'Would you sit here while I open the jar?'),
    l('you', 'Of course.'),
    l('quill', 'Actually, would you mind if we left it shut a little longer?'),
    l('you', 'I’ll stay.')
  ]),
  scene('ledger', 'quill', s => s.best >= 49 && s.best < 83 && met(s, 'q10a'), [
    l('quill', 'I remember selling bad oil to the lamplighter. I’m looking up every address on that invoice.'),
    l('you', 'Shall I help?'),
    l('quill', 'Start with the ones I crossed out.')
  ]),
  scene('locked', 'quill', s => s.best >= 49 && s.best < 83 && met(s, 'q10b'), [
    l('quill', 'Someone’s moved my stock. Leave the key on the counter this time.'),
    l('you', 'Don’t you trust me?'),
    l('quill', 'I asked what you were carrying. You looked me straight in the eye and lied.')
  ]),
  scene('cost', 'edda', s => met(s, 'q17a') && s.best >= 66, [
    l('edda', 'I’ve thought about what you said. Would you still save her?'),
    l('you', 'Yes.'),
    l('edda', 'I’m glad there’s someone who’d say that about her. I can’t be that person.')
  ]),
  scene('costB', 'edda', s => met(s, 'q17b') && s.best >= 66, [
    l('edda', 'You said you’d have held on. Do me a favour. Don’t tell her that.'),
    l('you', 'Mourne?'),
    l('edda', 'She has to wake up tomorrow too.')
  ]),
  scene('costC', 'edda', s => met(s, 'q17c') && s.best >= 66, [
    l('edda', 'I used to practise what I’d say to you. You always knew the answer in my version.'),
    l('you', 'What did I say?'),
    l('edda', 'Depended on the day.')
  ]),
  scene('wrist', 'mourne', s => s.ending === 1 && s.best >= 70 && met(s, 's61'), [
    l('mourne', 'I can take the south side. If you’d rather not see me, I’ll go after midnight.'),
    l('edda', 'Let me see your hand.'),
    l('mourne', 'It’s healed.'),
    l('edda', 'I know. I wanted to see where they caught you.'),
    l('mourne', 'I wish I could give you something back.'),
    l('edda', 'Come at six. If I change my mind I’ll tell you.')
  ]),
  scene('ash', 'edda', s => s.best >= 67 && (s.owned.ashling?.mem ?? 0) > 0, [
    l('edda', 'Why’s your Ashling sitting in that fireplace?'),
    l('you', 'It won’t come out. Was this the Harrows’ place?'),
    l('edda', 'Yes. The youngest was afraid of the dark. They left one coal burning for her.'),
    l('you', 'How long has it been coming back here?'),
    l('edda', 'I don’t think it ever left.')
  ]),
  scene('yours', 'tam', s => s.best >= 88 && met(s, 's87'), [
    l('tam', 'Pim asked about your boy. I didn’t know what to say.'),
    l('edda', 'He hated carrots. Climbed anything he could reach.'),
    l('edda', 'When you found Pim I wanted to be pleased for you. All I could think was, why yours?'),
    l('tam', 'I wondered the same thing.'),
    l('edda', 'You did?'),
    l('tam', 'Every time I saw you carrying that ladder.')
  ]),
  scene('height', 'pim', s => s.best >= 99 && met(s, 'ct3') && !s.last, [
    l('pim', 'Dad? How old am I?'),
    l('tam', 'Eight.'),
    l('pim', 'I was eight when you had black hair.'),
    l('pim', 'The girl by the well was smaller than me last summer. Now she can reach the handle.'),
    l('pim', 'Am I going to stay like this?'),
    l('tam', 'I don’t know.'),
    l('pim', 'Will you?'),
    l('tam', 'No, love. I won’t.')
  ]),
  scene('next', 'bram', s => met(s, 'cb7') || met(s, 'ct4'), [
    l('bram', 'I thought you’d want someone else on the gate.'),
    l('tam', 'I do. I want two people there. One on each side.'),
    l('bram', 'Will you take the other shift?'),
    l('tam', 'Same shift, Bram. So you can hear me.')
  ]),
];
