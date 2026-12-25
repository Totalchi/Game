import type { Line, Mods, Trait, Who } from './data';
import { NIGHT2 } from './data';
import type { Frame } from './saga';
import type { Foe } from './fight';

/**
 * The old days: twelve memories you can play. One comes back after every boss. You fight with borrowed creatures, so a collection is no help and
 * no hindrance. Each is built round one idea about how to fight, and leaves a keepsake that brings that idea to your own team.
 * What "four" says stays burned on the page until you know who it was.
 */
const l = (who: Who, text: string): Line => ({ who, text });
const as = (sp: string, name: string) => (text: string): Line => ({ who: 'wraith', sp, as: name, text });
const baker = as('kilnback', 'Kilnmother'), priest = as('pyrelich', 'The priest'), gran = as(NIGHT2[2].species, 'Your grandmother'), boatman = as(NIGHT2[4].species, 'The Ferryman');
const t = (text: string): Line => l('teller', text);

export interface Keepsake { id: string; name: string; icon: string; text: string; cost: string; mods: Mods }
export interface OldDay {
  id: string;
  name: string;
  /** Opens after this stage. */
  at: number;
  land: string;
  frame: Frame;
  /** The idea of this fight, in one sentence. */
  rule: string;
  team: string[];
  lv: number;
  waves: Foe[][];
  /** Win by lasting this many rounds instead of by felling everyone. */
  hold?: number;
  before: Line[];
  after: Line[];
  keep: Keepsake;
}
const f = (sp: string, lv: number, rank: 0 | 1 = 0, trait: Trait | null = null): Foe => ({ sp, lv, rank, trait });

