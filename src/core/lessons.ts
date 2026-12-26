import { heroUnits, Fight, type Ev, type Foe, type Grade, type Unit } from './fight';
import { fresh, own, type State } from './state';
import type { Intent, Trait } from './data';
import { bossOf } from './data';

/**
 * Wren's yard: ten short exercises, one idea each, that can be done as often as you like. Nobody can fall there and nothing can be lost.
 * A step waits until you have really done it, so you learn with your hands. After that come the tours: what is what on every screen.
 */
export type Happening = { k: 'grade'; g: Grade; mine: boolean } | { k: 'use'; u: Unit; i: number } | { k: 'over'; rest: number } | { k: 'turn' } | { k: 'law' } | { k: 'ok' } | Ev;
export interface Step {
  say: string;
  /** What to light up, as a selector inside the battle screen. */
  at?: string;
  /** Counts when this is true. Without it there is an "I see" button. */
  when?: (x: Happening, f: Fight) => boolean;
  /** How many times. */
  n?: number;
  /** Prepares the yard for this step. */
  set?: (f: Fight) => void;
}
export interface Lesson { id: string; name: string; icon: string; at: number; text: string; learned: string; build: (rnd?: () => number) => Fight; steps: Step[]; hum?: boolean }

const LV = 8;
function yard(team: string[], foes: Foe[], calm: boolean, rnd?: () => number, more: { pattern?: Intent[]; guard?: number } = {}): Fight {
  const s = fresh(0);
  s.owned = Object.fromEntries(team.map((id) => [id, own(LV, false)]));
  s.team = team;
  const f = new Fight({ heroes: heroUnits(s, {}), waves: [foes], flasks: 0, yard: calm ? 'calm' : 'spar', rnd });
  for (const x of f.foes) {
    if (more.pattern) { x.pattern = more.pattern; x.step = 0; }
    if (more.guard) x.guard = x.guardMax = more.guard;
    f.replan(x);
  }
  return f;
}
const foe = (sp: string, trait: Trait | null = null): Foe => ({ sp, lv: 6, rank: 0, trait });
const good = (x: Happening, mine: boolean): boolean => x.k === 'grade' && x.mine === mine && x.g !== 'miss';
const best = (x: Happening, mine: boolean): boolean => x.k === 'grade' && x.mine === mine && x.g === 'perfect';

