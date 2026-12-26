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

// Relative base so the build can be opened from any path or static host.
export default defineConfig({
  base: './',
  define: { __SERVER__: JSON.stringify(server) },
  build: { target: 'es2020', rollupOptions: { input: ['index.html', 'night.html', 'owner.html'] } },
  plugins: [csp, offline()],
});
