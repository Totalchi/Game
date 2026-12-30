import type { Bench, Sound } from '../audio';

/**
 * What a film sounds like apart from its voice and its music: a heart, a rope on the ground, a door, rain.
 * Made on the spot like every other effect, so that a step falls exactly when a foot comes down.
 */
export type Air = 'rain' | 'fire' | 'wind' | 'sea' | 'birds';
const N = (semi: number): number => 220 * Math.pow(2, semi / 12);
export class Foley {
  constructor(private readonly snd: Sound) {}
  /** `wait` is how many seconds away it still is: a beat has to be planned a little ahead to fall exactly on the music. */
  private play(wait: number, make: (b: Bench, t: number) => void): void { const b = this.snd.bench; if (b) make(b, b.ac.currentTime + Math.max(0, wait + this.ahead)); }
  /** How far away the moment is that is being planned right now. */
  ahead = 0;

  /** Two thuds, the second one softer. The overtone is for the speaker of a phone, which cannot go as low as a heart. */
  heart(v = 1, wait = 0): void { this.play(wait, (b, t) => { b.tone(84, t, 0.22, 0.72 * v, 'sine', 0.55); b.tone(168, t, 0.1, 0.2 * v, 'triangle', 0.6); b.hiss(t, 0.05, 0.2 * v, 260); b.tone(70, t + 0.17, 0.2, 0.4 * v, 'sine', 0.6); b.tone(140, t + 0.17, 0.08, 0.1 * v, 'triangle', 0.6); }); }
  /** A rope that sweeps the ground, and two small feet. */
  rope(wait = 0): void { this.play(wait, (b, t) => { b.hiss(t, 0.035, 0.2, 1900); b.tone(210, t + 0.13, 0.05, 0.12, 'triangle', 0.6); b.hiss(t + 0.13, 0.03, 0.1, 620); }); }
  /** Both hands in the dough. */
  dough(wait = 0): void { this.play(wait, (b, t) => { b.tone(126, t, 0.09, 0.16, 'sine', 0.6); b.hiss(t, 0.06, 0.09, 480); }); }
  /** Something goes through the air. */
  whoosh(v = 1, wait = 0): void { this.play(wait, (b, t) => { [900, 1500, 2300].forEach((f, i) => b.hiss(t + i * 0.05, 0.13, (0.14 + (i === 1 ? 0.06 : 0)) * v, f)); }); }
  /** Two or three of them, up on the roof. */
  birds(): void { this.play(0, (b, t) => { const f = 2200 + Math.random() * 700; for (let i = 0; i < 3; i++) { b.tone(f * (1 + i * 0.06), t + i * 0.12, 0.07, 0.045, 'sine', 1.3); b.tone(f * 1.2, t + i * 0.12 + 0.05, 0.05, 0.03, 'sine', 0.8); } }); }
  /** A gust. */
  gust(secs: number): void {
    this.play(0, (b, t) => {
      const s = b.ac.createBufferSource(), f = b.ac.createBiquadFilter(), g = b.ac.createGain();
      s.buffer = noise(b.ac); s.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + secs * 0.45); f.frequency.linearRampToValueAtTime(240, t + secs);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + secs * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + secs);
      s.connect(f).connect(g).connect(b.to); s.start(t); s.stop(t + secs + 0.05);
    });
  }
  /** A flame goes out. */
  puff(): void { this.play(0, (b, t) => { b.hiss(t, 0.24, 0.24, 760); b.tone(300, t, 0.13, 0.06, 'sine', 0.4); }); }
  /** Colour that leaves: a chord that lets go, one note after another. */
  fading(secs: number): void { this.play(0, (b, t) => { [24, 19, 15, 12, 7].forEach((k, i) => { b.tone(N(k), t + (secs * i) / 6, secs * 0.55, 0.085, 'sine', 0.72); b.tone(N(k + 12), t + (secs * i) / 6, secs * 0.3, 0.025, 'triangle', 0.7); }); }); }
  /** And colour that comes back. */
  bloom(): void { this.play(0, (b, t) => { [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => { b.tone(N(12 + k), t + i * 0.055, 0.5, 0.11, 'triangle'); b.tone(N(24 + k), t + i * 0.055 + 0.02, 0.32, 0.045, 'sine'); }); }); }
  /** Small feet in a great hurry. */
  scamper(n = 8): void { this.play(0, (b, t) => { for (let i = 0; i < n; i++) { const v = 1 - i / (n + 1); b.hiss(t + i * 0.105, 0.025, 0.24 * v, 1300 + (i % 2) * 300); b.tone(250 + (i % 2) * 40, t + i * 0.105, 0.04, 0.1 * v, 'triangle', 0.7); } }); }
  /** Boots on a road. */
  steps(n: number, gap = 0.31, v = 1): void { this.play(0, (b, t) => { for (let i = 0; i < n; i++) { b.hiss(t + i * gap, 0.06, 0.17 * v, 560 + (i % 2) * 120); b.tone(118, t + i * gap, 0.06, 0.15 * v, 'sine', 0.7); } }); }
  /** A heavy door, and the bolt after it. */
  slam(v = 1): void { this.play(0, (b, t) => { b.tone(104, t, 0.2, 0.6 * v, 'sine', 0.6); b.tone(208, t, 0.06, 0.18 * v, 'triangle', 0.6); b.hiss(t, 0.09, 0.5 * v, 400); b.hiss(t + 0.17, 0.03, 0.36 * v, 1900); b.tone(430, t + 0.17, 0.04, 0.1 * v, 'square', 0.8); }); }
  /** Somebody or something lands in the grass. */
  thud(v = 1): void { this.play(0, (b, t) => { b.tone(92, t, 0.26, 0.55 * v, 'sine', 0.5); b.hiss(t, 0.14, 0.3 * v, 320); b.hiss(t + 0.05, 0.2, 0.12 * v, 1900); }); }
  /** The fire leaps. */
  flare(wait = 0): void { this.play(wait, (b, t) => { b.hiss(t, 0.3, 0.2, 900); b.hiss(t + 0.03, 0.2, 0.09, 2300); }); }
  /** A page is turned, or a letter opened. */
  paper(): void { this.play(0, (b, t) => { b.hiss(t, 0.09, 0.2, 3200); b.hiss(t + 0.1, 0.13, 0.16, 2500); }); }
  /** Wood on wood, or on somebody's shin. */
  clack(v = 1): void { this.snd.clack(v); }
  /** Something of metal. */
  ting(v = 1, up = 0): void { this.play(0, (b, t) => { b.tone(N(31 + up), t, 0.7, 0.12 * v, 'sine'); b.tone(N(31 + up) * 2.76, t, 0.3, 0.05 * v, 'sine'); b.hiss(t, 0.02, 0.2 * v, 5200); }); }
  /** An oar goes in and comes out. */
  oar(): void { this.play(0, (b, t) => { b.hiss(t, 0.28, 0.2, 700); b.hiss(t + 0.16, 0.3, 0.12, 1500); b.tone(190, t + 0.42, 0.07, 0.06, 'square', 1.2); }); }
  /** The left chain of a swing, on the way back. Nobody has ever oiled it. */
  squeak(v = 1, wait = 0): void { this.play(wait, (b, t) => { b.tone(1180, t, 0.2, 0.05 * v, 'triangle', 1.34); b.tone(1770, t + 0.02, 0.16, 0.022 * v, 'square', 1.3); b.hiss(t, 0.09, 0.03 * v, 3400); b.tone(1420, t + 0.24, 0.13, 0.03 * v, 'triangle', 0.8); }); }
  /** A pen on paper: so many strokes, and never two alike. */
  scratch(n = 5, gap = 0.09, v = 1): void { this.play(0, (b, t) => { for (let i = 0; i < n; i++) b.hiss(t + i * gap + Math.random() * 0.02, 0.05 + Math.random() * 0.03, (0.07 + Math.random() * 0.05) * v, 2600 + Math.random() * 1700); }); }
  /** Years of bread, on a counter. */
  coins(n = 8): void { this.play(0, (b, t) => { for (let i = 0; i < n; i++) { const at = t + i * 0.075 + Math.random() * 0.03, f = 2300 + Math.random() * 1500; b.tone(f, at, 0.14, 0.05, 'sine'); b.tone(f * 1.52, at, 0.09, 0.025, 'sine'); b.hiss(at, 0.012, 0.09, 5200); } }); }
  splash(v = 1): void { this.play(0, (b, t) => { b.hiss(t, 0.16, 0.24 * v, 900); b.hiss(t + 0.05, 0.3, 0.13 * v, 2300); for (let i = 0; i < 4; i++) b.tone(620 + Math.random() * 700, t + 0.12 + i * 0.07, 0.05, 0.03 * v, 'sine', 1.6); }); }
  /** Something small that jumps out of somewhere. */
  pop(up = 0, v = 1): void { this.play(0, (b, t) => { b.tone(N(7 + up), t, 0.09, 0.15 * v, 'sine', 1.7); b.tone(N(19 + up), t + 0.03, 0.12, 0.06 * v, 'triangle'); }); }
  /** Four notes that belong together, one at a time: Bloom, Tide, Storm, Fire. */
  beatnote(i: number): void { this.play(0, (b, t) => { const f = N([0, 4, 7, 12][i] ?? 12); b.tone(f, t, 0.9, 0.15, 'triangle'); b.tone(f * 2, t + 0.02, 0.6, 0.06, 'sine'); }); }
  /** Paper that catches, or a coal in the water. */
  sizzle(secs = 0.7, v = 1): void { this.play(0, (b, t) => { b.hiss(t, secs, 0.15 * v, 3800); for (let i = 0; i < 9; i++) b.hiss(t + Math.random() * secs, 0.02, 0.17 * v, 1800 + Math.random() * 2600); }); }
  /** A row of voices that are all pleased about the same thing, from far away. */
  cheers(n = 3): void { this.play(0, (b, t) => { for (let i = 0; i < n; i++) { const f = 300 + i * 70 + Math.random() * 40; b.tone(f, t + i * 0.06, 0.32, 0.055, 'triangle', 1.32); b.tone(f * 1.5, t + i * 0.06 + 0.04, 0.24, 0.02, 'sine', 1.3); } }); }
  /** The bell itself. Once is enough. */
  knell(v = 1): void { this.play(0, (b, t) => { [[-21, 3.4, 0.4], [-9, 2.8, 0.26], [-2, 2, 0.12], [3, 1.5, 0.1], [10, 0.9, 0.05]].forEach(([k, len, a]) => b.tone(N(k), t, len, a * v, 'sine')); b.hiss(t, 0.06, 0.24 * v, 900); }); }
  /** A stone wall that is asked for too much. */
  crack(v = 1): void { this.play(0, (b, t) => { b.hiss(t, 0.05, 0.6 * v, 2600); b.tone(150, t, 0.12, 0.4 * v, 'square', 0.4); for (let i = 0; i < 5; i++) b.hiss(t + 0.08 + i * 0.07, 0.04, 0.2 * v * (1 - i / 6), 900 + i * 260); }); }
  /** What a Perfect sounds like, the notes of the rhyme, the ring that closes. */
  perfect(combo = 12): void { this.snd.perfect(combo); }
  lap(rank: number, secs: number): void { this.snd.lap(rank, secs); }
  surge(): void { this.snd.surge(); }
  rhyme(lines: 3 | 4 | 5): void { this.snd.cue(`rhyme${lines}`); }
  knock(): void { this.snd.cue('knock'); }

  // ---------------------------------------------------------------- what goes on for as long as you are there
  private now: { kind: Air; gain: GainNode; stop: () => void } | null = null;
  private crackle = 0;
  /** The weather, or a fire nearby. The one before fades out while this one comes up. */
  air(kind: Air | null, v = 1): void {
    if (this.now?.kind === kind) return;
    const b = this.snd.bench;
    this.still();
    if (!kind || !b) return;
    const ac = b.ac, t = ac.currentTime, gain = ac.createGain(), all: AudioBufferSourceNode[] = [], swell: OscillatorNode[] = [];
    const layer = (type: BiquadFilterType, freq: number, q: number, vol: number, sway?: [secs: number, far: number]): void => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise(ac); s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
      if (sway) { const o = ac.createOscillator(), d = ac.createGain(); o.frequency.value = 1 / sway[0]; d.gain.value = vol * sway[1]; o.connect(d).connect(g.gain); o.start(t); swell.push(o); }
      s.connect(f).connect(g).connect(gain); s.start(t, Math.random() * 2); all.push(s);
    };
    if (kind === 'rain') { layer('highpass', 2600, 0.4, 0.05); layer('bandpass', 1100, 0.6, 0.08, [5.5, 0.3]); }
    else if (kind === 'fire') { layer('lowpass', 230, 0.7, 0.22, [1.3, 0.35]); layer('bandpass', 900, 0.8, 0.018, [0.7, 0.6]); }
    else if (kind === 'wind') { layer('bandpass', 330, 1.4, 0.2, [6, 0.55]); layer('bandpass', 760, 3, 0.05, [4.1, 0.8]); }
    else if (kind === 'sea') { layer('lowpass', 520, 0.5, 0.2, [4.6, 0.75]); layer('highpass', 2400, 0.4, 0.022, [4.6, 0.9]); }
    else layer('bandpass', 420, 0.8, 0.03, [7, 0.6]);
    gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(v, t + 0.8); gain.connect(b.to);
    this.now = { kind, gain, stop: () => { const n = ac.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), n); gain.gain.linearRampToValueAtTime(0.0001, n + 0.7); for (const x of [...all, ...swell]) x.stop(n + 0.75); } };
    this.crackle = 0;
  }
  /** Once per picture: a spark, a drop, a bird. Never two at the same distance from each other. */
  alive(time: number): void {
    const kind = this.now?.kind;
    if (!kind || time < this.crackle) return;
    this.crackle = time + (kind === 'fire' ? 0.05 + Math.random() * 0.38 : kind === 'rain' ? 0.06 + Math.random() * 0.25 : kind === 'birds' ? 0.9 + Math.random() * 2.2 : 99);
    if (kind === 'birds') return this.birds();
    this.play(0, (b, t) => { if (kind === 'fire') b.hiss(t, 0.012 + Math.random() * 0.02, 0.07 + Math.random() * 0.2, 1400 + Math.random() * 3000); else if (kind === 'rain') b.tone(900 + Math.random() * 900, t, 0.04, 0.025 + Math.random() * 0.03, 'sine', 0.5); });
  }
  still(): void { this.now?.stop(); this.now = null; }
  /** Somebody has gone on: whatever was planned is no longer true. */
  cut(): void { this.now = null; this.snd.cut(); }
}
/** Three seconds of noise, long enough not to hear it come round. */
let hush: AudioBuffer | null = null;
function noise(ac: AudioContext): AudioBuffer {
  if (hush && hush.sampleRate === ac.sampleRate) return hush;
  const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (hush = b);
}
