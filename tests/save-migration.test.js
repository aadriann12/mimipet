import test from 'node:test'
import assert from 'node:assert/strict'
import { create, readSave, performAt, FutureVersionError, HOUR } from '../web/game.js'
import {
  PRIMARY_KEY,
  BACKUP_KEY,
  PRE_MIGRATION_KEY,
  DEAD_LEDGER_KEY,
  MAX_SAVE_BYTES,
  load,
  save,
  restore,
  mutate,
  byteLength,
  checkClockAnomaly,
  createCloudAdapter,
} from '../web/storage.js'
import { finishLife } from '../web/memorial.js'

function memStore() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => map,
  }
}

const at = (iso) => Date.parse(iso)

test('T01: migrar JSON antiguo sin survival lo deja en Relajado sin muertes retroactivas', () => {
  const t = at('2026-01-05T10:00:00+01:00')
  const old = JSON.parse(JSON.stringify(create(t)))
  old.last = t + 30 * 24 * HOUR
  delete old.survival
  delete old.emotions
  delete old.medical
  delete old.skills
  delete old.story
  delete old.memorials
  delete old.memorialArchive
  delete old.genId
  delete old.rev
  delete old.caregiver
  const store = memStore()
  store.setItem(PRIMARY_KEY, JSON.stringify(old))
  const res = load(store)
  assert.equal(res.pet.survival.mode, 'relaxed')
  assert.equal(res.pet.survival.deathAt, 0)
  assert.ok(store.getItem(PRE_MIGRATION_KEY))
  assert.throws(() => readSave(JSON.stringify({ ...old, survival: { schema: 99 } })), FutureVersionError)
})

test('T14: corrupción de principal recupera respaldo sano y versión futura no sobrescribe', () => {
  const store = memStore()
  const p = create(at('2026-01-05T10:00:00+01:00'))
  assert.ok(save(store, p).ok)
  p.coins = 500
  assert.ok(save(store, p).ok)
  assert.ok(store.getItem(BACKUP_KEY))
  store.setItem(PRIMARY_KEY, '{corrupt json')
  const recovered = load(store)
  assert.equal(recovered.recovered, true)
  assert.equal(recovered.storageError, false)
  // Healthy backup must remain intact.
  assert.ok(store.getItem(BACKUP_KEY))

  store.setItem(PRIMARY_KEY, JSON.stringify({ version: 2 }))
  const future = load(store)
  assert.equal(future.futureVersion, true)
  assert.equal(future.storageError, true)
})

test('T15: dos mutaciones concurrentes serializan revisión y muerte bloquea resurrección', () => {
  const store = memStore()
  const start = at('2026-01-05T10:00:00+01:00')
  const p = create(start)
  p.food = 30
  p.island.dishes[0] = 1
  save(store, p)
  const snapshotBefore = store.getItem(PRIMARY_KEY)

  const m1 = mutate(store, (draft) => performAt(draft, 'feed', 'dish0', 0, start))
  const m2 = mutate(store, (draft) => performAt(draft, 'feed', 'dish0', 0, start))
  assert.ok(m1.ok)
  assert.equal(m1.pet.island.dishes[0], 0)
  assert.equal(m2.pet.island.dishes[0], 0)
  assert.match(m2.result, /No queda/)

  // Confirmed death recorded in dead-gen ledger prevents restoring an earlier copy.
  const dead = structuredClone(m1.pet)
  dead.survival.mode = 'realistic'
  finishLife(dead, { at: start + 24 * HOUR, cause: 'both' })
  save(store, dead)
  assert.ok(store.getItem(DEAD_LEDGER_KEY))
  assert.throws(() => restore(store, snapshotBefore), /reanimar/)
})

test('T18: tamaño UTF-8 máximo con nombres acentuados ida y vuelta', () => {
  const p = create(at('2026-01-05T10:00:00+01:00'))
  p.name = 'MochíÁÉÍÓÚñ'
  p.caregiver = 'AdriánÑ'
  const raw = JSON.stringify(p)
  assert.ok(byteLength(raw) < MAX_SAVE_BYTES)
  const restored = readSave(raw)
  assert.equal(restored.name, 'MochíÁÉÍÓÚñ')
  assert.equal(restored.caregiver, 'AdriánÑ')
  assert.deepEqual(readSave(JSON.stringify(restored)), restored)

  const clockBack = checkClockAnomaly(10000, 5000)
  assert.equal(clockBack.anomaly, true)
  assert.equal(clockBack.kind, 'backwards')
})

test('contrato de respaldo en nube opcional (adaptador simulado)', async () => {
  const db = new Map()
  const backend = {
    read: async (id) => db.get(id) || null,
    write: async (id, record) => db.set(id, record),
    remove: async (id) => db.delete(id),
  }
  const cloud = createCloudAdapter(backend)
  const p = create(at('2026-01-05T10:00:00+01:00'))
  const w1 = await cloud.write({ accountId: 'u1', deviceId: 'd1', expectedRev: 0, pet: p, actionId: 'a1' })
  assert.equal(w1.ok, true)
  assert.equal(w1.rev, 1)

  // Duplicate actionId is idempotent.
  const dup = await cloud.write({ accountId: 'u1', deviceId: 'd1', expectedRev: 0, pet: p, actionId: 'a1' })
  assert.equal(dup.duplicate, true)

  // Stale revision conflict rejected.
  const conflict = await cloud.write({ accountId: 'u1', deviceId: 'd2', expectedRev: 0, pet: p })
  assert.equal(conflict.conflict, true)

  // Account isolation.
  assert.equal(await cloud.read({ accountId: 'u2' }), null)

  // Delete.
  await cloud.remove({ accountId: 'u1' })
  assert.equal(await cloud.read({ accountId: 'u1' }), null)
})
