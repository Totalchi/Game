# Game design

## The idea

Three decisions feed each other:

1. **Which move, on whom.** Marks, reactions, guard and visible intentions make every turn a small puzzle.
2. **When you tap.** The flick from the first version, now one ring at a time, on attack and on defence.
3. **What you build, and where.** The sanctuary decides which team and which style work best.

## Fights

| Rule | Effect |
| --- | --- |
| Focus | One per creature each round. Moves cost 1 or 2. Two unused focus carry over. |
| Attack timing | Miss ×1, Good ×1.2, Perfect ×1.5. |
| Ward timing | Miss takes everything, Good half, Perfect nothing plus a counter, 1 focus and 1 guard. |
| Guard | Only feared elements, reactions and Perfect wards remove it. At 0 the Wraith is Broken: it loses its turn and takes 50% more. |
| Marks | Each hit leaves its element. A second element sets off one of seven reactions. |
| Intentions | Always shown before you choose, with element, target and damage. |
| Holding back | A creature that does not act takes 40% less damage. |
| Ultimate | From level 5, when its spirit bar is full. Costs no focus. |

### Why the same move never works for long

Four rules push against repetition. `tests/fight.test.ts` covers them under "variety".

| Rule | Effect |
| --- | --- |
| Building up | Strikers and Menders build with light moves, Guardians by being attacked, Casters through reactions. The next heavy move (or heal, or attack) spends it, up to three steps. |
| Tricks | Every creature has a fourth move that solves a problem: strip a trait, cancel an action, explode burns, give an extra turn. It rests for three rounds. |
| Traits | Plated, Nimble, Volatile, Spiked, Veiled, Vengeful and Leader each need a different answer. New ones join per region. Breaking a Wraith switches its trait off. |
| Patience | From round 15 the Wraiths grow 12% stronger every round, so waiting is not a plan. |

Bosses start with one trait and take on another at half health.

Bosses have one trick each: rage, shifting weaknesses, false signals, summoning. The tip on the map names it.

Stages give up to three stars: win, nobody faints, within a number of rounds.

### Strays: catching Wraiths

A few Wraiths still have their colour. After about 8 wins one is seen near a stage you cleared; at most three wait at once and they never expire. A stray cannot fall. Break it or wear it out, then bind it with three rings: Perfect gives 2 points, Good 1.

| Rarity | Points needed |
|---|---|
| Common, Rare, Epic, Legendary, Mythic | 2, 3, 4, 5, 6 (one less when it is exhausted) |

Two tries per fight. A stray that slips away waits at the same stage. Bound strays count as copies, like rift creatures.

### Growing

- Every slot has a second move, learned at level 10 (light), 20 (heavy), 30 (trick) and 50 (ultimate). The player picks one per slot.
- At level 15 a creature takes one of two paths for its role; level 40 doubles it. The first choice is free. The second path has its own colours.
- Each skill branch ends in two keystones that change a rule. You can have one of each pair; a reset is free.

## Story and people

People gather around the campfire at the bottom of the sanctuary. A yellow mark means someone has something new to say. All of it lives in `src/core/tale.ts`.

| Who | Arrives | What they do |
|---|---|---|
| Wren | Stage 1, until stage 30 | Teaches. Afterwards the journal is on the bench |
| Rook | Stage 6 | Recasts three spare charm copies into one of the next rarity |
| Bram | Stage 8 | Hands out three short tasks |
| Pim | First stray, or stage 12 | Looks after one creature, so it grows closer without fighting |
| Quill | First trader met, or stage 16 | Sells for essence, timber and stone. Never for money |
| Ilse | Stage 14 | Brews something for 10 fights, paid in timber |
| Sister Hale | Stage 20 | Tells the story again |
| Mourne, or a lantern | After the ending | Depends on the choice at stage 60 |

- After a defeat someone at the fire says something. The first defeats also open new talks.
- Every creature has three memories, at 10, 40 and 120 wins together. Each gives 1 insight, 4% damage and 4% health.
- At stage 60 the player chooses once: hold the Knell together (+8% health, Mourne comes home) or let it rest (+8% damage, Mourne leaves and writes).

## Goals and rewards

The flag next to the main goal opens everything side by side. All of it lives in `src/core/book.ts`.

- **Now**: three tasks from Bram (from stage 8). Always three different ones, without a clock. They pay essence, goods, insight or a key in turn.
- **Next**: the one main goal.
- **One day**: Pim’s book. Ten tracks with five steps each. Every step gives rift keys, insight and a small permanent bonus.
- Every boss leaves a trophy on a plinth above the plots, with a small bonus. Winning at the same place in the second night gilds and doubles it.

## Where the road splits

After first wins at steps 2, 4, 6 and 9 of a region (from stage 6), and later once per 12 repeat wins, the road splits into two pictures. You take one. It never runs out and never blocks the road. Data in `src/core/ways.ts`, rules in `src/core/roadside.ts`.

| Way | Choice |
|---|---|
| Something in the ditch | Pay timber to help a wounded Wraith, which then waits as a stray, or take its light for essence |
| A cart with bells | Quill sells four wares. Quill then also joins the campfire, with new goods every 12 wins |
| A door without a house | Which element beats this one? Right: a charm and 1 insight. Wrong: some essence |
| The dangerous shortcut | A very hard fight for a rift key and a charm. Trying again is free |
| An old shrine | One of three blessings with a drawback, for 12 fights |
| A stranger’s fire | Eight meetings with two answers each |

## Sanctuary

Twenty plots that open with the Hearth. The Hearth also sets the highest level for creatures and buildings.

- **Neighbours:** buildings help or hinder the ones next to them. Moving is free, so trying things costs nothing.
- **Workers:** creatures that are not on the team can work. A matching element works best.
- **Effect on fights:** damage, health, elements, flasks, charms, siege support and the Descent all come from buildings.
- **Fights speed up building:** each win takes 45 seconds per Hearth level off the work.
- **Sieges:** every six hours, from stage 10. The Watchtower helps.
- **Expeditions:** creatures travel for hours and bring back goods, keys and charms.

## Long-term

- 60 story stages in six regions, then the same road at night, without end.
- The Descent: floors without end, one gift out of three after each floor, wounds stay.
- 18 creatures in five rarities, stars from copies, Gilded colours.
- 16 charms, 36 skills, 45 goals followed by endless ones.

Simulated players (three sessions of 20 minutes a day) beat the first boss in 7 to 22 minutes of play and finish the story after 14 to 25 days.

## Promises

- Rift odds are shown in the game. Legendary or better is guaranteed within a fixed number of rifts.
- Keys are never sold. Anything sold later is cosmetic.
- No energy, no lost progress after a defeat, no punishment for staying away.

## Structure

| Path | Contents |
| --- | --- |
| `src/core/data.ts` | All content and numbers |
| `src/core/fight.ts` | Rules of a fight, enemy waves, Auto |
| `src/core/calc.ts` | Derived numbers |
| `src/core/actions.ts` | Everything a player can do, time passing |
| `src/core/state.ts` | Save format, checks, migration |
| `src/core/goals.ts` | The goal bar |
| `src/ui/battle.ts`, `scene.ts`, `timing.ts` | Battle flow, drawing, rings |
| `src/ui/yard.ts`, `home.ts` | Sanctuary drawing and actions |
| `src/ui/road.ts`, `panels.ts`, `app.ts` | Map, other tabs, frame |
| `tests/sim.ts` | Simulated players used to balance the game |

`src/core` knows nothing about the screen, so rules can be tested without a browser. Saves are rebuilt field by field, because a pasted save code can contain anything.
