import { local } from './time.js'
import { DEATH_CAUSES } from './survival.js'
import { wardrobe } from './catalog.js'

const MAX_FULL_MEMORIALS = 12

export function treeStage(plantedAt, now) {
  if (!plantedAt || plantedAt <= 0) return -1
  const days = Math.max(0, local(now).day - local(plantedAt).day)
  if (days >= 30) return 4
  if (days >= 14) return 3
  if (days >= 7) return 2
  if (days >= 2) return 1
  return 0
}

export function finishLife(p, { at, cause }) {
  const s = p.survival
  if (!s) return null
  if (!['hunger', 'thirst', 'both'].includes(cause)) throw Error('Causa no válida')
  if (!Array.isArray(p.memorials)) p.memorials = []
  if (!Array.isArray(p.memorialArchive)) p.memorialArchive = []

  // Idempotent per generation ID.
  if (s.deathAt > 0 && s.memorialId) {
    const existing = p.memorials.find((m) => m.id === s.memorialId)
    if (existing) return existing
  }

  const memorialId = 'mem-' + (p.genId || 'g' + p.generation)
  const existing = p.memorials.find((m) => m.id === memorialId)
  if (existing) {
    s.deathAt = existing.deathAt
    s.deathCause = existing.cause
    s.memorialId = existing.id
    return existing
  }

  const sleptWithToy = Boolean(p.life?.favoriteToy && p.life?.lastBed > 0)
  const favEntry = Object.entries(p.life?.tastes || {}).sort((a, b) => b[1] - a[1])[0]
  const genPhotos = (p.photos || [])
    .filter((ph) => ph.generation === p.generation)
    .slice(0, 4)
    .map((ph) => ({ ...ph }))
  const genMemories = (p.life?.memories || [])
    .filter((m) => m.genId === p.genId || m.t >= p.born)
    .slice(0, 6)
    .map((m) => ({ text: m.text, t: m.t }))

  const entry = {
    id: memorialId,
    genId: p.genId || 'g' + p.generation,
    name: p.name,
    generation: p.generation,
    born: s.bornAt || p.born,
    deathAt: at,
    cause,
    days: Math.max(1, Math.floor((at - p.born) / 86400000) + 1),
    stage: p.stage,
    form: p.form,
    hat: p.hat,
    room: p.room,
    style: { ...p.style },
    decor: p.island?.decor || 'plant',
    buddy: p.island?.buddy ?? -1,
    display: p.island?.display ?? 0,
    books: p.life?.books || 0,
    visits: p.life?.visits || 0,
    favoriteToy: p.life?.favoriteToy || '',
    sleptWithToy,
    favoriteFood: favEntry && favEntry[1] >= 2 ? favEntry[0] : '',
    finalHealth: Math.round(p.health),
    careCount: p.care,
    counts: { ...p.count },
    photos: genPhotos,
    memories: genMemories,
    plantedAt: 0,
    farewellRead: false,
  }

  p.memorials.unshift(entry)
  // Keep at least 12 complete memorials; archive older ones into lightweight index.
  while (p.memorials.length > MAX_FULL_MEMORIALS) {
    const old = p.memorials.pop()
    p.memorialArchive.unshift({
      id: old.id,
      name: old.name,
      generation: old.generation,
      days: old.days,
      deathAt: old.deathAt,
      cause: old.cause,
      plantedAt: old.plantedAt || 0,
    })
    p.memorialArchive.length = Math.min(50, p.memorialArchive.length)
  }

  // Terminal state lock: stop sleep, daycare, games, freeze timestamps.
  s.deathAt = at
  s.deathCause = cause
  s.memorialId = memorialId
  s.cursor = at
  p.last = at
  if (p.life) {
    p.life.asOf = at
    p.life.careUntil = 0
    p.life.mode = ''
  }
  p.sleep = false
  p.away = false
  p.paused = 0
  return entry
}

export function validMemorials(list) {
  if (!Array.isArray(list) || list.length > MAX_FULL_MEMORIALS) return false
  const seen = new Set()
  for (const m of list) {
    if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !m.id || seen.has(m.id)) return false
    seen.add(m.id)
    if (typeof m.name !== 'string' || m.name.length > 24) return false
    if (!DEATH_CAUSES.includes(m.cause) || !m.cause) return false
    if (!Number.isSafeInteger(m.deathAt) || m.deathAt <= 0) return false
    if (!Number.isSafeInteger(m.born) || m.born < 0) return false
    if (!Number.isSafeInteger(m.plantedAt || 0) || (m.plantedAt || 0) < 0) return false
    if (!Number.isInteger(m.generation) || m.generation < 1) return false
    if (!Number.isInteger(m.stage) || m.stage < 0 || m.stage > 3) return false
  }
  return true
}

export function validMemorialArchive(list) {
  if (!Array.isArray(list) || list.length > 50) return false
  return list.every(
    (m) =>
      m &&
      typeof m.id === 'string' &&
      typeof m.name === 'string' &&
      Number.isInteger(m.generation) &&
      Number.isSafeInteger(m.deathAt) &&
      DEATH_CAUSES.includes(m.cause),
  )
}

export function plantTree(p, memorialId, now) {
  const m = p.memorials?.find((x) => x.id === memorialId)
  if (!m || m.plantedAt > 0) return false
  m.plantedAt = now
  return true
}

export function markFarewellRead(p, memorialId) {
  const m = p.memorials?.find((x) => x.id === memorialId)
  if (!m) return false
  m.farewellRead = true
  return true
}

// Compute ONE cosmetic trait (only if owned) and ONE personality inclination; never inherit illnesses.
export function buildInheritance(prev) {
  if (!prev) return { hat: 'none', traitIndex: 0 }
  const hat = prev.hat && prev.hat !== 'none' && prev.owned?.includes(prev.hat) && wardrobe[prev.hat]?.type === 'hat'
    ? prev.hat
    : 'none'
  const traits = prev.island?.traits || [0, 0, 0]
  const max = Math.max(...traits)
  const traitIndex = max > 0 ? traits.indexOf(max) : 0
  return { hat, traitIndex }
}

export const causeText = (cause) =>
  ({
    hunger: 'Pasó demasiado tiempo sin recibir una comida completa.',
    thirst: 'Pasó demasiado tiempo sin recibir agua suficiente.',
    both: 'Pasaron ambos plazos de comida y agua sin registrarse una toma válida.',
  })[cause] || ''
