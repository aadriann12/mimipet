// One complete version per install. Keep a working game if an update fails.
const CACHE = 'mimipet-1'
const files = /* PRECACHE_START */ [
  './',
  './app.js',
  './alerts.js',
  './routine.js',
  './day-ui.js',
  './time.js',
  './daily.css',
  './arcade.js',
  './art.js',
  './audio.js',
  './catalog.js',
  './cielo.webp',
  './fonts/nunito.woff2',
  './fonts/pixelify-sans.woff2',
  './game.js',
  './icon-192.png',
  './icon-512.png',
  './icons.js',
  './index.html',
  './island-ui.js',
  './island.css',
  './island.js',
  './items.js',
  './manifest.webmanifest',
  './shell.js',
  './shop-ui.js',
  './style.css',
  './ui.js',
  './visit.js',
  './world-art.js',
] /* PRECACHE_END */

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((c) => c.addAll(files))))
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const id of await caches.keys())
        if (id.startsWith('mimipet-') && id !== CACHE) await caches.delete(id)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  if (
    new URL(event.request.url).pathname.startsWith('/api/') ||
    event.request.method !== 'GET' ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const saved = await cache.match(event.request, { ignoreSearch: true })
      if (saved) return saved
      try {
        return await fetch(event.request)
      } catch (e) {
        if (event.request.mode === 'navigate') return cache.match('./')
        throw e
      }
    })(),
  )
})

// A preference snapshot stays on this device. Recheck it even after a queued
// delivery, e.g. if dinner was recorded offline or the phone was asleep.
self.addEventListener('push', (event) =>
  event.waitUntil(
    (async () => {
      const { kind, time } = event.data.json()
      const cache = await caches.open('mimi-device')
      const prefs = await (await cache.match('/device-notices'))?.json()
      const now = Date.now()
      if (!prefs || prefs.stop || prefs.muteUntil > now || now - time > 10 * 60000 || time > now + 5000)
        return
      const clock = (t) =>
        new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/Madrid',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        })
          .format(t)
          .split(':')
          .map(Number)
          .reduce((a, b) => a * 60 + b)
      const { wake, bed } = prefs.plan
      if ((clock(now) - wake + 1440) % 1440 >= (bed - wake + 1440) % 1440) return
      const scheduled = kind === 'bed' ? (bed + 1410) % 1440 : prefs.plan[kind]
      if (
        scheduled !== clock(time) ||
        !['breakfast', 'lunch', 'dinner', 'bed'].slice(0, prefs.plan.limit).includes(kind)
      )
        return
      const day =
        Math.floor(
          (time +
            ((clock(time) - new Date(time).getUTCHours() * 60 - new Date(time).getUTCMinutes() + 1440) %
              1440) *
              60000) /
            86400000,
        ) - Number(clock(time) < wake)
      if (day === prefs.day && prefs.done.includes(kind)) return
      const body = {
        breakfast: '¡Buenos días! ¿Desayunamos juntos?',
        lunch: 'Me suena la tripita. ¿Comemos?',
        dinner: '¿Qué hay de cena hoy?',
        bed: 'Me está entrando sueño. ¿Me lees un cuento?',
      }[kind]
      if (!body) return
      const id = String(time) + '-' + kind
      if ((await cache.match('/sent-' + kind).then((r) => r?.text())) === id) return
      await self.registration.showNotification(prefs.name || 'MimiPet', {
        body,
        tag: 'mimi-' + kind,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        data: { kind },
      })
      await cache.put('/sent-' + kind, new Response(id))
      if (self.navigator.setAppBadge) await self.navigator.setAppBadge().catch(() => {})
    })(),
  ),
)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = windows[0]
      if (client) {
        await client.focus()
        client.postMessage('routine')
      } else await self.clients.openWindow('/#today')
    })(),
  )
})
