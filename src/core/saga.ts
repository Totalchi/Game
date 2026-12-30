import type { Line, Reply, Who } from './data';
import { ACT_STORY, AFTER } from './acts';
import type { State } from './state';

/**
 * The story of the road. What really happened, so that every scene agrees with it:
 * The Knell beats in four. Thirty years ago four Wardens went down to hold it: Wren, Hale, Mourne and one who carried the fire.
 * The floor gave way under Mourne. The fourth let go of the fire for one heartbeat to catch her, and in that heartbeat the city of
 * Candlewick burned. Unable to live with it, the fourth burned their own name in the Pale Pyre, so that nobody would have to forgive them.
 * Everyone forgot. What is left when a name burns is a stray: a Wraith that kept its colour. That is the player. Wren wrote "we four" in his
 * journal, looked for thirty years, and found them asking an oak whether it was lost.
 * Edda lit the lamps of Candlewick. Her son Osk, eight years old, was one of the four hundred and twelve who died there. Before the fourth burned
 * their name, they carried people to the Ferryman's boat for ten nights, Edda among them, and went back to look for Osk. The flame in her lantern,
 * which she never lit herself, is what is left of him. She does not forgive the player, and nobody in the story says that she should. She gives them half of the lamps.
 */
const l = (who: Who, text: string): Line => ({ who, text });
const wraith = (sp: string, as: string, text: string): Line => ({ who: 'wraith', sp, as, text });
const ask = (who: Who, text: string, ...replies: Reply[]): Line => ({ who, text, ask: replies });
const re = (id: string, say: string, ...then: Line[]): Reply => ({ id, say, then });
const when = (id: string, x: Line): Line => ({ ...x, if: id });

/**
 * Keys: "r0".."r12" on entering a place, "s4" after clearing stage 4 for the first time, "b0".."b11" after a boss falls,
 * "x5" what is said after a vision, and a few words when something opens.
 */
