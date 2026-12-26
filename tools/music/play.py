"""Turns score.py into loops: score -> MIDI -> FluidSynth with the FluidR3 sound font (MIT) -> mp3.
   python3 play.py outdir [song ...]    needs fluidsynth, ffmpeg and /usr/share/sounds/sf2/FluidR3_GM.sf2
Each song is played three times in a row and the middle is kept, with 0.4 seconds of the neighbours on both sides:
reverb runs through the seam. The last moments are blended into the first ones, so that both ends are the same sound."""
import json, os, random, struct, subprocess, sys, tempfile
import numpy as np
from score import SONGS, T
SF, SR, PPQ, PAD = '/usr/share/sounds/sf2/FluidR3_GM.sf2', 44100, 480, 0.4
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def pc(n): return (PC[n[0]] + (1 if n[1:2] == '#' else -1 if n[1:2] == 'b' else 0)) % 12
def midi(n): return pc(n[:-1]) + 12 * (int(n[-1]) + 1) + (12 if n[:2] == 'Cb' else 0)
def chord(c):
    r = c[:2] if c[1:2] in '#b' and len(c) > 1 else c[:1]; m = c[len(r):]
    return pc(r), [0, 3, 7] if m == 'm' else [0, 4, 7]
def tones(c): r, q = chord(c); return [(r + i) % 12 for i in q]
def voicing(c, prev, lo=52, hi=71):
    """Three notes, moving as little as possible."""
    best, t = None, tones(c)
    for a in range(lo, hi):
        if a % 12 not in t: continue
        v = [a]
        while len(v) < 3:
            n = v[-1] + 1
            while n % 12 not in t: n += 1
            v.append(n)
        if v[-1] > hi + 3: continue
        d = sum(abs(x - y) for x, y in zip(v, prev)) if prev else abs(v[1] - 61)
        if best is None or d < best[0]: best = (d, v)
    return best[1]
def near(p, ts, lo, hi): return min((n for n in range(lo, hi + 1) if n % 12 in ts), key=lambda n: (abs(n - p), n))

