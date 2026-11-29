// SAFAR service worker: network-first with safe offline fallback.
const CACHE_NAME = 'safar-v2'
const CACHE_PREFIX = 'safar-'

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  event.respondWith((async () => {
    try {
      const response = await fetch(request)

      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME)
        await cache.put(request, response.clone())
      }

      return response
    } catch {
      const cached = await caches.match(request)
      if (cached) return cached

      if (request.mode === 'navigate') {
        const homepage = await caches.match('./')
        if (homepage) return homepage
      }

      return Response.error()
    }
  })())
})