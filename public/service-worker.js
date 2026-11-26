const CACHE_NAME = 'melo-shell-v1'
const BASE_URL = self.registration.scope
const APP_URL = new URL('./', BASE_URL).toString()
const APP_SHELL = [
  APP_URL,
  new URL('manifest.webmanifest', BASE_URL).toString(),
  new URL('icons/melo.svg', BASE_URL).toString(),
  new URL('icons/melo-192.svg', BASE_URL).toString(),
  new URL('icons/melo-512.svg', BASE_URL).toString(),
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await cache.addAll(APP_SHELL)
    const response = await fetch(APP_URL)
    const html = await response.text()
    if (!response.ok) throw new Error('Could not cache the MELO app shell.')
    const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)]
      .map((match) => new URL(match[1], APP_URL))
      .filter((asset) => asset.origin === self.location.origin)
      .map((asset) => asset.toString())
    await cache.addAll(assets)
  }))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('melo-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)),
    )),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
        const copy = response.clone()
        void caches.open(CACHE_NAME).then((cache) => cache.put(APP_URL, copy))
      }
      return response
    }).catch(async () => (await caches.match(APP_URL)) || new Response('MELO is not available offline yet.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })))
    return
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok && url.pathname.startsWith(new URL('assets/', BASE_URL).pathname)) {
      const copy = response.clone()
      void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
    }
    return response
  })))
})
