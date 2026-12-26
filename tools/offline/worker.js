/* Lets the game open without a connection. It only keeps files of the game itself, and it sends nothing.
   KIT is filled in by tools/offline/plugin.ts: a name for this build, its files with their sums, and the parts with sound. */
importScripts('./bell.js');
const KIT = __KIT__, CORE = `wardbound-core-${KIT.id}`, SOUND = 'wardbound-sound', WAIT = 3000;
const PAGES = ['index.html', 'night.html', 'privacy.html', 'licenses.txt'], own = new Set(KIT.core.map((x) => x[0]));
const sum = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');

/* All of one build, or nothing: while a new version is being published some files can still be old. */
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CORE);
  try {
    await Promise.all(KIT.core.map(async ([path, want]) => {
      const r = await fetch(path, { cache: 'reload' });
      if (!r.ok || (await sum(await r.clone().arrayBuffer())) !== want) throw new Error(`${path} is not of this version`);
      await c.put(path, r);
    }));
  } catch (x) { await caches.delete(CORE); throw x; }
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('wardbound-core-') && k !== CORE) await caches.delete(k);
  /* Recordings that were made again: let the old ones go, the game fetches the new part itself. */
  const c = await caches.open(SOUND);
  for (const q of await c.keys()) {
    const id = /packs\/(\w+)\.done$/.exec(q.url)?.[1];
    if (!id || KIT.parts.includes(id)) continue;
    for (const f of await (await c.match(q)).json()) await c.delete(f);
    await c.delete(q);
  }
  await self.clients.claim();
})()));

const stored = async (path) => (await (await caches.open(CORE)).match(path)) || (await (await caches.open(SOUND)).match(path));
/* The newest page when there is a connection, the kept one when there is none or when it takes too long. Always asked, never from
   the ordinary cache of the browser: that one may hold an older page whose files are gone. */
async function fresh(q, path) {
  const net = fetch(q.url, { cache: 'no-cache' }), late = new Promise((r) => setTimeout(r, WAIT));
  net.catch(() => undefined);
  const first = await Promise.race([net.catch(() => null), late]);
  if (first && first.ok) return first;
  return (await stored(path)) || net;
}
const kept = async (q, path) => (await stored(path)) || fetch(q);

self.addEventListener('fetch', (e) => {
  const q = e.request, home = self.registration.scope;
  if (q.method !== 'GET' || !q.url.startsWith(home)) return;
  const u = new URL(q.url), path = u.pathname.slice(new URL(home).pathname.length) || 'index.html';
  /* The download in Settings asks past this worker. */
  if (q.mode !== 'navigate' && u.searchParams.has('v')) return;
  if (path === 'offline.json' || (q.mode === 'navigate' && PAGES.includes(path))) e.respondWith(fresh(q, path));
  else if (own.has(path) || path.startsWith('voice/') || path.startsWith('music/')) e.respondWith(kept(q, path));
});