def build(name):
    """All notes of one time through: (channel, program, pitch, velocity, start beat, length in beats)."""
    tune, form = SONGS[name]; t = T[tune]; beats = t['beats']; rnd = random.Random(name); out, at, warn = [], 0, []
    prev = None; line = 55
    for sec, layers in form:
        cs, mel = t[sec]; cs = cs.split(); assert len(cs) == len(mel), (name, sec)
        for b, (c, m) in enumerate(zip(cs, mel)):
            t0 = at + b * beats; ts = tones(c); prev = voicing(c, prev); root = chord(c)[0]; lift = [0.92, 1, 1.05, 0.96][b % 4]
            notes, q = [], 0.0
            for tok in m.split():
                n, d = tok.split(':'); d = float(d)
                if n != 'r': notes.append((midi(n), q, d))
                q += d
            assert abs(q - beats) < 1e-6, (name, sec, b, q)
            for p, q0, d in notes:
                if d >= 1 and q0 == int(q0) and p % 12 not in ts and not (q0 % 2): warn.append((sec, b + 1, p, c))
            for ch, (kind, prog, vol, o) in enumerate(layers):
                # Strict: nobody breathes, nobody is late. Learning: often a little late, and now and then hardly there.
                exact = 0 if o.get('strict') else 1; late = 0.05 if o.get('learn') else 0
                hum = lambda v, k=1.0: max(1, min(127, int(v * (lift if exact else 1) * k + rnd.uniform(-4, 4) * exact - (18 if late and rnd.random() < 0.08 else 0))))
                put = lambda p, v, s, d: out.append((prog, kind, p, v, t0 + s + rnd.uniform(-0.012, 0.012) * (kind != 'drums') * exact + (rnd.uniform(0, late) if late else 0), d))
                if kind == 'mel':
                    ns = list(notes)
                    if o.get('line'):
                        ns, q = [], 0.0
                        for tok in o['line'][b % len(o['line'])].split(): n, d = tok.split(':'); ns.append((midi(n), q, float(d))); q += float(d)
                    if o.get('fill') and beats == 4 and m.endswith('r:1'): ns.append((near(notes[-1][0] - 4, ts, notes[-1][0] - 9, notes[-1][0] - 1), 3.0, 1.0))
                    for i, (p, s, d) in enumerate(ns):
                        p += 12 * o.get('oct', 0)
                        put(p, hum(vol, 1.08 if s == 0 else 1.0), s, d * (0.72 if o.get('short') and d <= 1 else 0.97) + (0.25 if m.endswith('r:1') and i == len(ns) - 1 and not o.get('short') else 0))
                elif kind == 'pad':
                    for p in prev: put(p, hum(vol, 0.95), 0, beats * 1.02)
                elif kind in ('strum', 'stab'):
                    # Whole chords at chosen moments: a guitar by the fire, or brass that means it.
                    for s, v, d in o['hits']:
                        if s < beats: [put(p, hum(vol, v), s + j * (0.025 if kind == 'strum' else 0), d) for j, p in enumerate(prev)]
                elif kind == 'trem':
                    for i in range(beats * 4): [put(p, hum(vol, 1.1 if i % 4 == 0 else 0.85), i / 4, 0.24) for p in prev[:2]]
                elif kind in ('arp', 'ost'):
                    pat = o['pat']; lo = prev[0] - (0 if kind == 'arp' else 0) + 12 * o.get('oct', 0); lad = [n for n in range(lo, lo + 30) if n % 12 in ts]
                    step = beats / len(pat)
                    for i, k in enumerate(pat): put(lad[k], hum(vol, 1.1 if i == 0 else 0.92 if i % 2 else 1.0), i * step, step * (0.55 if kind == 'ost' else 1.6))
                elif kind == 'counter':
                    # A second voice in long notes, below the tune and never on the same note.
                    top = max([p for p, _, _ in notes] or [72]); half = beats / 2 if beats == 4 else beats
                    for i in range(int(beats / half)):
                        now = [p for p, s, d in notes if s <= i * half < s + d]; avoid = {p % 12 for p in now} if len(ts) > 1 else set()
                        cand = [x for x in ts if x not in avoid] or ts; line = near(line + (2 if i else 0), cand, 48, min(67, top - 3)); put(line, hum(vol), i * half, half * 1.02)
                elif kind == 'bass':
                    r = 36 + root if root < 9 else 24 + root; r = r if r >= 28 else r + 12; f = r + 7 if r + 7 <= 50 else r - 5
                    pt = o['pat']
                    if pt == 'long': put(r, hum(vol), 0, beats * 0.98)
                    elif pt == 'jig': put(r, hum(vol, 1.05), 0, 1.3); put(f, hum(vol, 0.88), 1.5, 1.2)
                    elif pt == 'five': put(r, hum(vol, 1.05), 0, 1.4); put(r, hum(vol, 0.8), 1.5, 0.45); put(f, hum(vol, 0.95), 3, 1.8)
                    elif pt == 'two':
                        if beats == 3: put(r, hum(vol), 0, 1.9); put(f, hum(vol, 0.8), 2, 0.9)
                        else: put(r, hum(vol), 0, 1.9); put(f, hum(vol, 0.88), 2, 1.4); (b % 4 == 3) and put(r + 12 if r < 38 else r, hum(vol, 0.75), 3.5, 0.45)
                    else:
                        n = beats * 2
                        for i in range(n): put(r if i not in (n - 1,) else f, hum(vol, 1.08 if i == 0 else 0.98 if i % 2 == 0 else 0.84), i / 2, 0.42)
                elif kind == 'knell':
                    # One, two, three. The fourth is only there when somebody answers.
                    if o.get('first'):
                        if b % 4 == 0: put(48 + root if root < 8 else 36 + root, hum(vol), 0, 3.5)
                    elif b % 4 == 3:
                        p = near(60, ts, 53, 65)
                        for i in range(o.get('n', 4) if o['answer'] else 3): put(p if i < 3 else near(p - 5, ts, p - 9, p - 1), hum(vol, 0.8 + (i == 3) * 0.35), i, 0.9 if i < 3 else 2.4)
                elif kind == 'drums':
                    D = lambda key, s, v: out.append((-1, kind, key, max(1, min(127, int(vol * v + rnd.uniform(-5, 5)))), t0 + s + rnd.uniform(-0.006, 0.006), 0.2))
                    kit, full, last = o['kit'], o.get('full'), b % 8 == 7
                    if kit == 'clock':
                        # Thirty-four ticks in the time of thirty-two: it does not agree with the harpsichord.
                        for i in range(34):
                            if b * 4 <= i * 32 / 34 < b * 4 + 4: D(76 if i % 2 else 77, i * 32 / 34 - b * 4, 0.6)
                    elif kit == 'frame':
                        D(64, 0, 0.9); D(63, 1.5, 0.5); D(64, 2, 0.7); D(63, 3, 0.6); D(63, 3.5, 0.45)
                    elif kit == 'wood':
                        D(77, 0, 0.7); D(76, 1.5, 0.5); D(77, 2.5, 0.5); D(70, 1, 0.4); D(70, 3, 0.45)
                    elif kit == 'brush': D(70, 0, 0.7); D(70, 1, 0.5); D(70, 1.5, 0.35); D(70, 2, 0.55)
                    elif kit == 'wood3': D(77, 0, 0.75); D(76, 1, 0.45); D(76, 2, 0.55); D(70, 1.5, 0.3)
                    elif kit == 'drip': D(76, 0, 0.5); D(77, 2.5, 0.35); D(76, 3, 0.45); D(70, 4, 0.4)
                    elif kit == 'jig':
                        for s, v in ((0, 1), (0.5, 0.4), (1, 0.55), (1.5, 0.85), (2, 0.4), (2.5, 0.6)): D(64 if s in (0, 1.5) else 63, s, v)
                        if full: D(36, 0, 1); D(36, 1.5, 0.8); D(38, 2.5, 0.5); D(54, 0.5, 0.4); D(54, 2, 0.4)
                        if last: D(50, 1.5, 0.8); D(47, 2, 0.8); D(45, 2.5, 0.9)
                    elif kit == 'half':
                        D(36, 0, 1.15); D(41, 0, 1); D(36, 1.75, 0.8); D(38, 2, 1.05); D(41, 2.75, 0.65); D(36, 3.25, 0.8)
                        for i in range(4): D(42, i, 0.4)
                        if full: D(47, 3.5, 0.75); D(45, 3.75, 0.8); D(38, 0.75, 0.35)
                        if b % 4 == 0: D(49, 0, 0.75)
                    elif kit == 'taps':
                        D(76, 0, 0.75); D(77, 1.5, 0.55); D(76, 2, 0.6); D(77, 3, 0.6); D(42, 0.5, 0.35); D(42, 2.5, 0.35); D(42, 3.5, 0.4)
                        if full: D(36, 0, 0.95); D(37, 1, 0.7); D(36, 2.5, 0.8); D(37, 3, 0.75)
                        if last: D(37, 3.5, 0.6); D(37, 3.75, 0.7)
                    elif kit == 'five':
                        D(36, 0, 1.1); D(41, 0, 0.9); D(36, 1.5, 0.75); D(38, 2, 0.75); D(36, 3, 0.95); D(38, 4, 0.9)
                        for i in range(10): D(42, i / 2, 0.38 if i % 2 else 0.28)
                        if full: D(38, 4.5, 0.55); D(38, 4.75, 0.6); D(45, 2.5, 0.6)
                        if b % 8 == 0: D(49, 0, 0.75)
                    elif kit == 'waltz':
                        D(36, 0, 1.1); D(41, 0, 0.8); D(38, 1, 0.55); D(38, 2, 0.62); D(42, 0.5, 0.35); D(42, 1.5, 0.35); D(42, 2.5, 0.4)
                        if full: D(45, 2.5, 0.8)
                        if b % 8 == 0: D(49, 0, 0.75)
                    else:
                        pats = {'march': ([0, 2, 2.5], [1, 3]), 'tribal': ([0, 1.5, 2, 3.5], [3]), 'gallop': ([0, 0.75, 2, 2.75], [1, 3]), 'war': ([0, 0.5, 2, 2.5], [1, 3])}[kit]
                        for s in pats[0]: D(36, s, 1.12 if s == 0 else 0.92); D(41, s, 0.85)
                        for s in pats[1]: D(38 if kit != 'tribal' else 47, s, 0.88)
                        for i in range(8): D(42 if kit != 'tribal' else 70, i / 2, 0.42 if i % 2 else 0.3)
                        if full and kit in ('war', 'gallop', 'march'): D(38, 1.75, 0.5); D(38, 3.75, 0.55)
                        if last: [D(x, 3 + i * 0.25, 0.75 + i * 0.1) for i, x in enumerate((50, 47, 45, 43))]
                        if b % 8 == 0: D(49, 0, 0.8)
        at += len(cs) * beats
    return out, at, t['bpm'], warn

