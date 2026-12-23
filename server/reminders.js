import { createHash } from 'node:crypto'
import { send } from '@vercel/queue'
import { put, get, del } from '@vercel/blob'
import { sendNotification } from 'web-push'
import { cycle, defaults, upcoming, validPlan, mealIds } from '../web/time.js'

const providers = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'wns2-pn1p.notify.windows.com',
])
const pathFor = (id) => 'routine/' + id + '.json'
export function subscription(value) {
  try {
    const { endpoint, keys } = value
    if (typeof endpoint !== 'string' || endpoint.length > 2048) return null
    const url = new URL(endpoint)
    if (!providers.has(url.hostname) && !url.hostname.endsWith('.notify.windows.com')) return null
    if (
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      url.hash ||
      url.pathname.length < 10
    )
      return null
    if (!/^[a-zA-Z0-9_-]{87}$/.test(keys.p256dh) || !/^[a-zA-Z0-9_-]{22}$/.test(keys.auth)) return null
    return { endpoint: url.href, keys: { auth: keys.auth, p256dh: keys.p256dh } }
  } catch {
    return null
  }
}
export const identifier = (sub) =>
  createHash('sha256')
    .update(sub.endpoint + '|' + sub.keys.auth)
    .digest('hex')
export function preferences(body, now) {
  if (
    !validPlan(body?.plan) ||
    !Array.isArray(body.done) ||
    !Number.isSafeInteger(body.muteUntil) ||
    body.muteUntil < 0 ||
    body.muteUntil > now + 8 * 86400000
  )
    return null
  const plan = Object.fromEntries(Object.keys(defaults).map((k) => [k, body.plan[k]]))
  const day = cycle(plan, now).day
  const done = body.day === day ? [...mealIds, 'bed'].filter((id) => body.done.includes(id)) : []
  return { plan, day, done, muteUntil: body.muteUntil, expires: now + 30 * 86400000 }
}
export function nextDue(record, now) {
  return upcoming(record.plan, Math.max(now, record.muteUntil), true).find(
    (e) => e.day !== record.day || !record.done.includes(e.id),
  )
}
export function nextJob(record, now) {
  const event = nextDue(record, now)
  // Keep room for retries within the queue's seven-day retention window.
  if (event.time - now > 6 * 86400000) return { id: 'resume', time: record.muteUntil - 2 * 86400000 }
  return event
}
export async function schedule(id, record, now) {
  const event = nextJob(record, now)
  const delaySeconds = Math.max(1, Math.ceil((event.time - now) / 1000))
  await send(
    'mimi-care',
    { id, time: event.time, kind: event.id },
    {
      delaySeconds,
      retentionSeconds: delaySeconds + 3600,
      idempotencyKey: id + '-' + event.id + '-' + event.time,
    },
  )
  return event.time
}
export const remove = (id) => del(pathFor(id))
export async function register(sub, prefs, now) {
  const id = identifier(sub)
  const record = { sub, ...prefs }
  await put(pathFor(id), JSON.stringify(record), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    addRandomSuffix: false,
  })
  return schedule(id, record, now)
}
export async function deliver({ id, kind, time }, now = Date.now()) {
  if (
    !/^[a-f0-9]{64}$/.test(id) ||
    !Number.isSafeInteger(time) ||
    ![...mealIds, 'bed', 'resume'].includes(kind)
  )
    return
  const blob = await get(pathFor(id), { access: 'private', useCache: false })
  if (!blob) return
  const record = await new Response(blob.stream).json()
  if (record.expires <= now) {
    await remove(id)
    return
  }
  // Re-read the current plan at dispatch. A changed schedule, an early meal,
  // a nap or childcare can invalidate a previously scheduled message.
  if (kind === 'resume') {
    if (record.muteUntil - 2 * 86400000 === time) await schedule(id, record, Math.max(time, now))
    return
  }
  const due = nextDue(record, time - 1)
  if (due.time !== time || due.id !== kind) return
  if (now < time - 1000) throw Error('Early callback')
  await schedule(id, record, Math.max(time, now))
  if (now - time < 10 * 60000 && !cycle(record.plan, now).night) {
    try {
      await sendNotification(record.sub, JSON.stringify({ kind, time }), {
        TTL: 300,
        timeout: 8500,
        topic: 'mimi-' + kind,
        urgency: 'normal',
        vapidDetails: {
          subject: 'https://mimipet.vercel.app',
          publicKey: process.env.MIMI_PUSH_PUBLIC,
          privateKey: process.env.MIMI_PUSH_PRIVATE,
        },
      })
    } catch (e) {
      if ([404, 410, 400, 413].includes(e.statusCode)) {
        await remove(id)
        return
      }
      if (!e.statusCode || e.statusCode >= 500 || e.statusCode === 429)
        throw Error('Push temporarily unavailable')
      console.warn('Push rejected', e.statusCode)
    }
  }
}