export const STORY: Record<string, Line[]> = {
  // ---------------------------------------------------------------- 1. One, two, three
  r0: [l('wren', 'You can hear it, can’t you? That slow beat. The Knell. The world’s heart.'), l('wren', 'One. Two. Three. …And then it waits. It never used to wait.'), l('you', 'What is it waiting for?'), l('wren', 'If I knew that, I’d have brought it along. I’ve only got sandwiches.'), l('wren', 'You are a Warden now. Your creatures fight beside you. The Wraiths ahead are what the Knell lost its grip on. Come, I’ll show you how to calm them.')],
  s4: [l('you', 'That last one looked at me before it fell. As if it knew me.'), l('wren', 'Did it.'), l('wren', 'They were all somebody’s something. A hearth, a song, a dog. The Knell held them together. It’s letting go.'), l('you', 'So when I hit them…'), l('wren', 'You don’t hit them to hurt them. You hit them to remind them. There’s a rhythm to it. Find it, and they stop being afraid.')],
  s5: [l('edda', 'Mind the ladder.'), l('you', 'What are you doing?'), l('edda', 'Lighting the lamps. What does it look like?'), l('you', 'But there’s nobody here. This place burned down thirty years ago.'), l('edda', 'I know when it burned down. I was on this ladder.'), l('wren', 'Evening, Edda.'), l('edda', 'Warden.'), l('you', '…She doesn’t like you.'), l('wren', 'No. She’s one of the very few people with a good reason.')],
  s6: [l('you', 'There are four hooks by the sanctuary door. Who hung their coat on the last one?'), l('wren', 'There’s mine. There’s Hale’s. There’s Mourne’s.'), l('you', 'That’s three.'), l('wren', 'So it is.'), l('you', 'There’s dust on the other three. There isn’t any on the fourth.'), l('wren', '…I wipe it. Every morning. I’ve never once asked myself why. Eat something. It’s a long way up.')],
  s7: [l('wren', 'Smell that? Bread, under all this ash. This was Candlewick. Nobody saw the trouble with that name until later.'), l('wren', 'She’s close. Be kind, if you can. If you can’t, be quick.')],
  s8: [l('you', 'How many lamps are there?'), l('edda', 'Four hundred and twelve.'), l('you', 'That’s a lot, for one street.'), l('edda', 'It’s not how many lamps there were. It’s how many people there were.'), l('edda', 'I do them all before I go to bed. It’s a long evening.'), l('you', 'Can I help?'), l('edda', 'You’re a Warden. You lot have helped.')],
  s9: [l('you', 'How does a whole city burn?'), l('wren', 'From the inside. Every candle and oven and pipe, all in one breath. As if somebody had let the fire off its lead.'), l('you', 'Who let go?'), l('wren', 'Thirty years, and you’re the first to ask it that way round.')],
  b0: [wraith('kilnback', 'Old Kilnmother', '…You came back.'), l('you', 'I’ve never been here before.'), wraith('kilnback', 'Old Kilnmother', 'You said you would. “Keep them warm,” you said. I’ve kept them warm. Is it out? Is the fire out?'), l('wren', 'It’s out, old girl. It’s been out for a long time. You can sit down now.'), l('wren', '…The old ones get muddled. She was here before the city burned. She only ever wanted someone to put the fire out.'), l('you', 'She was looking at me, Wren. Not at you.'), l('wren', 'Was she.'), l('you', 'When she fell, the Knell got louder.'), l('wren', 'Good. Then it’s working. Go north, to the water.')],
  // ---------------------------------------------------------------- 2. The fourth hook
  r1: [l('hale', 'Turn back, Warden. The drowned are quiet at last. You are only waking them.'), l('you', 'Who are you?'), l('hale', 'Someone who learned the same trick as you, and wondered if she should have.')],
  s11: [l('you', 'You were a Warden. You and Wren. Why did you stop?'), l('hale', 'One night he was so tired that he asked me to hold it. Only until the morning.'), l('hale', 'I heard all of them, Warden. Everyone who has ever been forgotten. All night long, very politely, they asked me who they were.'), l('hale', 'In the morning I gave it back to him. Then I walked until I came to water.'), l('you', 'What did you tell him?'), l('hale', 'That I disagreed with his methods.')],
  s12: [l('hale', 'You hold your stick like somebody I used to know.'), l('you', 'Who?'), l('hale', '…I have no idea. Is that not strange?')],
  s14: [l('you', 'There are bells under the water.'), l('hale', 'You are not the first Warden to walk here with an open mouth. Close it. Listen for the one that is out of time.'), l('you', 'None of them are. There’s just one missing.'), l('hale', '…Say that again?')],
  s16: [l('edda', 'He sits there and he looks at that road all day long. Your teacher. He’s waiting for someone.'), l('you', 'For who?'), l('edda', 'I asked him once. He said, “I’ll know when I’ve forgotten to look.” What sort of an answer is that?'), l('you', 'You talk to him, then.'), l('edda', 'I tell him when his gutter’s blocked. That’s not talking.')],
  s17: [l('hale', 'He was king of three streets and a fish market. He was very good at it.'), l('hale', 'When the sea came, he counted everyone twice.')],
  s19: [l('you', 'There’s a picture on the temple wall. Four people, holding up a bell.'), l('hale', 'Three.'), l('you', 'Look again.'), l('hale', 'One of them is burned away. That is not part of the picture, Warden. That was done to it.')],
  b1: [l('hale', 'You could have finished him. You sat with him instead.'), l('you', 'He was holding the temple up. All this time.'), l('hale', '…I did not know that.'), l('hale', 'Eleven years I have told people to leave him be. I thought that he was the danger. I never went close enough to see what he was carrying.'),
    ask('hale', 'Why do you do it? You owe them nothing.', re('q1a', 'Somebody should.', l('hale', 'Somebody. Yes. It is always somebody, and never anybody I can name.')), re('q1b', 'It feels like I do.', l('hale', 'Owe them? …Careful. I believe that is how it started with us.')))],
  // ---------------------------------------------------------------- 3. What Wren wrote down
  r2: [l('wren', 'Slow down in the Rotwood. Things grow back here, but never as what they were.'), l('wren', 'I’m a bit like that myself lately.')],
  s22: [l('wren', 'I put four cups on the table again this morning.'), l('you', 'There are two of us.'), l('wren', 'I know. My hands go to the shelf for me, and they come back with four. Thirty years of it. Hands are stubborn.')],
  s23: [l('wren', 'My knees say rain. My ears say nothing at all, which is new.'), l('you', 'We can go back.'), l('wren', 'We can’t. But it’s nice of you to lie.')],
  s24: [l('ilse', 'Give me your hand, love. That’s an old burn, there, on the thumb.'), l('you', 'I’ve always had it.'), l('ilse', 'Nobody’s always had a burn.')],
  s25: [l('wren', 'If I forget something before the end, it’ll be in the book. I write it all down, every night.'), l('you', 'Why every night?'), l('wren', 'Because once I didn’t.')],
  s26: [l('edda', 'You’re dying, then.'), l('wren', 'So I’m told.'), l('edda', 'I had a speech for this. I’ve had it ready for thirty years. It was very good. You’d have wept.'), l('wren', 'I’d like to hear it.'), l('edda', '…No. It doesn’t work on somebody who’s already sorry. That’s what is so infuriating about you.'), l('wren', 'What was his name, Edda? You’ve never told me.'), l('edda', 'You’ve never earned it.'), l('you', 'She left a lamp on your windowsill.'), l('wren', 'She says it’s so she can see what I’m up to.')],
  s27: [l('wren', 'I was going to give you a speech here. I had it all ready.'), l('wren', 'It went: you’re doing fine.')],
  s28: [l('you', 'How do you make it right, a thing like that?'), l('wren', 'You don’t. I tried. I brought her firewood for nine winters. She burned all of it, and never said a word.'), l('you', 'So what do you do?'), l('wren', 'You bring the wood.'), l('wren', 'It isn’t to make it right. It’s because it’s cold. It took me years to see that those are two different things.')],
  s29: [l('wren', 'Listen. There’s a thing I ought to have told you on the very first day.'), l('you', 'Then tell me.'), l('wren', 'After. When it’s quiet. It’s a good one. You’ll laugh, and then you won’t.')],
  b2: [l('you', 'Wren? Wren, the beat is steady. You can rest.'), l('wren', 'It is, isn’t it. Listen to that. You carry it now.'),
    ask('wren', 'There was something I was going to tell you…', re('q2a', 'I’ll carry it. Rest.', l('wren', 'That’s what you said last time.'), l('you', 'What last time?')), re('q2b', 'Stay a bit. Tell me.', l('wren', 'I’d like that. You always did want one more story.'), l('you', 'Always?'))),
    l('wren', 'It’s a nice hill, this. You can see who’s coming.'), l('wren', 'Keep my journal. The jokes are at the back. And mind the pot, I’ve left it on…'), l('you', '…Wren?'), l('you', 'I’ve got it. I’ve got you. You can let go now.')],
  // ---------------------------------------------------------------- 4. Count again
  r3: [l('hale', 'Wren taught me half of what I know. The half with the jokes in it.'), l('hale', 'Mourne was the best of us. She heard the Knell so clearly she could not sleep. Now she wants it to stop.')],
  s31: [l('you', 'Wren wrote “we four”. Four of you went down to the Hollow.'), l('hale', 'Three. I was there.'), l('you', 'He underlined it.'), l('hale', 'Then he was wrong, very neatly.')],
  s32: [l('edda', 'I put one out for him.'), l('you', 'But he wasn’t in the fire.'), l('edda', 'No. He was in it every day after that. I’ve decided that it counts.'), l('edda', 'Four hundred and thirteen. I’ll be up half the night.'), l('you', 'Did you ever give him the speech?'), l('edda', 'I gave it to the hill. The hill took it very well.')],
  s33: [l('you', 'It’s heavier than I thought.'), l('hale', 'Yes.'), l('you', 'How did Wren laugh so much?'), l('hale', 'I believe that was how.')],
  s35: [l('hale', 'I count in threes. One, two, three, breathe. I have done it since the Hollow.'), l('you', 'Why breathe?'), l('hale', 'Because there is a gap there. One has to do something with it.')],
  s36: [l('mourne', 'There is a woman who lights lamps. Four hundred and twelve of them.'), l('you', 'You know Edda?'), l('mourne', 'I know the number. I heard each of them go out. I was lying on my back in the dark, and I counted.'), l('mourne', 'That is what I hear when it beats. All of you think that it is a bell.'), l('you', '…Why did you never tell anyone?'), l('mourne', 'I told everyone. They said that I should count again.')],
  s37: [ask('mourne', 'I can hear you counting. One, two, one, two. Does it not make you tired?', re('q3a', 'All the time.', l('mourne', '…At least you are honest. Wren never was.')), re('q3b', 'Not when someone counts with me.', l('mourne', '…No. No, I don’t suppose it would.')))],
  s39: [l('mourne', 'Ask her how many we were, little Warden. Ask her quickly, so she can’t think.'), l('you', 'Hale? How many Wardens went down to the Hollow?'), l('hale', 'Four.'), l('hale', '…Three. I said three.')],
  b3: [l('mourne', 'You are very loud, little Warden.'), l('you', 'So stop me.'), l('mourne', 'I don’t need to. Everything stops. I am only asking it to be gentle.'), l('mourne', 'I told them there was a beat missing. “Count again, Mourne.” So I counted. Do you know how long a night is, if you count all of it?'), l('hale', 'Mourne. I am here.'), l('mourne', 'I know. I heard you coming. You still walk as if the floor owed you something.'), l('hale', 'I should have believed you.'), l('mourne', 'Yes. …It is too late to be nice, Hale. I had got used to doing without.')],
  // ---------------------------------------------------------------- 5. The burned line
  r4: [l('hale', 'The Pale Pyre. They burned their own names here so that no one would have to grieve them.'), l('you', 'It didn’t work.'), l('hale', 'No. It never does.')],
  s42: [l('you', 'There’s a register. Everyone who came to burn their name had to sign it first.'), l('hale', 'So that somebody would know how many. It is a very tidy sort of despair.')],
  s43: [l('hale', 'They thought that if nobody remembered them, nobody would hurt.'), l('you', 'Pyrelich remembers. It says the names while it burns.'), l('hale', 'Then somebody should tell it to rest its voice. We can carry some.')],
  s44: [l('edda', 'I come here once a year. To read the book.'), l('you', 'To remember them?'), l('edda', 'To find the one who did it. Somebody let go of that fire. Wardens don’t talk, but I can count, and I can read.'), l('edda', 'One line, burned out. They couldn’t even leave a name, so that I’d have something to spit on.'), l('you', 'Maybe they were sorry.'), l('edda', 'I should hope so. And what good is that to me? Sorry and gone. I’d sooner have had them rude, and here, with a ladder.')],
  s45: [l('you', 'Here. Thirty years ago, one day after Candlewick went out. A line, burned right through the page.'), l('hale', 'What is left of it?'), l('you', 'Only the date. There’s a little hat on the seven.'), l('hale', '…I find that I am crying, and I do not know why. How very annoying.')],
  s47: [l('mourne', 'I have done such a lot of threatening. I am so tired of the sound of me.'),
    ask('mourne', 'Turn around. Please. I am asking.', re('q4a', 'I can’t.', l('mourne', 'No. You never could leave a thing alone.'), l('mourne', '…Why did I say that?')), re('q4b', 'Then come with me.', l('mourne', '…Nobody has said that to me in thirty years. Don’t say it if you don’t mean it.')))],
  s49: [l('hale', 'Write something down for me. Today’s date will do.'), l('you', 'There.'), l('hale', 'You put a hat on your sevens.'), l('you', 'Lots of people do that.'), l('hale', 'No, Warden. They do not.')],
  b4: [l('hale', 'He is reading them out. All the burned names. He is the only one who still can.'), l('you', 'He’s stopped.'), wraith('pyrelich', 'The Ash Bishop', '…'), l('hale', 'He is looking at you. He is waiting for you to say the next one.'), l('you', 'I don’t know it.'), wraith('pyrelich', 'The Ash Bishop', '…I kept the book open until noon, child.'), l('you', 'What? What does that mean?'), l('hale', 'He has stopped. He is not going to say it again.'), l('hale', 'I am coming with you to the Hollow. I would like to be wrong about her in person. And about you.')],
  // ---------------------------------------------------------------- 6. The hand
  r5: [l('mourne', 'Here is where it broke. Put your hand on the ground. Do you feel how tired it is?'), l('you', 'I do. I feel it getting up again every time.'), l('mourne', 'That is what everybody always says to tired people. “How brave of you, to get up again.” Nobody ever says: lie down, I’ll take this one.')],
  s52: [l('hale', 'This is where the three of us stood, the first time. Wren made a joke. Mourne laughed too early.'), l('you', 'Hale, there are four marks in the stone.'), l('hale', 'Yes. I have been looking at them for some time.'), l('hale', 'I told them to be serious. I would give a great deal to take that back.')],
  s54: [l('you', 'It’s so quiet I can hear my own heart.'), l('mourne', 'That is not yours.'), l('mourne', 'Put your hand on your chest, little Warden. Go on. Tell me what you hear.'), l('you', '…Nothing.')],
  s55: [l('hale', 'Wren used to say it. A Wraith that still has its colour has not forgotten yet.'), l('you', 'I have mine. Hale, I have mine. Then what am I?'), l('hale', 'Sit down. No, here, by me.'), l('hale', 'You are somebody who burns the porridge, and is kind to frogs, and hums. I do not see that this changes what you have for supper.')],
  s56: [l('journal', '“Found a stray on the road today. Still had its colour. It was asking an oak tree if it was lost.”'), l('journal', '“Can’t hold a stick straight. Hums on the fourth beat. Doesn’t know it’s doing it.”'), l('journal', '“I sat down in the ditch and laughed until I wasn’t laughing. Thirty years I’ve looked. There you are.”')],
  s57: [l('hale', 'I had a whole list of things to say to her.'), l('you', 'And now?'), l('hale', 'Now it is mostly “hello”.')],
  s58: [l('you', 'If it was me, Hale. If I’m the one who let go.'), l('hale', 'We do not know that.'), l('you', 'There’s a woman who lights four hundred and twelve lamps every night. I’ve been carrying her ladder. She lets me carry her ladder.'), l('hale', '…Yes.'), l('you', 'What do I say to her?'), l('hale', 'I do not know. I was a Warden for six years, and nobody ever taught us that one.')],
  s59: [ask('hale', 'If you are who I think you are, I owe you thirty birthdays.', re('q5a', 'You don’t owe me anything.', l('hale', 'That is exactly what you would have said. I expect. I cannot remember, and I am furious about it.')), re('q5b', 'With cake?', l('hale', 'With cake. …Oh, there you are. I did wonder why it had been so quiet.')))],
  b5: [l('mourne', 'It… still beats. After all that.'), when('q4b', l('mourne', 'You asked me to come with you. Out there, on the road. Did you mean it?')), when('q4b', l('you', 'Yes.')), l('you', 'You’re falling. Give me your hand.'), l('mourne', 'Why would you…'), l('mourne', '…Oh.'), l('mourne', 'I used to dream about this. I would look up, and there would be an arm, and at the end of the arm there would be nobody at all.'), l('mourne', 'It is this one. There is a burn on the thumb. It is THIS HAND.')],
  x5: [l('mourne', 'You let go of everything. For me.'), l('you', 'I’d do it again. I think that’s the part I couldn’t live with.'), l('hale', 'You could have told us. You absolute idiot. We would have carried it with you.'), l('mourne', 'I was not mad. There were four. Hale, there were FOUR.'), l('hale', 'I know. I counted wrong for thirty years. I am so sorry.'),
    l('mourne', 'It is in your hands now. You can hold it, as Wren did, until your hands give out.'), l('mourne', 'Or you can let it rest, once, and see if it starts again by itself. I was always too afraid to find out.'), l('hale', 'I cannot tell you which. Nobody can.')],
  /** By the fire, on the first evening after. Everyone there has carried the same thing for thirty years. */
  fire: [l('you', 'There’s something you should all know. About Candlewick. It was me. I let go of the fire.'), l('rook', 'No you didn’t. That was me. I cast the fire bell. The guild said use tin, nobody’ll know. It cracked on the first stroke, so nobody woke.'), l('ilse', 'There was no bell? …I thought I’d slept through it. Thirty years I’ve thought I slept through it.'),
    l('jory', 'I was on the watch that night. Meant to be. I’d put my shift on a throw of the dice.'), l('quill', 'I sold them the lamp oil. I said it was the good oil.'), l('bram', 'I had the gate. Orders were to keep it shut, so the wind couldn’t feed the fire. I kept it shut nine days.'), l('hale', 'I told the council that the Wardens had it in hand.'),
    l('pim', 'So… everybody did it?'), l('pim', 'Then nobody has to have done it all by themselves.'), l('ilse', 'Well. So that’s what we’ve been doing, standing round this fire. I did wonder.'), l('rook', 'Somebody give that child a biscuit.')],
  s61: [l('edda', 'You’re late. I’ve done the south side already.'), l('you', 'Edda. I have to tell you something. Would you put the ladder down?'), l('edda', 'I don’t put the ladder down.'),
    ask('edda', 'Well? Go on.', re('q6a', 'It was me. I let go of the fire.', l('edda', '…Say that again.'), l('you', 'It was me.'), l('edda', 'Thirty years I’ve wanted you to have a face. I would have picked a different one.')), re('q6b', 'Somebody fell. I had one heartbeat.', l('edda', 'And did you catch them?'), l('you', 'Yes.'), l('edda', 'Good. That’s one. I’ve got four hundred and twelve on the other side of that sum.'))),
    l('edda', 'His name was Osk. He was eight. He carried the little ladder.'), l('you', 'I’m so sorry.'), l('edda', 'I know you are. That’s yours. I’m not carrying that as well.'), l('edda', 'I thought that I would shout. Isn’t that odd. …Go home, Warden.')],
  // ---------------------------------------------------------------- 7. At dawn
  r6: [l('hale', 'Four beats. All four. And still the road went dark at dusk. I do not understand it.'), l('pim', 'They’re not angry this time. Listen. It’s more like knocking.'), l('you', 'Who is it?'), l('hale', 'The oldest ones, I think. Nobody ever came for them, because nobody could hear them. Now they can hear us.')],
  s62: [l('hale', 'What do we call you?'), l('you', 'Warden will do.'), l('hale', 'It will not do. I have thirty birthday cards to write.'), l('hale', 'Burned names are not gone, you know. The First Bell rang every one of them, once. It is at the far end of the dark. I have packed sandwiches.')],
  s63: [l('you', 'They step aside, some of them. They let us look first.'), l('hale', 'You have a reputation, Warden. I never had one of those. I was only punctual.')],
  s64: [l('pim', 'The lamps are off. In the burned town. All of them. Only the one that she carries is still on.'), l('hale', 'She did not come last night, either.'), l('you', 'That’s because of me. I did that.'), l('hale', 'Yes. I think that you did.'), l('hale', 'Would you like me to say something kind?'), l('you', 'No.'), l('hale', 'Good. I have brought you a ladder.')],
  s65: [l('you', 'It takes all night. I can’t feel my arms. I’ve done sixty.'), l('edda', 'That one’s crooked.'), l('you', 'Edda.'), l('edda', 'And you’ve skipped the Harrows. Number nineteen. There were five of them. They would not thank you.'), l('you', 'How do you know whose is whose?'), l('edda', 'How do you NOT?'), l('edda', '…Fetch a pencil. I’ll tell you who they were. If you’re going to do it, you’ll do it properly.'), l('you', 'Does that mean that you…'), l('edda', 'It means that they’re crooked. Up you go.')],
  s67: [l('bram', 'Message from the gate. There’s a man there, tall, blue coat. Won’t come in. Says he’s only looking.'), l('you', 'Looking for what?'), l('bram', 'I asked. He showed me how high, with his hand.')],
  s69: [l('pim', 'Are you still cross with the Warden?'), l('edda', 'Yes.'), l('pim', 'But you made them soup.'), l('edda', 'You can be cross with somebody and still give them soup. That’s most of what a family is.'), l('pim', 'Are we a family?'), l('edda', 'Eat your soup.')],
  b6: [l('you', 'You have been standing here a long time.'), l('hale', 'A duel. Forty years ago, at dawn. The other one never came, and nobody told them it was over.'), l('you', 'I came. It’s over. You can go home.'), l('hale', 'That was kind of you, to say that.'), l('you', 'It wasn’t kind, Hale. It was me they were waiting for.')],
  // ---------------------------------------------------------------- 8. The last line
  r7: [l('you', 'There is singing in the water.'), l('hale', 'There was a choir here. The sea came in the middle of a hymn. They did not want to stop before the end.')],
  s72: [l('hale', 'So you were a duellist.'), l('you', 'Nearly.'), l('hale', 'That explains what you do with the stick.')],
  s74: [l('pim', 'Bram says there’s a man. He says he has a patch on his elbow.'), l('you', 'Do you want to go and see?'), l('pim', 'What if I don’t remember him?'), l('you', 'Then he can tell you. That’s how I’m doing it.')],
  s76: [l('pim', 'Edda? Why does your lantern never go out?'), l('edda', 'Good oil.'), l('quill', 'That’s not my oil. My oil’s terrible.'), l('edda', '…I haven’t filled it since.'), l('pim', 'Since when?'), l('edda', 'Since you started asking questions. Mind the step.')],
  s78: [l('hale', 'I sang in a choir once. I was asked to stand at the back.'), l('you', 'And?'), l('hale', 'And next to me stood somebody who sang even worse. It was a great comfort. …Oh.'), l('you', 'Was I really that bad?'), l('hale', 'You were dreadful.')],
  b7: [l('hale', 'Do you know the last line?'), l('you', 'No.'), l('hale', 'I do. Give me a moment. I have not sung in thirty years.'), l('you', 'Move over, then.')],
  // ---------------------------------------------------------------- 9. The left chain
  r8: [l('pim', 'Hale says there was a playground here. Before the brambles.'), l('you', 'Someone let it grow over.'), l('pim', 'Or someone put it away safe.')],
  s82: [l('you', 'The brambles don’t scratch me. Look.'), l('bram', 'They’ve had my hat, both my gloves and a good part of my dignity.'), l('you', 'They keep turning their thorns the other way.')],
  s84: [l('pim', 'He had a drawing in his pocket. It was all soft from being folded. I made it. I don’t remember making it.'), l('pim', 'It’s of him. That’s his arm. That’s also his arm.')],
  s85: [l('you', 'There’s a ladder in here. In the brambles. It’s tiny.'), l('edda', '…He left it by the swings. I told him a hundred times. I said, one day you’ll need it, and it won’t be there.'), l('edda', 'She kept it. The old woman. She grew right over it.'), l('you', 'Do you want to take it home?'), l('edda', 'No.'), l('edda', 'Leave it by the swing. Some other child will be short.')],
  s87: [l('rook', 'The blue coat fellow asked if there was work. I said, can you hold a lamp? He’s been holding it for three nights.'), l('rook', 'Turns out he just wanted to stand where he could see the little one sleep.')],
  s88: [ask('edda', 'Why do you keep coming? I’ve been nothing but unpleasant to you.', re('q7a', 'Because the lamps need lighting.', l('edda', '…That’s the right answer. I hate that.')), re('q7b', 'Because of Osk.', l('edda', 'You don’t get to say it like that.'), l('edda', '…Say it again. Properly. There’s a hard K at the end. He was very particular about the K.'), l('you', 'Osk.'), l('edda', 'Yes. Like that.'))), l('edda', 'I’ve had thirty years of people telling me that he’s at peace. He was never at peace in his life. He was up a ladder.')],
  b8: [l('you', 'It’s all still here. The swing. The slide. She grew over it so nothing could break it.'), l('pim', 'Can I…?'), l('you', 'I think that’s what she kept it for.'), l('pim', 'It squeaks!'), l('you', 'Only the left chain.'), l('pim', 'How did you know that?')],
  // ---------------------------------------------------------------- 10. As far as four
  r9: [l('hale', 'This village prayed for dry weather, every year, for a hundred years. And every year the thunder turned around and went home.'), l('you', 'Where did it all go?'), l('hale', 'Look up.')],
  s92: [l('you', 'I know this. You count, from the flash to the bang. If you get to five, the storm is leaving.'), l('tam', 'Did you ever get to five?'), l('you', 'I always fell asleep at four.')],
  s94: [l('pim', 'He told me my whole name. It’s Pimpernel. That’s a flower. I’m a FLOWER.'), l('you', 'Do you remember it?'), l('pim', 'No. But I like it. We’re starting again from the beginning. He says he doesn’t mind, it was a good beginning.')],
  s96: [when('home', l('mourne', 'You are the lamplighter. I know your number.')), when('home', l('edda', 'And I know yours. You’re the one. The one on the other side of the sum.')), when('home', l('mourne', 'Yes. …Was I worth it?')), when('home', l('edda', 'No. Nobody is. That’s not how it works, girl. People don’t get weighed.')), when('home', l('mourne', 'I heard him. If you want to know. Not everybody does.')), when('home', l('edda', '…Was it quick?')), when('home', l('mourne', 'Between one beat and the next. He was singing.')),
    when('away', l('edda', 'I had a letter. From your friend. The one you caught.')), when('away', l('edda', 'Four hundred and twelve lines. She had written down the moment that each of them went out. So that I would know if it was quick.')), when('away', l('you', 'Was it?')), when('away', l('edda', 'Between one beat and the next. All of them. She wrote that he was singing.')),
    l('edda', 'He only knew the one verse. …Thirty years, and nobody ever told me that. They told me not to think about it.')],
  s98: [l('ilse', 'It rained on my washing. First time in years. I stood there like a fool and let it.')],
  b9: [l('you', 'It just wanted to rain.'), l('hale', 'Then let it. Put up your hood, Warden. Or don’t.'), l('you', 'One. Two. Three. Four.'), l('hale', '…Five. There. It is leaving.')],
  // ---------------------------------------------------------------- 11. The last passenger
  r10: [l('you', 'There’s a boat here. In the ash. There’s no water for miles.'), l('hale', 'He rowed them all across, one by one, when the city burned. He would not take a coin. Nobody ever asked who would row him.')],
  s103: [l('you', 'What will you do when it’s over, Hale?'), l('hale', 'I had not planned for an over.'), l('hale', 'I might get a second chair.')],
  s104: [l('edda', 'I was on that boat. The sixth night. I had a cat in a hatbox. It wasn’t even my cat.'), l('edda', 'There was somebody on the bank. They had a burned hand, and they were carrying people down to the water. Back and forth. All night, for ten nights.'), l('edda', 'I never saw the face, for the smoke.'), l('you', '…'), l('edda', 'They carried me. I’d forgotten that I was carried.'), l('you', 'I don’t remember it.'), l('edda', 'No. Well. I do, now.'), l('edda', 'It doesn’t change it. I only thought that you should have the whole sum. You’ve only ever done the one side.')],
  s106: [l('you', 'All the seats in his boat are worn smooth. Except one.'), l('hale', 'He rowed the whole of Candlewick across. Perhaps nobody happened to sit there.'), l('you', 'Or he’s still keeping it for them.')],
  s107: [l('quill', 'I had a coin from the Ferryman once. Tried to pay him. He folded it into a little boat and gave it back.'), l('quill', 'Only thing on the cart that’s not for sale.')],
  b10: [l('you', 'Sit down. I’ll row.'), l('hale', 'There is no water, Warden.'), l('you', 'He doesn’t mind. Look at him.')],
  // ---------------------------------------------------------------- 12. The roll call
  r11: [l('pim', 'It’s the first one. The first bell, from before there were Wardens.'), l('hale', 'It rang once for everyone who was ever born. Nobody taught it how.'), l('you', 'And who rang for the bell?')],
  s111: [ask('hale', 'When it says your name, who would you like to be? The one who let go, or the one who caught her?', re('q8a', 'Both.', l('hale', 'Good. I was so afraid that you would choose.')), re('q8b', 'The one who comes back in the evening.', l('hale', '…Then I am going to need a bigger table.'))), l('hale', 'I have thought about it a good deal. I was the one who said that there was nothing to worry about. I was also the one who brought the ladder. It turns out that there is room.')],
  s113: [l('you', 'I keep hearing Wren’s stick on the stones behind us.'), l('hale', 'So do I. I have decided not to turn around. It is nicer that way.')],
  s115: [l('you', 'What if I don’t like it? My name.'), l('hale', 'Then you will be the first person in history to be annoyed at their parents.')],
  s117: [l('pim', 'If it rings for everybody who’s born, did it ring for me?'), l('hale', 'Yes.'), l('pim', 'What did it sound like?'), l('hale', 'Like a spoon on a pan, I should think.')],
  s118: [l('edda', 'It’s been pulling at the glass all day. As if it wants to go on ahead.'), l('pim', 'It’s warm. And it’s still got its colour.'), l('edda', 'What do you mean, its colour?'), l('you', 'Edda. When did you last light that lantern?'), l('edda', 'I never did. It was lit when I picked it up. That night. I only took it so that I’d have something to see by.'), l('hale', 'A Wraith that still has its colour…'), l('you', '…has not forgotten yet.'), l('edda', '…'), l('edda', 'He always did walk in front.')],
  b11: [l('you', 'It isn’t fighting us. It’s calling the roll. It wants to know if anyone is still there.'), l('pim', 'I’ve got a spoon.'), l('rook', 'I’ve got an anvil.'), l('ilse', 'I’ve no idea what it sounds like, love, but I can feel it from here. Again.'), l('mourne', 'Tell it that I am here. I am not counting. I am only here.'), l('edda', 'Four hundred and twelve, present. I’ve brought the list.'), l('you', 'Everyone, then. Once, all together.'), l('hale', '…There. That one was for you. Listen. It is saying something.')],
  x11: [when('named', l('hale', '{name}. …Yes. Of course. How could it ever have been anything else?')), when('held', l('mourne', '{name}. I have had your hand for thirty years. It is nice to have the rest.')), when('named', l('pim', '{name}! That’s a good one! Mine’s a flower.')), when('named', l('you', 'It’s a bit big on me.')), when('named', l('hale', 'You will grow into it. Supper is at six.')),
    when('secret', l('hale', 'You are not going to tell us.')), when('secret', l('you', 'Not yet. I’ve only just got it back.')), when('secret', l('hale', 'Take your time. Supper is at six.'))],
  x12: [l('edda', 'It said his name. Did you hear that? It said Osk, with a hard K, and the glass went so bright that I had to look away.'), l('you', 'Is he…'), l('edda', 'He’s a lamp. He was always going to be a lamp. …He’s warm. That’s more than I had on Monday.'), when('q6a', l('edda', 'You said it straight out, that day. “It was me.” You didn’t wrap it in anything. I have thought about that.')), when('q6b', l('edda', 'You told me about the one you caught before you told me about the rest. I minded that. I have thought about it since. I’d have wanted to tell that part first, too.')),
    l('edda', 'I don’t forgive you. I want you to know that it isn’t because I haven’t tried.'), l('you', 'I know. You don’t have to.'), l('edda', 'It’s only that there’s four hundred and twelve lamps, and my knees are bad. So you’ll take the south side. Every evening. Until you’re as old as I am.'), l('you', 'Is that…'), l('edda', 'It’s Tuesday, is what it is. Bring a coat.')],
  r12: [l('hale', 'It is getting dark again.'), l('bram', 'Course it is. It’s evening. That’s what it does.'), l('pim', 'We could go round once more. To see if everyone’s all right. I’ll bring sandwiches.')],
  // ---------------------------------------------------------------- when something opens
  base: [l('wren', 'This was a sanctuary once. Clear a spot, put something up. What you build here fights beside you out there.'), l('wren', 'Mind what stands next to what. A forge beside a library makes for poor reading.')],
  folk: [l('rook', 'We don’t stand round this fire for our health, you know. Everybody here does something for you.'), l('rook', 'Names are under the boots, jobs are in the list below. Do one of us a good turn and we’ll help you more. That’s a village. I looked it up.')],
  gate: [l('wren', 'Don’t turn round. There’s somebody by the gate.'), l('you', 'Who?'), l('wren', 'I don’t know. It goes when you look. It was here last night as well.'), l('wren', 'Leave something out for it. Then go and do something else. That’s the difficult part.')],
  gate2: [l('pim', 'Don’t look at the gate. I said don’t look!'), l('you', 'What’s at the gate?'), l('pim', 'Somebody. It goes when you look. So I put a bowl out, and I didn’t look, and in the morning it was empty.'), l('pim', 'You can do the next one. You have to guess what it likes.')],
  gate3: [l('wren', 'It could have gone anywhere, you know. It came back here.'), l('you', 'So did I.'), l('wren', '…Yes. I noticed.')],
  gate4: [l('pim', 'It came in! It could have gone anywhere, and it came in.'), l('you', 'So did I.'), l('pim', 'That’s different. You live here.')],
  siege: [l('hale', 'The Wraiths have found your fire. They will come here now, and they will come in numbers.'), l('you', 'Then we hold them at the gate.')],
  dark: [l('pim', 'There are more of us than you think, you know. Creatures, I mean. Some only come out when it’s really late.'), l('you', 'It is really late.'), l('pim', 'I know! You’ve never stayed up this long before.')],
  deep: [l('wren', 'The Loom goes down further than I ever did. Take what it offers, and come back up.')],
  ...ACT_STORY,
};

