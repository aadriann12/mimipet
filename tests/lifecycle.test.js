import test from 'node:test'
import assert from 'node:assert/strict'
import { create, perform, tick, readSave, age, MINUTE, HOUR, DAY } from '../web/game.js'

const start = Date.parse('2025-06-12T10:00:00+02:00')

test('un día sin abrir equivale a avances minuto a minuto', () => {
  const a = create(start),
    b = create(start)
  tick(a, start + DAY)
  for (let m = 1; m <= 1440; m++) tick(b, start + m * MINUTE)
  assert.deepEqual(a, b)
})
test('conserva los segundos sobrantes y nunca retrocede el reloj', () => {
  const p = create(start)
  tick(p, start + 59000)
  assert.equal(p.last, start)
  tick(p, start + 66000)
  assert.equal(p.last, start + MINUTE)
  tick(p, start - 1000)
  assert.equal(p.last, start + MINUTE)
})
test('ausencias largas, recuperación y modo clásico', () => {
  const p = create(start)
  tick(p, start + 30 * DAY)
  assert.equal(p.health, 10)
  assert.ok(p.ill)
  assert.ok(!p.away)
  if (p.sleep) perform(p, 'sleep')
  perform(p, 'heal')
  assert.equal(p.health, 100)
  assert.ok(!p.ill)
  const c = create(start)
  c.classic = true
  tick(c, start + 30 * DAY)
  assert.ok(c.away)
  perform(c, 'rescue')
  assert.ok(!c.away)
  assert.ok(!c.ill)
  assert.ok(c.health > 0)
})
test('no cobra una comida que no se puede tomar', () => {
  const p = create(start)
  perform(p, 'feed', 'arroz')
  assert.equal(p.food, 100)
  perform(p, 'feed', 'sopa')
  assert.equal(p.coins, 120)
  assert.equal(p.count.feed, 1)
})
test('una compra es permanente y no se permiten saldos negativos', () => {
  const p = create(start)
  perform(p, 'buy', 'crown')
  assert.equal(p.coins, 120)
  assert.equal(p.hat, 'none')
  perform(p, 'buy', 'bow')
  const n = p.coins
  perform(p, 'buy', 'none')
  perform(p, 'buy', 'bow')
  assert.equal(p.coins, n)
  assert.equal(p.hat, 'bow')
  const g = create(start + MINUTE, p)
  assert.ok(g.owned.includes('bow'))
  assert.equal(g.generation, 2)
  for (let i = 0; i < 3; i++) perform(g, 'pet')
  assert.equal(g.egg, 0)
  assert.equal(g.count.pet, 0)
})
test('el descanso repone energía y bloquea los juegos y la comida', () => {
  const p = create(start)
  perform(p, 'sleep')
  tick(p, start + 30 * MINUTE)
  assert.ok(p.sleep)
  assert.ok(p.energy > 70)
  perform(p, 'game', 0, 10)
  perform(p, 'feed', 'apple')
  assert.equal(p.count.game + p.count.feed, 0)
  tick(p, start + HOUR)
  assert.ok(!p.sleep)
  assert.ok(p.energy > 98)
})
test('evoluciona solo si tiene edad, cuidados y necesidades atendidas', () => {
  const p = create(start)
  perform(p, 'pet')
  perform(p, 'pet')
  assert.equal(p.count.pet, 1)
  perform(p, 'wash')
  perform(p, 'feed', 'apple')
  assert.equal(p.stage, 0)
  tick(p, start + 10 * MINUTE)
  assert.equal(p.stage, 0)
  p.care = 12
  p.last = start + 7 * DAY - MINUTE
  tick(p, start + 7 * DAY)
  assert.equal(p.stage, 1)
  for (const form of ['mimo', 'juego', 'jardin']) {
    const q = create(start)
    q.stage = 2
    q.care = 90
    q.last = start + 90 * DAY
    q.food = 15
    q.count[{ mimo: 'pet', juego: 'game', jardin: 'teach' }[form]] = 9
    perform(q, 'feed', 'arroz')
    assert.equal(q.stage, 3)
    assert.equal(q.form, form)
    assert.ok(q.found.includes(form))
  }
})
test('retos diarios, cobro único y racha', () => {
  const p = create(start)
  perform(p, 'feed', 'apple')
  perform(p, 'pet')
  perform(p, 'game', 1, 6)
  const n = p.coins
  perform(p, 'reward')
  perform(p, 'reward')
  assert.equal(p.coins, n + 20)
  tick(p, start + DAY)
  assert.equal(p.streak, 2)
  assert.equal(p.tasks.length, 0)
  assert.ok(!p.paid)
})
test('pausa congela la edad y los indicadores', () => {
  const p = create(start)
  perform(p, 'pause')
  tick(p, start + DAY)
  perform(p, 'feed', 'apple')
  assert.equal(age(p), 0)
  assert.equal(p.food, 80)
  perform(p, 'pause')
  assert.equal(age(p), 0)
})
test('valida la importación y conserva récords, inventario y progreso', () => {
  const p = create(start)
  perform(p, 'buy', 'cap')
  perform(p, 'game', 0, 10)
  const json = JSON.stringify(p)
  assert.deepEqual(readSave(json), p)
  for (const patch of [
    { stage: 9 },
    { hat: 'crown' },
    { last: -1 },
    { food: Infinity },
    { diary: [{}] },
    { records: [10, 'x', 9] },
    { owned: ['none', 'casa', 'x'] },
    { name: '' },
    { shell: 'desconocido' },
  ]) {
    assert.throws(() => readSave(JSON.stringify({ ...p, ...patch })))
  }
})

test('el álbum persiste entre generaciones y guarda doce fotos como máximo', async () => {
  const { photograph } = await import('../web/game.js')
  const p = create(start)
  for (let i = 0; i < 15; i++) {
    p.name = 'Mochi' + i
    photograph(p)
  }
  const q = readSave(JSON.stringify(create(start + MINUTE, p)))
  assert.equal(q.photos.length, 12)
  assert.equal(q.photos[0].name, 'Mochi14')
  assert.equal(q.photos[11].name, 'Mochi3')
  assert.equal(q.photos[0].generation, 1)
  assert.equal(photograph(q), false)
})
