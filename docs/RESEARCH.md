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
2. **Bosses that ask a question.** They now have a trick each, but most of the fight is the same as any other. One rule of its own per boss would add more than more creatures.
3. **Team ideas.** Passives mostly add percentages. A few that change how a team is played (burn teams, guard teams, one big blow) would give sixty creatures more meaning.
4. **Show skill.** A clean fight now pays the same as a sloppy one apart from the stars. A page with your best fights would reward it without giving power.
