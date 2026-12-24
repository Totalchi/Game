# Research: what makes a fight worth thinking about

December 2026. Question: what can be better, above all in the fights, without ever letting money buy power?

This page says what was measured, what others found, what was changed because of it, and what is still unknown. The tools are in the repository (`tests/lab.ts`, `tests/sim.ts`), so every number can be checked and beaten.

## In short

| | Before | After |
| --- | --- | --- |
| What thinking is worth over the Auto button (strength saved) | 2% ± 3 | 12% ± 5 |
| Distance between random choices and careful ones, in levels | about 3 | about 5 |
| Rounds in a fight | 13.5 to 15.8 | 11.7 to 12.9 |
| Part of a creature's strength that its rarity does not explain (root mean square) | 6.8% | 2.7% |
| Main story, one hour a day (four simulated players) | day 9 to 14 | day 10 to 11 |

Always taking the biggest number on the buttons now costs about 5% more strength than Auto, and about 21% more than careful play in the middle of the game.

Timing is still worth more than thinking. That is the character of this game and it stays, but it is now a choice: relaxed timing is one switch away.

## Method

**One currency.** For each kind of simulated player, a staircase finds how strong a team must be to win half of its fights. Someone who needs 0.88 does with 88% of the strength what the reference does with 100%. One level is worth 7.5%. The reference is the Auto button with ordinary timing (40% Perfect, 45% Good, 15% miss).

