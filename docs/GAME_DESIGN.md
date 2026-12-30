# Game design

## The idea

Three decisions feed each other:

1. **Which move, on whom.** Marks, reactions, guard and visible intentions make every turn a small puzzle.
2. **When you tap.** The flick from the first version, now one ring at a time, on attack and on defence.
3. **What you build, and where.** The sanctuary decides which team and which style work best.

## Fights

Why these numbers: [RESEARCH.md](RESEARCH.md).

| Rule | Effect |
| --- | --- |
| Focus | One per creature each round. Moves cost 1 or 2. Two unused focus carry over. |
| Attack timing | Miss ×1, Good ×1.2, Perfect ×1.5. |
| Ward timing | Miss takes everything, Good half, Perfect stops the blow and gives a counter, 1 focus and 1 guard. |
| A scratch | From stage 4 on 5% of every blow gets past a Perfect (`graze`). It never ends anybody, so nobody falls while the screen says Perfect, but it adds up: that is what healing, shields and taking turns in front are for. Not on Calm, not in the yard and not in memories. |
| Heavy blow and Nova | The hardest hits (×2.2). They come with a double ring, and the moment for a Perfect is 30% shorter (`keen` in `data.ts`). So they still ask for a choice: break it first, decide who stands there, or trust your hands. |
| A fall | The game says what it was: under the fight, and again on the page after a defeat (`fellTo`). |
| Guard | Only feared elements, reactions and Perfect wards remove it. At 0 the Wraith is Broken: it loses its turn and takes double damage. |
| Marks | Each hit leaves its element. A second element sets off one of seven reactions. |
| Intentions | Always shown before you choose, with element, target and damage. |
| Holding back | A creature that does not act steps in front of the single blows meant for the others and takes 45% of them. Two that wait share the work. |
| Elements | Hitting a weakness ×1.5, your own element ×0.5. Taking a blow of your own element ×0.5, of the element that beats you ×1.3. |
| Forecast | The health at stake blinks before you choose, red when it is fatal. |
| Relaxed timing | A setting: slower rings and 70% more room, without a penalty. |
| Defeat | The game names the one thing in that fight that would have helped most (`debrief`). |
| Who did what | The page after a fight shows for every creature what it was worth: damage, health it gave back, and what it kept from the others by a shield, a taunt or waiting (`deeds`). At most two things each, the most important first. Damage by burning, shocks and counters counts for whoever caused it. |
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

### Danger

A fight has to be able to go wrong. These are the targets, for hands that hit 70% Perfect. `tests/worth.test.ts` and `tests/pacing.test.ts` guard them.

| Where | Won at the first try | Wins in which someone faints |
| --- | --- | --- |
| Stages 1 to 3 | nearly always | nearly never |
| Stages 4 to 6 | two in three | one in four |
| Stages 7 to 9 | a little over half | one in three |
| The first boss | about half | more than half |
| Stages 11 to 59 | about half, best from 21 to 39 | about half |
| Stages 61 to 99 | one in three | about half |

Measured in December 2026 at the first visit to every stage of a simulated career, ten tries each, by a player who takes the obvious move every time. Whoever plans two rounds ahead wins about 85 to 95% of the same fights. Hands that hit 48% Perfect win stages 7 to 9 one time in three, hands that hit 78% four times in five.

- **The road** (`ROAD`): 1.6 levels per stage, and a first climb on top of that: 9 levels at stage 6, 16 at the first boss, highest at the second boss. The first boss stands seven levels lower.
- **No walls** (`EASE`): a few stages whose companions fit together too well took good hands 5 to 20 tries, between neighbours that fell in one. They stand a few levels lower.
- **Wraiths** (`BODY`): health and attack per rank. The first levels are softer.
- **One blow against one creature** (`HARD.bite`, `fitting` in `actions.ts`): levels climb faster than anybody grows, so by level alone one blow that came through took everything. It is capped now by what somebody has who fits the place: a plain blow that nobody wards takes about two healths of the creatures people bring at the first visit (1.5 at stage 5, 2.0 at stage 60, 2.8 at stage 100), a boss 30% more. One thing done right (a Good, or waiting) is meant to leave a healthy creature standing, just, and two things leave it well. This goes for the road, sieges, the shortcut, Echoes, the First Bell and the Descent.
- **Longer fights** (`HARD.body`): on the road Wraiths have up to 60% more health, growing from stage 4 to 16, so that somebody who is hurt has time to do something about it. The star for speed gives two rounds more after stage 10 and four after stage 40.
- **The rings** (`windows` in `timing.ts`): a Perfect is ±78 ms in the first three stages, ±60 after that and ±48 from the sixth region. Relaxed timing makes that 1.7 times as long. No two rings take equally long, so counting does not work.
- **Slow screens** cost nothing. The game measures how late a player taps on average and moves the landing along, by at most 70 ms. It is kept in the save as `hand`, together with the share of Perfects. The stage card uses that share to say how hard a stage is *for you*.
- Nothing adapts in secret: Wraiths do not get weaker when you lose.

### Resonance: fighting well pays

Perfects, reactions and breaks fill a bar under the fight. A miss, a weak strike or a fainted creature empties it, and every round a fifth fades. Where it stands at the moment you win decides the spoils: ×1, ×1.25 (30), ×1.5 (60) or ×2 (85). It never makes anyone stronger. The numbers are in `HUM`. It counts on the road, in sieges and on the shortcut.

### Auto gathers, it does not conquer

Auto only works on stages you have won yourself, and on floors of the Descent you have reached before. Not at a stage with a stray, a siege, the shortcut, Wren or the Long Watch. It earns no stars and no Resonance. After a win on an old stage the main button is Again.

### Every boss has a law

A trait asks for another move. A law asks the player to drop a habit for a whole fight. It stands on the boss card on the map, above the team during the fight, and it is explained once when you first meet it. It always works, also while the boss is Broken.

| Boss | Law | Habit it breaks |
| --- | --- | --- |
| Old Kilnmother | Gains 2 flames a round, each +12% to her blows. A move she fears puts one out, breaking her all of them. | Hitting with whatever is strongest |
| The Sunken King | Every third round it floods: strikes do 75% less and do not crack his guard. Waiting then gives 35 spirit. | Always spending everything |
| Antlered Quiet | Damage from before the first reaction of a round grows back. | Strong move first |
| Mother of Gales | The wind carries one creature: +80%. The others do 30% less. | A fixed leader |
| The Ash Bishop | The same move twice in a row does 65% less. | One favourite move |
| Mourne | The last to act does 60% more, and cannot act next round. | Always the whole team |
| The Duellist | Whoever strikes first takes every single blow, and its Perfect wards hit back three times as hard. | Not caring who starts |
| The Drowned Choir | Takes 80% less while a singer stands. Each fallen singer tears off 4 guard. | Only looking at the boss |
| Grandmother Bramble | Light moves and tricks cost the striker 20% of its health. | Many small moves |
| The Unsent Thunder | Its guard closes when your turn ends. Broken, it takes triple damage. | Chipping away |
| The Ferryman | 1 focus at the end of your turn and he hits 30% softer. Without it, 60% harder. | Ending on zero |
| The First Bell | Strikes back in the element you last struck it with. | Any order of moves |
| Wren | The wind, the burned names, the duel and the last word, one each round. | Not reading |
| Averil | Holds one creature by the hand each round, and two below half health. It cannot be hurt. Pulling it loose costs 1 extra focus and does 50% more to her. | Keeping everybody safe |

