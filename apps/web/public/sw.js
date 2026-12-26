const cacheName = 'dailyhub-__VERSION__'
const urls = [] /*manifest*/
self.addEventListener('install', (e) => e.waitUntil(caches.open(cacheName).then((c) => c.addAll(urls))))
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('dailyhub-') && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (e) => {
  if (new URL(e.request.url).pathname.startsWith('/api/')) return
  if (e.request.method === 'GET' && new URL(e.request.url).origin === self.location.origin)
    e.respondWith(
      caches
        .open(cacheName)
        .then(
          async (c) =>
            (await c.match(e.request.mode === 'navigate' ? '/' : e.request, { ignoreVary: true })) ||
            fetch(e.request),
        ),
    )
})
