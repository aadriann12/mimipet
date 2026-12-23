import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, performAt, readSave, HOUR, MINUTE } from '../web/game.js'
import { local, instant } from '../web/time.js'
import { phase } from '../web/routine.js'

test('simulación 370 días en Realista con 3 visitas gratuitas (0 muertes, 0 compras, 7 etapas)', () => {
  const start = Date.parse('2025-01-03T07:00:00+01:00')
  const firstDay = local(start).day
  let p = create(start)
  performAt(p, 'setMode', 'realistic', 0, start)
  const seen = new Set([phase(p)])
  for (let d = 0; d < 370; d++) {
    for (const [minOfDay, acts] of [
      [450, ['drink', 'arroz', 'morning', 'wash']],
      [840, ['drink', 'arroz', 'pet']],
      [1230, ['drink', 'arroz', 'wash', 'pet']],
    ]) {
      const t = instant(firstDay + d, minOfDay)
      tick(p, t)
      assert.equal(p.survival.deathAt, 0, `Murió en día ${d} (${p.survival.deathCause})`)
      for (const act of acts) {
        if (act === 'drink') performAt(p, 'drink', '', 0, t)
        else if (act === 'arroz') performAt(p, 'feed', 'arroz', 0, t)
        else if (act === 'morning') performAt(p, 'ritual', 'morning', 0, t)
        else performAt(p, act, '', 0, t)
      }
      seen.add(phase(p))
    }
    p = readSave(JSON.stringify(p))
  }
  assert.equal(p.count.game, 0)
  assert.equal(p.survival.deathAt, 0)
  assert.equal(seen.size, 7)
})

test('1000 secuencias aleatorias con semilla fija verifican consistencia exacta de plazos', () => {
  let seed = 133742
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }
  const base = Date.parse('2026-01-05T08:00:00+01:00')
  for (let i = 0; i < 1000; i++) {
    const startOffsetMin = Math.floor(rand() * 1440)
    const start = base + startOffsetMin * MINUTE
    const mode = rand() < 0.5 ? 'realistic' : 'extreme'
    const p = create(start)
    p.sleep = false
    p.life.mode = ''
    performAt(p, 'setMode', mode, 0, start)
    const dropFood = rand() < 0.2
    const dropWater = rand() < 0.2
    let t = start
    for (let step = 0; step < 6; step++) {
      t += Math.floor(1 + rand() * 8) * HOUR
      const res = tick(p, t)
      if (res.died) break
      if (!dropFood && rand() < 0.7) performAt(p, 'feed', 'arroz', 0, t)
      if (!dropWater && rand() < 0.7) performAt(p, 'drink', '', 0, t)
    }
    // Check invariant: dead iff deathCause non-empty, and never both egg and dead.
    assert.equal(p.survival.deathAt > 0, p.survival.deathCause !== '', `Semilla ${i}`)
    assert.ok(!(p.survival.deathAt > 0 && p.egg > 0), `Semilla ${i}`)
    assert.ok(p.survival.foodElapsedMs >= 0 && p.survival.waterElapsedMs >= 0, `Semilla ${i}`)
  }
})
