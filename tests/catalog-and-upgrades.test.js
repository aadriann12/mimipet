import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  create,
  perform,
  tick,
  photograph,
  deletePhoto,
  captionPhoto,
  readSave,
  HOUR,
  MINUTE,
} from '../web/game.js'
import { sections, categories, wardrobe, validStyle, equipItem, tryOn } from '../web/catalog.js'
import { tend, dailyOrder, canDeliverOrder, deliverOrder } from '../web/island.js'
import { encodeVisit, decodeVisit } from '../web/visit.js'

const baseTime = Date.parse('2026-03-10T10:00+01:00')
const roundTrip = (p) => readSave(JSON.stringify(p))

test('catálogo completo: compra, equipamiento, probador sin mutar y quitar (incluso dormido)', () => {
  assert.ok(Object.keys(categories).length === 13)
  assert.equal(sections.pet.types.length + sections.home.types.length, 13)
  const p = create(baseTime)
  p.coins = 500
  const preview = tryOn(p, 'butterfly')
  assert.equal(preview.style.wings, 'butterfly')
  assert.equal(p.style.wings, '')

  perform(p, 'buy', 'butterfly')
  assert.equal(p.style.wings, 'butterfly')
  assert.ok(p.owned.includes('butterfly'))
  // Achievement 5 ('Con estilo') now counts any pet style item.
  assert.ok(p.badges.includes(5))

  perform(p, 'buy', 'round')
  perform(p, 'buy', 'bandana')
  perform(p, 'buy', 'bow')
  perform(p, 'buy', 'bubbles')
  assert.ok(p.badges.includes(16))

  // Remove works while sleeping too.
  perform(p, 'sleep')
  assert.ok(p.sleep)
  assert.ok(perform(p, 'remove', 'butterfly').includes('Guardado'))
  assert.equal(p.style.wings, '')
  assert.ok(perform(p, 'remove', 'bow').includes('Guardado'))
  assert.equal(p.hat, 'none')
  assert.equal(perform(p, 'remove', 'none'), '')
  assert.deepEqual(roundTrip(p), p)
})

test('readSave migra partidas sin campos nuevos y rechaza estilos o volumen inválidos', () => {
  const p = create(baseTime)
  photograph(p)
  const raw = JSON.parse(JSON.stringify(p))
  delete raw.style
  delete raw.volume
  delete raw.notify
  delete raw.island.orderDay
  delete raw.island.orders
  delete raw.island.guests
  delete raw.photos[0].caption
  const migrated = readSave(JSON.stringify(raw))
  assert.equal(migrated.volume, 70)
  assert.equal(migrated.notify, false)
  assert.equal(migrated.island.orderDay, '')
  assert.equal(migrated.island.orders, 0)
  assert.equal(migrated.island.guests, 0)
  assert.equal(migrated.photos[0].caption, '')
  assert.ok(validStyle(migrated.style, migrated.owned))
  assert.deepEqual(roundTrip(migrated), migrated)

  const badVol = create(baseTime)
  badVol.volume = 120
  assert.throws(() => roundTrip(badVol))

  const unownedStyle = create(baseTime)
  unownedStyle.style.wings = 'phoenix'
  assert.throws(() => roundTrip(unownedStyle))

  const badPhotoCap = create(baseTime)
  photograph(badPhotoCap, 'a'.repeat(50))
  assert.equal(badPhotoCap.photos[0].caption.length, 40)
  badPhotoCap.photos[0].caption = 'x'.repeat(41)
  assert.throws(() => roundTrip(badPhotoCap))
})

test('ventajas pasivas de Pipo (+1 cosecha) y Lúa (+20 % sueño) y sueño nocturno tardío', () => {
  const p = create(baseTime)
  p.island.visits = [1, 0, 0]
  p.island.buddy = 0
  tend(p, 0, 'sow', 0, baseTime)
  const msg = tend(p, 0, 'pick', 0, baseTime + 2 * MINUTE)
  assert.ok(msg.includes('+3'))
  assert.equal(p.island.bag[0], 5)

  const a = create(baseTime)
  const b = create(baseTime)
  a.energy = b.energy = 20
  b.island.visits = [0, 0, 1]
  b.island.buddy = 2
  perform(a, 'sleep')
  perform(b, 'sleep')
  tick(a, baseTime + 30 * MINUTE)
  tick(b, baseTime + 30 * MINUTE)
  assert.ok(b.energy > a.energy)

  // At 01:00 Madrid time the pet is in its protected sleep period.
  const night = Date.parse('2026-03-10T01:00+01:00')
  const c = create(night)
  c.energy = 90
  tick(c, night)
  assert.ok(c.sleep)
  tick(c, night + 61 * MINUTE)
  assert.ok(c.sleep)
})

