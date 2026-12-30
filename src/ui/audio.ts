import type { Cue } from '../core/data';
import { mute, voiceId } from '../core/voice';

/** Effects are made on the spot. Music and voices are recordings, fetched when they are first needed: see tools/music and tools/voice. */
const N = (semi: number): number => 220 * Math.pow(2, semi / 12);
/** Every song file carries 0.4 seconds of its neighbours on both sides, so it can be looped anywhere inside that margin. */
const EDGE = 0.52, FIRST = 0.4;
/** Beats and tempo of every song, from tools/music/score.py. The loop has to be exact: half a millisecond too long is a click every time it comes round. */
export const SCORE: Record<string, [beats: number, bpm: number]> = {
  home: [128, 88], home2: [128, 88], memory: [64, 88], story: [64, 66], boss: [128, 138], night: [128, 128],
  home1: [128, 88], last1: [64, 88], last2: [64, 56], last3: [128, 88], last4: [160, 100], below: [160, 126],
  keepers: [32, 60], choir: [32, 58], unbound: [32, 96], archive: [32, 76],
  cinder: [128, 104], reach: [96, 118], rot: [128, 96], span: [128, 112], pyre: [128, 92], hollow: [128, 84],
  cinder2: [192, 96], reach2: [128, 76], rot2: [192, 132], span2: [128, 90], pyre2: [128, 74], hollow2: [160, 88],
  run: [192, 148], jig: [288, 174], iron: [128, 92], sneak: [192, 116], wave: [160, 126], bright: [192, 132],
  elite: [128, 124], boss2: [192, 150], boss3: [288, 168], morning: [128, 100], dusk: [192, 92],
  warmth: [64, 62], weight: [64, 58], window: [64, 68],
};
/** Beats in a bar, where it is not four. */
const BAR: Record<string, number> = { reach: 3, cinder2: 3, rot2: 3, jig: 3, boss3: 3, dusk: 3, hollow2: 5, wave: 5 };
export const songLength = (name: string): number => { const [beats, bpm] = SCORE[name.replace('_f', '')]; return beats * 60 / bpm; };
/** The skipping rhyme, line by line: semitones above A3, and beats. The same notes as in tools/music/score.py. */
const RHYME: readonly (readonly [number, number][])[] = [[[15, 1], [15, 0.5], [12, 0.5], [17, 1], [15, 1]], [[13, 1], [13, 0.5], [10, 0.5], [15, 1], [12, 1]], [[12, 1], [12, 0.5], [8, 0.5], [10, 2]], [[12, 1], [15, 0.5], [17, 0.5], [20, 1], [15, 1]], [[17, 1], [15, 0.5], [12, 0.5], [10, 1], [12, 1], [15, 1]]];
/** Decoded music is large. Three songs is a place, its fight, and home. */
const KEEP_SONGS = 3, KEEP_LINES = 6;
/** Someone is talking: the music steps back about 20 decibels below the voice, the distance WCAG asks for. */
const DUCK = 0.34;
interface Playing { name: string; src: AudioBufferSourceNode; gain: GainNode; at: number; from: number; len: number }
export interface Levels { music: number; sfx: number; voice: number }
/** What somebody needs who makes noises of their own: the clock, the way out, and the two instruments there are. */
export interface Bench { ac: AudioContext; to: GainNode; tone: (f: number, at: number, len: number, vol: number, type: OscillatorType, slide?: number) => void; hiss: (at: number, len: number, vol: number, freq: number) => void }

export class Sound {
  private ac: AudioContext | null = null;
  private music!: GainNode;
  private duck!: GainNode;
  private sfx!: GainNode;
  private voice!: GainNode;
  private noise!: AudioBuffer;
  private level: Levels = { music: 0.7, sfx: 0.8, voice: 1 };
  private songs = new Map<string, Promise<AudioBuffer | null>>();
  private lines = new Map<string, Promise<AudioBuffer | null>>();
  private now: Playing | null = null;
  private wanted = '';
  /** Where a song was when it was left, so that it can go on instead of starting over. */
  private left = new Map<string, number>();
  private talk: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private turn = 0;
  private lastBuy = 0;
  private run = 0;

