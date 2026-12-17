const CACHE_NAME = 'negobid-cache-v6.0'
const STATIC_ASSETS = [
  '/negobid-favicon-v3.svg',
  '/nb-icon-192.png',
  '/manifest.json'
]

// Install event: Pre-cache core assets & activate immediately
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS)
    }).then(() => self.skipWaiting())
  )
})

// Activate event: Invalidate old caches and claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    }).then(() => self.clients.claim())
  )
})

// Fetch event: Same-origin only — never intercept Razorpay, Google Analytics, AdSense, or external APIs
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests, non-http URLs, and all cross-origin requests (e.g. checkout.razorpay.com, api.razorpay.com)
  if (
    request.method !== 'GET' ||
    !url.protocol.startsWith('http') ||
    url.origin !== self.location.origin
  ) {
    return
  }

  // Never serve cached RSC payloads, auth routes, APIs, or Next.js scripts from stale cache
  const isRscRequest =
    request.headers.get('RSC') === '1' ||
    url.searchParams.has('_rsc')
  const isDynamicRoute =
    request.mode === 'navigate' ||
    request.headers.get('accept')?.includes('text/html') ||
    isRscRequest ||
    url.pathname.startsWith('/auth') ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/dashboard') ||
    url.pathname.startsWith('/_next/')

  if (isDynamicRoute) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    )
    return
  }

  // Same-origin static images/icons only: Stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse))
          }
        }).catch(() => {})
        return cachedResponse
      }

      return fetch(request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse
        }
        const responseClone = networkResponse.clone()
        caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone))
        return networkResponse
      }).catch(() => caches.match(request))
    })
  )
})