// ---------------------------------------------------------------- what comes back
export type Prop = 'oven' | 'desk' | 'pyre' | 'bell' | 'swing' | 'boat' | 'pier' | 'city' | 'ditch' | 'window' | 'pit';
/** "four" is the one nobody remembers: a hole in the picture until the end of the first night. */
export interface Frame { land: string; text: string; cast?: [Who | 'four', number, 1?][]; prop?: [Prop, number]; fx?: 'embers' | 'rain' | 'dark'; close?: 'hand' }
export const VISION: Record<string, { name: string; frames: Frame[] }> = {
  // How it begins, before anybody has said a word. Nothing here gives away what Wren was laughing about.
  o0: { name: 'The slow beat', frames: [
    { land: 'home2', text: 'Under the world there is a heart, and everything alive keeps time with it.' },
    { land: 'home', text: 'Bakers knead to it. Children skip to it. Hardly anybody has ever noticed.' },
    { land: 'home', text: 'These days it goes one, two, three. And then it waits.' },
    { land: 'home', text: 'In that gap the world loses its grip on things. First their colour goes. Then they forget whose they were.' },
    { land: 'cinder2', text: 'People call them Wraiths, and lock their doors. A Warden goes out to meet them. It’s all in the timing.' },
    { land: 'home2', text: 'There used to be more Wardens. On this road there was only Wren.' },
    { land: 'rot', text: 'Until one wet afternoon, when he met somebody who was asking an oak tree if it was lost.' },
    { land: 'rot', text: 'He sat down in the ditch and laughed until he had to stop. He never said what was funny.' },
    { land: 'home', text: 'That was you. He gave you half a sandwich, a bed and a stick, in that order.' },
    { land: 'home2', text: 'Listen. You can hear it from his fire.' },
    { land: 'home2', text: 'You hummed along, without thinking. Wren stopped chewing.' }] },
  v0: { name: 'Fresh bread', frames: [
    { land: 'cinder', prop: ['oven', 118], text: 'Candlewick, a long time ago. The whole street smelled of it.' },
    { land: 'cinder', prop: ['oven', 118], cast: [['pim', 62]], text: 'She pretended not to see the boy who stole the bread. She always baked one more than she needed.' },
    { land: 'cinder', prop: ['oven', 138], cast: [['wren', 34], ['hale', 58], ['mourne', 80], ['four', 104]], text: 'Years later he came back with three friends, and paid for all of it.' },
    { land: 'cinder', prop: ['oven', 118], fx: 'embers', cast: [['four', 74]], text: 'She remembers every face. There is only one she can’t show you.' }] },
  v1: { name: 'Four on the pier', frames: [
    { land: 'reach', prop: ['pier', 90], cast: [['wren', 48], ['hale', 74], ['mourne', 100], ['four', 126]], text: 'Summer. Four new Wardens, and four pairs of feet in the water.' },
    { land: 'reach', prop: ['pier', 90], cast: [['wren', 48], ['hale', 74], ['mourne', 100], ['four', 126]], text: 'They shared out the heartbeat as if it were a cake. “I shall take Tide,” said Hale. “I am the only one who is ever on time.”' },
    { land: 'reach', prop: ['pier', 90], cast: [['wren', 48], ['hale', 74], ['mourne', 100], ['four', 126]], text: '“Storm,” said Mourne, before anybody had asked. “Bloom,” said Wren, with his mouth full.' },
    { land: 'reach', prop: ['pier', 90], fx: 'embers', cast: [['four', 100]], text: 'And somebody laughed, and took the fire, because nobody else wanted it.' }] },
  v2: { name: 'What Wren wrote down', frames: [
    { land: 'rot2', prop: ['desk', 104], cast: [['wren', 74]], text: 'He wrote every night. What he ate, what he mended, who he missed.' },
    { land: 'rot2', prop: ['desk', 104], cast: [['wren', 74]], text: '“We four went down to the Hollow.” He read that line again. He counted on his fingers. He got to three.' },
    { land: 'rot2', prop: ['desk', 104], cast: [['wren', 74], ['four', 136]], text: 'So underneath he wrote, very large: THERE IS SOMEBODY I HAVE FORGOTTEN. FIND THEM.' },
    { land: 'rot', cast: [['wren', 96]], text: 'Then he picked up two beats instead of one, and went out to look.' }] },
  v3: { name: 'The wrist', frames: [
    { land: 'hollow', prop: ['pit', 96], cast: [['mourne', 52]], text: 'Mourne never told anyone about the fall. She thought they would say she had dreamed it.' },
    { land: 'hollow', close: 'hand', text: 'The ground went. She remembers the cold, and the noise, and then a hand around her wrist.' },
    { land: 'hollow', close: 'hand', fx: 'embers', text: 'She remembers the hand exactly. Warm. A burn on the thumb. It pulled, and she lived.' },
    { land: 'hollow', prop: ['pit', 96], cast: [['mourne', 52], ['four', 74]], text: 'When she looked up there was nobody there. There has been nobody there for thirty years, and it still hasn’t let go.' }] },
  v4: { name: 'A tidy sort of despair', frames: [
    { land: 'cinder2', prop: ['city', 90], fx: 'embers', text: 'The city burned for ten days. On the eleventh, somebody walked out of the ash with a burned hand.' },
    { land: 'pyre', cast: [['four', 60]], text: 'They had done the sum all night. One hand, one heartbeat, one city. It came out the same every time.' },
    { land: 'pyre', prop: ['pyre', 116], cast: [['four', 72]], text: '“If nobody remembers me,” they thought, “then nobody will have to forgive me.” At the time it felt like a kindness.' },
    { land: 'pyre', prop: ['pyre', 116], fx: 'embers', text: 'It took one breath. In three places, three friends stopped in the middle of a sentence, and never found the end of it.' }] },
  v5: { name: 'One heartbeat', frames: [
    { land: 'hollow', cast: [['wren', 40], ['hale', 70], ['mourne', 110], ['four', 140]], text: 'Thirty years ago. Four Wardens, four beats, and a world that had begun to limp.' },
    { land: 'hollow', prop: ['pit', 110], cast: [['wren', 40], ['hale', 66], ['four', 144]], fx: 'embers', text: 'Then the floor gave way under Mourne. Only one of them was close enough. They were holding all the fire there is.' },
    { land: 'hollow', close: 'hand', fx: 'embers', text: 'They had one heartbeat to choose in. They didn’t need it. They let go of the world, and caught their friend.' },
    { land: 'cinder2', prop: ['city', 90], fx: 'embers', text: 'And in Candlewick, every hearth leapt out of its grate.' },
    { land: 'hollow', cast: [['hale', 52], ['mourne', 84], ['you', 108]], text: 'It was you.' }] },
  v6: { name: 'Late for the rest of the day', frames: [
    { land: 'cinder', cast: [['you', 84]], text: 'Somebody young and furious had been called a coward, and had answered with a time and a place.' },
    { land: 'cinder', prop: ['ditch', 116], cast: [['you', 54], ['wren', 112, 1]], text: 'On the way there they passed a ditch. In the ditch sat a man with a loaf of bread, laughing at something.' },
    { land: 'cinder', prop: ['ditch', 116], cast: [['you', 72], ['wren', 112, 1]], text: '“Are you in a hurry?” he asked. “I’m going to a fight.” “Is it a good one?”' },
    { land: 'cinder', prop: ['ditch', 116], cast: [['you', 92], ['wren', 116, 1]], text: 'You thought about that. You sat down. You were late for the rest of the day, and a Warden for the rest of your life.' }] },
  v8: { name: 'The left chain', frames: [
    { land: 'rot', prop: ['swing', 104], text: 'She was somebody’s grandmother long before she was a forest.' },
    { land: 'rot', prop: ['swing', 104], cast: [['ilse', 52]], text: 'Every evening a child with soot on its hands went on the swing until it was dark. The left chain squeaked. She never oiled it.' },
    { land: 'rot2', prop: ['swing', 104], cast: [['ilse', 52]], text: '“Then I wouldn’t hear you,” she said, “and I would have to come out and look.”' },
    { land: 'rot2', prop: ['swing', 104], cast: [['ilse', 52]], fx: 'dark', text: 'One day the squeaking stopped, and she could not think who she was listening for. So she kept all of it. Just in case.' }] },
  v10: { name: 'One place left', frames: [
    { land: 'reach2', prop: ['boat', 96], fx: 'embers', text: 'Ten nights he rowed. He took the baker’s boys, and the lamplighter, and a cat in a hatbox.' },
    { land: 'reach2', prop: ['boat', 108], cast: [['you', 50]], text: 'On the last crossing there was one place left. “Get in,” he said, to the one with the burned hand.' },
    { land: 'reach2', prop: ['boat', 118], cast: [['you', 40]], text: '“There’s something I have to do first,” you said. “Don’t wait for me.”' },
    { land: 'pyre2', prop: ['boat', 96], text: 'He waited, of course. He has sat in a dry river for thirty years with his oars out, so that he would be ready.' }] },
  v11: { name: 'The hour you were born', frames: [
    { land: 'home', prop: ['window', 92], fx: 'rain', text: 'It was raining, and somebody was laughing.' },
    { land: 'hollow2', prop: ['bell', 90], text: 'Far away, with nobody there to ring it, a bell swung once, all by itself.' },
    { land: 'hollow2', prop: ['bell', 90], text: 'You can burn a name out of every book and every head. But nobody can un-ring a bell.' },
    { land: 'hollow2', prop: ['bell', 90], cast: [['you', 40]], text: 'And now it says it again, quite clearly, as if it had only been waiting to be asked.' }] },
  ...AFTER,
};

