import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, performAt, MINUTE, HOUR, DAY } from '../web/game.js'
import { emotionOf, applyEmotionEvent } from '../web/emotions.js'
import {
  AILMENTS,
  SKILLS,
  treatAilment,
  recordWinterWalk,
  recordSweetDay,
  weeklyCheckup,
  trainSkill,
} from '../web/health.js'

const start = Date.parse('2026-01-05T08:00:00+01:00')

test('T12: inactividad 4h/6h/8h genera aburrimiento, molestia y enfado con memoria y reconciliación', () => {
  const p = create(start)
  p.life.plan = { ...p.life.plan, nap: false }
  performAt(p, 'setMode', 'realistic', 0, start)
  p.emotions.lastAutoPlayAt = start + 10 * HOUR // disable auto-play for exact threshold check

  tick(p, start + 239 * MINUTE)
  assert.equal(emotionOf(p, start + 239 * MINUTE).id, 'happy')

  tick(p, start + 240 * MINUTE)
  assert.equal(emotionOf(p, start + 240 * MINUTE).id, 'bored')

  tick(p, start + 360 * MINUTE)
  assert.equal(emotionOf(p, start + 360 * MINUTE).id, 'annoyed')

  tick(p, start + 480 * MINUTE)
  assert.equal(p.emotions.anger, 60)
  assert.equal(p.emotions.angerReason, 'boredom')
  assert.equal(emotionOf(p, start + 480 * MINUTE).id, 'angry')

  // First hug reduces anger by 25; 20 immediate clicks must NOT bypass 10-min cooldown!
  // Only passive decay (-10/h = -0.1667 for 1 min) applies between 480 and 481.
  performAt(p, 'reconcile', 'hug', 0, start + 480 * MINUTE)
  assert.equal(p.emotions.anger, 35)
  for (let i = 0; i < 20; i++) performAt(p, 'reconcile', 'hug', 0, start + 481 * MINUTE)
  assert.ok(p.emotions.anger > 34 && p.emotions.anger <= 35)

  // After 10 min, second hug clears anger (< 20).
  performAt(p, 'reconcile', 'hug', 0, start + 491 * MINUTE)
  assert.equal(p.emotions.anger, 0)
  assert.notEqual(emotionOf(p, start + 491 * MINUTE).id, 'angry')
})

test('las 9 dolencias recuperables y la revisión semanal funcionan sin reiniciar relojes de ingesta', () => {
  assert.ok(Object.keys(AILMENTS).length >= 9)
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  tick(p, start + 5 * HOUR)
  const foodElapsed = p.survival.foodElapsedMs

  assert.ok(recordWinterWalk(p, '2026-1-5', false, start + 5 * HOUR) === false)
  assert.ok(recordWinterWalk(p, '2026-1-5', false, start + 5 * HOUR) === true)
  assert.ok(p.medical.ailments.includes('cold'))
  treatAilment(p, 'cold', start + 5 * HOUR)
  assert.ok(!p.medical.ailments.includes('cold'))
  assert.equal(p.survival.foodElapsedMs, foodElapsed)

  // Sweet 3 days without brushing -> cavities.
  recordSweetDay(p, '2026-1-5', false)
  recordSweetDay(p, '2026-1-6', false)
  recordSweetDay(p, '2026-1-7', false)
  assert.ok(p.medical.ailments.includes('cavities'))

  // Indigestion on stomach > 85 in realistic mode.
  p.food = 10
  p.survival.stomach = 60
  performAt(p, 'feed', 'sopa', 0, start + 5 * HOUR)
  assert.ok(p.medical.ailments.includes('indigestion'))

  // Weekly checkup adds sample and vaccine.
  p.last = start + 2 * DAY
  const chk = weeklyCheckup(p, start + 2 * DAY)
  assert.ok(chk.sample)
  assert.ok(p.medical.vaccines.includes('v1'))
})

test('8 habilidades: 1 progreso/día, aprendidas en 3 días distintos; historias H deterministas', () => {
  assert.equal(SKILLS.length, 8)
  const p = create(start)
  const r1 = trainSkill(p, 'drink_solo', start)
  const rDup = trainSkill(p, 'drink_solo', start + HOUR)
  assert.equal(r1.ok, true)
  assert.equal(rDup.ok, false)
  trainSkill(p, 'drink_solo', start + DAY)
  const r3 = trainSkill(p, 'drink_solo', start + 3 * DAY)
  assert.equal(r3.learned, true)
  assert.equal(p.skills.drink_solo.learned, true)

  // Nightlight halves storm fear duration.
  const a = create(start)
  const b = create(start)
  b.story.nightlight = true
  applyEmotionEvent(a, 'storm', start)
  applyEmotionEvent(b, 'storm', start)
  assert.ok(b.emotions.fearUntil < a.emotions.fearUntil)

  // Tantrum max once per day.
  assert.equal(applyEmotionEvent(a, 'tantrum', start).applied, true)
  assert.equal(applyEmotionEvent(a, 'tantrum', start + HOUR).applied, false)
})
