import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults } from '../web/time.js'
import {
  MINUTE,
  HOUR,
  DAY,
  INTAKE_META,
  effectiveDeadline,
  nextRisk,
  suspendDeaths,
  addFridgeBatch,
  discardExpiredFridge,
} from '../web/survival.js'
import { create, tick, performAt, perform, readSave } from '../web/game.js'
import { cook } from '../web/island.js'

const at = (iso) => Date.parse(iso)
const roundTrip = (p) => readSave(JSON.stringify(p))

test('la noche protege únicamente al modo realista (ejemplo del plan §3)', () => {
  const m = (v) => Date.parse('2026-01-' + v + '+01:00')
  const graceEnd = m('06T08:00:00')
  const before = m('05T22:29:59')
  assert.equal(effectiveDeadline(defaults, 'realistic', before), before)
  for (const v of ['05T22:30:00', '06T03:00:00', '06T07:00:00', '06T07:59:59']) {
    const due = m(v)
    assert.equal(effectiveDeadline(defaults, 'realistic', due), graceEnd)
    assert.equal(effectiveDeadline(defaults, 'extreme', due), due)
  }
  assert.equal(effectiveDeadline(defaults, 'realistic', graceEnd), graceEnd)
  assert.equal(effectiveDeadline(defaults, 'relaxed', before), null)
})

test('T02: activar Realista empieza dos plazos completos desde cero', () => {
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  tick(p, start + 10 * HOUR)
  performAt(p, 'setMode', 'realistic', 0, start + 10 * HOUR)
  assert.equal(p.survival.mode, 'realistic')
  assert.equal(p.survival.foodElapsedMs, 0)
  assert.equal(p.survival.waterElapsedMs, 0)
  assert.equal(p.survival.lastMealAt, 0)
  assert.equal(p.survival.lastDrinkAt, 0)
  assert.equal(performAt(p, 'setMode', 'relaxed', 0, start + 11 * HOUR), 'El modo mortal está fijado durante esta generación.')
})

test('T03 & §5.4: comida y agua exactas en límite −1 ms, límite y +1 ms', () => {
  const mon14 = at('2026-01-05T14:00:00+01:00')
  const p = create(mon14)
  performAt(p, 'setMode', 'realistic', 0, mon14)
  // Drink on Tuesday 12:00, no food -> alive at 13:59:59.999, dead of hunger at 14:00.
  performAt(p, 'drink', '', 0, at('2026-01-06T12:00:00+01:00'))
  tick(p, at('2026-01-06T13:59:59.999+01:00'))
  assert.equal(p.survival.deathAt, 0)
  tick(p, at('2026-01-06T14:00:00+01:00'))
  assert.equal(p.survival.deathCause, 'hunger')
  assert.equal(p.survival.deathAt, at('2026-01-06T14:00:00+01:00'))

  // Water missed: last drink mon 12:15, eats tue 08:00 -> dead of thirst tue 12:15.
  const q = create(at('2026-01-05T12:15:00+01:00'))
  performAt(q, 'setMode', 'realistic', 0, at('2026-01-05T12:15:00+01:00'))
  performAt(q, 'feed', 'arroz', 0, at('2026-01-06T08:00:00+01:00'))
  tick(q, at('2026-01-06T12:15:00+01:00'))
  assert.equal(q.survival.deathCause, 'thirst')

  // Combined death: mon 20:30, reopen Friday -> stopped at tue 20:30.
  const r = create(at('2026-01-05T20:30:00+01:00'))
  performAt(r, 'setMode', 'realistic', 0, at('2026-01-05T20:30:00+01:00'))
  tick(r, at('2026-01-09T12:00:00+01:00'))
  assert.equal(r.survival.deathCause, 'both')
  assert.equal(r.survival.deathAt, at('2026-01-06T20:30:00+01:00'))
  assert.equal(r.last, at('2026-01-06T20:30:00+01:00'))

  // Action received 1 ms before deadline succeeds.
  const s = create(mon14)
  performAt(s, 'setMode', 'realistic', 0, mon14)
  performAt(s, 'drink', '', 0, mon14 + 12 * HOUR)
  performAt(s, 'feed', 'arroz', 0, mon14 + 24 * HOUR - 1)
  assert.equal(s.survival.deathAt, 0)
})