The numbers live in `LAWS` (`src/core/laws.ts`). `heft` in `data.ts` multiplies the health and attack of a boss, so that it is as hard with its law as it was without. New law or new number: measure `heft` again with `tests/lab.ts`. [RESEARCH.md](RESEARCH.md) says what each law is worth.

Stages give up to three stars: win, nobody faints, within a number of rounds.

### Strays: catching Wraiths

A few Wraiths still have their colour. From stage 4 on, about every 11 wins one is seen at a stage you cleared; at most three wait at once and they never expire. The page after the win says so, and shows which one and where. A stray cannot fall. Break it or wear it out, then bind it with three rings: Perfect gives 2 points, Good 1.

| Rarity | Points needed |
|---|---|
| Common, Rare, Epic, Legendary, Mythic | 2, 3, 4, 5, 6 (one less when it is exhausted) |

Two tries per fight. A stray that slips away waits at the same stage. Bound strays count as copies, like rift creatures.

**Where you see them.** Beside the road, between the chest and the dice, the rarest one looks out of the grass, with the word Strays and how many there are. A tap opens a list: who it is, whether it is new for you, its stage, and what to do in three steps. A tap on one of them takes you to its stage. Before December 2026 there were small boards on the map with only a picture and "Stage 4", and the first player who saw them had no idea what they meant.

### Growing

- Every slot has a second move, learned at level 10 (light), 20 (heavy), 30 (trick) and 50 (ultimate). The player picks one per slot.
- At level 15 a creature takes one of two paths for its role; level 40 doubles it. The first choice is free. The second path has its own colours.
- Each skill branch ends in two keystones that change a rule. You can have one of each pair; a reset is free.

### Copies become stars

The same creature again is a copy, and copies give it stars: 1, 2, 4, 7, 12 and 20 copies for six stars, each worth 12% health and damage, a stronger talent and more work at home.

- The third rift always brings a copy of someone on the team, enough for the first star. With that copy in hand the game explains once what copies do, and the button gives the star.
- After that it stays visible: a counter such as 1/2 under every portrait, a star box on the creature's page, "Copy 1 of 2 for star 2" with every find, and a goal for the first star.

## The first ten minutes

- The first 14 goals say in one line why they are worth doing, and exactly one button glows: the next thing to tap (`src/ui/guide.ts`). If something is missing, such as timber or a fourth creature, the glow leads to where you get it.
- After a win the main button leads to the goal, not to the next stage, so nobody walks past levels and buildings. The next stage stays one tap away.
- Stages 1 and 2 show two moves. The trick, the ultimate, Auto and Fast appear from stage 3. One new rule is explained at a time, when it first matters.
- A first tap that is too early does not end the lesson: the ring waits again next time.
- Before all of it there is a film of a minute and a half (see “Films”). It ends with one tap by a campfire, on the beat that is missing: the first thing anybody does in this game is what the whole game is about.
- Things a beginner cannot use yet (opening 10 rifts, bulk levels, the patrol chest, the collection) stay hidden until the guided goals are done.
- The question mark at the top is always there: a walk around this screen, the exercises, and a place to look things up.

## Learning to play

`src/core/lessons.ts` holds what is said, `src/ui/help.ts` shows it. Four ways, and all of them can be repeated:

- **The full tutorial.** Twelve chapters of a minute or two that together teach everything: the road, creatures, the Rift, copies and stars, charms, bond and keepsakes, building, work and expeditions, the people, skills, the Descent, and what comes later. It is an offer, never a duty. You do it yourself on the real screens, in a practice game from Wren: `src/core/course.ts` builds that game and holds the steps, `src/ui/course.ts` lights up one thing at a time and waits until you have done it. "Do it for me" presses the button for whoever is stuck. Your own game is saved first and put away (`lend` and `giveBack` in `src/ui/app.ts`); nothing is written until it is back, so closing the page halfway costs nothing. All twelve once: 1 key and 5 insight.
- **Wren's yard.** Ten exercises of about a minute, one idea each: striking, blocking, focus and waiting, weak spots, reactions, reading the bubble, tricks and ultimates, strays, building up, and the law of a boss. A step goes on when you have really done it. Nobody can fall. The Road offers the one that fits where you are. All ten once: 1 key and 3 insight.
- **A walk around.** Each screen introduces itself at the first visit with one to three cards, and "Tell me more" goes on with the rest. The question mark gives the whole walk, and a creature's own page has "Explain this page".
- **Knowing where it is.** After the first win one card points at the question mark and says that the tutorial is there for whoever wants it. It comes once, also for players from before. Skipping a walk repeats it in one line. A small dot stays on the question mark until somebody has looked at the full tutorial.
- **Look something up.** Every word, sign, building and person, with a search box. It is built from the same tables as the rules, so it cannot be out of date.

## The road and Calm

From stage 4 every stage has a rule of its own and the rings ask for a sharper eye (`src/core/hard.ts`). This was a second version called Hard, beside a Normal one. A player who had an hour with both called Normal too easy and Hard "really fun and interactive", and came close to losing for the first time. So Hard became the road, for everybody, and **Calm** stands next to it for whoever wants less of a fight.

- **A rule per stage.** Always the same one, so you can plan for it. One rule up to stage 20, two after that: one for the hands and one for the head.

| Rule | What happens | The answer |
| --- | --- | --- |
| Echoes | Every blow has a second, lighter one in another element | Read both signs above the Wraith |
| False rings | Two rings, one of them fades halfway | The sign above the Wraith never lies |
| The third bell | Every third round blows are 70% harder | Break them before it, or let creatures wait |
| Heavy air | Acting two rounds in a row costs 40% damage | Take turns |
| Together | Who falls stands up once, if another still stands | Let them fall in the same round |
| Left alone | Who is not hurt for a round recovers | Leave nobody alone |

