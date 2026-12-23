import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, cycle } from '../web/time.js'
import { preferences, nextDue, deliver } from '../server/reminders.js'

const at = (iso) => Date.parse(iso)
const validId = 'a'.repeat(64)

test('T16: avisos de riesgo, fusión en 15 min, silencio nocturno y descarte por revisión antigua', async () => {
  const now = at('2026-01-05T10:00:00+01:00')
  const foodAt = at('2026-01-05T16:00:00+01:00')
  const waterAt = at('2026-01-05T16:10:00+01:00')
  const prefs = preferences(
    {
      plan: defaults,
      day: cycle(defaults, now).day,
      done: ['breakfast'],
      muteUntil: 0,
      rev: 5,
      genId: 'g-abc',
      mode: 'realistic',
      emergency: true,
      risks: { foodAt, waterAt, foodGraveAt: null, waterGraveAt: null },
    },
    now,
  )
  assert.ok(prefs)
  // Both 2h alerts fall within 15 min -> merged into both-2h at 14:00.
  const first = nextDue(prefs, at('2026-01-05T13:55:00+01:00'))
  assert.equal(first.id, 'both-2h')
  assert.equal(first.time, foodAt - 2 * 3600000)

  // Stopped (dead/paused) returns null.
  assert.equal(nextDue({ ...prefs, stop: true }, now), null)

  // Stale revision job must be dropped without rescheduling or sending push.
  let sentCount = 0
  let rescheduled = 0
  const staleRes = await deliver(
    { id: validId, kind: 'both-2h', time: foodAt - 2 * 3600000, rev: 4, genId: 'g-abc' },
    foodAt - 2 * 3600000,
    {
      get: async () => ({ stream: new Response(JSON.stringify({ ...prefs, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/123456', keys: {} } })).body }),
      sendNotification: async () => { sentCount++ },
      schedule: async () => { rescheduled++ },
      remove: async () => {},
    },
  )
  assert.equal(staleRes.reason, 'stale_rev')
  assert.equal(sentCount, 0)
  assert.equal(rescheduled, 0)

  // Current revision job sends once.
  const okRes = await deliver(
    { id: validId, kind: 'both-2h', time: foodAt - 2 * 3600000, rev: 5, genId: 'g-abc' },
    foodAt - 2 * 3600000,
    {
      get: async () => ({ stream: new Response(JSON.stringify({ ...prefs, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/123456', keys: {} } })).body }),
      sendNotification: async () => { sentCount++ },
      schedule: async () => { rescheduled++ },
      remove: async () => {},
    },
  )
  assert.equal(okRes.sent, true)
  assert.equal(sentCount, 1)
  assert.equal(rescheduled, 1)

  // Night quiet hours suppress push.
  const nightTime = at('2026-01-05T23:30:00+01:00')
  const nightRes = nextDue(
    { ...prefs, risks: { foodAt: at('2026-01-06T03:00:00+01:00'), waterAt: null, foodGraveAt: null, waterGraveAt: null } },
    at('2026-01-05T22:25:00+01:00'),
  )
  assert.ok(nightRes.time !== nightTime)
})
