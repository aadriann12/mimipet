import { createHash } from 'node:crypto'
import { send } from '@vercel/queue'
import { put, get, del } from '@vercel/blob'
import { sendNotification } from 'web-push'
import { cycle, defaults, upcoming, validPlan, mealIds, instant } from '../web/time.js'

const providers = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'wns2-pn1p.notify.windows.com',
])
const MINUTE = 60000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MERGE_WINDOW = 15 * MINUTE

export const RISK_KINDS = [
  'food-grave',
  'water-grave',
  'both-grave',
  'food-2h',
  'water-2h',
  'both-2h',
  'food-30m',
  'water-30m',
  'both-30m',
  'night-risk',
]
export const ALLOWED_KINDS = new Set([...mealIds, 'bed', 'wake', 'resume', ...RISK_KINDS])

const pathFor = (id) => 'routine/' + id + '.json'
const isTimeOrNull = (n) => n === null || n === undefined || (Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000)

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
    body.muteUntil > now + 8 * DAY
  )
    return null
  const plan = Object.fromEntries(Object.keys(defaults).map((k) => [k, body.plan[k]]))
  const day = cycle(plan, now).day
  const done = body.day === day ? [...mealIds, 'bed', 'morning'].filter((id) => body.done.includes(id)) : []
  const rev = Number.isSafeInteger(body.rev) && body.rev >= 0 ? body.rev : 0
  const genId = typeof body.genId === 'string' && body.genId.length <= 24 ? body.genId : ''
  const mode = ['relaxed', 'realistic', 'extreme'].includes(body.mode) ? body.mode : 'relaxed'
  const emergency = body.emergency === undefined ? true : Boolean(body.emergency)
  const wakeGreeting = Boolean(body.wakeGreeting)
  const stop = Boolean(body.stop)

  let risks = null
  if (body.risks && typeof body.risks === 'object' && !Array.isArray(body.risks)) {
    const r = body.risks
    if (
      !isTimeOrNull(r.foodAt) ||
      !isTimeOrNull(r.waterAt) ||
      !isTimeOrNull(r.foodGraveAt) ||
      !isTimeOrNull(r.waterGraveAt)
    )
      return null
    risks = {
      foodAt: r.foodAt ?? null,
      waterAt: r.waterAt ?? null,
      foodGraveAt: r.foodGraveAt ?? null,
      waterGraveAt: r.waterGraveAt ?? null,
    }
  }
  return {
    plan,
    day,
    done,
    muteUntil: body.muteUntil,
    rev,
    genId,
    mode,
    emergency,
    wakeGreeting,
    stop,
    risks,
    expires: now + 30 * DAY,
  }
}

function buildRiskEvents(record, afterTime) {
  if (!record.risks || record.mode === 'relaxed' || record.stop) return []
  const { foodAt, waterAt, foodGraveAt, waterGraveAt } = record.risks
  const list = []
  const push = (id, time) => {
    if (!time || time <= afterTime) return
    const c = cycle(record.plan, time)
    if (c.night) {
      // Postpone only if still useful before the corresponding deadline.
      const wakeAt = instant(c.day + 1, record.plan.wake)
      const deadline = id.startsWith('water') ? waterAt : id.startsWith('food') ? foodAt : Math.min(foodAt || Infinity, waterAt || Infinity)
      if (wakeAt < deadline && wakeAt > afterTime) list.push({ id, time: wakeAt })
      return
    }
    list.push({ id, time })
  }

  // Preventive grave reminders (count as risk notices; suppress if within 15 min of 2h emergency).
  if (foodGraveAt && (!foodAt || foodAt - 2 * HOUR - foodGraveAt > MERGE_WINDOW)) {
    push('food-grave', foodGraveAt)
  }
  if (waterGraveAt && (!waterAt || waterAt - 2 * HOUR - waterGraveAt > MERGE_WINDOW)) {
    push('water-grave', waterGraveAt)
  }

  if (record.emergency !== false) {
    if (foodAt) {
      push('food-2h', foodAt - 2 * HOUR)
      push('food-30m', foodAt - 30 * MINUTE)
    }
    if (waterAt) {
      push('water-2h', waterAt - 2 * HOUR)
      push('water-30m', waterAt - 30 * MINUTE)
    }
    // Pre-bed extreme warning if a deadline lands overnight before wake.
    if (record.mode === 'extreme') {
      const c = cycle(record.plan, afterTime)
      const preBed = instant(c.day + Number((record.plan.bed + 1410) % 1440 < record.plan.wake), (record.plan.bed + 1410) % 1440)
      const nextWake = instant(c.day + 1, record.plan.wake)
      if (preBed > afterTime && ((foodAt && foodAt <= nextWake) || (waterAt && waterAt <= nextWake))) {
        push('night-risk', preBed)
      }
    }
  }

  // Merge food + water alerts occurring within 15 min at same severity (never delay the first).
  list.sort((a, b) => a.time - b.time)
  const merged = []
  for (const ev of list) {
    const prev = merged.at(-1)
    if (
      prev &&
      ev.time - prev.time <= MERGE_WINDOW &&
      ((prev.id === 'food-2h' && ev.id === 'water-2h') ||
        (prev.id === 'water-2h' && ev.id === 'food-2h') ||
        (prev.id === 'food-30m' && ev.id === 'water-30m') ||
        (prev.id === 'water-30m' && ev.id === 'food-30m') ||
        (prev.id === 'food-grave' && ev.id === 'water-grave') ||
        (prev.id === 'water-grave' && ev.id === 'food-grave'))
    ) {
      const suffix = prev.id.split('-')[1]
      prev.id = 'both-' + suffix
    } else {
      merged.push({ ...ev })
    }
  }
  return merged
}

