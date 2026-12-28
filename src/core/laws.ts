import { EL_NAME } from './data';
import type { Fight, Unit } from './fight';

/**
 * Every boss has one law of its own. A law asks the player to drop one habit: always the same move, always everyone,
 * always all focus. Unlike a trait it also works while the boss is Broken: more than half of all damage falls then, so a
 * law that stopped there would hardly be one.
 */
export type Law = 'stoke' | 'tides' | 'regrow' | 'wind' | 'names' | 'quiet' | 'duel' | 'choir' | 'thorns' | 'store' | 'toll' | 'bell' | 'lessons' | 'hand';
export const LAWS = {
  /** Old Kilnmother: flames gained each round, the most she can have, and what each adds to her blows. */
  heat: 2, flames: 6, flame: 0.12,
  /** The water comes in every third round. Then strikes barely reach the Sunken King and do not crack his guard. */
  flood: 0.25, ebb: 1.15, tide: 3,
  /** Spirit for every creature that waits while the water is in. */
  float: 35,
  /** Part of the damage before the first reaction of a round that Antlered Quiet grows back. */
  close: 1,
  tail: 1.8, head: 0.7,
  again: 0.35,
  /** What the Choir still feels while a singer stands, and the health of a singer next to that of others. */
  choir: 0.2, singer: 0.5,
  /** What the last to act gains on Mourne, who takes its next turn for it. */
  word: 1.6,
  /** How hard a Perfect ward of the opponent hits back in the duel. */
  riposte: 3,
  /** Guard the Choir loses when a singer falls. */
  tune: 4,
  /** What a light move or a trick on Grandmother Bramble costs the one who makes it. */
  thorn: 0.2,
  /** Added to the damage on the Unsent Thunder while it is Broken. */
  store: 1,
  paid: 0.7, owed: 1.6,
  /** Averil: focus to pull a creature loose, what it adds to its strike on her, and below which health she holds on to two. */
  loose: 1, freed: 1.5, both: 0.5,
};
/** The laws Wren goes through, one each round. */
export const LESSONS: readonly Law[] = ['wind', 'names', 'duel', 'quiet'];

