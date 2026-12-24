import { ERAS, TIMING, auto, greedy, needed, random, spam, type Policy, type Timing } from './lab';

/** Prints what timing and choices are worth. Six staircases each; the error is about 2%. Takes half a minute. */
const args = (globalThis as unknown as { process: { argv: string[] } }).process.argv, era = args.find((x) => x in ERAS) ?? 'mid';
const need = (p: Policy, k: Timing): number => Math.exp([1, 2, 3, 4, 5, 6].reduce((a, i) => a + Math.log(needed(era, p, k, 400, i).need), 0) / 6);
const ref = need(auto, TIMING.mid), line = (name: string, v: number): void => console.log(name.padEnd(26), (v / ref).toFixed(2));
console.log(`Strength needed to win half of all fights, ${era} game. Auto with ordinary timing is 1.00.`);
for (const k of ['none', 'new', 'pro', 'all']) line(`timing: ${k}`, need(auto, TIMING[k]));
line('choices: one button', need(spam, TIMING.mid));
line('choices: random', need(random, TIMING.mid));
line('choices: biggest number', need(greedy, TIMING.mid));