**Players with something missing.** Taking away one ability at a time shows what it is worth. This is restricted play, after [Jaffe and others](https://ojs.aaai.org/index.php/AIIDE/article/view/12513); using weaker and stronger artificial players to look at a design follows [Zook and others](https://faculty.cc.gatech.edu/~riedl/pubs/zook-fdg15.pdf).

- *One button*: always the light move on the first Wraith.
- *Random*: any allowed move.
- *Auto*: `autoPick`, a sensible but uninspired player.
- *Planner*: plays every option to the end of the fight in its head, several times, and takes the best.

**Sixty creatures.** About 5,000 random teams of three in three phases of the game, then a regression on who was in them. The corrections were fitted on those teams and checked on 2,600 others.

**Whole careers.** `tests/sim.ts` plays weeks of the full game, so a change in the fights cannot quietly change the length of the grind.

## What was wrong

A player had said it before the numbers did: "I usually still do the same attack."

| Strength needed (Auto = 1.00), middle of the game | |
| --- | --- |
| Never hits a ring | 2.04 |
| New player's timing | 1.42 |
| One button | 1.54 |
| Random choices | 1.23 |
| Planner | 0.96 |

1. **Choices hardly mattered.** Careful play saved 2 to 4%, less than one level. Ordinary against new timing is worth five levels.
2. **Defence was all reflex.** Always missing wards costs 81% more strength; always missing your own strikes only 14%. And nothing you chose changed a blow.
3. **Three parts were decoration.** Without tricks: 0 to 7% harder. Without healing and shields: 2 to 3%. Without any Wraith traits: 0 to 4% easier.
4. **The collection was crooked.** The Common Turnipup beat 10 of the 12 Epics, the Rare that helps others act again was the weakest of all sixty, and Hollow creatures were good against everything.

## What others found

- *Clair Obscur: Expedition 33* has the same tension. Players report that parrying [decides too much](https://steamcommunity.com/app/1903340/discussions/0/592895445665149150), yet it [can be finished without a single parry or dodge](https://www.gamesradar.com/games/rpg/clair-obscur-expedition-33-player-proves-you-can-finish-the-entire-rpg-without-dodging-or-parrying-anything-so-dont-worry-about-your-reflexes-this-is-not-elden-ring). Reflexes may be the best road, but should not be the only one.
- *Slay the Spire* was balanced [with data on what is picked and what wins](https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder), not by feeling. There are no players to measure here yet, so simulated ones stand in.
- Chance [before a decision feels fairer than chance after it](https://keithburgun.net/three-types-of-bad-randomness-and-one-good-one/). So every blow is announced, and the forecast is exact to within the 6% spread of a hit.
- Feeling capable and feeling free to choose [predict enjoyment and coming back](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf). That theory is used loosely in games research, as [a critical review](https://arxiv.org/html/2405.12639v1) shows, so it guides here and proves nothing.
- Lively effects help most [when success is clear and graded; too much of them makes people feel less capable](https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d).
- Precise timing should be [optional or adjustable](https://gameaccessibilityguidelines.com/?p=3196), says the accessibility guideline, and [Microsoft's](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116) agrees.

## What changed

**1. Whoever waits steps in front.** A creature that does not act takes the single blows meant for the others, at 45%. Two that wait share the work. Every round now asks: three light moves, or one heavy move, one light one and somebody at the front?

**2. Who takes the blow matters.** A blow of your own element does half, the element that beats you 30% more. So the best creature to hold back changes with every Wraith.

**3. More contrast.**

| | Before | After |
| --- | --- | --- |
| Hitting a weakness | ×1.3 | ×1.5 |
| Hitting your own element | ×0.7 | ×0.5 |
| What Plated, Nimble and Veiled let through | 50% | 33% |
| Hitting a Broken Wraith | ×1.5 | ×2 |
| Healing, shields | ×1 | ×1.5, ×1.6 |
| Wraiths' health, attack | ×1 | ×0.8, ×1.55 |

**4. See it before you do it.** The part of a health bar that is at stake blinks, and turns red when it is fatal. A shield marks who stands in front. A line of text says who takes the blow and why. Moves warn with a red "Resists" or "Same element".

**5. A defeat that teaches.** Instead of one fixed sentence, the game looks at the fight that was lost and names the one thing that would have helped most: missed wards, resisted strikes, ignored weaknesses, nobody in front, or simply too few levels.

**6. Relaxed timing.** Rings 30% slower, 70% more room. No penalty and no label.

**7. Fair creatures.** Hollow still cracks every guard but no longer does extra damage. Six passives were changed and each creature got a small correction to its health and attack (`TUNE` in `data.ts`), so that rarity means what it says and every Common stays worth using.

## What was tried and thrown away

- **A chain bonus** for hitting the same Wraith with several creatures in a row, and **spending spare focus** to make one move stronger. Both sound good. Measured over about 500 to 800 decisions each, they did not make a good decision worth more than a random one than it already was. More rules for nothing.
- **Weaker Perfect wards.** Taking away the focus and part of the counter did not narrow the gap between good and bad timing, it only took away the nicest moment of the game.
- **Even more contrast** (×1.6, ×0.4, ×2.2, stronger reactions): no better than the version above, so the simpler numbers won.
- **Fitting the creatures on one phase.** The first corrections came from the middle of the game only, and made Storm creatures far too strong early and late. Which element is good depends on the region, and should.

## A law for every boss

The first version of this page ended with a wish: bosses that ask a question. They had one of four tricks, and most of the fight was the same as any other. Now each of the thirteen has a law of its own. [GAME_DESIGN.md](GAME_DESIGN.md) lists them; this is what they do.

**What others say** (read as search summaries, the pages themselves could not be opened):

- The bosses of *Slay the Spire* each [punish one habit](https://itch.io/post/16289604), so that no single way of playing beats all of them. That became the starting point: one habit per boss.
- A boss with [two states you can read](https://gamedeveloper.com/design/creating-cool-boss-fights) gives a rhythm of holding back and letting go. The flood, the toll and the Broken Thunder work that way.
- Bosses should [stand apart from each other and fit their place](https://www.gamedeveloper.com/design/die-die-die-boss-battle-design-in-i-death-s-gambit-i-).
- Players call a special rule [a gimmick when it throws away what the game taught them](https://rpghq.org/forums/viewtopic.php?p=293332). So every law works through things that already exist: focus, reactions, waiting, guard, elements.
- *Slay the Spire 2* [took out a boss](https://www.gamesradar.com/games/roguelike/slay-the-spire-2s-lead-birthed-reviled-boss-doormaker-after-playing-too-much-deadlock-while-studio-ghiblis-princess-mononoke-inspired-another-creature/) that players disliked. A law that people hate should go too, however good its numbers look.

**How it was measured.** Three numbers per boss, on the same scale as above.

- *Weight*: the strength Auto needs, against the same boss before. Health and attack were then corrected (`heft`) until it was 1 again, so the grind did not change.
- *Thinking*: the strength a planner saves over Auto. It looks two rounds ahead; looking to the end of a fight of 15 rounds drowned in chance.
- *Understanding*: how much more a planner needs that has never heard of the law, against one that knows it.

| Boss | Weight | Thinking saves, before | Now | Not understanding the law costs |
| --- | --- | --- | --- | --- |
| Old Kilnmother | 0.99 | 2% | 2% ± 6 | 6% ± 7 |
| The Sunken King | 0.98 | 22% | 21% ± 2 | 13% ± 2 |
| Antlered Quiet | 1.03 | 17% | 22% ± 3 | 4% ± 4 |
| Mother of Gales | 1.00 | 16% | 25% ± 3 | 12% ± 5 |
| The Ash Bishop | 1.02 | 13% | 18% ± 3 | 7% ± 3 |
| Mourne | 1.01 | 12% | 15% ± 4 | 10% ± 4 |
| The Duellist | 1.02 | 21% | 22% ± 4 | 20% ± 8 |
| The Drowned Choir | 1.02 | 4% | 5% ± 2 | 12% ± 5 |
| Grandmother Bramble | 1.00 | 15% | 27% ± 4 | 6% ± 5 |
| The Unsent Thunder | 1.02 | 21% | 35% ± 4 | 25% ± 5 |
| The Ferryman | 1.01 | 13% | 20% ± 2 | 8% ± 4 |
| The First Bell | 1.01 | 7% | 17% ± 2 | 12% ± 3 |
| Wren | 1.01 | 20% | 24% ± 4 | 8% ± 4 |
| **Average** | 1.01 | **14%** | **20%** | **11%** |

A level is worth 7.5%, so understanding a law is worth about a level and a half.

**What went wrong on the way.**

- Laws first stopped while a boss was Broken, like traits do. They hardly mattered. About 55% of all damage to a boss falls in those moments, so now they always work.
- Grandmother Bramble first allowed only a number of safe strikes. That was no choice, only a limit. Now some moves cost health, and the player decides whether it is worth it. At 14% health nobody needed to care, at 20% they do.
- The Duellist first weakened everyone who was not the opponent. Doing what the law asked was worse than ignoring it. Now the opponent takes the blows and hits back harder.
- False signals are gone. They tested reflexes, and there was enough of that.

**What this does not show.** The effect is not certain for three laws: Old Kilnmother, Antlered Quiet and Grandmother Bramble lie within the error. The planner is careful but not clever, and no person has played these fights yet. Whether a law is fun is the question that matters, and only players can answer it.

## Why it was too easy

A player finished the first region without a single creature fainting, and could leave everything to Auto. The simulation said the game was fine. It was wrong, for three reasons.

1. **The hands were too weak.** The balance was tuned on a player who hits 40% Perfect. The window was ±78 ms, so someone who is off by 45 ms on average hits about 90%. Now there are three kinds of hands (off by 30, 45 and 70 ms) against the real windows.
2. **Levels stood still.** Teams were at the level cap 98% of the time, with millions of essence unused. A reward that buys nothing is not a reward.
3. **Fighting paid 2 to 11%** of all essence from the second day on. The wells and patrols did the rest.

The same simulated hands (70% Perfect, an hour a day) in both versions. Stages 1 to 20 with eight careers, the rest with three:

| | Before | After |
| --- | --- | --- |
| Stages 5 to 9: won at the first try | 100% | 90% |
| Stages 5 to 9: wins with a fainted creature | 0% | 18% |
| Stages 5 to 9: Auto wins a new stage | 100% | 19% |
| First boss: won at the first try | 100% | 50% |
| Stages 11 to 30: Auto wins a new stage | 65% | 1% |
| Stages 11 to 30: wins with a fainted creature | 3% | 31% |
| Stages 31 to 60: won at the first try | 63% | 42% |
| Hours to finish the story | 9.6 | 15.1 |

Fights now bring in 35 to 75% of all essence, depending on the region, and the level cap hardly ever binds.

**What others do.** These come from search summaries; the pages themselves were not opened.

- Perfect windows: [fluXis uses about ±49 ms](https://mintlify.wiki/InventiveRhythm/fluXis/gameplay/scoring) at middle difficulty. Players put the parry in Clair Obscur at [about 150 ms in all](https://steamcommunity.com/app/1903340/discussions/0/592895604607169113/?l=swedish).
- Auto after a first win by hand: [Reverse: 1999 works that way](https://www.gamezebo.com/walkthroughs/reverse-1999-auto-battle/), and [auto-battle as the core of a game is criticised](https://medium.com/ggdigest/auto-battling-your-way-to-victory-is-not-a-good-design-109937a1f236).

**What this does not show.** How precisely people tap on a phone was assumed, not measured: no usable study was found. The first real numbers will come from `hand` in the saves of players. If someone taps better than ±30 ms, the game is still easier for them than this table says.

## Never pay to win

This is a rule, not a preference. Nothing that gives strength, speed, luck or tries will ever be for sale, not for money, not for a currency that can be bought, and **not for watching advertisements either**: that is paying with time.

- What can be sold is how a creature looks. `tests/regalia.test.ts` plays the same three fights with every set and undressed, and demands the same result to the last point of health.
- Players [mind bought power more than bought looks, and think less of those who buy it](https://link.springer.com/article/10.1007/s10551-021-04970-6).
- The law moves the same way. The European Commission's [proposal for a Digital Fairness Act](https://www.lexology.com/library/detail.aspx?g=b931f837-b4ba-4811-89b3-9c1d16a02ca2) of November 2026 targets paid random items and paying to progress for minors. It is a proposal and can still change.
- Age ratings too: since June 2026 [paid random items mean at least PEGI 16, time-limited offers PEGI 12](https://www.lexology.com/library/detail.aspx?g=03699eab-dd3a-499e-b669-31d85df66470). Rifts can only be opened with earned keys, and nothing here expires.
- **Open risk: Jory's dice.** PEGI gives 18 to imitations of casino games. The dice have no stake and copy no casino game, and *Balatro* [was lowered to 12 on appeal](https://pegi.info/news/pegi-complaints-board-amends-classifications-balatro-and-luck-be-landlord-pegi-12). Only the rating questionnaire gives certainty. (PEGI's own pages could not be opened while writing this; this rests on search summaries.)

What to expect: in [GameAnalytics' figures](https://investgame.net/wp-content/uploads/2026/01/2026-01-27-2026-mobile-pc-benchmarks_compressed.pdf) about 22% of the players of a typical mobile game return the next day and under 1% after a month. A game that sells only looks lives from people who stay. So keeping people comes before selling anything.

## What this does not prove

- **A first look was wrong.** A small sample said Rares were weaker than Commons. Three times as many teams showed that this was noise. Small runs of the lab are for ideas, not for conclusions.
- **No people were tested.** Simulated players show what a choice is worth, not whether it is fun. Ten people playing for twenty minutes would say more than another week of this.
- The planner looks ahead with a simple player's eyes. What an expert can reach may be more than 12%. The late game is uncertain: 6%, give or take 10.
- Creatures were judged as Auto plays them. Clever ones, such as Galewisp, which lets others act again, may be better in human hands. That is why corrections stop at 25%.
- How far relaxed timing helps is not measured; it needs people.
- Whether players enjoy a difficulty that exactly fits them is less certain than often claimed: [a study with 309 people](https://doi.org/10.1145/3611065) did not find the expected peak. So there is no hidden difficulty adjustment.

## What is worth doing next, in order

1. **Let ten people play** and count: where do they stop, how many rings do they miss, do they ever hold a creature back?
2. **Team ideas.** Passives mostly add percentages. A few that change how a team is played (burn teams, guard teams, one big blow) would give sixty creatures more meaning.
3. **Show skill.** Resonance now pays for a clean fight. A page with your best fights would honour it too, without giving power.