// ---------------------------------------------------------------- chapters
export interface Chapter { name: string; open: string; recap: string }
export const CHAPTERS: readonly Chapter[] = [
  { name: 'One, two, three', open: 'The heart of the world has started to wait for something.', recap: 'Wren takes you through burned Candlewick, where every fire leapt from its grate in one breath. There are four hooks by your door, and three names. A lamplighter called Edda lights four hundred and twelve lamps for the dead, and has no time for Wardens. Old Kilnmother says that you came back.' },
  { name: 'The fourth hook', open: 'Hale does not want you here. She would like to know why you look familiar.', recap: 'Sister Hale, who was once a Warden with Wren, follows you through the drowned city. On the temple wall four people hold up a bell. One of them has been burned away.' },
  { name: 'What Wren wrote down', open: 'He writes everything down, every night. Once, he didn’t.', recap: 'Wren sets out four cups and does not know why. He has something to tell you and leaves it too late. Edda leaves a lamp on his windowsill, and does not call it kindness. In the journal it says “we four”, and underneath: there is somebody I have forgotten. Find them.' },
  { name: 'Count again', open: 'Mourne has been counting for thirty years. Nobody has believed her yet.', recap: 'Hale swears that there were three of them, and says four when you ask her quickly. Mourne remembers a fall, and a hand that caught her, with a burn on the thumb and nobody attached. She also heard every lamp in Candlewick go out, and that is what she would like to stop hearing.' },
  { name: 'The burned line', open: 'Here people burned their names, so that nobody would have to miss them.', recap: 'Somebody burned their own name here, one day after Candlewick went out. Only the date is left, with a little hat on the seven. You put a hat on your sevens too. Edda has read that page as well. She would sooner have had them here, she says, with a ladder.' },
  { name: 'The hand', open: 'Four marks in the stone. You already know where to stand.', recap: 'You are a stray: what is left of the fourth Warden, who let go of the fire to catch a falling friend, and could not live with what it cost. Mourne takes your hand. The Knell beats four. And there is one person you still have to tell.' },
  { name: 'At dawn', open: 'The oldest ones are knocking. Each of them has kept something of yours.', recap: 'The Duellist had been waiting for you for forty years. You were on your way there when you met a man in a ditch with a loaf of bread, and became a Warden instead. You told Edda. She did not shout. You are lighting the lamps now, and most of them are crooked.' },
  { name: 'The last line', open: 'A choir that would not stop before the end.', recap: 'Hale used to stand at the back of the choir, next to the only person who sang worse. It was you. You finish the hymn together.' },
  { name: 'The left chain', open: 'Somebody put a playground away, so that nothing could break it.', recap: 'Grandmother Bramble was your grandmother. She forgot who she was listening for, so she kept all of it. Pim has found a father, or the other way round.' },
  { name: 'As far as four', open: 'You used to count the thunder. You always fell asleep before five.', recap: 'A hundred years of rain finally came home. Hale counted the last one with you. Edda heard, after thirty years, that it was quick, and that he was singing.' },
  { name: 'The last passenger', open: 'A boat in a dry river, and one seat that nobody ever sat in.', recap: 'The Ferryman rowed all of Candlewick across, and waited thirty years for the one who said: don’t wait for me. This time you rowed. Before you burned your name, you carried people to that boat for ten nights. Edda was one of them.' },
  { name: 'The roll call', open: 'The First Bell rang once for everyone who was ever born. It knows your name.', recap: 'You can burn a name out of every book and every head, but nobody can un-ring a bell. It said your name, and you were there to hear it. It said Osk’s as well. Edda does not forgive you. She has given you the south side.' },
  { name: 'The stair', open: 'Under the First Bell there is a stair. Hale had taken it for a cellar.', recap: 'The first Warden still had her hand on the bell. She only wanted one night more. She had forgotten what her daughter was called, and you could tell her. Then it was up to you how it goes on.' },
];
/** The road has twelve chapters. The last one goes down. */
export const BELOW = CHAPTERS.length - 1;

