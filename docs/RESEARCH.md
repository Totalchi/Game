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
| Averil, under the First Bell | 1.02 | new | 21% ± 2 | 14% ± 3 |
| **Average** | 1.01 | **14%** | **20%** | **11%** |

A level is worth 7.5%, so understanding a law is worth about a level and a half.

**What went wrong on the way.**

- Laws first stopped while a boss was Broken, like traits do. They hardly mattered. About 55% of all damage to a boss falls in those moments, so now they always work.
- Grandmother Bramble first allowed only a number of safe strikes. That was no choice, only a limit. Now some moves cost health, and the player decides whether it is worth it. At 14% health nobody needed to care, at 20% they do.
- The Duellist first weakened everyone who was not the opponent. Doing what the law asked was worse than ignoring it. Now the opponent takes the blows and hits back harder.
- False signals are gone. They tested reflexes, and there was enough of that.

**What this does not show.** The effect is not certain for three laws: Old Kilnmother, Antlered Quiet and Grandmother Bramble lie within the error. The planner is careful but not clever, and no person has played these fights yet. Whether a law is fun is the question that matters, and only players can answer it.

## Learning, listening and choosing

Question: the story is a wall of text, and there are many buttons that nobody explains. What does research say about teaching a game, telling a story in it, and keeping it interesting?

Most of these papers were read as abstracts and summaries, not in full. Apple's page was read completely.

