import { defineConfig, type Plugin } from 'vite';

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
        content: "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
    },
  ],
};

// Relative base so the build can be opened from any path or static host.
export default defineConfig({
  base: './',
  build: { target: 'es2020', rollupOptions: { input: ['index.html', 'night.html'] } },
  plugins: [csp],
});
