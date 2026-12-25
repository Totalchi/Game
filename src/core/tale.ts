import { MORE_MEMORY } from './bestiary';
import { ACT_TALKS } from './acts';
import type { Line, Mods, Who } from './data';
import { hearthOf, levelOf } from './calc';
import type { State } from './state';
import { BRAM_AT } from './book';
import { LAMP_AT } from './olddays';
/** From here on the man in the blue coat holds a lamp by the fire. */
export const TAM_AT = 87;

/** Everything people say by the fire, what creatures remember, and how the first night ends. */
const l = (who: Who, text: string): Line => ({ who, text });

// ---------------------------------------------------------------- who lives in the sanctuary
export interface Person {
  id: Who;
  job: string;
  here: (s: State) => boolean;
  /** Said when there is nothing new. */
  idle: string[];
}
const told = (s: State, k: string): boolean => s.seen.includes(k);
export const PEOPLE: readonly Person[] = [
  { id: 'wren', job: 'Your teacher', here: (s) => s.best >= 1 && s.best < 30, idle: ['Sit. The road will still be there in a minute.', 'I used to run up that hill. Now I look at it and we understand each other.', 'Listen first. Then hit it.'] },
  { id: 'journal', job: 'Left on the bench', here: (s) => s.best >= 30, idle: ['The pages smell of smoke and peppermint.', '“If you are reading this for the third time, go outside.”', 'A pressed leaf falls out. Nothing is written about it.', 'You can see exactly where a page is missing. It would open for someone who listens to old stories.'] },
  { id: 'rook', job: 'Smith', here: (s) => s.best >= 6, idle: ['If it’s bent, bring it. If it’s broken, bring it faster.', 'I don’t name my hammers. That one’s called Judith.', 'Good steel sings. Bad steel also sings, but you won’t like the song.'] },
  { id: 'pim', job: 'Looks after creatures', here: (s) => s.stats.bound >= 1 || s.best >= 12, idle: ['Do Wraiths get hiccups?', 'I’m not small. Everything here is just really tall.', 'I drew you! That’s your arm. That’s also your arm.'] },
  { id: 'bram', job: 'Captain of the gate', here: (s) => s.best >= BRAM_AT, idle: ['Gate’s shut. Gate’s open. That’s the whole job, and I love it.', 'I’ve a list. I’ve always a list.', 'You’re late. Or I’m early. Either way, one of us is standing in the rain.'] },
  { id: 'hale', job: 'Warden, retired', here: (s) => s.best >= 20, idle: ['You look tired. That was not an insult.', 'I still count the beats. Old habit.', 'The fire is good tonight.'] },
  { id: 'ilse', job: 'Herbalist', here: (s) => s.best >= 14, idle: ['Speak up, or stand on my good side.', 'Drink it hot. If you can taste it, it isn’t working.', 'The mint is winning again. I admire it.'] },
  { id: 'quill', job: 'Trader', here: (s) => s.seen.includes('quill') || s.best >= 16, idle: ['Everything on this cart has a story. Some of them are true.', 'I don’t haggle. I sigh. It works better.', 'If it’s broken, it’s antique. If it’s whole, it’s suspicious.'] },
  { id: 'tam', job: 'Pim’s father', here: (s) => s.best >= TAM_AT, idle: ['Evening. Don’t mind me. I’m only holding the lamp.', 'They ask me what they were like when they were small. I say: this size. Exactly this size.', 'The patch? Pim sewed it. It’s the best bit of the coat.'] },
  { id: 'edda', job: 'Lamplighter', here: (s) => s.best > LAMP_AT, idle: ['Mind the ladder.', 'You’ve oil on your chin. Good.', 'Sit down, if you’re going to hover.', 'People think that lamps are for seeing by. They’re for being seen by.'] },
  { id: 'mourne', job: 'Learning to sleep', here: (s) => s.ending === 1, idle: ['Quiet is different when somebody else is in it.', 'Your fire is crooked. Leave it.', 'I slept for an hour. It was enormous.'] },
  { id: 'lantern', job: 'Mourne left it here', here: (s) => s.ending === 2, idle: ['It burns low and steady.', 'Someone has wiped the glass. Nobody admits to it.', 'If you stand close, it almost hums.'] },
  { id: 'jory', job: 'Used to be lucky', here: (s) => s.best >= 7, idle: ['Three dice, three lanterns. The rest is nerves.', 'I don’t take stakes. I know what’s at the end of that road, I’ve got a house there.', 'The dice don’t remember the last throw. I do, but I’m working on it.', 'Stopping is also a move. Took me thirty years to learn that one.'] },
  // They came to supper with a good plan each, and stayed for the washing-up.
  { id: 'maud', job: 'Provost of Low Tarry', here: (s) => told(s, 's99'), idle: ['Have you eaten? That’s not what I asked.', 'I’m only waiting for the dough.', 'You’ve got a draught here, love. …No, leave it.'] },
  { id: 'lull', job: 'Sits with people', here: (s) => told(s, 's99'), idle: ['I don’t want to be in the…', 'I’ve brought my own sandwiches. I always do.', 'It’s a B flat, that gate. I’ve been trying not to mention it.'] },
  { id: 'fray', job: 'Not staying', here: (s) => told(s, 's99'), idle: ['I’m off tomorrow. Probably tomorrow.', 'Who put a peg up for my coat? I didn’t ask for a peg.', 'I’m not leaning on the gate. It’s leaning on me.'] },
  { id: 'ott', job: 'Archivist', here: (s) => told(s, 's99'), idle: ['I have labelled the biscuits. You will thank me.', 'I am not writing anything down. I am resting the pen on the paper.', 'There are nine spoons. I have them down as eleven. It is a strange feeling.'] },
  { id: 'averil', job: 'Up for some air', here: (s) => s.last > 2, idle: ['Is there something this hand could do? It isn’t used to being open.', 'I’d forgotten about birds.', 'Is it always this loud? …Leave it on.'] },
  { id: 'wick', job: 'Six and three hundred', here: (s) => s.last === 4, idle: ['I can hop all the way to five.', 'I’ve got a snail. You can’t hold it. It’s busy.', 'Knock knock. …You have to say WHO.'] },
];
/** The torn page turns up for someone who listened to everyone. */
export const pageOpen = (s: State): boolean => s.best >= 60 && Object.values(s.owned).reduce((a, o) => a + o.mem, 0) >= 12 && ['cj1', 'cj2', 'cj3', 'cj4', 'cj5'].every((k) => told(s, k));
/** What you carry after the last lesson. */
export const STICK: Mods = { perfect: 0.15, spirit: 0.1 };
export const LESSON: { before: Line[]; after: Line[] } = {
  before: [l('you', 'Wren?'), l('wren', 'Took you long enough. I tore that page out so nobody would find me here. Then I left the book where you’d find it. I’m not a complicated man.'), l('wren', 'Right. One last lesson. Don’t hold back, I’ll know.')],
  after: [l('wren', 'There. …That was better than I ever did it.'), l('you', 'You knew. From the very first day.'), l('wren', 'You asked a tree if it was lost. There was only ever one person that daft.'), l('you', 'Why didn’t you say?'), l('wren', 'I’d waited thirty years to meet you. I wasn’t going to spoil it by telling you who you were.'), l('you', 'So what’s the lesson?'), l('wren', 'There isn’t one. I just wanted to see you again.'), l('wren', 'Take the stick. You’ll want something to lean on, one day, when somebody young asks you a lot of questions.')],
};
export const peopleHere = (s: State): Person[] => PEOPLE.filter((p) => p.here(s));