/** Moves that go through the thicket. */
export const pricks = (i: number): boolean => i === 0 || i === 3;
const pct = (k: number): string => `${Math.round(Math.abs(k - 1) * 100)}%`;
export const LAW: Record<Law, { name: string; icon: string; text: string; answer: string; lost: (n: string) => string }> = {
  stoke: { name: 'Stoked fire', icon: 'flame', text: `She burns hotter every round, and every flame adds ${Math.round(LAWS.flame * 100)}% to her blows.`, answer: 'A move she fears puts out a flame. Breaking her puts out all of them.', lost: (n) => `${n} times she burned with three flames or more. Moves she fears put them out.` },
  tides: { name: 'Ebb and flood', icon: 'waves', text: `Every third round the water comes in. Then your strikes on him do ${pct(LAWS.flood)} less and do not crack his guard.`, answer: `A creature that waits at flood gathers ${LAWS.float} spirit. Give everything when the water is gone.`, lost: (n) => `${n} strikes on him fell at flood. Guard and save focus until the water goes down.` },
  regrow: { name: 'Regrowth', icon: 'leaf', text: 'All damage from before the first reaction of a round grows back when the round ends.', answer: 'Its mark stays from round to round. Open with an element that reacts to it, then strike hard. Breaking it also works.', lost: (n) => `${n} strikes came before the first reaction of the round and grew back. Open with a reaction, then strike.` },
  wind: { name: 'Tailwind', icon: 'wind', text: `Each round the wind carries one of your creatures: ${pct(LAWS.tail)} more damage to her. The others do ${pct(LAWS.head)} less.`, answer: 'Give the focus to the one with the wind behind it.', lost: (n) => `${n} strikes went against the wind. Give the focus to the creature it carries.` },
  names: { name: 'Burned names', icon: 'eye-off', text: `He burns the name of every move. A creature that strikes him with the same move twice in a row does ${pct(LAWS.again)} less.`, answer: 'Take turns between moves. A creature that waits a round gets its names back.', lost: (n) => `${n} strikes repeated a burned move. Take turns between moves, or wait a round.` },
  quiet: { name: 'The last word', icon: 'moon', text: `Once the others have acted, the last one does ${pct(LAWS.word)} more to her. But whoever acts last cannot act in the next round.`, answer: 'Choose who has the last word: the silent one guards the others.', lost: (n) => n },
  duel: { name: 'The duel', icon: 'swords', text: `The first creature to strike each round is the opponent. It takes every single blow, and its Perfect wards hit back ${LAWS.riposte} times as hard.`, answer: 'Look at the element of the coming blow. Send in someone who shrugs it off.', lost: (n) => `${n} blows fell on an opponent who fears that element. Look at the coming blow before you choose who strikes first.` },
  choir: { name: 'In harmony', icon: 'users', text: `While a singer stands, the Choir takes ${pct(LAWS.choir)} less.`, answer: `Every singer that falls tears ${LAWS.tune} diamonds from its guard.`, lost: (n) => `${n} strikes on the Choir fell while a singer still stood. Singers first.` },
  thorns: { name: 'The thicket', icon: 'triangle-alert', text: `Light moves and tricks have to go through her thorns: they cost the striker ${Math.round(LAWS.thorn * 100)}% of its health.`, answer: 'Strike rarely and hard. Heavy moves and ultimates reach over the thorns.', lost: (n) => `${n} strikes on her went through the thorns. Heavy moves and ultimates reach over them.` },
  store: { name: 'All or nothing', icon: 'layers', text: 'Its guard closes when your turn ends. But while it is Broken it takes triple damage.', answer: 'Save focus and break it in one turn. Perfect wards give you a head start.', lost: (n) => `In ${n} rounds you cracked its guard but did not break it. Save focus, then do it in one turn.` },
  toll: { name: 'The toll', icon: 'coins', text: `He wants 1 focus when your turn ends. Paid, he hits ${pct(LAWS.paid)} softer. Unpaid, ${pct(LAWS.owed)} harder.`, answer: 'Keep 1 focus back. Some rounds it is worth more to spend it.', lost: (n) => `${n} times you ended your turn without paying. Keep 1 focus back when his blow will hurt.` },
  bell: { name: 'It answers', icon: 'audio-waveform', text: 'It strikes back in the element you last struck it with.', answer: 'Let the creature it aims at strike last: it shrugs off half of its own element.', lost: (n) => `${n} of its blows came in an element your creature fears. The element you strike with last is the one that comes back.` },
  lessons: { name: 'Every lesson', icon: 'book-open', text: 'Each round another lesson comes back: the wind, the burned names, the duel, the last word.', answer: 'Read the line at the top before you move.', lost: (n) => `${n} strikes went against the lesson of that round. The line at the top names it.` },
  hand: { name: 'Just for tonight', icon: 'hand', text: `Every round she takes one of your creatures by the hand, and later two. Nothing can hurt it, and it cannot step in front of anybody.`, answer: `Any move of its own pulls it loose for ${LAWS.loose} extra focus, and does ${pct(LAWS.freed)} more to her.`, lost: (n) => `${n} rounds ended with a creature still in her hand and focus to spare. Pull it loose, or leave it safe on purpose.` },
};

