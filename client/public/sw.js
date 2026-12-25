// DeskBloom's service worker: makes the app installable and lets the page open
// even with a weak connection. Pages and files come from the network first, so an
// update shows up straight away; the saved copy is only used when offline.
// The API is never cached: Pip's growth always comes from the server.
const CACHE = 'deskbloom-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match(self.registration.scope))),
  )
})
