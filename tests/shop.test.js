import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, perform, readSave, photograph } from '../web/game.js'
import { additions, extraTypes, wardrobe, sections, tryOn, equipped } from '../web/catalog.js'

test('50 artículos nuevos en 10 categorías accesibles y cinco diseños distintos en cada una', () => {
  const products = Object.values(additions)
  assert.equal(products.length, 50)
  assert.equal(new Set(products.map((item) => item.name)).size, 50)
  assert.equal(extraTypes.length, 10)
  assert.equal(Object.keys(wardrobe).length, 62)
  for (const section of Object.values(sections)) {
    assert.equal(section.types.filter((type) => extraTypes.includes(type)).length, 5)
  }
  for (const type of extraTypes) {
    assert.equal(products.filter((item) => item.type === type).length, 5)
  }
  assert.ok(products.every((item) => item.description && Number.isInteger(item.price) && item.price > 0))
})

test('probar es gratis, comprar descuenta una sola vez y cada ranura es independiente', () => {
  const p = create()
  for (const [id, item] of Object.entries(additions)) {
    p.coins = item.price - 1
    const saved = structuredClone(p)
    const preview = tryOn(p, id)
    assert.equal(equipped(preview, item.type), id)
    assert.deepEqual(p, saved)
    assert.match(perform(p, 'buy', id), /faltan monedas/)
    assert.deepEqual(p, saved)
    const badges = p.badges.length
    p.coins = item.price
    perform(p, 'buy', id)
    assert.equal(p.coins, 10 * (p.badges.length - badges))
    assert.deepEqual(p.style, preview.style)
    assert.ok(p.owned.includes(id))
    perform(p, 'remove', id)
    assert.equal(equipped(p, item.type), '')
    p.coins = 0
    perform(p, 'buy', id)
    assert.equal(p.coins, 0)
    assert.equal(equipped(p, item.type), id)
    assert.equal(p.owned.filter((v) => v === id).length, 1)
  }
})
test('la colección de 62, las fotos y los retratos sobreviven al guardado y al cambio de generación', () => {
  const p = create()
  p.coins = 10000
  for (const id of Object.keys(wardrobe)) if (!p.owned.includes(id)) perform(p, 'buy', id)
  assert.equal(p.owned.length, 62)
  photograph(p)
  perform(p, 'buy', 'butterfly')
  const restored = readSave(JSON.stringify(p))
  assert.deepEqual(restored, p)
  assert.equal(restored.photos[0].style.wings, 'phoenix')
  assert.equal(restored.style.wings, 'butterfly')
  const next = create(Date.now(), restored)
  assert.deepEqual(next.owned, p.owned)
  assert.deepEqual(next.style, p.style)
  next.style.wings = ''
  assert.equal(next.island.family[0].style.wings, 'butterfly')
  assert.deepEqual(readSave(JSON.stringify(next)), next)
  next.style.eyes = 'panda'
  assert.throws(() => readSave(JSON.stringify(next)))
})
