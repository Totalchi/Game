import { LAND, type BuildId } from './data';
import { fresh, own, type Owned, type State } from './state';
import { goalAt } from './goals';
import { SIEGE_EVERY, spentInsight, winDeep, startDeep } from './actions';
import { calc } from './calc';
import { TALKS } from './tale';

/**
 * The full tutorial. Every chapter hands you a small, prepared game of Wren's to try things in: whatever you press
 * there really happens, and your own game waits untouched. A step lights up one thing and either tells you about it,
 * or waits until you have done it yourself.
 */
export type Scene = 'road' | 'creatures' | 'home' | 'skills' | 'deep' | 'sheet';
export interface Step {
  /** The screen it is on. `sheet` means whatever has just been opened. */
  on: Scene;
  /** What to light up, the first of these that can be seen. */
  at: string;
  title: string;
  text: string;
  /** Waits until this is true, or until something that matches can be seen. Without it, the step is only told. */
  do?: string | ((s: State, was: State) => boolean);
  /** What “Show me” presses, if that is not simply what is lit. */
  tap?: string;
  /** Something that would take hours in the real game, done in a moment. */
  set?: (s: State) => void;
}
export interface Chapter { id: string; name: string; icon: string; text: string; learned: string; build: (real: State, now: number) => State; steps: readonly Step[] }

const spend = (s: State): number => spentInsight(s);
const stars = (s: State): number => Object.values(s.owned).reduce((a, o) => a + o.star, 0);
/** A tidy game somewhere on the road, with your own settings, in which nobody interrupts. */
function lent(real: State, now: number, best: number, who: Record<string, Partial<Owned>>, team: string[], homes: [number, BuildId, number, string?][], more: Partial<State> = {}): State {
  const s = fresh(now);
  s.best = best;
  s.stars = Array.from({ length: best }, () => 7);
  s.opts = { ...real.opts, auto: false };
  s.set = { ...real.set };
  s.hand = [...real.hand];
  s.owned = Object.fromEntries(Object.keys(who).map((id) => [id, { ...own(), ...who[id] }]));
  s.team = team;
  s.base = s.base.map(() => null);
  for (const [i, b, lv, worker] of homes) s.base[i] = { b, lv, left: 0, worker: worker ?? null, bank: 0 };
  s.seen = ['copies', 'hard', 'where', 'full', 'quill', ...TALKS.map((t) => t.id)];
  // Everybody has been asked already, so nobody calls out in the middle of a lesson.
  s.folk = Object.fromEntries(['wren', 'rook', 'jory', 'bram', 'ilse', 'pim', 'quill', 'hale'].map((k) => [k, { n: 1, from: 1e6, on: true }]));
  s.lvl = 6; s.xp = 20; s.essence = 900; s.timber = 420; s.stone = 360; s.keys = 1;
  s.stats = { ...s.stats, wins: 60, perfects: 210, parries: 120, reactions: 90, breaks: 45, pulls: 14, sieges: 2, trips: 2, built: 12, bound: 2 };
  // Whoever can teach you something is there already, whatever the stage.
  s.homes = { wren: 1, rook: 2, pim: 2, jory: 1, bram: 1, quill: 1, ...(best >= 14 ? { ilse: 1 } : {}) };
  Object.assign(s, more);
  if (more.goal === undefined) { s.goal = 14; while (goalAt(s.goal).have(s) >= goalAt(s.goal).need) s.goal++; }
  return s;
}
const TRIO = { ashling: { lv: 16, path: 1, bond: 4 }, drippet: { lv: 13 }, thornhide: { lv: 12 } } as const;
const done = (s: State): void => { for (const p of s.base) if (p && p.left > 0) p.left = 0.2; };
/** The Moonwell and an empty place next to it. */
const WELL = 6, FREE = 10, HEARTH = LAND[0];

