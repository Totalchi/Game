import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** Voices in this many files: two thousand separate ones would take a phone far too long. */
const BINS = 12;
const sum = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex').slice(0, 16);
/**
 * After a build: writes sw.js with the list of files the game needs to open, offline.json with what sound there is, and the voices
 * in a few big files. A recording always lands in the same file, so a new line means one part to fetch again and not all of them.
 */
export const offline = (): Plugin => {
  let out = 'dist';
  return {
    name: 'offline', apply: 'build',
    configResolved: (c) => { out = c.build.outDir; },
    closeBundle: () => {
      const at = (p: string): Buffer => readFileSync(join(out, p));
      const bins: string[][] = Array.from({ length: BINS }, () => []);
      for (const f of readdirSync(join(out, 'voice')).sort()) bins[parseInt(sum(f).slice(0, 6), 16) % BINS].push(`voice/${f}`);
      mkdirSync(join(out, 'packs'), { recursive: true });
      const parts = bins.filter((b) => b.length).map((list) => {
        const files = list.map((f) => [f, at(f)] as const), all = Buffer.concat(files.map((x) => x[1])), id = sum(all);
        writeFileSync(join(out, `packs/${id}.bin`), all);
        return { id, url: `packs/${id}.bin`, size: all.length, files: files.map(([f, b]) => [f, b.length]) };
      });
      for (const f of readdirSync(join(out, 'music')).sort()) { const b = at(`music/${f}`); parts.push({ id: sum(b), url: `music/${f}`, size: b.length, files: [[`music/${f}`, b.length]] }); }
      writeFileSync(join(out, 'offline.json'), JSON.stringify({ parts }));
      // Everything but the page of the owner, with the font that only that page uses.
      const core = ['index.html', 'night.html', 'privacy.html', 'licenses.txt', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'offline.json', ...readdirSync(join(out, 'assets')).filter((f) => !f.endsWith('.woff') && !/^(owner|baloo)/.test(f)).map((f) => `assets/${f}`)].map((f) => [f, sum(at(f))]);
      const worker = readFileSync('tools/offline/worker.js', 'utf8');
      writeFileSync(join(out, 'sw.js'), worker.replace('__KIT__', () => JSON.stringify({ id: sum(JSON.stringify(core) + worker), core, parts: parts.map((p) => p.id) })));
    },
  };
};
