import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { offline } from '../tools/offline/plugin';

// Plain JavaScript, because the type check of the game knows nothing of Node.
const root = mkdtempSync(join(tmpdir(), 'ward-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
/** A small build with forty voices, like the real one. */
function built(name, more = {}) {
  const at = join(root, name);
  for (const d of ['assets', 'voice', 'music']) mkdirSync(join(at, d), { recursive: true });
  const files = { 'index.html': 'page', 'night.html': 'night', 'owner.html': 'owner', 'privacy.html': 'p', 'licenses.txt': 'l', 'manifest.webmanifest': '{}', 'icon-192.png': 'a', 'icon-512.png': 'b', 'assets/index-1.js': 'js', 'assets/font.woff': 'old', 'assets/font.woff2': 'new', 'assets/owner-1.js': 'secret page', 'assets/baloo-2.woff2': 'its font', 'music/home.mp3': 'la la' };
  for (let i = 0; i < 40; i++) files[`voice/v${i}.mp3`] = `line ${i} `.repeat(1 + (i % 5));
  for (const [f, t] of Object.entries({ ...files, ...more })) writeFileSync(join(at, f), t);
  const p = offline();
  p.configResolved({ build: { outDir: at } });
  p.closeBundle();
  return { at, parts: JSON.parse(readFileSync(join(at, 'offline.json'), 'utf8')).parts, kit: JSON.parse(/const KIT = (.*?), CORE = /.exec(readFileSync(join(at, 'sw.js'), 'utf8'))[1]) };
}

describe('playing without a connection', () => {
  const a = built('a');
  it('takes along what the game needs to open, and nothing of the page for the makers', () => {
    const core = a.kit.core.map((x) => x[0]);
    for (const f of ['index.html', 'night.html', 'offline.json', 'assets/index-1.js', 'assets/font.woff2']) expect(core).toContain(f);
    expect(core.some((f) => f.includes('owner') || f.includes('baloo') || f.endsWith('.woff'))).toBe(false);
  });
  it('cuts every recording back out of its part exactly', () => {
    const seen = new Set();
    for (const p of a.parts) {
      const all = readFileSync(join(a.at, p.url));
      expect(all.length).toBe(p.size);
      let from = 0;
      for (const [f, len] of p.files) { expect(all.subarray(from, from + len).equals(readFileSync(join(a.at, f)))).toBe(true); from += len; seen.add(f); }
      expect(from).toBe(p.size);
    }
    expect(seen.size).toBe(41);
    expect(a.kit.parts).toEqual(a.parts.map((p) => p.id));
  });
  it('asks for one part again when one line changes, and gives every version a name of its own', () => {
    const b = built('b', { 'voice/v7.mp3': 'said again' }), c = built('c', { 'index.html': 'another page' }), same = built('d');
    expect(b.parts.filter((p) => !a.kit.parts.includes(p.id))).toHaveLength(1);
    expect(c.kit.parts).toEqual(a.kit.parts);
    expect(new Set([a.kit.id, b.kit.id, c.kit.id]).size).toBe(3);
    expect(same.kit).toEqual(a.kit);
  });
});