export const COURSE: readonly Chapter[] = [
  {
    id: 'road', name: 'The road', icon: 'map', text: 'Stars, the patrol chest, goals and Pim’s book', learned: 'You know your way around the road now. Stars, the chest, your goals. If you ever wonder what to do next, look at the bar on top.',
    build: (r, n) => lent(r, n, 8, TRIO, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 2], [WELL, 'well', 2]], {
      goal: 14, stars: [7, 7, 7, 3, 7, 7, 1, 1], patrol: 4 * 3600,
      bounties: [{ k: 'wins', need: 6, from: 54, pay: 'insight' }, { k: 'breaks', need: 7, from: 41, pay: 'goods' }, { k: 'parries', need: 9, from: 114, pay: 'essence' }],
    }),
    steps: [
      { on: 'road', at: '.region', title: 'Ten stages in every place', text: 'Every place on the road has ten stages. The fifth is an elite, the tenth is a boss. The first time you beat one of those, you get a charm.' },
      { on: 'road', at: '.stop[aria-label="Stage 4"]', title: 'A star is missing', text: 'The little stars under a stage show what you have won there. Stage four is missing one. Tap it.', do: '.stop.sel[aria-label="Stage 4"]' },
      { on: 'road', at: '.stagecard .goals3', title: 'Three stars', text: 'One for winning, one if nobody faints, and one if you are quick. Stars you come back for give insight, so going back is worth it.' },
      { on: 'road', at: '.stagecard .schead', title: 'How hard is it?', text: 'This tells you what to expect. I work it out from how well you really tap, so it’s an honest answer.' },
      { on: 'road', at: '.stagecard .fightbtn', title: 'Fighting again', text: 'A stage you have beaten yourself can be fought again, and then Auto may do it for you. That gathers essence, but it never earns stars.' },
      { on: 'road', at: '.extras .chest:not(.siege)', title: 'The patrol chest', text: 'Your creatures keep walking the road while you are away. What they find goes in here. Tap the chest.', do: (s, w) => s.patrol < w.patrol - 60 },
      { on: 'sheet', at: '.modal .loot', title: 'It fills by itself', text: 'Essence, timber and stone, even while you sleep. It stops when it is full, so have a look now and then.' },
      { on: 'road', at: '.goal', title: 'Your next goal', text: 'This bar always shows one thing to do. When it says Claim, the reward is yours. Tap it.', do: (s, w) => s.goal > w.goal },
      { on: 'road', at: '.aims .all', title: 'All your goals', text: 'The little flag opens the whole list. The number tells you how much is waiting there. Tap it.', do: '.modal .jobs' },
      { on: 'sheet', at: '.modal .job.done', title: 'Three small jobs', text: 'Bram always has three jobs for you, and none of them has a clock on it. One is finished. Tap it to get paid.', do: (s, w) => s.stats.bounties > w.stats.bounties },
      { on: 'sheet', at: '.modal .pages .page', title: 'Pim’s book', text: 'And this is for the long road. The pages fill up with what you do anyway. Every step gives keys, insight and a little strength, for good.' },
    ],
  },
  {
    id: 'team', name: 'Your creatures', icon: 'paw-print', text: 'Your team, levels, evolving, paths and moves', learned: 'Levels, shapes, paths and moves. That’s what makes a creature yours. Two people can have an Ashling and fight in two different ways.',
    build: (r, n) => lent(r, n, 12, { ashling: { lv: 13, bond: 4 }, drippet: { lv: 12 }, thornhide: { lv: 11 }, zephyrkin: { lv: 9 } }, ['ashling', 'drippet'], [[HEARTH, 'hearth', 3], [WELL, 'well', 3]], { essence: 5200 }),
    steps: [
      { on: 'creatures', at: '.team', title: 'Your team', text: 'Up to three creatures go into a fight together. Each has an element and a role. Different elements set each other off, so mix them.' },
      { on: 'creatures', at: '.row[data-id="thornhide"] .join', title: 'A free place', text: 'There is still room for one more. Add Thornhide to the team.', do: (s, w) => s.team.length > w.team.length },
      { on: 'creatures', at: '.row[data-id="ashling"] .buy', title: 'Levels', text: 'Essence buys levels. Tap this button, or keep your finger on it, until Ashling is level fifteen.', do: (s) => s.owned.ashling.lv >= 15 },
      { on: 'sheet', at: '.modal.evo .evos', title: 'It evolves', text: 'At level fifteen a creature takes a new shape, and at forty another one. Each time it gets a fifth stronger, and its talent grows too.' },
      { on: 'sheet', at: '.modal .pathpick', title: 'Choose a path', text: 'Now it can grow in one of two directions. Read both and tap the one you like. You can change your mind later, for some essence.', do: (s) => s.owned.ashling.path > 0 },
      { on: 'creatures', at: '.row[data-id="ashling"] .star', title: 'Its own page', text: 'There is a whole page behind every creature. Tap Details to open Ashling’s.', do: '.modal .starbox' },
      { on: 'sheet', at: '.modal .moveslist', title: 'What it is good at', text: 'First its talent, which always works. Then what its role builds up during a fight. And below that the path you have just chosen.' },
      { on: 'sheet', at: '.modal .mv .swap', title: 'Two of every move', text: 'Each move has a second version, which it learns as it grows. Tap to swap them. It’s free, so try things out.', do: (s, w) => s.owned.ashling.kit.join() !== w.owned.ashling.kit.join() },
      { on: 'sheet', at: '.modal .mv .learn', title: 'Still to come', text: 'A lock shows at which level the next one comes. A creature has eight moves in the end, and you take four of them along.' },
      { on: 'creatures', at: '.capnote', title: 'How high can it go?', text: 'The Hearth in your sanctuary decides that. Every Hearth level lets your creatures grow ten levels further.' },
    ],
  },
  {
    id: 'rift', name: 'The Rift', icon: 'key', text: 'Keys, chances, the promise and your wish', learned: 'Now you know how the Rift thinks. Open it when you have a key, make a wish, and don’t chase it. They come when they come.',
    build: (r, n) => lent(r, n, 12, { ...TRIO, zephyrkin: { lv: 9 }, wickmouse: { lv: 4 }, toastoad: { lv: 3 }, forgehog: { lv: 5 } }, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 3], [WELL, 'well', 3]], { keys: 2, pity: 31 }),
    steps: [
      { on: 'creatures', at: '.gate', title: 'One key, one creature', text: 'A key opens the Rift once. Goals, bosses, sieges and dice give you keys, and one comes by itself every few hours. They are never for sale.' },
      { on: 'creatures', at: '.gate .btn', title: 'Open it', text: 'You have two here. Tap Open one and see who comes.', do: (s, w) => s.stats.pulls > w.stats.pulls },
      { on: 'sheet', at: '.modal .pull.here', title: 'Somebody is here', text: 'It can be somebody new, or somebody you already have. The same one again is called a copy. That’s good news, and the next chapter tells you why.' },
      { on: 'creatures', at: '.gate .link', title: 'The chances', text: 'I don’t like secrets about luck. All the chances are written down. Tap here.', do: '.modal.oddsheet' },
      { on: 'sheet', at: '.modal.oddsheet .row', title: 'Rare, and very rare', text: 'Mythic is the rarest there is. You may play for weeks before you see one, and you will remember where you were.' },
      { on: 'sheet', at: '.modal.oddsheet .row ~ p', title: 'A promise', text: 'Within every eighty rifts you are sure to get a Legendary or better. And any creature at all can turn up Gilded: golden, and a tenth stronger.' },
      { on: 'creatures', at: '.dex .cell.unk', title: 'Your collection', text: 'There are sixty kinds, ten from every place. The dark ones are still out there. Tap this one.', do: '.modal .wishrow' },
      { on: 'sheet', at: '.modal .wishrow', title: 'Make a wish', text: 'Name the one you hope for. Whenever its rarity comes up, half of the time it will be that one. Go on, tap it.', do: (s, w) => !!s.wish && s.wish !== w.wish },
      { on: 'creatures', at: '.setprize', title: 'A full page', text: 'Find all ten from one place, and you get five keys. Your whole team also grows a little stronger, for good.' },
    ],
  },
  {
    id: 'stars', name: 'Copies and stars', icon: 'star', text: 'What it means to get the same creature twice', learned: 'Copies make stars, and stars are for good. So a creature you already have is never a disappointment.',
    // The third rift of a game always brings a copy for the team, see openRift.
    build: (r, n) => { const s = lent(r, n, 12, { ashling: { lv: 14, path: 1 }, drippet: { lv: 13 }, thornhide: { lv: 12 } }, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 3], [WELL, 'well', 3]], { keys: 1 }); s.stats.pulls = 2; return s; },
    steps: [
      { on: 'creatures', at: '.gate .btn', title: 'The same one again', text: 'Let’s see what happens when somebody comes a second time. Open the Rift.', do: (s, w) => s.stats.pulls > w.stats.pulls },
      { on: 'sheet', at: '.modal .pull.here', title: 'That is a copy', text: 'You already had this one. So you don’t get a second one to look after. You get a copy, and copies make the first one better.' },
      { on: 'creatures', at: '.row .cop.can', title: 'The counter', text: 'On every picture you see how many copies you have, and how many the next star needs. This one is complete, so it turns gold.' },
      { on: 'creatures', at: '.row .star.can', title: 'Star up', text: 'That is why this button now says Star up. Tap it.', do: '.modal .starbox' },
      { on: 'sheet', at: '.modal .starbox .btn', title: 'Its first star', text: 'There it is. Give it the star.', do: (s, w) => stars(s) > stars(w) },
      { on: 'sheet', at: '.modal .starbox', title: 'What a star does', text: 'Twelve percent more health and damage, for good. Its talent gets stronger as well, and it works harder in the sanctuary.' },
      { on: 'sheet', at: '.modal .starbox .row6', title: 'Six of them', text: 'Every star needs more copies than the last: one, two, four, seven, twelve, and then twenty. All six is something to be proud of.' },
      { on: 'creatures', at: '.gate', title: 'Where copies come from', text: 'From the Rift, and from strays you bring home from the road. If you want copies of one in particular, make a wish for it.' },
    ],
  },
  {
    id: 'charms', name: 'Charms', icon: 'tag', text: 'Where they come from, wearing them, improving them', learned: 'A charm on a shelf does nothing. Put them on, move them around, and let the forge make them better.',
    build: (r, n) => lent(r, n, 14, { ...TRIO, zephyrkin: { lv: 9 } }, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 4], [5, 'forge', 3], [13, 'quarry', 3]], { charms: { fang: { lv: 1, n: 1 }, bark: { lv: 1, n: 0 }, metronome: { lv: 1, n: 0 }, prism: { lv: 1, n: 0 } }, stone: 900 }),
    steps: [
      { on: 'creatures', at: '.charms', title: 'Your charms', text: 'Elites and bosses drop charms, and expeditions bring some home. These are yours. A charm does nothing until somebody wears it.' },
      { on: 'creatures', at: '.row[data-id="ashling"] .star', title: 'Who wears it?', text: 'You put charms on from a creature’s own page. Tap Details under Ashling’s name.', do: '.modal .wear' },
      { on: 'sheet', at: '.modal .wear .charm', title: 'An empty place', text: 'Its charm goes down here. Nothing in it yet. Tap the plus.', do: '.modal .charms.one' },
      { on: 'sheet', at: '.modal .charms.one', title: 'Choose one', text: 'Every charm does something different, and it says what. Tap the one you like. Changing is free, as often as you want.', do: (s) => s.owned.ashling.charms.length > 0 },
      { on: 'sheet', at: '.modal .wear .charm', title: 'And it works', text: 'From now on it counts in every fight. A creature wears one charm. Once your Ward Forge is level five, it wears two.' },
      { on: 'creatures', at: '.charms .charm', title: 'Charms can grow', text: 'You can make a charm better, too. Tap this one.', do: '.modal .bigcharm' },
      { on: 'sheet', at: '.modal .two .btn:not([data-go])', title: 'At the Ward Forge', text: 'It costs stone, and later on also spare copies of the same charm. It can’t go higher than your forge. Tap Improve.', do: (s, w) => Object.keys(s.charms).some((c) => s.charms[c].lv > w.charms[c].lv) },
      { on: 'creatures', at: '.charms', title: 'Too many of one?', text: 'When you have three spare ones of the same charm, take them to Rook, by the fire. Three go in, and one better charm comes out.' },
    ],
  },
  {
    id: 'bond', name: 'Bond, keepsakes and clothes', icon: 'heart', text: 'Memories, things from the old days, and looking good', learned: 'Strong is one thing. Knowing who you are travelling with is another. Do read those memories.',
    build: (r, n) => lent(r, n, 21, { ...TRIO, ashling: { lv: 18, path: 1, bond: 7 } }, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 4]], { old: ['bread', 'pier'], keep: ['peel'] }),
    steps: [
      { on: 'creatures', at: '.row[data-id="ashling"] .star', title: 'Ashling again', text: 'You fight side by side with these creatures, and that does something. Open Ashling’s page.', do: '.modal .bondbox' },
      { on: 'sheet', at: '.modal .bondbox', title: 'Bond', text: 'Every fight you win together brings you closer. After ten it tells you something it remembers. Then after forty, and after a hundred and twenty.' },
      { on: 'sheet', at: '.modal .bondbox .mems', title: 'Three memories', text: 'Each memory also makes it four percent stronger. But read them for what they say. A few of them are about me.' },
      { on: 'sheet', at: '.modal .wishrow', title: 'The wardrobe', text: 'Here it puts on something nice. Clothes are only for looking at, and never make anybody stronger. That’s a promise.' },
      { on: 'creatures', at: '.keeprow', title: 'Keepsakes', text: 'After a boss, something of the old days comes back to you. Live through it and you bring home a keepsake. Tap here.', do: '.modal.keeps' },
      { on: 'sheet', at: '.modal.keeps .keep', title: 'Another way to fight', text: 'A keepsake gives you something and asks for something back. You carry one, and much later two. Change them whenever you like.' },
    ],
  },
  {
    id: 'home', name: 'Building your sanctuary', icon: 'house', text: 'Collecting, building, neighbours and the Hearth', learned: 'Collect, build, mind the neighbours, and raise the Hearth whenever you can. A good home makes the road shorter.',
    build: (r, n) => { const s = lent(r, n, 12, TRIO, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 2], [WELL, 'well', 2], [5, 'garden', 1], [13, 'quarry', 1]], { timber: 1000, stone: 900 }); s.base[WELL]!.bank = 260; return s; },
    steps: [
      { on: 'home', at: '.yardbox', title: 'Your sanctuary', text: 'This is home. Everything you build here helps you on the road, and most of it goes on working while you are away.' },
      { on: 'home', at: `.mark[data-i="${WELL}"]`, title: 'Collecting', text: 'The Moonwell draws up essence, day and night. Tap it, and what is in there is yours.', do: (s, w) => s.base[WELL]!.bank < w.base[WELL]!.bank - 100 },
      { on: 'home', at: '.plotcard .links', title: 'Good neighbours', text: 'What stands next to what matters. Good neighbours help each other, and bad ones get in the way. Green helps, red does not.' },
      { on: 'home', at: `.mark[data-i="${FREE}"]`, title: 'An empty place', text: 'Now we build something. Tap this empty ground, right next to the Moonwell.', do: '.plotcard .opt[data-b="grove"]' },
      { on: 'home', at: '.plotcard .opt[data-b="grove"]', title: 'A Timber Grove', text: 'You can see what it costs, and what these neighbours do for it. It likes water. Tap it to start building.', do: (s) => !!s.base[FREE] },
      { on: 'home', at: '.plotcard .opt', title: 'Building takes time', text: 'It goes on while you are away, and every fight you win makes it go faster. You have one builder, and from Hearth level four you have two.' },
      { on: 'home', at: `.mark[data-i="${HEARTH}"]`, title: 'The Hearth', text: 'I turned the clock, so the grove is ready. Now the heart of it all. Tap the Hearth.', do: '.plotcard[data-b="hearth"] .nextlv', set: done },
      { on: 'home', at: '.plotcard[data-b="hearth"] .nextlv', title: 'Raise it first', text: 'The Hearth decides how far everything can grow: creatures, buildings, and the land itself. So whenever you can, raise it. Tap the button.', do: (s) => s.base[HEARTH]!.left > 0 },
      { on: 'home', at: '.home .chipline', title: 'Builders and stores', text: 'Here you see who is free, and how much your stores can hold. When they are full, nothing more goes in. A Storehouse makes them bigger.' },
      { on: 'home', at: '.plotcard .link', title: 'Changed your mind?', text: 'You can move every building, whenever you like, for free. So you can’t really do it wrong.' },
    ],
  },
  {
    id: 'work', name: 'Work and expeditions', icon: 'footprints', text: 'Jobs for creatures that stay at home', learned: 'Nobody has to sit around. Whoever isn’t on your team can work, or go and see the world for you.',
    build: (r, n) => lent(r, n, 14, { ...TRIO, otterby: { lv: 8 }, sporeling: { lv: 7 }, kilnback: { lv: 9 }, zephyrkin: { lv: 9 } }, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 3], [5, 'garden', 2], [FREE, 'grove', 3, 'sporeling'], [13, 'quarry', 2], [14, 'tower', 1]]),
    steps: [
      { on: 'home', at: `.mark[data-i="${WELL}"]`, title: 'Hands to spare', text: 'Creatures that are not on your team can help out here. Tap the Moonwell.', do: '.plotcard .worker' },
      { on: 'home', at: '.plotcard .worker', title: 'Who fits here?', text: 'Every building likes one element best. The sign on the right tells you which. For the Moonwell that’s Tide. Tap it.', do: '.modal .choose' },
      { on: 'sheet', at: '.modal .choose button', title: 'Put it to work', text: 'Whoever does this best stands first. Rarity and stars help as well. Tap the first one.', do: (s) => !!s.base[WELL]!.worker },
      { on: 'home', at: '.plotcard .worker', title: 'More every hour', text: 'That much extra, for as long as it stays. If you need it on your team, just call it back.' },
      { on: 'home', at: '.tripbox .btn.wide', title: 'Expeditions', text: 'With a Watchtower you can send somebody out into the world. Tap here.', do: '.modal .qty.big' },
      { on: 'sheet', at: '.modal .qty.big', title: 'Short or long', text: 'Half an hour, two hours, or eight. Longer journeys can bring back keys and charms. What else they find depends on their element.' },
      { on: 'sheet', at: '.modal .two .btn:not([data-go])', title: 'Off it goes', text: 'Send it. It doesn’t cost anything, and nothing can happen to it.', do: (s) => s.trips.length > 0 },
      { on: 'home', at: '.tripbox .opt .btn', title: 'Back already?', text: 'I turned the clock again. Welcome it home, and see what it found.', set: (s) => { for (const t of s.trips) t.left = 0; }, do: (s, w) => s.stats.trips > w.stats.trips },
      { on: 'home', at: '.yardbox', title: 'Sieges', text: 'A home like this gets noticed. From stage ten on there are Wraiths at the gate every six hours. The Watchtower helps you fight them off.' },
    ],
  },
  {
    id: 'folk', name: 'The people by the fire', icon: 'users', text: 'What everybody does for you, favours and hearts', learned: 'They all lost something, and they all help. Walk past now and then. Somebody always has something to say.',
    build: (r, n) => lent(r, n, 17, TRIO, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 3], [5, 'garden', 2], [FREE, 'grove', 3], [13, 'quarry', 2]], { folk: { wren: { n: 1, from: 80, on: true }, rook: { n: 1, from: 30, on: true }, jory: { n: 1, from: 0, on: false }, bram: { n: 1, from: 1, on: true }, ilse: { n: 1, from: 0, on: false }, pim: { n: 0, from: 0, on: true }, quill: { n: 0, from: 2, on: true } }, timber: 3000, stone: 2400 }),
    steps: [
      { on: 'home', at: '.byfire .bar', title: 'Why are they here?', text: 'Good question. Everybody by the fire does something for you. Under each name it says what.' },
      { on: 'home', at: '.person1[data-who="rook"]', title: 'Go and see Rook', text: 'Rook is our smith. Tap here, or tap the little figure by the fire. That works too.', do: '.modal.person' },
      { on: 'sheet', at: '.modal .favour', title: 'Favours and hearts', text: 'People ask you for a favour. Do it, and you get a heart. Every heart makes their help better, for good. Four is the most.' },
      { on: 'home', at: '.person1[data-who="ilse"]', title: 'And this is Ilse', text: 'She knows every plant there is, and she makes something warm of them. Go and say hello.', do: '.modal.person .offers' },
      { on: 'sheet', at: '.modal .offers', title: 'A strong drink', text: 'Good before a hard fight. It costs timber and lasts for a number of fights, one drink at a time. Choose one.', do: (s) => !!s.brew },
      { on: 'home', at: '.person1[data-who="pim"]', title: 'Pim looks after somebody', text: 'Choose a creature for Pim. It grows closer to you with every fight you win, even when it stays at home.' },
      { on: 'home', at: '.person1[data-who="quill"]', title: 'Quill has a cart', text: 'Keys, charms, pages of a book. You pay with what you find on the road, never with money. What’s on the cart changes.' },
      { on: 'home', at: '.person1[data-who="jory"]', title: 'Jory has dice', text: 'You earn a game by winning fights. You throw for prizes, and you never pay for it.' },
      { on: 'home', at: '.abodes [data-home="jory"]', title: 'Jory sleeps in a tent', text: 'Everybody starts like that. But nobody tells you much in a tent. Tap it.', do: '.modal.abode' },
      { on: 'sheet', at: '.modal .btn:not([data-go])', title: 'A door of their own', text: 'This costs timber and stone, and it doesn’t keep your builders busy. A better home opens the next favour. Go on, build it.', do: (s) => !!s.raise },
      { on: 'home', at: '.person1[data-who="wren"]', title: 'And then there’s me', text: 'If you don’t know whom to take along, ask. I’ll pick a team for your next fight. When a name lights up, that person wants to talk.' },
    ],
  },
  {
    id: 'skills', name: 'Insight and skills', icon: 'sparkles', text: 'Four branches, keystones and starting over', learned: 'Spend your insight. It does nothing in your pocket, and you can always take it all back.',
    build: (r, n) => lent(r, n, 16, TRIO, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 4]], { lvl: 14, insight: 34, tree: { f1: 6, f2: 3, f4: 2 } }),
    steps: [
      { on: 'skills', at: '.insight', title: 'Insight', text: 'This buys skills. It comes from Warden levels, extra stars, goals and favours. Skills count for all your creatures, always.' },
      { on: 'skills', at: '.branches', title: 'Four branches', text: 'Fury is for hitting, Rhythm for timing and staying alive, Haven for your sanctuary, and Fate for finding things. Tap Rhythm.', tap: '.branches [data-w="tide"]', do: '.branches .sel[data-w="tide"]' },
      { on: 'skills', at: '.map', title: 'How it grows', text: 'You start at the top. Three ranks of one skill open the ones below it. The ring around a skill shows how far you are.' },
      { on: 'skills', at: '.nodecard', title: 'Learn something', text: 'Here it says what a skill does, now and after the next rank. Tap Learn, or keep your finger on it.', do: (s, w) => spend(s) >= spend(w) + 3 },
      { on: 'skills', at: '.map .node.stone', title: 'Keystones', text: 'These don’t change a number, they change a rule. They come in pairs, and you can only have one of the two. Read them both first.' },
      { on: 'skills', at: '.map .node[data-id="k9"]', title: 'And one without an end', text: 'The last one of every branch has no limit. So there will always be something left to learn.' },
      { on: 'skills', at: '.skills .link', title: 'Starting over', text: 'This gives you all your insight back, for free, as often as you like. So try things. You can’t spoil anything.' },
    ],
  },
  {
    id: 'deep', name: 'The Descent', icon: 'arrow-down-to-line', text: 'Floors, wounds, gifts and coming back', learned: 'Block well, choose your gifts, and go home on time. Or don’t. You keep what you found either way.',
    build: (r, n) => lent(r, n, 16, TRIO, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 4], [5, 'loom', 2], [13, 'garden', 2]], { deep: 2 }),
    steps: [
      { on: 'deep', at: '.well', title: 'A long way down', text: 'The Rift Loom in your sanctuary opens this. Floor after floor, and each one a little harder. How deep you go is up to you.' },
      { on: 'deep', at: '.deep .btn.wide', title: 'Going down', text: 'Your team stays the same until you come back up, so choose it well before you go. Tap Go down.', do: (s) => !!s.run },
      { on: 'deep', at: '.deep .foes', title: 'Who is there?', text: 'You always see who is waiting before you begin. Every fifth floor has an elite, and every tenth has something bigger.' },
      { on: 'deep', at: '.deep .team', title: 'Wounds stay', text: 'This is what makes it hard. After a fight your team only heals a little. Down here, a good block is worth more than a big hit.' },
      { on: 'deep', at: '.deep .offer3', title: 'Choose a gift', text: 'Let’s say you won that one. After every floor you choose one of three gifts. They add up, and last until you come back up. Tap one.', set: (s) => { if (s.run && !s.run.offer.length) { const f = startDeep(s, calc(s)); f.phase = 'won'; winDeep(s, f); } }, do: (s) => !!s.run && s.run.boons.length > 0 },
      { on: 'deep', at: '.deep .cash', title: 'Coming back', text: 'New depths give keys and insight. You keep everything, even if you fall. And you can stop whenever you want. Tap Return.', set: (s) => { if (s.run) s.run.floor = Math.max(s.run.floor, 6); }, do: (s) => !s.run },
      { on: 'sheet', at: '.modal .loot', title: 'And again tomorrow', text: 'Your record stays, but the next journey starts at the first floor again. By then you will be stronger, and you will want to see more.' },
    ],
  },
  {
    id: 'later', name: 'What the road still brings', icon: 'telescope', text: 'Strays, splits, rules, sieges, dice and the Long Watch', learned: 'That’s everything I know. The rest you find out by walking. Go on. The road is waiting.',
    build: (r, n) => lent(r, n, 23, { ...TRIO, ashling: { lv: 24, path: 1, bond: 6 }, drippet: { lv: 23, path: 1 }, thornhide: { lv: 23, path: 1 } }, ['ashling', 'drippet', 'thornhide'], [[HEARTH, 'hearth', 4], [WELL, 'well', 4], [5, 'garden', 4], [14, 'tower', 3]], { strays: [{ st: 22, sp: 'waxwane', shiny: false }], fork: { a: 'wraith', b: 'shrine', seed: 5, pick: -1 }, siege: SIEGE_EVERY, dice: { left: 2, n: 3, on: false, pts: 0, out: 0, last: [], v: 2 }, old: ['bread', 'pier'] }),
    steps: [
      { on: 'road', at: '.chest.straybtn, .stop .paw', title: 'Strays', text: 'Some Wraiths still have their colour. Break one, and a Bind button appears. Hit the three rings well enough and it comes home with you.' },
      { on: 'road', at: '.forkbox, .chest.post', title: 'The road splits', text: 'Now and then you may choose between two ways: a wounded creature, a trader, a riddle, a shrine. You see what’s there, and you can only take one.' },
      { on: 'road', at: '.stagecard .rules, .stagecard .sbody', title: 'A rule of its own', text: 'From the fourth stage on, every stage has a rule of its own. Tap it to read what it means. And if you want a quiet day, choose Calm there.' },
      { on: 'road', at: '.chest.siege', title: 'A siege', text: 'When this lights up, there are Wraiths at your gate. Fight them off for keys and goods, and your builders hurry along as well.' },
      { on: 'road', at: '.dicebtn', title: 'Jory’s dice', text: 'Throw as often as you dare. Stop in time and the prize is yours. If the lanterns go out, you only lose what was in the pot.' },
      { on: 'road', at: '.chest.watch', title: 'The Long Watch', text: 'A new challenge every week, the same for everybody, with borrowed creatures. What you own doesn’t count there. Only how you play.' },
      { on: 'road', at: '.talebtn', title: 'The book', text: 'The whole story is in here, and I can read it to you. The old days are in it too, and those you can live through yourself.' },
      { on: 'road', at: '.region', title: 'And when you are through?', text: 'There are six places. After the last one the road goes on into a second night, with other bosses and the rest of the story.' },
    ],
  },
];
export const CHAPTER_OF: Record<string, Chapter> = Object.fromEntries(COURSE.map((x) => [x.id, x]));
/** Once, for the whole course. A thank you, not a reason. */
export const COURSE_PRIZE = { keys: 1, insight: 5 } as const;
const key = (id: string): string => `k_${id}`;
export const studied = (s: State, id: string): boolean => s.seen.includes(key(id));
export const chapters = (s: State): number => COURSE.filter((x) => studied(s, x.id)).length;
export const nextChapter = (s: State): Chapter | null => COURSE.find((x) => !studied(s, x.id)) ?? null;
/** Remembers a finished chapter. True the one time that it completes the course. */
export function study(s: State, id: string): boolean {
  if (!CHAPTER_OF[id] || studied(s, id)) return false;
  s.seen.push(key(id));
  if (nextChapter(s)) return false;
  s.keys += COURSE_PRIZE.keys;
  s.insight += COURSE_PRIZE.insight;
  return true;
}
/** Whether somebody should still hear that the course exists. */
export const newCourse = (s: State): boolean => s.best >= 1 && !s.seen.includes('full');