test('T04: dar agua no reinicia comida y viceversa; biberón reinicia ambos', () => {
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  tick(p, start + 5 * HOUR)
  performAt(p, 'drink', '', 0, start + 5 * HOUR)
  assert.equal(p.survival.waterElapsedMs, 0)
  assert.equal(p.survival.foodElapsedMs, 5 * HOUR)
  performAt(p, 'feed', 'arroz', 0, start + 5 * HOUR)
  assert.equal(p.survival.foodElapsedMs, 0)

  // Milk resets both.
  tick(p, start + 10 * HOUR)
  p.food = 50
  performAt(p, 'feed', 'milk', 0, start + 10 * HOUR)
  assert.equal(p.survival.foodElapsedMs, 0)
  assert.equal(p.survival.waterElapsedMs, 0)
})

test('T05: todas las filas de B2 coinciden (dulces/manzana nunca reinician hambre)', () => {
  const expected = {
    water: [false, true, 35, 0],
    milk: [true, true, 32, 30],
    arroz: [true, false, 0, 25],
    apple: [false, false, 6, 10],
    fresa: [false, false, 4, 10],
    flan: [false, false, 0, 15],
    sopa: [true, false, 15, 30],
    dish0: [false, false, 0, 12],
    dish1: [true, false, 0, 25],
    dish2: [false, true, 30, 5],
    dish3: [false, false, 0, 15],
    dish4: [true, false, 15, 30],
    dish5: [false, true, 30, 5],
  }
  for (const [id, [meal, drink, water, stomach]] of Object.entries(expected)) {
    assert.deepEqual(
      [INTAKE_META[id].countsAsMeal, INTAKE_META[id].countsAsDrink, INTAKE_META[id].water, INTAKE_META[id].stomach],
      [meal, drink, water, stomach],
      `Desajuste en ${id}`,
    )
  }
  // Apple and flan must NOT reset foodElapsedMs in realistic mode.
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  tick(p, start + 10 * HOUR)
  p.food = 40
  performAt(p, 'feed', 'apple', 0, start + 10 * HOUR)
  assert.equal(p.survival.foodElapsedMs, 10 * HOUR)
  performAt(p, 'feed', 'flan', 0, start + 10 * HOUR)
  assert.equal(p.survival.foodElapsedMs, 10 * HOUR)
})

test('T06: 72 h de golpe vs por minutos vs pasos irregulares producen la misma muerte', () => {
  const start = at('2026-01-05T10:00:00+01:00')
  const a = create(start)
  const b = create(start)
  const c = create(start)
  for (const p of [a, b, c]) performAt(p, 'setMode', 'realistic', 0, start)

  tick(a, start + 72 * HOUR)
  for (let m = 1; m <= 72 * 60; m++) tick(b, start + m * MINUTE)
  for (const h of [3, 7, 13, 25, 48, 72]) tick(c, start + h * HOUR)

  assert.equal(a.survival.deathAt, b.survival.deathAt)
  assert.equal(a.survival.deathAt, c.survival.deathAt)
  assert.equal(a.survival.deathCause, 'both')
  assert.equal(b.survival.deathCause, 'both')
  assert.equal(c.survival.deathCause, 'both')
})

test('T07: prórroga nocturna (03:00 y 07:30) no se duplica al cambiar horario o recargar', () => {
  const start = at('2026-01-05T07:00:00+01:00')
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  // Raw deadline lands at 2026-01-06T03:00 (night) -> grace extends once to 08:00.
  p.survival.foodElapsedMs = 4 * HOUR
  p.survival.waterElapsedMs = 4 * HOUR
  tick(p, at('2026-01-06T07:59:00+01:00'))
  assert.equal(p.survival.deathAt, 0)
  assert.equal(p.survival.foodGraceUntil, at('2026-01-06T08:00:00+01:00'))
  assert.equal(p.survival.waterGraceUntil, at('2026-01-06T08:00:00+01:00'))
  // Changing plan wake later must NOT grant a second grace.
  p.life.plan = { wake: 540, breakfast: 570, lunch: 900, dinner: 1260, bed: 1380, nap: true, limit: 4 }
  const q = roundTrip(p)
  assert.equal(q.survival.foodGraceUntil, at('2026-01-06T08:00:00+01:00'))
  tick(q, at('2026-01-06T07:59:59+01:00'))
  // Wake briefly (wake was moved to 09:00) and give a bottle at 07:59:59 to save both.
  performAt(q, 'sleep', '', 0, at('2026-01-06T07:59:59+01:00'))
  q.food = 100
  q.survival.hydration = 100
  performAt(q, 'feed', 'milk', 0, at('2026-01-06T07:59:59+01:00'))
  assert.equal(q.survival.deathAt, 0)
  assert.equal(q.survival.foodGraceUntil, 0)
  assert.equal(q.survival.waterGraceUntil, 0)
})

