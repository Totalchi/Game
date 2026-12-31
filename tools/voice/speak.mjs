// Speaks the lines of the game, with somebody in the director's chair.
//   node speak.mjs <jobs.json> <outdir> [i/n]     jobs: [{id, who, text, voice, mood, hit}]
// The model says how long every sound lasts and which tune the sentence has; the director changes both before the voice hears of it.
// Needs three pieces of the speech model (split.py), the voices and the packages `onnxruntime-node` and `phonemizer` in the folder $TTS.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const TTS = path.resolve(process.env.TTS ?? '.') + '/', require = createRequire(TTS + 'x.js'), ort = require('onnxruntime-node'), { phonemize } = await import('file://' + require.resolve('phonemizer'));
const vocab = JSON.parse(fs.readFileSync(TTS + (process.env.VOCAB ?? 'py/vocab.json'), 'utf8')), VOICES = TTS + (process.env.VOICES ?? 'dl/kokoro-js-1.2.1/package/voices/'), PARTS = path.resolve(process.env.PARTS ?? TTS + 'parts') + '/';

/** up: half tones. wide: how far the tune swings. slow: length of the sounds. rest: length of the silences. force: effort. shake: a tremble, in half tones. end: what the last word does. */
export const MOODS = {
  plain:   { up: 0, wide: 1.35, slow: 1, rest: 1, force: 0, shake: 0, end: 0 },
  teach:   { up: 0.2, wide: 1.45, slow: 0.99, rest: 0.9, force: 0.1, shake: 0, end: 0 },
  story:   { up: -0.2, wide: 1.45, slow: 1.05, rest: 1.25, force: 0, shake: 0, end: -0.4 },
  warm:    { up: -0.3, wide: 1.4, slow: 1.05, rest: 1.1, force: -0.2, shake: 0, end: 0 },
  tender:  { up: -0.6, wide: 1.2, slow: 1.13, rest: 1.5, force: -0.7, shake: 0, end: -0.4 },
  sad:     { up: -1.3, wide: 1.05, slow: 1.17, rest: 1.7, force: -0.7, shake: 0.12, end: -0.9 },
  broken:  { up: 0.4, wide: 1.25, slow: 1.18, rest: 2, force: -0.8, shake: 0.32, end: -0.6 },
  tired:   { up: -1.1, wide: 1.1, slow: 1.16, rest: 1.5, force: -0.6, shake: 0.05, end: -0.6 },
  grave:   { up: -1.4, wide: 1.15, slow: 1.12, rest: 1.6, force: 0, shake: 0, end: -0.7 },
  whisper: { up: -0.4, wide: 1, slow: 1.08, rest: 1.4, force: -1.5, shake: 0, end: -0.3 },
  wonder:  { up: 0.9, wide: 1.6, slow: 1.1, rest: 1.4, force: -0.3, shake: 0, end: 0.3 },
  wry:     { up: -0.2, wide: 1.6, slow: 1.02, rest: 1.35, force: 0, shake: 0, end: -0.6 },
  tease:   { up: 0.8, wide: 1.75, slow: 0.98, rest: 1.05, force: 0.1, shake: 0, end: 0.3 },
  joy:     { up: 1.7, wide: 1.75, slow: 0.95, rest: 0.8, force: 0.4, shake: 0, end: 0.3 },
  thrill:  { up: 2.5, wide: 1.85, slow: 0.89, rest: 0.6, force: 0.6, shake: 0, end: 0.5 },
  proud:   { up: 0.1, wide: 1.5, slow: 1.06, rest: 1.35, force: 0.4, shake: 0, end: -0.4 },
  stern:   { up: -0.3, wide: 1.45, slow: 0.97, rest: 1.05, force: 0.5, shake: 0, end: -0.7 },
  angry:   { up: 0.9, wide: 1.7, slow: 0.94, rest: 0.8, force: 0.9, shake: 0, end: -0.6 },
  hurry:   { up: 1.2, wide: 1.55, slow: 0.86, rest: 0.55, force: 0.6, shake: 0, end: 0 },
  afraid:  { up: 1.6, wide: 1.3, slow: 0.95, rest: 1.1, force: -0.3, shake: 0.25, end: 0.2 },
  ask:     { up: 0.5, wide: 1.6, slow: 1.02, rest: 1.1, force: 0, shake: 0, end: 0.6 },
};
const SMALL = new Set('a an the of to in on at for and or but so as is was it its he she they them him her his i you your my me we us that this be been are were had have has do did with from by if than then there here'.split(' '));
const SOUND = { sh: 'ʃˈʃʃ', hm: 'hˈəm' }, PUNCT = /(\s*[;:,.!?—…"()“”]+\s*)+/g;
const clean = (s) => s.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').replace(/ z(?=[;:,.!?—…" ]|$)/g, 'z');
const said = new Map(); const phon = async (x, lang) => { const k = lang + x; if (!said.has(k)) said.set(k, clean((await phonemize(x, lang)).join(' ')).trim()); return said.get(k); };

/** Text to sounds. Every sound knows its word, its sentence, and whether it is a pause. */
async function read(text, lang, hit) {
  const caps = new Set((/[a-z]{3}/.test(text) ? text.match(/\b[A-Z]{2,}\b/g) ?? [] : []).map((w) => w.toLowerCase())), want = new Set([...(hit ?? []).map((w) => w.toLowerCase()), ...caps]);
  const t = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().replace(/\b[A-Z]{2,}\b/g, (w) => w.toLowerCase());
  const parts = []; let r = 0; for (const m of t.matchAll(PUNCT)) { if (r < m.index) parts.push([0, t.slice(r, m.index)]); parts.push([1, m[0]]); r = m.index + m[0].length; } if (r < t.length) parts.push([0, t.slice(r)]);
  const out = []; let sen = 0, word = 0;
  for (const [p, x] of parts) {
    if (p) { for (const c of x) if (vocab[c] !== undefined) out.push({ c, pause: 1, sen, word: -1, mark: x.trim() }); if (/[.!?…]/.test(x) && word > 0) sen++; continue; }
    const ph = SOUND[x.trim().toLowerCase()] ?? await phon(x, lang), ws = x.trim().split(/\s+/), ps = ph.split(' ');
    ps.forEach((one, i) => {
      // Two words can become one in speech ("of the"), so the places are only equal when the counts are.
      const w = (ws.length === ps.length ? ws[i] : ws[Math.min(ws.length - 1, Math.round(i * (ws.length - 1) / Math.max(1, ps.length - 1)))]).toLowerCase().replace(/[^a-z'-]/g, '');
      let stress = 0; for (const c of one) { if (vocab[c] === undefined) continue; if (c === 'ˈ') stress = 2; out.push({ c, sen, word, w, hit: want.has(w), small: SMALL.has(w), stress: stress > 0 && c !== 'ˈ' }); if (/[aeiouɑɐɒæəɘɚɛɜɞɪʊʌɔᵻː]/.test(c) && stress && c !== 'ː') stress--; }
      word++; if (i < ps.length - 1) out.push({ c: ' ', sen, word: -1, gap: 1 });
    });
  }
  return { list: out, hits: want };
}
const seed = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 10000) / 10000; }; };
const bins = {}; const table = (n) => bins[n] ??= new Float32Array(fs.readFileSync(`${VOICES}${n}.bin`).buffer.slice(0));
/** The first half of a voice is what it sounds like, the second half is how it talks. Those may come from two people. */
function style(v, n) {
  const mix = (m, from, to, s) => { let w = 0; for (const [name, k] of Object.entries(m)) { const x = table(name); for (let i = from; i < to; i++) s[i] += x[n * 256 + i] * k; w += k; } for (let i = from; i < to; i++) s[i] /= w; };
  const s = new Float32Array(256); mix(v.mix, 0, 128, s); mix(v.talk ?? v.mix, 128, 256, s); return s;
}
const f32 = (a, d) => new ort.Tensor('float32', a, d), i64 = (a, d) => new ort.Tensor('int64', BigInt64Array.from(a.map(BigInt)), d);
let time, tune, voice; export async function open(threads) { const o = { intraOpNumThreads: threads, graphOptimizationLevel: 'all' }; [time, tune, voice] = await Promise.all(['time', 'tune', 'voice'].map((n) => ort.InferenceSession.create(`${PARTS}${n}.onnx`, o))); }
const LEN = '/encoder/Cast_output_0', F0 = '/encoder/Reshape_output_0', POWER = '/encoder/Reshape_1_output_0', FEAT = '/encoder/MatMul_1_output_0';

export async function speak(job, flat = false) {
  const v = job.voice, moods = String(job.mood ?? 'plain').split('+'), { list } = await read(job.text, v.lang ?? 'en', job.hit), rnd = seed(job.id);
  const toks = list.slice(0, 508), n = toks.length, sens = Math.max(1, ...toks.map((t) => t.sen + 1)), last = toks.reduce((a, t) => (t.pause || t.gap ? a : t.sen), 0);
  // One mood for the whole line, or one per sentence.
  const own = v.own ?? {}, mood = Array.from({ length: sens }, (_, i) => { const m = MOODS[moods[Math.min(i, moods.length - 1)]] ?? MOODS.plain; return { ...m, up: m.up + (own.up ?? 0) + (rnd() - 0.5) * 0.9, force: m.force + (own.force ?? 0), wide: 1 + (m.wide - 1) * (own.wide ?? 1), slow: m.slow * (1 + (rnd() - 0.5) * 0.07) * (sens > 1 && i === last ? 1.03 : 1), rest: m.rest * (0.85 + rnd() * 0.35) }; });
  const S = f32(style(v, Math.min(509, n)), [1, 256]), ids = i64([0, ...toks.map((t) => vocab[t.c]), 0], [1, n + 2]), raw = (await time.run({ input_ids: ids, style: S }))['/encoder/predictor/ReduceSum_output_0'].data;
  const speed = v.speed ?? 1, dur = [Math.max(1, Math.round(raw[0]))];
  toks.forEach((t, i) => {
    const m = mood[Math.min(t.sen, sens - 1)]; let d = raw[i + 1] / speed;
    if (flat) { dur.push(Math.max(1, Math.round(d))); return; }
    if (t.pause) {
      const more = i === n - 1 ? 0 : t.c === ' ' ? 0 : /…/.test(t.mark) ? 13 : /[.!?]/.test(t.mark) ? 9 : /—/.test(t.mark) ? 6 : /[;:]/.test(t.mark) ? 5 : 2.5;
      d += more * m.rest * (/^[.!?…—,;:]$/.test(t.c) && t.mark.indexOf(t.c) === t.mark.search(/[.!?…—,;:]/) ? 1 : 0);
    } else { d *= m.slow; if (t.hit) d *= t.stress ? 1.3 : 1.1; else if (t.small) d *= 0.94; else if (t.stress) d *= 1.07; }
    dur.push(Math.max(1, Math.round(d)));
  });
  dur.push(Math.max(1, Math.round(raw[n + 1])));
  // Counting along with something: the vowels of these words fall a fixed time apart, and the silences between them give way.
  if (job.pulse) {
    const [on, every] = job.pulse, at = (k) => dur.slice(0, k + 1).reduce((x, y) => x + y, 0), vowel = (w) => { const from = toks.findIndex((t) => t.w === w); return from + toks.slice(from).findIndex((t) => /[aeiouɑɐɒæəɘɚɛɜɞɪʊʌɔᵻ]/.test(t.c)); };
    // Give each counted word a voiced centre before sharing the remaining
    // beat with the pause. Short numbers otherwise end in a clipped vowel.
    for (const word of on) {
      const i = vowel(word);
      if (i >= 0) dur[i + 1] = Math.max(dur[i + 1], 8);
    }
    for (let i = 1; i < on.length; i++) { const a = vowel(on[i - 1]), b = vowel(on[i]), off = Math.round(i * every * 40) - (at(b) - at(vowel(on[0]))), rest = toks.findIndex((t, k) => k > a && t.pause); dur[rest + 1] = Math.max(1, dur[rest + 1] + off); }
  }
  const T = await tune.run({ input_ids: ids, style: S, [LEN]: i64(dur, [1, n + 2]) }), f = T[F0].data, p = T[POWER].data;
  if (!flat) {
    // Where every sound begins and ends, two steps of melody for each step of time.
    const at = [0]; for (const d of dur) at.push(at[at.length - 1] + d * 2);
    let sum = 0, k = 0; for (const x of f) if (x > 55) { sum += Math.log2(x); k++; } const mid = sum / Math.max(1, k);
    const span = mood.map((_, s) => { const own = toks.map((t, i) => [t, i]).filter(([t]) => t.sen === s && !t.pause); return own.length ? [at[own[0][1] + 1], at[own[own.length - 1][1] + 2]] : [0, 1]; });
    const add = new Float32Array(f.length), eff = new Float32Array(f.length), wide = new Float32Array(f.length).fill(1.2);
    toks.forEach((t, i) => {
      const s = Math.min(t.sen, sens - 1), m = mood[s], [a, b] = span[s];
      for (let j = at[i + 1]; j < at[i + 2]; j++) {
        const x = Math.max(0, Math.min(1, (j - a) / Math.max(1, b - a))), tail = Math.max(0, 1 - (b - j) / 34);
        // Every sentence starts a little high and lets itself down, and the last word decides how it feels.
        add[j] = m.up + 0.7 - 1.4 * x + m.end * 2 * tail; eff[j] = m.force * 0.5 + (t.small ? -0.1 : 0); wide[j] = m.wide;
        if (t.hit) { add[j] += 2.1; eff[j] += 0.35; }
        if (m.shake) add[j] += m.shake * Math.sin(2 * Math.PI * 5.3 * j / 80 + 1.7 * Math.sin(j / 31)) * (0.5 + 0.5 * x);
      }
    });
    const blur = (a, w) => { const o = new Float32Array(a.length); let q = 0; for (let i = 0; i < a.length + w; i++) { if (i < a.length) q += a[i]; if (i >= 2 * w + 1) q -= a[i - 2 * w - 1]; if (i >= w) o[i - w] = q / (Math.min(a.length - 1, i) - Math.max(0, i - 2 * w) + 1); } return o; };
    const A = blur(add, 5), E = blur(eff, 4), W = blur(wide, 8);
    for (let j = 0; j < f.length; j++) {
      if (f[j] > 55) { let y = (Math.log2(f[j]) - mid) * 12; y = y * W[j]; y = y > 9 ? 9 + (y - 9) * 0.35 : y < -8 ? -8 + (y + 8) * 0.35 : y; f[j] = 2 ** (mid + (y + A[j]) / 12); }
      if (p[j] > 1) p[j] += E[j];
    }
  }
  const r = await voice.run({ [FEAT]: T[FEAT], [F0]: T[F0], [POWER]: T[POWER], style: S }); return { wave: r[voice.outputNames[0]].data, f0: f, dur, toks };
}
export const wav = (f) => { const b = Buffer.alloc(44 + f.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + f.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt32LE(48000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(f.length * 2, 40); f.forEach((x, i) => b.writeInt16LE(Math.max(-1, Math.min(1, x)) * 32000 | 0, 44 + i * 2)); return b; };

if (process.argv[1]?.endsWith('speak.mjs')) {
  const [, , file, out, share = '0/1'] = process.argv, [mine, of] = share.split('/').map(Number), jobs = JSON.parse(fs.readFileSync(file, 'utf8')).filter((job, i) => !job.voice.pocket && i % of === mine), t0 = Date.now(); let secs = 0;
  await open(Math.max(1, Math.floor(4 / of))); fs.mkdirSync(out, { recursive: true });
  for (const j of jobs) { const f = `${out}/${j.id}.wav`; if (fs.existsSync(f)) continue; const { wave } = await speak(j, process.env.FLAT === '1'); secs += wave.length / 24000; fs.writeFileSync(f + '.part', wav(wave)); fs.renameSync(f + '.part', f); }
  console.log(`${jobs.length} lines, ${secs.toFixed(0)}s of speech in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
