// Ahmed OS service worker: cache the app shell; never cache Supabase (network only).
const CACHE = 'ahmed-os-v3'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']
/** How long a page load waits for the network before opening the saved copy (weak signal = offline). */
const NAV_TIMEOUT_MS = 3500

// Install: save the app shell AND the current build's code + styles, so the very first offline start works
// (before, the code was only saved on a later visit).
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    await c.addAll(SHELL)
    try {
      const html = await (await fetch('./index.html', { cache: 'no-cache' })).text()
      const assets = [...new Set(html.match(/assets\/[\w.-]+\.(?:js|css)/g) || [])].map((a) => './' + a)
      await c.addAll(assets)
    } catch { /* offline while installing: assets get cached on use */ }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return
  // The app asking whether a new version is out: straight to the network.
  if (req.cache === 'no-store') return

  // Navigations: network first (checked with the server, so a new deploy shows at once), the saved shell
  // when offline or when the network takes longer than NAV_TIMEOUT_MS (weak mobile signal).
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const net = fetch(req.url, { cache: 'no-cache' }).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)) }
        return res
      })
      const cached = await caches.match('./index.html')
      if (!cached) return net
      const slow = new Promise((resolve) => setTimeout(() => resolve(cached), NAV_TIMEOUT_MS))
      try { return await Promise.race([net, slow]) } catch { return cached }
    })())
    return
  }

  // Same-origin assets (hashed by Vite) and Google Fonts: cache first, then network.
  if (url.origin === location.origin || url.hostname.includes('fonts.g')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)) }
        return res
      })),
    )
  }
})

// Tapping a notification opens the app on the Work tab.
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list[0]
      if (open) return open.focus()
      return self.clients.openWindow('./#/work')
    }),
  )
})