def smf(notes, total, bpm, times=3):
    """A small MIDI file. Every (instrument, part) has its own channel, with a place in the room."""
    chans, ev = {}, []
    PAN = {'strum': 80, 'stab': 44, 'trem': 74, 'mel': 64, 'arp': 84, 'ost': 46, 'pad': 58, 'counter': 38, 'bass': 64, 'knell': 78}
    for prog, kind, p, v, s, d in notes:
        k = (prog, kind)
        if kind == 'drums': chans[k] = 9
        elif k not in chans: chans[k] = [c for c in range(16) if c != 9][sum(1 for x in chans.values() if x != 9)]
    head = []
    for (prog, kind), c in chans.items():
        head += [(0, bytes([0xC0 | c, 48 if kind == 'drums' else prog])), (0, bytes([0xB0 | c, 91, {'bass': 28, 'drums': 40, 'mel': 62, 'pad': 80}.get(kind, 70)])), (0, bytes([0xB0 | c, 7, 104]))]
        if kind != 'drums': head.append((0, bytes([0xB0 | c, 10, PAN[kind]])))
    for r in range(times):
        for prog, kind, p, v, s, d in notes:
            c = chans[(prog, kind)]; a = max(0, s + r * total); ev.append((int(a * PPQ), 1, bytes([0x90 | c, p, v]))); ev.append((int((a + d) * PPQ), 0, bytes([0x80 | c, p, 0])))
        # Sustained parts breathe: a small swell over every four bars.
        for (prog, kind), c in chans.items():
            if kind in ('pad', 'counter', 'mel'):
                for i in range(int(total)): ev.append((int((i + r * total) * PPQ), 0, bytes([0xB0 | c, 11, int(108 + 14 * np.sin(np.pi * ((i % 16) / 16)))])))
    ev.sort(key=lambda e: (e[0], e[1]))
    def var(n):
        b = [n & 127]; n >>= 7
        while n: b.append(128 | (n & 127)); n >>= 7
        return bytes(b[::-1])
    data = b'\x00\xff\x51\x03' + struct.pack('>I', round(60e6 / bpm))[1:] + b''.join(b'\x00' + m for _, m in head); last = 0
    for tick, _, m in ev: data += var(tick - last) + m; last = tick
    data += b'\x00\xff\x2f\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, PPQ) + b'MTrk' + struct.pack('>I', len(data)) + data

