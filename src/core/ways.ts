import type { Mods } from './data';

/** What you can run into where the road splits. Rules are in roadside.ts. */
export type WayId = 'wraith' | 'trader' | 'ruin' | 'short' | 'shrine' | 'camp';
export interface Way { id: WayId; name: string; text: string; icon: string }
export const WAYS: Record<WayId, Way> = {
  wraith: { id: 'wraith', name: 'Something in the ditch', text: 'A wounded Wraith. It still has its colour.', icon: 'heart' },
  trader: { id: 'trader', name: 'A cart with bells', text: 'Someone is selling things. Loudly.', icon: 'coins' },
  ruin: { id: 'ruin', name: 'A door without a house', text: 'A riddle, and a charm for who solves it.', icon: 'layers' },
  short: { id: 'short', name: 'The dangerous shortcut', text: 'A very hard fight for a rift key and a charm.', icon: 'skull' },
  shrine: { id: 'shrine', name: 'An old shrine', text: 'It gives, and it takes. For 12 fights.', icon: 'sparkles' },
  camp: { id: 'camp', name: 'A stranger’s fire', text: 'Smoke, and someone humming.', icon: 'flame' },
};
export const WAY_IDS = Object.keys(WAYS) as WayId[];
/** After a first win at these steps of a region the road splits, and later once per so many wins. */
export const SPLIT_STEPS: readonly number[] = [2, 4, 6, 9];
export const SPLIT_FROM = 6;
export const SPLIT_EVERY = 12;

export interface Bless { id: string; name: string; text: string; mods: Mods }
export const BLESS_FIGHTS = 12;
export const BLESSINGS: readonly Bless[] = [
  { id: 'glass', name: 'The Glass Saint', text: 'Burn bright. Break easily.', mods: { atk: 0.3, hp: -0.15 } },
  { id: 'wall', name: 'The Patient Wall', text: 'Nothing gets in. Not much gets out.', mods: { hp: 0.35, atk: -0.12 } },
  { id: 'mix', name: 'The Quarrelling Twins', text: 'They only agree when they fight.', mods: { react: 0.5, perfect: -0.1 } },
  { id: 'true', name: 'The Narrow Bell', text: 'Only the exact moment counts.', mods: { perfect: 0.35, spirit: -0.15 } },
  { id: 'gold', name: 'The Open Purse', text: 'Pay with your own skin.', mods: { essence: 0.6, hp: -0.12 } },
  { id: 'song', name: 'The Loud Choir', text: 'All breath for the last verse.', mods: { spirit: 0.4, armor: -0.06 } },
];

export interface Reply { say: string; then: string; insight?: number; keys?: number; bond?: number; rest?: number }
export interface Meeting { id: string; title: string; text: string; replies: [Reply, Reply] }
/** Strangers. Nobody here needs saving by you; most of them just want company. */
export const MEETINGS: readonly Meeting[] = [
  { id: 'v1', title: 'The letter carrier', text: 'A woman sorts letters by firelight. Every address on them has burned down. “I still walk the round,” she says. “Somebody has to know where the doors were.”', replies: [{ say: 'Walk a stretch with her', then: 'She shows you where a bakery stood, and a blue door, and a dog that hated her. By the end you could draw the street.', insight: 2 }, { say: 'Ask if there is one for you', then: 'She looks through the whole bag, properly, before she says no. Then she writes one herself, folds a key inside, and hands it over.', keys: 1 }] },
  { id: 'v2', title: 'The last verse', text: 'A singer plays the same song again and again and stops at the same place. “I lost the ending,” they say. “It was a good one. People used to stand up.”', replies: [{ say: 'Make one up together', then: 'It rhymes badly. You both stand up anyway.', insight: 2 }, { say: 'Let your creatures listen', then: 'They sit down one by one, closer and closer to the fire. Nobody wants the song to end, so it doesn’t.', bond: 4 }] },
  { id: 'v3', title: 'A small grave', text: 'A man is digging. Next to him sits the Wraith that used to be his dog. It wags at the shovel. “I know,” he says. “But I promised him a place by the pear tree.”', replies: [{ say: 'Help him dig', then: 'When you are done, the Wraith lies down in it, turns around three times, and is gone. The man thanks you. The pear tree drops a pear.', insight: 2 }, { say: 'Sit with the dog', then: 'It puts its whole head on your knee. Your creatures come closer to see how that is done.', bond: 4 }] },
  { id: 'v4', title: 'The empty map', text: 'A mapmaker has a table, a lamp and a white sheet. “Everything I drew is gone,” she says. “So I decided to start with what’s left. What’s left?”', replies: [{ say: 'Tell her about the sanctuary', then: 'She draws it in the middle. Not where it is. In the middle.', insight: 2 }, { say: 'Hold the lamp', then: 'You sleep like a stone by her table. Back home the hammers never stopped.', rest: 20 }] },
  { id: 'v5', title: 'Bread, almost', text: 'A baker is kneading dough on a flat rock. There is no oven for miles. “It isn’t for eating,” he says. “It’s so my hands don’t forget.”', replies: [{ say: 'Offer your fire', then: 'It comes out black on one side and raw on the other. You have never eaten anything so slowly.', bond: 4 }, { say: 'Ask him to teach you', then: 'Fold, turn, wait. The waiting is the difficult part, he says. Most things are ready before we are.', insight: 2 }] },
  { id: 'v6', title: 'Stones for sale', text: 'A girl sells stones from a blanket. Each has a name and a price. “That one’s Gregory. He’s expensive because he’s been through a lot.”', replies: [{ say: 'Buy Gregory', then: 'You pay with a button. Gregory turns out to be hollow, with a rift key inside. The girl is not surprised at all.', keys: 1 }, { say: 'Ask what Gregory has been through', then: 'It takes most of the night. There was a flood, a wedding, and a goose. You wake up rested.', rest: 20 }] },
  { id: 'v7', title: 'The guard of nothing', text: 'A soldier stands watch beside a gate. There is no wall on either side of it. “My orders were to hold it till relieved,” they say. “Nobody’s come.”', replies: [{ say: 'Relieve them', then: 'You salute. They salute. Then they sit down on the ground, for the first time in eleven years, and laugh until they cry.', insight: 2 }, { say: 'Stand watch together', then: 'Nothing comes. It is an excellent night for it. Your creatures take turns.', bond: 4 }] },
  { id: 'v8', title: 'Two chairs', text: 'An old man sits by a fire with a second chair across from him. “She’s late,” he says. He does not sound worried. The chair is covered in dust.', replies: [{ say: 'Leave the chair free, sit on the ground', then: 'He nods as if you passed a test. “She’d have liked you,” he says. “She’d have said so, too. Loudly.”', insight: 2 }, { say: 'Dust off the chair', then: 'He watches your hands. “Thank you,” he says. “I couldn’t, you see. It would have meant something.” He gives you the key he kept for her.', keys: 1 }] },
];
/** How a wounded stray is found. */
export const DITCH: readonly string[] = [
  'It has crawled under a cart and tries to look like a shadow. It is not very good at it.',
  'It snaps at you, then falls over from the effort, then looks offended.',
  'It is holding something in its paws and won’t let you see. When it finally does, it’s a button.',
  'It doesn’t run. It just watches your hands, as if hands have not been kind lately.',
];
