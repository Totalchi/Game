import type { Line, Mods, Who } from './data';
import { levelOf } from './calc';
import { peopleHere, talkOf } from './tale';
import { ARRIVE, lives } from './arrive';
import { GARDEN_HEARTS, HOME_MAX, HOUSES, homeLv, homeOf } from './homes';
import type { State } from './state';

/**
 * What the people by the fire do for you, and what you can do for them. Every person has four errands. Each one earns a heart,
 * and every heart makes that person's help stronger for good. Between the lines they tell what happened to them on the night Candlewick burned.
 */
const l = (who: Who, text: string): Line => ({ who, text });
export const HEARTS = 4;
export interface Errand {
  /** Offered from this stage on. */
  at: number;
  text: string;
  need: number;
  have: (s: State) => number;
  /** Counted from the moment it was asked, instead of from the start of the game. */
  rel: boolean;
  ask: Line[];
  done: Line[];
}
const since = (at: number, need: number, text: string, k: keyof State['stats'], ask: Line[], done: Line[]): Errand => ({ at, need, text, have: (s) => s.stats[k], rel: true, ask, done });
const reach = (at: number, need: number, text: string, have: Errand['have'], ask: Line[], done: Line[]): Errand => ({ at, need, text, have, rel: false, ask, done });
const mems = (s: State): number => Object.values(s.owned).reduce((a, o) => a + o.mem, 0);