| What others found | What was done with it |
| --- | --- |
| With [over 45,000 players of three games](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/), a tutorial helped only where the game was complicated: up to 29% longer play and 75% more progress. Help given at the moment it was needed did better than help up front. In simple games it did nothing. | Wardbound is complicated, so it is worth teaching. Ten short exercises, each offered around the stage where you first need it. |
| Apple's advice for [starting a game](https://developer.apple.com/app-store/onboarding-for-games/): one thing at a time, let people skip, and let them come back to it later. | Everything can be skipped, everything can be repeated, and one button explains it all: the question mark. |
| [28 people watched in their first minutes](https://vbn.aau.dk/ws/files/281451421/p377_petersen.pdf): many decide to stop very early. | The first visit to a screen shows one to three cards. The first version showed 17 in the first minute, and that was cut. |
| In [three experiments with over 20,000 sessions](https://repository.tudelft.nl/record/uuid:c8957097-737e-4587-9ec8-c42984c48957), a medium difficulty was the most motivating when people chose it themselves. When it was given to them, the easiest was. Close games were fun. | **Vows**: you decide how hard a fight is, and you are paid for it. Nothing in the game ever asks for one. |
| In [data of 1.2 million players](https://eprints.whiterose.ac.uk/id/eprint/97780), and [a second set of 854,064](https://core.ac.uk/download/478191135.pdf), people who spread their practice, or tried many things at first, got better with the same amount of play. | Exercises of about a minute, next to the road instead of before it, and never locked. |
| People learn better when they [see and hear the same words](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Verbal-Redundancy-in-Multimedia-Learning-Environments/99900601157101842), if there is little else to look at and they set the pace. | Every line can be heard and read. It goes on by itself only after somebody has finished speaking, and you can go back. |
| Players [read faster than an actor speaks](https://www.escapistmagazine.com/?p=41497) (an opinion, not a study). | A tap always goes on at once and cuts the voice off. |
| Accessibility rules ask for [text you can enlarge, names with every line and a volume for each kind of sound](https://learn.microsoft.com/en-us/gaming/accessibility/guidelines), and for music at least [20 dB below a voice](https://www.w3.org/WAI/WCAG21/Understanding/low-or-no-background-audio.html). | Three sizes, three volumes, and the music steps back when somebody speaks. |
| Stories carry people along when they [can picture it and care about somebody](https://openaccess.city.ac.uk/id/eprint/6755/). *Hades* gives [a piece of story for every attempt](https://gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death). | You can live through the past yourself: twelve memories you play, each with its own idea. |
| On extra effects and sparkle the evidence is mixed. [Effects you can feel helped](https://uwaterloo.ca/haptic-experience-lab/projects/juicy-haptic-design-vibrotactile-embellishments-can-improve) in one study with 38 people. An older one with 46 found no difference between a plain and a rich version (known second-hand only). | No more of it was added. |

### What the measurements said

About a hundred random teams fought the same fight with and without each keepsake, with the same dice. A keepsake should suit some teams and not others.

| | First version | Now |
| --- | --- | --- |
| Change in the chance to win, over all keepsakes | -7% to +23% | about -5% to +8% |
| The dry oar | +23%, far too strong: it saved all three creatures | saves one, and costs 15% damage |
| Three vows on an easy fight (91% chance to win) | 76% chance to win, pays 45% more | the same |
| Two vows that hardly mattered | paid 15% and 25% | pay 10% and 15% |

The seam of every song was measured too. Fifteen of eighteen jumped by up to half a millisecond each time they came round, which is a click. They now use the exact length from the score, and the seam is as smooth as the rest of the song.

Every exercise was done 30 times by a careless simulated player. None got stuck. Every memory can be won with good timing and lost with bad timing.

### What this does not prove

- No person has tried any of it. Whether the voices are pleasant can only be judged by listening, and that has not been done: a second program wrote down what it heard in all 1296 recordings, and 94% of the words matched the script. What is left are mostly single words and the British accent.
- The big studies are about learning games and short puzzle games, not about a game that should last for months.
- No solid study was found that compares spoken and written conversations in games. That voices make the story better here is an expectation.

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
2. **Listen.** Somebody should hear all voices once, and mark the lines that sound wrong. One line can be recorded again without touching the rest.
3. **Show skill.** Resonance now pays for a clean fight. A page with your best fights would honour it too, without giving power.

## Coming back

The question was how people keep thinking about the game when it is closed, and where they stop.

**What others found**

- Interrupted tasks are picked up again more often than chance; that unfinished tasks are also *remembered* better does not hold up in a [2025 meta-analysis](https://www.nature.com/articles/s41599-025-05000-w). So: leave something open that can be continued at once, and do not count on the memory effect.
- How often and how long people play in the first days predicts who stays: [35 prototypes](https://dl.acm.org/doi/10.1145/3815598.3815663), [Runge et al.](https://cdn.aaai.org/ojs/12856/12856-52-16372-1-2-20201228.pdf). That is a prediction, not proof that an extra visit makes somebody stay.
- Daily rewards turn into a chore when they feel compulsory or when progress depends on them: [Frommel and Mandryk](https://dl.acm.org/doi/pdf/10.1145/3549489).
- In the middle, 20% of players come back the next day, 4% after a week and under 1% after a month: [GameAnalytics](https://www.gameanalytics.com/benchmarks-hub).
- Notifications on an iPhone only work for a web app on the home screen, after the player agrees, and need a server: [WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). Safari clears [a site that was not used for seven days](https://webkit.org/tracking-prevention/), except on the home screen.

These were read as summaries in search results, not always as whole papers.

**What was built:** the guest at the gate, a warmer return, a diary and protection of the save. See the design document.

**What the simulation said.** 24 careers of 28 days (four levels of skill, six seeds, three visits of 15 minutes a day), with and without the guest:

| | Without | With |
| --- | --- | --- |
| Furthest stage | 80.2 | 79.3 |
| Kinds of creatures | 50.8 | 52.5 |
| Legendaries | 6.2 | 7.9 |
| Days without a new stage | 7.0 | 7.2 |
| Days without a new stage or creature | 4.7 | 4.4 |

So the guest does not make the game easier, and it hardly shortens the dry spells around stages 43 to 50, 61 and 70. It gives those days a next step, not a new stage. Whether it brings people back cannot be simulated: only players can show that.

## Slotbound, Steam and a second game (December 2026)

Why Slotbound sold so fast, what the odds are, and why we test a short separate game before choosing for Steam: see [NIGHT.md](NIGHT.md).

## An early taste, a free set and a deeper second game (December 2026)

Five questions, what others found, and what we did with it.

| Question | What others found | What we did |
| --- | --- | --- |
| Show the gate before stage 10? | Feeling able and free to choose predicts enjoyment, and only weakly how long people play ([Ballou and others](https://nballou.github.io/basic-needs-in-games/index.docx)) | Two easy waves once per stage from 2 to 9, free to lose |
| Give or let them choose a free set? | Choosing raises motivation in 41 studies, most with two to four choices in a row ([Patall and others, 2008](https://pubmed.ncbi.nlm.nih.gov/18298272/)) | You win it, then choose one of three on your own creature |
| Does a free set sell others later? | People value what they own more, and in RuneScape most of all when they are new ([MPRA 8977](https://mpra.ub.uni-muenchen.de/8977/1/MPRA_paper_8977.pdf)). **We found no study that shows a free skin raises later sales** | It is a present, not a proven sales trick |
| Permanent upgrades in a game of skill? | They make a loss count, and can drown skill | Small, finite, and measured: see [NIGHT.md](NIGHT.md#what-stays-between-nights) |
| What is worth unlocking in a rhythm game? | Songs: another speed is another task for the hands | Eleven songs, one of them a waltz, plus sounds and lights |

What this does not prove: every number about difficulty comes from simulated players. Whether real people come back more often shows only when real people play.

## Normal or Hard (December 2026)

A player had reached stage 6 with everybody at the highest level, found it a little too easy, and asked: should every stage have a harder version, and what should make it harder?

**Is it a good idea?** Yes, under conditions. What others found:

| Finding | Where | How sure |
| --- | --- | --- |
| Most people want to set difficulty themselves, and feel freer when they do. On other measures the way of choosing hardly mattered | [Smeddinck and others, CHI 2016](https://www.cs.mcgill.ca/~jeromew/data/COMP766/CHI2016/p5595-smeddinck.pdf) | Small groups (40 people in the first study) |
| People go on more often after a success. How long they play is highest somewhere in the middle, perhaps around 70% success | [Success frequency, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8482356/) | One simple game |
| Learning something and getting what you expected explain fun better than difficulty alone | [Brändle, Wu and Schulz, 2025](https://charleywu.github.io/downloads/braendle2025leveling.pdf) | Several games, partly correlational |
| An easier game was played longer | [Carnegie Mellon, CHI 2013](https://hcii.cmu.edu/news/chi-preview-researchers-hcii-believe-difficulty-can-be-overrated-games) | One maths game, many players |
| Hades lets players choose their own hardships, each with a rule of its own, and pays for them once per step | [RPG Site](https://www.rpgsite.net/feature/10287-hades-pact-of-punishment-heat-modifiers-and-how-to-maximize-your-rewards) | An example, not a study |

**What we did with it**

- Normal got a little harder up to the first boss, and stays the road. It has to stay friendly: easier games are played longer.
- Hard is a new rule first, sharper timing second, bigger numbers last. A new rule is something to learn. More health only makes a fight longer, so there is none.
- One choice per stage, with an honest label and an estimate for your own hands, instead of a slider.
- The reward is worth having (keys, a set of regalia) and never needed.
- Difficulty never changes in secret.

**What this does not prove.** We found no study that compares a rule with sharper timing or bigger numbers for the same stage, and none about regalia that can only be won on a harder setting. Those choices are ours. All numbers come from simulated players.


## Playing with each other (December 2026)

Two people who live close to each other both played, and the game gave them nothing to do together. Looks had nobody to look at them either. We read summaries of the sources below, not every paper in full.

| Finding | Where | How sure |
| --- | --- | --- |
| Players with friends in the game play longer, most clearly among those who are far along | [Park and others, WWW 2017](https://arxiv.org/abs/1702.08005), 51,104 players | Large, but a correlation |
| People who play alone stop more often | [Borbora and others, 2019](https://experts.umn.edu/en/publications/on-churn-and-social-contagion/) | Correlation |
| Who you play with helps to predict who stops, in a mobile game of one against one | [Óskarsdóttir and others, 2022](https://link.springer.com/article/10.1007/s41109-022-00524-5) | One game |
| Showing who you are goes together with spending on looks in Fortnite | [CHI PLAY 2020](https://digitalcommons.njit.edu/fac_pubs/4853), 247 players | Questionnaire |
| Competition mostly motivates when it makes people feel capable, and wanting to avoid losing works against it | [Overview of the research](https://medium.com/practical-motivation-science/how-to-motivate-with-leaderboards-da5a461fb2f6), [review, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12412733/) | Not about games among friends |
| Playing in turns takes away waiting and planning | [Game Developer](https://www.gamedeveloper.com/game-platforms/analysis-asynchronicity-in-game-design) | An essay |

**What we did with it**

- A duel in turns, so nobody has to be there at the same time, and without an account.
- A win is likely and a loss is private, because we expect losing in front of a friend to put people off. The contest is about who did better.
- Your own creatures, in your own colours, are what the other sees.
- Equal strength, so that whoever started later, or never pays, has the same chance.

**What this does not prove.** That people with friends stay longer does not mean that letters make them stay. We found no study about losing to a friend, nor one that separates being seen from other reasons to buy a look. Only simulated players have tried this so far.

## A village that fills slowly, a bigger screen, more music and voices that mean it (December 2026)

A player who had been on the road for a while wrote: seven people by the fire after one chapter is far too many, the game is *perfect* on a phone and not attractive on a pc, it is one tune all the time, and the voices are flat and clearly made by a computer. Four questions, and what was measured before and after.

| | Before | Now | How it was measured |
| --- | --- | --- | --- |
| People by the fire after chapter 1, 2, 3 | 5, 8, 8 | 2, 4, 5 | From the table of arrivals |
| Buildings after one hour, after three | 10, 12 to 14 | 8, 11 | Simulated players, an hour a day |
| Steps of the village after a week | did not exist | 3 or 4 of 10 | The same |
| Different pieces in an hour of play | 4 | 15 to 17 | A simulated hour of road, fights and home |
| The most common one | about 70% of the time | 19 to 23% | The same |
| Boxes on a phone that moved because of the pc layout | | 0 | Every box on seven screens at four sizes, before and after |

**What others found, and what was done with it**

| Finding | Where | What was done |
| --- | --- | --- |
| A loop is not a problem because it is short, but because it comes back in the same way. Changing the order, leaving something out and silence all help. | [Game Developer: rethinking the audio loop](https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games) | Every place has a list of pieces, a fight starts in another part of the piece, and somewhere quiet there are seconds of nothing in between |
| Music in blocks that can follow each other in any order | [GDC 2021 on horizontal resequencing](https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers) | Pieces of the same length and pulse per place |
| People recognise an emotion in a voice from pitch, how far it moves, and pace, also in a language they do not speak | [Pell and others, 2009](https://www.mcgill.ca/pell_lab/files/pell_lab/pell_paulmann_dara_alasseri__kotz_2009_0.pdf) | Those are what a mood changes: 21 of them, per sentence |
| Excitement is heard first of all in a higher, louder and more varied voice | [Overview](https://pmc.ncbi.nlm.nih.gov/articles/PMC3689256) | Cheers are higher and louder, whispers softer and slower |
| A speech model can be told the tune and the length of its sounds instead of guessing them | [Prosody-TTS](https://arxiv.org/pdf/2110.02854) | The model was cut into three, and the direction goes in between |

**The voices.** All 2181 lines were recorded again, each with its own direction. On 160 lines picked at random the old and the new version were compared: the voice moves 4.2 half tones on average instead of 3.0, over a range of 13.7 instead of 9.7, for every single speaker, and it is silent for 22% of the time instead of 15%. A program that judges the quality of recorded speech finds no difference (3.58 of 5 both times). A recogniser wrote down what it heard in the finished files, and 97% of it matches the script. Lines it could not follow were recorded again, calmer, and the better one was kept. What is left are mostly lines of one or two words.

**What this does not prove.** No person was asked. A computer can measure how far a voice moves and whether the words can be understood, but not whether somebody believes it. The same goes for the music: that it varies is measured, that it is pleasant is not. The pc layout was looked at in Chromium and WebKit at six sizes, not on a real pc.

## The pc version, once more (December 2026)

The first pc version was the phone version with more room: tabs on the left, cards in two columns, the same purple. The same player wrote that it does not look like a good game at all, the colours included, while the phone version is *fantastic* and has to stay as it is. So this was not a matter of polishing.

**What others found, and what was done with it**

| Finding | Where | What was done |
| --- | --- | --- |
| When a phone game comes to the pc, its interface is what people complain about: buttons made for thumbs, windows made for a small screen | [Kotaku on The Division Resurgence](https://kotaku.com/the-division-resurgence-steam-pc-port-user-reviews-microtransactions-ui-mixed-negative-2000722990), [KitGuru on Chrono Trigger](https://www.kitguru.net/?p=365386), [MeinMMO on Diablo Immortal](https://mein-mmo.de/en/players-complain-about-the-pc-beta-of-diablo-immortal-the-pc-version-is-a-joke,832726) | Nothing of the phone layout is left on a pc. Every page was laid out again, and everything can be done with a mouse or with the keys alone |
| An interface that is part of the world keeps you in it | [Unity on interfaces in games](https://unity.com/blog/video-game-ui-ux-basics), [on Moonlighter](https://uxdesign.cc/ux-in-video-games-part-1-moonlighter-17c7fe166c12) | The world fills the window: a painted map, a sanctuary you look down on, banners for the skills, a shaft for the Descent |
| Pixels of different sizes next to each other look like a mistake | [Mixels](https://yari-pixels.github.io/Articles/mixels.html) | One grid for boards, letters and drawings, in whole dots of the screen |
| In a fight you look at what they are about to do, then at your moves | [Pixel Twelve on Slay the Spire](https://pixeltwelve.com/guides/slay-the-spire-beginner-guide-combat-screen-cards) | What a foe is about to do stands above its head, your moves lie in one row below, and the team is beside them |
| 1920 by 1080 is the most common screen, but one in six is 1536 by 864, 1366 by 768 or 1280 by 720 | [StatCounter, July 2026](https://gs.statcounter.com/screen-resolution-stats/desktop/worldwide/) | Designed at 1536 by 730, which is what a browser leaves of such a screen, and checked at seven sizes from 1024 by 768 to 2560 by 1300 |

**What was checked**

| | Result |
| --- | --- |
| The phone, against the version that was live: 13 pages, 14 moments of tours, fights and the gate, and 80 windows, at three sizes | The same, except for specks along edges that nobody can see |
| What a phone downloads before you can play | 433 kB. It was 427 |
| The whole tutorial and all exercises on a pc, with a mouse and with only the keys | Can be finished |
| A boss fight on a Belgian keyboard | Can be won. Before, the figures and the first move did nothing |
| Time to draw one picture at 1920 by 945 | 4 ms at most in a fight and 6 in the sanctuary, of the 16 there are |
| Contrast of words | At least 4.5. In a few large letters on buttons that are locked or used up it is 3 to 4.4 |

**What this does not prove.** That somebody who plays on a pc likes it. It was looked at in Chromium and in WebKit, the engine of Safari, on a computer without a screen. Not on a real pc.

## The same look on a phone (December 2026)

The second pc version was received with *beautiful*, and with the question to do the same on a phone. The phone version was already liked, but for how it plays, not for how it looks: everything of the Road on one screen, words that can be read, buttons for thumbs. So where things stand stayed the starting point, and what they are made of was replaced. How it is laid out now is in `docs/GAME_DESIGN.md`, under "How it looks, on a phone and on a pc".

**Before and after**

| | Before | Now | How it was measured |
| --- | --- | --- | --- |
| Creatures in a fight, iPhone on its side, with the address bar of Safari in sight | 8 to 38 px high | 51 to 106 | From where the fight puts them, at 844 by 340 |
| Drawing one picture at the gate, on a processor four times slower | up to 60 ms | 9 at most | Every picture of a wave. There are 16.7 ms for each |
| The same in a fight and in the sanctuary | not measured | 6 and 13 | 95 of 100 pictures take less |
| Opening the Sanctuary for the first time, on that processor | 0.5 s | 0.6 to 0.9 s, after that 0.1 | From the tap until the page stands there |
| Opening Skills for the first time | 0.03 s | 0.3 s, after that 0.1 | The same |
| What a phone downloads before you can play | 433 kB | 493 kB. A pc 501, now 493 | Everything that is fetched before the title stands there, squeezed |
| Ways of drawing in the code | 2 | 1 | The old layer is gone |

So a first visit to two pages takes longer than it did, because there is more to draw. While nothing goes on they are drawn ahead, and then you do not notice.

**What came up while testing, and was repaired**

- A finger that taps twice could get the big tutorial stuck. A program now goes through all twelve chapters tapping everything twice, upright and on its side.
- Whoever left an exercise at once got an error in the next fight.
- In Beatstiary the button that starts a night lay below the edge, on every phone on its side, as soon as omens had been called.
- Three small windows hid their button on a phone on its side.
- On a phone that is slow or saves its battery, the gate is drawn with fewer pixels. The dots changed size with it and the picture jumped. Now they stay as large as they were: before, something moved on 9 of 16 screens, now on none.
- On an iPhone on its side the lowest two tiles of the title of Beatstiary fell 10 px short, on the smallest phone 27. All six are in view now, on eight sizes of phone.
- Whoever turned the phone in Beatstiary during a pause got a stretched field, and after a night a part of the screen stayed black. The field is drawn anew now.

**What was checked**

| | Result |
| --- | --- |
| The five pages, all 80 windows and the 18 pages of Beatstiary, on an iPhone upright and on its side, on an iPhone SE on its side and at 320 px wide | The main button is in sight, no word is wider than its box, nothing lies over something else |
| What you touch | At least 44 px, except for a few of 35 to 41 at 320 px wide |
| The engine of Safari next to that of Chrome, every page and every window | The same |
| Without internet, in the engine of Safari | Everything is on the phone after three seconds, and the story, voices and music play |
| Turning the phone, on every page, in every window and in the middle of a fight, both ways | The same as when it is opened that way |
| More than 3000 taps at random, some of them while the phone turns | No errors |
| Two whole playthroughs, to an ending | Can be finished |
| Contrast of words on 72 photos | At least 4.5, large letters at least 3 |
| The pc, against the version that was live | The same |

**What this does not prove.** That it feels the same in a hand. It was looked at in the engines of Chrome and Safari with the measures of an iPhone, and slowed down on purpose, but not on an iPhone. How long a real one takes, and whether somebody finds it beautiful, only players can tell.

### The first time on a real phone

The first player to open it on an iPhone, 428 px wide, saw two things within a minute: the letters of WARDBOUND were in pieces, and two boards on the map said "Stage 4" and "Stage 6" without anybody knowing what that meant. Both had passed everything above.

**Why nobody saw it.** The letters are cut out of a sheet, and at an odd height the cut was half a letter off. That happens on about two out of three phones. The sizes that were tried out happened to be all among the others. The boards were looked at by somebody who knew what they were.

So since then:

- A size is not checked by taking four phones, but by going through all of them: 30 real sizes for what can be touched, and every size of dot for the name, in a test that always runs.
- What stands on the map says what it is, in words, and explains itself when you tap it.

**What came up when all those sizes were gone through**

- On this phone 47 of the 60 names in the book of Beatstiary were wider than their frame. It has four in a row now instead of five, and so has the Collection.
- On low phones the picture behind the rules of a night in Beatstiary stood still: the leader had less than no room to stand in, and drawing it failed in every picture.
- At the first stage of every country the last of your team stood half outside the picture, on a pc too.
- In a fight the bubble of one Wraith lay over the trait of the one behind it.
- In a letter from somebody the buttons lay below the edge on several phones. They stay in sight now, however long the letter is.
- The names under the five pages touched the edge of the belt, and paper had words up to its rim.
- On the title, eyes in the dark shone on the tent instead of between the trees.

**Checked:** all pages, the 83 windows, the gate and all ten nights on the size of that phone, upright and on its side, and the pages on up to 30 other sizes; the same in the engine of Safari at 428 and 375 px wide; and the pc and a tablet against the version that was live, dot by dot: only the strays, that first stage and those eyes are different there. **Not checked:** on the phone itself.

### The second time on that phone

A longer session by the same player, on the same phone, gave five remarks with four photos. Three of them were real faults, and one of those had been in every version for phones since the new look.

**"I cannot scroll down to see my collection, and in other places neither."** The page was a scroller that let taps through (`pointer-events: none`), so that you could still touch the world beside it. Chrome moves such a scroller when you swipe over something in it, and so does the engine of Safari on a computer. Safari on an iPhone does not. Now the page itself scrolls and the world stands still behind it.

- A photo of a page cannot show that it does not move. So there is a program now that swipes with a finger through every page, on six screens, and looks whether the last thing on it comes above the belt.
- `tests/scroll.test.mjs` reads every style sheet and fails as soon as something scrolls and lets taps through at the same time.
- No engine that can be run here behaves the way Safari on an iPhone does. That it works now rests on the cause, not on a test on the phone.

**"I had a perfect defence and my champion still died, I think."** That was true. 35% of a heavy blow and of Nova went through a Perfect ward, and the only place that said so was a line in the rules. For very good hands it was 46% of all falls, for ordinary ones 26%, for beginners 10%.

| | Before | Now |
| --- | --- | --- |
| Falls on a blow that was warded perfectly | 46%, 26%, 10% | 0 |
| Stage after ten days: very good hands | 58.3 | 62.0 |
| Ordinary hands | 53.3 | 55.3 |
| Beginners | 50.0 | 49.8 |

A Perfect stopped everything from then on (since then 5% gets past again, for [another reason](#a-scratch-past-every-perfect-december-2026)). In exchange those two blows leave 30% less time for one, and they show it: their ring is double and orange. When somebody falls the game says to what, under the fight and once more after a defeat.

**"It is not clear that you have to scroll down in the sanctuary to see who lives there."** The village begins right under the plots now, so its tents look over the edge. When too many plots lie in between, three of the people look over the tab *People*.

**"The reward of ten keys may be more epic, most of all gold and better."** What others found, as far as the summaries of their work say:

- Rarer finds are more exciting and more wanted to be opened again ([Larche and others, 2019](https://link.springer.com/article/10.1007/s10899-019-09913-5)). So the difference between them has to be seen, not only read.
- Medium and much feedback on what a player does are both liked better than none, but too much is as bad as none ([Kao, 2019](https://people.csail.mit.edu/dkao/pdf/kao2019tog.pdf)). So a Common is quick, and only one step is big.
- The makers of Overwatch built the wait so that the colour tells before the thing itself does ([Kotaku](https://kotaku.com/why-opening-loot-boxes-feels-like-christmas-according-1793446800)); a studio of card games gives every card its own moment, from the least to the best ([N3TWORK](https://medium.com/n3twork/choreographed-emotion-6-steps-to-a-great-card-reveal-ux-a6e6bb8487dd)).

What was left out on purpose is the near miss: a ring that almost reaches Legendary. It works, and it is how slot machines keep people. Here the ring stops where your find is. Ten keys give at least one Epic in 39% of the times, and a Legendary or better in 6%. How it goes is in [GAME_DESIGN.md](GAME_DESIGN.md#opening-the-rift).

**The numbers after the gate:** 63 Perfect, 15 Good, none missed. A simulated hand whose taps spread 49 ms around the beat gives exactly that. It holds the gate every time and its light is never in danger, so for such a player the gate is a lap of honour. What is offered instead of a harder gate for everybody are [vows](NIGHT.md#in-wardbound-the-siege), and the screen after it says in words how far the next step was.

**Found along the way**, on photos of the new Rift:

- A creature is painted on a sheet of its own, and what does not fit on it is gone. That happened in 55 of the 186 drawings. For nine creatures, such as Glassmanta, Fathom and Firstseed, you could see it; for the others it was a row of dots under their feet wherever they stand large. The nine are drawn again, a large picture has more room below the ground (`footAt` in `src/ui/creatures.ts`), and `tests/drawn.test.ts` draws everybody in every pose at four sizes.
- On an iPhone `vh` also counts what lies behind the bars of Safari. Nearly every height was measured with `dvh` already, but a few were not, among them that of whoever comes out of the Rift. They use `--vh` now, and `tests/scroll.test.mjs` finds new ones.
- With the phone on its side that creature stood small above its words. The words lie beside it now, and it is more than twice as high.

**Checked:** swiping through all pages on six screens, 85 windows, all twelve chapters of the tutorial, the new Rift on 18 screens and at a quarter of the speed, a whole playthrough with each of the four endings, the windows around the gate on 14 screens, and the pc against the version before: the same, except for the Rift and the gate. **Not checked:** on an iPhone, and how the new sounds sound to somebody.

## A scratch past every Perfect (December 2026)

The same player, a day later: maybe a little damage *should* get past a Perfect, because "if all the champions simply stay at full health, the game is not that hard", and healing, support and taunting have nothing to do. But 35% was far too much. Perhaps 5%, or is that still too much, or too little?

**What others did.** This rests on summaries of a search; the pages themselves were not all opened.

| Game | What gets past a good defence | What came of it |
| --- | --- | --- |
| Clair Obscur: Expedition 33 | Nothing: a parry or a dodge [takes away all of it](https://www.gamesradar.com/games/rpg/clair-obscur-expedition-33s-brilliant-parry-system-solves-a-classic-jrpg-problem-i-can-win-any-match-up-on-skill-alone-so-being-under-leveled-is-just-a-state-of-mind) | Loved for it, and also told that it [neglects a part of what turn-based fights are about](https://www.vice.com/en/article/clair-obscur-expedition-33-has-phenomenal-turn-based-combat-but-we-cannot-make-it-the-new-standard-for-turn-based-rpgs/?nb=1): damage that has to be dealt with |
| Old School RuneScape | Nothing on most bosses; on those of the raids since 2017 [a quarter to half](https://oldschool.runescape.wiki/w/Prayer_penetration) | There food and health count again, next to the right prayer |
| Street Fighter 6 | Nothing on an ordinary block, [a quarter of a special move](https://www.hotspawn.com/street-fighter/guide/street-fighter-6-drive-system) once somebody has run out of drive | A price for only defending |
| Street Fighter V | A little that comes back, and that [cannot end a round](https://www.giantbomb.com/wiki/Games/Street_Fighter_V) | Nobody loses by a blocked blow |
| World of Warcraft | Too much damage nobody can avoid [feels as if skill does not count](https://us.forums.blizzard.com/en/wow/t/persistant-unavoidable-damage-has-to-go/1158043) | For Cataclysm everybody got [far more health next to what a blow does](https://www.engadget.com/2009-12-04-gc-on-big-heals-and-health-in-cataclysm.html), so that healers had something to decide |

Two things follow from that. What gets past has to be small and may never end anybody. And the last row is not about a percentage at all: it is about how large a blow is next to a health bar.

**What was really wrong.** The player was right, and it went deeper than the Perfect. Levels on the road climb faster than anybody grows, so one plain blow that nobody warded took this many healths of the creatures people bring there (the middle of four simulated careers, at the first visit):

| Stage | 4 to 6 | 20 | 40 | 60 | 80 | 100 |
| --- | --- | --- | --- | --- | --- | --- |
| Before | 1.5 | 2.7 | 3.4 | 7.6 | 9.4 | 15.3 |
| Now | 1.5 | 1.6 | 1.8 | 2.0 | 2.3 | 2.8 |

So everybody was whole or gone. There was no moment in which somebody was hurt, and nothing for a healer to do. A scratch of 5% on top of that would have been more than a third of a health bar at stage 60 and three quarters of it at stage 100. So the blows were measured first, and the scratch after that.

**Which percentage.** How low the weakest creature sinks when a player wards everything perfectly, in percent of its health, at every stage of two simulated careers:

| Gets past | Stage 4 to 9 | 10 | 11 to 20 | 21 to 40 | 41 to 60 | 61 to 100 |
| --- | --- | --- | --- | --- | --- | --- |
| Nothing | 100 | 100 | 100 | 100 | 100 | 98 |
| 3% | 90 | 78 | 82 | 86 | 86 | 80 |
| **5%** | 84 | 64 | 70 | 75 | 74 | 66 |
| 8% | 74 | 41 | 54 | 59 | 55 | 46 |

At 3% you can ignore it. At 8% somebody who does everything right stands at half health, and that no longer feels like a Perfect. At 5% it costs the whole team a fifth to three fifths of its health over a fight: something to heal, never a punishment. The chance to win hardly moves between nothing and 8%. It is a matter of what a fight is about, not of how hard it is.

**What came of it.** Players who look two rounds ahead, at the same places, with two attackers and one more:

| Hands | The third is an attacker | a Guardian | a Mender |
| --- | --- | --- | --- |
| 78% Perfect, before | 69% won | 76% | 60% |
| now | 85% | 96% | 91% |
| 70% Perfect, before | 74% | 64% | 63% |
| now | 86% | 94% | 86% |

Bringing a Mender used to cost wins. Now support is worth a place, and it does not have to be there. For strong hands the fights in which nothing happens became rarer (53, 25, 31 and 16% of all wins before, 28, 17, 15 and 7% now, for stages 4 to 9, 11 to 19, 21 to 39 and 41 to 59) and close ones more frequent (24, 41, 27 and 26%, now 38, 43, 43 and 47%). The first day goes as fast as before.

**The same fault in other places.** Once it was known what to look for, it was everywhere that levels decide how hard something hits:

| | Before | Now |
| --- | --- | --- |
| The Drowned Choir (stage 80), won by a player who thinks | 0 to 13% | 54 to 63% |
| The First Bell, one blow in healths | 6.7 to 7.8 | 1.4 to 1.6 |
| A siege, the shortcut and an Echo at stage 61, 78% Perfect | 38, 21 and 8% won | 67, 46 and 46% |
| The Descent | everybody stopped at the boss of floor 10, beginner or master | floor 11 to 26, deeper the further you are |

The goals of the game asked for floor 15 and 20 of the Descent, which hardly anybody could have reached.

**Also changed**

- The page after a fight shows for each creature what it did: damage, what it gave back, what it kept from the others. Who shields or stands in front was invisible until then.
- Two new things the game can say after a defeat: that most of what you lost came through wards that *were* good, and that there still was a flask.
- A scratch looks and sounds small, and the first time the game says what it is. Calm has none.

**What this does not prove.** All numbers come from simulated players: one that takes the obvious move, and one that tries every move a few rounds ahead. Nobody has played it for an hour yet. Whether 5% feels right is a question for hands, not for tables; `HARD.graze` is the one number to turn.

## Somebody new after the second week (December 2026)

The question was wide open this time: what can still be better? So the game was measured from three sides first, and only what came out weak was changed.

| Question | Answer |
| --- | --- |
| Where does the time in a fight go? | 33 to 45% choosing, 21 to 30% the rings, 26 to 37% waiting for something to move. Little to win there without taking away what there is to see. |
| Do creatures and roles still weigh the same since blows are measured in healths? | Close enough. Three Guardians together are worth a quarter more in the middle of the road and a tenth less at the end of it, so the roles stayed as they are. Twelve creatures had fallen behind. |
| How often does something happen that has not happened before? | A new stage nearly every day. A new **creature** not: none on 13 to 14 of the first 28 days, and five to nine days in a row. |

The last one was the hole. After 11 to 14 days every Common and every Rare was there, and those are 95 of every 100 creatures a Rift brings. From then on almost every key was a copy: useful, but nobody is curious about a copy.

**What others found.** This rests on summaries of a search; not every page was opened.

- **Curiosity comes from a gap you can see.** [To, Ali, Kaufman and Hammer](https://dl.digra.org/index.php/dl/article/view/793) on uncertainty in games. So nobody is hidden: there is a dark shape, and it says where to look.
- **People go on for a full set, unless it is far too large.** [Barasz, John, Keenan and Norton](https://dash.harvard.edu/entities/publication/73120379-11c6-6bd4-e053-0100007fdf3b) ([in short](https://qz.com/1037628/people-have-an-irrational-need-to-complete-sets-of-things)). So no page of a hundred, but pages of five and ten.
- **Creatures that only come out at night** are among the things [Pokémon Gold and Silver](https://en.wikipedia.org/wiki/Pok%C3%A9mon_Gold_and_Silver) are remembered for. There the clock decides. Here the second half of the road is at night already, so nobody has to play at a certain hour.
- **A warning.** In tests with 27,000 players [things to collect next to the goal could make people stay for a shorter time](https://grail.cs.washington.edu/projects/game-abtesting/fdg2011/fdg2011.pdf); things that belong to the goal did better. So every one of the new ones fights, and stands in your way in the place where it lives.
- **Nothing was found** that shows directly that people stop because nothing new comes. That players miss it is likely, not proven.

**What came of it.** Forty creatures, each with three shapes, a rule of its own and three spoken memories, and each in a place where you can go and look: thirty who only come out on the second walk along the road, six on a floor of their own in the Descent, four who only come to the bowl at the gate. See “A hundred creatures” in `GAME_DESIGN.md`.

| Simulated careers, one trip down a day | Before | Now |
| --- | --- | --- |
| Days without a new creature, of the first 28 | 13 to 14 | 5 to 8 |
| Longest time without one | 5 to 9 days | 2 to 3 days |
| Known after 28 days | 50 to 53 of 60 | 64 to 84 of 100 |
| Known after 60 days | | 89 to 95 of 100 |
| Every Legendary a Rift can bring, 17 keys a day, always wishing | 51 days | 85 days |
| Won at the first try, stages 4 to 59 (mean of 12 careers) | 56 to 73% | 57 to 73% |
| The same, stages 61 to 119 | 20 to 58% | 22 to 51% |

The last two rows were measured just before a few stages got a little more air. A check afterwards with 8 careers gave 55 to 72% before against 56 to 72% now, and 21 to 57% against 19 to 49%. So the road is as steep as it was; the middle of the second night is a little steeper.

**How strong they are.** The way the first sixty were weighed: thousands of random teams, then a correction for each creature (`TUNE`). The forty now differ from each other as much as the sixty do, and none of them is a must. A full collection gives less per kind the larger it gets. The twelve weakest of the first sixty got 7 to 17% more health and attack: Thornhide, Volthorn, Rotwarden, Tempestrix, Wreckback, Fathom, Briarlynx, Orchantis, Willowmother, Strawking, Firstseed and Galehound. Nobody got less, so no team that somebody has built becomes weaker.

**What went wrong on the way**

- The floors in the Descent were too shallow at first, and everybody was found within days. Now they are 7, 13, 19, 24, 28 and 33. The first is met on day 2 or 3, the last mostly not within two months.
- Other Wraiths make other stages hard. Three that used to be steep had become walls (77, 101 and 113, won at the first try by 2 to 4%), and got more air (`EASE`).
- Two of the thirty never stood on their own part of the road, by chance. They have a place now, and a test looks for all thirty.
- The top prize of the dice promised somebody new, also when the only ones left do not come out yet. It asks the same question as the prize itself now.

**What this does not prove.** These are simulated players. They find that more happens, not that it is more fun. What would show it: whether people who reach stage 60 still play two weeks later. The counts that players can agree to send (`server/`) can answer that, once there are enough of them.

## Real films in the story (December 2026)

The makers asked for real cutscenes, the opening first. A new player used to land on the road with an old man who says "You can hear it, can't you?", without having heard or seen anything. The fourteen remembered moments were pictures of 176 by 112 dots in which only the fire moved.

**What others found.** This rests on summaries of a search; the pages themselves could not be opened from here.

- **A story at the very start costs players.** [Game Developer](https://gamedeveloper.com/design/story-in-games-what-we-can-learn-from-other-story-telling-media) describes a drop in the first session after an opening video or comic. [Many players skip](https://fredzed.substack.com/p/why-do-players-skip), and more so the second time. So: a minute and a half, one tap per shot, Skip always in view, and nothing in it that you need in order to play.
- **The moment you press something yourself is what stays.** That is said of [the opening of Undertale](https://www.gamedeveloper.com/design/undertale-opening-breaking-down-a-masterpiece) and of [things to do inside a scene](https://gamedeveloper.com/design/better-game-design-through-cutscenes). So the film ends with a tap on the missing beat.
- **Small sprites carry large feelings** when music and scene are made for each other: [Kan Gao on To the Moon](https://www.gamespot.com/articles/to-the-moon-postmortem-qanda-with-kan-gao/1100-6347050/). [Time every frame to the music](https://gamedeveloper.com/audio/using-comic-strips-for-cut-scenes-in-my-ios-game).
- **In pixels the camera can do little**, so [colour, shadow and exaggeration do the work](https://www.gamedeveloper.com/game-platforms/how-to-make-a-game-graphics-more-dramatic-take-pixel-games-as-example), and [each angle is drawn anew](https://80.lv/articles/interview-how-final-fantasy-resonance-turns-hd-2d-pixel-art-into-a-cinematic-experience/) instead of blown up.
- **Words on a picture**: [short lines](https://gamedeveloper.com/audio/subtitles-increasing-game-accessibility-comprehension), [time to read them](https://blog.amara.org/2024/10/17/crafting-accessible-subtitles-the-critical-role-of-characters-per-second-cps/), and [a dark ground behind them](https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/104).

**Measured**, in a browser without a screen, so a real phone will differ:

| | |
| --- | --- |
| From one picture to the next, after the voice begins | 0.02 to 0.05 s |
| Silence between two sentences | 0.56 to 1.15 s |
| Longest hitch on a machine four times slower | 0.54 s at first; 0.09 s after drawing beforehand in small pieces |
| Length, tapping nothing | about 85 s |

**Found on the way**

- In the book every picture after the first one was squeezed to a stamp on a phone, and pushed the words into a narrow column on a pc. That was so for all remembered moments, and is right now.
- Sounds in one shot were in the wrong order, and a slow phone could have got stuck preparing a shot. The new test (`tests/film.test.ts`) draws every shot at every moment, on four screens.

**What this does not prove.** Nobody has watched it yet except the makers. Whether it keeps people or costs them shows in the diary: how many people stop before stage 1, before and after.

### The other fourteen, the old days and the chapters

The same way of working, for everything in the story that was a still picture.

| | |
| --- | --- |
| Films | 15, with 68 shots; the fourteen new ones together last just under eight minutes, 24 to 41 seconds each |
| From one picture to the next, after the voice begins | 0.02 to 0.1 s |
| Longest hitch on a machine four times slower | 0.19 s, in one shot of 68; in the other films 0.15 s or less |
| Added to the game | 35 kB, compressed |

**Found on the way**

- **Whatever is drawn beforehand must include the first shot.** Every shot was prepared while the one before it was on, so nobody had prepared the very first one. In *Everything in its place* every lamp in Candlewick goes on at once and the camera moves in: half a second of standing still on a slow phone, and 0.08 s now.
- **Moving in is a cut, not a zoom.** Every step of a zoom is a new size for every house, and dots that are blown up are not dots of this world.
- **A page with twelve moving pictures** took a third of a second to open. Now a picture is made when it comes into view, one at a time.
- **Long sentences covered faces**: four lines on a phone on its side, seven with the largest letters. The picture moves up now, as far as the words need.
- Old pictures were cropped to a strip in the book, with their own title across the heads. They are shown whole.

**Tested**: every film from beginning to end with voice and music, on the size of a large iPhone; every shot on four screens with the smallest and the largest letters; the three taps; the built game with and without internet. **Not tested**: a real phone.

### A stage behind every conversation

Fifteen films are eight minutes. The story is an hour, and the rest of it was a portrait above a text. Drawing films for all of that would take months and nobody would watch them twice. So the conversations got a stage: the same people, the same places and the same way of drawing as the films, but put together from directions, one line of text for each conversation.

| | |
| --- | --- |
| Conversations with people behind them | 179: 147 scenes, 24 before and after an old day, 4 last choices, 2 endings, 2 around the last lesson |
| Lines, answers included | 1018 |
| Places | 37 |
| Added to the game | 28 kB, compressed |
| Until there is something to see, on a machine four times slower | 0.3 to 1.1 s; the words are there at once |
| Longest hitch while somebody speaks, there | 0.12 s in two of the fifteen measured, 0.08 s or less in the others; half of all frames within 17 ms |
| The whole story, watched from the book | 64 minutes, in 13 episodes of 3.6 to 6.4 |

**Found on the way**

- **A picture may never make you wait for a word.** The words come first and the stage comes up behind them as soon as it is ready. What will be told next is drawn while something else is still on the screen.
- **Board and portrait take a different part of every screen**, up to three quarters of a small phone with the largest letters. A camera on a fixed place hides somebody on half of all screens. It measures now what is left over.
- **Somebody who comes in from the far edge of a wide screen is still walking when their line is over.** On a pc they step out from behind the portrait instead.
- **Without directions people stand like posts.** Everybody has a few gestures of their own for that, so a direction is only needed where it means something.
- **Whoever is far along had all of this behind them.** That is why a whole chapter can be watched from the book. A phone that goes dark after half a minute would spoil that, so the screen stays on while something is told.

**Tested**: every line of all 179 on five sizes of screen, by drawing it and looking whether the speaker is in the picture; the real window on seven sizes with three sizes of letters, open questions, back, skip, calm, without a voice, and turning the phone in the middle; whole episodes with and without a voice; the built game with and without internet. **Not tested**: a real phone. That is also the only place where the screen can be seen staying on.
