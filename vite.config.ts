import { defineConfig, type Plugin } from 'vite';

/**
 * The server of the game, if there is one (see server/). The workflow fills it in after it has put the server online.
 * Without it the game has no questions about counting or bells, and never talks to anybody.
 */
const given = process.env.SERVER_URL ?? '', server = /^(https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev|http:\/\/localhost:\d+)$/.test(given) ? given : '';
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
  plugins: [csp],
});