export const OLD_LV = 40;
export const OLD_DAYS: readonly OldDay[] = [
  { id: 'bread', name: 'The boy who stole the bread', at: 10, land: 'cinder', frame: { land: 'cinder', prop: ['oven', 118], cast: [['wren', 62]], text: '' },
    rule: 'Whoever waits stands in the doorway, and hits back at everything that comes through it.', team: ['kilnback', 'sporeling', 'ashling'], lv: OLD_LV,
    waves: [[f('ashling', 47), f('zephyrkin', 47)], [f('thornhide', 47), f('ashling', 47), f('zephyrkin', 47)]],
    before: [t('Candlewick, long before the fire. Wren was twelve, and fast, and nearly always hungry.'), t('Something grey had come in under the bakery door. The baker stood in front of her ovens with a wooden shovel.'), baker('Out. The lot of you. I’ve forty loaves in there, and I won’t have them looked at like that.'), l('wren', 'Miss? There’s a lot of them. And you’re on your own.'), baker('I’m not on my own. There’s a boy behind my flour sacks with a loaf up his shirt.'), l('wren', '…Sorry.'), baker('Be sorry later. Can you stand in a doorway?')],
    after: [l('wren', 'Is it always like that?'), baker('Only when there’s something worth getting at.'), l('wren', 'I didn’t do anything, though. I only stood there.'), baker('That’s what it is, love. Standing there. Nobody tells you, because it doesn’t sound like much.'), baker('Now give me back that loaf. …And take this one. That one’s yesterday’s.'), t('He told that story for fifty years. He always said that he had fought them off. He never once said that he had only stood in a doorway.')],
    keep: { id: 'peel', name: 'The baker’s shovel', icon: 'shield', text: 'A creature that steps in front hits back, whatever your timing.', cost: '−6% damage on your own turn', mods: { bulwark: 1, atk: -0.06 } } },
  { id: 'pier', name: 'Six in the morning', at: 20, land: 'reach', frame: { land: 'reach', prop: ['pier', 90], cast: [['wren', 48], ['hale', 74], ['mourne', 100], ['four', 126]], text: '' },
    rule: 'Hale only counts what is exactly on time. A Perfect hits much harder, a Good is worth nothing extra.', team: ['drippet', 'zephyrkin', 'sporeling', 'ashling'], lv: OLD_LV,
    waves: [[f('drippet', 53), f('brinewraith', 53)], [f('mournmaw', 55, 1), f('drippet', 53), f('zephyrkin', 53)]],
    before: [t('The first summer. Four new Wardens, and one heartbeat to divide between them.'), l('hale', 'Again. You were late.'), l('wren', 'I was relaxed.'), l('hale', 'You were late, and relaxed about it. Mourne?'), l('mourne', 'I was early. I can hear it coming. It’s like somebody’s step on the stairs.'), l('hale', 'And you?'), l('four', 'I was exactly on time. Twice. Once by accident.'), l('hale', 'Then we will go again, until I can only tell us apart by our mistakes.')],
    after: [l('wren', 'There! That was one beat. ONE. I couldn’t hear who was who.'), l('mourne', 'It went quiet. When we were all together, it went quiet. …Can we do that every day?'), l('hale', 'Every day at six.'), l('four', 'In the MORNING?'), l('hale', 'The world does not sleep in.'), t('That Midwinter she gave each of them a watch. All four were set to hers. Hers was two minutes fast.')],
    keep: { id: 'watch', name: 'Hale’s watch', icon: 'timer', text: 'Perfect strikes do 30% more damage.', cost: 'A Good strike adds nothing', mods: { perfect: 0.3, strict: 1 } } },
  { id: 'night', name: 'Just for tonight', at: 30, land: 'hollow', frame: { land: 'hollow', cast: [['wren', 88]], fx: 'dark', text: '' },
    rule: 'Hold for 6 rounds. Whoever moves first each round hits far harder, so choose well who that is.', team: ['rotwarden', 'zephyrkin', 'mossgrave'], lv: OLD_LV, hold: 6,
    waves: [[f('voidmoth', 57, 1), f('mossgrave', 55), f('voidmoth', 55)]],
    before: [t('The night after the fall. Three of them had climbed out of the Hollow, and somebody had to go back down.'), l('hale', 'It is not holding. One of us has to keep a hand on it until we have found a way.'), l('mourne', 'Not me. Please. I can still hear them.'), l('wren', 'I’ll take it. Just for tonight. You two get some sleep.'), l('hale', 'Just for tonight, then.')],
    after: [l('wren', 'Morning. …It’s heavier than it looks. Did you sleep?'), l('hale', 'No.'), l('wren', 'There’s four cups out. Who put out four cups?'), l('hale', 'You did.'), l('wren', 'Did I? I must be tired.'), t('He said “just for tonight” to himself every evening for thirty years. That was how he managed it. It was never once a lie when he said it.')],
    keep: { id: 'cup', name: 'The fourth cup', icon: 'cup-soda', text: 'The first creature to act each round does 40% more damage.', cost: 'All others do 15% less', mods: { opener: 1 } } },
  { id: 'count', name: 'Ninety thousand times', at: 40, land: 'span', frame: { land: 'span', cast: [['mourne', 88]], fx: 'rain', text: '' },
    rule: 'Loud enough, and it goes quiet for a moment. Reactions are far stronger, everything else is weaker.', team: ['galewisp', 'pyrelich', 'brinewraith'], lv: OLD_LV,
    waves: [[f('zephyrkin', 52), f('volthorn', 52), f('galewisp', 52)], [f('tempestrix', 53, 1, 'veiled'), f('zephyrkin', 52)]],
    before: [t('Six years after. Three people round one table, and only one of them awake.'), l('mourne', 'There’s a beat missing.'), l('hale', 'Mourne. It is four in the morning.'), l('mourne', 'One, two, three, and then it falls. There ought to be something there to catch it. LISTEN.'), l('wren', 'Count again, love. Slowly.'), l('mourne', 'I have counted it ninety thousand times today.'), l('hale', 'Then you know how it goes.'), t('She went out onto the Span that night, where the storms are, to find something louder.')],
    after: [l('mourne', 'It went quiet. In the middle of all that noise. For a moment I couldn’t hear them.'), l('mourne', 'So that’s how. If enough happens at once, it stops. And if everything stopped at once, then it would stop for good.'), l('mourne', '…It would be so kind.'), t('In the morning there was a note on the table. “I have counted again.” They looked for her all that winter. After that they looked less.'), t('Nobody ever told her that Wren went on putting out her cup.')],
    keep: { id: 'tally', name: 'Mourne’s tally', icon: 'zap', text: 'Reactions are 75% stronger.', cost: 'Strikes without a reaction do 12% less damage', mods: { react: 0.75, chorus: 1 } } },
  { id: 'page', name: 'Closed until morning', at: 50, land: 'pyre', frame: { land: 'pyre', prop: ['pyre', 116], cast: [['four', 60]], text: '' },
    rule: 'Burns never go out here, and they burn far hotter. The blows themselves are weaker.', team: ['pyrelich', 'ashling', 'kilnback'], lv: OLD_LV,
    waves: [[f('voidmoth', 49), f('mossgrave', 49)], [f('rotwarden', 50, 1), f('mossgrave', 49), f('voidmoth', 49)]],
    before: [t('The Pale Pyre, thirty years ago. The priest was about to lock up when somebody came up the path with a burned hand.'), priest('We are closed, child. Nobody burns anything here at night. One is not oneself at night.'), l('four', 'I’ll be quick.'), priest('What is it that you have done?'), l('four', 'If I tell you, you’ll be kind about it.'), priest('There are things following you. Did you know?'), l('four', 'Yes. They’re mine.'), priest('Then stand behind me. Nobody signs anything until it is light.')],
    after: [priest('It is light now. You could go home. You could tell them. I have heard that it sometimes helps.'), l('four', 'They’d forgive me. That’s the trouble.'), priest('Why is that the trouble?'), l('four', 'Because there are four hundred and twelve people who can’t.'), t('The priest kept the book open until noon, to give them time to think again. It is the only thing he ever prayed for that he did not get.')],
    keep: { id: 'page', name: 'A burned page', icon: 'flame', text: 'Burns are twice as hot and never go out.', cost: '−8% damage on every strike', mods: { burn: 1, everburn: 1, atk: -0.08 } } },
  { id: 'heartbeat', name: 'One heartbeat', at: 60, land: 'hollow', frame: { land: 'hollow', cast: [['wren', 40], ['hale', 70], ['mourne', 110], ['four', 140]], text: '' },
    rule: 'Hold for 5 rounds. Broken Wraiths take far more damage. You know how this ends. You are allowed to look anyway.', team: ['rotwarden', 'sunkenlord', 'tempestrix', 'pyrelich'], lv: OLD_LV, hold: 5,
    waves: [[f('voidmoth', 63, 1), f('knellkeeper', 63, 1), f('voidmoth', 61)]],
    before: [l('wren', 'Right. Has everyone got their bit? Bloom, Tide, Storm, Fire. Nobody lets go. That’s the whole plan.'), l('hale', 'That is not a plan. That is a list.'), l('mourne', 'It’s a good list. I’m on it!'), l('four', 'Supper after?'), l('wren', 'Supper after. I’ve left the pot on.'), l('hale', 'You left the pot ON?'), t('Those were the last words anybody said while there were still four of them.')],
    after: [t('On the fifth beat, the floor went.'), l('four', 'I’ve got you. I’ve got you. I’ve GOT you.'), t('You had to put something down. You have only got two hands.'), t('You must have come back to this a thousand times, to find the moment where you chose wrong. And here it is, and you look at it.'), t('And you would do it again. That is the part nobody could have helped you with.')],
    keep: { id: 'glove', name: 'Mourne’s glove', icon: 'hand', text: 'Broken Wraiths take 60% more damage.', cost: '−10% health for the whole team', mods: { broken: 0.6, hp: -0.1 } } },
  { id: 'ditch', name: 'A very good stick', at: 70, land: 'cinder', frame: { land: 'cinder', prop: ['ditch', 116], cast: [['four', 72], ['wren', 112, 1]], text: '' },
    rule: 'Do not hit it. Wait for it. A Perfect block strikes back more than twice as hard.', team: ['mournmaw', 'thornhide', 'sporeling'], lv: OLD_LV,
    waves: [[f('ashling', 45), f('cindreaver', 45)], [f('cindreaver', 46, 1, 'spiked'), f('ashling', 45), f('zephyrkin', 45)]],
    before: [l('wren', 'So who were you going to fight?'), l('four', 'Somebody who called me a coward.'), l('wren', 'And are you?'), l('four', '…I don’t know. I was going to go and find out.'), l('wren', 'Bit of a waste of a morning. Here, hold this.'), l('four', 'It’s a stick.'), l('wren', 'It’s a very GOOD stick. Now, that thing in the hedge will come at us in a moment. Don’t hit it. Wait for it. Just when it’s about to land: tap.')],
    after: [l('four', 'I did it!'), l('wren', 'You did it once. Do it ten thousand times, and you can call yourself a beginner.'), l('four', 'And then what?'), l('wren', 'Then one day you’ll meet somebody on a road who’s in a great hurry to do something stupid. And you’ll have bread.'), l('four', 'Is that the whole job?'), l('wren', 'It’s the whole job. People will keep thinking it’s the fighting.'), t('You kept the heel of that loaf in your pocket for a year. By the end it could have stopped an arrow.')],
    keep: { id: 'heel', name: 'The heel of a loaf', icon: 'cookie', text: 'Counters after a Perfect block do 150% more damage.', cost: '−8% damage on every strike', mods: { counter: 1.5, atk: -0.08 } } },
  { id: 'choir', name: 'The back row', at: 80, land: 'reach', frame: { land: 'reach', cast: [['hale', 70], ['four', 100]], text: '' },
    rule: 'Every creature starts with its spirit half full and gains it faster. Save your breath for the big finish.', team: ['sunkenlord', 'tempestrix', 'galewisp'], lv: OLD_LV,
    waves: [[f('mournmaw', 52), f('drippet', 52), f('brinewraith', 52)], [f('mournmaw', 53, 1, 'plated'), f('brinewraith', 52)]],
    before: [t('The Reach, a year before the sea came. Every Warden was expected to sing at Midwinter.'), l('hale', 'Stand here. At the back. Move your mouth, and do not make any sound.'), l('four', 'What about you?'), l('hale', 'I shall be doing the same.'), l('four', 'You can’t sing either!'), l('hale', 'I can sing. It is only that nobody has yet written the right music.'), l('four', 'Hale. There’s something coming up the steps.'), l('hale', 'Then we will see to it. Quietly. They have been practising since autumn.')],
    after: [l('four', 'They never even noticed.'), l('hale', 'They did not stop once. Did you hear the last line?'), l('four', 'No. I was hitting something.'), l('hale', 'I did. It is a good one. I will tell you some time.'), t('She never got round to it. The sea came in spring, and later the fire. After that she could no longer think who it was she had meant to tell.')],
    keep: { id: 'hymn', name: 'A hymn sheet', icon: 'music', text: 'Start with 35 spirit, and gain 30% more.', cost: 'Everything except ultimates does 12% less damage', mods: { startSpirit: 35, spirit: 0.3, breath: 1 } } },
  { id: 'swing', name: 'As long as it squeaks', at: 90, land: 'rot', frame: { land: 'rot', prop: ['swing', 104], cast: [['four', 52]], fx: 'dark', text: '' },
    rule: 'Your grandmother throws back whatever is thrown at her. Let them come to you.', team: ['thornhide', 'mossgrave', 'rotwarden'], lv: OLD_LV,
    waves: [[f('zephyrkin', 51), f('galewisp', 51), f('zephyrkin', 51)], [f('tempestrix', 52, 1, 'nimble'), f('volthorn', 51), f('zephyrkin', 51)]],
    before: [t('The year of the long snow. You were six. Your grandmother had one blanket, one hen, and an opinion about Wraiths.'), l('four', 'There’s something in the hedge, Gran.'), gran('There’s always something in the hedge. Stay on the swing, where I can hear you.'), l('four', 'Is it going to eat the hen?'), gran('Not while I’m standing.')],
    after: [l('four', 'Gran, you’re bleeding.'), gran('I’m gardening.'), l('four', 'Why did I have to keep swinging?'), gran('Because as long as it squeaks, I know where you are. And as long as I know where you are, I can stand with my back to you.'), t('You have thought about it since. That is what it was to be safe. It was somebody’s back.')],
    keep: { id: 'chain', name: 'A link of chain', icon: 'link', text: '30% of the damage you take is thrown back, and your team recovers 3% health each round.', cost: '−10% damage on every strike', mods: { thorns: 0.3, regen: 0.03, atk: -0.1 } } },
  { id: 'roof', name: 'The lightning rod', at: 100, land: 'span', frame: { land: 'span', cast: [['mourne', 70], ['four', 100]], fx: 'rain', text: '' },
    rule: 'Every hit on a weakness takes 1 more diamond. They crack fast, but you are standing on a roof: you take more damage.', team: ['volthorn', 'tempestrix', 'galewisp'], lv: OLD_LV,
    waves: [[f('drippet', 48), f('mournmaw', 48), f('drippet', 48)], [f('sunkenlord', 48, 1, 'spiked'), f('brinewraith', 48)]],
    before: [l('mourne', 'I’ll count. You hold the rod.'), l('four', 'Why do I have to hold the rod?'), l('mourne', 'Because I’m counting. One, two, three!'), l('four', 'That was two.'), l('mourne', 'I laughed. It came out early.'), l('four', 'Why do you always laugh before the end?'), l('mourne', 'Because I can hear it coming. It’s nicer to get there first.')],
    after: [l('mourne', 'If I fell off this roof, would you catch me?'), l('four', 'Obviously.'), l('mourne', 'What if you were holding something?'), l('four', 'Then I’d put it down.'), l('mourne', 'What if it was important?'), l('four', 'Mourne. It would be a lightning rod.'), t('She told Hale about it at breakfast, and laughed before she got to the end.')],
    keep: { id: 'rod', name: 'The lightning rod', icon: 'cloud-lightning', text: 'Every hit on a weakness takes 1 more guard.', cost: 'Your team takes 12% more damage', mods: { crack: 1, armor: -0.12 } } },
  { id: 'ferry', name: 'The sixth night', at: 110, land: 'cinder2', frame: { land: 'cinder2', prop: ['city', 90], cast: [['four', 60]], fx: 'embers', text: '' },
    rule: 'Hold the bank for 7 rounds, until the boat is away. Everyone gets back up once.', team: ['mossgrave', 'sunkenlord', 'kilnback'], lv: OLD_LV, hold: 7,
    waves: [[f('cindreaver', 59, 1), f('ashling', 58), f('pyrelich', 58)]],
    before: [boatman('That’s the boat full. I’ll be back in an hour.'), l('four', 'There’s a woman at the lamp shop. She won’t come.'), l('edda', 'I’m waiting for someone.'), l('four', 'For who?'), l('edda', 'My boy. He’ll have gone to the swings. He always goes to the swings.'), l('four', '…What’s his name?'), l('edda', 'Osk. He’s got a little ladder with him.'), l('four', 'I’ll look for him. You get in the boat.'), l('edda', 'You’ll look?'), l('four', 'I’ll look.')],
    after: [boatman('Is that everybody?'), l('four', 'No.'), t('You went back. You looked until it was light. You went to the swings, and a ladder was there, and nobody else.'), t('Somebody ought to have told her that you looked. But a few days later you burned it, together with all the rest, before you had thought of that.'), l('you', 'I looked for him. I have to tell her that I looked.')],
    keep: { id: 'oar', name: 'A dry oar', icon: 'life-buoy', text: 'The first of your team to fall in a fight gets up again.', cost: '−15% damage on every strike', mods: { raft: 1, atk: -0.15 } } },
  { id: 'supper', name: 'The evening before', at: 120, land: 'home', frame: { land: 'home', prop: ['window', 92], cast: [['wren', 34], ['hale', 58], ['mourne', 126], ['four', 150]], text: '' },
    rule: 'Four friends, four elements, and the washing-up at stake. No tricks. Just play.', team: ['thornhide', 'mournmaw', 'volthorn', 'cindreaver'], lv: OLD_LV,
    waves: [[f('rotwarden', 54, 1), f('sunkenlord', 54, 1)], [f('tempestrix', 55, 1), f('pyrelich', 55, 1)]],
    before: [t('The evening before they went down. You have kept this one for last. You did not know that you had it.'), l('wren', 'Soup. Don’t ask what’s in it.'), l('mourne', 'What’s in it?'), l('wren', 'I JUST said.'), l('hale', 'We ought to practise once more.'), l('four', 'We ought to eat.'), l('wren', 'We’ll do both. Losers wash up.')],
    after: [l('mourne', 'You let us win.'), l('four', 'I did not!'), l('hale', 'They did. I saw it. Badly, too.'), l('wren', 'Listen to that. Do you hear? All four of them. Steady as anything.'), l('mourne', 'I can’t hear anything.'), l('wren', 'That’s what I mean, love.'), l('four', 'Let’s do this every evening.'), l('hale', 'Every evening at six.'), t('That is all. Nothing happens. Nobody says anything that you would write down.'), t('There were four cups on the table, and nobody counted them.')],
    keep: { id: 'table', name: 'Four cups', icon: 'users', text: '+6% damage and +6% health for every creature.', cost: 'Nothing at all. It was a good evening.', mods: { atk: 0.06, hp: 0.06 } } },
];
export const OLD: Record<string, OldDay> = Object.fromEntries(OLD_DAYS.map((x) => [x.id, x]));
export const KEEP: Record<string, Keepsake> = Object.fromEntries(OLD_DAYS.map((x) => [x.keep.id, x.keep]));
/** What the fourth says is burned away until this part of the story was seen. */
export const KNOWN = 'x5';
export const scorched = (text: string): string => text.replace(/[\p{L}\p{N}]/gu, '▒');

