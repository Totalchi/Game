# Night at the Gate

A small game next to Wardbound, at `night.html`. It began as a trial to answer one question cheaply: **does a one-sentence version of what is good about Wardbound make people play again, and send it to somebody?** The first two people who finished it both wanted more, so it now has ten nights with a rule of their own, a night of today and goals. The question still stands for people who owe us nothing.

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

- Fifteen waves until dawn, with a boss in 5, 10 and 15. A night takes about ten minutes. After dawn you can go on.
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

`src/night/core.ts` holds all rules, `stage.ts` draws, `play.ts` is one night at the gate (clock, hands, pause, lesson, choice of charms) and is used by both games, `main.ts` is the flow of this game, `save.ts` its small save (`wardbound.night.v1`, apart from the save of Wardbound). Everything both games show has a name that starts with `ng-`, so that the styles do not touch Wardbound's own.

## In Wardbound: the siege

From stage 10 the sanctuary is attacked every six hours. Wardbound asks how you want to meet it: hold the gate, or fight turn by turn. `src/night/siege.ts` has the rules, `src/ui/hold.ts` the screens, `winGate`, `loseGate` and `letStay` in `src/core/actions.ts` what it pays.

- Three waves of 40, 40 and 48 beats, one path each, two choices of a charm. The third has a boss.
- Your own three stand at the gate and never lose their place. How strong they are depends on their level against the siege's and on their stars, **not on their rarity**.
- Light: 60 and 2 for every level of the Hearth. The Watchtower shoots once every bar.
- The same five creatures come until you have held it: Commons and Rares from places you have reached, and an Epic every fourth siege.
- It pays the same as the fight. Instead of a charm, one of those you warded perfectly five times or more may stay. The choice is saved: whoever closes the game first finds it on the road later.

Measured with 160 simulated sieges on saves of 1, 3, 7, 14 and 28 days (an hour a day):

| Player | Held |
|---|---|
| Beginner, 36% Perfect | 3 to 19% |
| Middling, 62% Perfect | 86 to 97% |
| Expert, 85% Perfect | 100% |

Beginners have the ordinary fight, relaxed timing, and as many tries as they like until the first time they hold it. The long road does not get shorter: three guests a day who may stay leave a simulated player at 216 stars after 60 days, against 217 without.

## Measured with simulated players

`tests/night.sim.ts` plays whole nights; `tests/night.test.ts` guards the shape. 200 nights each, without the charms from goals. How often they see the dawn:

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

In the browser the landings lie within 7 ms of the music, also after a pause and in the boss song. Holding a ward was tried with real touches and real keys: too soon, to the end, another ward meanwhile, a pause, a touch the phone takes away.

## What would tell us to go on

Let five to ten people play who owe us nothing, and watch without helping.

- Do they understand it without a word from you, within half a minute?
- Do they press "Once more" by themselves after the first loss? If fewer than half do, the idea does not pull and we stop here.
- Does anybody show it to somebody else, or come back the next day?

If yes: more creatures on screen, a real opening, a Steam page with a demo (nights 1 to 3 and the night of today), and translations. A Steam page costs $100 once per game.