export interface Talk {
  id: string;
  who: Who;
  when: (s: State) => boolean;
  lines: Line[];
  /** A small present at the end. */
  gift?: { keys?: number; insight?: number };
}
const t = (id: string, who: Who, when: (s: State) => boolean, lines: Line[], gift?: Talk['gift']): Talk => ({ id: `c${id}`, who, when, lines, gift });
const stars = (s: State): number => s.stars.reduce((a, x) => a + (x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1), 0);
const owns = (...ids: string[]) => (s: State): boolean => ids.some((id) => !!s.owned[id]);
/** In order: each person tells the first one that fits and was not told yet. */
export const TALKS: readonly Talk[] = [
  // Wren
  t('w1', 'wren', (s) => s.best >= 1, [l('wren', 'You came back in one piece. That’s most of the job.'), l('you', 'What’s the rest?'), l('wren', 'Going out again.')]),
  t('w2', 'wren', (s) => s.stats.losses >= 1, [l('wren', 'Lost one, did you? I heard it in your step.'), l('wren', 'I lost forty before I won two in a row. Nobody writes that in the songs.'), l('you', 'What did you do?'), l('wren', 'Breakfast. Then I looked at what had hit me.')], { insight: 1 }),
  t('w3', 'wren', (s) => s.stats.bound >= 1, [l('wren', 'A stray. It still had its colour, and it followed you.'), l('wren', 'Every Wraith was something that mattered to someone. The ones with colour haven’t forgotten yet.')]),
  t('w4', 'wren', (s) => s.best >= 10, [l('wren', 'The Kilnmother used to bake bread, you know. Before. Whole street smelled of it.'), l('you', 'You knew her?'), l('wren', 'I was the boy who stole the bread.')]),
  t('w5', 'wren', (s) => levelOf(s, 'garden') > 0, [l('wren', 'Someone planted herbs. I can smell the sage from here.'), l('wren', 'I haven’t grown a thing in thirty years. Everything I put in the ground was already dead.'), l('you', 'You could help weed.'), l('wren', '…I would like that.')]),
  t('w6', 'wren', (s) => s.best >= 15, [l('you', 'Your hands are shaking.'), l('wren', 'They’ve been holding something heavy. Don’t fuss.'), l('wren', 'When you strike in time with it, it’s lighter. Did you know that? Every good beat you land, I can put it down for a second.')]),
  t('w7', 'wren', (s) => s.best >= 20, [l('wren', 'So you met Hale. Did she tell you to go home?'), l('you', 'Twice.'), l('wren', 'She told me that every day for six years. It’s how she says good morning.')]),
  t('w8', 'wren', (s) => s.best >= 24, [l('wren', 'If I’m asleep when you get back, let me sleep.'), l('wren', 'And if I’m asleep for longer than that… the journal is under the bench. The third plank is loose.')], { keys: 1 }),
  // The journal
  t('j1', 'journal', (s) => s.best >= 30, [l('journal', '“Day 1. Agreed to hold the heartbeat of the world. Seemed rude to say no.”'), l('journal', '“Day 2. It is heavier than it looks.”')]),
  t('j2', 'journal', (s) => s.best >= 34, [l('journal', '“Mourne asked me today what happens if it stops. I said it won’t. She said that isn’t an answer.”'), l('journal', '“She was right. I made her a sandwich. I should have made her an answer.”')]),
  t('j3', 'journal', (s) => s.best >= 41, [l('journal', '“What do you call a Wraith with no arms? Whatever you like, it can’t stop you.”'), l('you', 'These are the jokes.'), l('journal', '“I know. But you’re reading them, so I’ve still got it.”')], { insight: 1 }),
  t('j4', 'journal', (s) => s.best >= 47, [l('journal', '“There is a new one. Can’t hold a stick straight. Asks questions of the trees.”'), l('journal', '“I have decided to teach them. I have decided not to say how little time there is.”'), l('you', 'I knew, Wren.')]),
  t('j5', 'journal', (s) => s.best >= 55, [l('journal', '“If it ever stops, wait. I never had the nerve to try it. But I have wondered every night.”'), l('journal', 'The next page has been torn out very neatly.')], { keys: 1 }),
  t('j6', 'journal', pageOpen, [l('journal', 'Something is stuck in the binding that was not there before. A torn page, folded very small.'), l('journal', '“If you’re reading this you’ve listened to a lot of old stories. Good. Come and find me where the road stops. Bring everyone.”')]),
  t('j7', 'journal', (s) => s.echo, [l('journal', 'On the inside of the cover, in fresh ink: “Good.”')]),
  // Jory
  t('o1', 'jory', (s) => s.best >= 7, [l('jory', 'Sit, sit. I’m Jory. Three dice, no stakes.'), l('you', 'No stakes?'), l('jory', 'I used to play for stakes. I had a boat, once. And a brother who’d speak to me.'), l('jory', 'Now I play for the sound they make. Win fights and you earn a game. You can’t lose anything you walked in with. House rule.')]),
  t('o2', 'jory', (s) => s.best >= 17, [l('you', 'Do you always stop at the right moment?'), l('jory', 'Never have. The trick is to be all right with it afterwards.')]),
  t('o3', 'jory', (s) => s.best >= 28, [l('jory', 'I wrote my brother. Told him about the fire, and the frog that makes toast.'), l('you', 'Did he write back?'), l('jory', 'It’s a long road for a letter. I’m not putting money on it. That’s a joke. That’s the whole joke.')]),
  t('o4', 'jory', (s) => s.best >= 43, [l('jory', 'He wrote back. One line: “Do you still have the dice?”'), l('you', 'What will you say?'), l('jory', 'That I do. And that nobody pays to throw them any more.')], { insight: 1 }),
  t('o5', 'jory', (s) => s.best >= 58, [l('jory', 'My brother’s coming when the road’s open. So. You’d best go and open the road.'), l('jory', 'No pressure. I’m told I’m terrible at odds. But I like yours.')], { keys: 1 }),
  // Rook
  t('r1', 'rook', (s) => s.best >= 6, [l('rook', 'You the Warden? I’m Rook. Your gate squeaks, so I fixed it, so now I live here.'), l('you', 'Is that how it works?'), l('rook', 'Always has. Bring me spare charms and I’ll recast them. Three old ones make one better one.')]),
  t('r2', 'rook', (s) => levelOf(s, 'forge') > 0, [l('rook', 'A forge. A real one. Give me a moment, I’ve got something in my eye.'), l('you', 'Smoke?'), l('rook', 'Obviously smoke.')], { insight: 1 }),
  t('r3', 'rook', (s) => s.stats.sieges >= 1, [l('rook', 'They came through the south side. I hit one with an anvil.'), l('you', 'With a hammer?'), l('rook', 'I know what I said.')]),
  t('r4', 'rook', (s) => s.stats.losses >= 5, [l('rook', 'You keep coming back dented. Good. Things that never dent just snap one day.')]),
  t('r5', 'rook', (s) => s.best >= 33, [l('rook', 'I made Wren’s marker. Didn’t put a name on it. Put a kettle on it.'), l('rook', 'If anyone asks, that’s where Wren is. Next to the kettle.')]),
  t('r6', 'rook', owns('kilnback', 'cindreaver', 'pyrelich'), [l('rook', 'That hot one of yours came to look at the coals. We didn’t talk. Best evening I’ve had in a year.')]),
  t('r7', 'rook', (s) => hearthOf(s) >= 6, [l('rook', 'You know what this place was when I came? One fire and a bad gate.'), l('rook', 'Yesterday I heard someone laugh over by the well, and I didn’t know who it was. That’s a village, that is.')], { keys: 1 }),
  t('r8', 'rook', (s) => s.ending > 0, [l('rook', 'So it’s done. Funny. I’d planned to be dead by now, and I’ve gone and ordered more iron.')]),
  // Pim
  t('p1', 'pim', (s) => s.stats.bound >= 1 || s.best >= 12, [l('pim', 'Hi! I’m Pim. I followed your creature. It smelled like rain.'), l('you', 'Where are your people?'), l('pim', 'We were walking and then it was only me walking.'), l('pim', 'I can look after one of yours. They tell me things when you’re not there.')]),
  t('p2', 'pim', (s) => Object.keys(s.owned).length >= 6, [l('pim', 'I gave them all numbers so nobody gets lost. Then I gave them names because the numbers were rude.')]),
  t('p3', 'pim', (s) => s.stats.losses >= 3, [l('pim', 'You fell down a lot today.'), l('you', 'Only a little.'), l('pim', 'I put a plaster on your sword.')], { insight: 1 }),
  t('p4', 'pim', (s) => Object.values(s.owned).some((o) => o.shiny), [l('pim', 'That one is GOLD. Is it rich? Can it buy a horse?'), l('you', 'I don’t think it wants a horse.'), l('pim', 'Everyone wants a horse.')]),
  t('p5', 'pim', (s) => s.best >= 31, [l('pim', 'Wren said the Knell sounds like someone knocking. Who’s knocking?'), l('you', 'I think it’s everyone.'), l('pim', 'We should open the door, then.')]),
  t('p0', 'pim', (s) => s.best >= 15, [l('pim', 'I made a BOOK. Everything we do goes in it. There’s a page for you and a page for everyone, and stickers.'), l('you', 'Where did you get stickers?'), l('pim', 'Quill. I paid with a tooth.')]),
  t('p6', 'pim', (s) => Object.values(s.owned).some((o) => o.mem >= 1), [l('pim', 'It told you too! About before.'), l('pim', 'I don’t remember my before. So I borrow theirs. They said that’s all right.')], { keys: 1 }),
  t('p9', 'pim', (s) => s.stats.kind >= 2, [l('pim', 'I heard you helped one that was hurt. More than one.'), l('pim', 'I’m keeping count for you. You’re at the top of the list. It’s a list of one but still.')], { insight: 1 }),
  t('p7', 'pim', (s) => s.best >= 50, [l('pim', 'If you see a blue coat out there, a tall one, with a patch on the elbow…'), l('pim', '…it doesn’t matter. It’s probably a common sort of coat.')]),
  t('p8', 'pim', (s) => s.ending > 0, [l('pim', 'It’s really loud today. The knocking. It sounds happy.'), l('pim', 'I’m staying, by the way. I told Rook. Rook had to go and look at some smoke.')]),
  // Tam
  t('t1', 'tam', (s) => s.best >= TAM_AT, [l('tam', 'You’re the Warden. I’m Tam. I believe you’ve been feeding my child.'), l('you', 'Mostly biscuits.'), l('tam', 'I held on to that hand for two days in the crowd at the gate. Then there was a cart. …I’ve been on every road since.'), l('tam', 'I’d like to be of use, if that’s all right. I’m good at standing still with a light.')]),
  t('t2', 'tam', (s) => s.best >= 104, [l('tam', 'Pim asked me what I did wrong, that we lost each other. I said I didn’t know. They said, “Good, then it wasn’t anything.”')], { insight: 1 }),
  // Hale
  t('h1', 'hale', (s) => s.best >= 20, [l('hale', 'I am only here for the fire. I will be gone by morning.'), l('you', 'You brought a chair.'), l('hale', '…It is a small chair.')]),
  t('h2', 'hale', (s) => s.best >= 26, [l('hale', 'Wren held it alone for years. I left because I could not watch that.'), l('hale', 'I told myself it was principle.')]),
  t('h3', 'hale', (s) => s.stats.sieges >= 3, [l('hale', 'I stood at your gate last night. I had forgotten what it is to stand in front of something.'), l('you', 'And?'), l('hale', 'My back hurts. I will be there tomorrow.')], { insight: 1 }),
  t('h4', 'hale', (s) => s.best >= 32, [l('hale', 'You buried Wren under the hill with the view.'), l('hale', 'I shouted that hill’s name at Wren once. We had a fight about who had to climb it. I cannot remember who won.')]),
  t('h5', 'hale', (s) => s.best >= 43, [l('you', 'What was Mourne like?'), l('hale', 'Early. Always early. She laughed at her own jokes before she got to the end of them.'), l('hale', 'She heard everything. We thought that was a gift. We never asked her if it was. We mostly told her to count again.')]),
  t('h6', 'hale', (s) => s.best >= 52, [l('hale', 'When we get there, I will want to talk to her first.'), l('hale', 'If it does not work, you do what you do. I will not hold your arm.')], { keys: 1 }),
  t('h7', 'hale', (s) => s.ending === 1, [l('hale', 'She took the chair. My chair.'), l('you', 'Do you want it back?'), l('hale', 'Don’t you dare.')]),
  t('h8', 'hale', (s) => s.ending === 2, [l('hale', 'I counted all night, in case it stopped. It did not stop.'), l('hale', 'I think I may have retired.')]),
  // Bram
  t('b1', 'bram', (s) => s.best >= 8, [l('bram', 'Captain Bram, of the gate. There was no captain. There was hardly a gate. I saw an opening.'), l('you', 'Is that a joke?'), l('bram', 'It’s a gate, so yes. Now, I’ve three jobs that need doing. I always have three.')]),
  t('b2', 'bram', (s) => s.stats.bounties >= 3, [l('bram', 'Three done. Good. You know what happens when you finish a list?'), l('you', 'You rest?'), l('bram', 'You get a new list. It’s wonderful.')], { insight: 1 }),
  t('b3', 'bram', (s) => s.stats.sieges >= 2, [l('bram', 'I had a gate before this one. Bigger. It held for nine days.'), l('bram', 'On the tenth I opened it myself, so people could get out. Best thing a gate can do, sometimes.')]),
  t('b4', 'bram', (s) => s.best >= 28, [l('bram', 'I asked Wren once how you guard something that can’t be won. Wren said, “In shifts.”')]),
  t('b5', 'bram', (s) => s.stats.bounties >= 15, [l('bram', 'I polish the helmet every night. People think it’s pride. It’s so the little ones can see their faces in it and pull tongues.')], { keys: 1 }),
  t('b6', 'bram', (s) => s.ending > 0, [l('bram', 'So the world isn’t ending. I’ll have to buy new boots, then.')]),
  // Quill
  t('q1', 'quill', () => true, [l('quill', 'Ah! A customer, or a very polite robber. Quill. Buyer of rubbish, seller of treasures.'), l('you', 'What’s the difference?'), l('quill', 'About a day’s walk.')]),
  t('q2', 'quill', (s) => s.stats.kind >= 1, [l('quill', 'You patched up a Wraith in a ditch. I saw. I was in the other ditch.'), l('you', 'Hiding?'), l('quill', 'Taking stock.')], { insight: 1 }),
  t('q3', 'quill', (s) => s.best >= 22, [l('quill', 'I sold Wren a kettle once. Best sale of my life. Wren talked me down to nothing and I thanked them for it.')]),
  t('q4', 'quill', (s) => s.best >= 36, [l('quill', 'The mask? It’s a crow. Crows remember who was good to them. I find it reassures people.'), l('you', 'Does it?'), l('quill', 'Not even slightly.')]),
  t('q5', 'quill', (s) => s.best >= 45, [l('quill', 'I came through the Pale Pyre last week. They keep a book there with everyone’s name in it.'), l('quill', 'I looked up mine. It says “owes”.')], { keys: 1 }),
  t('q6', 'quill', (s) => s.best >= 51, [l('quill', 'Tall man, blue coat, patch on the elbow. Passed him on the Span, going the other way. Asking after a child.'), l('you', 'Did you tell him about this place?'), l('quill', 'I gave him a map. Gave. Don’t spread it around.')]),
  // Ilse
  t('i1', 'ilse', (s) => s.best >= 14, [l('ilse', 'You’ve a garden going to waste. I’m Ilse. I’ll brew you something for the road, if you bring firewood.'), l('you', 'Can you hear the Knell from here?'), l('ilse', 'Never heard it in my life. Born with one bad ear and one stubborn one.')]),
  t('i2', 'ilse', (s) => s.best >= 21, [l('ilse', 'Everybody talks about the sound. I feel it in dough. In a cat. In the bark of a birch in March.'), l('ilse', 'It was never only a sound, love. That’s just the part you lot notice.')], { insight: 1 }),
  t('i3', 'ilse', (s) => s.stats.losses >= 8, [l('ilse', 'Show me your hands. Hm. Those are the hands of someone who won’t be told.'), l('ilse', 'Good. Hold still.')]),
  t('i4', 'ilse', (s) => s.best >= 31, [l('ilse', 'I sat with Wren at the end, while you were out. We didn’t say much.'), l('ilse', 'Asked me if I was sorry I never heard it. I said no. Asked if I’d listen now anyway. So I put my hand on that old chest and I did.')]),
  t('i5', 'ilse', (s) => s.best >= 38, [l('ilse', 'Pim’s been in, for a plaster. It was for a sword.'), l('ilse', 'Third one this week. I’ve started cutting them in the right shape.')]),
  t('i6', 'ilse', (s) => s.ending > 0, [l('ilse', 'My cat sat up last night, all at once, and purred at nothing. So I knew you’d done it.')], { keys: 1 }),
  // Edda
  t('e1', 'edda', (s) => s.best > LAMP_AT, [l('edda', 'I’m only here for the oil.'), l('you', 'There’s a chair.'), l('edda', 'I’ve seen the chair.'), l('pim', 'It’s Hale’s. She won’t mind. She will mind, but quietly.'), l('edda', '…Ten minutes.')]),
  t('e5', 'edda', (s) => s.old.includes('ferry'), [l('you', 'I looked for him. That night. I went to the swings.'), l('edda', '…Somebody told me that they would look. I thought it was only one of those things that people say.'), l('you', 'I found the ladder. I looked until it was light.'), l('edda', 'Stop.'), l('edda', '…No. Go on. Was it dark there, by the swings?'), l('you', 'No. The whole sky was lit up.'), l('edda', 'Good. He would have hated it to be dark.')], { insight: 2 }),
  t('e2', 'edda', (s) => stars(s) >= 160, [l('edda', 'You can see them from the hill, did you know? I had never been up there to look. In thirty years. I was always underneath.'), l('you', 'What does it look like?'), l('edda', 'Like a town where somebody’s in.')], { insight: 1 }),
  t('e3', 'edda', (s) => s.best >= 79, [l('edda', 'Hale tells me that she told the council there was nothing to worry about.'), l('edda', 'I told her that I had said the very same thing to Osk. We did the washing-up after that. It took a long time. We only had the four plates.')]),
  t('e4', 'edda', (s) => s.best >= 91, [l('edda', 'I went and sat on that swing. Don’t you tell anybody.'), l('you', 'And?'), l('edda', 'It squeaks.')]),
  t('e6', 'edda', (s) => told(s, 'x12') && stars(s) >= 300, [l('edda', 'The south side looks decent.'), l('you', 'Decent?'), l('edda', 'Don’t let it go to your head. Number forty is still crooked.'), l('edda', '…Leave it. I’ve got used to it.')], { keys: 2 }),
  // After the first night
  t('m1', 'mourne', (s) => s.ending === 1, [l('mourne', 'It is very loud here. People. Pots. That child.'), l('you', 'Too loud?'), l('mourne', 'I keep waiting for it to be.')]),
  t('m2', 'mourne', (s) => s.ending === 1 && s.best >= 63, [l('mourne', 'We take turns now. An hour each. Hale, you, me.'), l('mourne', 'Wren carried it for thirty years because nobody thought of a list.')], { insight: 2 }),
  t('m3', 'mourne', (s) => s.ending === 1 && s.best >= 70, [l('mourne', 'The child asked if I was the bad one. I said yes, for a while.'), l('mourne', 'Then we did a puzzle.')]),
  t('m4', 'mourne', (s) => s.ending === 1 && s.best >= 80, [l('mourne', 'I wanted it to stop because I thought stopping was the same as rest.'), l('mourne', 'Nobody had ever shown me the difference. It has a blanket on it, apparently.')], { keys: 2 }),
  t('n1', 'lantern', (s) => s.ending === 2, [l('lantern', 'A note is tied to the handle. “I have gone to see what mornings are like. Keep this lit. — M.”')]),
  t('n2', 'lantern', (s) => s.ending === 2 && s.best >= 63, [l('lantern', 'A new note. “There is a town by the sea where they ring a bell for lunch. I cried. They gave me soup.”')], { insight: 2 }),
  t('n3', 'lantern', (s) => s.ending === 2 && s.best >= 70, [l('lantern', 'A new note, with sand in it. “I missed a beat today. I was asleep. Do you understand? I missed one, and nothing happened.”')]),
  t('n4', 'lantern', (s) => s.ending === 2 && s.best >= 80, [l('lantern', 'A drawing this time. A hill, a kettle, and four people. One of them is you.'), l('you', 'She gave Hale the good chair.')], { keys: 2 }),
  ...ACT_TALKS,
];
/** What this person has to say now, if anything. */
export const talkOf = (s: State, who: Who): Talk | null => TALKS.find((x) => x.who === who && !told(s, x.id) && x.when(s)) ?? null;
export const newTalks = (s: State): number => peopleHere(s).filter((p) => talkOf(s, p.id)).length;
export function endTalk(s: State, x: Talk): boolean {
  if (told(s, x.id)) return false;
  s.seen.push(x.id);
  s.keys += x.gift?.keys ?? 0;
  s.insight += x.gift?.insight ?? 0;
  return true;
}
/** Someone says something kind, or at least useful, after a defeat. */
const LOSS: Partial<Record<Who, string[]>> = {
  wren: ['Forty times, I told you. You’re not even close to my record.', 'Now you know what it does. That’s worth more than winning by luck.', 'Come and sit. It’ll still be there after soup.'],
  rook: ['Dented, not broken. Hand it over.', 'I’ve seen worse. I’ve made worse.'],
  pim: ['Your creatures are okay. I checked them all. Twice.', 'I saved you the big spoon.'],
  hale: ['You read it wrong once. You won’t read it wrong twice.', 'Which element does it fear? Then why did you not bring it?', 'Get up. Slowly is fine.'],
  ilse: ['Nothing a night’s sleep and something bitter won’t fix.', 'Sit on my good side and tell me what hit you.'],
  edda: ['Up you get. The wick isn’t broken. It only went out.', 'I’ve fallen off higher ladders than that one.'],
  mourne: ['I would offer advice, but I spent years on the other side of this.', 'You fall very well. I mean that.'],
};
/** Someone looks up when you come back. Nobody ever asks where you were. */
const BACK: Partial<Record<Who, string[]>> = {
  wren: ['There you are. I kept the good stump for you.', 'Nothing burned down. I checked twice.', 'Sit first. Then the road.'],
  rook: ['The gate stuck while you were out. Fixed it.', 'Back, then. Kettle’s on.', 'I made a thing. Don’t ask what it’s for yet.'],
  pim: ['You’re back! I had so much to tell you and I’ve forgotten all of it.', 'I looked after everyone. Only one of them ate a sock.', 'I did a drawing of you not being here. It’s mostly grass.'],
  hale: ['You slept. Good. It shows.', 'The road is where you left it.'],
  ilse: ['You look better for the rest. Don’t argue.', 'There’s something warm in the pot. Mostly mint.'],
  edda: ['I left your lamp lit. It’s no trouble.', 'Come in. You’re letting the dark out.'],
  jory: ['I had a bet with myself that you’d turn up. I won. I also lost.'],
  mourne: ['It was quiet. I did not hate it. I prefer this.'],
};
export function hello(s: State): Line | null {
  const who = peopleHere(s).map((p) => p.id).filter((w) => BACK[w]);
  if (!who.length) return null;
  const n = s.log.visits.length, w = who[n % who.length], list = BACK[w]!;
  return l(w, list[Math.floor(n / who.length) % list.length]);
}
export function comfort(s: State): Line | null {
  const who = peopleHere(s).map((p) => p.id).filter((w) => LOSS[w]);
  if (!who.length) return null;
  const w = who[s.stats.losses % who.length], list = LOSS[w]!;
  return l(w, list[Math.floor(s.stats.losses / who.length) % list.length]);
}