export interface Folk {
  /** One line: what you go to this person for. */
  use: string;
  /** What n hearts are worth, in words. */
  perk: (n: number) => string;
  /** Per heart, for everyone and always. */
  mods?: Mods;
  errands: Errand[];
}
/** Wren and the journal are one friend, and so are Mourne and the lantern. */
export const soul = (who: Who): Who => (who === 'journal' ? 'wren' : who === 'lantern' ? 'mourne' : who);
export const FOLK: Partial<Record<Who, Folk>> = {
  wren: { use: 'Picks a team for your next fight', perk: (n) => `Perfect strikes do ${n * 2}% more`, mods: { perfect: 0.02 }, errands: [
    since(1, 15, 'Land 15 Perfects', 'perfects', [l('wren', 'You swing like you’re after a wasp. Give me fifteen Perfects and I’ll stop wincing.')], [l('wren', 'Better. I only winced twice, and one of those was my knee.')]),
    since(9, 15, 'Set off 15 reactions', 'reactions', [l('wren', 'Elements argue. Your job is to be in the room when they do. Set off fifteen reactions for me.')], [l('wren', 'That’s the stuff. We used to do that together, everyone with their own. You could hear it across the valley.'), l('you', 'The three of you?'), l('wren', 'Hm? …Yes. The three of us.')]),
    since(18, 25, 'Break 25 Wraiths', 'breaks', [l('wren', 'When a thing breaks, look at it. Don’t just hit it. Break twenty-five, and tell me what you saw.')], [l('you', 'They look relieved.'), l('wren', 'I’ve waited a long time for somebody to say that.')]),
    reach(32, 5, 'Hear 5 memories from your creatures', mems, [l('wren', 'Homework. Ask your creatures about the old days. Not to find something out. Just ask.')], [l('wren', 'If you did that, you’ve got more friends than I had at your age. Or at any age. Don’t tell Hale.')]),
  ] },
  rook: { use: 'Melts 3 spare charms into a better one', perk: (n) => `Buildings cost ${n * 2}% less`, mods: { build: 0.02 }, errands: [
    since(ARRIVE.rook, 2, 'Finish 2 buildings or levels', 'built', [l('rook', 'I’ve an anvil and no work. Put something up. Or raise something. Two somethings.')], [l('rook', 'Straight walls. Mostly. I put a little mark under the sill, where nobody looks.'), l('rook', '…Habit. I used to sign things.')]),
    since(15, 25, 'Break 25 Wraiths', 'breaks', [l('rook', 'Before I can say a thing won’t crack, I need to know how they do. Break me twenty-five.')], [l('rook', 'Clean, all of them. I made something once that cracked. It had one job, and it got one stroke into it.')]),
    reach(34, 4, 'Raise the Ward Forge to level 4', (s) => levelOf(s, 'forge'), [l('rook', 'I want to cast something. A proper big pour. I need a hotter forge than this one.')], [l('rook', 'First pour. Look at that colour. No tin in it.'), l('rook', 'Nobody’s ever putting tin in anything of mine again.')]),
    reach(63, 66, 'Clear stage 66', (s) => s.best, [l('rook', 'It’s a bell. I’ve made a bell. I’d like it hung by somebody who’s been further than I have. Go to stage 66 and come back.')], [l('rook', 'Hear that? That would have woken them.'), l('rook', '…I’ve signed it. On the outside, where people look.')]),
  ] },
  jory: { use: 'Dice for prizes. You never pay', perk: (n) => `A new game every ${8 - Math.floor(n / 2)} wins`, errands: [
    since(ARRIVE.jory, 2, 'Finish 2 games of dice', 'games', [l('jory', 'Do me a favour. Play two games. I like to hear the dice when it isn’t me throwing them.')], [l('jory', 'Hear that rattle? There was a night I heard nothing else. …Never mind. You threw well.')]),
    since(26, 30, 'Win 30 fights', 'wins', [l('jory', 'You earn your throws. I never earned mine, that was the trouble. Win thirty fights and show me how it’s done.')], [l('jory', 'My brother was like that. Turn up, do the work, go home. He did my share too, once. Just the once.')]),
    since(36, 6, 'Finish 6 games of dice', 'games', [l('jory', 'Six more games. I’m finding out whether I can watch somebody else win.')], [l('jory', 'Turns out I can.'), l('jory', '…It was a watch. I was meant to be on watch, and I’d put my shift on a throw. That’s all I’ll say.')]),
    since(62, 3, 'Hold off 3 sieges', 'sieges', [l('jory', 'He’s here on Thursday. My brother. Keep the gate clear for me? I’d hate his first sight of the place to be a Wraith.')], [l('jory', 'He stood just there. He said, “You got old.” I said, “You got your boat back.” Then we had soup.'), l('jory', 'He threw the dice once, and put them back in my hand.')]),
  ] },
  bram: { use: 'Three quick jobs that pay well', perk: (n) => `Patrols and buildings keep filling ${n}h longer`, mods: { patrol: 1 }, errands: [
    since(ARRIVE.bram, 20, 'Block 20 blows perfectly', 'parries', [l('bram', 'A gate’s only as good as whoever stands behind it. Block twenty blows dead on the beat. Then we’ll talk about my helmet.')], [l('bram', 'Not one got past you. I’ve stood behind a gate and wished that something would. Different gate.')]),
    since(41, 3, 'Hold off 3 sieges', 'sieges', [l('bram', 'They come at night, and I’ve one pair of arms. Hold off three sieges with me.')], [l('bram', 'Held. I’ve held one longer. Nine days. People think that’s the good part of the story.')]),
    since(48, 8, 'Finish 8 jobs from the list', 'bounties', [l('bram', 'The list, the list. Eight more off the list, and I’ll sleep.')], [l('bram', 'Done? All eight? …Orders are only a list that somebody else wrote. I wish I’d known that sooner.')]),
    reach(65, 6, 'Hold 6 waves of the Long Watch', (s) => s.week.top, [l('bram', 'I’d like to leave the gate open. Just for one evening. Hold six waves of the Long Watch, so I know it’s safe.')], [l('bram', 'I stood there with it wide open, the whole night. People walked in and out. A cat. Somebody brought me a chair.')]),
  ] },
  ilse: { use: 'A strong drink before a hard fight', perk: (n) => `A drink lasts ${10 + n * 2} fights`, errands: [
    reach(ARRIVE.ilse, 5, 'Raise the Herb Garden to level 5', (s) => levelOf(s, 'garden'), [l('ilse', 'I can’t brew from weeds, love. Get that garden up to level 5.')], [l('ilse', 'There. Mint, sage, and something I’ve never seen before that I’m not going to touch. Perfect.')]),
    since(28, 3, 'Order 3 drinks from Ilse', 'brews', [l('ilse', 'You don’t drink enough. Nobody your age does. Three cups, and don’t make that face.')], [l('ilse', 'You slept, after. I can tell. I’m a poor sleeper myself. I don’t trust it.')]),
    since(38, 40, 'Win 40 fights', 'wins', [l('ilse', 'Go out, come home. Forty times, if you please. I like counting people back in.')], [l('ilse', 'Forty out, forty in. I had a house full of patients once where the numbers didn’t match in the morning. I’d slept right through.')]),
    reach(66, 72, 'Clear stage 72', (s) => s.best, [l('ilse', 'Rook says that bell of his would wake the dead. Nobody’s tried it on me. Go as far as stage 72, and when you’re back I’ll stand next to it.')], [l('ilse', 'I felt it in my teeth. …So that’s what it would have been.'), l('ilse', 'I’d have woken, love. I’d have woken.')]),
  ] },
  pim: { use: 'Looks after a creature, so its memories return', perk: (n) => `The one Pim looks after grows closer ${1 + Math.floor(n / 2)} per win`, errands: [
    reach(ARRIVE.pim, 7, 'Find 7 kinds of creature', (s) => Object.keys(s.owned).length, [l('pim', 'I’m drawing EVERYBODY. I need seven kinds of creature. They have to sit still. They won’t.')], [l('pim', 'Look! That’s Ashling, that’s Drippet, and that’s you. You’re the one with the big hand.')]),
    reach(22, 3, 'Hear 3 memories from your creatures', mems, [l('pim', 'They tell me stories but they stop halfway. Can you get three memories? Whole ones?')], [l('pim', 'I wrote them all down. I’m the writing-down person now. Somebody should be.')]),
    since(39, 4, 'Bind 4 strays', 'bound', [l('pim', 'There’s some out there that still have their colour. They’re not bad, they’re just lost. Can you bring four home?')], [l('pim', 'I showed them all which bed is theirs. And I said you don’t have to remember everything the first night.')]),
    since(95, 2, 'Finish 2 buildings or levels', 'built', [l('pim', 'Dad’s making me a swing. He’s really bad at it. Can you build two things, so he can see how you do it?')], [l('pim', 'It works! It squeaks on one side. Dad wanted to fix it and I said NO.')]),
  ] },
  quill: { use: 'Sells keys, charms and goods. Never for money', perk: (n) => `Quill’s prices are ${n * 5}% lower`, errands: [
    since(ARRIVE.quill, 1, 'Bring 1 expedition home', 'trips', [l('quill', 'I’m one cart and one pair of legs. Send somebody out from your Watchtower, and tell me what they saw.')], [l('quill', 'Rocks. Lovely. You’d be amazed what people pay for a rock with a story.')]),
    since(49, 3, 'Buy 3 things from Quill', 'buys', [l('quill', 'Buy three things. I’ll be honest, that’s not an errand, that’s only business. But I’ll think better of you.')], [l('quill', 'Three fair sales. Weighed it, named it, told you what was wrong with it. I didn’t always, you know.')]),
    { at: 54, need: 2, text: 'Help 2 people or creatures on the road', have: (s) => s.stats.kind + s.stats.met, rel: true, ask: [l('quill', 'There are hurt ones in the ditches, where the road splits. You’ve an eye for them. Help two more. I’ll hold your coat.')], done: [l('quill', 'I gave one of them my lunch. Don’t look at me like that. A person can have debts that aren’t money.')] },
    reach(67, 75, 'Clear stage 75', (s) => s.best, [l('quill', 'I’m giving something away. A whole barrel of lamp oil. The good oil. It has to be the good oil. Clear the road to stage 75, that’s where the lamps end.')], [l('quill', 'Every lamp on the road, lit. Nobody asked what it cost. I stood there like somebody without shoes on. I highly recommend it.')]),
  ] },
  hale: { use: 'Picks a team for your next fight', perk: (n) => `Every creature has ${n * 1.5}% more health`, mods: { hp: 0.015 }, errands: [
    since(ARRIVE.hale, 40, 'Block 40 blows perfectly', 'parries', [l('hale', 'Blocking is not hiding. It is telling something exactly how far it may come. Forty perfect blocks.')], [l('hale', 'Good. You stopped flinching at about thirty. I did not want to mention it.')]),
    reach(36, 10, 'Reach floor 10 of the Descent', (s) => s.deep, [l('hale', 'I would like you to go down the Loom. Ten floors. One learns a great deal about what one can put down.')], [l('hale', 'You came back up. I always check. …I once told a great many people that there was nothing to worry about.')]),
    since(44, 150, 'Land 150 Perfects', 'perfects', [l('hale', 'I count. You tap. A hundred and fifty, please. It is very soothing for one of us.')], [l('hale', 'A hundred and fifty. Somewhere around ninety I stopped counting in threes. I do not know when I last did that.')]),
    reach(68, 80, 'Clear stage 80', (s) => s.best, [l('hale', 'There is a choir out there under the water, and I owe it a song. Take me to stage 80.')], [l('hale', 'I have been asked to stand at the front. I declined, naturally. …For about a minute.')]),
  ] },
  mourne: { use: 'Takes a turn holding the beat', perk: (n) => `Your team gains ${n * 3}% more spirit`, mods: { spirit: 0.03 }, errands: [
    since(62, 20, 'Win 20 fights', 'wins', [l('mourne', 'I do not know how to be useful. Do the thing you do, twenty times. I will watch.')], [l('mourne', 'You hit them very hard, and then you are very gentle. I had only ever managed the first half.')]),
    since(72, 120, 'Land 120 Perfects', 'perfects', [l('mourne', 'I can still hear all of it, you know. Would you give me something pleasant to listen to? A hundred and twenty of those.')], [l('mourne', 'I fell asleep at sixty. I did not mean to. I dreamed about nothing at all. It was wonderful.')]),
    reach(84, 12, 'Hear 12 memories from your creatures', mems, [l('mourne', 'The child writes down what the creatures remember. I would like to hear twelve. I want to know what I nearly switched off.')], [l('mourne', 'A coal that waited up all night in case somebody came down cold. I nearly switched THAT off.')]),
    reach(100, 110, 'Clear stage 110', (s) => s.best, [l('mourne', 'I would like to thank somebody, and it is difficult, because it is you. Go and do your next great thing. I will practise.')], [l('mourne', 'Thank you for my wrist.'), l('you', 'You’re welcome.'), l('mourne', 'I practised for days. It was supposed to be longer.')]),
  ] },
  edda: { use: 'Tells you whose lamp you have lit', perk: () => 'Every star you earn lights a lamp in Candlewick', errands: [] },
  maud: { use: 'Knows what it is like to keep everybody safe', perk: () => 'She does not do anything for you. She only looks whether you have eaten', errands: [] },
  lull: { use: 'Knows what it is like to sit with somebody', perk: () => 'He does not do anything for you. He only stays', errands: [] },
  fray: { use: 'Knows what it is like to leave', perk: () => 'They do not do anything for you. They would like that to be clear', errands: [] },
  ott: { use: 'Knows where everything was put', perk: () => 'He does not do anything for you. He has made a note of it', errands: [] },
  averil: { use: 'Would like something to do with her hands', perk: () => 'She does not have to do anything', errands: [] },
  wick: { use: 'Comes and goes', perk: () => 'She lets you hear the snail', errands: [] },
  tam: { use: 'Holds the lamp, so your builders work faster', perk: () => 'Building takes 10% less time', errands: [] },
};
/** What Mourne writes when she has gone travelling instead. */
const LETTERS: [string, string][] = [
  ['“I am learning to walk slowly. Win twenty fights, and think of me not hurrying.”', '“It took me a whole day to walk to the sea. I stopped for everything.”'],
  ['“I can still hear you, all the way out here. A hundred and twenty good ones, please. I tell people it is the wind.”', '“I fell asleep in a field. I dreamed about nothing at all. It was wonderful.”'],
  ['“Ask the creatures what they remember, and send me twelve. I want to know what I nearly switched off.”', '“A coal that waited up all night in case somebody came down cold. I read it out in an inn. Nobody could speak.”'],
  ['“I would like to thank you, and I cannot find the words. Go and do your next great thing. I will practise.”', '“Thank you for my wrist.” The rest of the page is empty, and folded very carefully.'],
];
/** The dead and the travelling speak through what they left behind. */
export function voice(who: Who, n: number, part: 'ask' | 'done'): Line[] {
  const x = FOLK[soul(who)]!.errands[n];
  if (who === 'lantern') return [l('lantern', `A note is tied to the handle. ${LETTERS[n][part === 'ask' ? 0 : 1]}`)];
  if (who === 'journal') return x[part].filter((q) => q.who === 'wren').slice(0, 1).map((q) => l('journal', `“${q.text}”`));
  return x[part];
}

