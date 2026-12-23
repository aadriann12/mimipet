import test from 'node:test'
import assert from 'node:assert/strict'
import { create, perform, tick, photograph, readSave, HOUR, MINUTE } from '../web/game.js'
import {
  bond,
  explore,
  tend,
  cook,
  drawStar,
  recipes,
  personality,
  nextStop,
  foundCount,
  ticket,
  weather,
} from '../web/island.js'

const now = Date.parse('2026-02-07T10:00+01:00')
const roundTrip = (p) => readSave(JSON.stringify(p))
test('una copia antigua importa la generación, fotos e inventario sin volver a dar premios', () => {
  const p = create(now)
  perform(p, 'pet')
  perform(p, 'buy', 'bow')
  photograph(p)
  p.name = 'Nube'
  p.generation = 3
  delete p.island
  p.owned = p.owned.filter((v) => !['tank', 'plant'].includes(v))
  for (const k of ['decor', 'buddy', 'display']) delete p.photos[0][k]
  const q = roundTrip(p)
  assert.equal(q.name, 'Nube')
  assert.equal(q.hat, 'bow')
  assert.equal(q.generation, 3)
  assert.equal(q.photos[0].buddy, -1)
  assert.equal(q.coins, p.coins)
  assert.equal(q.island.decor, 'plant')
  assert.deepEqual(roundTrip(q), q)
})

test('nueve relatos distintos, tres compañeros, continuidad y premios por personalidad', () => {
  const p = create(now),
    s = p.island
  const seen = new Set()
  for (let i = 0; i < 3; i++) {
    const first = nextStop(s, i)[0]
    for (let j = 0; j < 3; j++) {
      const prev = p.coins
      const result = explore(p, i, 0, now)
      assert.equal(result.first, j === 0)
      assert.equal(p.coins - prev, result.reward)
      if (!j) assert.equal(s.buddy, i)
      seen.add(result.story[0])
    }
    assert.equal(nextStop(s, i)[0], first)
  }
  assert.equal(foundCount(s), 9)
  assert.equal(seen.size, 9)
  assert.equal(bond(p), 9)
  assert.equal(
    s.traits.reduce((n, k) => n + k),
    9,
  )
  assert.equal(p.energy, 70 - 9 * ticket(now))
  assert.deepEqual(roundTrip(p), p)
})

test('la personalidad aporta extras en paseos, juegos o mimos', () => {
  const p = create(now)
  explore(p, 0, 1, now)
  assert.equal(personality(p.island), 'Curioso')
  assert.equal(explore(p, 0, 0, now).reward, 10)
  const q = create(now)
  explore(q, 1, 0, now)
  assert.equal(personality(q.island), 'Ingenioso')
  const before = q.coins
  perform(q, 'game', 3, 5)
  assert.equal(q.coins - before, 21)
  const h = create(now)
  explore(h, 2, 0, now)
  h.fun = 50
  perform(h, 'pet')
  assert.equal(h.fun, 60)
})

test('pausa, huevo y siesta bloquean las actividades que consumen recursos', () => {
  for (const patch of [{ paused: now }, { egg: 1 }, { sleep: true }, { away: true }]) {
    const p = Object.assign(create(now), patch)
    const before = structuredClone(p)
    assert.equal(explore(p, 0, 0, now), null)
    assert.equal(tend(p, 0, 'sow', 0, now), '')
    assert.equal(cook(p, 1), false)
    assert.deepEqual(p, before)
  }
  const p = create(now)
  p.energy = 1
  assert.equal(explore(p, 0, 0, now), null)
  p.energy = 80
  p.ill = true
  assert.equal(explore(p, 0, 1, now), null)
})

test('el clima modifica cosechas y gasto de energía. Solo se puede regar y recoger una vez', () => {
  const slots = [now, now + 30 * MINUTE, now + HOUR]
  const wet = slots.find((t) => weather(t) === 1)
  const sunny = slots.find((t) => weather(t) === 0)
  assert.equal(ticket(slots.find((t) => weather(t) === 2)), 2)
  assert.equal(ticket(wet), 4)
  const p = create(now)
  tend(p, 0, 'sow', 0, wet)
  tend(p, 1, 'sow', 0, sunny)
  const [rain, dry] = p.island.plots
  assert.equal(rain.ready - wet, 15000)
  assert.equal(dry.ready - sunny, 30000)
  tend(p, 0, 'water', 0, wet + 5000)
  assert.equal(rain.ready - wet, 10000)
  assert.equal(tend(p, 0, 'water', 0, wet + 5001), '')
  assert.equal(tend(p, 0, 'pick', 0, wet + 9999), '')
  assert.ok(tend(p, 0, 'pick', 0, wet + 10000))
  assert.equal(tend(p, 0, 'pick', 0, wet + 10001), '')
  assert.equal(p.island.bag[0], 4)
  assert.deepEqual(roundTrip(p), p)
})