export const LESSONS: readonly Lesson[] = [
  { id: 'strike', name: 'Hitting on the beat', icon: 'sword', at: 0, text: 'The ring, and when to tap', learned: 'Tap when the ring lands on the circle. A Perfect does half as much damage again.',
    build: (r) => yard(['ashling', 'drippet'], [foe('thornhide')], true, r, { guard: 60 }), steps: [
      { say: 'Welcome to my yard. Nothing here can hurt you. Tap the first move.', at: '.move.m0', when: (x) => x.k === 'use' },
      { say: 'See the ring closing in? Tap again, anywhere, at the moment it lands on the circle.', at: '.move.m0', when: (x) => good(x, true), n: 2 },
      { say: 'The closer to the landing, the harder you hit. Now give me two Perfects.', when: (x) => best(x, true), n: 2 },
    ] },
  { id: 'block', name: 'Blocking', icon: 'shield', at: 0, text: 'Which sign to tap, and when', learned: 'Tap the sign you see in the ring. Good halves the blow. Perfect stops it, and your creature hits back.',
    build: (r) => yard(['sporeling', 'drippet'], [foe('ashling')], false, r, { pattern: ['hit'], guard: 60 }), steps: [
      { say: 'This time it hits back. Tap End turn, and let it come.', at: '.endturn', when: (x) => x.k === 'over' },
      { say: 'Look at the sign inside the ring. Tap that same sign when the ring lands.', when: (x) => good(x, false), n: 2 },
      { say: 'Good halves the damage. Perfect takes it all away, and hits back. Show me one Perfect block.', when: (x) => best(x, false) },
    ] },
  { id: 'focus', name: 'Focus, and who waits', icon: 'users', at: 1, text: 'The blue dots, and standing in front', learned: 'Every creature brings one dot of focus a round. Whoever does not act steps in front and takes less than half.',
    build: (r) => yard(['ashling', 'drippet', 'thornhide'], [foe('ashling')], false, r, { pattern: ['hit'], guard: 60 }), steps: [
      { say: 'These blue dots are focus. You get one for every creature, every round, and your moves cost dots.', at: '.focus' },
      { say: 'A light move costs one dot. A heavy move costs two, and does much more. Use a heavy move.', at: '.move.m1', when: (x) => x.k === 'use' && x.i === 1 },
      { say: 'Now leave somebody out on purpose. Tap End turn while one creature has not acted yet.', at: '.endturn', when: (x) => x.k === 'over' && x.rest > 0 },
      { say: 'The one that waited steps in front of the others. It takes less than half. Block the blow.', when: (x) => x.k === 'turn' },
      { say: 'So you never have to use everyone. Waiting is a move as well.' },
    ] },
  { id: 'weak', name: 'Weak spots', icon: 'crosshair', at: 2, text: 'What it fears, and breaking its guard', learned: 'Hit what it fears to take away its diamonds. With none left it is Broken: no turn, and double damage.',
    build: (r) => yard(['drippet', 'ashling', 'sporeling'], [foe('ashling')], false, r, { pattern: ['hit'], guard: 4 }), steps: [
      { say: 'The two signs under its health are what it fears. The diamonds are its guard.', at: '.bscene' },
      { say: 'Drippet is water, and this one is afraid of water. Hit it with Drippet, and watch a diamond go.', when: (x) => x.k === 'hit' && x.weak },
      { say: 'Keep hitting what it fears until all the diamonds are gone.', when: (x) => x.k === 'break' },
      { say: 'Broken! It loses its turn, and everything does double damage. Hit it now.', when: (x, f) => x.k === 'hit' && f.foes.some((u) => u.uid === x.u && u.broken > 0) },
    ] },
  { id: 'react', name: 'Reactions', icon: 'sparkles', at: 3, text: 'Two elements that meet', learned: 'Every hit leaves a mark. Hit a marked foe with another element, and the two react.',
    build: (r) => yard(['ashling', 'drippet', 'zephyrkin'], [foe('thornhide'), foe('sporeling')], true, r, { guard: 60 }), steps: [
      { say: 'Elements argue. Your job is to be in the room when they do. Hit one of them with Ashling.', when: (x) => x.k === 'hit' && x.el === 'ember' },
      { say: 'Now it carries a mark of Ember. Hit the same one with Drippet.', when: (x) => x.k === 'react' },
      { say: 'Steam! Every pair does something else, and it also takes a diamond. Set off two more.', when: (x) => x.k === 'react', n: 2 },
    ] },
  { id: 'read', name: 'Reading your opponent', icon: 'telescope', at: 4, text: 'The bubble above its head', learned: 'The bubble always tells the truth about the next attack. When it gathers power, break it before the Nova.',
    build: (r) => yard(['drippet', 'otterby', 'ashling'], [foe('kilnback')], false, r, { pattern: ['hit', 'charge', 'nova'], guard: 4 }), steps: [
      { say: 'The bubble above its head shows what it will do next, and how hard. It never lies.', at: '.bhint' },
      { say: 'This is a plain attack. Finish your turn and block it.', when: (x) => x.k === 'turn' },
      { say: 'Now it is gathering power. Next round comes a Nova, on everybody. Break its guard before that!', when: (x) => x.k === 'break' },
      { say: 'There. A broken Wraith forgets what it was planning. You can stop anything, if you look first.' },
    ] },
  { id: 'trick', name: 'Tricks and ultimates', icon: 'zap', at: 5, text: 'The two special buttons', learned: 'Tricks are cheap, clever, and need a rest. An ultimate costs no focus, only a full bar of spirit.',
    build: (r) => yard(['sporeling', 'ashling', 'zephyrkin'], [foe('thornhide'), foe('ashling')], false, r, { pattern: ['heavy', 'hit'], guard: 8 }), steps: [
      { say: 'The third button is a trick. Every creature has another one. Sporeling can put somebody to sleep. Use it.', at: '.move.m3', when: (x) => x.k === 'use' && x.i === 3 },
      { say: 'It lost its turn. A trick needs a few rounds of rest, so keep it for the right moment.' },
      { say: 'The yellow bar is spirit. Hitting and blocking fill it. I have filled yours. Use an ultimate!', at: '.move.m2', set: (f) => { for (const h of f.heroes) h.spirit = 100; }, when: (x) => x.k === 'use' && x.i === 2 },
    ] },
  { id: 'bind', name: 'Bringing a stray home', icon: 'heart-handshake', at: 6, text: 'A Wraith that still has its colour', learned: 'Break a stray or wear it out, then tap Bind and land three rings. Every kind is a new friend.',
    build: (r) => { const f = yard(['drippet', 'ashling', 'sporeling'], [{ ...foe('ashling'), stray: { shiny: false } }], false, r, { pattern: ['hit'], guard: 3 }); for (const x of f.foes) x.tries = 99; return f; }, steps: [
      { say: 'This one still has its colour. It has not forgotten yet. Break its guard, or wear it out.', when: (x) => x.k === 'break' || (x.k === 'say' && x.text === 'Exhausted!') },
      { say: 'Now! Tap Bind, and land the three rings. A Perfect gives two points, a Good gives one.', at: '.bind', when: (x) => x.k === 'bind' && x.ok },
    ] },
  { id: 'flow', name: 'Building up', icon: 'audio-waveform', at: 7, text: 'Three small lights, and Resonance', hum: true, learned: 'Light moves build up, heavy moves spend it. Fight well, and Resonance pays you up to double.',
    build: (r) => yard(['ashling', 'zephyrkin', 'drippet'], [foe('thornhide'), foe('ashling')], false, r, { pattern: ['hit'], guard: 8 }), steps: [
      { say: 'Ashling is a Striker. Every light move adds a small light to its card. Use its light move twice.', when: (x) => x.k === 'use' && x.i === 0 && x.u.sp === 'ashling', n: 2 },
      { say: 'Now its heavy move spends those lights, for half as much again each. Use Flare Up.', at: '.move.m1', when: (x) => x.k === 'use' && x.i === 1 && x.u.sp === 'ashling' },
      { say: 'The bar under the fight is Resonance. Perfects, reactions and breaks fill it. Reach the first line.', at: '.hum', when: (x) => x.k === 'hum' && x.up },
      { say: 'The higher it stands when you win, the more you earn. It falls when you miss a block.' },
    ] },
  { id: 'law', name: 'The law of a boss', icon: 'crown', at: 9, text: 'Every boss has a rule of its own', learned: 'Every boss has one law. The bar above your team says what it is, and how you stand.',
    build: (r) => { const b = bossOf(10), f = yard(['drippet', 'otterby', 'sporeling'], [{ sp: b.species, lv: 6, rank: 2, trait: null, boss: b }], false, r, { pattern: ['scorch', 'hit'], guard: 12 }); for (const x of f.foes) x.trait = x.next = null; return f; }, steps: [
      { say: 'Every boss has one law of its own. It stands in the bar above your team. Tap that bar.', at: '.lawbar', when: (x) => x.k === 'law' },
      { say: 'She burns hotter every round. Finish your turn, and see a flame appear.', when: (x) => x.k === 'turn' },
      { say: 'More flames, harder blows. A move she fears puts one out. Hit her with Drippet or Otterby.', when: (x) => x.k === 'hit' && x.weak },
      { say: 'That’s all there is to it. Read the law, and do what it asks. The next boss will have another one.' },
    ] },
];
/** A quiet fight to look around in, and to try things for as long as you like. */
export const LOOK: Lesson = { id: 'look', name: 'A fight, explained', icon: 'swords', at: 0, text: '', learned: '', build: (r) => yard(['ashling', 'drippet', 'sporeling'], [foe('thornhide'), foe('ashling')], false, r, { pattern: ['hit', 'heavy'], guard: 6 }),
  steps: [{ say: 'Now try whatever you like. Nobody can fall. Tap the cross when you have seen enough.', when: () => false }] };
