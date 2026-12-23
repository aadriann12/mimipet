import { subscription, preferences, identifier, register, remove } from '../server/reminders.js'
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
export function GET() {
  const publicKey = process.env.MIMI_PUSH_PUBLIC
  return publicKey &&
    process.env.MIMI_PUSH_PRIVATE &&
    (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
    ? reply({ publicKey })
    : reply({ error: 'unavailable' }, 503)
}
export async function POST(request) {
  if (
    request.headers.get('origin') !== new URL(request.url).origin ||
    request.headers.get('content-type') !== 'application/json'
  )
    return reply({}, 403)
  if (Number(request.headers.get('content-length')) > 4500) return reply({}, 413)
  const body = await request.json().catch(() => null)
  const sub = subscription(body?.sub)
  if (!sub) return reply({}, 400)
  try {
    if (body.stop === true) {
      await remove(identifier(sub))
      return reply({ stopped: true })
    }
    const now = Date.now(),
      prefs = preferences(body, now)
    if (!prefs) return reply({}, 400)
    const next = await register(sub, prefs, now)
    return reply({ next })
  } catch (err) {
    console.error('Reminder sync failed', err.name, err.statusCode)
    return reply({ error: 'sync' }, 503)
  }
}