// ---------------------------------------------------------------- what you know so far
export interface Question { q: string; clues: [string, string][]; key: string; a: string }
export const QUESTIONS: readonly Question[] = [
  { q: 'What is the Knell waiting for?', clues: [['r0', 'It beats three times, and then it waits.'], ['s14', 'Nothing in it is out of time. Something is missing.'], ['s35', 'Hale counts to three and breathes in the gap.'], ['b3', 'Mourne has heard a missing beat for thirty years.']], key: 'x5', a: 'The fourth beat. Yours.' },
  { q: 'Who used the fourth hook?', clues: [['s6', 'Four hooks by the door, and three names.'], ['s19', 'On the temple wall one Warden of four is burned away.'], ['s22', 'Wren’s hands still put out four cups.'], ['v2', 'He wrote “we four”, and could only count to three.'], ['s39', 'Asked quickly, Hale says four.']], key: 'x5', a: 'You did.' },
  { q: 'Why did Candlewick burn?', clues: [['s9', 'Every fire leapt at once, as if somebody had let it off its lead.'], ['s45', 'One day after it went out, somebody burned their own name.'], ['v4', 'One hand, one heartbeat, one city.']], key: 'x5', a: 'The fourth Warden let go of the fire for one heartbeat, to catch Mourne.' },
  { q: 'Why do the Wraiths know you?', clues: [['s4', 'One looked at you as if it knew you.'], ['b0', 'Old Kilnmother said: you came back.'], ['s24', 'There is an old burn on your thumb. You don’t know where it is from.'], ['b4', 'The Ash Bishop waited for you to say a name.'], ['s54', 'You have no heartbeat.']], key: 's56', a: 'You are a stray: a Wraith that kept its colour. Wren found you talking to an oak.' },
  { q: 'What does Mourne want?', clues: [['r3', 'She wants the Knell to stop, so that she can sleep.'], ['v3', 'A hand once pulled her out of the dark. Nobody was attached to it.'], ['s47', 'She is tired of the sound of herself.']], key: 'x5', a: 'To know whose hand it was.' },
  { q: 'Who is Pim waiting for?', clues: [['cp1', 'They were walking, and then it was only Pim walking.'], ['cp7', 'A tall blue coat, with a patch on the elbow.'], ['s67', 'A man at the gate shows how high, with his hand.']], key: 's84', a: 'Pim’s father. He had the drawing in his pocket.' },
  { q: 'Who does Edda light her lamps for?', clues: [['s8', 'Four hundred and twelve, one for everybody who died in Candlewick.'], ['s26', 'There is one name that she would not tell Wren.'], ['s44', 'She is looking for whoever let go of the fire.']], key: 's61', a: 'For all of them. But most of all for Osk, who was eight, and carried the little ladder.' },
  { q: 'What burns in Edda’s lantern?', clues: [['s64', 'When every lamp in Candlewick was off, that one still burned.'], ['s76', 'It never goes out, and she has never filled it.'], ['s118', 'She never lit it either. It has kept its colour.']], key: 'x12', a: 'Osk. He always did walk in front.' },
  { q: 'What is your name?', clues: [['s49', 'You put a hat on your sevens. So did whoever burned that line.'], ['s62', 'The First Bell rang every name once, and it does not forget.'], ['v8', 'Your grandmother kept a swing for somebody she could not remember.'], ['v10', 'The Ferryman kept a seat.']], key: 'x11', a: 'The bell knew. Now you do too.' },
  { q: 'What were you holding, that night?', clues: [['s18', 'In Candlewick every fire was lit from the one next door.'], ['s53', 'Mourne heard a beat that pushed. Somebody took that sentence out of the report.'], ['s95', '“Should they not be told?” “It would only make them gentle.”']], key: 's112', a: 'Somebody’s hand. She was six, and she ran home.' },
  { q: 'Who knocks so low down?', clues: [['s71', 'She says thank you for the biscuit. She is not allowed to say her name until her mother calls her.'], ['s99', 'The first Warden had a daughter. Nobody ever asked what she was called.'], ['s108', '“Shoes for W., she has grown.”'], ['s109', 'It is written on the oldest town sign, in two words.']], key: 'z2', a: 'Wick. She only had one shoe on.' },
  { q: 'What comes after four?', clues: [['s15', 'The rhyme stops at three. “You fall over. That’s the whole game.”'], ['s79', 'It goes on. Four is for going.'], ['cm5', 'Osk sang a line that Mourne did not know.'], ['cn5', 'Osk sang a line that Mourne did not know.'], ['d17', 'Somebody carved a fifth line into a swing, and pressed very hard.']], key: 'w4', a: 'Asking who else is coming. Osk made it up himself.' },
];