/** What the law of this fight means right now, in one line. */
export function lawLine(f: Fight): { law: Law; name: string; text: string; bad: boolean } | null {
  const b = f.judge;
  if (!b?.law) return null;
  const say = (text: string, bad = false): { law: Law; name: string; text: string; bad: boolean } => ({ law: f.law ?? b.law!, name: LAW[f.law ?? b.law!].name, text, bad });
  const who = (id: number): string => f.live.find((h) => h.uid === id)?.name ?? '';
  switch (f.law) {
    case 'stoke': return say(b.broken ? 'Broken: the fire is out.' : b.count ? `${b.count} flame${b.count > 1 ? 's' : ''}, ${Math.round(b.count * LAWS.flame * 100)}% harder blows.` : 'No flames. Keep it that way.', b.count > 2);
    case 'tides': return f.flood ? say(`Flood: strikes barely reach him. Waiting gives ${LAWS.float} spirit.`, true) : say(f.round % LAWS.tide === LAWS.tide - 1 ? 'Low water. Next round the flood comes.' : 'Low water: strike now.');
    case 'regrow': return f.sealed ? say('Its wounds stay open for the rest of the round.') : say('Damage grows back until the first reaction.', true);
    case 'wind': return say(`It carries ${who(f.wind)}: ${pct(LAWS.tail)} more. The others ${pct(LAWS.head)} less.`);
    case 'names': return say(`The same move twice in a row does ${pct(LAWS.again)} less.`);
    case 'quiet': return say(`${who(f.silent) ? `${who(f.silent)} is silent. ` : ''}${who(f.last) ? `${who(f.last)} had the last word, and rests next round.` : `The last to act does ${pct(LAWS.word)} more.`}`);
    case 'duel': return f.rival && who(f.rival) ? say(`${who(f.rival)} is the opponent and takes the blow.`) : say('Whoever strikes first is the opponent.');
    case 'choir': return f.up.length > 1 ? say(`A singer stands: the Choir takes ${pct(LAWS.choir)} less.`, true) : say('No singers. Strike now!');
    case 'thorns': return say(`Light moves and tricks cost the striker ${Math.round(LAWS.thorn * 100)}% health.`);
    case 'store': return say(b.broken ? 'Broken: it takes triple damage!' : 'Its guard closes when your turn ends.');
    case 'toll': return b.broken === 2 ? say('Broken: no toll this round.') : f.focus >= 1 || f.paid ? say(`You can pay. He will hit ${pct(LAWS.paid)} softer.`) : say(`No focus to pay him: he hits ${pct(LAWS.owed)} harder.`, true);
    case 'bell': return say(b.intent && b.wards.length ? `It will answer in ${EL_NAME[b.wards[0]]}.` : 'It listens to your last strike.');
    case 'hand': { const h = f.held.map(who).filter(Boolean); return h.length ? say(`She holds ${h.join(' and ')}: safe, and ${LAWS.loose} extra focus to pull loose.`) : say('Her hand is empty. Strike now.'); }
    default: return say('');
  }
}

/** What the law does to this move on this target, as a label for the button. */
export function lawTag(f: Fight, h: Unit, i: number, t: Unit | null): { text: string; good: boolean } | null {
  const mv = f.moveOf(h, i), hits = mv.pow > 0 && !!t?.law, k = hits ? f.bent(h, t!, i) : 1, tag = (text: string, good = false): { text: string; good: boolean } => ({ text, good });
  switch (f.law) {
    case 'tides': return k < 1 ? tag('Flood') : null;
    case 'wind': return !hits ? null : k > 1 ? tag('Tailwind', true) : tag('Headwind');
    case 'names': return k < 1 ? tag('Burned') : null;
    case 'quiet': return k > 1 ? tag('Last word', true) : null;
    case 'choir': return k < 1 ? tag('Singer') : null;
    case 'regrow': return hits && !f.sealed && !f.preview(h, i, t!).react ? tag('Grows back') : null;
    case 'thorns': return hits && pricks(i) ? tag('Thorns') : null;
    case 'hand': return f.held.includes(h.uid) ? tag('Pull loose', true) : null;
    case 'toll': return t?.broken !== 2 && i !== 2 && f.focus >= mv.cost && f.focus - mv.cost < 1 ? tag('No toll') : null;
    default: return null;
  }
}
/** The mark on the card of a creature the law has singled out. */
export function lawMark(f: Fight, h: Unit): string | null {
  return f.mute(h) ? 'moon' : f.law === 'wind' && f.wind === h.uid ? 'wind' : f.law === 'duel' && f.rival === h.uid ? 'swords' : f.holds(h) ? 'hand' : null;
}