// ---------------------------------------------------------------- the two endings
export const ENDING: readonly { name: string; text: string; perk: string; mods: Mods; lines: Line[] }[] = [
  { name: 'Hold it together', text: 'Keep your hands around it. Ask the others to help.', perk: '+8% health for every creature. Mourne comes home with you.', mods: { hp: 0.08 }, lines: [l('you', 'It isn’t healed. It’s held. Come and help hold it.'), l('mourne', 'You would let me? After all this?'), l('mourne', '…It is so much lighter with more hands. Why did nobody tell us?'), l('hale', 'One. Two. Three.'), l('you', 'Four.')] },
  { name: 'Let it rest', text: 'Open your hands. Find out what Wren never dared to.', perk: '+8% damage for every creature. Mourne is free to go.', mods: { atk: 0.08 }, lines: [l('you', 'I’m letting go.'), l('hale', 'One. …Two. …Three. Warden, it is not…'), l('mourne', 'Wait. Listen.'), l('mourne', 'Four. That is the fourth. It came back by itself.'), l('mourne', 'It was only ever waiting for somebody to come home.'), l('hale', 'Then nobody has to carry it. Only to listen.')] },
];

// ---------------------------------------------------------------- what Ilse brews
export interface Brew { id: string; name: string; text: string; mods: Mods }
export const BREW_FIGHTS = 10;
export const BREWS: readonly Brew[] = [
  { id: 'root', name: 'Ironroot tea', text: 'Tastes like a fence.', mods: { hp: 0.15, armor: 0.03 } },
  { id: 'pepper', name: 'Pepper broth', text: 'You will feel this tomorrow.', mods: { atk: 0.1 } },
  { id: 'clear', name: 'Clearwater', text: 'Cold all the way down.', mods: { spirit: 0.2, startSpirit: 15 } },
];

