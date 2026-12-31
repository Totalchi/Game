"""From raw speech to what the game plays: silence trimmed, pitch and room per person, one loudness for everyone, then a small mp3.
   python3 -I master.py jobs.json cast.json rawdir outdir [report.json]
A whisper stays softer than a cheer: jobs.json (from jobs.py) knows the mood of every sentence."""
import json, os, subprocess, sys, wave
import numpy as np
lines, cast, raw, out = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]
SR, rep = 24000, []
# How much louder or softer than plain speech, in dB, after everybody has been made equally loud.
GAIN = dict(whisper=-3.5, tender=-2, sad=-2, tired=-2, broken=-1.5, afraid=-1, grave=-.5, proud=.3, stern=.5, joy=.5, thrill=1, angry=1.5)
def feel(l):
    m = str(l.get('mood', 'plain')).split('+'); return 10 ** (sum(GAIN.get(x, 0) for x in m) / len(m) / 20)
os.makedirs(out, exist_ok=True)

def smooth(x, n):
    """Moving average, centred."""
    c = np.concatenate([[0.0], np.cumsum(np.pad(x.astype(np.float64), (n // 2, n - n // 2 - 1)))])
    return (c[n:] - c[:-n]) / n

def f0(x):
    """Median pitch of the voiced parts, by autocorrelation."""
    v, n = [], 960
    for i in range(0, len(x) - n * 2, n):
        a = x[i:i + n * 2] - x[i:i + n * 2].mean()
        if np.sqrt((a ** 2).mean()) < 0.03: continue
        c = np.correlate(a, a, 'full')[len(a) - 1:]
        k = 50 + np.argmax(c[50:420])
        if c[k] > 0.45 * c[0]: v.append(SR / k)
    return float(np.median(v)) if v else 0.0

for l in lines:
    src, dst, c = f"{raw}/{l['id']}.wav", f"{out}/{l['id']}.mp3", cast[l['who']]
    if not os.path.exists(src) or os.path.exists(dst): continue
    w = wave.open(src); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    r = 2 ** (c.get('pitch', 0) / 12)
    if abs(r - 1) > 1e-3:
        # Pitch and size of the voice together, tempo unchanged.
        p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'asetrate={SR * r:.0f},aresample={SR},atempo={1 / r:.5f}', '-f', 'f32le', '-'], input=x.tobytes(), capture_output=True, check=True)
        x = np.frombuffer(p.stdout, np.float32).copy()
    env = smooth(np.abs(x), 240); on = np.where(env > max(0.004, env.max() * 0.03))[0]
    if len(on): x = x[max(0, on[0] - 900):on[-1] + 2600]
    room = c.get('room', 0.1)
    if room:
        # A handful of early reflections and a short dark tail.
        t = int(0.55 * SR); rng = np.random.default_rng(7); ir = rng.standard_normal(t) * np.exp(-np.arange(t) / (0.11 * SR)); ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir /= np.sqrt((ir ** 2).sum())
        n = 1 << int(np.ceil(np.log2(len(x) + 2 * t)))
        wet = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x) + int(0.4 * SR)]
        x = np.concatenate([x, np.zeros(int(0.4 * SR), np.float32)]) + wet.astype(np.float32) * 0.42 * room
    env = smooth(x ** 2, 1200); loud = np.sqrt(env[env > env.max() * 0.05].mean() + 1e-9)
    x = np.tanh(x * (0.13 * feel(l) / loud) / 0.85) * 0.85
    n = min(len(x) // 2, 240); x[:n] *= np.linspace(0, 1, n); n = min(len(x) // 2, 1200); x[-n:] *= np.linspace(1, 0, n)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '64k' if c.get('pocket') else '32k', '-id3v2_version', '0', '-write_xing', '1', dst], input=x.astype(np.float32).tobytes(), check=True)
    rep.append({'id': l['id'], 'who': l['who'], 'sec': round(len(x) / SR, 2), 'f0': round(f0(x)), 'peak': round(float(np.abs(x).max()), 2)})
if len(sys.argv) > 5: json.dump(rep, open(sys.argv[5], 'w'))
print(len(rep), 'lines,', round(sum(r['sec'] for r in rep) / 60, 1), 'min')
