# Voices

Every spoken line of Wardbound has a recording in `public/voice`, named after the words in it (`src/core/voice.ts`). The narrator and supporting cast use Kokoro. The Warden and Wren use Pocket TTS. Both run locally. A flat reading is easy to recognise as a machine, so each line gets direction first, as an actor would.

## Direction

`direct.json` has one entry per line: `"letters:word,word"`. One letter per sentence, and then the words that matter.

| Letter | Mood | Letter | Mood | Letter | Mood |
| --- | --- | --- | --- | --- | --- |
| p | plain | o | wonder | n | stern |
| w | warm | y | wry | a | angry |
| t | tender | z | teasing | u | in a hurry |
| s | sad | j | joy | f | afraid |
| b | breaking | x | thrilled | q | asking |
| d | tired | r | proud | e | teaching |
| g | grave | h | whispering | v | telling a story |

`speak.mjs` turns that into how a line is said. The model first says how long every sound lasts and which tune the sentence has, and both are changed before the voice hears of it: pace, pitch and how far it moves, how the sentence ends, silence between the parts, and weight on the words that matter. The numbers per mood are in `MOODS` in there, and how loud a mood is stands in `GAIN` in `master.py`. For this the model has to be cut into three pieces once (`split.py`).

## A new line

1. Write the line in the game. `npm run voices` lists what has no recording yet.
2. Give it direction in `direct.json`. The key is what `npm run voices` prints. For many lines at once, write notes with a number and use `direct.py`.
3. `print.ts` writes all lines down, and `jobs.py` puts lines, people (`cast.json`) and direction together into a list of jobs.
4. For Pocket roles see below. For the other roles, `node tools/voice/speak.mjs <jobs.json> <folder> 0/1` records them. With `0/2` and `1/2` two of them share the work. It goes on where it stopped.
5. `python3 tools/voice/master.py <jobs.json> tools/voice/cast.json <folder> public/voice report.json` finishes them: loudness, a little room, mp3.
6. `npm run voices -- --clean` removes recordings that no line uses any more, and `npx vite-node tools/music/beds.ts` works out again which music lies under which conversation.

A test fails when a line has no recording, or a recording has no line.

## Continuity for the opening

The Warden and the voice in the old memories (`you`, `four`) share a speaker and pronunciation. Wren and his journal (`wren`, `journal`) share a different speaker. Keep each pair together when recording a new cast. The memories and journal retain their own pace and room sound. Keep the narrator's cast unchanged when directing the count.

The opening count uses the pulse entry in `jobs.py`. Each number needs a clear vowel before the pause is adjusted. The spacing is 60/66 seconds. After mastering, check the first vowel against `ONE` in `src/ui/film/opening.ts`. Check the other two beats and the missing fourth in the film. The line ID stays the same when only the performance changes. Use empty raw and mastered output folders for new takes because both tools skip existing files.

## Pocket TTS

Use Python 3.12 with pocket-tts==1.1.1, torch==2.8.0 (CPU), scipy and numpy.
The model is only used during production. Obtain the two published presets from
https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/tree/main
and keep the downloaded files outside this repository. Use embeddings_v2/javert.safetensors
and embeddings_v3/paul.safetensors in the same preset directory.
Use the English b6369a24 model without voice cloning. The model loader defaults
to this fallback on a machine without access to the voice cloning model.

Run `python tools/voice/pocket.py lines.json preset-directory raw-directory` with
the complete output of print.ts. It skips existing WAVs. Use the same raw directory
with master.py, passing the directed jobs as before. Use a fresh output directory,
check each take and copy only the chosen MP3s into public/voice. Keep the first ten
approved r0 takes when refreshing the cast. Those came from the edited audition.
The direction tags control mastering levels for Pocket voices. Kokoro prosody controls
are specific to speak.mjs. See public/licenses.txt for credits.