def loud(x):
    c = np.cumsum((x ** 2).mean(1)); e = (c[17640:] - c[:-17640])[::2000] / 17640; e = e[e > e.max() * 0.02]; return 10 * np.log10(e.mean() + 1e-12)
def render(name, out):
    notes, total, bpm, warn = build(name); sec = total * 60 / bpm
    with tempfile.TemporaryDirectory() as d:
        open(d + '/a.mid', 'wb').write(smf(notes, total, bpm))
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.45', '-r', str(SR), '-o', 'synth.reverb.room-size=0.72', '-o', 'synth.reverb.damp=0.35', '-o', 'synth.reverb.width=0.9', '-o', 'synth.reverb.level=0.75', '-o', 'synth.chorus.active=0', '-O', 'float', '-T', 'raw', '-F', d + '/a.raw', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x = np.fromfile(d + '/a.raw', np.float32).reshape(-1, 2)
    L = round(sec * SR); p = round(PAD * SR); x = x[L - p:2 * L + p].astype(np.float64); assert len(x) == L + 2 * p, (name, len(x))
    w = np.linspace(0, 1, p)[:, None]; x[L:L + p] = x[L:L + p] * (1 - w) + x[:p] * w; x[L + p:] = x[p:2 * p]
    x *= 10 ** ((-20 - loud(x)) / 20); x = np.tanh(x * 1.0 / 0.92) * 0.92
    f = f'{out}/{name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-ar', '32000', '-codec:a', 'libmp3lame', '-b:a', '72k', '-id3v2_version', '0', f], input=x.astype(np.float32).tobytes(), check=True)
    return dict(name=name, sec=round(sec, 4), kb=os.path.getsize(f) // 1024, peak=round(float(np.abs(x).max()), 2), notes=len(notes), warn=warn)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or SONGS:
        print(json.dumps(render(n, out)), flush=True)