// ---------------------------------------------------------------- the round
/** Four hundred and twelve lamps in Candlewick. Every star you earn lights one, and every tenth is somebody Edda tells you about. */
export const LAMPS = 412, LAMP_AT = 65;
export const LAMP_NAMES: readonly string[] = [
  'The Harrows, at nineteen. Five of them and one bath. You could tell the day of the week by who was clean.',
  'Nell Osgood. Sold buttons. Told everybody that they were ivory. They were not.',
  'Old Tobin, who had been dying since I was a girl. He was very put out by how healthy he was.',
  'Marguerite from the flower stall. She gave the dead ones to people who looked as if they needed a project.',
  'Peter and Peter. Same name, same street, same moustache. They never spoke. Their wives played cards.',
  'The schoolmaster. He pretended not to see who had written it on the board. It was always spelled correctly.',
  'Anna Vell. She was going to leave on the Friday. She had already sold the bed.',
  'The night porter. I knew his step for eleven years, and I had to ask his sister what he was called. Edwin.',
  'Little Bea, who bit people. Not hard. She was just finding out.',
  'Mister Lamb, the butcher. He cried at weddings. He was not invited to most of them.',
  'The twins at the chandler’s. One was good and one was wicked, and they took turns.',
  'Goss. Nobody liked Goss. I light it anyway. That is how it works.',
  'Hanne, who had just learned to whistle, at sixty-one.',
  'A man from out of town. I don’t have his name. He had asked me the way to the baths.',
  'The Widow Pell. She set out seed for the sparrows and scolded them for eating it.',
  'Jon Carrow. He owed me for a window. I would like it known that we are even.',
  'The girl who read on the fountain steps. She always walked home with her finger still in the page.',
  'Berend, with the bad leg. He won the street race once. The others say they let him. They did not.',
  'Sister Oda. She rang the noon bell late on purpose, so that people would get a longer morning.',
  'The cooper’s family. Nine of them. They sounded like a fair coming down the stairs.',
  'Ruth and her mother, who had not spoken for a year. They were found holding hands. I made sure to ask.',
  'Fitch, the thief. He had put my purse back twice. Said it was embarrassing for both of us.',
  'Lotte Brand. She was teaching her parrot to say sorry. She wanted to hear how it sounded.',
  'The clockmaker. No two of his clocks agreed. He said that it was only fair to let them have opinions.',
  'Somebody’s baby. They had not decided yet. They were going to do it at the weekend.',
  'Arne, who fished off the bridge and never caught a thing. There was no hook on it. He just liked to be left alone.',
  'Missus Quayle, who knew everybody’s business. I would give a good deal to know what she would have said about you.',
  'The lad who posted the bills. He put them up crooked, and then stood there tilting his head.',
  'Dora, from the laundry. She sang so loud that the sheets dried faster. That is a fact.',
  'Two sweethearts on the tannery roof. They thought that nobody knew. The whole street had been taking the long way round.',
  'Doctor Finn. He went back in four times. Five, if you count the last one.',
  'The old dog at the tannery. I know it’s not a person. You go and tell him.',
  'Agnes Moor. She had just been paid. She had bought oranges, for everybody.',
  'Sam Tull, who was afraid of the dark. I always lit his first. I still do.',
  'The bell ringer’s boy. He was asleep on the rope. He said that it was like being rocked.',
  'My neighbour, Ingrid. She had my spare key. She will have come to look for us.',
  'The lamp by the bakery. The baker lived, if you can call it that. This one is for how she was before.',
  'The man who built the swings. He tried each of them himself, with great dignity.',
  'Nobody. This one never had a name on it. I used to be angry at this lamp. …I think it might have been yours.',
  'Wren. He was not in the fire. He was in it every day after that. I decided that it counts.',
  'Osk. He was eight. He carried the little ladder, and he always walked in front.',
];
export const lampsLit = (stars: number): number => Math.min(LAMPS, stars);
/** How many of the names she has told. */
export const namesTold = (stars: number): number => Math.min(LAMP_NAMES.length, Math.floor(lampsLit(stars) / 10));