export const LESSON_OF: Record<string, Lesson> = Object.fromEntries(LESSONS.map((x) => [x.id, x]));
/** For everybody who does all ten. */
export const YARD_PRIZE = { keys: 1, insight: 3 };
export const learned = (s: State): number => LESSONS.filter((x) => s.seen.includes('y' + x.id)).length;
/** The next exercise that fits what you are meeting on the road. */
export const nextLesson = (s: State): Lesson | null => LESSONS.find((x) => s.best >= x.at && !s.seen.includes('y' + x.id)) ?? null;
/** True when this was the last of the ten. */
export function pass(s: State, id: string): boolean {
  if (s.seen.includes('y' + id)) return false;
  s.seen.push('y' + id);
  if (learned(s) < LESSONS.length) return false;
  s.keys += YARD_PRIZE.keys;
  s.insight += YARD_PRIZE.insight;
  return true;
}

// ---------------------------------------------------------------- what is what
/** What cannot wait is told at the first visit. The rest is for whoever asks. */
export interface Stop { at: string; title: string; text: string; now?: true }
export type TourId = 'road' | 'creatures' | 'home' | 'skills' | 'deep' | 'battle' | 'beast';
export const TOURS: Record<TourId, Stop[]> = {
  road: [
    { at: '.region', title: 'The road', text: 'Ten stages in every place. The bright one is where you are, and the last one is a boss. You can always go back to an earlier stage.' },
    { at: '.stagecard .goals3', title: 'Three stars', text: 'One for winning, one if nobody faints, one if you are quick. You can come back for the stars you missed.' },
    { at: '.stagecard .fightbtn', title: 'Fight', text: 'This is how nearly everything in the game is earned. Next to the stage you can read how hard it will be for you.' },
    { at: '.goal', now: true, title: 'Your goal', text: 'If you don’t know what to do next, look here. Tap it to go there, and tap it again to collect your reward.' },
    { at: '.goods', now: true, title: 'What you own', text: 'Essence raises your creatures. Timber and stone are for building. The key opens a rift, and that is where new creatures come from.' },
    { at: '.extras .chest:not(.siege)', title: 'The patrol chest', text: 'Your creatures keep walking the road while you are away. Empty this chest now and then. That’s free.' },
    { at: '.helpbtn', title: 'Not sure?', text: 'Tap the question mark, whenever you like. It explains this screen again, and you can practise in my yard.' },
    { at: '.talebtn', title: 'The story', text: 'Everything you have heard so far is in this book, and I can read it to you. The old days are in here too.' },
  ],
  creatures: [
    { at: '.team', title: 'Your team', text: 'These go with you into a fight. Different elements work best, because they react with each other. Tap one to see everything about it.' },
    { at: '.gate', title: 'The Rift', text: 'A key opens it, and out comes a creature. You find keys on the road and through your goals. They are never for sale.' },
    { at: '.gate .link', title: 'The chances', text: 'Every chance is written down here. And within eighty rifts you are sure to meet somebody Legendary, or better.' },
    { at: '.keeprow', title: 'Keepsakes', text: 'You bring these home from the old days. Each one gives you something, and asks for something back. Change them whenever you like.' },
    { at: '.capnote', title: 'How high they go', text: 'For now, your creatures can’t grow past this level. Raise the Hearth in your sanctuary, and they can go on.' },
    { at: '.list .row .buy', now: true, title: 'Levels', text: 'Essence makes a creature stronger. At some levels it learns a new move, or grows into a new shape.' },
    { at: '.list .row .cop', now: true, title: 'Copies are stars', text: 'When you meet a creature you already have, you get a copy. Enough copies give it a star: stronger for good.' },
    { at: '.list .row .star', title: 'Details', text: 'Here you change its moves, give it charms to wear, and hear what it remembers.' },
    { at: '.charms', title: 'Charms', text: 'Elites and bosses drop these. A charm only works when somebody wears it, so hand them out. Tap one here to make it better.' },
    { at: '.dex', title: 'Your collection', text: 'Everybody you have found, and the shapes of those you haven’t. Every new kind makes the whole team a little stronger. Tap a dark one to wish for it.' },
    { at: '.setprize', title: 'A full page', text: 'Find all ten from one place. You get keys for it, and your team grows stronger for good.' },
  ],
  home: [
    { at: '.yardbox', now: true, title: 'Your sanctuary', text: 'This is home. Tap an empty piece of ground to build something there. Every building helps you out on the road.' },
    { at: '.home .chipline', title: 'Builders and stores', text: 'Here you see who is free, and how much your stores can hold. When they are full, nothing more goes in. A Storehouse makes them bigger.' },
    { at: '.byfire .person1', title: 'The people', text: 'Everybody here can do something for you. Tap them. Do them a favour, and their help grows stronger for good.' },
    { at: '.byfire .bar', title: 'Who does what', text: 'Rook melts charms, Ilse makes strong drinks, Quill trades, Jory has dice, and Bram has jobs. Pim looks after somebody who stays home. Some of them come later.' },
    { at: '.homes', title: 'Somewhere to stay', text: 'Whoever comes here starts in a tent. Build them something better. With a door of their own people open up, and all the homes together make a village.' },
    { at: '.suppercard', title: 'Supper', text: 'After every ten wins there’s something in the pot. You choose who sits next to whom. Two people who have never talked always find something to say.' },
    { at: '.tripbox', title: 'Expeditions', text: 'Send somebody who isn’t on your team out into the world. They come home with goods, and sometimes with a key or a charm.' },
    { at: '.yardbox', title: 'What stands where', text: 'Some buildings help each other when they stand side by side. A green dot helps, a red one gets in the way. Moving is always free.' },
    { at: '.plotcard, .yardbox', title: 'A building', text: 'Raise it with timber and stone. Every fight you win pushes the work along. A creature that isn’t on your team can work here.' },
  ],
  skills: [
    { at: '.map', now: true, title: 'What you learn', text: 'Every Warden level gives you insight, and insight opens these. They work for all your creatures, always.' },
    { at: '.branches', title: 'Four branches', text: 'Fury is for hitting harder. Rhythm is for timing and staying alive. Haven helps your sanctuary, and Fate helps you find things.' },
    { at: '.map .node.stone', title: 'Keystones', text: 'These don’t change a number, they change a rule. They come in pairs, and you can only have one of the two. Read them both first.' },
    { at: '.nodecard', title: 'Choosing', text: 'Tap a star to read what it does. The big ones at the ends change a rule instead of a number. You can start over if you change your mind.' },
    { at: '.skills .link', title: 'Starting over', text: 'This gives you all your insight back, for free, as often as you like. So try things. You can’t spoil anything.' },
  ],
  deep: [
    { at: '.pane', now: true, title: 'The Descent', text: 'Floor after floor, as deep as you dare. Your team does not heal in between. After every floor you choose one gift, for this journey only.' },
    { at: '.deep .foes', title: 'Who is there?', text: 'You always see who is waiting before you begin. Every fifth floor has an elite, and every tenth has something bigger.' },
    { at: '.deep .team', title: 'Wounds stay', text: 'This is what makes it hard. After a fight your team only heals a little. Down here, a good block is worth more than a big hit.' },
    { at: '.deep .offer3', title: 'Gifts', text: 'You take one of the three. They add up, so look for gifts that help each other.' },
    { at: '.deep .btn.wide', title: 'Before you go', text: 'Your team can’t change until you come back up, so choose it well. Every journey starts at the first floor.' },
    { at: '.deep .cash, .deep .btn, .pane', title: 'Coming back', text: 'You may go home at any time and keep what you have earned. If you fall, you keep it too.' },
  ],
  beast: [
    { at: '.modal .stats', title: 'How strong it is', text: 'Its level, its health, its attack, and its stars. Levels cost essence. Stars cost copies.' },
    { at: '.modal .starbox', title: 'Stars', text: 'A copy is the same creature once more. Here you see how many the next star needs. Every star makes it twelve percent stronger, and there are six.' },
    { at: '.modal .stats + .starbox + .moveslist', title: 'What it is good at', text: 'First its talent, which always works. Then what its role builds up in a fight. And then its path, which you choose at level fifteen.' },
    { at: '.modal .bondbox', title: 'Bond', text: 'Every fight you win together brings you closer. After ten it tells you something it remembers. Then after forty, and after a hundred and twenty.' },
    { at: '.modal .bondbox + .wishrow', title: 'A wish', text: 'Would you like more copies of this one? Then wish for it. Half of the time its rarity comes up, it will be this creature.' },
    { at: '.modal .mv', title: 'Moves', text: 'Every move has a second version, which it learns as it grows. Tap the one with the arrows to swap them. That’s free.' },
    { at: '.modal .wear .charm', title: 'Its charm', text: 'This is where it wears a charm. Tap it to choose one of yours. Once your Ward Forge is level five, there is room for two.' },
  ],
  battle: [
    { at: '.bstage', title: 'The Wraiths', text: 'Tap one to aim at it. Under its health are the signs it fears and the diamonds of its guard. The bubble shows its next attack.' },
    { at: '.bhint', title: 'What is coming', text: 'This line says what the one you aim at will do next, and which of your creatures will take the blow.' },
    { at: '.heroes', title: 'Your creatures', text: 'Green is health, yellow is spirit. The small lights are what it has built up. A tick means that it has acted this round.' },
    { at: '.focus', title: 'Focus', text: 'Moves cost these blue dots. You get one for every creature, every round. A Perfect block can give you one more.' },
    { at: '.moves', title: 'Four moves', text: 'Light, heavy, trick and ultimate. The number is the damage it will do. The coloured words say what else will happen.' },
    { at: '.endturn', title: 'End turn', text: 'You don’t have to use everybody. Whoever waits steps in front, and takes less than half.' },
    { at: '.btop .bchip.auto, .btop', title: 'Auto and Fast', text: 'Auto can only fight for you where you have already won by hand. Fast makes everything quicker, except the rings.' },
  ],
};
/** Whether a screen still has to introduce itself. */
/** Told once, after the first win: the tutorial is there for whoever wants it, and nobody has to. */
export const WHERE: Stop = { at: '.helpbtn', title: 'The tutorial is in here', text: 'If you want it, that is. One tutorial that teaches you everything, short exercises, and a place to look things up. You can come back as often as you like.' };
export const needsWhere = (s: State): boolean => s.best >= 1 && !s.seen.includes('where');
export const newTour = (s: State, t: TourId): boolean => !s.seen.includes('tour' + t);
