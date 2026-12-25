/* Rings when the bowl at the gate is empty. It does nothing else: it keeps no files and does not touch the game. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data.json().notification || {}; } catch { /* an empty message still has to say something */ }
  const text = (x, or) => (typeof x === 'string' && x ? x.slice(0, 200) : or);
  e.waitUntil(self.registration.showNotification(text(n.title, 'Wardbound'), { body: text(n.body, 'Somebody has been at the gate.'), icon: './icon-192.png', tag: 'bowl', lang: 'en' }));
});
/* Always opens the game itself, whatever the message said. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const home = self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
    const open = all.find((c) => { const at = c.url.split(/[?#]/)[0]; return at === home || at === `${home}index.html`; });
    return open ? open.focus() : self.clients.openWindow(home);
  }));
});
