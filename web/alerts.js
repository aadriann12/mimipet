import { mealIds } from './time.js'
import { nextRisk } from './survival.js'

const key = 'mimipet.reminders'
const optsKey = 'mimipet.reminders.opts'
const cache = 'mimi-device'
const stateUrl = '/device-notices'
const supported = () =>
  'PushManager' in window &&
  'Notification' in window &&
  'serviceWorker' in navigator &&
  location.protocol === 'https:'
const ios = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function alerts(get, notify) {
  let active = false,
    scheduled = '',
    busy = false,
    again = false,
    failed = false,
    retry = 0,
    opts = { emergency: true, wakeGreeting: false }
  try {
    active = localStorage.getItem(key) === 'yes'
    const savedOpts = JSON.parse(localStorage.getItem(optsKey) || '{}')
    if (typeof savedOpts.emergency === 'boolean') opts.emergency = savedOpts.emergency
    if (typeof savedOpts.wakeGreeting === 'boolean') opts.wakeGreeting = savedOpts.wakeGreeting
  } catch {}
  const saveOpts = () => {
    try {
      localStorage.setItem(optsKey, JSON.stringify(opts))
    } catch {}
  }
  const enabled = () => active && supported() && Notification.permission === 'granted'

  function status() {
    if (!supported())
      return ios()
        ? 'Añade MimiPet a la pantalla de inicio desde Compartir en Safari y ábrela desde el icono.'
        : 'Abre la web en un navegador con notificaciones web y conexión segura.'
    if (Notification.permission === 'denied') return 'Permite las notificaciones de MimiPet en tu navegador.'
    if (failed) return 'Falta sincronizar. Reintentaré al recuperar la conexión.'
    return enabled()
      ? 'Activos en este dispositivo. Sin avisos mientras duermes.'
      : 'Avisos de comida, agua y buenas noches, incluso al cerrar la app.'
  }
  async function post(data) {
    const r = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    })
    if (!r.ok) throw Error('sync')
    return r.json()
  }
  function snapshot() {
    const p = get(),
      l = p.life,
      s = p.survival,
      risk = nextRisk(p, s?.cursor || p.last)
    return {
      name: p.name,
      rev: p.rev || 0,
      genId: p.genId || '',
      mode: s?.mode || 'relaxed',
      emergency: Boolean(opts.emergency),
      wakeGreeting: Boolean(opts.wakeGreeting),
      risks: {
        foodAt: risk.foodDue,
        waterAt: risk.waterDue,
        foodGraveAt: risk.foodGraveAt,
        waterGraveAt: risk.waterGraveAt,
      },
      plan: l.plan,
      day: l.day,
      done: l.done.filter((id) => [...mealIds, 'bed', 'morning'].includes(id)),
      muteUntil: Math.max(l.careUntil, l.mode === 'nap' && p.sleep ? p.nap + 90 * 60000 : 0),
      stop: Boolean(p.egg || p.paused || p.away || s?.deathAt > 0 || !enabled()),
    }
  }
  async function device(data) {
    const c = await caches.open(cache)
    await c.put(stateUrl, new Response(JSON.stringify(data)))
  }
  async function sync(enable = false) {
    if (!active && !enable) return
    if (busy) {
      again = true
      return
    }
    const data = snapshot()
    const token = JSON.stringify(data)
    if (!enable && token === scheduled) return
    if (!enable && Date.now() < retry) {
      await device(data).catch(() => {})
      return
    }
    busy = true
    try {
      // Save local snapshot first so offline care discards stale alerts immediately.
      await device(data)
      if (!supported()) throw Error('unsupported')
      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub && Notification.permission === 'granted') {
        const res = await fetch('/api/reminders', { cache: 'no-store' })
        if (!res.ok) throw Error('service')
        const { publicKey } = await res.json()
        const raw = atob(publicKey.replace(/-/g, '+').replace(/_/g, '/').padEnd(88, '='))
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)),
        })
      }
      if (!sub) throw Error('permission')
      // Strip private pet nickname before sending to server.
      const { name, ...prefs } = data
      void name
      await post({ sub, ...prefs })
      scheduled = token
      failed = false
      retry = 0
    } catch (e) {
      failed = true
      retry = Date.now() + 60000
      if (enable) throw e
    } finally {
      busy = false
      if (again) {
        again = false
        void sync()
      }
    }
  }
  async function toggle() {
    if (busy) {
      notify('Sincronizando los avisos. Inténtalo en un momento.')
      return
    }
    if (active) {
      active = false
      scheduled = ''
      navigator.clearAppBadge?.().catch(() => {})
      try {
        localStorage.removeItem(key)
        await device({ stop: true })
        const reg = await navigator.serviceWorker.ready
        const sub = await reg.pushManager.getSubscription()
        if (sub) {
          try {
            await post({ sub, stop: true })
          } finally {
            await sub.unsubscribe()
          }
        }
        failed = false
        notify('Avisos desactivados en este dispositivo.')
      } catch {
        notify('Avisos silenciados. No se pudo confirmar la baja en el servidor.')
      }
      return
    }
    if (!supported()) {
      notify(status())
      return
    }
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        notify('No has concedido permiso para los avisos.')
        return
      }
      active = true
      await sync(true)
      localStorage.setItem(key, 'yes')
      notify('Avisos activados · Hora de Madrid')
    } catch {
      active = false
      failed = false
      notify('No se pudieron activar los avisos. Revisa la conexión y los permisos.')
    }
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== optsKey && event.key !== null) return
    active = localStorage.getItem(key) === 'yes'
    scheduled = ''
    retry = 0
  })
  window.addEventListener('online', () => {
    retry = 0
    void sync()
  })
  return {
    sync,
    status,
    toggle,
    snapshot,
    active: () => active,
    supported,
    emergency: () => opts.emergency,
    setEmergency: (val) => {
      opts.emergency = Boolean(val)
      saveOpts()
      scheduled = ''
      void sync()
    },
    wakeGreeting: () => opts.wakeGreeting,
    setWakeGreeting: (val) => {
      opts.wakeGreeting = Boolean(val)
      saveOpts()
      scheduled = ''
      void sync()
    },
  }
}