test('la pausa desplaza el reloj del huerto sin completar cultivos', (t) => {
  t.mock.method(Date, 'now', () => now)
  const p = create(now)
  tend(p, 0, 'sow', 0, now)
  const end = p.island.plots[0].ready
  perform(p, 'pause')
  Date.now.mock.mockImplementation(() => now + HOUR)
  perform(p, 'pause')
  assert.equal(p.island.plots[0].ready, end + HOUR)
  assert.equal(p.island.plots[0].start, now + HOUR)
})

test('seis recetas, gasto único, sin perder ingredientes al fallar, sin servir con la barriga llena', () => {
  const p = create(now),
    s = p.island
  s.bag = [4, 4, 4]
  for (const [i, r] of recipes.entries()) {
    assert.ok(cook(p, i))
    assert.equal(s.dishes[i], 1)
    p.food = 100
    perform(p, 'feed', 'dish' + i)
    assert.equal(s.dishes[i], 1)
    p.food = 10
    p.energy = 0
    perform(p, 'feed', 'dish' + i)
    assert.equal(p.energy, r.energy)
    assert.equal(p.food, 10 + r.food)
    perform(p, 'feed', 'dish' + i)
    assert.equal(p.food, 10 + r.food)
  }
  assert.deepEqual(s.bag, [0, 0, 0])
  assert.equal(s.cooked.length, 6)
  s.bag[0] = 1
  assert.equal(cook(p, 0), false)
  assert.equal(s.bag[0], 1)
  assert.deepEqual(p.tasted, [])
  assert.deepEqual(roundTrip(p), p)
})

test('los sueños se cobran al despertar y cada constelación solo da monedas una vez', () => {
  const p = create(now)
  p.energy = 35
  assert.ok(!drawStar(p, 0))
  for (let i = 0; i < 2; i++) {
    perform(p, 'sleep')
    assert.ok(drawStar(p, 1))
    assert.ok(!drawStar(p, 0))
    perform(p, 'sleep')
  }
  assert.equal(p.energy, 55)
  assert.equal(p.coins, 130)
  perform(p, 'sleep')
  drawStar(p, 2)
  tick(p, now + 2 * HOUR)
  assert.ok(!p.sleep)
  assert.equal(p.island.dream, -1)
})

test('los trucos se desbloquean por vínculo y no se duplican', () => {
  const p = create(now)
  perform(p, 'lesson', 2)
  assert.deepEqual(p.island.lessons, [])
  perform(p, 'lesson', 0)
  perform(p, 'lesson', 0)
  assert.equal(bond(p), 2)
  p.care = 10
  perform(p, 'lesson', 2)
  assert.deepEqual(p.island.lessons, [0, 2])
})

test('la familia conserva retratos, insignia, nana, peces y colecciones durante doce generaciones', () => {
  let p = create(now)
  p.island.badge = '2'.repeat(81)
  p.island.tune = '021730'
  p.island.catch = [1, 4]
  p.island.display = 4
  perform(p, 'buy', 'tank')
  p.name = 'Chispa'
  p.island.lessons.push(0)
  for (let i = 1; i <= 13; i++) {
    p = roundTrip(create(now + i * HOUR, p))
    for (let j = 0; j < 3; j++) perform(p, 'pet')
  }
  const s = p.island
  assert.equal(s.family.length, 12)
  assert.equal(s.family[0].generation, 13)
  assert.equal(s.family.at(-1).generation, 2)
  assert.equal(s.family[0].name, 'Chispa')
  assert.equal(s.badge.length, 81)
  assert.equal(s.tune, '021730')
  assert.equal(s.display, 4)
  assert.equal(s.decor, 'tank')
  assert.deepEqual(s.lessons, [])
})

test('se rechazan importaciones incompletas o inconsistentes', () => {
  for (const patch of [
    { tune: '012x' },
    { plots: [null] },
    { plots: [{ ready: 0, start: 3 }, null, null] },
    { decor: 'tank' },
    { buddy: 2 },
    { catch: [99] },
    { bag: [2, 1, -1] },
    { badge: '999' },
    { family: [null] },
  ]) {
    const p = create(now)
    Object.assign(p.island, patch)
    assert.throws(() => roundTrip(p))
  }
})
