import { create, readSave, FutureVersionError } from './game.js'
import { MAX_SAVE_BYTES, DAY } from './survival.js'

export const PRIMARY_KEY = 'mimipet.v1'
export const BACKUP_KEY = 'mimipet.v1.bak'
export const PRE_MIGRATION_KEY = 'mimipet.v1.pre'
export const DEAD_LEDGER_KEY = 'mimipet.v1.dead'
export { MAX_SAVE_BYTES }

const encoder = new TextEncoder()
export const byteLength = (str) => encoder.encode(String(str || '')).byteLength

function defaultStore() {
  return typeof localStorage !== 'undefined' ? localStorage : null
}

export function readDeadLedger(store = defaultStore()) {
  try {
    const raw = store?.getItem(DEAD_LEDGER_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function markDeadInLedger(store, genId, deathAt, cause) {
  if (!store || !genId || !deathAt) return
  const ledger = readDeadLedger(store)
  ledger[genId] = { deathAt, cause }
  store.setItem(DEAD_LEDGER_KEY, JSON.stringify(ledger))
}

export function isDeadInLedger(store, genId) {
  const ledger = readDeadLedger(store)
  return genId ? ledger[genId] || null : null
}

export function load(store = defaultStore()) {
  let primaryRaw = null
  try {
    primaryRaw = store?.getItem(PRIMARY_KEY) ?? null
  } catch {
    return { pet: create(), raw: '', storageError: true, recovered: false, futureVersion: false }
  }

  if (!primaryRaw) {
    return { pet: create(), raw: '', storageError: false, recovered: false, futureVersion: false }
  }

  // Try primary first; preserve corrupt data untouched and never overwrite healthy backup.
  try {
    const parsed = JSON.parse(primaryRaw)
    const hadSurvival = Boolean(parsed && typeof parsed === 'object' && Object.hasOwn(parsed, 'survival'))
    const pet = readSave(primaryRaw)
    if (!hadSurvival) {
      try {
        if (!store.getItem(PRE_MIGRATION_KEY)) store.setItem(PRE_MIGRATION_KEY, primaryRaw)
      } catch {}
    }
    const deadEntry = isDeadInLedger(store, pet.genId)
    if (deadEntry && !pet.survival.deathAt) {
      pet.survival.deathAt = deadEntry.deathAt
      pet.survival.deathCause = deadEntry.cause
    }
    return { pet, raw: primaryRaw, storageError: false, recovered: false, futureVersion: false }
  } catch (err) {
    if (err instanceof FutureVersionError) {
      return { pet: create(), raw: primaryRaw, storageError: true, recovered: false, futureVersion: true, error: err }
    }
    // Primary is corrupt: attempt backup without overwriting primary or backup.
    try {
      const bakRaw = store.getItem(BACKUP_KEY)
      if (bakRaw) {
        const pet = readSave(bakRaw)
        const deadEntry = isDeadInLedger(store, pet.genId)
        if (deadEntry && !pet.survival.deathAt) {
          pet.survival.deathAt = deadEntry.deathAt
          pet.survival.deathCause = deadEntry.cause
        }
        return { pet, raw: bakRaw, storageError: false, recovered: true, futureVersion: false }
      }
    } catch {}
    return { pet: create(), raw: primaryRaw, storageError: true, recovered: false, futureVersion: false }
  }
}

export function save(store = defaultStore(), pet, prevValidRaw = '') {
  if (!store || !pet) return { ok: false, raw: '', error: Error('Sin almacenamiento') }
  try {
    const candidate = JSON.stringify(pet)
    // Always validate before writing.
    readSave(candidate)
    if (byteLength(candidate) > MAX_SAVE_BYTES) throw Error('La partida supera el tamaño máximo permitido.')
    const current = store.getItem(PRIMARY_KEY)
    // Only rotate backup when previous primary is valid and differs from next state.
    if (current && current !== candidate) {
      try {
        readSave(current)
        store.setItem(BACKUP_KEY, current)
      } catch {
        // Never replace a healthy backup with a corrupt primary.
        if (prevValidRaw && prevValidRaw !== candidate) {
          try {
            readSave(prevValidRaw)
            store.setItem(BACKUP_KEY, prevValidRaw)
          } catch {}
        }
      }
    }
    store.setItem(PRIMARY_KEY, candidate)
    if (pet.survival?.deathAt > 0) {
      markDeadInLedger(store, pet.genId, pet.survival.deathAt, pet.survival.deathCause)
    }
    return { ok: true, raw: candidate, error: null }
  } catch (err) {
    return { ok: false, raw: '', error: err }
  }
}

export function restore(store = defaultStore(), raw) {
  if (byteLength(raw) > MAX_SAVE_BYTES) throw Error('El archivo supera el tamaño máximo permitido.')
  const pet = readSave(raw)
  const deadEntry = isDeadInLedger(store, pet.genId)
  if (deadEntry) {
    throw Error('No se puede reanimar una generación ya fallecida en este perfil.')
  }
  return pet
}

// Atomic read-modify-validate-write with optimistic revision check.
export function mutate(store, fn, channel = null) {
  const loaded = load(store)
  if (loaded.futureVersion) return { ok: false, error: Error('Versión futura detectada'), pet: loaded.pet }
  const working = structuredClone(loaded.pet)
  const prevRaw = loaded.raw
  const result = fn(working)
  working.rev = (loaded.pet.rev || 0) + 1
  const written = save(store, working, prevRaw)
  if (!written.ok) return { ok: false, error: written.error, pet: loaded.pet }
  channel?.postMessage?.({ type: 'save', rev: working.rev, genId: working.genId })
  return { ok: true, pet: working, raw: written.raw, result }
}

export function checkClockAnomaly(lastAccepted, now, serverNow = null) {
  if (now < lastAccepted) {
    return { anomaly: true, kind: 'backwards', deltaMs: now - lastAccepted }
  }
  if (serverNow != null && Math.abs(now - serverNow) > DAY) {
    return { anomaly: true, kind: 'server_mismatch', deltaMs: now - serverNow }
  }
  return { anomaly: false, kind: '', deltaMs: 0 }
}

// Optional cloud backup/sync contract (disabled by default; tested with simulated backend).
export function createCloudAdapter(backend) {
  return {
    async read({ accountId }) {
      if (!accountId) throw Error('Cuenta requerida')
      return backend.read(accountId)
    },
    async write({ accountId, deviceId, expectedRev, pet, actionId = '' }) {
      if (!accountId) throw Error('Cuenta requerida')
      const raw = JSON.stringify(pet)
      readSave(raw)
      if (byteLength(raw) > MAX_SAVE_BYTES) throw Error('Tamaño excedido')
      const existing = await backend.read(accountId)
      if (existing?.deadGenerations?.[pet.genId] && !pet.survival.deathAt) {
        throw Error('Generación ya fallecida en la nube')
      }
      if (actionId && existing?.seenActions?.includes(actionId)) {
        return { ok: true, duplicate: true, rev: existing.rev }
      }
      if (existing && existing.rev !== expectedRev) {
        return { ok: false, conflict: true, remote: existing }
      }
      const nextRev = (existing?.rev || 0) + 1
      const deadGenerations = { ...(existing?.deadGenerations || {}) }
      if (pet.survival?.deathAt > 0) {
        deadGenerations[pet.genId] = { deathAt: pet.survival.deathAt, cause: pet.survival.deathCause }
      }
      const seenActions = actionId
        ? [actionId, ...(existing?.seenActions || [])].slice(0, 60)
        : existing?.seenActions || []
      await backend.write(accountId, {
        rev: nextRev,
        updatedAt: Date.now(),
        deviceId: String(deviceId || 'unknown').slice(0, 40),
        data: raw,
        deadGenerations,
        seenActions,
      })
      return { ok: true, duplicate: false, rev: nextRev }
    },
    async remove({ accountId }) {
      if (!accountId) throw Error('Cuenta requerida')
      await backend.remove(accountId)
      return { ok: true }
    },
  }
}
