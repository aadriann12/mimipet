import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, performAt, readSave, DAY, HOUR } from '../web/game.js'
import { finishLife, plantTree, treeStage, buildInheritance } from '../web/memorial.js'
import { canAct } from '../web/survival.js'

const start = Date.parse('2026-01-05T10:00:00+01:00')

test('criterio F: 30 días de ausencia, 10 reaperturas, un solo memorial y bloqueo terminal', () => {
  const p = create(start)
  p.name = 'Nube'
  performAt(p, 'buy', 'bow', 0, start)
  performAt(p, 'setMode', 'realistic', 0, start)
  tick(p, start + 30 * DAY)
  const deathAt = p.survival.deathAt
  assert.ok(deathAt > 0)
  for (let i = 0; i < 10; i++) {
    tick(p, start + (31 + i) * DAY)
    finishLife(p, { at: start + 40 * DAY, cause: 'hunger' })
  }
  assert.equal(p.memorials.length, 1)
  assert.equal(p.survival.deathAt, deathAt)
  assert.equal(p.last, deathAt)
  assert.equal(p.away, false)

  // Care actions are blocked after death; memorial/garden/new allowed.
  assert.equal(canAct(p, 'feed').ok, false)
  assert.equal(canAct(p, 'drink').ok, false)
  assert.equal(canAct(p, 'heal').ok, false)
  assert.equal(canAct(p, 'garden').ok, true)
  assert.equal(canAct(p, 'new').ok, true)

  // Memorial tree grows across civil days.
  assert.ok(plantTree(p, p.memorials[0].id, deathAt))
  assert.equal(plantTree(p, p.memorials[0].id, deathAt + DAY), false)
  assert.equal(treeStage(p.memorials[0].plantedAt, deathAt), 0)
  assert.equal(treeStage(p.memorials[0].plantedAt, deathAt + 35 * DAY), 4)

  // Next generation inherits ONE owned cosmetic trait, resets survival to relaxed & clean.
  const inh = buildInheritance(p)
  assert.equal(inh.hat, 'bow')
  const next = create(deathAt + HOUR, p)
  assert.equal(next.survival.mode, 'relaxed')
  assert.equal(next.survival.deathAt, 0)
  assert.equal(next.hat, 'bow')
  assert.equal(next.memorials.length, 1)
  assert.equal(next.egg, 3)
  assert.deepEqual(readSave(JSON.stringify(next)), next)
})