test('T10: pausa en Realista congela plazos y en Extremo está prohibida', (t) => {
  const start = at('2026-01-05T10:00:00+01:00')
  t.mock.method(Date, 'now', () => at('2026-01-05T12:00:00+01:00'))
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  tick(p, at('2026-01-05T12:00:00+01:00'))
  perform(p, 'pause')
  Date.now.mock.mockImplementation(() => at('2026-01-05T16:00:00+01:00'))
  perform(p, 'pause')
  assert.equal(p.survival.foodElapsedMs, 2 * HOUR)
  assert.equal(nextRisk(p).foodDue, at('2026-01-06T14:00:00+01:00'))

  const e = create(start)
  performAt(e, 'setMode', 'extreme', 0, start)
  assert.match(perform(e, 'pause'), /no permite pausar/)
  assert.equal(e.paused, 0)
})

test('T11 & T19: guardería cubre plazos y Extremo limita a 4 h/día; clásico solo en Relajado', () => {
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  tick(p, start + 23 * HOUR)
  performAt(p, 'daycare', 4, 0, start + 23 * HOUR)
  tick(p, start + 27 * HOUR)
  assert.equal(p.survival.deathAt, 0)
  assert.equal(p.survival.foodElapsedMs, 0)
  assert.equal(p.survival.waterElapsedMs, 0)

  const e = create(start)
  performAt(e, 'setMode', 'extreme', 0, start)
  assert.match(performAt(e, 'daycare', 12, 0, start), /hasta 4 h/)
  assert.match(performAt(e, 'daycare', 4, 0, start), /guardería durante 4 h/)
  tick(e, start + 5 * HOUR)
  assert.match(performAt(e, 'daycare', 4, 0, start + 5 * HOUR), /una vez al día/)

  // Extreme dies overnight at 02:00 without water even while asleep.
  const ex = create(at('2026-01-05T10:00:00+01:00'))
  performAt(ex, 'setMode', 'extreme', 0, at('2026-01-05T10:00:00+01:00'))
  tick(ex, at('2026-01-06T02:00:00+01:00'))
  assert.equal(ex.survival.deathCause, 'thirst')
  assert.equal(ex.survival.deathAt, at('2026-01-06T02:00:00+01:00'))
  assert.equal(ex.away, false)
})

test('T13: cuenco automático consume raciones offline y no inventa agua vacío', () => {
  const start = at('2026-01-05T07:30:00+01:00')
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  p.skills.drink_solo.learned = true
  p.skills.drink_solo.enabled = true
  performAt(p, 'refillBowl', '', 0, start)
  assert.equal(p.survival.bowlServings, 2)
  tick(p, start + 23 * HOUR)
  assert.ok(p.survival.bowlServings < 2)
  assert.ok(p.survival.lastAutoDrinkAt > start)
  assert.equal(p.survival.deathAt, 0)
})

test('T17: caducidad de platos en la nevera impide consumir lote caducado', () => {
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  p.island.bag = [2, 2, 2]
  cook(p, 4)
  addFridgeBatch(p, 4, start)
  p.island.dishes[4] = 1
  p.survival.fridge = [{ dish: 4, cookedAt: start, expiresAt: start + 48 * HOUR }]
  const res = performAt(p, 'feed', 'dish4', 0, start + 49 * HOUR)
  assert.match(res, /caducado/)
  assert.equal(discardExpiredFridge(p, start + 49 * HOUR), 1)
  assert.equal(p.island.dishes[4], 0)
})

test('T20 & T21 & suspendDeaths: 2 años se detiene rápido y reloj atrás no resta tiempo', () => {
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  const t0 = performance.now()
  tick(p, start + 730 * DAY)
  assert.ok(performance.now() - t0 < 500)
  assert.equal(p.survival.deathAt, start + 24 * HOUR)
  assert.equal(p.survival.deathCause, 'both')

  const q = create(start)
  performAt(q, 'setMode', 'realistic', 0, start)
  tick(q, start + 5 * HOUR)
  tick(q, start + 3 * HOUR)
  assert.equal(q.survival.foodElapsedMs, 5 * HOUR)

  // Emergency death suspension freezes risk accumulation.
  suspendDeaths(q, true)
  tick(q, start + 40 * HOUR)
  assert.equal(q.survival.deathAt, 0)
})
