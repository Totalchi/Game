import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { offline } from './tools/offline/plugin';

/**
 * The server of the game, if there is one (see server/). Its address is in server/address.txt.
 * Without an address the game has no questions about counting or bells, and never talks to anybody.
 */
const given = (process.env.SERVER_URL ?? readFileSync('server/address.txt', 'utf8')).trim(), server = /^(https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev|http:\/\/localhost:\d+)$/.test(given) ? given : '';
if (given && !server) console.warn('SERVER_URL is not an address of our server, so it is left out');

/** The shipped page may only load its own files. Not applied in development, where Vite needs inline scripts. */
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'${server && ` ${server}`}; object-src 'none'; base-uri 'none'; form-action 'none'`,
      },
    },
  ],
};

/**
 * Sizes are written in px, and shipped in rem. On a phone the root is exactly 16 px, so nothing changes there;
 * on a big screen the root grows with the window (see "On a pc" in style.css) and everything grows with it, in every browser alike.
 * And the kinds of screen have a name: @wide is where big() in src/ui/gear.ts says yes, @small is everything else, @lying a phone on its side,
 * @broad wherever two things fit side by side: @wide and @lying together, and @upright the rest: everything below each other.
 */
const SCREEN: Record<string, string> = { wide: '(min-width: 960px) and (min-height: 521px)', small: '(max-width: 959.98px), (max-height: 520.98px)', lying: '(orientation: landscape) and (max-height: 520.98px)', broad: '(min-width: 960px) and (min-height: 521px), (orientation: landscape) and (max-height: 520.98px)', upright: '(max-width: 959.98px) and (min-height: 521px), (orientation: portrait) and (max-height: 520.98px)' };
const rem = {
  postcssPlugin: 'rem',
  AtRule(r: { name: string; params: string }): void {
    const q = SCREEN[r.name];
    if (q) { r.name = 'media'; r.params = q; }
  },
  Declaration(d: { prop: string; value: string; parent?: { selector?: string } }): void {
    if (d.parent?.selector === 'html' || !/\dpx/.test(d.value)) return;
    d.value = d.value.replace(/(-?(?:\d+\.)?\d+|-?\.\d+)px/g, (_, n: string) => `${Number((Number(n) / 16).toFixed(5))}rem`);
  },
};

// Relative base so the build can be opened from any path or static host.
export default defineConfig({
  base: './',
  define: { __SERVER__: JSON.stringify(server) },
  build: { target: 'es2020', rollupOptions: { input: ['index.html', 'night.html', 'owner.html'] } },
  css: { postcss: { plugins: [rem] } },
  plugins: [csp, offline()],
});