test('encargos diarios: cobro único por día y progreso del logro Buen vecino', () => {
  const p = create(baseTime)
  const order = dailyOrder(p.day)
  if (order.kind === 'dish') p.island.dishes[order.id] = 2
  else p.island.bag[order.id] = 5
  assert.ok(canDeliverOrder(p, p.day))
  const coinsBefore = p.coins
  const res = deliverOrder(p, p.day)
  assert.ok(res)
  assert.equal(p.coins, coinsBefore + order.reward)
  assert.equal(p.island.orders, 1)
  assert.equal(canDeliverOrder(p, p.day), false)
  assert.equal(deliverOrder(p, p.day), null)
  assert.deepEqual(roundTrip(p), p)
})

test('álbum: pies de foto y borrado individual', () => {
  const p = create(baseTime)
  photograph(p, 'Primer día')
  photograph(p, 'Segundo día')
  assert.equal(p.photos.length, 2)
  assert.equal(p.photos[0].caption, 'Segundo día')
  assert.ok(captionPhoto(p, 1, 'Recuerdo especial'))
  assert.equal(p.photos[1].caption, 'Recuerdo especial')
  assert.ok(deletePhoto(p, 0))
  assert.equal(p.photos.length, 1)
  assert.equal(p.photos[0].caption, 'Recuerdo especial')
  assert.equal(deletePhoto(p, 5), false)
})

test('códigos de visita sin servidor: codificar, URL #visit= y rechazar manipulación', () => {
  const p = create(baseTime)
  p.name = 'Nube'
  p.stage = 3
  p.form = 'mimo'
  p.hat = 'crown'
  p.style.wings = 'angel'
  p.style.eyes = 'starSpecs'
  const code = encodeVisit(p)
  assert.ok(code.startsWith('MP1-'))
  const decoded = decodeVisit('https://mimipet.vercel.app/#visit=' + code)
  assert.equal(decoded.name, 'Nube')
  assert.equal(decoded.stage, 3)
  assert.equal(decoded.form, 'mimo')
  assert.equal(decoded.hat, 'crown')
  assert.equal(decoded.style.wings, 'angel')
  assert.equal(decoded.style.eyes, 'starSpecs')
  assert.equal(equipItem({ ...p, island: { ...p.island }, style: { ...p.style } }, 'cap'), undefined)
  assert.ok(Object.hasOwn(wardrobe, 'phoenix'))

  assert.throws(() => decodeVisit(''))
  assert.throws(() => decodeVisit('MP1-invalid!!!'))
  const bad = 'MP1-' + Buffer.from(JSON.stringify({ v: 1, name: '', stage: 0, form: '', hat: 'none', style: {} })).toString('base64url')
  assert.throws(() => decodeVisit(bad))
})

test('integridad PWA: web/sw.js y dist/sw.js precachean todos los archivos de ejecución', () => {
  const listRuntime = (dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => path.posix.join(path.relative(dir, f.parentPath).split(path.sep).join('/'), f.name))
      .filter((rel) => rel !== 'sw.js' && !rel.endsWith('.txt'))
      .sort()

  const webSw = readFileSync('web/sw.js', 'utf8')
  for (const rel of listRuntime('web')) {
    assert.ok(webSw.includes(`'./${rel}'`), `Falta ./${rel} en web/sw.js`)
  }

  execFileSync('node', ['build.mjs'])
  const distSw = readFileSync('dist/sw.js', 'utf8')
  assert.match(distSw, /const CACHE = 'mimipet-[a-f0-9]{16}'/)
  for (const rel of listRuntime('dist')) {
    assert.ok(distSw.includes(`'./${rel}'`) || distSw.includes(`"./${rel}"`), `Falta ./${rel} en dist/sw.js`)
  }
})
