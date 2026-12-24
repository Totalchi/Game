/** All sound is synthesised here: an original score that follows the battle's own beat, plus effects. */
const N = (semi: number): number => 220 * Math.pow(2, semi / 12);
/** One bass root per bar and a five-note scale per region; melodies are drawn from these with a fixed seed. */
const SONGS: { roots: number[]; scale: number[]; wave: OscillatorType; seed: number }[] = [
  { roots: [-12, -12, -16, -14], scale: [0, 3, 5, 7, 10], wave: 'triangle', seed: 11 },
  { roots: [-10, -14, -17, -12], scale: [2, 5, 7, 9, 12], wave: 'sine', seed: 23 },
  { roots: [-7, -12, -9, -14], scale: [0, 2, 5, 7, 9], wave: 'triangle', seed: 37 },
  { roots: [-15, -10, -12, -8], scale: [2, 4, 7, 9, 11], wave: 'sine', seed: 41 },
  { roots: [-12, -9, -14, -14], scale: [0, 2, 3, 7, 10], wave: 'triangle', seed: 53 },
  { roots: [-13, -13, -12, -18], scale: [-1, 0, 3, 6, 7], wave: 'sawtooth', seed: 67 },
];

export class Sound {
  private ac: AudioContext | null = null;
  private music!: GainNode;
  private sfx!: GainNode;
  private noise!: AudioBuffer;
  musicOn = true;
  sfxOn = true;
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
      this.sfx = ac.createGain();
      this.music.connect(comp);
      this.sfx.connect(comp);
      this.noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
    }
    if (this.ac.state !== 'running') void this.ac.resume();
  }
  apply(): void {
    if (!this.ac) return;
    this.music.gain.value = this.musicOn ? 0.34 : 0;
    this.sfx.gain.value = this.sfxOn ? 0.6 : 0;
  }
  pause(): void {
    if (this.ac?.state === 'running') void this.ac.suspend();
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

  /** Called on each battle beat. `heat` 0-1 adds layers as the combo climbs. */
  beat(n: number, region: number, heat: number, surge: boolean, boss: boolean, len: number): void {
    if (!this.ac || !this.musicOn || this.ac.state !== 'running') return;
    const song = SONGS[region], t = this.ac.currentTime + 0.01, m = this.music;
    const bar = Math.floor(n / 4), root = song.roots[bar % 4], q = n % 4;
    this.tone(120, t, 0.2, 0.75, 'sine', m, 0.36);
    if (q % 2 === 1 || boss) this.hiss(t, 0.12, 0.2, 1900, m);
    if (heat > 0.2 || surge) for (const k of [0, 0.5]) this.hiss(t + k * len, 0.04, 0.12, 8000, m);
    if (q === 0) for (const k of [0, 7, 12]) this.tone(N(root + 12 + k), t, len * 3.9, 0.07, 'sine', m);
    this.tone(N(root), t, len * 0.8, 0.26, 'triangle', m);
    if (boss) this.tone(N(root), t + len * 0.5, len * 0.4, 0.18, 'sawtooth', m);
    const steps = surge ? [0, 0.25, 0.5, 0.75] : heat > 0.45 ? [0, 0.5, 0.75] : [0, 0.5];
    for (const k of steps) {
      const h = Math.imul((n % 32) * 4 + k * 4 + 1, 2654435761 ^ (song.seed * 7919)) >>> 0;
      if (h % 100 > 62 + heat * 25) continue;
      const deg = song.scale[(h >>> 8) % 5] + ((h >>> 16) % 3 === 0 ? 12 : 0);
      this.tone(N(deg + 12), t + k * len, len * 0.7, song.wave === 'sawtooth' ? 0.05 : 0.11, song.wave, m);
      if (heat > 0.7) this.tone(N(deg + 24), t + k * len + 0.09, len * 0.4, 0.035, 'sine', m);
    }
  }
  private get on(): boolean {
    return !!this.ac && this.sfxOn && this.ac.state === 'running';
  }
  perfect(combo: number): void {
    if (!this.on) return;
    const t = this.ac!.currentTime, k = [0, 3, 5, 7, 10, 12][Math.floor(combo / 4) % 6];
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
  charge(): void {
    if (this.on) this.tone(90, this.ac!.currentTime, 1.1, 0.3, 'triangle', this.sfx, 7);
  }
}