  /** Browsers only allow sound after a touch or key press. */
  unlock(): void {
    if (!this.ac) {
      try {
        this.ac = new AudioContext();
      } catch {
        return;
      }
      const ac = this.ac;
      const comp = ac.createDynamicsCompressor();
      comp.connect(ac.destination);
      this.music = ac.createGain();
      this.duck = ac.createGain();
      this.sfx = ac.createGain();
      this.voice = ac.createGain();
      this.music.connect(this.duck).connect(comp);
      this.sfx.connect(comp);
      // Voices skip the compressor, so an effect never pushes them down.
      this.voice.connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.levels(this.level);
    }
    if (this.ac.state !== 'running') void this.ac.resume().catch(() => undefined);
    if (this.wanted && this.now?.name !== this.wanted) this.song(this.wanted);
  }
  levels(l: Levels): void {
    this.level = l;
    if (!this.ac) return;
    this.music.gain.value = 0.85 * l.music * l.music;
    this.sfx.gain.value = 0.94 * l.sfx * l.sfx;
    this.voice.gain.value = 1.15 * l.voice * l.voice;
    if (l.music && this.wanted && !this.now) this.song(this.wanted);
  }
  pause(): void {
    if (this.ac?.state === 'running') void this.ac.suspend();
  }

  // ------------------------------------------------------------ recordings
  private said = false;
  /** Called once when something cannot be heard because there is no connection. */
  silent: () => void = () => undefined;
  private async load(url: string, rate: number, channels: number): Promise<AudioBuffer | null> {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      const data = await r.arrayBuffer();
      // Decoding at the rate of the file keeps it small in memory.
      let small: BaseAudioContext;
      try { small = new OfflineAudioContext(channels, 1, rate); } catch { small = this.ac!; }
      return await small.decodeAudioData(data);
    } catch {
      // Silence without a reason looks like something broken, so say it once.
      if (!navigator.onLine && !this.said) { this.said = true; this.silent(); }
      return null;
    }
  }
  private keep<T>(store: Map<string, T>, key: string, max: number, make: () => T): T {
    const had = store.get(key) ?? make();
    store.delete(key);
    store.set(key, had);
    for (const k of store.keys()) if (store.size > max && k !== this.now?.name) store.delete(k);
    return had;
  }
  /**
   * Fade over to a song. The calm and the wild version of a place are the same tune at the same speed, so it carries on where it was.
   * Otherwise it begins at `part` of the song, from 0 to 1, or with -1 where it was left the last time.
   */
  song(name: string, part = 0): void {
    this.wanted = name;
    if (!this.ac || !this.level.music || this.now?.name === name) return;
    if (!name) return this.leave(2.2);
    void this.keep(this.songs, name, KEEP_SONGS, () => this.load(`music/${name}.mp3`, 32000, 2)).then((b) => {
      if (!b) { this.songs.delete(name); return; }
      if (this.wanted !== name || this.now?.name === name || !this.ac) return;
      const ac = this.ac, t = ac.currentTime + 0.03, len = songLength(name), was = this.now;
      const twin = !!was && was.name.replace('_f', '') === name.replace('_f', ''), from = twin && was ? (was.from + t - was.at) % was.len : part < 0 ? this.left.get(name) ?? 0 : part * len;
      const src = ac.createBufferSource(), gain = ac.createGain();
      src.buffer = b;
      src.loop = true;
      src.loopStart = EDGE;
      src.loopEnd = EDGE + len;
      this.leave(twin ? 0.5 : 1.4);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(1, t + (twin ? 0.4 : 1.2));
      src.connect(gain).connect(this.music);
      src.start(t, EDGE + (from % len));
      this.now = { name, src, gain, at: t, from, len };
    });
  }
  /** How long this song has been playing, or null when it is not. */
  since(name: string): number | null {
    return this.now?.name === name && this.ac ? this.ac.currentTime - this.now.at : null;
  }
  /** How often a song has come round by now, counted from its first note. Null when it does not play. */
  through(name: string): number | null {
    return this.now?.name === name && this.ac ? (this.now.from + this.ac.currentTime - this.now.at) / this.now.len : null;
  }
  /** Milliseconds until the next bar of the music is heard, and how long a bar lasts. Null while nothing plays. */
  bar(): [next: number, len: number] | null { return this.grid(false); }
  /** The same for a single beat. */
  beat(): [next: number, len: number] | null { return this.grid(true); }
  private grid(one: boolean): [number, number] | null {
    const n = this.now, ac = this.ac;
    if (!n || !ac || ac.state !== 'running') return null;
    const tune = n.name.replace('_f', ''), [, bpm] = SCORE[tune], len = ((one ? 1 : BAR[tune] ?? 4) * 60) / bpm;
    // The first beat of every file falls FIRST seconds in, and playback starts a little after that.
    const at = n.from + ac.currentTime - this.late - n.at + EDGE - FIRST;
    return [(len - (((at % len) + len) % len)) * 1000, len * 1000];
  }
  /** Seconds between playing something and hearing it. With wireless earphones that is quite a lot. */
  get late(): number { return this.ac ? this.ac.outputLatency || this.ac.baseLatency || 0 : 0; }
  /** The clock of the sound, or null while it stands still. */
  get clock(): number | null { return this.ac?.state === 'running' ? this.ac.currentTime : null; }
  private leave(secs: number): void {
    const n = this.now;
    if (!n || !this.ac) return;
    const t = this.ac.currentTime;
    this.left.set(n.name, (n.from + t - n.at) % n.len);
    n.gain.gain.cancelScheduledValues(t);
    n.gain.gain.setValueAtTime(Math.max(0.0001, n.gain.gain.value), t);
    n.gain.gain.linearRampToValueAtTime(0.0001, t + secs);
    n.src.stop(t + secs + 0.05);
    this.now = null;
  }
  private line(who: string, text: string): Promise<AudioBuffer | null> {
    const id = voiceId(who, text);
    return this.keep(this.lines, id, KEEP_LINES, () => this.load(`voice/${id}.mp3`, 24000, 1));
  }
  /** Fetch a line before it is needed, so nobody pauses to think in the wrong place. */
  ready(who: string, text: string): void {
    if (this.speaks && !mute(text)) void this.line(who, text);
  }
  get speaks(): boolean {
    return !!this.ac && this.level.voice > 0;
  }
  /**
   * Say a line. `done` hears whether it was really spoken to the end; a new line or `hush` cuts it off without a word.
   * A film can let it `wait` a moment, for the music, and hears at which time of the clock it has `begun`.
   */
  say(who: string, text: string, done: (spoken: boolean) => void = () => undefined, dim = false, film?: { wait: () => number; begun: (at: number) => void }): void {
    this.hush();
    const mine = ++this.turn;
    if (!this.speaks || mute(text)) return done(false);
    void this.line(who, text).then((b) => {
      if (mine !== this.turn || !this.ac) return;
      if (!b || this.ac.state !== 'running') return done(false);
      const ac = this.ac, src = ac.createBufferSource(), gain = ac.createGain();
      src.buffer = b;
      if (dim) {
        // Burned words: you hear that somebody speaks, and nothing else.
        const f = ac.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 0.5;
        gain.gain.value = 1.7;
        src.connect(f).connect(gain).connect(this.voice);
      } else src.connect(gain).connect(this.voice);
      src.onended = () => { if (mine !== this.turn) return; this.talk = null; this.dip(1, 0.9); done(true); };
      this.dip(DUCK, 0.25);
      const at = ac.currentTime + (film?.wait() ?? 0);
      src.start(at);
      film?.begun(at);
      this.talk = { src, gain };
    });
  }
  hush(): void {
    this.turn++;
    if (!this.talk || !this.ac) return;
    const t = this.ac.currentTime, { src, gain } = this.talk;
    this.talk = null;
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0.0001, t + 0.05);
    src.stop(t + 0.06);
    this.dip(1, 0.9);
  }
  private dip(to: number, secs: number): void {
    const g = this.duck.gain, t = this.ac!.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(to, t, secs / 3);
  }

  private tone(f: number, at: number, len: number, vol: number, type: OscillatorType, to: GainNode, slide = 0): void {
    const ac = this.ac!;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(to);
    o.start(at);
    o.stop(at + len + 0.02);
  }
  private hiss(at: number, len: number, vol: number, freq: number, to: GainNode): void {
    const ac = this.ac!;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(to);
    s.start(at);
    s.stop(at + len);
  }

  private get on(): boolean {
    return !!this.ac && this.level.sfx > 0 && this.ac.state === 'running';
  }
  /** What a Perfect sounds like at the gate. The notes stay the same, only the instrument changes. */
  drum = 'chime';
  perfect(combo: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime, k = [0, 3, 5, 7, 10, 12][Math.floor(combo / 4) % 6], to = this.sfx;
    switch (this.drum) {
      case 'wood': this.tone(N(24 + k), t, 0.07, 0.42, 'square', to, 0.86); this.hiss(t, 0.025, 0.3, 2400, to); return;
      case 'box': this.tone(N(36 + k), t, 0.5, 0.2, 'sine', to); this.tone(N(48 + k), t, 0.16, 0.08, 'sine', to); return;
      case 'glass': this.tone(N(31 + k), t, 0.7, 0.18, 'sine', to); this.tone(N(31 + k) * 2.76, t, 0.3, 0.07, 'sine', to); return;
      case 'drum': this.tone(150, t, 0.26, 0.55, 'sine', to, 0.36); this.tone(N(12 + k), t, 0.1, 0.16, 'triangle', to); this.hiss(t, 0.06, 0.2, 900, to); return;
      case 'choir': for (const [i, d] of [0, 7, 12].entries()) this.tone(N(12 + k + d) * (1 + (i - 1) * 0.004), t, 0.42, 0.12, 'triangle', to); return;
    }
    this.tone(N(24 + k), t, 0.16, 0.3, 'triangle', this.sfx);
    this.tone(N(31 + k), t + 0.05, 0.2, 0.2, 'sine', this.sfx);
    this.hiss(t, 0.05, 0.25, 5000, this.sfx);
  }
  good(): void {
    if (this.on) this.tone(N(17), this.ac!.currentTime, 0.12, 0.24, 'triangle', this.sfx);
  }
  miss(): void {
    if (this.on) this.tone(140, this.ac!.currentTime, 0.2, 0.3, 'sawtooth', this.sfx, 0.5);
  }
  tap(): void {
    if (this.on) this.tone(560, this.ac!.currentTime, 0.05, 0.12, 'sine', this.sfx, 1.3);
  }
  /** A die on a wooden table. */
  clack(hard: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime, k = 0.9 + Math.random() * 0.25;
    this.tone(310 * k, t, 0.055, 0.34 * hard, 'triangle', this.sfx, 0.55);
    this.hiss(t, 0.03, 0.5 * hard, 2100 * k, this.sfx);
  }
  deny(): void {
    if (this.on) this.tone(190, this.ac!.currentTime, 0.09, 0.16, 'square', this.sfx, 0.8);
  }
  /** Buying quickly in a row climbs the scale. */
  buy(): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.run = t - this.lastBuy < 0.6 ? Math.min(14, this.run + 1) : 0;
    this.lastBuy = t;
    this.tone(N(12 + this.run), t, 0.11, 0.26, 'triangle', this.sfx);
    this.tone(N(19 + this.run), t + 0.04, 0.12, 0.16, 'sine', this.sfx);
  }
  fanfare(big = false): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    (big ? [0, 4, 7, 12, 16, 19, 24] : [0, 4, 7, 12]).forEach((k, i) => this.tone(N(12 + k), t + i * 0.075, 0.42, 0.22, 'triangle', this.sfx));
    this.hiss(t, 0.35, 0.12, 6000, this.sfx);
  }
  /** What belongs to a line of the story: a music box with so many lines of the rhyme, somebody at the door, or the bell. */
  tickVoice(layer: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.tone([120, 640, 310, 950][layer], t, layer ? 0.06 : 0.2, layer ? 0.1 : 0.36, layer ? 'triangle' : 'sine', this.sfx, 0.46);
    if (layer) this.hiss(t, 0.025, 0.07, 1300 + layer * 500, this.sfx);
  }
  cue(what: Cue): void {
    if (!this.on) return;
    const t = this.ac!.currentTime + 0.05;
    if (what === 'knock') for (const s of [0, 0.34, 0.68]) { this.tone(118, t + s, 0.09, 0.5, 'sine', this.sfx, 0.6); this.hiss(t + s, 0.05, 0.25, 420, this.sfx); }
    else if (what === 'four') for (let i = 0; i < 4; i++) { this.tone(N(-9), t + i * 0.68, 0.62, 0.2, 'sine', this.sfx); this.tone(N(10), t + i * 0.68, 0.4, 0.06, 'triangle', this.sfx); }
    else {
      let at = t;
      for (const line of RHYME.slice(0, Number(what[5]))) for (const [k, beats] of line) { this.tone(N(12 + k), at, 0.7, 0.085, 'sine', this.sfx); this.tone(N(24 + k), at, 0.22, 0.03, 'triangle', this.sfx); at += beats * 0.4; }
    }
  }
  /** The thump of a blow. `v` is how well it was timed. */
  hit(v: number, sharp: boolean): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.tone(150 + v * 50, t, 0.14 + v * 0.1, 0.35 + v * 0.35, 'square', this.sfx, 0.3);
    this.hiss(t, 0.07 + v * 0.07, 0.25 + v * 0.3, sharp ? 3200 : 1200, this.sfx);
    if (v >= 1) this.tone(70, t, 0.3, 0.7, 'sine', this.sfx, 0.5);
  }
  reaction(): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    [0, 7, 12, 19].forEach((k, i) => this.tone(N(12 + k), t + i * 0.035, 0.3, 0.2, 'sawtooth', this.sfx, 1.5));
    this.hiss(t, 0.4, 0.4, 2200, this.sfx);
  }
  /** Resonance reaches a higher tier. */
  rise(tier: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    [0, 4, 7, 12].slice(0, tier + 1).forEach((k, i) => this.tone(N(19 + tier * 2 + k), t + i * 0.055, 0.34, 0.2, 'triangle', this.sfx));
  }
  shatter(): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.tone(90, t, 0.5, 0.8, 'sine', this.sfx, 0.4);
    for (let i = 0; i < 5; i++) this.tone(1400 + i * 410, t + i * 0.03, 0.18, 0.12, 'triangle', this.sfx, 0.7);
    this.hiss(t, 0.5, 0.5, 4200, this.sfx);
  }
  kill(boss: boolean): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.tone(boss ? 170 : 300, t, boss ? 0.55 : 0.12, boss ? 0.5 : 0.12, 'square', this.sfx, 0.3);
    if (boss) this.hiss(t, 0.45, 0.5, 700, this.sfx);
  }
  /** Regalia arrive with a choir. */
  regal(): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    [0, 7, 12, 16, 19].forEach((k, i) => { this.tone(N(k), t + i * 0.03, 1.1, 0.13, 'sawtooth', this.sfx); this.tone(N(24 + k), t + 0.12 + i * 0.07, 0.8, 0.1, 'sine', this.sfx); });
    this.hiss(t, 0.7, 0.2, 5200, this.sfx);
  }
  surge(): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.tone(110, t, 0.7, 0.35, 'sawtooth', this.sfx, 6);
    this.hiss(t, 0.5, 0.3, 3000, this.sfx);
  }

  // ---------------------------------------------------------------- the Rift
  /** Whatever sounds while it opens goes through a door of its own, so that a tap can cut it short. */
  private door: GainNode | null = null;
  private get rite(): GainNode {
    if (!this.door) { this.door = this.ac!.createGain(); this.door.connect(this.sfx); }
    return this.door;
  }
  cut(): void {
    const d = this.door;
    if (!d || !this.ac) return;
    this.door = null;
    d.gain.setValueAtTime(1, this.ac.currentTime);
    d.gain.linearRampToValueAtTime(0.0001, this.ac.currentTime + 0.05);
    setTimeout(() => d.disconnect(), 120);
  }
  /** For the films, see film/foley.ts. Null when nobody can hear it. */
  get bench(): Bench | null {
    if (!this.on) return null;
    const to = this.rite;
    return { ac: this.ac!, to, tone: (f, at, len, vol, type, slide) => this.tone(f, at, len, vol, type, to, slide), hiss: (at, len, vol, freq) => this.hiss(at, len, vol, freq, to) };
  }
  /** The music steps back for a while, and comes back by itself, also when the window has gone in the meantime. */
  private low(secs: number): void {
    this.dip(0.3, 0.3);
    clearTimeout(this.lowFor);
    this.lowFor = window.setTimeout(() => { if (this.ac && !this.talk) this.dip(1, 1.6); }, secs * 1000);
  }
  private lowFor = 0;
  /** Once around the ring: a tick for every stone, higher for every rarity, and then it locks. */
  lap(rank: number, secs: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime, to = this.rite, root = [0, 3, 7, 12, 15][rank], end = t + secs - 0.03;
    [0, 3, 5, 7, 10, 12, 15, 17, 19].forEach((k, i) => { const at = t + (secs * i) / 9.6; this.tone(N(root + k), at, 0.09, 0.07 + i * 0.012, 'triangle', to); this.hiss(at, 0.02, 0.16, 2400 + i * 160, to); });
    this.tone(105 + rank * 6, end, 0.24, 0.55, 'sine', to, 0.45);
    this.hiss(end, 0.06, 0.4, 620, to);
    for (const k of [0, 7, 12]) this.tone(N(root + k), end, 0.34, 0.1, 'triangle', to);
  }
  /** Ten cards on a table. */
  deal(n: number, gap: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime;
    this.fanfare();
    for (let i = 0; i < n; i++) this.hiss(t + 0.08 + i * gap, 0.035, 0.34, 1700 + (i % 3) * 260, this.sfx);
  }
  /** A card is turned: every next one is a step higher. */
  flip(k: number, rank: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime, note = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22][Math.min(9, k)];
    this.hiss(t, 0.035, 0.3, 3000, this.sfx);
    this.tone(N(12 + note), t + 0.04, 0.14, 0.2, 'triangle', this.sfx);
    if (rank) for (const [i, d] of [0, 7, 12].entries()) this.tone(N(24 + note + d), t + 0.05 + i * 0.05, 0.34, 0.11, 'sine', this.sfx);
  }
  /** Something rare is close: a heart that beats faster and faster under a tone that climbs. */
  omen(rank: number, secs: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime, to = this.rite;
    this.low(secs + 1);
    for (let at = 0, gap = 0.42; at < secs - 0.08; at += gap, gap *= 0.8) { this.tone(74, t + at, 0.15, 0.75, 'sine', to, 0.6); this.tone(60, t + at + 0.12, 0.16, 0.5, 'sine', to, 0.6); }
    this.tone(N([0, 0, -5, -3, 0][rank]), t, secs, 0.09, 'sawtooth', to, 2);
  }
  /** It stands there, and you do not see yet who it is. */
  gather(rank: number, secs: number): void {
    if (!this.on || rank < 2) return;
    const t = this.ac!.currentTime, to = this.rite, root = [0, 0, 0, 3, -2][rank];
    this.low(secs + 1);
    for (const [i, k] of [0, 7, 12, 19].entries()) this.tone(N(root - 12 + k), t + i * 0.03, secs + 0.2, 0.05, 'sawtooth', to, 1.02);
    const n = Math.round(secs * 15);
    for (let i = 0; i < n; i++) this.tone(N(root + 24 + (i % 2 ? 7 : 0) + Math.floor((i / n) * 5)), t + (secs * i) / n, 0.07, 0.03 + (i / n) * 0.07, 'sine', to);
    for (let at = 0, gap = 0.4; at < secs - 0.08; at += gap, gap *= 0.84) this.tone(70, t + at, 0.16, 0.7, 'sine', to, 0.6);
  }
  /** And there it is. The rarer, the longer: an Epic gets a choir, a Legendary a second chord, and a Mythic a whole procession. */
  arrive(rank: number): void {
    this.cut();
    if (!this.on) return;
    if (rank < 2) { this.fanfare(rank > 0); return; }
    const t = this.ac!.currentTime, to = this.rite;
    const choir = (at: number, root: number, len: number, minor = false): void => { for (const [i, k] of [0, 7, 12, minor ? 15 : 16, 19].entries()) { this.tone(N(root + k), t + at + i * 0.02, len, 0.085, 'sawtooth', to); this.tone(N(root + 12 + k), t + at + i * 0.03, len * 0.8, 0.055, 'triangle', to); } };
    const boom = (at: number, v: number): void => { this.tone(88, t + at, 0.7, v, 'sine', to, 0.3); this.hiss(t + at, 0.6, v * 0.5, 3600, to); };
    const bells = (at: number, root: number, up: number[]): void => up.forEach((k, i) => { this.tone(N(root + k), t + at + i * 0.07, 0.6, 0.13, 'triangle', to); this.tone(N(root + 12 + k), t + at + i * 0.07, 0.3, 0.05, 'sine', to); });
    boom(0, 0.85);
    if (rank === 2) { choir(0, 0, 1.3); bells(0.05, 12, [0, 4, 7, 12, 16, 19, 24]); }
    else if (rank === 3) { choir(0, -2, 0.75); bells(0.04, 10, [0, 4, 7, 12, 16]); boom(0.62, 0.6); choir(0.62, 3, 2.1); bells(0.66, 15, [0, 4, 7, 12, 16, 19, 24, 28]); bells(1.5, 27, [0, 7, 12, 16]); }
    else { choir(0, 0, 0.6, true); boom(0.55, 0.6); choir(0.55, -4, 0.6); boom(1.1, 0.7); choir(1.1, -2, 0.6); boom(1.65, 0.9); choir(1.65, 0, 2.8); bells(0.05, 12, [0, 3, 7, 12]); bells(0.6, 8, [0, 4, 7, 12, 16]); bells(1.15, 10, [0, 4, 7, 12, 16]); bells(1.7, 12, [0, 4, 7, 12, 16, 19, 24, 28, 31, 36]); bells(2.7, 24, [0, 7, 12, 16, 19]); }
    this.low([0, 0, 0.9, 2.2, 3.6][rank]);
  }
}
