// One complete version per install. Keep a working game if an update fails.
const CACHE = 'mimipet-1'
const files = /* PRECACHE_START */ [
  './',
  './alerts.js',
  './app.js',
  './arcade.js',
  './art.js',
  './audio.js',
  './care-ui.js',
  './catalog.js',
  './cielo.webp',
  './daily.css',
  './day-ui.js',
  './emotions.js',
  './fonts/nunito.woff2',
  './fonts/pixelify-sans.woff2',
  './game.js',
  './health.js',
  './icon-192.png',
  './icon-512.png',
  './icons.js',
  './index.html',
  './island-ui.js',
  './island.css',
  './island.js',
  './items.js',
  './manifest.webmanifest',
  './memorial.js',
  './routine.js',
  './shell.js',
  './shop-ui.js',
  './storage.js',
  './style.css',
  './survival.js',
  './time.js',
  './ui.js',
  './visit.js',
  './world-art.js',
] /* PRECACHE_END */

const MESSAGES = {
  breakfast: '¡Buenos días! ¿Desayunamos juntos?',
  lunch: 'Me suena la tripita. ¿Comemos?',
  dinner: '¿Qué hay de cena hoy?',
  bed: 'Me está entrando sueño. ¿Me lees un cuento?',
  wake: '¡Buenos días! Ya he despertado.',
  'food-grave': 'Llevo mucho tiempo sin una comida completa.',
  'water-grave': 'Necesito beber agua pronto.',
  'both-grave': 'Necesito comida completa y agua pronto.',
  'food-2h': '¡Quedan menos de 2 horas para que coma!',
  'water-2h': '¡Quedan menos de 2 horas para que beba agua!',
  'both-2h': '¡Quedan menos de 2 horas para comida y agua!',
  'food-30m': '¡Urgente! Últimos 30 minutos para darle de comer.',
  'water-30m': '¡Urgente! Últimos 30 minutos para darle agua.',
  'both-30m': '¡Urgente! Últimos 30 minutos para agua y comida.',
  'night-risk': 'Atención: uno de sus plazos vence esta noche mientras duerme.',
}

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
  if (event.data === 'CLEAR_NOTICES') {
    event.waitUntil(
      self.registration.getNotifications?.().then((list) => list.forEach((n) => n.close())),
    )
  }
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

// A preference snapshot stays on this device. Recheck revision, silence, and deadlines before showing.
self.addEventListener('push', (event) =>
  event.waitUntil(
    (async () => {
      const { kind, time, rev = 0, genId = '' } = event.data.json()
      const cache = await caches.open('mimi-device')
      const prefs = await (await cache.match('/device-notices'))?.json()
      const now = Date.now()
      if (!prefs || prefs.stop || prefs.muteUntil > now || now - time > 10 * 60000 || time > now + 5000)
        return
      if ((prefs.rev || 0) > (rev || 0)) return
      if (genId && prefs.genId && prefs.genId !== genId) return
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
      const body = MESSAGES[kind]
      if (!body) return
      const isRoutine = ['breakfast', 'lunch', 'dinner', 'bed'].includes(kind)
      if (isRoutine) {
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
      }
      const id = `${genId}-${rev}-${time}-${kind}`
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
  const kind = event.notification.data?.kind || 'routine'
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = windows[0]
      if (client) {
        await client.focus()
        client.postMessage({ type: 'care', kind })
      } else await self.clients.openWindow('/#today')
    })(),
  )
})
