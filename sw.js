// Keeps a copy of the game so it still opens without internet. Online, the newest version always wins.
const CACHE = 'versity-2', PEER = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const FILES = ['./index.html', './models.js', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES);
  try { await c.put(PEER, await fetch(PEER, { mode: 'no-cors' })); } catch (err) {}
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, own = new URL(r.url).origin === location.origin;
  if (r.method !== 'GET' || (!own && r.url !== PEER) || r.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const got = await fetch(r);
      if (got.ok || got.type === 'opaque') e.waitUntil(c.put(r.url, got.clone()));
      return got;
    } catch (err) {
      return (await c.match(r.url)) || (r.mode === 'navigate' ? await c.match('./index.html') : null) || Response.error();
    }
  })());
});
