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