- **Sharper timing.** The ring counts 15% shorter. Relaxed timing still works, and costs nothing.
- **It stays a fight.** Wraiths stand up to two and a half levels higher on the first stages, and nothing hits harder than fits the place (see [Danger](#danger)). Until a stage is won, levels, stars, skills and charms count up to what fits the stage.
- **A scratch gets past every Perfect:** 5% of the blow. Where that number comes from: see [RESEARCH.md](RESEARCH.md#a-scratch-past-every-perfect-december-2026).
- **Nobody stays stuck.** Every lost try makes a place more familiar: four levels and 13% of everything else count more the next time, up to six times. After the second loss the game offers the same stage on Calm.
- **What a first win gives.** Three times the essence, a moon on the stage, and Auto on that stage from then on. Every third moon is a rift key, twelve are the Moonlit Water regalia.
- **Calm.** No rules, no scratches, the wide rings, all of your own strength. It pays a third less, leaves no moons and misses no story and no creature. It is behind the magnifying glass on the stage card and in Settings, holds until you switch it off, and nobody remarks on it.
- **Older saves** hear about the change once. Stages they won before can be won again for their moon, as if they were new.

Won at the first try in 75 minutes from the start, 24 simulated careers, for hands that hit 48, 70, 78 and 88% Perfect:

| Stages | Won at the first try |
| --- | --- |
| 4 | 92, 100, 100, 100 |
| 5 | 38, 88, 83, 96 |
| 6 and 7 | 52, 77, 96, 100 |
| 8 and 9 | 44, 65, 69, 90 |
| 10 (boss) | 67, 50, 67, 50 |
| 11 to 19 | 26, 52, 68, 79 |

From stage 11 on a stage costs beginners two losses on average, and the best hands one in three stages. After a week of an hour a day these players stand at stage 46 to 67, on Calm at 57 to 74. Where the rules come from: see [RESEARCH.md](RESEARCH.md#normal-or-hard-december-2026).

## Vows

From stage 5 you may swear up to three things before a fight on the road (`src/core/vows.ts`): Wraiths hit harder, live longer or have more guard, healing does half, or you get less focus. Each pays 10% to 15% more. Winning with three leaves a seal on the stage, and every fifth seal is worth a key. No Auto while a vow holds. The estimate on the stage counts them in, and nothing ever asks for one.

**At the gate** there are four others (`OATHS`), because there your own hands do the warding: they come a quarter faster, your moment is a quarter shorter, you begin with a third of your light and only a third comes back, or their leaders can take a third more. Whoever has held the gate once may swear them, as many as they like. They pay 15% to 25% more essence each, and nothing else. Holding it with all four leaves a seal, which counts together with those of the road. How hard they are for which hands is in [NIGHT.md](NIGHT.md#in-wardbound-the-siege).

## Keepsakes

Every boss gives back a memory of the old days (`src/core/olddays.ts`). You live through it with borrowed creatures, so everyone has the same fight, and each has one idea of its own: only Perfects count, hold for six rounds, whoever waits hits back. It leaves a keepsake with the same idea for your own team, always with a price. You carry one, or two after stage 90, and can change them at any time.

## Story and people

People gather around the campfire, right below your plots. On a phone the first three of them look over the tab **People** for as long as the village itself is out of sight, so nobody has to guess that there is more below. They have a name, a tool and something to do with their hands. The list "By the fire" says in one line what each of them does for you. A yellow mark is something new to say, a white one a favour to ask, a green one a favour that is done. Talks live in `src/core/tale.ts`, favours in `src/core/folk.ts`.

They come one or two in every chapter (`src/core/arrive.ts`), so everybody has a moment of their own. Before, seven people stood there at the end of the first chapter, and nobody could tell them apart. Under the list you read who is on the road, without a name: *Somebody with a hammer*. Whoever lives in an older save stays.

| Who | Arrives after stage | What they do |
|---|---|---|
| Wren | 1, until stage 30 | Teaches. Afterwards the journal is on the bench |
| Rook | 9 | Recasts three spare charm copies into one of the next rarity |
| Pim | 12 | Looks after one creature, so it grows closer without fighting |
| Jory | 18 | Dice |
| Ilse | 23 | Brews something for 10 fights, paid in timber |
| Sister Hale | 31 | Picks a team for your next fight, and tells the story again |
| Bram | 37 | Hands out three short tasks |
| Quill | 45 | Sells for essence, timber and stone. Never for money |
| Mourne, or a lantern | 60, the ending | Takes a turn holding the beat, or writes letters |
| Edda | 66 | Lights a lamp for every star you earn, and tells whose it was. There is no reward for it |
| Tam | 87 | Holds the lamp: building takes 10% less time |
| Maud, Fray, Lull, Ott | 99, 102, 105, 108 | They were on the other side. Now they need a tent |

Everyone with a trade asks four favours, one after the other. The second needs a hut, the third a cottage, the fourth a house (see “Homes”). Each gives a heart, a small present and a lasting bonus:

| Who | Every heart |
|---|---|
| Wren | Perfect strikes 2% stronger |
| Rook | Buildings 2% cheaper |
| Jory | A game of dice sooner, every second heart |
| Bram | Patrols and stores last an hour longer |
| Ilse | Drinks last two fights longer |
| Pim | The creature in Pim's care grows closer faster |
| Quill | Prices 5% lower |
| Hale | 1.5% health for everyone |
| Mourne | 3% more spirit |

The road climbs a little steeper (`ROAD.slope` 1.6, was 1.55) to make up for these. Measured with 24 simulated players, stage 60 is reached after 11.8 days on average; before the favours it was 11.4.

### Films

`src/ui/film` plays what is better seen than told: fifteen films, sixty-eight shots, a minute and a half at most. The first one is the opening, *The slow beat*: under the world to a village, the beat that waits, a dog that loses its colour, a Warden with a lantern, a ditch, and a campfire. The other fourteen are what comes back to you along the road, and what happens in every ending.

- **The words set the time.** The clock of a shot is the clock of the voice, so a picture falls on the word it belongs to. The music plays at 66 beats a minute, the heart in the film beats on it, and where the voice counts *one, two, three* it waits until that falls on the music. Without a voice the film goes on at the speed of reading.
- **Tap for the next shot.** Skip is always there. By itself it also goes on; the button with the two bars stops that.
- **Three taps ask for something**: the beat that is not there, by the campfire; the hand you let go of; and Edda, who asks her lantern again. Whoever does nothing gets there too, after a few seconds.
- **Drawn for the screen it is on**, dot for dot: high on a phone, wide on a pc. Nothing is a video.
- **The words never cover anybody.** Long sentences in large letters grow upwards, and then the picture moves up with them.
- **No hitches.** The next shot is drawn beforehand where nobody sees it, a few milliseconds at a time (`Stage.rehearse`).
- Whoever turned the shaking off gets no shaking and no flashes.
- **Burned out of the picture.** Until the film that tells you, the fourth Warden is a hole in the shape of somebody, with an edge that still smoulders. After it they stand in every picture again, also in the ones you had already seen.
- Whoever already played gets one short note with where to find them.

Two more places move now:

- **A chapter opens with walking into it.** You, whoever goes along by then, and your own creatures with the form and the skin they really have, on the road of that land. In the second night you carry the light (`cards.ts`).
- **The twelve old days** you can live through are small moving pictures on their page, brown until you have won them.

In the book the shots stand between the lines as small moving pictures. A picture is only made when it comes into view, one at a time, so a page full of them opens at once. Each film has a button of its own under its chapter.

What the opening leaves open on purpose: that there was ever a fourth beat, who you are, and what a Wraith really is. The people in it say what everybody in this world believes.

| File | What it does |
|---|---|
| `puppet.ts` | People: 49 poses, faces, what they hold |
| `stage.ts` | The place: land, weather, light, camera, colour that drains |
| `props.ts`, `places.ts` | Houses, trees, beds, a pit with a fire; a street, the sea, the Hollow, a room, a page of the journal |
| `foley.ts` | Every sound that is not music: planned a moment ahead, on the beat |
| `opening.ts`, `old.ts`, `old2.ts`, `now.ts` | What happens, when: the opening, the first night, the second night, the endings |
| `days.ts`, `cards.ts` | The old days, and walking into a chapter |
| `shots.ts`, `films.ts` | What a shot is, and which film belongs to which moment |
| `play.ts` | Voice, music, picture and taps together; the small pictures on a page; a picture behind a title |

### The people behind the words

A film is for the moments that turn the story. Everything else is said in conversations, and there the people themselves stand behind the words: 179 conversations, 1018 lines, 37 places. They walk in, sit down, look away, hand you a pie. A Wraith is only light and dark until it remembers.

- **It is still a conversation.** One line per tap or by itself, back a line, the size of the letters, Skip. The picture never waits for anything and nothing waits for the picture.
- **It is your game.** Your first creature stands behind you in the form and the skin it wears. By your own fire stand the buildings you built, on the place where you put them. The weather and the hour are those of the land and the night you are in.
- **Whoever speaks can be seen.** Board, portrait and answers take a different part of every screen, and more of it with larger letters. The stage measures what is left over, for the longest thing that will be said, and moves up. When it gets very tight, legs may go behind the answers. Nobody loses their head.
- **For whoever wants it calm** the world stands still, and only the people in it do something.
- **Watch a chapter.** Under its chapter in the book is *Watch*: every scene you have had, one after the other and by itself, films included. That makes thirteen episodes of four to six minutes. The cross in the corner leads back to the book. While something is being told the screen stays on, where the browser can do that.

How it is written down (`scenes.ts`): one line of text per conversation, with a place, who stands where, and what they do at which line. Whoever has no directions for a line talks with their own hands (`talks.ts`).

```
s29: 'road | wren 12 | 0:reach 1:light 2:cock.s'
```

On the road, Wren at twelve steps to the right of the middle. At the first line he reaches out, at the second he holds up his light, at the third he tilts his head and smiles. The whole notation stands at the top of the file.

| File | What it does |
|---|---|
| `scenes.ts` | The directions for every conversation, and how they are read |
| `sets.ts` | The 37 places: what stands there, what it does, and where somebody can stand |
| `talks.ts` | Who is where at this line, how they get there, where the camera is, and what is drawn beforehand |

A new conversation without directions fails a test (`tests/talks.test.ts`). The same test draws every line of all of them on five sizes of screen, and looks whether whoever speaks can be seen.

### The story

Three documents say what is true and why: [STORY_AUDIT.md](STORY_AUDIT.md) (what there was), [NARRATIVE_BIBLE.md](NARRATIVE_BIBLE.md) (the world, five acts, factions, choices, endings) and [CHARACTERS.md](CHARACTERS.md). Read those before writing a line.

`src/core/saga.ts` and `src/core/acts.ts` hold the text: thirteen chapters in five acts, one for every place and one below them all, that together answer twelve questions. Who are you, and why does everybody seem to have forgotten something?

- A chapter opens with a card, has short scenes at some of its stages, and closes with what the boss had been keeping. Fourteen remembered moments are films (`src/ui/film`).
- Twelve questions run through the chapters. Each has at least three clues, spread over scenes, memories and talks. The story book keeps the clues and says when a question is answered.
- Eight times you decide something about somebody else. No answer pays better than another. It comes back later in what people say, and the book keeps it in plain words.
- Under the First Bell, after stage 120, waits the last fight and the last question. There are three answers, and a fourth for who understood five things (`NEEDS`). Every one of them can still be understood after any choice; a test walks all of them. All endings are worth the same in a fight, and the stair stays, so you can decide again.
- Eighteen papers lie along the road (`src/core/papers.ts`). They are found by winning in the right place, and nothing in the main story needs them.
- The four factions are never enemies. You meet them, and you never fight them.
- During a boss fight one line appears at two thirds and at one third of its health. It is not spoken and stops nobody.
- At stage 120 you may type your name. It stays on the device and is cleaned like everything else in a save.
- Edda, a lamplighter from Candlewick, lost her son on the night the story turns around. Her part runs from chapter 2 to the end.
- What the fourth Warden says in a memory is burned away until you know who that was. Then the same words can be read, and heard.
- Everything is spoken. Tap to go on, or let it go on by itself. You can go back a line, and choose the size of the letters.
- The story book shows a whole chapter on one page and can read it to you. Tap a line to hear the story from there. You can also watch it, from the first scene to the last.
- Everything can be read again in the story book, by the fire or from the road. Players from before this story get the parts of the places they have already passed. Scenes that were written later wait in their own chapters, with a number, and can be heard one by one.

- After a defeat someone at the fire says something. The first defeats also open new talks.
- Every creature has three memories, at 10, 40 and 120 wins together. Each gives 1 insight, 4% damage and 4% health.
- At stage 60 the player chooses once: hold the Knell together (+8% health, Mourne comes home) or let it rest (+8% damage, Mourne leaves and writes).

## Goals and rewards

The flag next to the main goal opens everything side by side. All of it lives in `src/core/book.ts`.

- **Now**: three tasks from Bram (from stage 8). Always three different ones, without a clock. They pay essence, goods, insight or a key in turn.
- **Next**: the one main goal.
- **One day**: Pim’s book. Ten tracks with seven steps each; the last two are meant to take months. Every step gives rift keys, insight and a small permanent bonus.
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

## The second night

- Stages 61 to 120 pass through the same six places under a cold moon. The landscape, the Wraiths and the story are new. These are the oldest ones, who could not be heard before the Knell beat again.
- Six new bosses (`NIGHT2`) each have a law of their own, see "Every boss has a law".
- Elites, and about a third of the ordinary Wraiths with a trait, change that trait at half health.
- Hearth 10 is the last one, so levels stop. The road climbs gently after stage 60 (`LATE_SLOPE`); strength then comes from stars, skills, charms and the book.
- Clearing stage 120 brings a Knellkeeper home, the rarest kind there is. After that the nights alternate without an end.

### The torn page

Whoever hears all of Wren's journal and twelve memories finds a page that was torn out. It leads to one last fight, always a little above your own best stage. It pays once: a walking stick that makes Perfect strikes stronger for good.

### The Long Watch

- From stage 15. Every week (Monday, UTC) there is one rule and six borrowed creatures, the same for everybody. You pick three and hold out for up to 25 waves.
- Your own collection does not matter, so a new player and an old one play the same puzzle.
- Prizes at 5, 9 and 13 waves, once a week. Weeks differ in rule, never in prizes, so missing one costs nothing special.
- Scores stay on the device. An online ranking needs a server and protection against cheating.

### Letters: a duel with a friend

- From stage 3, with three creatures. You choose three of yours and one of the six rules of the road, **beat them yourself**, and send them as a link. A friend fights them with three of their own, whenever it suits them, and their answer brings both results back.
- **Even for everybody.** You bring your own three exactly as they are, and the other three are made about as strong as yours: `evenLevel` in `src/core/duel.ts` plays the fight a few times out of sight and picks their level. So a level or a charm more wins nothing here, and the same letter is as hard for a beginner as for a collector. A test compares the two. (At first everybody was set to level 50 instead. Nobody understood why their creatures were suddenly somebody else, so that is gone.)
- **It says what it is.** Above every letter stands one box: a friendly fight, three against three, what it pays, and that losing costs nothing.
- **They come in their own colours.** Somebody else sees your regalia, and a creature that wears them makes an entrance. This is what looks are for, and it is the only thing about them that counts.
- Fewer rounds comes first, then how many are standing, then health. Only your best try is kept, trying is unlimited, and nobody hears about a loss.
- Strength: simulated players of 48% Perfect win about four in five of the first tries and never less than two in three, whatever the rule, usually in 7 to 15 rounds. Winning is meant to be likely; doing better than the other is the contest.
- **Letters from home.** Six people write once each (Rook at 7, Jory at 12, Pim at 18, Ilse at 26, Wren at 36, Hale at 48), one for every rule, so there is something to answer without a friend who plays. Wren's was hidden before he died.
- Pays one key for the first letter sent, one for the first answered, and one key plus a little insight per letter from home, all once. Sending letters must never be work.
- The whole letter is behind the `#` of the link, so it reaches no server of ours. It holds creatures, looks, a rule, a result and the name you signed with. `read` in `src/core/letters.ts` rebuilds it field by field and refuses everything else.
- **Limits.** Without a server somebody can forge a result; between friends that is their own business, and it is the reason why there is no ranking. On an iPhone a link opens in Safari, which cannot see the game on the home screen, so a letter can also be pasted.

## Sanctuary

Twenty plots that open with the Hearth: five at first, eight after an evening, and the last ones only at its highest level. There is always more to build than there is room for, so somebody has to choose. Whoever has built more in an older save keeps it. The Hearth also sets the highest level for creatures and buildings.

- **Neighbours:** buildings help or hinder the ones next to them. Moving is free, so trying things costs nothing.
- **Workers:** creatures that are not on the team can work. A matching element works best.
- **Effect on fights:** damage, health, elements, flasks, charms, siege support and the Descent all come from buildings.
- **Fights speed up building:** each win takes 45 seconds per Hearth level off the work.
- **Strays:** once after every new stage from 2 to 9, two short waves at the gate. They start gentle and come back stronger after every stage: the second wave brings two at once from stage 3, and false signs on some stages from 5 on. It costs nothing to lose, and after every lost try a part of them goes home, so the gate always gives way in the end. The first one you win gives a regalia set of your choice.
- **Sieges:** every six hours, from stage 10. The Watchtower helps. You choose how to meet one:
  - **Hold the gate:** three waves of [Beatstiary](NIGHT.md#in-wardbound-the-siege), about two minutes in time with the music, the last one with a boss. Your team stands at the gate, the Hearth gives light, the Watchtower shoots every bar. Whoever you ward off perfectly five times or more may stay afterwards: you choose one, as a new creature or a copy. Until you have held it once, a loss costs no waiting.
  - **Fight them:** turn by turn, as before, with a chance of a charm.
  - Both pay the same: two rift keys, essence, timber and stone. More Perfects give up to double essence, as Resonance does in a fight. Whoever finds the gate easy can swear [vows](#vows) before it.
- **Expeditions:** creatures travel for hours and bring back goods, keys and charms.

### Homes

Everybody starts in a tent (`src/core/homes.ts`). You build them a hut, a cottage, a house, and a house with a garden, one home at a time, next to the ordinary buildings. The Hearth decides how far you can go, and every home of the same kind makes the next one 15% dearer. When a home is finished somebody has something to say about it, and they open up: that is what the later favours wait for. A garden counts as two hearts.

All homes together are a number, *comfort*, and that makes the village grow: a clothes line, a bench, lanterns, flower beds, a paved path, a pump, a market stall, a pole with ribbons, a clock, and in the end a name on the road. Each step can be seen on the map and gives something small for good. With an hour a day somebody has three or four of the ten steps after a week.

### Supper

Every ten wins you decide who sits next to whom (`src/core/supper.ts`). There are 28 pairs of eight people, and each pair has one conversation that you hear nowhere else (`src/core/table.ts`). A new pair gives insight and at 3, 8, 15 and 28 pairs keys and something for good. A pair that has already talked gives essence. The pot holds three suppers, so staying away costs nothing.

## Long-term

- 60 story stages in six regions, then the same road at night, without end.
- The Descent: floors without end, one gift out of three after each floor, wounds stay. Every floor stands 2.4 levels higher and its blows reach 5% further; the boss on every tenth floor has 60% of the health it would have on the road (`DEEP`). It begins where the road is, except around stage 60, where the road climbs faster than anybody grows (`deepStart`). In the middle, simulated players get to floor 11 to 19 between stage 20 and 66, and to floor 18 to 26 after that. After a fall you read what would have helped.
- 100 creatures in five rarities (22, 31, 22, 18, 7), stars from copies, Gilded colours. See “A hundred creatures”.
- Jory’s dice: a press-your-luck game without stakes. See “Jory’s dice”.
- 16 charms, 36 skills, 45 goals followed by endless ones.

Simulated players (three sessions of 20 minutes a day) beat the first boss within an hour, and after four weeks they stand between stage 83 and 126. The story ends under the First Bell, after stage 120.

## Reasons to come back

- **The guest at the gate** (from stage 4, `src/core/gate.ts`). Somebody stands there and goes when you look. You pick one of three sets of prints, read a hint and leave one of three foods out. It only comes closer while you do something else, also when the game is closed. The right food is two steps, any other is one. A Rare needs 5 steps, an Epic 12, a Legendary 40; Mythics never come this way. The reward is certain, so this is a question that stays open and not a gamble.
- The waits are 10 minutes, then 1 hour, then 4, and 6 from then on. So there is something to find on the first day and again that evening. The introduction waits for a quiet moment, because every early stage already has its own scene.
- It never goes back a step and never leaves. A bowl left alone for a month is worth exactly as much as one left for six hours.
- **Leaving:** the bowl sheet lists what goes on without you (`src/core/ahead.ts`). **Returning:** what has happened, one of the people says something kind (never where you were), and after 20 hours a reminder of the chapter, its open question and the next goal.
- There are no login streaks and no daily rewards that run out.
- **The bell.** Under a bowl you have just put out, you can ask to be told when it is empty. One message, and one more two days later if you did not come. Never at night, at most twice in 24 hours, never about anything else. On an iPhone this works from the home screen.

## Where people stop

- The game keeps a diary in the save (`src/core/journey.ts`): visits, minutes, when each stage was cleared, fights lost since the last new stage, and the screen at the last save. **Nothing is sent before a player says yes.** What a player can pass on holds no name and no date, only minutes since the start. It is copied or shared by hand under Settings, *Tell how it goes*, with a few questions.
- Open the game with `?test` behind the address for testers: they get a button on the road and are asked once after a quarter of an hour.
- `npx vite-node tools/journey.ts codes.txt` turns many of those messages into one overview: how far people came, where they are now, the slowest stages, what nearly made them stop.
- **Counting, with a yes.** After stage 2, at a quiet moment, the game asks once whether it may count your steps (`src/core/link.ts`, `src/ui/link.ts`). Yes and No are equally large, the question shows what would be sent, and no is remembered too. With a yes the diary goes to our own server (`server/`), under a random number that never enters the save code. Switching it off in Settings wipes it there.
- **The page for the makers** (`owner.html`) shows the same sums as the tool: the step where most people are lost, how far they came, where they are now, the slowest stages, and letters. It opens on the people who have not been seen for a week, because those are the ones who stopped. Everybody who says no or leaves before stage 2 is missing, so the real loss at the start is bigger than it looks.
- All of this is only there when the build was given a server. Without it the game asks nothing and talks to nobody.

## Keeping a game safe

- A spare copy from the start of the last visit is used when the save is damaged. When the browser refuses to save, the player is told after the first win.
- Safari may clear a site that was not opened for a week, but not one on the home screen. The game offers that once, when there is something to come back for. On an iPhone the home screen has its own storage, so the game is copied first and pasted there.

## Without a connection

- After one visit with a connection the game opens without one (about 1 MB, `tools/offline/worker.js`). Voices and music are about 75 MB, a lot on mobile data, so the game asks once per device whether they may come along, at a quiet moment after stage 2. The answer can be changed under Settings, *Without a connection*. It used to be only there, and the first player who took the game on a plane heard nobody speak. Whoever plays without them hears once why it is silent. Beatstiary offers only the music.
- With a connection the newest page always wins. Without one, or when nothing answers within three seconds, the kept version opens.
- A build is kept whole or not at all: every file is checked against its sum, so a half-published version is never kept. Voices travel in twelve parts, and only a part that changed is fetched again.
- What needs a connection: sending something to the makers, the bell, and handing over a letter. A letter can be written and copied without one.
- Safari and the home screen each keep their own files, so it has to be done where you play. Tested in Chromium with the server switched off, not on a real iPhone.

## Promises

- Rift odds are shown in the game. Legendary or better is guaranteed within a fixed number of rifts.
- **Never pay to win.** Nothing that gives strength, speed, luck or tries is for sale: not for money, not for a bought currency, not for watching advertisements. A test plays whole fights with and without every skin and demands the same result.
- Keys are never sold. Anything sold later is cosmetic. You always see exactly what you buy, on your own creature, before you buy it.
- No energy, no lost progress after a defeat, no punishment for staying away.

## Sound

- Thirty-seven pieces, written out in `tools/music/score.py`. The old ones grow from the same three notes and a rest: the heartbeat that is one beat short. After the ending the home song gets its fourth beat. The flute in it is Wren's: after stage 30 there is a hole where it was. Each of the four last endings has its own version of home.
- **No loop for hours.** `src/ui/tunes.ts` decides what plays. Every place has a list. A fight never opens like the last one there and begins in another part of the piece, a boss has three pieces to choose from, and on the map a tune is followed by a few seconds of nothing and then by another one. In a simulated hour of play somebody hears 15 to 17 different pieces, and the most common one a fifth of the time. Before, it was four pieces, and one of them for 70% of the hour.
- **Under a conversation** lies a piece that suits it: warm, heavy, hopeful or plain. `tools/music/beds.ts` works that out from the direction of the voices, so music and voice always mean the same thing. It writes `src/core/beds.ts`.
- 28 voices, made with an open speech model that runs on our own computer. Every line has **direction** in `tools/voice/direct.json`, as an actor would get it: a mood per sentence, and the words that matter. `tools/voice/direct.py` turns that into pace, pitch, pauses and loudness per part of a sentence, `tools/voice/speak.mjs` records it, and `tools/voice/master.py` finishes it. A test fails when a line has no recording, or a recording has no line. `tools/voice/README.md` tells how to add one.
- Whatever a sound tells is also on the screen (`Line.note`), so the story works without sound.
- Songs and lines are loaded when they are needed, not at the start.

## How it looks, on a phone and on a pc

There is one look, made in `src/ui/kit`, and every screen has it: phone, tablet and pc, both games, every window and every fight. A phone and a pc differ in where things stand, never in what they are made of.

**The idea.** The world fills the whole window. What you read is paper, what stays in place is oak, what you press is lamp gold, and everything else is the world. In a window something sunken is information, something raised can be pressed, and a rim of lamp gold means picked or waiting.

- **The world is the page.** The road is a painted map per country, with the chest, the letters and the stray standing on it. A creature stands life-size in the country it comes from. The sanctuary, the banners of the skills and the shaft of the Descent fill the window as well. A fight has no frame at all.
- **A phone held upright.** At the top hang a board with what you own and a note with what to do next, at the bottom lies the belt with the five pages. The page itself is a sheet of paper over the lower part of the world: swipe it up to read on, and the world stays in sight above it (`sheet.ts`). The Road is the exception. Everything you need there fits without scrolling, so it is a card that does not move.
- **A phone on its side.** The belt stands at the left, the sheet at the right, and the world lies between them. In a fight your team is under the left thumb and the moves are under the right one.
- **A pc or a tablet on its side**, from 960 px wide and 521 px high. What you need to read lies beside the world, on one board that belongs to that page. A tablet held upright is laid out like a phone, only larger.
- **One size of dot.** Boards, letters and drawings share one grid, which is always a whole number of the dots of the screen (`dress()` in `skin.ts`). On a phone one dot is about two pixels, so it depends on the screen as well as on the window: look at a phone with its real density. The letters are Jersey 10 and Jersey 20, two free pixel fonts, with only the height of a line changed (`tools/letters`). The names of both games are drawn dot by dot (`letters.ts`), and so is every icon (`icons.ts`). `tests/name.test.ts` draws WARDBOUND at every size a screen can ask for and checks that every letter is whole.
- **The name of a creature** never touches its frame. A long one, such as Willowmother, gets smaller letters, and only that one: `named()` measures how wide a name is and the end of `phone.css` does the rest.
- **Fingers.** Everything you touch is at least 44 px high, also where the drawing is smaller. At 320 px wide a few are 35 to 41.
- **Size.** Everything is written in px and shipped in rem (a small plugin in `vite.config.ts`). A phone has 16 px to the rem. On a tablet and on a pc the rem grows with the window, so text and buttons are as large on a wide screen as somebody a metre away from it needs. The same plugin gives the kinds of screen a name for the style sheets: `@wide`, `@small`, `@lying`, `@broad` and `@upright`. In the code they are `big()` and `lying()` (`gear.ts`).
- **Where the style is.** `base.css` has the letters and colours, `gate.css` the gate, `main.css`, `windows.css`, `tale.css` and `pages.css` what everything is made of and how a pc lays it out, and `phone.css`, the last one, how a phone does.
- **Keys.** 1 to 5 for the pages, Enter to fight, the arrows to walk along the road and from button to button in a window, Escape to close. In a fight: A S D F for the moves and the wards, B for a bind, H for the flask, E to end a turn, the arrows or Tab for whom you hit and who is next, R for the law of a boss and T for the rules of a stage. They are printed on the buttons, and listed under Settings, How to play. Keys go by the letter that is printed on them and figures by their place, so a French or Belgian keyboard works as well; there Q does what A does, and the button says so (`src/ui/keyboard.ts`). Together with Ctrl or Cmd a key belongs to the browser.
- **Words.** The tutorial says click where a phone says tap, and has its own sentences and recordings where something stands in another place (`src/core/desk.ts`, `click.ts`).
- **Quiet moments.** While nothing goes on, the pictures of the other pages are drawn already (`warm.ts`), so they open at once.

A page is the same page everywhere: the panel in `src/ui/panels.ts` or `home.ts` makes the parts, and `kit/` puts them in their place. Whatever is added to the game has to get a place at both sizes.

## Structure

| Path | Contents |
| --- | --- |
| `src/core/data.ts` | All content and numbers |
| `src/core/fight.ts` | Rules of a fight, enemy waves, Auto |
| `src/core/laws.ts` | The law of each boss: numbers, texts, labels |
| `src/core/calc.ts` | Derived numbers |
| `src/core/actions.ts` | Everything a player can do, time passing |
| `src/core/state.ts` | Save format, checks, migration |
| `src/core/goals.ts`, `src/ui/guide.ts` | The goal bar, and the glow that leads new players |
| `src/core/saga.ts`, `src/ui/story.ts` | The storyline: chapters, scenes, memories, questions; how they are shown |
| `src/core/acts.ts`, `papers.ts`, `src/ui/below.ts` | The five acts: scenes, choices, endings, papers; the stair and the last question |
| `src/ui/film` | Films: people, places, sounds and light, on the clock of the voice |
| `src/ui/reader.ts`, `src/core/voice.ts`, `tools/voice` | Talking, reading and listening; which recording belongs to a line; how the voices are made |
| `src/core/olddays.ts`, `vows.ts`, `lessons.ts`, `course.ts` | Memories, keepsakes and lamps; vows; exercises and tours; the full tutorial |
| `src/ui/audio.ts`, `tunes.ts`, `src/core/beds.ts`, `tools/music` | Music, effects and voices; which piece plays when; the score of every song |
| `src/core/folk.ts`, `advice.ts` | What people do, their favours and hearts; which team Hale would send |
| `src/core/arrive.ts`, `homes.ts`, `supper.ts`, `table.ts`, `warm.ts`, `src/ui/village.ts`, `homeart.ts` | When people come; homes and the village; suppers and what is said there; how it is drawn |
| `src/core/tale.ts`, `book.ts` | People, talks, memories, the hidden lesson; tracks, bounties, trophies |
| `src/core/ways.ts`, `roadside.ts` | Splits in the road |
| `src/core/weekly.ts` | The Long Watch |
| `src/core/letters.ts`, `duel.ts`, `pen.ts`, `src/ui/letters.ts` | Letters: the link, the box, the even fight, letters from home |
| `src/core/gate.ts`, `ahead.ts`, `src/ui/gate.ts` | The guest at the gate; what goes on while you are away |
| `src/core/link.ts`, `src/ui/link.ts`, `public/bell.js` | What a player said yes to, counting, the bell |
| `server/`, `src/owner/`, `src/core/stats.ts` | The server, the page for the makers, the sums |
| `src/core/journey.ts`, `src/ui/report.ts`, `tools/journey.ts` | The diary: where people stop, how they tell it, the overview |
| `src/ui/keep.ts` | Home screen, moving a game, warning when nothing is saved |
| `src/ui/offline.ts`, `tools/offline` | Playing without a connection: the row in Settings, the worker, the list of files |
| `src/ui/battle.ts`, `scene.ts`, `timing.ts` | Battle flow; what moves on the field, and the clock of the rings. Drawn in `kit/fight.ts` |
| `src/ui/yard.ts`, `home.ts` | Who walks where in the sanctuary, and what you can do there. The land is drawn in `kit/stead.ts` |
| `src/ui/fireside.ts`, `portraits.ts`, `wayside.ts`, `ledger.ts`, `watch.ts` | Campfire, splits, goals, weekly challenge |
| `src/ui/road.ts`, `panels.ts`, `app.ts` | Map, other tabs, frame |
| `src/ui/kit`, `src/ui/gear.ts`, `src/ui/keyboard.ts` | The look of both games on every screen, and what the rest of the game may ask of it; what a key means on another keyboard |
| `tests/sim.ts` | Simulated players used to balance the game |
| `tests/lab.ts`, `docs/RESEARCH.md` | What each part of a fight is worth, how that was measured, and why the rules are what they are |

`src/core` knows nothing about the screen, so rules can be tested without a browser. Saves are rebuilt field by field, because a pasted save code can contain anything.

## A hundred creatures

- `src/core/bestiary.ts` holds the 42 that joined the first 18, `src/core/nightfolk.ts` the forty that came later. A **kit** (four per role) decides how one fights, its element adds the flavour (burn, weaken, leech, break, expose), and the passive, names, line and three memories are its own. Every element has every role.
- `src/ui/menagerie.ts` and `src/ui/nightlook.ts` draw them: three forms and four idle frames each, all made of shapes. Lists only draw one frame (`still`); the other three are drawn when a creature has to move. A test checks that nobody falls off the edge of their own picture.
- **By day:** sixty, ten in each region. **After dark:** thirty who only come out on the second walk along the road, five in each region (`NIGHT_KIN`), from stage 61, 71, 81, 91, 101 and 111 on. Before that no rift, stray or guest can bring them, whatever their rarity. **Off the road:** ten who live nowhere on it. Six have a floor of their own in the Descent (`DEEP_AT`: 7, 13, 19, 24, 28, 33) and stand there as a stray until you have bound them. Four only come to the bowl at the gate, and leave prints that nobody else makes (`BOWL_PRINT`). Once you know one of the ten, rifts can bring copies.
- **You always know where to look.** A shadow in the collection says where somebody lives, or from which stage on (`src/ui/whereabouts.ts`). The page before a trip down says on which floor somebody lives that you do not know, and in the shaft a dark shape stands in front of a small light there.
- **Album:** seven pages: ten and five for each region, and ten off the road. The ten of a region pay 5 rift keys once and +5% damage and health for good, the five after dark 5 keys and +2%, the ten off the road 10 keys and +3% (`pageWorth`).
- **Wish:** with 22 commons a certain one would take very long, so the player may name one. When its rarity comes up, half the time it is that one. The odds sheet says so.
- The bonus per kind counts in full for the first 18, for a third up to 60 and for a sixth after that, so a big collection helps but never decides a fight.
- Beatstiary, and the weekly trial that lends you creatures, keep to the first sixty (`DAYFOLK`).

## Opening the Rift

`src/ui/rift.ts` decides what happens when, `src/ui/kit/rift.ts` draws it. The result is known and saved before anything moves, so closing the game loses nothing.

- **The ring climbs.** It lights once for every rarity, and stops at the best one you have. With one key a Common stands there after 0.7 seconds, an Epic after 2.9, a Legendary after 4.2 and a Mythic after 5.9.
- **Ten cards** are dealt out of the ring and turn from the most common to the rarest.
- **From Epic on** somebody comes through: first a shape in the light, then the creature, large, with its name and what it is below it, or beside it when the phone lies on its side. It waits for you. With Legendary and Mythic the ring breaks and gold rains down.
- **It never pretends.** The ring does not climb past what you have, does not stop just short of something better, and says nothing about what you nearly had. That is the difference between a surprise and a slot machine.
- **It is yours to hurry.** Every tap or Enter goes one step further. With reduced motion there is no shaking and no flashing.

## Jory’s dice

The wish was for something with the thrill of slots or dice. Slot machines and betting push a game into adult ratings and, in some countries, into gambling law, even with play money. So the thrill is kept and the bet is gone:

- **No stake.** Every eighth win earns a game (from stage 7, 20 can wait). Games cannot be bought, with anything. The only thing at risk is the pot of the game itself.
- **Three real dice.** They tumble over a table (`src/ui/die.ts`), and what lies on top is what counts: add up the pips. There is one thing to learn: where the one would be there is a skull, which gives nothing and puts out one of three lanterns. When all three are out the pot is gone, and Jory still pays a little essence. Three the same go straight to the top.
- **Six prizes** at 15, 30, 50, 65, 90 and 120 points: essence, goods, insight, a rift key, a key with a charm, and at the top a creature you have not met.
- **One choice at a time.** The screen shows what is yours if you stop now, what comes next and how far that is, and the chance to lose the pot.
- **Honest:** the exact risk of the next throw is always shown, and a test checks it against 60,000 throws. A throw is saved before it is shown, so reloading changes nothing.
- Measured: someone who stops when one lantern is left goes home empty-handed 1 in 5 times and reaches the top 1 in 14 times. Always throwing on reaches it 1 in 7 times and loses the pot the other 6.
- Before a store release: declare it in the age-rating questionnaire. If games could ever be bought for money, directly or through another currency, this would have to go.

## The long grind

The first evening is generous, after that every rare find is an event. Measured with the test player at one hour a day (`tests/sim.ts`):

| | |
|---|---|
| Rift odds | Common 76%, Rare 19.2%, Epic 4.2%, Legendary 0.55%, Mythic 0.05%. Legendary or better within 80 rifts, 4% of those Mythic. Skills raise the best three. |
| Where from | Commons and Rares only from places already reached. Epics and better from anywhere. |
| Rift keys | About 50 on the first day, then about 15 to 20 a day |
| Gilded | 0.8%, twice that for strays |
| Main story (stage 60) | about 15 days at three quarters of an hour a day |
| Second night (stage 120) | about 9 weeks at three quarters of an hour a day |
| All Legendaries, wishing each time | about 10 weeks |
| Every creature, wishing each time | about 11 months: the Mythics decide |

The grind may never become a reason to sell shortcuts: keys, creatures, dice and time are not for sale.


## Regalia

A regalia set is a complete look that any of the hundred creatures can wear, in all three forms. It is not a new colour: the body is painted in a new, moving material, something large is built behind and on top of the creature, small bits drift off it, every hit has its own impact, and an ultimate opens with the creature crossing the screen.

| Set | What it is | How you get it |
| --- | --- | --- |
| Black Sun | A burning eclipse, living shadow and a rim of light | Shop later |
| Starborn | A moving galaxy, orbiting moons and falling stars | First gate, or shop later |
| Seraph | Beating wings of light, a halo and drifting feathers | Shop later |
| Heart of the Forge | Obsidian skin, flowing lava and a crown of fire | First gate, or shop later |
| Rose Window | Living stained glass and a turning window | First gate, or shop later |
| Grand Clockwork | Brass plates, turning gears and a winding key | Shop later |
| A Thousand Springs | Porcelain mended with gold, and a cherry tree in bloom | Hear 25 memories |
| Winter Crown | Cut ice, a crown of frost and falling snow | Win stage 120 |
| Moonlit Water | Skin like a still lake, a great pale moon and moths | Win 12 moons |

- Regalia never change a number in a fight, and a test guards that.
- **One set is free.** The first gate you hold, from stage 2, lets you choose between Heart of the Forge, Starborn and Rose Window. You see it on your own creature before you choose. Choosing for yourself [raises motivation](https://pubmed.ncbi.nlm.nih.gov/18298272/) (41 studies).
- **Where you put it on:** open a creature and tap the shirt under its picture. The wardrobe shows all sets, and how to get the ones you do not have.
- There is no shop and no payment yet. The other shop sets are locked and say so. Whoever wore some while everybody could try them keeps those. A save that claims an unearned set loses it on loading. A save lives on the player's device, so real purchases need to be checked with the store or a server, not with the save.
- **One wearer at a time.** A set fits all creatures and all three forms, but it is one set of clothes: whoever you give it to, takes it over from the one who wore it. So choosing who wears it means something. New creatures can wear every set you have.
- Gilded stays something you can only find. A creature in regalia is still Gilded underneath.
- With reduced motion, or with shake and flashes switched off, the ultimate entrance is skipped.