// ---------------------------------------------------------------- reading it
/** Where a part belongs on the road, so that everything can be read again in order. */
export function placeOf(k: string): number {
  const n = Number(k.slice(1));
  if (k === 'o0') return 0.4;
  if (k === 'fire') return 60.8;
  if (k === 'x12') return 120.3;
  if (k === 'r12') return 120.35;
  if (/^z[012]$/.test(k)) return 120.4 + n / 10;
  if (/^w[1-4]$/.test(k)) return 120.7;
  if (!/^[rsbvx]\d+$/.test(k)) return -1;
  return k[0] === 's' ? n : k[0] === 'r' ? n * 10 + 0.5 : n * 10 + 10 + (k[0] === 'v' ? 0.1 : k[0] === 'x' ? 0.2 : 0);
}
export const PARTS: readonly string[] = [...Object.keys(STORY), ...Object.keys(VISION)].filter((k) => placeOf(k) >= 0).sort((a, b) => placeOf(a) - placeOf(b));
/** Everything of a chapter you have seen, in order. */
export const chapterOf = (k: string): number => { const at = placeOf(k); return at < 0 ? -1 : at > 120.38 ? BELOW : Math.min(BELOW - 1, Math.max(0, Math.floor((at - 0.4) / 10))); };
export const partsOf = (s: State, c: number): string[] => PARTS.filter((k) => chapterOf(k) === c && s.seen.includes(k) && (k[0] !== 'w' || k === `w${s.last}`));
/** Scenes of a chapter that you walked past before they were written. They are not lost. */
export const missedOf = (s: State, c: number): string[] => PARTS.filter((k) => ACT_STORY[k] && k[0] === 's' && placeOf(k) <= s.best && chapterOf(k) === c && !s.seen.includes(k));
export const missed = (s: State): number => CHAPTERS.reduce((a, _, c) => a + missedOf(s, c).length, 0);
export const chapterAt = (best: number): number => Math.min(BELOW - 1, Math.floor(best / 10));
export const chapterNow = (s: State): number => (s.seen.includes('z0') ? BELOW : chapterAt(s.best));
export const cluesOf = (s: State, x: Question): string[] => x.clues.filter(([k]) => s.seen.includes(k)).map(([, t]) => t);
export const answered = (s: State, x: Question): boolean => s.seen.includes(x.key);
/** The lines that fit what was said and chosen before. */
export function tellable(s: State, lines: readonly Line[]): Line[] {
  const has = (k: string): boolean => (k === 'home' ? s.ending === 1 : k === 'away' ? s.ending === 2 : k === 'named' ? !!s.name : k === 'secret' ? !s.name : k === 'held' ? !!s.name && s.ending === 1 : s.seen.includes(k));
  return lines.filter((x) => !x.if || has(x.if)).map((x) => (x.text.includes('{name}') ? { ...x, live: true, text: x.text.replace('{name}', s.name) } : { ...x }));
}
/** Remember the last answer to a question. */
export function reply(s: State, all: readonly Reply[], id: string): void {
  s.seen = s.seen.filter((k) => !all.some((x) => x.id === k));
  s.seen.push(id);
}
/** For whoever walked past these places before the story was written down: it is all in the book. */
export function catchUp(s: State): void {
  for (const k of PARTS) if (!ACT_STORY[k] && !AFTER[k] && k !== 'o0' && k !== 'fire' && k !== 'x11' && k !== 'v11' && k !== 'x12' && Math.floor(placeOf(k)) <= s.best && !s.seen.includes(k)) s.seen.push(k);
}
export const NAME_MAX = 14;
/** A name is typed by hand, so it is treated like any other untrusted input. */
export const cleanName = (v: unknown): string => (typeof v === 'string' ? v.replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim() : '');