// ---------------------------------------------------------------- hearts
export const hearts = (s: State, who: Who): number => s.folk[soul(who)]?.n ?? 0;
/** What the help of this person is worth, in hearts. Somebody in a house with a garden is worth two more. */
export const worth = (s: State, who: Who): number => hearts(s, who) + (homeOf(s, soul(who)) >= HOME_MAX ? GARDEN_HEARTS : 0);
/** People with a door of their own open up: the second favour needs a hut, the third a cottage, the fourth a house. Wren and Mourne never waited for one. */
export const doorFor = (s: State, who: Who): number => { const w = soul(who); return w === 'mourne' || !HOUSES.includes(w) ? 0 : hearts(s, w) + 1; };
export const doorOpen = (s: State, who: Who): boolean => asked(s, who) || homeLv(s, soul(who)) >= doorFor(s, who);
/** The errand this person has now, if you have come far enough and they have come in far enough. */
export function errandOf(s: State, who: Who): Errand | null {
  const x = FOLK[soul(who)]?.errands[hearts(s, who)];
  return x && s.best >= x.at && doorOpen(s, who) ? x : null;
}
export const asked = (s: State, who: Who): boolean => !!s.folk[soul(who)]?.on;
export function errandHave(s: State, who: Who): number {
  const x = errandOf(s, who);
  return x ? Math.max(0, Math.min(x.need, x.have(s) - (x.rel ? s.folk[soul(who)]?.from ?? x.have(s) : 0))) : 0;
}
export const errandDone = (s: State, who: Who): boolean => asked(s, who) && !!errandOf(s, who) && errandHave(s, who) >= errandOf(s, who)!.need;
export function takeErrand(s: State, who: Who): boolean {
  const x = errandOf(s, who);
  if (!x || asked(s, who)) return false;
  s.folk[soul(who)] = { n: hearts(s, who), from: x.rel ? x.have(s) : 0, on: true };
  return true;
}
/** A little something with every heart. */
export const THANKS: readonly { keys: number; insight: number }[] = [{ keys: 1, insight: 0 }, { keys: 1, insight: 0 }, { keys: 0, insight: 1 }, { keys: 1, insight: 2 }];
export function endErrand(s: State, who: Who): { keys: number; insight: number } | null {
  if (!errandDone(s, who)) return null;
  const n = hearts(s, who), g = THANKS[n];
  s.folk[soul(who)] = { n: n + 1, from: 0, on: false };
  s.keys += g.keys;
  s.insight += g.insight;
  return g;
}
export type News = 'done' | 'talk' | 'ask';
/** Why it is worth walking up to someone now. */
export const newsOf = (s: State, who: Who): News | null => (errandDone(s, who) ? 'done' : talkOf(s, who) ? 'talk' : errandOf(s, who) && !asked(s, who) ? 'ask' : null);
export const waiting = (s: State): number => peopleHere(s).filter((p) => newsOf(s, p.id)).length;

// ---------------------------------------------------------------- what the hearts are worth
export function folkMods(s: State, add: (m: Mods, k: number) => void): void {
  for (const k of Object.keys(FOLK) as Who[]) { const n = worth(s, k), m = FOLK[k]!.mods; if (m && n) add(m, n); }
  if (lives(s, 'tam')) add({ haste: 0.1 }, 1);
}
export const brewFights = (s: State): number => 10 + 2 * worth(s, 'ilse');
export const diceEvery = (s: State): number => 8 - Math.floor(worth(s, 'jory') / 2);
export const closer = (s: State): number => 1 + Math.floor(worth(s, 'pim') / 2);
export const discount = (s: State): number => 1 - 0.05 * worth(s, 'quill');
