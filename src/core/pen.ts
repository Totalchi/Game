import type { Who } from './data';
import type { TwistId } from './hard';
import { better, type Card, type Letter, type Mark, type Post } from './letters';

/**
 * Six people at home also write, once each. So a duel does not need a friend who plays, and every rule turns up once with
 * somebody who knows why. They are written, not spoken: a letter has the voice you give it.
 */
export interface Pen { id: string; who: Who; at: number; seed: number; rule: TwistId; team: string[]; mark: Mark; lines: string[]; after: string }
export const PENS: readonly Pen[] = [
  { id: 'rook', who: 'rook', at: 10, seed: 701, rule: 'third', team: ['toastoad', 'forgehog', 'flueling'], mark: { rounds: 6, up: 3, hp: 40 },
    lines: ['Wren says you’re getting good. Wren says that about soup.', 'So I’ve picked three that hold their shape. There’s a bell in it. Don’t be under it.', 'And I’ve signed this on the outside. That’s not an accident.'],
    after: 'Hm. Your left is still bent. The rest will do.' },
  { id: 'pim', who: 'pim', at: 15, seed: 1803, rule: 'kin', team: ['acorling', 'otterby', 'fleecloud'], mark: { rounds: 5, up: 3, hp: 60 },
    lines: ['THIS IS A REAL LETTER. I asked who wanted to fight, and these three put up a paw.', 'They don’t like it when one of them has to lie down alone. So they don’t.', 'You can win. But you have to say sorry AFTERWARDS.'],
    after: 'They say it was a very good one. I gave everybody a plaster. There’s one in here for you too.' },
  { id: 'jory', who: 'jory', at: 20, seed: 1202, rule: 'feint', team: ['wickmouse', 'jitterbug', 'squibble'], mark: { rounds: 5, up: 3, hp: 75 },
    lines: ['Seven to two that you fall for it. I don’t bet, so that’s only a number.', 'One of the rings is lying to you. It isn’t personal. It’s a ring.'],
    after: 'I had you down for a loss. That was the joke. No, I’m glad. That part wasn’t the joke.' },
  { id: 'ilse', who: 'ilse', at: 26, seed: 2604, rule: 'mend', team: ['hivebear', 'waxwane', 'rimehare'], mark: { rounds: 5, up: 3, hp: 70 },
    lines: ['You run from one to the next, love, and leave them all half done.', 'Mine get better when you look away. Most things do. So don’t look away.'],
    after: 'That’s how you do it. Now sit down before you fall down.' },
  { id: 'wren', who: 'wren', at: 36, seed: 3605, rule: 'air', team: ['galewisp', 'stillheron', 'ashling'], mark: { rounds: 7, up: 3, hp: 50 },
    lines: ['If you’re reading this, I’ve finally hidden something well.', 'These three are slow, like me. You don’t beat slow by hurrying. Let somebody sit down for a round. Nobody has to earn it.', 'My best is at the bottom. I’m not telling you how many tries that was.'],
    after: 'On the back it says: Told you. There’s soup.' },
  { id: 'hale', who: 'hale', at: 48, seed: 4806, rule: 'echo', team: ['galehound', 'vaneling', 'coilback'], mark: { rounds: 4, up: 2, hp: 60 },
    lines: ['You will see two signs above every blow. Read both of them.', 'I once read only the first, and was very sure of myself. I would like you to do better than that.'],
    after: 'That was precise. I have told nobody that I said so.' },
];
export const PEN_IDS: readonly string[] = PENS.map((x) => x.id);
/** Once for a win, whatever the result, and once for doing better than the one who wrote. */
export const PEN_PAY = { keys: 1, insight: 3 };
export const cardsOf = (p: Pen): Card[] => p.team.map((sp) => ({ sp, skin: 'own' as const }));
export const letterOf = (p: Pen): Letter => ({ seed: p.seed, rule: p.rule, team: cardsOf(p), name: '', mark: p.mark, answer: null });
export const pensHere = (best: number): Pen[] => PENS.filter((p) => best >= p.at);
export const unread = (post: Post, best: number): Pen[] => pensHere(best).filter((p) => !post.folk[p.id]);
/** Books a win. What it pays is paid once. */
export function answerPen(s: { post: Post; keys: number; insight: number }, p: Pen, m: Mark): { best: boolean; keys: number; insight: number } {
  const had = s.post.folk[p.id], best = !had || better(m, had) > 0, out = { best, keys: had ? 0 : PEN_PAY.keys, insight: better(m, p.mark) > 0 && !(had && better(had, p.mark) > 0) ? PEN_PAY.insight : 0 };
  if (best) s.post.folk[p.id] = m;
  s.keys += out.keys; s.insight += out.insight;
  return out;
}