export function nextDue(record, now) {
  if (record.stop) return null
  const after = Math.max(now, record.muteUntil)
  const routineEvents = upcoming(record.plan, after, true).filter(
    (e) => e.day !== record.day || !record.done.includes(e.id),
  )
  const candidates = [...routineEvents]
  if (record.wakeGreeting) {
    const c = cycle(record.plan, after)
    for (const d of [c.day, c.day + 1]) {
      const wakeAt = instant(d, record.plan.wake)
      if (wakeAt > after && (d !== record.day || !record.done.includes('morning'))) {
        candidates.push({ id: 'wake', day: d, time: wakeAt })
      }
    }
  }
  const riskEvents = buildRiskEvents(record, after)
  candidates.push(...riskEvents)
  const riskSet = new Set(RISK_KINDS)
  candidates.sort((a, b) => a.time - b.time || Number(riskSet.has(b.id)) - Number(riskSet.has(a.id)))
  return candidates[0] || null
}

export function nextJob(record, now) {
  const event = nextDue(record, now)
  if (!event) return null
  // Keep room for retries within the queue's seven-day retention window.
  if (event.time - now > 6 * DAY) return { id: 'resume', time: record.muteUntil - 2 * DAY }
  return event
}

export async function schedule(id, record, now) {
  const event = nextJob(record, now)
  if (!event) return null
  const delaySeconds = Math.max(1, Math.ceil((event.time - now) / 1000))
  const rev = record.rev || 0
  const genId = record.genId || ''
  await send(
    'mimi-care',
    { id, time: event.time, kind: event.id, rev, genId },
    {
      delaySeconds,
      retentionSeconds: delaySeconds + 3600,
      idempotencyKey: `${id}-${rev}-${event.id}-${event.time}`,
    },
  )
  return event.time
}

export const remove = (id) => del(pathFor(id))

export async function register(sub, prefs, now) {
  const id = identifier(sub)
  const record = { sub, ...prefs }
  // Prevent a stale client request from overwriting a newer revision.
  try {
    const existingBlob = await get(pathFor(id), { access: 'private', useCache: false })
    if (existingBlob) {
      const existing = await new Response(existingBlob.stream).json()
      if ((existing.rev || 0) > (prefs.rev || 0) && existing.genId === prefs.genId) {
        return null
      }
    }
  } catch {}
  await put(pathFor(id), JSON.stringify(record), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    addRandomSuffix: false,
  })
  return schedule(id, record, now)
}

export async function deliver({ id, kind, time, rev = 0, genId = '' }, now = Date.now(), deps = null) {
  if (!/^[a-f0-9]{64}$/.test(id) || !Number.isSafeInteger(time) || !ALLOWED_KINDS.has(kind)) return { sent: false, reason: 'invalid' }
  const readBlob = deps?.get || get
  const pushSend = deps?.sendNotification || sendNotification
  const delBlob = deps?.remove || remove
  const reschedule = deps?.schedule || schedule

  const blob = await readBlob(pathFor(id), { access: 'private', useCache: false })
  if (!blob) return { sent: false, reason: 'missing' }
  const record = await new Response(blob.stream).json()
  if (record.expires <= now || record.stop) {
    if (record.expires <= now) await delBlob(id)
    return { sent: false, reason: 'stopped_or_expired' }
  }
  // Drop stale jobs from older revisions or previous generations without rescheduling them.
  if ((record.rev || 0) !== (rev || 0) || (genId && record.genId && record.genId !== genId)) {
    return { sent: false, reason: 'stale_rev' }
  }
  if (kind === 'resume') {
    if (record.muteUntil - 2 * DAY === time) await reschedule(id, record, Math.max(time, now))
    return { sent: false, reason: 'resumed' }
  }
  const due = nextDue(record, time - 1)
  if (!due || due.time !== time || due.id !== kind) return { sent: false, reason: 'superseded' }
  if (now < time - 1000) throw Error('Early callback')
  await reschedule(id, record, Math.max(time, now))
  if (now - time < 10 * MINUTE && !cycle(record.plan, now).night) {
    try {
      await pushSend(record.sub, JSON.stringify({ kind, time, rev: record.rev || 0, genId: record.genId || '' }), {
        TTL: 300,
        timeout: 8500,
        topic: 'mimi-' + kind,
        urgency: kind.includes('30m') || kind.includes('2h') ? 'high' : 'normal',
        vapidDetails: {
          subject: 'https://mimipet.vercel.app',
          publicKey: process.env.MIMI_PUSH_PUBLIC,
          privateKey: process.env.MIMI_PUSH_PRIVATE,
        },
      })
      return { sent: true, kind }
    } catch (e) {
      if ([404, 410, 400, 413].includes(e.statusCode)) {
        await delBlob(id)
        return { sent: false, reason: 'gone' }
      }
      if (!e.statusCode || e.statusCode >= 500 || e.statusCode === 429)
        throw Error('Push temporarily unavailable')
      console.warn('Push rejected', e.statusCode)
    }
  }
  return { sent: false, reason: 'quiet_or_late' }
}
