// Network first; if offline, serve the last saved copy so the app still opens
const C = 'rimjhim-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  e.respondWith(
    fetch(e.request)
      .then((r) => { const c = r.clone(); caches.open(C).then((x) => x.put(e.request, c)); return r })
      .catch(() => caches.match(e.request).then((m) => m || caches.match('/')))
  )
})
