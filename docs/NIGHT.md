# Beatstiary

A small game next to Wardbound, at `night.html`. Until 25 December 2026 it was called Night at the Gate; see [the name](#the-name). It began as a trial to answer one question cheaply: **does a one-sentence version of what is good about Wardbound make people play again, and send it to somebody?** The first two people who finished it both wanted more, so it now has ten nights with a rule of their own, a night of today, goals, and everything under [what stays](#what-stays-between-nights). The question still stands for people who owe us nothing.

> Creatures storm your gate in time with the music. Whoever you ward off perfectly fights for you.

## Why: what Slotbound did

Read in December 2026. The sites themselves could not be opened from here, so this rests on search summaries of them; sales are what the developer reported.

| What | Number | Source |
|---|---|---|
| Sold | 100,000 copies in 3 days, 211,139 in 6, about 18,000 refunded | [Inven Global](https://www.invenglobal.com/articles/29038/slotbound-sold-200000-copies-made-solo-by-first-time-developer) |
| Money | $1.33 million **gross in the first week**, about $1.18 million on the dashboard before tax | [GamesRadar](https://www.gamesradar.com/games/roguelike/a-solo-developers-first-game-made-usd1-3-million-on-steam-in-a-week-despite-gen-ai-use/) |
| Price | $9.99, 10% off at launch | [Yahoo Tech](https://tech.yahoo.com/gaming/articles/ai-assisted-slotbound-sells-200-105619157.html) |
| Made by | one person, no earlier game, about 13 months, with AI tools for code and some art | idem |
| Demo | 590 wishlists when it appeared on 10 July, over 50,000 after 17 days, about 175,000 at launch | [Indie Tooling](https://indietooling.com/posts/slotbound-solo-demo-marketing) |
| Who came | streamers in China found it by themselves; about half of the reviews are Chinese; 13 languages | idem |
| What people dislike | luck and too little control: 13 of the 23 negative English reviews in one sample | [CIX Gaming](https://cixgaming.com/articles/slotbound-first-look/) |

What we take from it, in order of weight:

1. **You understand it in three seconds of video.** A slot machine that spits out an army. No sentence needed.
2. **The free demo did the selling**, four months before launch. Posts on Reddit and Threads did little.
3. **Short runs that visibly end in something enormous.** The army grows on screen, so every run is worth watching.
4. **A low price and many languages**, Chinese first.
5. **AI was no obstacle** for buyers (8 of 319 reviews mention it), but Steam does want to be told about art, sound, text and voices.

What we do not take: the slot machine. [Slots & Daggers](https://store.steampowered.com/app/3631290/Slots_Daggers/) already lets you stop the reels yourself, and stop buttons are known for creating [a false feeling of skill](https://pmc.ncbi.nlm.nih.gov/articles/PMC5846825). Its weak spot, luck without control, is exactly where a timing game is strong.

### The odds, honestly

About 300 of some 20,000 games released on Steam in 2025 grossed over a million dollars: 1.5%. The [median 2026 release](https://gameworldobserver.com/2026/09/01/the-median-revenue-of-games-on-steam-has-been-declining-for-12-consecutive-years) made about $1,700. [Around 7,000 wishlists](https://www.steampageanalyzer.com/blog/steam-wishlist-conversion-rates) are needed for Steam to show a launch to strangers at all, 30,000 to 50,000 for a quarter of a million. Nobody can plan a Slotbound. What can be planned is finding out early, for almost nothing, whether an idea pulls.

### Steam, phone, or both

Both, in this order. Balatro made [over $72 million on Steam and about $21 million on phones](https://gamesatlas.app/article/appmagic-data-shows-among-us-leads-indie-mobile-ports-with-522m-revenue), as a paid port after the PC version had made it known. PC first because streamers, demos and wishlists live there and a price of $5 to $10 is normal; the phone after that, with the same one-time price and no purchases inside. Wardbound itself stays what it is: a long free game with cosmetics.

## The rules

- Fifteen waves until dawn, with a boss in 5, 10 and 15. A night takes about five minutes of music, and the choices in between. After dawn you can go on.
- Every creature belongs to the ward of its colour. It lands on a beat or a half beat of the song.
- **Perfect** (64 ms either side): it stays and fights for you. **Good** (135 ms): it is kept out, and two Goods on the same kind also make one stay. **Miss**: you lose light.
- Tapping a path where nobody is, while somebody stands elsewhere, costs a little light. Pressing all four at once ends a run in wave 2.
- Copies stack: 3 and 9 make a creature grow, 27 give it a golden edge and 81 a crown. Seven kinds have a seat; when it is full only somebody stronger gets in.
- Your side fights by itself, on the beat: Strikers every second beat, Guardians every fourth and they take a miss for you, Casters and Menders on a Perfect in their colour.
- 2, 4 or 6 of one colour wake something up. Hollow creatures count for every colour.
- A leader that still stands when the song ends bites. A boss does not leave.
- Between waves: one of three charms (30, and 12 more behind the goals), and then **you choose who attacks you next**. That is the draft: the enemies you let come are the army you get.
- Whoever reaches its last form can stand beside you from the start.
- A link sends the same night to a friend. The text with it shows one square for every wave: green without losing light, yellow with, red where it went out.

### Three kinds that ask for something else

| Kind | How you see it | What you do | What it gives |
|---|---|---|---|
| Stubborn | `×2` beside its ward | Ward it, and again one beat later when it bounces back | Counts as two |
| Guest | A lantern and a heart, no ring | Nothing. Let it through | 3 light. Pushing it away costs 5 and your row |
| Sleepwalker | A trail behind it, and `z` | Press the ward and keep it down for two beats | Counts as two. Letting go too soon makes it a Good |

Each is practised before the first night it appears in, until it goes right once. The first wave of a night never has them. `tests/night.test.ts` checks that two thumbs are always enough: never more than two at once, nobody else on the path of a guest within a beat, and only one at a time while a ward is held.

### Ten nights

Every night has a rule of its own and opens when you have seen the dawn of the one before.

| Night | Rule |
|---|---|
| 1 The first watch | Four wards and nothing else |
| 2 The stubborn | Stubborn ones |
| 3 The guests | Guests |
| 4 The sleepwalkers | Sleepwalkers |
| 5 Full moon | Leaders heal in every bar. From here on all kinds come, one kind in a wave |
| 6 No rings | No rings close on the wards |
| 7 The crowd | A quarter more of them |
| 8 The short wick | Half the healing |
| 9 The long run | Everybody runs |
| 10 The last night | All kinds in the same wave, and leaders heal |

### Tonight

One night a day that is the same for everybody: same creatures, same first friend, same charms, a rule from night 2 to 9 and the strength of night 1. All 42 charms are in the bag, also for somebody who plays for the first time. You may try as often as you like; your best is kept until tomorrow. **Missing a day costs nothing**: no row of days, no reward that runs out.

### Goals

Twelve goals, each with a charm that joins the bag for good. Nine are reached within one night (40 in a row, gold, dawn, a clean wave, a boss before half its song, all colours, 300 creatures, dawn with 8 light or less, the last night), three add up over all nights (25 guests, 30 sleepwalkers, 12 new first friends). The charms are other ways to play, not stronger ones; see the last table below. Nothing here can be bought.

### What stays between nights

Everything here is in `src/night/keep.ts`; the pages are in `src/night/pages.ts`.

| Part | What it is |
|---|---|
| **Sparks** | 2 for every wave held, 8 more for a boss, 1 for every ten Perfects. Later nights, omens and quick songs pay more. Losing pays too |
| **Gatehouse** | Eight upgrades, 28 steps, 3,475 sparks in all: light, healing, stronger doors, damage, sending charms back, one more of your first friend, a charm to begin with, a second friend |
| **Keeper level** | All sparks you ever earned, also the ones you spent. Every level up to 20 brings something: eight songs, five sounds for a Perfect, six colours for your light |
| **Songbook** | Eleven songs from 84 to 138 beats a minute. You choose one for each part of the night. Several do something, such as 30% more damage for one colour; High Water is a waltz, so the creatures come in threes. Three stars a song for 70, 85 and 95% Perfect in one wave |
| **Your Beatstiary** | How many of every kind you have won over in all your nights. Four ranks each, 240 in all. Whoever trusts you brings one more of its kind as your friend, and whoever is sworn to you two |
| **Omens** | Up to eight for every night you have held, each on top of the ones before. 15% more sparks each. Ten nights with zero to eight omens make 90 dawns to see |
| **Grit** | Every night you lose makes you hit 5% harder and miss 5% cheaper, up to twelve times. A dawn takes half of it away. It does not go with omens |

Rules we keep to: nothing here can be bought with money. The night of today takes none of it along, so everybody meets the same night there. The siege in Wardbound takes none of it along either.

Why it is built like this:

- **A lost night has to be worth something, but skill has to stay in charge.** Permanent strength makes losing feel useful, and can also turn a game of skill into a game of waiting ([Game Maker's Toolkit](https://amara.org/subtitles/7doGHxwrhRpX/en/1/download/Roguelikes%20Persistency%20and%20Progression%20%20Game%20Makers%20Toolkit.en.txt)). So the strength is small and ends, and most of what you unlock is [another way to play, not a stronger one](https://saschb2b.github.io/game-mechanics/concepts/meta-as-variety-not-power). Wardrum, the closest game to this one, was praised for what you keep after a loss and criticised because [progress weighed more than skill](https://nichegamer.com/reviews/wardrum-review/).
- **Songs as the main reward.** In a game about rhythm another speed is another game: people tap [less precisely at slow speeds](https://link.springer.com/article/10.3758/s13423-012-0371-2), and a [medium amount of syncopation](https://doaj.org/article/743d9013fbde436999b78a244c718d37) makes people want to move most. Beat Slayer was told its soundtrack was [a few songs short](https://www.pcgamer.com/games/action/beat-slayer-scratches-both-my-hi-fi-rush-and-hades-itches-even-if-its-functional-soundtrack-is-short-a-few-bangers).
- **Omens for whoever is done.** Slay the Spire and Balatro let good players make it harder step by step, and turn that into [a list to complete](https://saschb2b.github.io/game-mechanics/games/balatro/decks-and-stakes).
- **Grit for whoever is stuck.** Taken from God Mode in Hades, which makes you [a little tougher after every death](https://inverse.com/gaming/hades-god-mode-interview). Ours is always on, so nobody has to ask for help in a menu.

`src/night/core.ts` holds all rules, `stage.ts` draws, `play.ts` is one night at the gate (clock, hands, pause, lesson, choice of charms) and is used by both games, `keep.ts` is what stays, `pages.ts` shows that, `main.ts` is the flow of this game, `save.ts` its small save (`wardbound.night.v1`, apart from the save of Wardbound). Everything both games show has a name that starts with `ng-`, so that the styles do not touch Wardbound's own.

## In Wardbound: the siege

**Before that, once per stage.** From stage 2 to 9 a few strays follow you home after every new stage. Two short waves, about a minute, so that players know the gate long before the real sieges. A loss costs nothing and they wait for another try. The prize is on the card beforehand: a rift key, somebody who may stay, or a charm. **The first gate you ever hold gives a regalia set of your own choice out of three**, also to players who were past stage 10 before this existed. Measured: a beginner holds these in 65 to 100% of the tries, depending on the stage, somebody who does nothing never does, and with or without these gates a simulated player reaches stage 10 in the same 22 to 26 minutes.

From stage 10 the sanctuary is attacked every six hours. Wardbound asks how you want to meet it: hold the gate, or fight turn by turn. `src/night/siege.ts` has the rules, `src/ui/hold.ts` the screens, `winGate`, `loseGate` and `letStay` in `src/core/actions.ts` what it pays.

- Three waves of 40, 40 and 48 beats, one path each, two choices of a charm. The third has a boss.
- Your own three stand at the gate and never lose their place. How strong they are depends on their level against the siege's and on their stars, **not on their rarity**.
- Light: 60 and 2 for every level of the Hearth. The Watchtower shoots once every bar.
- The same five creatures come until you have held it: Commons and Rares from places you have reached, and an Epic every fourth siege.
- It pays the same as the fight. Instead of a charm, one of those you warded perfectly five times or more may stay. The choice is saved: whoever closes the game first finds it on the road later.

- **Playing well is enough.** A leader has to be driven off before its song ends, and how fast that goes used to depend on the team: somebody who warded nearly everything perfectly still lost with a weak one, and could not see why. Now a leader never has more health than hands of 80% Perfect take off it with the team that stands there (`FAIR` in `src/night/core.ts`), with a little time to spare. A test plays 60 random weak teams with such hands, and none of them may lose. In exchange a missed note costs a little more light.
- **You can see how it stands.** Two bars run down side by side at the top: the leader and the song. The first has to be empty before the second. If the light does go out, the screen adds up where it went: how many you missed, what leaders did who were still standing, and what helps.
- **The result is one row.** Everybody who came stands in it: gold for Perfect, blue for Good, red for who got past. Below it are the places where the essence goes up, at 50, 70 and 85% Perfect, and in words how many Perfects the next one was away. Before, there were three loose numbers: 63 Perfects, 81%, best row 78. They did not say that nobody had got past, nor that four Perfects more would have been worth double.

Measured with simulated sieges on saves of 1 to 28 days (an hour a day):

| Player | Held |
|---|---|
| Does nothing | 0% |
| Beginner, 36% Perfect | about 55% |
| Getting there, 50% Perfect | 95 to 100% |
| From 62% Perfect | 100% |

**Vows.** Hands of 80% Perfect always hold the gate, on purpose, and their light is never in danger. For them there are four things to swear before it (`OATHS` in `src/core/vows.ts`), as many as they like and never asked for: *Quick feet* (+15% essence), *A narrow ward* (+25%), *A dry lantern* (+25%) and *Broad shoulders* (+20%). With all four you leave a seal, and every fifth seal, together with those of the road, is a rift key. They do not count for the short gates before stage 10, nor when you fight them turn by turn.

Measured with 48 sieges each, for hands whose taps spread so many milliseconds around the beat. The middle one is a real player: 63 Perfect, 15 Good and none missed is what a spread of 49 ms gives.

| | 32 ms | 49 ms | 60 ms | 73 ms |
|---|---|---|---|---|
| Perfect without vows | 96% | 83% | 74% | 62% |
| Held without vows | 100% | 100% | 100% | 100% |
| A dry lantern | 100% | 100% | 100% | 73% |
| A dry lantern and broad shoulders | 100% | 100% | 96% | 42% |
| Those two and a narrow ward | 100% | 100% | 54% | 8% |
| All four | 100% | 81% | 23% | 2% |
| Light left at the lowest point, all four | 23 | 11 | 0 | 0 |

The first try, with half the light and a shorter moment for Perfect only, was no danger at all to the player in the middle: menders and pauses gave the light back as fast as it went. So it is a third now, and a third of what comes back.

Beginners have the ordinary fight, relaxed timing, and as many tries as they like until the first time they hold it. The long road does not get shorter: three guests a day who may stay leave a simulated player at 216 stars after 60 days, against 217 without.

## Measured with simulated players

`tests/night.sim.ts` plays whole nights; `tests/night.test.ts` guards the shape. 200 nights each, without the charms from goals and without anything that stays. How often they see the dawn:

| Night | Beginner (36% Perfect, 40% Good) | Middling, chooses at random (62%, 28%) | Middling, chooses with thought | Expert (85%, 13%) |
|---|---|---|---|---|
| 1 The first watch | 0% | 31% | 86% | 100% |
| 2 The stubborn | 0% | 36% | 77% | 99% |
| 3 The guests | 0% | 14% | 57% | 98% |
| 4 The sleepwalkers | 0% | 15% | 57% | 100% |
| 5 Full moon | 0% | 7% | 30% | 91% |
| 6 No rings | 0% | 1% | 17% | 95% |
| 7 The crowd | 0% | 2% | 22% | 98% |
| 8 The short wick | 0% | 1% | 17% | 90% |
| 9 The long run | 0% | 0% | 5% | 88% |
| 10 The last night | 0% | 0% | 8% | 80% |

So the same hands win two to four times as often with better choices. That is the point: Slotbound was blamed for luck. **How well real people tap is a guess** until real people have played; that rings are gone, or that somebody walks slower, is only a guess about how much it hurts.

What the things that stay do, 200 nights each:

| | Beginner, night 1 | Middling at random, night 1 / 5 | Middling with thought, night 1 / 5 / 10 | Expert, night 1 / 5 / 10 |
|---|---|---|---|---|
| Nothing | 0% | 31 / 7% | 86 / 30 / 8% | 100 / 91 / 80% |
| The whole gatehouse | 1% | 62 / 16% | 98 / 60 / 17% | 100 / 99 / 95% |
| The whole gatehouse and all grit | 40% | 94 / 66% | | |
| The whole gatehouse and 4 omens | | | 92 / 42 / 11% | 100 / 98 / 89% |
| The whole gatehouse and 8 omens | | | 53 / 6 / 1% | 100 / 87 / 66% |

An expert with nothing still beats a middling player with everything, and a test guards that. A whole career, twelve simulated players each: a beginner sees the first dawn after 15 nights (12 to 18), a middling player after 2, an expert after 1. The gatehouse is complete after about 56, 28 and 20 nights. Choosing another song changes these numbers by 4 points at most, but the simulated players do not know what a slow or a quick song does to real hands.

What one charm does for a player who chooses at random (72% Perfect), taken in wave 2 of night 3. 500 nights each, so differences of 3 points mean nothing. Without it, 41% see the dawn.

| Behind a goal | Dawn | Always in the bag, to compare | Dawn |
|---|---|---|---|
| Big Family | 62% | Grudge | 62% |
| Encore, Head Start | 56% | Mixed Company | 52% |
| Big Finish | 55% | Steady Hands | 47% |
| Golden Rule | 54% | Supper | 46% |
| Guest Book, Ambush | 49 to 50% | | |
| Odd One Out, Patience, Escort, Clean Hands | 42 to 45% | | |
| All or Nothing | 13% | | |

So what the goals give is other ways to play, not a stronger bag. All or Nothing is meant for people who never miss.

In the browser the landings of all eleven songs lie within 12 ms of the music, also after a pause and in the waltz. Holding a ward was tried with real touches and real keys: too soon, to the end, another ward meanwhile, a pause, a touch the phone takes away.

## The name

A gate, a night and "of Hell" already belong to another game: Night at the Gates of Hell is a horror game on Steam, and somebody who looks for ours would find that. **Beatstiary** is beat and bestiary, the old word for a book of beasts, in one word that nobody has to explain twice. Two rounds of web searches found no game, app or band with that name. The stores themselves could not be opened from here, and this is not a trademark search: both have to happen before money is spent on the name.

## What would tell us to go on

Let five to ten people play who owe us nothing, and watch without helping.

- Do they understand it without a word from you, within half a minute?
- Do they press "Once more" by themselves after the first loss? If fewer than half do, the idea does not pull and we stop here.
- Does anybody show it to somebody else, or come back the next day?

If yes: more creatures on screen, a real opening, a Steam page with a demo (nights 1 to 3 and the night of today), and translations. A Steam page costs $100 once per game.