// ---------------------------------------------------------------- what the creatures remember
/** Fights together before each memory comes back. */
export const BOND = [10, 40, 120] as const;
/** Damage and health per memory. */
export const BOND_BONUS = 0.04;
export const MEMORY: Record<string, [string, string, string]> = {
  ashling: ['A grate, a winter, a family with cold feet. It was the last coal in the bucket.', 'Everyone went to bed and forgot it. It kept going until morning anyway, in case someone woke up early.', 'Somebody did. A little girl, in socks. She said thank you to a coal. It has been trying to earn that ever since.'],
  drippet: ['It remembers falling. All rain does. It just remembers it more fondly than most.', 'It landed on the nose of a sleeping sailor, one day out from home, and woke them just before the rocks.', 'It never found out the name of the ship. When you sleep, it checks your nose for you.'],
  sporeling: ['It grew on a fallen oak where children used to sit. The children stopped coming. It kept the seat dry.', 'One of them came back, very old, and sat down, and talked to the oak for an afternoon.', 'It didn’t understand the words. But it knows what goodbye smells like, and it has never let anyone say it alone.'],
  zephyrkin: ['It was the draught under a schoolroom door.', 'It heard every lesson and learned nothing, except how to turn a page at exactly the wrong moment.', 'On the last day it blew all the exam papers out of the window. It would like you to know it regrets nothing.'],
  kilnback: ['It sat beside a potter who made bowls. Some cracked. The potter ate from those.', 'When the fire came down the street, it curled itself around the last shelf and did not move for three days.', 'Eleven bowls. Not one broken. Nobody came back for them. It would like you to have one.'],
  mournmaw: ['There was a lighthouse. It lived below it, and thought the light was the moon being friendly.', 'One night the light went out and a ship came too close. So it swallowed a lamp, and swam up, and stood where the light had been.', 'That was a long time ago. The ship was fine. It has been too shy to put the lamp back.'],
  thornhide: ['It was a hedge, between two neighbours who did not speak.', 'Each of them, in secret, trimmed the other’s side.', 'When one died, the other cut a gap in it, just wide enough for one person. It has kept its thorns turned outward ever since.'],
  galewisp: ['Red paper, two sticks, a very long string. A child held the other end.', 'The string broke. The child ran after it over three fields, shouting for it to come back.', 'It has been trying to come back since. It thinks you may be the right height.'],
  cindreaver: ['Two swords over a mantelpiece. A brother’s and a sister’s.', 'They swore never to fight each other. When the city burned they stood back to back in the doorway, and the door held.', 'It still turns slightly when it fights, to make room for someone behind it.'],
  brinewraith: ['It was a letter in a bottle. It never knew what it said.', 'It washed ashore nine times. Nine times someone read it, cried, corked it again, and threw it back for the next person.', 'It has worked it out by now, from the faces. It said: whoever finds this, you were loved.'],
  mossgrave: ['A blank stone. The mason had left room for the name and never got it.', 'People brought it flowers by mistake, for years. It never corrected them.', 'It stopped looking for its name last spring. It told Pim it has had so many visitors that it must have been somebody.'],
  volthorn: ['It was the pause between lightning and thunder. A whole family used to count it together.', 'One, two, three, under one blanket. If they reached five, the storm was leaving.', 'It always tried to make it to five.'],
  pyrelich: ['It lit the candles in a church so poor that it used the same one twice.', 'When the city burned, people came in to pray and it had nothing to give them. So it stayed and learned all their names.', 'It says them, still, under its breath, while it fights. You thought it was a curse. It is a list.'],
  sunkenlord: ['The water rose slowly. There was time to leave. Some people were too old for the stairs.', 'So it lifted the temple onto its shoulders, with everyone in it, and it stood.', 'It does not know if it saved anyone. It only knows that nobody down there was ever alone in the dark.'],
  rotwarden: ['Forests are very bad at endings. Everything holds on.', 'It walks to each old tree and says: you may. That is all. You may.', 'Nobody has ever said it to the Rotwarden. It would like you to know it is not asking. Not yet.'],
  tempestrix: ['There was a nest at the top of the world with one egg in it.', 'It never hatched. It sat on it through four hundred storms, and then it became the storm, so it could hold it better.', 'It lets the small ones sleep under its wing. It pretends not to notice. So do they.'],
  voidmoth: ['It came to a window where someone was reading by the last of a candle.', 'They read aloud, though they were alone, so that the moth could hear how the story ended.', 'The candle went out one page too soon. It has been looking for that last page. It thinks you might be it.'],
  knellkeeper: ['Before the first Warden there was a bell with no one to ring it.', 'It learned to swing by itself, very slightly, whenever something in the world was born.', 'It rang for you. It remembers the hour. It was raining, and somebody was laughing.'],
  ...MORE_MEMORY,
};
